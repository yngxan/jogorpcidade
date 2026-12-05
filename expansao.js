// Expansão Dinâmica da Ilha · Reinos da Muralha
// Renderiza até 1.040 casas PS1 detalhadas (0..1.000 players) + Camada Macro Metrópole LOD (~3.500–5.000 instâncias até 100.000 players)
// com crescimento orgânico da ilha pra trás (-Z) e pros lados (-X / +X) + animação em onda (~1.8s) e custo zero em repouso.
import * as THREE from './vendor/three.module.min.js';
import { matPS1, uvCaixa } from './ps1.js';

const ANG_BAIA_SOL = 2.04;
const ANG_BAIA_UMB = 1.10;

function distAng(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

export function fatorBaiaIlha(ang) {
  const dSol = distAng(ang, ANG_BAIA_SOL);
  const dUmb = distAng(ang, ANG_BAIA_UMB);
  return Math.exp(-Math.pow(dSol / 0.22, 2)) + Math.exp(-Math.pow(dUmb / 0.22, 2));
}

export function raioIlhaBase(ang) {
  const base = 45.4
    + Math.sin(ang * 3 + 0.5) * 1.35
    + Math.cos(ang * 5 - 0.8) * 0.75;
  const cristaMuralha = 2.0 * Math.exp(-Math.pow(Math.cos(ang) / 0.14, 2));
  return base + cristaMuralha - 18.2 * fatorBaiaIlha(ang);
}

export function calcFatorExpansao(populacao) {
  const pop = Math.max(0, Number(populacao) || 0);
  if (pop <= 0) return 1.0;
  if (pop <= 1000) return 1.0 + 1.55 * Math.pow(pop / 1000, 0.62);
  if (pop <= 10000) return 2.55 + 2.05 * Math.log10(pop / 1000);
  const clamped = Math.min(100000, pop);
  return 4.6 + 2.8 * Math.log10(clamped / 10000);
}

export function fatorParaPop(fator) {
  const f = Math.max(1.0, Number(fator) || 1.0);
  if (f <= 1.0) return 0;
  if (f <= 2.55) return 1000 * Math.pow((f - 1.0) / 1.55, 1 / 0.62);
  if (f <= 4.6) return 1000 * Math.pow(10, (f - 2.55) / 2.05);
  return Math.min(100000, 10000 * Math.pow(10, (f - 4.6) / 2.8));
}

// Expande um ponto base da ilha para trás (-Z), para os lados (±X) e asas laterais (+Z),
// preservando a baía sul central (|x| <= 18, z > 0) onde ficam os píeres e faróis.
export function expandirPontoIlha(x0, z0, fator) {
  const e = Math.max(0, fator - 1.0);
  if (e <= 0.0001) return [x0, z0];
  const absX = Math.abs(x0);
  const excessoX = Math.max(0, absX - 18.0);
  const x = x0 + Math.sign(x0) * excessoX * e * 1.65;
  let z = z0;
  if (z0 < 0) {
    z = z0 + z0 * e * 1.08;
  } else {
    const t = Math.max(0, Math.min(1, (absX - 19.0) / 13.0));
    const pesoAsa = t * t * (3 - 2 * t);
    z = z0 + z0 * e * 0.85 * pesoAsa;
  }
  return [x, z];
}

// Verifica se um ponto do mundo (x, z) cai dentro do platô plano da ilha expandida no fator dado.
export function estaNoPlatoExpandido(x, z, fator, margem = 0.86) {
  const e = Math.max(0, fator - 1.0);
  const absX = Math.abs(x);
  const x0 = absX <= 18.0
    ? x
    : Math.sign(x) * (18.0 + (absX - 18.0) / (1.0 + e * 1.65));

  let z0 = z;
  if (z < 0) {
    z0 = z / (1.0 + e * 1.08);
  } else {
    const absX0 = Math.abs(x0);
    const t = Math.max(0, Math.min(1, (absX0 - 19.0) / 13.0));
    const pesoAsa = t * t * (3 - 2 * t);
    z0 = z / (1.0 + e * 0.85 * pesoAsa);
  }
  const ang = Math.atan2(z0, x0);
  return Math.hypot(x0, z0) <= raioIlhaBase(ang) * margem;
}

function minFatorParaPonto(x, z, margem = 0.86, maxFator = 7.45) {
  if (estaNoPlatoExpandido(x, z, 1.0, margem)) return 1.0;
  if (!estaNoPlatoExpandido(x, z, maxFator, margem)) return 99;
  let lo = 1.0;
  let hi = maxFator;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    if (estaNoPlatoExpandido(x, z, mid, margem)) hi = mid;
    else lo = mid;
  }
  return hi;
}

function mesclarGeometrias(lista) {
  let totalVerts = 0;
  const convertidas = lista.map(({ geo, pos, rotZ, rotY, scale }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (scale) g.scale(scale[0], scale[1], scale[2]);
    if (rotY) g.rotateY(rotY);
    if (rotZ) g.rotateZ(rotZ);
    if (pos) g.translate(pos[0], pos[1], pos[2]);
    totalVerts += g.attributes.position.count;
    return g;
  });
  const posArr = new Float32Array(totalVerts * 3);
  let off = 0;
  for (const g of convertidas) {
    const arr = g.attributes.position.array;
    posArr.set(arr, off);
    off += arr.length;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  return out;
}

// Geometria unificada do telhado em 2 águas (2 águas inclinadas + cumeeira + frontão fechado)
function criarGeoTelhado2Aguas(largura = 2.56, profundidade = 2.24, altura = 1.28) {
  const meiaLarg = largura / 2;
  const compAgua = Math.hypot(meiaLarg + 0.22, altura);
  const ang = Math.atan2(altura, meiaLarg);

  const shape = new THREE.Shape();
  shape.moveTo(-meiaLarg, 0);
  shape.lineTo(meiaLarg, 0);
  shape.lineTo(0, altura);
  shape.closePath();
  const frontaoGeo = new THREE.ExtrudeGeometry(shape, { depth: profundidade, bevelEnabled: false });
  frontaoGeo.translate(0, 0, -profundidade / 2);

  const merged = mesclarGeometrias([
    {
      geo: new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.45),
      pos: [-meiaLarg / 2 - 0.05, altura / 2, 0],
      rotZ: ang,
    },
    {
      geo: new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.45),
      pos: [meiaLarg / 2 + 0.05, altura / 2, 0],
      rotZ: -ang,
    },
    {
      geo: new THREE.BoxGeometry(0.22, 0.20, profundidade + 0.56),
      pos: [0, altura + 0.04, 0],
      rotZ: 0,
    },
    { geo: frontaoGeo },
  ]);
  return uvCaixa(merged, 0.85);
}

function hashDet(a, b, c) {
  let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  h = ((h >>> 16) ^ h) * 0x45d9f3b;
  h = ((h >>> 16) ^ h) * 0x45d9f3b;
  return ((h >>> 16) ^ h) >>> 0;
}

// Marcos fixos que nunca podem ser cobertos por casas ou estradas
function pontoBloqueadoPorMarco(cx, cz) {
  // Cidade base (24 lotes + escola + praça + poço + forja)
  if (cx < 26.5 && cz > -14.8 && cz < 16.0) return true;
  // Baía sul central (Farol + Píer)
  if (cx < 22.8 && cz >= 14.5) return true;
  // Fazendas + Moinhos
  if (cx >= 26.2 && cx <= 39.2 && cz >= -4.8 && cz <= 5.2) return true;
  // Minas de cristal
  if (cx >= 26.2 && cx <= 33.8 && cz >= 7.2 && cz <= 14.0) return true;
  // Árvores do lenhador
  if (cx >= 26.5 && cx <= 34.5 && cz >= -15.5 && cz <= -7.2) return true;
  return false;
}

export function criarSistemaExpansao(grupoPai, materiais) {
  const grupo = new THREE.Group();
  grupo.name = 'expansao_ilha';
  grupoPai.add(grupo);

  const {
    matCalcada,
    matTerra,
    matPedra,
    matPedraClara,
    matPedraEscura,
    matReboco,
    matMadeira,
    matMadeiraEscura,
    matJanela,
    matOuro,
  } = materiais;

  // Material base branco pra permitir tintura por instância (Solaris vermelho/dourado, Umbra azul/índigo)
  const matTelhadoInst = matPS1(0xffffff, 'tecido');

  // =======================================================
  // 1. MALHA ORGÂNICA DE AVENIDAS, RUAS SECUNDÁRIAS E LOTES
  // =======================================================
  const AVENIDAS_X = [10.5, 27.4, 43.2, 60.0, 76.8, 93.6];
  const AVENIDAS_Z = [0, -16.6, -34.0, -51.4, -68.8, -86.2, 16.6, 34.0, 51.4];
  const RUAS_SEC_Z = [-25.3, -42.7, -60.1, -77.5];

  function pertoDeAvenida(cx, cz) {
    for (const ax of AVENIDAS_X) {
      if (Math.abs(cx - ax) < 2.15) {
        if (ax === 10.5 && cz > -15.0) continue;
        if (ax === 27.4 && cz > -5.5 && cz < 14.5) continue;
        return true;
      }
    }
    for (const az of AVENIDAS_Z) {
      if (Math.abs(cz - az) < 2.10) {
        if (az === 0 && cx < 39.5) continue;
        if (az > 14 && cx < 22.8) continue;
        return true;
      }
    }
    for (const rz of RUAS_SEC_Z) {
      if (Math.abs(cz - rz) < 1.55 && cx >= 9.5 && cx <= 78.0) return true;
    }
    return false;
  }

  // Candidatos em grade limpa nos quarteirões entre as avenidas
  const candidatosLado = [];
  const stepX = 2.98;
  const stepZ = 2.86;
  for (let cz = -114.0; cz <= 78.0; cz += stepZ) {
    for (let cx = 7.4; cx <= 112.0; cx += stepX) {
      if (pontoBloqueadoPorMarco(cx, cz)) continue;
      if (pertoDeAvenida(cx, cz)) continue;
      const minF = Math.max(
        minFatorParaPonto(cx, cz, 0.89, 2.65),
        minFatorParaPonto(-cx, cz, 0.89, 2.65)
      );
      if (minF > 2.54) continue;
      // Distância orgânica a partir do núcleo da cidade pra crescer do centro pros lados e pra trás
      const distCentro = Math.hypot((cx - 14.0) * 0.85, (cz + 2.0) * 0.92);
      const jitter = (hashDet(Math.round(cx * 10), Math.round(cz * 10), 7) % 100) * 0.03;
      const peso = Math.max(minF, 1.0 + Math.max(0, distCentro - 15.0) / 72.0) + jitter * 0.05;
      candidatosLado.push({ cx, cz, minF, distCentro, peso });
    }
  }

  candidatosLado.sort((a, b) => a.peso - b.peso || a.distCentro - b.distCentro);

  // Aloca até 520 lotes por lado (= 1.040 casas extras + 48 base = 1.088 de capacidade!)
  const MAX_POR_LADO = Math.min(520, candidatosLado.length);
  const lotesExp = [];

  for (let i = 0; i < MAX_POR_LADO; i++) {
    const cand = candidatosLado[i];
    // Alterna Solaris (-1) e Umbra (+1) par a par para manter os dois reinos sempre equilibrados
    for (const faccao of ['solaris', 'umbra']) {
      const lado = faccao === 'solaris' ? -1 : 1;
      const x = lado * cand.cx;
      const z = cand.cz;
      const popReq = 48 + i * 2 + (faccao === 'solaris' ? 1 : 2);
      const h = hashDet(i, lado + 2, 31);
      // Mix orgânico de níveis: mais torres perto do centro e cabanas nos bairros novos
      const chanceN3 = cand.distCentro < 42 ? 14 : 8;
      const chanceN2 = cand.distCentro < 55 ? 32 : 24;
      const r100 = h % 100;
      const nivel = r100 < chanceN3 ? 3 : (r100 < chanceN3 + chanceN2 ? 2 : 1);

      // Orienta a frente da casa pra avenida Leste-Oeste ou Norte-Sul mais próxima
      let melhorAz = 0;
      let dAz = Infinity;
      for (const az of AVENIDAS_Z) {
        const d = Math.abs(z - az);
        if (d < dAz) { dAz = d; melhorAz = az; }
      }
      let melhorAx = 10.5;
      let dAx = Infinity;
      for (const ax of AVENIDAS_X) {
        const d = Math.abs(cand.cx - ax);
        if (d < dAx) { dAx = d; melhorAx = ax; }
      }
      let rotY = 0;
      if (dAz <= dAx) {
        rotY = melhorAz > z ? 0 : Math.PI;
      } else {
        const alvoX = lado * melhorAx;
        rotY = alvoX > x ? Math.PI / 2 : -Math.PI / 2;
      }

      lotesExp.push({
        x,
        z,
        cx: cand.cx,
        faccao,
        lado,
        nivel,
        rotY,
        popReq,
        minF: cand.minF,
        corTelhado: faccao === 'solaris'
          ? [0xa82a32, 0xb83630, 0xc84a28, 0x98242c][h % 4]
          : [0x3a2a8c, 0x2e4098, 0x4832a4, 0x26529c][h % 4],
      });
    }
  }

  lotesExp.sort((a, b) => a.popReq - b.popReq);

  // =======================================================
  // 2. ESTRADAS AUTOMÁTICAS (AVENIDAS + RUAS EM TILES PS1)
  // =======================================================
  const estradasPedra = [];
  const estradasTerra = [];

  function popMinimaPerto(cx, cz, raio = 6.2) {
    let minPop = 1050;
    for (let i = 0; i < MAX_POR_LADO; i++) {
      const c = candidatosLado[i];
      if (Math.hypot(c.cx - cx, c.cz - cz) <= raio) {
        const p = 48 + i * 2 + 1;
        if (p < minPop) minPop = p;
      }
    }
    return minPop;
  }

  function adicionarSegmentoEstrada(cx0, cz0, cx1, cz1, largura, ehAvenida) {
    const dist = Math.hypot(cx1 - cx0, cz1 - cz0);
    const passos = Math.max(1, Math.round(dist / 3.6));
    const alvo = ehAvenida ? estradasPedra : estradasTerra;
    for (let s = 0; s < passos; s++) {
      const k = (s + 0.5) / passos;
      const cx = cx0 + (cx1 - cx0) * k;
      const cz = cz0 + (cz1 - cz0) * k;
      if (pontoBloqueadoPorMarco(cx, cz)) continue;
      // Evita sobrepor exatamente a rua interna existente
      if (Math.abs(cx - 10.5) < 0.8 && cz >= -14.5 && cz <= 14.5) continue;
      if (Math.abs(cz) < 0.8 && cx <= 35.0) continue;
      const minF = minFatorParaPonto(cx, cz, 0.87, 2.65);
      if (minF > 2.45) continue;
      const popReq = popMinimaPerto(cx, cz, ehAvenida ? 7.5 : 5.5);
      if (popReq > 1020) continue;
      const horiz = Math.abs(cx1 - cx0) >= Math.abs(cz1 - cz0);
      const tileW = horiz ? (dist / passos) * 0.96 : largura;
      const tileD = horiz ? largura : (dist / passos) * 0.96;
      for (const lado of [-1, 1]) {
        alvo.push({
          x: lado * cx,
          z: cz,
          w: tileW,
          d: tileD,
          popReq,
          minF,
        });
      }
    }
  }

  // Avenidas Norte-Sul ligando os bairros pra trás e asas sul
  for (const ax of AVENIDAS_X) {
    if (ax === 10.5) {
      adicionarSegmentoEstrada(ax, -14.8, ax, -96.0, 2.4, true);
    } else if (ax === 27.4) {
      adicionarSegmentoEstrada(ax, -14.8, ax, -96.0, 2.3, true);
      adicionarSegmentoEstrada(ax, 14.8, ax, 40.0, 2.2, false);
    } else {
      adicionarSegmentoEstrada(ax, -94.0, ax, 44.0, 2.3, true);
    }
  }

  // Avenidas Leste-Oeste transversais
  for (const az of AVENIDAS_Z) {
    if (az === 0) {
      adicionarSegmentoEstrada(38.5, 0, 96.0, 0, 2.8, true);
    } else if (az > 14) {
      adicionarSegmentoEstrada(23.0, az, 86.0, az, 2.1, false);
    } else {
      adicionarSegmentoEstrada(6.6, az, 96.0, az, 2.3, true);
    }
  }

  // Ruas secundárias no meio dos quarteirões maiores (dão malha orgânica sem cortar lotes)
  for (const rz of RUAS_SEC_Z) {
    adicionarSegmentoEstrada(10.5, rz, 76.8, rz, 1.45, false);
  }

  estradasPedra.sort((a, b) => a.popReq - b.popReq);
  estradasTerra.sort((a, b) => a.popReq - b.popReq);

  // =======================================================
  // 3. MURALHA DIVISÓRIA ESTENDIDA PRA TRÁS (x = 0, z < -46 até o fim da mega-ilha)
  // =======================================================
  const blocosMuralhaExp = [];
  for (let s = 0; s < 145; s++) {
    const z = -46.2 - s * 2.55;
    const minF = minFatorParaPonto(0, z, 0.96, 7.45);
    if (minF > 7.36) break;
    blocosMuralhaExp.push({ z, minF, par: s % 2 === 0 });
  }

  // =======================================================
  // 3B. CAMADA MACRO METRÓPOLE LOD (1.000..100.000 PLAYERS · ~3.500–5.000 INSTÂNCIAS)
  // =======================================================
  const AVENIDAS_IMP_X = [10.5, 27.4, 60.0, 93.6, 136.0, 180.0, 224.0, 268.0, 312.0];
  const AVENIDAS_IMP_Z = [0, -51.4, -86.2, -134.0, -182.0, -230.0, -278.0, -326.0, 34.0, 74.0];

  function pertoDeAvenidaMacro(cx, cz) {
    for (const ax of AVENIDAS_IMP_X) {
      if (ax === 10.5 && cz > -15.0) continue;
      if (Math.abs(cx - ax) < 6.0) return true;
    }
    for (const az of AVENIDAS_IMP_Z) {
      if (az > 14 && cx < 24.0) continue;
      if (Math.abs(cz - az) < 6.0) return true;
    }
    return false;
  }

  // Avenidas Imperiais cortando os anéis externos em direção ao centro
  const avenidasMacro = [];
  function adicionarAvenidaImperial(cx0, cz0, cx1, cz1, largura = 4.6) {
    const dist = Math.hypot(cx1 - cx0, cz1 - cz0);
    const passos = Math.max(1, Math.round(dist / 22.0));
    const horiz = Math.abs(cx1 - cx0) >= Math.abs(cz1 - cz0);
    const tileW = horiz ? (dist / passos) * 0.98 : largura;
    const tileD = horiz ? largura : (dist / passos) * 0.98;
    for (let s = 0; s < passos; s++) {
      const k = (s + 0.5) / passos;
      const cx = cx0 + (cx1 - cx0) * k;
      const cz = cz0 + (cz1 - cz0) * k;
      const minF = Math.max(
        minFatorParaPonto(cx, cz, 0.89, 7.45),
        minFatorParaPonto(-cx, cz, 0.89, 7.45)
      );
      if (minF <= 2.53 || minF > 7.34) continue;
      for (const lado of [-1, 1]) {
        avenidasMacro.push({
          x: lado * cx,
          z: cz,
          w: tileW,
          d: tileD,
          minF,
        });
      }
    }
  }

  for (const ax of AVENIDAS_IMP_X) {
    if (ax === 10.5) {
      adicionarAvenidaImperial(ax, -92.0, ax, -365.0, 4.2);
    } else if (ax <= 94.0) {
      adicionarAvenidaImperial(ax, -92.0, ax, -365.0, 4.6);
      adicionarAvenidaImperial(ax, 38.0, ax, 118.0, 4.2);
    } else {
      adicionarAvenidaImperial(ax, -365.0, ax, 118.0, 4.6);
    }
  }
  for (const az of AVENIDAS_IMP_Z) {
    if (az === 0) {
      adicionarAvenidaImperial(92.0, 0, 345.0, 0, 5.0);
    } else if (az > 14) {
      adicionarAvenidaImperial(24.0, az, 335.0, az, 4.2);
    } else {
      const xIni = az >= -88.0 ? 92.0 : 10.5;
      adicionarAvenidaImperial(xIni, az, 345.0, az, 4.6);
    }
  }
  avenidasMacro.sort((a, b) => a.minF - b.minF);

  // Candidatos de quarteirões/cidadelas densas nos anéis externos (minF > 2.56 até 7.32)
  const candidatosMacro = [];
  const MACRO_STEP = 9.4;
  for (let cz = -362.0; cz <= 112.0; cz += MACRO_STEP) {
    for (let cx = 17.5; cx <= 340.0; cx += MACRO_STEP) {
      if (pertoDeAvenidaMacro(cx, cz)) continue;
      const minF = Math.max(
        minFatorParaPonto(cx, cz, 0.89, 7.45),
        minFatorParaPonto(-cx, cz, 0.89, 7.45)
      );
      if (minF <= 2.56 || minF > 7.32) continue;
      const h = hashDet(Math.round(cx), Math.round(cz), 97);
      const jitter = (h % 100) * 0.0015;
      candidatosMacro.push({ cx, cz, minF, peso: minF + jitter, h });
    }
  }
  candidatosMacro.sort((a, b) => a.peso - b.peso);

  const MAX_MACRO_POR_LADO = Math.min(450, candidatosMacro.length);
  const blocosMacro = [];
  for (let i = 0; i < MAX_MACRO_POR_LADO; i++) {
    const c = candidatosMacro[i];
    for (const faccao of ['solaris', 'umbra']) {
      const lado = faccao === 'solaris' ? -1 : 1;
      const h = hashDet(i, lado + 5, 131);
      const rotY = (h % 4) * (Math.PI / 2);
      const esc = 0.78 + ((h >> 3) % 14) * 0.01; // 0.78..0.91
      const temTorre = (h % 100) < 42;
      blocosMacro.push({
        x: lado * c.cx,
        z: c.cz,
        minF: c.minF,
        rotY,
        esc,
        temTorre,
        faccao,
        corTelhado: faccao === 'solaris'
          ? [0xa82a32, 0xc23c2a, 0xd46a28, 0x98242c][h % 4]
          : [0x3a2a8c, 0x2e48a4, 0x5432b4, 0x24589c][h % 4],
        corTorre: faccao === 'solaris'
          ? [0xd88828, 0xb83630, 0xe0a438][h % 3]
          : [0x4c38b8, 0x3866c4, 0x6c42d8][h % 3],
      });
    }
  }
  blocosMacro.sort((a, b) => a.minF - b.minF);

  // =======================================================
  // 4. INSTANCED MESHES (POUQUÍSSIMOS DRAW CALLS!)
  // =======================================================
  const geoCaixa = uvCaixa(new THREE.BoxGeometry(1, 1, 1), 0.75);
  const geoTelhado2A = criarGeoTelhado2Aguas(2.56, 2.24, 1.28);
  const geoTorre = uvCaixa(new THREE.CylinderGeometry(1.14, 1.35, 2.8, 7), 0.85);
  const geoCone = uvCaixa(new THREE.ConeGeometry(1.52, 1.95, 7), 0.85);
  const geoOcta = uvCaixa(new THREE.OctahedronGeometry(0.36, 0), 0.4);

  function criarInst(geo, mat, maxQtd, castShadow = true, receiveShadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, maxQtd));
    m.count = 0;
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    m.frustumCulled = false;
    grupo.add(m);
    return m;
  }

  const slotsN12 = [];
  const slotsN3 = [];
  for (let i = 0; i < lotesExp.length; i++) {
    const l = lotesExp[i];
    if (l.nivel === 3) slotsN3.push(l);
    else slotsN12.push(l);
  }

  const instBasePedra = criarInst(geoCaixa, matPedraEscura, lotesExp.length);
  const instCorpoReboco = criarInst(geoCaixa, matReboco, slotsN12.length);
  const instTelhado2Aguas = criarInst(geoTelhado2A, matTelhadoInst, slotsN12.length);
  const instChamine = criarInst(geoCaixa, matPedra, slotsN12.length);
  const instTorrePedra = criarInst(geoTorre, matPedraClara, slotsN3.length);
  const instTelhadoCone = criarInst(geoCone, matTelhadoInst, slotsN3.length);
  const instPontaOuro = criarInst(geoOcta, matOuro, slotsN3.length, false, false);
  const instPorta = criarInst(geoCaixa, matMadeiraEscura, lotesExp.length, false, true);
  // 1 janela em Nv.1/3 + 2 janelas em Nv.2
  const maxJanelas = slotsN12.length * 2 + slotsN3.length;
  const instJanela = criarInst(geoCaixa, matJanela, maxJanelas, false, false);

  const instEstradaPedra = criarInst(geoCaixa, matCalcada, estradasPedra.length, false, true);
  const instEstradaTerra = criarInst(geoCaixa, matTerra, estradasTerra.length, false, true);
  const instMuralhaExp = criarInst(geoCaixa, matPedra, blocosMuralhaExp.length, true, true);

  // Geometrias mescladas da Camada Macro Metrópole (cidadelas densas em 1 draw call por camada!)
  const geoMacroBase = uvCaixa(mesclarGeometrias([
    { geo: new THREE.BoxGeometry(10.2, 1.1, 10.2), pos: [0, 0.55, 0] },
    { geo: new THREE.BoxGeometry(4.8, 1.6, 4.6), pos: [-2.1, 1.35, 1.7] },
    { geo: new THREE.BoxGeometry(5.0, 1.4, 4.8), pos: [2.2, 1.25, -1.8] },
  ]), 1.6);

  const geoMacroCorpo = uvCaixa(mesclarGeometrias([
    { geo: new THREE.BoxGeometry(5.0, 3.1, 4.2), pos: [-1.7, 2.95, -1.4] },
    { geo: new THREE.BoxGeometry(4.2, 2.5, 4.6), pos: [2.3, 2.45, 1.8] },
    { geo: new THREE.BoxGeometry(3.8, 2.2, 3.6), pos: [-2.2, 2.2, 2.3] },
  ]), 1.4);

  const geoTelhA = criarGeoTelhado2Aguas(5.3, 4.4, 2.1);
  const geoTelhB = criarGeoTelhado2Aguas(4.8, 4.3, 1.85);
  const geoTelhC = criarGeoTelhado2Aguas(4.0, 3.8, 1.6);
  const geoMacroTelhado = uvCaixa(mesclarGeometrias([
    { geo: geoTelhA, pos: [-1.7, 4.5, -1.4] },
    { geo: geoTelhB, pos: [2.3, 3.7, 1.8], rotY: Math.PI / 2 },
    { geo: geoTelhC, pos: [-2.2, 3.3, 2.3] },
  ]), 1.4);
  geoTelhA.dispose();
  geoTelhB.dispose();
  geoTelhC.dispose();

  const geoMacroJanelas = uvCaixa(mesclarGeometrias([
    // Prédio principal (frente e trás + laterais)
    { geo: new THREE.BoxGeometry(0.95, 0.72, 0.24), pos: [-2.9, 3.2, 0.72] },
    { geo: new THREE.BoxGeometry(0.95, 0.72, 0.24), pos: [-0.5, 3.2, 0.72] },
    { geo: new THREE.BoxGeometry(0.95, 0.72, 0.24), pos: [-1.7, 3.2, -3.52] },
    { geo: new THREE.BoxGeometry(0.24, 0.72, 0.95), pos: [-4.22, 3.2, -1.4] },
    // Prédio secundário
    { geo: new THREE.BoxGeometry(0.85, 0.65, 0.24), pos: [2.3, 2.6, 4.12] },
    { geo: new THREE.BoxGeometry(0.24, 0.65, 0.85), pos: [4.42, 2.6, 1.8] },
    { geo: new THREE.BoxGeometry(0.24, 0.65, 0.85), pos: [0.18, 2.6, 1.8] },
    // Terceiro prédio
    { geo: new THREE.BoxGeometry(0.80, 0.60, 0.24), pos: [-2.2, 2.3, 4.12] },
    { geo: new THREE.BoxGeometry(0.24, 0.60, 0.80), pos: [-4.12, 2.3, 2.3] },
    // Luz da base/muralha do quarteirão
    { geo: new THREE.BoxGeometry(1.1, 0.45, 0.24), pos: [2.2, 1.35, -4.22] },
  ]), 0.8);

  const geoMacroTorre = uvCaixa(mesclarGeometrias([
    { geo: new THREE.CylinderGeometry(1.45, 1.75, 6.4, 6), pos: [2.3, 4.2, -1.9] },
    { geo: new THREE.CylinderGeometry(1.75, 1.65, 0.65, 6), pos: [2.3, 7.35, -1.9] },
  ]), 1.3);
  const geoMacroTorreTelhado = uvCaixa(mesclarGeometrias([
    { geo: new THREE.ConeGeometry(2.05, 3.2, 6), pos: [2.3, 9.25, -1.9] },
  ]), 1.2);

  const blocosMacroTorre = blocosMacro.filter((b) => b.temTorre);
  const instMacroBase = criarInst(geoMacroBase, matPedraEscura, blocosMacro.length, false, false);
  const instMacroCorpo = criarInst(geoMacroCorpo, matReboco, blocosMacro.length, false, false);
  const instMacroTelhado = criarInst(geoMacroTelhado, matTelhadoInst, blocosMacro.length, false, false);
  const instMacroJanelas = criarInst(geoMacroJanelas, matJanela, blocosMacro.length, false, false);
  const instMacroTorre = criarInst(geoMacroTorre, matPedraClara, blocosMacroTorre.length, false, false);
  const instMacroTorreTelhado = criarInst(geoMacroTorreTelhado, matTelhadoInst, blocosMacroTorre.length, false, false);
  const instMacroAvenida = criarInst(geoCaixa, matCalcada, avenidasMacro.length, false, false);

  // Pré-calcula transformações base de cada peça (zero alocação no loop!)
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _e = new THREE.Euler();
  const _cor = new THREE.Color();

  function montarTransform(x, y, z, rotY, sx, sy, sz, lx = 0, ly = 0, lz = 0) {
    _e.set(0, rotY, 0);
    _q.setFromEuler(_e);
    _p.set(lx, ly, lz).applyQuaternion(_q).add(_s.set(x, y, z));
    _s.set(sx, sy, sz);
    return _m.compose(_p, _q, _s).clone();
  }

  const peçasBase = [];
  const peçasPorta = [];
  const peçasCorpo = [];
  const peçasTelh2A = [];
  const peçasChamine = [];
  const peçasTorre = [];
  const peçasCone = [];
  const peçasPonta = [];
  const peçasJanela = [];

  const ESC_CASA = 0.88;
  for (const l of lotesExp) {
    const s = ESC_CASA;
    if (l.nivel === 1) {
      peçasBase.push({ popReq: l.popReq, mat: montarTransform(l.x, 0.23 * s, l.z, l.rotY, 2.65 * s, 0.46 * s, 2.35 * s), x: l.x, z: l.z });
      peçasCorpo.push({ popReq: l.popReq, mat: montarTransform(l.x, 1.24 * s, l.z, l.rotY, 2.48 * s, 1.56 * s, 2.16 * s), x: l.x, z: l.z });
      peçasTelh2A.push({ popReq: l.popReq, mat: montarTransform(l.x, 2.02 * s, l.z, l.rotY, 1.0 * s, 1.0 * s, 1.0 * s), x: l.x, z: l.z, cor: l.corTelhado });
      peçasChamine.push({ popReq: l.popReq, mat: montarTransform(l.x, 2.95 * s, l.z, l.rotY, 0.42 * s, 1.25 * s, 0.42 * s, 0.75 * s, 0, -0.45 * s), x: l.x, z: l.z });
      peçasPorta.push({ popReq: l.popReq, mat: montarTransform(l.x, 0.96 * s, l.z, l.rotY, 0.64 * s, 1.40 * s, 0.16 * s, -0.34 * s, 0, 1.10 * s), x: l.x, z: l.z });
      peçasJanela.push({ popReq: l.popReq, mat: montarTransform(l.x, 1.36 * s, l.z, l.rotY, 0.46 * s, 0.46 * s, 0.12 * s, 0.66 * s, 0, 1.09 * s), x: l.x, z: l.z });
    } else if (l.nivel === 2) {
      peçasBase.push({ popReq: l.popReq, mat: montarTransform(l.x, 0.82 * s, l.z, l.rotY, 2.68 * s, 1.65 * s, 2.38 * s), x: l.x, z: l.z });
      peçasCorpo.push({ popReq: l.popReq, mat: montarTransform(l.x, 2.35 * s, l.z, l.rotY, 2.96 * s, 1.42 * s, 2.62 * s), x: l.x, z: l.z });
      peçasTelh2A.push({ popReq: l.popReq, mat: montarTransform(l.x, 3.06 * s, l.z, l.rotY, 1.18 * s, 1.13 * s, 1.20 * s), x: l.x, z: l.z, cor: l.corTelhado });
      peçasChamine.push({ popReq: l.popReq, mat: montarTransform(l.x, 3.90 * s, l.z, l.rotY, 0.48 * s, 1.60 * s, 0.48 * s, 0.95 * s, 0, -0.45 * s), x: l.x, z: l.z });
      peçasPorta.push({ popReq: l.popReq, mat: montarTransform(l.x, 0.74 * s, l.z, l.rotY, 0.76 * s, 1.48 * s, 0.14 * s, 0, 0, 1.20 * s), x: l.x, z: l.z });
      peçasJanela.push({ popReq: l.popReq, mat: montarTransform(l.x, 2.35 * s, l.z, l.rotY, 0.50 * s, 0.50 * s, 0.12 * s, -0.78 * s, 0, 1.32 * s), x: l.x, z: l.z });
      peçasJanela.push({ popReq: l.popReq, mat: montarTransform(l.x, 2.35 * s, l.z, l.rotY, 0.50 * s, 0.50 * s, 0.12 * s, 0.78 * s, 0, 1.32 * s), x: l.x, z: l.z });
    } else {
      peçasBase.push({ popReq: l.popReq, mat: montarTransform(l.x, 0.92 * s, l.z, l.rotY, 2.80 * s, 1.85 * s, 2.60 * s), x: l.x, z: l.z });
      peçasTorre.push({ popReq: l.popReq, mat: montarTransform(l.x, 3.10 * s, l.z, l.rotY, 1.0 * s, 1.0 * s, 1.0 * s), x: l.x, z: l.z });
      peçasCone.push({ popReq: l.popReq, mat: montarTransform(l.x, 5.42 * s, l.z, l.rotY, 1.0 * s, 1.0 * s, 1.0 * s), x: l.x, z: l.z, cor: l.corTelhado });
      peçasPonta.push({ popReq: l.popReq, mat: montarTransform(l.x, 6.65 * s, l.z, l.rotY, 1.0 * s, 1.0 * s, 1.0 * s), x: l.x, z: l.z });
      peçasPorta.push({ popReq: l.popReq, mat: montarTransform(l.x, 0.75 * s, l.z, l.rotY, 0.78 * s, 1.50 * s, 0.14 * s, 0, 0, 1.31 * s), x: l.x, z: l.z });
      peçasJanela.push({ popReq: l.popReq, mat: montarTransform(l.x, 3.25 * s, l.z, l.rotY, 0.44 * s, 0.58 * s, 0.12 * s, 0, 0, 1.18 * s), x: l.x, z: l.z });
    }
  }

  // Inicializa cores das instâncias dos telhados e muralha
  for (let i = 0; i < peçasTelh2A.length; i++) {
    instTelhado2Aguas.setColorAt(i, _cor.setHex(peçasTelh2A[i].cor));
  }
  if (instTelhado2Aguas.instanceColor) instTelhado2Aguas.instanceColor.needsUpdate = true;

  for (let i = 0; i < peçasCone.length; i++) {
    instTelhadoCone.setColorAt(i, _cor.setHex(peçasCone[i].cor));
  }
  if (instTelhadoCone.instanceColor) instTelhadoCone.instanceColor.needsUpdate = true;

  const peçasEstPedra = estradasPedra.map((e) => ({
    popReq: e.popReq,
    mat: montarTransform(e.x, 0.028, e.z, 0, e.w, 0.056, e.d),
    x: e.x, z: e.z,
  }));
  const peçasEstTerra = estradasTerra.map((e) => ({
    popReq: e.popReq,
    mat: montarTransform(e.x, 0.022, e.z, 0, e.w, 0.044, e.d),
    x: e.x, z: e.z,
  }));

  for (let i = 0; i < blocosMuralhaExp.length; i++) {
    const b = blocosMuralhaExp[i];
    instMuralhaExp.setColorAt(i, _cor.setHex(b.par ? 0xffffff : 0x7a7284));
  }
  if (instMuralhaExp.instanceColor) instMuralhaExp.instanceColor.needsUpdate = true;

  // Pré-calcula matrizes e cores da Camada Macro Metrópole
  const pecasMacro = blocosMacro.map((b, i) => {
    const mat = montarTransform(b.x, 0, b.z, b.rotY, b.esc, b.esc, b.esc);
    instMacroTelhado.setColorAt(i, _cor.setHex(b.corTelhado));
    return { minF: b.minF, mat };
  });
  if (instMacroTelhado.instanceColor) instMacroTelhado.instanceColor.needsUpdate = true;

  const pecasMacroTorre = blocosMacroTorre.map((b, i) => {
    const mat = montarTransform(b.x, 0, b.z, b.rotY, b.esc, b.esc, b.esc);
    instMacroTorreTelhado.setColorAt(i, _cor.setHex(b.corTorre));
    return { minF: b.minF, mat };
  });
  if (instMacroTorreTelhado.instanceColor) instMacroTorreTelhado.instanceColor.needsUpdate = true;

  const pecasMacroAvenida = avenidasMacro.map((a) => ({
    minF: a.minF,
    mat: montarTransform(a.x, 0.032, a.z, 0, a.w, 0.064, a.d),
  }));

  // =======================================================
  // 5. ANIMAÇÃO SUAVE (~1.8s EM ONDA DO CENTRO PRA FORA · ZERO CUSTO EM REPOUSO)
  // =======================================================
  let popAlvo = 0;
  let popInicio = 0;
  let popVisual = 0;
  let fatorAlvo = 1.0;
  let fatorInicio = 1.0;
  let fatorAtual = 1.0;
  let animT = 1.0;
  let duracaoAnimAtual = 1.5;

  const _posM = new THREE.Vector3();
  const _quatM = new THREE.Quaternion();
  const _sclM = new THREE.Vector3();
  const _matTmp = new THREE.Matrix4();

  function atualizarInstanciasPecas(inst, pecas, popAtual, faixaOnda, finalizado = false) {
    let vis = 0;
    const len = pecas.length;
    while (vis < len && pecas[vis].popReq <= popAtual) vis++;
    inst.count = vis;
    if (vis === 0) return;

    if (finalizado) {
      for (let i = 0; i < vis; i++) inst.setMatrixAt(i, pecas[i].mat);
      inst.instanceMatrix.needsUpdate = true;
      return;
    }

    for (let i = 0; i < vis; i++) {
      const p = pecas[i];
      const delta = popAtual - p.popReq;
      if (delta >= faixaOnda) {
        inst.setMatrixAt(i, p.mat);
      } else {
        const s = Math.max(0.02, delta / faixaOnda);
        const bounce = s + Math.sin(s * Math.PI) * 0.20;
        p.mat.decompose(_posM, _quatM, _sclM);
        _posM.y *= bounce;
        _sclM.y *= bounce;
        _sclM.x *= Math.min(1, 0.45 + s * 0.55);
        _sclM.z *= Math.min(1, 0.45 + s * 0.55);
        _matTmp.compose(_posM, _quatM, _sclM);
        inst.setMatrixAt(i, _matTmp);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function atualizarInstanciasEstrada(inst, pecas, popAtual, faixaOnda, finalizado = false) {
    let vis = 0;
    const len = pecas.length;
    while (vis < len && pecas[vis].popReq <= popAtual) vis++;
    inst.count = vis;
    if (vis === 0) return;

    if (finalizado) {
      for (let i = 0; i < vis; i++) inst.setMatrixAt(i, pecas[i].mat);
      inst.instanceMatrix.needsUpdate = true;
      return;
    }

    for (let i = 0; i < vis; i++) {
      const p = pecas[i];
      const delta = popAtual - p.popReq;
      if (delta >= faixaOnda) {
        inst.setMatrixAt(i, p.mat);
      } else {
        const s = Math.max(0.04, delta / faixaOnda);
        p.mat.decompose(_posM, _quatM, _sclM);
        _sclM.x *= s;
        _sclM.z *= s;
        _matTmp.compose(_posM, _quatM, _sclM);
        inst.setMatrixAt(i, _matTmp);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function atualizarInstanciasMacro(inst, pecas, fator, faixaFator, ehEstrada = false, finalizado = false) {
    if (fator <= 2.46) {
      if (inst.count !== 0) inst.count = 0;
      return;
    }
    let vis = 0;
    const len = pecas.length;
    const fLimite = fator - 0.03;
    while (vis < len && pecas[vis].minF <= fLimite) vis++;
    inst.count = vis;
    if (vis === 0) return;

    if (finalizado) {
      for (let i = 0; i < vis; i++) inst.setMatrixAt(i, pecas[i].mat);
      inst.instanceMatrix.needsUpdate = true;
      return;
    }

    for (let i = 0; i < vis; i++) {
      const p = pecas[i];
      const delta = fLimite - p.minF;
      if (delta >= faixaFator) {
        inst.setMatrixAt(i, p.mat);
      } else {
        const s = Math.max(0.03, delta / faixaFator);
        p.mat.decompose(_posM, _quatM, _sclM);
        if (ehEstrada) {
          _sclM.x *= s;
          _sclM.z *= s;
        } else {
          const bounce = s + Math.sin(s * Math.PI) * 0.18;
          _sclM.y *= bounce;
          _sclM.x *= Math.min(1, 0.45 + s * 0.55);
          _sclM.z *= Math.min(1, 0.45 + s * 0.55);
        }
        _matTmp.compose(_posM, _quatM, _sclM);
        inst.setMatrixAt(i, _matTmp);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function atualizarMuralhaEstendida(fator, muroCaido = 0) {
    let vis = 0;
    while (vis < blocosMuralhaExp.length && blocosMuralhaExp[vis].minF <= fator - 0.03) vis++;
    instMuralhaExp.count = vis;
    if (vis === 0) return;
    const hScale = THREE.MathUtils.lerp(1.0, 0.35, muroCaido);
    const yPos = THREE.MathUtils.lerp(1.45, 0.22, muroCaido);
    for (let i = 0; i < vis; i++) {
      const b = blocosMuralhaExp[i];
      _e.set(0, 0, 0);
      _q.setFromEuler(_e);
      _p.set(0, yPos, b.z);
      _s.set(1.25, 2.9 * hScale, 2.5);
      _matTmp.compose(_p, _q, _s);
      instMuralhaExp.setMatrixAt(i, _matTmp);
    }
    instMuralhaExp.instanceMatrix.needsUpdate = true;
  }

  function aplicarEstadoVisual(pop, fator, muroCaido = 0, finalizado = false) {
    const faixaOnda = Math.max(36, Math.min(260, Math.abs(popAlvo - popInicio) * 0.14));
    atualizarInstanciasPecas(instBasePedra, peçasBase, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instCorpoReboco, peçasCorpo, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instTelhado2Aguas, peçasTelh2A, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instChamine, peçasChamine, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instTorrePedra, peçasTorre, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instTelhadoCone, peçasCone, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instPontaOuro, peçasPonta, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instPorta, peçasPorta, pop, faixaOnda, finalizado);
    atualizarInstanciasPecas(instJanela, peçasJanela, pop, faixaOnda, finalizado);

    atualizarInstanciasEstrada(instEstradaPedra, peçasEstPedra, pop, faixaOnda, finalizado);
    atualizarInstanciasEstrada(instEstradaTerra, peçasEstTerra, pop, faixaOnda, finalizado);

    const faixaFator = Math.max(0.24, Math.abs(fatorAlvo - fatorInicio) * 0.16);
    atualizarInstanciasMacro(instMacroBase, pecasMacro, fator, faixaFator, false, finalizado);
    atualizarInstanciasMacro(instMacroCorpo, pecasMacro, fator, faixaFator, false, finalizado);
    atualizarInstanciasMacro(instMacroTelhado, pecasMacro, fator, faixaFator, false, finalizado);
    atualizarInstanciasMacro(instMacroJanelas, pecasMacro, fator, faixaFator, false, finalizado);
    atualizarInstanciasMacro(instMacroTorre, pecasMacroTorre, fator, faixaFator, false, finalizado);
    atualizarInstanciasMacro(instMacroTorreTelhado, pecasMacroTorre, fator, faixaFator, false, finalizado);
    atualizarInstanciasMacro(instMacroAvenida, pecasMacroAvenida, fator, faixaFator, true, finalizado);

    atualizarMuralhaEstendida(fator, muroCaido);
  }

  function definirPopulacao(qtd, imediato = false) {
    const alvo = Math.max(0, Math.min(100000, Math.round(Number(qtd) || 0)));
    popInicio = popVisual;
    popAlvo = alvo;
    fatorInicio = fatorAtual;
    fatorAlvo = calcFatorExpansao(alvo);
    duracaoAnimAtual = (alvo > 1000 || popInicio > 1000) ? 1.8 : 1.5;
    if (imediato) {
      popVisual = popAlvo;
      fatorAtual = fatorAlvo;
      animT = 1.0;
      aplicarEstadoVisual(popVisual, fatorAtual, 0, true);
    } else {
      animT = 0.0;
    }
    return {
      populacao: popAlvo,
      fatorAlvo,
      capacidadeTotal: 100000,
    };
  }

  let ultimoMuroCaido = -1;
  function atualizar(dt, muroCaido = 0) {
    let mudou = false;
    if (animT < 1.0) {
      animT = Math.min(1.0, animT + dt / duracaoAnimAtual);
      const u = 1.0 - Math.pow(1.0 - animT, 3);
      fatorAtual = fatorInicio + (fatorAlvo - fatorInicio) * u;
      if (popAlvo > 1000 || popInicio > 1000) {
        const pF = fatorParaPop(fatorAtual);
        popVisual = popAlvo >= popInicio ? Math.min(popAlvo, pF) : Math.max(popAlvo, pF);
      } else {
        popVisual = popInicio + (popAlvo - popInicio) * u;
      }
      const finalizado = animT >= 1.0;
      if (finalizado) {
        popVisual = popAlvo;
        fatorAtual = fatorAlvo;
      }
      aplicarEstadoVisual(popVisual, fatorAtual, muroCaido, finalizado);
      ultimoMuroCaido = muroCaido;
      mudou = true;
    } else if (Math.abs(muroCaido - ultimoMuroCaido) > 0.002) {
      ultimoMuroCaido = muroCaido;
      atualizarMuralhaEstendida(fatorAtual, muroCaido);
    }
    return { mudou, fatorAtual, popVisual, animando: animT < 1.0 };
  }

  aplicarEstadoVisual(0, 1.0, 0, true);

  return {
    grupo,
    definirPopulacao,
    atualizar,
    getFatorAtual: () => fatorAtual,
    getFatorAlvo: () => fatorAlvo,
    getPopulacaoAlvo: () => popAlvo,
    getCapacidadeTotal: () => 100000,
    getInfo: () => ({
      populacao: popAlvo,
      fator: fatorAtual,
      lotesExtras: lotesExp.length,
      lotesMacro: blocosMacro.length,
      instanciasMacroMax: pecasMacro.length * 4 + pecasMacroTorre.length * 2 + pecasMacroAvenida.length,
      estradas: estradasPedra.length + estradasTerra.length + avenidasMacro.length,
    }),
  };
}
