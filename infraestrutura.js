// Infraestrutura Evolutiva 3D PS1 em 8 Níveis (Lv.1 -> Lv.8) · Reinos da Muralha
// - Prefeitura Central (0, 0), Porto + Frota Animada, Escola/Treino, Fazendas (InstancedMesh),
//   Comércio/Grande Bolsa e Torres de Vigilância com Faróis Arcanos.
// - Ativação instantânea por visibilidade/contagem (0ms, zero reconstrução de geometria em runtime).
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1 } from './ps1.js';

export const MARCOS_NIVEL_CIDADE = Object.freeze([
  Object.freeze({ nivel: 1, minPop: 0, titulo: 'Vila Fundadora' }),
  Object.freeze({ nivel: 2, minPop: 100, titulo: 'Burgo Fortificado' }),
  Object.freeze({ nivel: 3, minPop: 500, titulo: 'Cidade Mercante' }),
  Object.freeze({ nivel: 4, minPop: 1000, titulo: 'Fortaleza Portuária' }),
  Object.freeze({ nivel: 5, minPop: 5000, titulo: 'Cidadela Arcana' }),
  Object.freeze({ nivel: 6, minPop: 10000, titulo: 'Metrópole da Muralha' }),
  Object.freeze({ nivel: 7, minPop: 50000, titulo: 'Capital dos Reinos' }),
  Object.freeze({ nivel: 8, minPop: 100000, titulo: 'Bastilha Imperial' }),
]);

/**
 * Calcula o nível da cidade (1..8) e metadados para a população informada.
 * @param {number} popLado
 * @returns {{ nivel: number, titulo: string, minPop: number, proximoMarco: { nivel: number, minPop: number, titulo: string, faltam: number } | null }}
 */
export function calcularNivelPorPop(popLado) {
  const pop = Math.max(0, Math.floor(Number(popLado) || 0));
  let atual = MARCOS_NIVEL_CIDADE[0];
  let idxAtual = 0;

  for (let i = MARCOS_NIVEL_CIDADE.length - 1; i >= 0; i--) {
    if (pop >= MARCOS_NIVEL_CIDADE[i].minPop) {
      atual = MARCOS_NIVEL_CIDADE[i];
      idxAtual = i;
      break;
    }
  }

  const prox = idxAtual < MARCOS_NIVEL_CIDADE.length - 1
    ? MARCOS_NIVEL_CIDADE[idxAtual + 1]
    : null;

  return {
    nivel: atual.nivel,
    titulo: atual.titulo,
    minPop: atual.minPop,
    proximoMarco: prox
      ? {
          nivel: prox.nivel,
          minPop: prox.minPop,
          titulo: prox.titulo,
          faltam: Math.max(0, prox.minPop - pop),
        }
      : null,
  };
}

function criarMat(cor, tipoTex, texturaPS1, opts = {}) {
  const m = matPS1(cor, tipoTex, opts);
  if (texturaPS1 && texturaPS1.isTexture && !opts.semTextura) {
    m.map = texturaPS1;
  }
  return m;
}

function criarTelhado2Aguas(largura, profundidade, altura, matTelh, matFrontao, matMad) {
  const g = new THREE.Group();
  const meiaLarg = largura * 0.5;
  const compAgua = Math.hypot(meiaLarg + 0.2, altura);
  const ang = Math.atan2(altura, meiaLarg);

  const aguaE = meshPS1(new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.36), matTelh, 0.85);
  aguaE.position.set(-meiaLarg * 0.5 - 0.04, altura * 0.5, 0);
  aguaE.rotation.z = ang;

  const aguaD = meshPS1(new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.36), matTelh, 0.85);
  aguaD.position.set(meiaLarg * 0.5 + 0.04, altura * 0.5, 0);
  aguaD.rotation.z = -ang;

  const cumeeira = meshPS1(new THREE.BoxGeometry(0.2, 0.18, profundidade + 0.44), matMad, 0.5);
  cumeeira.position.y = altura + 0.04;

  const shape = new THREE.Shape();
  shape.moveTo(-meiaLarg, 0);
  shape.lineTo(meiaLarg, 0);
  shape.lineTo(0, altura);
  shape.closePath();
  const frontaoGeo = new THREE.ExtrudeGeometry(shape, { depth: profundidade, bevelEnabled: false });
  frontaoGeo.translate(0, 0, -profundidade * 0.5);
  const frontao = meshPS1(frontaoGeo, matFrontao, 0.8);

  g.add(aguaE, aguaD, cumeeira, frontao);
  return g;
}

function criarMastroBandeira(altura, corBand, matFerro, matOuro) {
  const g = new THREE.Group();
  const mastro = meshPS1(new THREE.CylinderGeometry(0.05, 0.08, altura, 5), matFerro, 0.4);
  mastro.position.y = altura * 0.5;
  const ponta = meshPS1(new THREE.OctahedronGeometry(0.14, 0), matOuro, 0.3);
  ponta.position.y = altura + 0.12;
  const pano = meshPS1(new THREE.BoxGeometry(0.95, 0.55, 0.06), corBand, 0.45);
  pano.position.set(0.52, altura - 0.38, 0);
  g.add(mastro, ponta, pano);
  return { grupo: g, pano };
}

function criarPaletaMateriais(texturaPS1) {
  return {
    pedra: criarMat(0x7d7580, 'pedra', texturaPS1),
    pedraClara: criarMat(0x9d95a4, 'pedra', texturaPS1),
    pedraEscura: criarMat(0x4a4353, 'pedra', texturaPS1),
    calcada: criarMat(0x887f82, 'chao_pedra', texturaPS1),
    reboco: criarMat(0xd4c6ac, 'tecido', texturaPS1),
    terra: criarMat(0x694d34, 'chao_pedra', texturaPS1),
    madeira: criarMat(0x764f30, 'madeira', texturaPS1),
    madeiraEscura: criarMat(0x442b1a, 'madeira', texturaPS1),
    ferro: criarMat(0x525866, 'metal', texturaPS1),
    ouro: criarMat(0xf0c456, 'metal', texturaPS1),
    trigo: criarMat(0xe2bc4a, 'tecido', texturaPS1),
    palha: criarMat(0xd4ae6a, 'tecido', texturaPS1),
    vela: criarMat(0xede2cb, 'tecido', texturaPS1, { doubleSide: true }),
    aguaPorto: criarMat(0x2d74b8, 'ruido', texturaPS1, { semTextura: true, emissive: 0x133c66, emissiveIntensity: 0.42 }),

    telhadoSol: criarMat(0xa82a32, 'tecido', texturaPS1),
    telhadoUmb: criarMat(0x3a2a8c, 'manto_arcano', texturaPS1),
    telhadoPref: criarMat(0x8e2434, 'manto_arcano', texturaPS1, { doubleSide: true }),

    bandeiraSol: criarMat(0xc43238, 'manto_arcano', texturaPS1, { doubleSide: true }),
    bandeiraUmb: criarMat(0x4b38b8, 'manto_arcano', texturaPS1, { doubleSide: true }),
    bandeiraImp: criarMat(0xd4a438, 'manto_arcano', texturaPS1, { doubleSide: true }),

    toldoVermelho: criarMat(0xb82e36, 'tecido', texturaPS1, { doubleSide: true }),
    toldoAzul: criarMat(0x2e5eb8, 'tecido', texturaPS1, { doubleSide: true }),
    toldoDourado: criarMat(0xd8a632, 'tecido', texturaPS1, { doubleSide: true }),
    toldoBranco: criarMat(0xeae0cc, 'tecido', texturaPS1, { doubleSide: true }),

    fogo: criarMat(0xff8e24, 'ruido', texturaPS1, { semTextura: true, emissive: 0xff6a10, emissiveIntensity: 2.1 }),
    vitral: criarMat(0x66e8ff, 'ruido', texturaPS1, { semTextura: true, emissive: 0x38c4ff, emissiveIntensity: 1.25 }),
    cristalSol: criarMat(0xffc64a, 'ruido', texturaPS1, { semTextura: true, emissive: 0xff9d22, emissiveIntensity: 1.6 }),
    cristalUmb: criarMat(0x55ffe0, 'ruido', texturaPS1, { semTextura: true, emissive: 0x22e0be, emissiveIntensity: 1.6 }),
    cristalImp: criarMat(0xffe074, 'ruido', texturaPS1, { semTextura: true, emissive: 0xffb830, emissiveIntensity: 1.85 }),
    lanternaNavioSol: criarMat(0xffcf5a, 'ruido', texturaPS1, { semTextura: true, emissive: 0xff9a24, emissiveIntensity: 1.4 }),
    lanternaNavioUmb: criarMat(0x64ffe6, 'ruido', texturaPS1, { semTextura: true, emissive: 0x26e6c8, emissiveIntensity: 1.4 }),
    haloImp: new THREE.MeshBasicMaterial({
      color: 0xffd268,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

/**
 * Constrói os grupos evolutivos da Prefeitura Central (0, 0) para Lv.2 -> Lv.8.
 * Preserva a entrada frontal (z = +3.1..+4.2), o @prefeito e o relógio frontal.
 */
function construirPrefeituraEvolucao(mats) {
  const grupo = new THREE.Group();
  grupo.name = 'infra_prefeitura';

  const camadas = {};
  for (let lv = 2; lv <= 8; lv++) {
    const g = new THREE.Group();
    g.name = `pref_lv${lv}`;
    g.visible = false;
    grupo.add(g);
    camadas[lv] = g;
  }

  const bandeiras = [];
  const braseiros = [];

  // Lv.2: Escadaria dupla frontal + 2 estátuas guardiãs + mastros com bandeiras
  {
    const g = camadas[2];
    for (const sx of [-1, 1]) {
      for (let deg = 0; deg < 3; deg++) {
        const degrau = meshPS1(new THREE.BoxGeometry(1.5, 0.22, 0.72), mats.pedraClara, 0.7);
        degrau.position.set(sx * 2.25, 0.11 + deg * 0.22, 4.75 - deg * 0.58);
        g.add(degrau);
      }
      const corrimao = meshPS1(new THREE.BoxGeometry(0.22, 0.75, 2.0), mats.pedraEscura, 0.6);
      corrimao.position.set(sx * 3.05, 0.52, 4.1);
      g.add(corrimao);

      // Estátua guardiã
      const ped = meshPS1(new THREE.BoxGeometry(0.95, 0.9, 0.95), mats.pedraEscura, 0.6);
      ped.position.set(sx * 3.55, 0.45, 4.75);
      const corpo = meshPS1(new THREE.CylinderGeometry(0.28, 0.36, 1.35, 6), mats.pedraClara, 0.5);
      corpo.position.set(sx * 3.55, 1.58, 4.75);
      const cabeca = meshPS1(new THREE.OctahedronGeometry(0.24, 0), mats.ouro, 0.4);
      cabeca.position.set(sx * 3.55, 2.42, 4.75);
      const lanca = meshPS1(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 4), mats.ouro, 0.35);
      lanca.position.set(sx * 3.15, 1.85, 4.85);
      g.add(ped, corpo, cabeca, lanca);
    }

    const posMastros = [
      [-4.7, 3.8], [4.7, 3.8],
      [-4.7, -3.8], [4.7, -3.8],
    ];
    for (const [mx, mz] of posMastros) {
      const m = criarMastroBandeira(5.4, mats.telhadoPref, mats.ferro, mats.ouro);
      m.grupo.position.set(mx, 0.18, mz);
      g.add(m.grupo);
      bandeiras.push(m.pano);
    }
  }

  // Lv.3: Alas laterais Leste/Oeste com passagem aberta em z=0 + balcão de discursos frontal
  {
    const g = camadas[3];
    for (const sx of [-1, 1]) {
      // Dois pavilhões laterais flanqueando o caminho Leste-Oeste (z = ±3.2)
      for (const sz of [-1, 1]) {
        const pav = meshPS1(new THREE.BoxGeometry(2.8, 3.6, 2.5), mats.pedraClara, 0.95);
        pav.position.set(sx * 5.2, 1.8, sz * 3.35);
        const col = meshPS1(new THREE.CylinderGeometry(0.26, 0.32, 3.6, 6), mats.pedraEscura, 0.6);
        col.position.set(sx * 6.35, 1.8, sz * 2.3);
        const jan = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.7), mats.vitral);
        jan.position.set(sx * 6.62, 2.1, sz * 3.35);
        g.add(pav, col, jan);
      }
      // Galeria elevada cruzando sobre a calçada Leste-Oeste (y = 3.5..5.1)
      const ponteAla = meshPS1(new THREE.BoxGeometry(2.7, 1.65, 9.2), mats.pedra, 1.0);
      ponteAla.position.set(sx * 5.2, 4.35, 0);
      const telhAla = criarTelhado2Aguas(9.2, 2.7, 1.45, mats.telhadoPref, mats.pedraClara, mats.madeiraEscura);
      telhAla.rotation.y = Math.PI * 0.5;
      telhAla.position.set(sx * 5.2, 5.18, 0);
      g.add(ponteAla, telhAla);
    }

    // Balcão de discursos acima do portal frontal (y = 3.85, z = 3.6)
    const balcaoPiso = meshPS1(new THREE.BoxGeometry(3.2, 0.28, 1.25), mats.pedraClara, 0.7);
    balcaoPiso.position.set(0, 3.82, 3.65);
    const parapeito = meshPS1(new THREE.BoxGeometry(3.2, 0.55, 0.18), mats.pedraEscura, 0.55);
    parapeito.position.set(0, 4.22, 4.2);
    const friso = meshPS1(new THREE.BoxGeometry(3.3, 0.14, 0.24), mats.ouro, 0.45);
    friso.position.set(0, 4.52, 4.2);
    for (const sx of [-1.35, 1.35]) {
      const pilastra = meshPS1(new THREE.BoxGeometry(0.24, 0.6, 1.1), mats.pedraEscura, 0.5);
      pilastra.position.set(sx, 3.45, 3.6);
      g.add(pilastra);
    }
    g.add(balcaoPiso, parapeito, friso);
  }

  // Lv.4: Cúpulas secundárias + 4 braseiros elevados
  {
    const g = camadas[4];
    for (const sx of [-1, 1]) {
      const tambor = meshPS1(new THREE.CylinderGeometry(1.15, 1.25, 1.1, 8), mats.pedraClara, 0.75);
      tambor.position.set(sx * 5.2, 6.45, 0);
      const cupula = meshPS1(new THREE.ConeGeometry(1.38, 1.7, 8), mats.telhadoPref, 0.8);
      cupula.position.set(sx * 5.2, 7.85, 0);
      const ponta = meshPS1(new THREE.OctahedronGeometry(0.28, 0), mats.ouro, 0.4);
      ponta.position.set(sx * 5.2, 8.88, 0);
      g.add(tambor, cupula, ponta);
    }

    for (const [bx, bz] of [[-5.9, 5.2], [5.9, 5.2], [-5.9, -5.2], [5.9, -5.2]]) {
      const col = meshPS1(new THREE.CylinderGeometry(0.36, 0.48, 1.9, 6), mats.pedraEscura, 0.6);
      col.position.set(bx, 0.95, bz);
      const bacia = meshPS1(new THREE.CylinderGeometry(0.62, 0.36, 0.4, 6), mats.ferro, 0.45);
      bacia.position.set(bx, 2.08, bz);
      const fogo = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 6), mats.fogo);
      fogo.position.set(bx, 2.68, bz);
      g.add(col, bacia, fogo);
      braseiros.push(fogo);
    }
  }

  // Lv.5: Anel de vitrais emissivos + torre central elevada (+5m)
  {
    const g = camadas[5];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      // Preserva a face frontal do relógio (ang = pi/2)
      if (Math.abs(Math.sin(ang) - 1) < 0.08 && Math.abs(Math.cos(ang)) < 0.25) continue;
      const vx = Math.cos(ang) * 2.02;
      const vz = Math.sin(ang) * 2.02;
      const vitral = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.85, 0.14), mats.vitral);
      vitral.position.set(vx, 5.8, vz);
      vitral.rotation.y = -ang + Math.PI * 0.5;
      g.add(vitral);
    }

    // Extensão +5m acima do telhado base (y = 10.6 -> 17.4)
    const tamborAlto = meshPS1(new THREE.CylinderGeometry(1.38, 1.62, 4.2, 8), mats.pedraClara, 0.95);
    tamborAlto.position.y = 12.7;
    const cintaOuro = meshPS1(new THREE.CylinderGeometry(1.58, 1.58, 0.32, 8), mats.ouro, 0.55);
    cintaOuro.position.y = 14.8;
    const telhAlto = meshPS1(new THREE.ConeGeometry(1.85, 2.8, 8), mats.telhadoPref, 0.9);
    telhAlto.position.y = 16.35;
    g.add(tamborAlto, cintaOuro, telhAlto);
  }

  // Lv.6: 4 torres altas nos cantos com cúpulas douradas/arcanas
  {
    const g = camadas[6];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * 6.0;
        const tz = sz * 6.0;
        const baseT = meshPS1(new THREE.CylinderGeometry(0.98, 1.22, 10.5, 8), mats.pedraEscura, 1.0);
        baseT.position.set(tx, 5.25, tz);
        const colar = meshPS1(new THREE.CylinderGeometry(1.22, 1.05, 0.55, 8), mats.pedraClara, 0.7);
        colar.position.set(tx, 10.7, tz);
        const lanterna = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 6), mats.vitral);
        lanterna.position.set(tx, 11.4, tz);
        const cupula = meshPS1(new THREE.ConeGeometry(1.25, 2.1, 8), mats.ouro, 0.7);
        cupula.position.set(tx, 12.95, tz);
        const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), mats.cristalImp);
        cristal.position.set(tx, 14.25, tz);
        g.add(baseT, colar, lanterna, cupula, cristal);
      }
    }
  }

  // Lv.7: Muralha ornamental interna + 6 pináculos + halo luminoso giratório
  let anelHalo = null;
  {
    const g = camadas[7];
    // 4 trechos curvos diagonais da muralha interna (r = 8.4, preservando os 4 eixos N/S/E/W)
    for (const angDeg of [45, 135, 225, 315]) {
      const ang = (angDeg * Math.PI) / 180;
      const mx = Math.cos(ang) * 8.2;
      const mz = Math.sin(ang) * 8.2;
      const muro = meshPS1(new THREE.BoxGeometry(4.4, 2.2, 0.65), mats.pedra, 0.9);
      muro.position.set(mx, 1.1, mz);
      muro.rotation.y = -ang + Math.PI * 0.5;
      g.add(muro);

      for (const off of [-1.4, 0, 1.4]) {
        const px = mx + Math.cos(ang + Math.PI * 0.5) * off;
        const pz = mz + Math.sin(ang + Math.PI * 0.5) * off;
        const ameia = meshPS1(new THREE.BoxGeometry(0.72, 0.55, 0.72), mats.pedraClara, 0.6);
        ameia.position.set(px, 2.45, pz);
        ameia.rotation.y = -ang + Math.PI * 0.5;
        g.add(ameia);
      }
    }

    // 6 pináculos góticos
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(ang) * 4.4;
      const pz = Math.sin(ang) * 4.4;
      const haste = meshPS1(new THREE.CylinderGeometry(0.24, 0.38, 12.2, 6), mats.pedraClara, 0.8);
      haste.position.set(px, 6.1, pz);
      const agulha = meshPS1(new THREE.ConeGeometry(0.45, 3.2, 6), mats.ouro, 0.65);
      agulha.position.set(px, 13.8, pz);
      g.add(haste, agulha);
    }

    // Halo luminoso giratório no topo
    anelHalo = new THREE.Group();
    anelHalo.position.y = 18.2;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.1, 6, 16), mats.haloImp);
    aro.rotation.x = Math.PI * 0.5;
    anelHalo.add(aro);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const gema = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mats.cristalImp);
      gema.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75);
      anelHalo.add(gema);
    }
    g.add(anelHalo);
  }

  // Lv.8: Bastilha Imperial colossal (y ~ 26m), pilares gigantes, coroa e cascata de estandartes
  let coroaImperial = null;
  let cristalTopo = null;
  {
    const g = camadas[8];

    // 4 pilares gigantes (arcobotantes) nos cantos externos
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * 7.25;
        const pz = sz * 7.25;
        const pilar = meshPS1(new THREE.BoxGeometry(1.45, 18.6, 1.45), mats.pedraEscura, 1.1);
        pilar.position.set(px, 9.3, pz);
        const capitel = meshPS1(new THREE.BoxGeometry(1.85, 0.8, 1.85), mats.ouro, 0.6);
        capitel.position.set(px, 18.8, pz);
        g.add(pilar, capitel);

        // Arco inclinado ligando o pilar à cidadela aérea
        const viga = meshPS1(new THREE.BoxGeometry(0.75, 0.85, 6.8), mats.pedraClara, 0.9);
        viga.position.set(sx * 4.5, 17.6, sz * 4.5);
        viga.rotation.y = Math.atan2(sx, sz);
        viga.rotation.x = 0.28;
        g.add(viga);

        // Cascata de estandartes imperiais visível de toda a ilha
        const est = meshPS1(new THREE.BoxGeometry(1.35, 8.2, 0.08), mats.bandeiraImp, 0.6);
        est.position.set(sx * 6.0, 12.2, sz * 6.0);
        est.rotation.y = Math.atan2(sx, sz);
        g.add(est);
        bandeiras.push(est);
      }
    }

    // Coroa arquitetônica imperial (y = 17.6 .. 22.8)
    const cidadela = meshPS1(new THREE.CylinderGeometry(3.2, 2.6, 3.6, 8), mats.pedraClara, 1.1);
    cidadela.position.y = 19.3;
    const cinturaVitral = new THREE.Mesh(new THREE.CylinderGeometry(3.32, 3.32, 0.75, 8), mats.vitral);
    cinturaVitral.position.y = 19.6;
    const coroaBase = meshPS1(new THREE.CylinderGeometry(3.6, 3.4, 0.65, 8), mats.ouro, 0.75);
    coroaBase.position.y = 21.3;
    g.add(cidadela, cinturaVitral, coroaBase);

    // 8 pontas da coroa + pináculo imperial até y ~ 26m
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dente = meshPS1(new THREE.ConeGeometry(0.45, 1.8, 4), mats.ouro, 0.5);
      dente.position.set(Math.cos(a) * 3.15, 22.4, Math.sin(a) * 3.15);
      g.add(dente);
    }

    const agulhaSuprema = meshPS1(new THREE.ConeGeometry(1.65, 4.2, 8), mats.telhadoPref, 0.9);
    agulhaSuprema.position.y = 23.4;
    g.add(agulhaSuprema);

    coroaImperial = new THREE.Group();
    coroaImperial.position.y = 24.4;
    const aroSupremo = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.14, 6, 16), mats.haloImp);
    aroSupremo.rotation.x = Math.PI * 0.5;
    coroaImperial.add(aroSupremo);
    g.add(coroaImperial);

    cristalTopo = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 0), mats.cristalImp);
    cristalTopo.position.y = 26.1;
    g.add(cristalTopo);
  }

  return {
    grupo,
    braseiros,
    bandeiras,
    anelHalo,
    coroaImperial,
    cristalTopo,
    atualizarNivel(nv) {
      for (let i = 2; i <= 8; i++) {
        camadas[i].visible = nv >= i;
      }
    },
  };
}

/**
 * Cria um navio PS1 low-poly por categoria: 'bote', 'pesqueiro', 'caravela', 'galeao', 'fragata'.
 */
function criarNavio(tipo, isSol, mats) {
  const root = new THREE.Group();
  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const matTelh = isSol ? mats.telhadoSol : mats.telhadoUmb;
  const matBand = isSol ? mats.bandeiraSol : mats.bandeiraUmb;
  const matLant = isSol ? mats.lanternaNavioSol : mats.lanternaNavioUmb;

  if (tipo === 'bote') {
    const casco = meshPS1(new THREE.BoxGeometry(0.85, 0.32, 1.85), mats.madeira, 0.5);
    casco.position.y = 0.14;
    const banco = meshPS1(new THREE.BoxGeometry(0.72, 0.08, 0.35), mats.madeiraEscura, 0.4);
    banco.position.y = 0.3;
    hullGroup.add(casco, banco);
    return { root, hullGroup, velas: [], lanternas: [] };
  }

  if (tipo === 'pesqueiro') {
    const casco = meshPS1(new THREE.BoxGeometry(1.25, 0.52, 2.9), mats.madeira, 0.6);
    casco.position.y = 0.24;
    const proa = meshPS1(new THREE.ConeGeometry(0.75, 1.1, 4), mats.madeiraEscura, 0.5);
    proa.rotation.x = Math.PI * 0.5;
    proa.rotation.y = Math.PI * 0.25;
    proa.position.set(0, 0.28, 1.78);
    const mastro = meshPS1(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 5), mats.madeiraEscura, 0.4);
    mastro.position.set(0, 1.35, 0.15);
    const vela = meshPS1(new THREE.BoxGeometry(1.15, 1.05, 0.06), mats.vela, 0.5);
    vela.position.set(0, 1.5, 0.24);
    const lant = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), matLant);
    lant.position.set(0, 0.85, -1.32);
    hullGroup.add(casco, proa, mastro, vela, lant);
    return { root, hullGroup, velas: [vela], lanternas: [lant] };
  }

  const velas = [];
  const lanternas = [];
  const escala = tipo === 'galeao' ? 1.42 : (tipo === 'fragata' ? 1.15 : 1.0);
  hullGroup.scale.setScalar(escala);

  const casco = meshPS1(new THREE.BoxGeometry(1.85, 0.88, 4.4), mats.madeira, 0.8);
  casco.position.y = 0.42;
  const quilha = meshPS1(new THREE.BoxGeometry(1.5, 0.35, 4.0), mats.madeiraEscura, 0.7);
  quilha.position.y = 0.12;
  const popa = meshPS1(new THREE.BoxGeometry(1.78, 0.75, 1.25), matTelh, 0.65);
  popa.position.set(0, 1.1, -1.5);
  const proa = meshPS1(new THREE.ConeGeometry(1.1, 1.5, 4), mats.madeiraEscura, 0.65);
  proa.rotation.x = Math.PI * 0.5;
  proa.rotation.y = Math.PI * 0.25;
  proa.position.set(0, 0.52, 2.75);
  const gurupes = meshPS1(new THREE.CylinderGeometry(0.05, 0.08, 1.6, 5), mats.madeiraEscura, 0.45);
  gurupes.rotation.x = Math.PI * 0.36;
  gurupes.position.set(0, 1.05, 2.95);
  hullGroup.add(casco, quilha, popa, proa, gurupes);

  const numMastros = tipo === 'galeao' ? 3 : 2;
  const zMastros = tipo === 'galeao' ? [-1.1, 0.2, 1.5] : [-0.8, 1.1];
  const altMastros = tipo === 'galeao' ? [3.2, 4.1, 3.0] : [2.8, 3.5];

  for (let i = 0; i < numMastros; i++) {
    const zm = zMastros[i];
    const am = altMastros[i];
    const mastro = meshPS1(new THREE.CylinderGeometry(0.07, 0.11, am, 5), mats.madeiraEscura, 0.5);
    mastro.position.set(0, 0.75 + am * 0.5, zm);
    const verga = meshPS1(new THREE.BoxGeometry(1.9, 0.09, 0.09), mats.madeira, 0.4);
    verga.position.set(0, 0.95 + am * 0.62, zm + 0.1);
    const vela = meshPS1(new THREE.BoxGeometry(1.75, am * 0.52, 0.08), mats.vela, 0.6);
    vela.position.set(0, 0.95 + am * 0.36, zm + 0.14);
    const flâmula = meshPS1(new THREE.BoxGeometry(0.65, 0.28, 0.05), matBand, 0.4);
    flâmula.position.set(0.32, 0.75 + am, zm);
    hullGroup.add(mastro, verga, vela, flâmula);
    velas.push(vela);
  }

  for (const sx of [-0.62, 0.62]) {
    const lant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), matLant);
    lant.position.set(sx, 1.65, -2.18);
    hullGroup.add(lant);
    lanternas.push(lant);
  }

  return { root, hullGroup, velas, lanternas };
}

/**
 * Porto & Frota de Navios Animados (crescendo mar adentro a partir de (±84, +28) até z = +65).
 */
function construirPortoEFrota(faccao, mats) {
  const isSol = faccao === 'solaris';
  const lado = isSol ? -1 : 1;
  const pxPorto = lado * 84;
  const matTelh = isSol ? mats.telhadoSol : mats.telhadoUmb;
  const matBand = isSol ? mats.bandeiraSol : mats.bandeiraUmb;
  const matLant = isSol ? mats.lanternaNavioSol : mats.lanternaNavioUmb;

  const grupo = new THREE.Group();
  grupo.name = `infra_porto_${faccao}`;
  grupo.position.set(pxPorto, 0, 0);

  const camadas = {};
  for (let lv = 1; lv <= 8; lv++) {
    const g = new THREE.Group();
    g.name = `porto_${faccao}_lv${lv}`;
    g.visible = false;
    grupo.add(g);
    camadas[lv] = g;
  }

  const navios = [];

  // Lv.1: 1 bote a remo balançando na bacia inicial (z ~ 31.8)
  {
    const bote = criarNavio('bote', isSol, mats);
    bote.root.position.set(-lado * 1.45, 0.08, 31.8);
    camadas[1].add(bote.root);
    navios.push({ ...bote, modo: 'ancorado', baseX: -lado * 1.45, baseZ: 31.8, fase: 0.4, nivelMin: 1 });
  }

  // Lv.2: Cais de pedra estendido + canal portuário + 2 barcos pesqueiros
  {
    const g = camadas[2];
    const agua = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.08, 10.5), mats.aguaPorto);
    agua.position.set(0, 0.055, 39.2);
    g.add(agua);

    for (const sx of [-5.4, 5.4]) {
      const caisLat = meshPS1(new THREE.BoxGeometry(1.6, 0.36, 10.5), mats.pedraEscura, 1.0);
      caisLat.position.set(sx, 0.18, 39.2);
      g.add(caisLat);
    }

    for (let i = 0; i < 2; i++) {
      const pesq = criarNavio('pesqueiro', isSol, mats);
      const bx = (i === 0 ? -2.4 : 2.3) * lado;
      const bz = 37.8 + i * 2.8;
      pesq.root.position.set(bx, 0.08, bz);
      g.add(pesq.root);
      navios.push({ ...pesq, modo: 'ancorado', baseX: bx, baseZ: bz, fase: 1.3 + i * 1.9, nivelMin: 2 });
    }
  }

  // Lv.3: Doca dupla + extensão até z = 52 + 1 Caravela navegando
  {
    const g = camadas[3];
    const agua = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.08, 9.5), mats.aguaPorto);
    agua.position.set(0, 0.055, 48.6);
    g.add(agua);

    for (const sx of [-4.6, 4.6]) {
      const doca = meshPS1(new THREE.BoxGeometry(1.75, 0.28, 12.2), mats.madeira, 0.85);
      doca.position.set(sx, 0.24, 41.2);
      const poste = meshPS1(new THREE.CylinderGeometry(0.1, 0.12, 1.8, 5), mats.madeiraEscura, 0.5);
      poste.position.set(sx, 0.95, 46.8);
      const lant = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), matLant);
      lant.position.set(sx, 1.95, 46.8);
      g.add(doca, poste, lant);
    }

    const car1 = criarNavio('caravela', isSol, mats);
    g.add(car1.root);
    navios.push({
      ...car1,
      modo: 'elipse',
      cx: 0,
      cz: 44.5,
      rx: 3.1,
      rz: 5.4,
      vel: 0.34,
      fase: 0.2,
      nivelMin: 3,
    });
  }

  // Lv.4: Guindaste de madeira / estaleiro + 2ª Caravela
  {
    const g = camadas[4];
    const baseEst = meshPS1(new THREE.BoxGeometry(3.2, 0.35, 5.2), mats.pedra, 0.9);
    baseEst.position.set(-lado * 6.8, 0.18, 41.5);
    const armazem = meshPS1(new THREE.BoxGeometry(2.6, 2.0, 3.8), mats.madeira, 0.8);
    armazem.position.set(-lado * 7.2, 1.18, 39.8);
    const telArm = criarTelhado2Aguas(2.6, 3.8, 1.1, matTelh, mats.reboco, mats.madeiraEscura);
    telArm.position.set(-lado * 7.2, 2.18, 39.8);

    // Guindaste
    const torreG = meshPS1(new THREE.CylinderGeometry(0.18, 0.25, 3.8, 6), mats.madeiraEscura, 0.5);
    torreG.position.set(-lado * 5.6, 2.1, 43.2);
    const bracoG = meshPS1(new THREE.BoxGeometry(3.4, 0.22, 0.22), mats.madeira, 0.5);
    bracoG.position.set(-lado * 4.4, 3.85, 43.2);
    bracoG.rotation.z = lado * 0.18;
    const caboG = meshPS1(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 4), mats.ferro, 0.3);
    caboG.position.set(-lado * 3.1, 3.1, 43.2);
    const carga = meshPS1(new THREE.BoxGeometry(0.85, 0.75, 0.85), mats.madeira, 0.45);
    carga.position.set(-lado * 3.1, 2.2, 43.2);
    g.add(baseEst, armazem, telArm, torreG, bracoG, caboG, carga);

    const car2 = criarNavio('caravela', isSol, mats);
    g.add(car2.root);
    navios.push({
      ...car2,
      modo: 'elipse',
      cx: 0,
      cz: 46.5,
      rx: 4.4,
      rz: 5.8,
      vel: -0.28,
      fase: 2.8,
      nivelMin: 4,
    });
  }

  // Lv.5: Molhe em L + bacia até z = 59 + 1 Galeão Mercante
  {
    const g = camadas[5];
    const agua = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.08, 8.2), mats.aguaPorto);
    agua.position.set(0, 0.055, 55.8);
    g.add(agua);

    const molheLado = meshPS1(new THREE.BoxGeometry(1.9, 0.65, 11.5), mats.pedraEscura, 1.0);
    molheLado.position.set(lado * 8.4, 0.32, 51.0);
    const molhePonta = meshPS1(new THREE.BoxGeometry(6.8, 0.65, 1.9), mats.pedraEscura, 1.0);
    molhePonta.position.set(lado * 5.8, 0.32, 56.2);
    const marcoMolhe = meshPS1(new THREE.CylinderGeometry(0.55, 0.72, 2.6, 6), mats.pedraClara, 0.7);
    marcoMolhe.position.set(lado * 2.8, 1.3, 56.2);
    const chamaMolhe = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matLant);
    chamaMolhe.position.set(lado * 2.8, 2.85, 56.2);
    g.add(molheLado, molhePonta, marcoMolhe, chamaMolhe);

    const gal1 = criarNavio('galeao', isSol, mats);
    g.add(gal1.root);
    navios.push({
      ...gal1,
      modo: 'elipse',
      cx: 0,
      cz: 52.0,
      rx: 6.2,
      rz: 6.4,
      vel: 0.22,
      fase: 1.0,
      nivelMin: 5,
    });
  }

  // Lv.6: Quebra-mares estendido até z = 65 + 2º Galeão
  {
    const g = camadas[6];
    const agua = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.08, 7.6), mats.aguaPorto);
    agua.position.set(0, 0.055, 61.6);
    g.add(agua);

    const quebraOeste = meshPS1(new THREE.BoxGeometry(2.2, 0.95, 14.2), mats.pedraEscura, 1.1);
    quebraOeste.position.set(-lado * 10.6, 0.45, 57.5);
    g.add(quebraOeste);

    const gal2 = criarNavio('galeao', isSol, mats);
    g.add(gal2.root);
    navios.push({
      ...gal2,
      modo: 'elipse',
      cx: 0,
      cz: 55.2,
      rx: 7.4,
      rz: 7.2,
      vel: -0.2,
      fase: 4.1,
      nivelMin: 6,
    });
  }

  // Lv.7: Quebra-mares duplo completo + 3ª Caravela
  {
    const g = camadas[7];
    const quebraLeste = meshPS1(new THREE.BoxGeometry(2.2, 0.95, 14.2), mats.pedraEscura, 1.1);
    quebraLeste.position.set(lado * 10.6, 0.45, 57.5);
    for (const sx of [-1, 1]) {
      const torreQ = meshPS1(new THREE.CylinderGeometry(0.95, 1.15, 3.6, 6), mats.pedraClara, 0.85);
      torreQ.position.set(sx * 10.6, 1.8, 64.2);
      const cupQ = meshPS1(new THREE.ConeGeometry(1.15, 1.4, 6), matTelh, 0.75);
      cupQ.position.set(sx * 10.6, 4.3, 64.2);
      g.add(torreQ, cupQ);
    }
    g.add(quebraLeste);

    const car3 = criarNavio('caravela', isSol, mats);
    g.add(car3.root);
    navios.push({
      ...car3,
      modo: 'elipse',
      cx: 0,
      cz: 58.2,
      rx: 6.4,
      rz: 4.8,
      vel: 0.31,
      fase: 5.0,
      nivelMin: 7,
    });
  }

  // Lv.8: Porto Imperial + Portal Marítimo + 3º Galeão + 2 Fragatas (Total = 8 Navios em comboio!)
  {
    const g = camadas[8];
    for (const sx of [-1, 1]) {
      const pilastro = meshPS1(new THREE.BoxGeometry(2.2, 7.2, 2.2), mats.pedraClara, 1.0);
      pilastro.position.set(sx * 8.6, 3.6, 64.4);
      const orbe = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), matLant);
      orbe.position.set(sx * 8.6, 7.8, 64.4);
      const est = meshPS1(new THREE.BoxGeometry(1.0, 3.2, 0.08), matBand, 0.5);
      est.position.set(sx * 8.6, 5.2, 65.58);
      g.add(pilastro, orbe, est);
    }

    const gal3 = criarNavio('galeao', isSol, mats);
    g.add(gal3.root);
    navios.push({
      ...gal3,
      modo: 'elipse',
      cx: 0,
      cz: 53.5,
      rx: 8.2,
      rz: 8.6,
      vel: 0.17,
      fase: 2.2,
      nivelMin: 8,
    });

    for (let f = 0; f < 2; f++) {
      const frag = criarNavio('fragata', isSol, mats);
      g.add(frag.root);
      navios.push({
        ...frag,
        modo: 'elipse',
        cx: 0,
        cz: 49.5 + f * 7.5,
        rx: 5.6 + f * 1.4,
        rz: 6.2 + f * 1.0,
        vel: f === 0 ? -0.26 : 0.25,
        fase: 0.9 + f * 3.1,
        nivelMin: 8,
      });
    }
  }

  return {
    grupo,
    navios,
    matLant,
    atualizarNivel(nv) {
      for (let i = 1; i <= 8; i++) {
        camadas[i].visible = nv >= i;
      }
    },
  };
}

/**
 * Escola & Centro de Treino por ilha em (±76, -15).
 */
function construirEscolaCentroTreino(faccao, mats) {
  const isSol = faccao === 'solaris';
  const lado = isSol ? -1 : 1;
  const matTelh = isSol ? mats.telhadoSol : mats.telhadoUmb;
  const matCristal = isSol ? mats.cristalSol : mats.cristalUmb;

  const grupo = new THREE.Group();
  grupo.name = `infra_escola_${faccao}`;
  grupo.position.set(lado * 76, 0, -15);

  const camadas = {};
  for (let lv = 2; lv <= 8; lv++) {
    const g = new THREE.Group();
    g.name = `escola_${faccao}_lv${lv}`;
    g.visible = false;
    grupo.add(g);
    camadas[lv] = g;
  }

  const cristaisFlutuantes = [];

  // Lv.2: Alas laterais em pedra + alvos de arqueiro
  {
    const g = camadas[2];
    for (const sx of [-1, 1]) {
      const ala = meshPS1(new THREE.BoxGeometry(2.1, 2.1, 2.5), mats.pedraClara, 0.85);
      ala.position.set(sx * 3.15, 1.05, -2.0);
      const telh = criarTelhado2Aguas(2.1, 2.5, 1.0, matTelh, mats.reboco, mats.madeiraEscura);
      telh.position.set(sx * 3.15, 2.1, -2.0);
      g.add(ala, telh);
    }

    for (let i = -1; i <= 1; i++) {
      const tx = i * 1.45;
      const tz = 4.35;
      const haste = meshPS1(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 5), mats.madeiraEscura, 0.4);
      haste.position.set(tx, 0.62, tz);
      const alvo = meshPS1(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 8), mats.palha, 0.4);
      alvo.rotation.x = Math.PI * 0.5;
      alvo.position.set(tx, 1.05, tz - 0.08);
      const centroAlvo = meshPS1(new THREE.CylinderGeometry(0.16, 0.16, 0.15, 6), mats.toldoVermelho, 0.3);
      centroAlvo.rotation.x = Math.PI * 0.5;
      centroAlvo.position.set(tx, 1.05, tz - 0.1);
      g.add(haste, alvo, centroAlvo);
    }
  }

  // Lv.3: 2º andar + círculo rúnico brilhante de treino
  {
    const g = camadas[3];
    const andar2 = meshPS1(new THREE.BoxGeometry(4.2, 2.0, 3.0), mats.reboco, 0.9);
    andar2.position.set(0, 3.3, -2.0);
    const telh2 = criarTelhado2Aguas(4.4, 3.2, 1.6, matTelh, mats.reboco, mats.madeiraEscura);
    telh2.position.set(0, 4.3, -2.0);
    g.add(andar2, telh2);

    const runaAnel = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.35, 16), matCristal);
    runaAnel.rotation.x = -Math.PI * 0.5;
    runaAnel.position.set(0, 0.08, 1.4);
    g.add(runaAnel);
  }

  // Lv.4: Pátio cercado de quartel
  {
    const g = camadas[4];
    for (const sx of [-1, 1]) {
      const muroL = meshPS1(new THREE.BoxGeometry(0.55, 1.75, 10.6), mats.pedraEscura, 0.9);
      muroL.position.set(sx * 6.5, 0.88, -0.5);
      const muroF = meshPS1(new THREE.BoxGeometry(4.2, 1.75, 0.55), mats.pedraEscura, 0.9);
      muroF.position.set(sx * 4.4, 0.88, 4.8);
      g.add(muroL, muroF);
    }
    const muroFundo = meshPS1(new THREE.BoxGeometry(13.2, 2.0, 0.6), mats.pedraEscura, 1.0);
    muroFundo.position.set(0, 1.0, -5.8);
    g.add(muroFundo);
  }

  // Lv.5: 4 obeliscos de cristal emissivos
  {
    const g = camadas[5];
    for (const sx of [-1, 1]) {
      for (const sz of [-4.9, 4.0]) {
        const base = meshPS1(new THREE.BoxGeometry(0.9, 0.65, 0.9), mats.pedraClara, 0.6);
        base.position.set(sx * 5.2, 0.32, sz);
        const ob = meshPS1(new THREE.CylinderGeometry(0.18, 0.38, 2.5, 4), mats.pedraEscura, 0.6);
        ob.position.set(sx * 5.2, 1.85, sz);
        const ponta = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), matCristal);
        ponta.position.set(sx * 5.2, 3.45, sz);
        g.add(base, ob, ponta);
      }
    }
  }

  // Lv.6: Coliseu de Treino circular
  {
    const g = camadas[6];
    const segs = 12;
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      // Abertura Sul para entrada
      if (Math.sin(ang) > 0.82 && Math.abs(Math.cos(ang)) < 0.58) continue;
      const rx = Math.cos(ang) * 7.8;
      const rz = Math.sin(ang) * 7.8;
      const arquibancada = meshPS1(new THREE.BoxGeometry(3.8, 2.3, 1.45), mats.pedra, 0.95);
      arquibancada.position.set(rx, 1.15, rz);
      arquibancada.rotation.y = -ang + Math.PI * 0.5;
      const pilar = meshPS1(new THREE.BoxGeometry(0.55, 3.2, 0.55), mats.pedraClara, 0.6);
      pilar.position.set(Math.cos(ang) * 8.45, 1.6, Math.sin(ang) * 8.45);
      g.add(arquibancada, pilar);
    }
  }

  // Lv.7: Universidade Arcana + domo observatório
  {
    const g = camadas[7];
    const torreUniv = meshPS1(new THREE.CylinderGeometry(1.7, 2.1, 6.4, 8), mats.pedraClara, 1.0);
    torreUniv.position.set(0, 3.2, -4.7);
    const domo = meshPS1(new THREE.SphereGeometry(1.85, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), matTelh, 0.8);
    domo.position.set(0, 6.4, -4.7);
    const pinaculo = meshPS1(new THREE.OctahedronGeometry(0.45, 0), mats.ouro, 0.45);
    pinaculo.position.set(0, 8.65, -4.7);
    g.add(torreUniv, domo, pinaculo);
  }

  // Lv.8: 2 torres de cristal flutuantes girando
  {
    const g = camadas[8];
    for (const sx of [-1, 1]) {
      const flutuante = new THREE.Group();
      flutuante.position.set(sx * 6.2, 7.6, -3.4);
      const corpo = meshPS1(new THREE.CylinderGeometry(0.65, 0.2, 2.6, 6), mats.pedraEscura, 0.7);
      const topo = meshPS1(new THREE.ConeGeometry(0.75, 1.2, 6), matTelh, 0.6);
      topo.position.y = 1.9;
      const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), matCristal);
      cristal.position.y = -1.7;
      flutuante.add(corpo, topo, cristal);
      g.add(flutuante);
      cristaisFlutuantes.push({ mesh: flutuante, baseY: 7.6, fase: sx > 0 ? 1.5 : 0 });
    }
  }

  return {
    grupo,
    cristaisFlutuantes,
    atualizarNivel(nv) {
      for (let i = 2; i <= 8; i++) {
        camadas[i].visible = nv >= i;
      }
    },
  };
}

function criarMoinho(mats, matTelh) {
  const moinho = new THREE.Group();
  const torre = meshPS1(new THREE.CylinderGeometry(0.82, 1.28, 4.2, 6), mats.reboco, 0.9);
  torre.position.y = 2.1;
  const topo = meshPS1(new THREE.ConeGeometry(1.1, 1.15, 6), matTelh, 0.8);
  topo.position.y = 4.75;
  const eixo = new THREE.Group();
  eixo.position.set(0, 3.65, 0.92);
  for (let i = 0; i < 4; i++) {
    const br = new THREE.Group();
    br.rotation.z = (i * Math.PI) * 0.5;
    const pa = meshPS1(new THREE.BoxGeometry(0.3, 1.9, 0.07), mats.palha, 0.45);
    pa.position.y = 0.95;
    br.add(pa);
    eixo.add(br);
  }
  moinho.add(torre, topo, eixo);
  return { moinho, eixo };
}

function criarCeleiro(real, mats, matTelh) {
  const g = new THREE.Group();
  const w = real ? 3.8 : 2.6;
  const h = real ? 2.6 : 1.85;
  const d = real ? 4.8 : 3.2;
  const corpo = meshPS1(new THREE.BoxGeometry(w, h, d), real ? mats.pedraClara : mats.madeira, 0.9);
  corpo.position.y = h * 0.5;
  const telh = criarTelhado2Aguas(w, d, real ? 1.65 : 1.15, matTelh, mats.reboco, mats.madeiraEscura);
  telh.position.y = h;
  const porta = meshPS1(new THREE.BoxGeometry(1.0, h * 0.72, 0.16), mats.madeiraEscura, 0.5);
  porta.position.set(0, h * 0.36, d * 0.5 + 0.04);
  g.add(corpo, telh, porta);

  if (real) {
    const silo = meshPS1(new THREE.CylinderGeometry(0.85, 0.92, 3.6, 8), mats.pedra, 0.85);
    silo.position.set(w * 0.5 + 0.95, 1.8, -0.6);
    const cupSilo = meshPS1(new THREE.ConeGeometry(0.98, 1.0, 8), mats.ouro, 0.6);
    cupSilo.position.set(w * 0.5 + 0.95, 4.1, -0.6);
    g.add(silo, cupSilo);
  }
  return g;
}

/**
 * Fazendas & Produção com InstancedMesh (3 -> 48 talhões, até 6 moinhos + celeiros reais).
 */
function construirFazendasProducao(faccao, mats) {
  const isSol = faccao === 'solaris';
  const lado = isSol ? -1 : 1;
  const matTelh = isSol ? mats.telhadoSol : mats.telhadoUmb;

  const grupo = new THREE.Group();
  grupo.name = `infra_fazenda_${faccao}`;
  grupo.position.set(lado * 86, 0, 16);

  // Até 48 talhões via InstancedMesh leve (solo + trigo)
  const MAX_TALHOES = 48;
  const geoSolo = new THREE.BoxGeometry(2.7, 0.1, 2.2);
  const geoTrigo = new THREE.BoxGeometry(2.3, 0.52, 1.8);
  const instSolo = new THREE.InstancedMesh(geoSolo, mats.terra, MAX_TALHOES);
  const instTrigo = new THREE.InstancedMesh(geoTrigo, mats.trigo, MAX_TALHOES);
  instSolo.receiveShadow = true;
  instTrigo.castShadow = true;

  const dummy = new THREE.Object3D();
  let idx = 0;
  // Grid 8 colunas × 6 fileiras expandindo para o flanco externo (lado * X) evitando o Porto (z=28)
  for (let row = 0; row < 6 && idx < MAX_TALHOES; row++) {
    for (let col = 0; col < 8 && idx < MAX_TALHOES; col++) {
      const tx = lado * (6.2 + col * 3.15);
      const tz = -8.2 + row * 2.75;
      dummy.position.set(tx, 0.05, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      instSolo.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, 0.34, tz);
      dummy.updateMatrix();
      instTrigo.setMatrixAt(idx, dummy.matrix);
      idx++;
    }
  }
  instSolo.instanceMatrix.needsUpdate = true;
  instTrigo.instanceMatrix.needsUpdate = true;
  instSolo.count = 0;
  instTrigo.count = 0;
  grupo.add(instSolo, instTrigo);

  // 6 Moinhos (ativados progressivamente de Lv.3 a Lv.8)
  const moinhos = [];
  const pasMoinhos = [];
  const posMoinhos = [
    { x: lado * 7.8, z: -10.8, nv: 3 },
    { x: lado * 12.6, z: -10.8, nv: 3 },
    { x: lado * 17.4, z: -10.8, nv: 4 },
    { x: lado * 22.2, z: -10.8, nv: 5 },
    { x: lado * 27.0, z: -10.8, nv: 6 },
    { x: lado * 30.8, z: -3.2, nv: 7 },
  ];
  for (const pm of posMoinhos) {
    const m = criarMoinho(mats, matTelh);
    m.moinho.position.set(pm.x, 0, pm.z);
    m.moinho.visible = false;
    grupo.add(m.moinho);
    moinhos.push({ mesh: m.moinho, nvMin: pm.nv });
    pasMoinhos.push(m.eixo);
  }

  // Celeiros (1 rústico no Lv.2 + 2 celeiros reais nos Lv.5 e Lv.7)
  const celeiro1 = criarCeleiro(false, mats, matTelh);
  celeiro1.position.set(lado * 4.2, 0, 4.4);
  celeiro1.visible = false;
  const celeiroReal1 = criarCeleiro(true, mats, matTelh);
  celeiroReal1.position.set(lado * 14.5, 0, 8.6);
  celeiroReal1.visible = false;
  const celeiroReal2 = criarCeleiro(true, mats, matTelh);
  celeiroReal2.position.set(lado * 23.5, 0, 8.6);
  celeiroReal2.visible = false;
  grupo.add(celeiro1, celeiroReal1, celeiroReal2);

  const TALHOES_POR_NIVEL = [0, 0, 3, 6, 12, 24, 32, 40, 48];

  return {
    grupo,
    pasMoinhos,
    atualizarNivel(nv) {
      const qtd = TALHOES_POR_NIVEL[Math.max(1, Math.min(8, nv))] || 0;
      instSolo.count = qtd;
      instTrigo.count = qtd;
      for (const m of moinhos) m.mesh.visible = nv >= m.nvMin;
      celeiro1.visible = nv >= 2;
      celeiroReal1.visible = nv >= 5;
      celeiroReal2.visible = nv >= 7;
    },
  };
}

function criarBarraquinha(corPrimaria, mats) {
  const g = new THREE.Group();
  const balcao = meshPS1(new THREE.BoxGeometry(1.75, 0.72, 0.85), mats.madeira, 0.5);
  balcao.position.y = 0.36;
  g.add(balcao);

  for (const sx of [-0.8, 0.8]) {
    const pF = meshPS1(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 4), mats.madeiraEscura, 0.4);
    pF.position.set(sx, 0.9, 0.36);
    const pT = pF.clone();
    pT.position.z = -0.36;
    g.add(pF, pT);
  }

  // Toldo listrado em faixas
  for (let i = 0; i < 5; i++) {
    const faixa = meshPS1(
      new THREE.BoxGeometry(0.38, 0.08, 1.18),
      i % 2 === 0 ? corPrimaria : mats.toldoBranco,
      0.4
    );
    faixa.position.set(-0.76 + i * 0.38, 1.82, 0);
    faixa.rotation.x = 0.22;
    g.add(faixa);
  }

  const caixote = meshPS1(new THREE.BoxGeometry(0.36, 0.34, 0.36), mats.trigo, 0.35);
  caixote.position.set(-0.35, 0.88, 0);
  const barril = meshPS1(new THREE.CylinderGeometry(0.18, 0.2, 0.42, 6), mats.madeiraEscura, 0.35);
  barril.position.set(0.38, 0.92, 0);
  g.add(caixote, barril);
  return g;
}

/**
 * Comércio / Mercado próximo à Praça Principal (±80, +9).
 */
function construirComercioMercado(faccao, mats) {
  const isSol = faccao === 'solaris';
  const lado = isSol ? -1 : 1;
  const matTelh = isSol ? mats.telhadoSol : mats.telhadoUmb;
  const matBand = isSol ? mats.bandeiraSol : mats.bandeiraUmb;
  const matCristal = isSol ? mats.cristalSol : mats.cristalUmb;

  const grupo = new THREE.Group();
  grupo.name = `infra_mercado_${faccao}`;
  grupo.position.set(lado * 80, 0, 9.2);

  // Tier 1 (Lv.2): Feira da Praça (3 barraquinhas)
  const tierFeira = new THREE.Group();
  const coresToldo = [mats.toldoVermelho, mats.toldoAzul, mats.toldoDourado];
  for (let i = 0; i < 3; i++) {
    const b = criarBarraquinha(coresToldo[i], mats);
    b.position.set((i - 1) * 2.3, 0, 0);
    tierFeira.add(b);
  }
  tierFeira.visible = false;
  grupo.add(tierFeira);

  // Tier 2 (Lv.3-4): Rua Mercante / Mercado Coberto (8 tendas + galpão enxaimel)
  const tierMercado = new THREE.Group();
  const galpao = meshPS1(new THREE.BoxGeometry(5.6, 2.2, 3.2), mats.reboco, 0.9);
  galpao.position.set(0, 1.1, 0);
  const telhG = criarTelhado2Aguas(5.6, 3.2, 1.4, matTelh, mats.reboco, mats.madeiraEscura);
  telhG.position.set(0, 2.2, 0);
  tierMercado.add(galpao, telhG);
  for (let i = 0; i < 8; i++) {
    const b = criarBarraquinha(coresToldo[i % 3], mats);
    const fila = i < 4 ? -2.4 : 2.4;
    const col = (i % 4 - 1.5) * 2.2;
    b.position.set(col, 0, fila);
    if (fila < 0) b.rotation.y = Math.PI;
    tierMercado.add(b);
  }
  tierMercado.visible = false;
  grupo.add(tierMercado);

  // Tier 3 (Lv.5-6): Distrito Comercial (lojas em arco + estandartes)
  const tierDistrito = new THREE.Group();
  for (const sx of [-1, 1]) {
    const loja = meshPS1(new THREE.BoxGeometry(3.8, 3.0, 4.2), mats.pedraClara, 0.95);
    loja.position.set(sx * 3.4, 1.5, 0);
    const telhL = criarTelhado2Aguas(3.8, 4.2, 1.45, matTelh, mats.reboco, mats.madeiraEscura);
    telhL.position.set(sx * 3.4, 3.0, 0);
    const vit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 0.14), mats.vitral);
    vit.position.set(sx * 3.4, 1.8, -2.12);
    const est = meshPS1(new THREE.BoxGeometry(0.65, 1.8, 0.06), matBand, 0.45);
    est.position.set(sx * 5.38, 2.1, 0);
    tierDistrito.add(loja, telhL, vit, est);
  }
  const arcoCentral = meshPS1(new THREE.BoxGeometry(3.4, 1.2, 1.6), mats.pedraEscura, 0.8);
  arcoCentral.position.set(0, 2.7, 0);
  tierDistrito.add(arcoCentral);
  for (let i = 0; i < 4; i++) {
    const b = criarBarraquinha(coresToldo[i % 3], mats);
    b.position.set((i - 1.5) * 2.25, 0, 3.0);
    tierDistrito.add(b);
  }
  tierDistrito.visible = false;
  grupo.add(tierDistrito);

  // Tier 4 (Lv.7-8): Grande Bolsa Imperial (3 andares + cúpula dourada/arcana brilhante)
  const tierBolsa = new THREE.Group();
  const baseB = meshPS1(new THREE.BoxGeometry(9.6, 0.4, 6.2), mats.pedraEscura, 1.1);
  baseB.position.set(0, 0.2, 0);
  const piso1 = meshPS1(new THREE.BoxGeometry(8.4, 2.4, 5.0), mats.pedraClara, 1.0);
  piso1.position.set(0, 1.6, 0);
  const piso2 = meshPS1(new THREE.BoxGeometry(7.2, 2.1, 4.2), mats.reboco, 0.95);
  piso2.position.set(0, 3.85, 0);
  const piso3 = meshPS1(new THREE.BoxGeometry(5.6, 1.7, 3.4), mats.pedraClara, 0.9);
  piso3.position.set(0, 5.75, 0);
  const cupula = meshPS1(new THREE.SphereGeometry(2.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.ouro, 0.85);
  cupula.position.set(0, 6.6, 0);
  const cristalBolsa = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), matCristal);
  cristalBolsa.position.set(0, 9.15, 0);
  tierBolsa.add(baseB, piso1, piso2, piso3, cupula, cristalBolsa);

  // Colunata frontal e janelas emissivas
  for (const cx of [-3.2, -1.6, 1.6, 3.2]) {
    const col = meshPS1(new THREE.CylinderGeometry(0.24, 0.28, 2.4, 6), mats.ouro, 0.5);
    col.position.set(cx, 1.6, -2.7);
    const jan = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.14), mats.vitral);
    jan.position.set(cx, 3.85, -2.14);
    tierBolsa.add(col, jan);
  }
  tierBolsa.visible = false;
  grupo.add(tierBolsa);

  return {
    grupo,
    atualizarNivel(nv) {
      tierFeira.visible = nv === 2;
      tierMercado.visible = nv >= 3 && nv <= 4;
      tierDistrito.visible = nv >= 5 && nv <= 6;
      tierBolsa.visible = nv >= 7;
    },
  };
}

/**
 * Cria uma torre de vigilância modular com camadas Lv.2-3 (pedra + tocha),
 * Lv.4-5 (balista + ameias) e Lv.6-8 (farol/cristal mágico).
 */
function criarTorreVigilancia(x, z, rotY, matTelh, matCristal, mats) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const lv2 = new THREE.Group();
  const corpo = meshPS1(new THREE.BoxGeometry(2.2, 5.4, 2.2), mats.pedra, 0.95);
  corpo.position.y = 2.7;
  const base = meshPS1(new THREE.BoxGeometry(2.6, 0.6, 2.6), mats.pedraEscura, 0.8);
  base.position.y = 0.3;
  const plataforma = meshPS1(new THREE.BoxGeometry(2.65, 0.36, 2.65), mats.pedraClara, 0.8);
  plataforma.position.y = 5.55;
  const tocha = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 5), mats.fogo);
  tocha.position.set(0, 6.25, 1.05);
  lv2.add(base, corpo, plataforma, tocha);
  g.add(lv2);

  const lv4 = new THREE.Group();
  // Ameias reforçadas no topo + balista
  for (const sx of [-1.05, 0, 1.05]) {
    for (const sz of [-1.05, 1.05]) {
      if (sx === 0 && sz === 1.05) continue;
      const ameia = meshPS1(new THREE.BoxGeometry(0.55, 0.65, 0.42), mats.pedraClara, 0.5);
      ameia.position.set(sx, 6.05, sz);
      lv4.add(ameia);
    }
  }
  const balBase = meshPS1(new THREE.BoxGeometry(0.85, 0.45, 1.25), mats.madeiraEscura, 0.45);
  balBase.position.set(0, 5.95, 0);
  const arcoBal = meshPS1(new THREE.BoxGeometry(1.75, 0.14, 0.18), mats.ferro, 0.4);
  arcoBal.position.set(0, 6.22, 0.45);
  lv4.add(balBase, arcoBal);
  g.add(lv4);

  const lv6 = new THREE.Group();
  const suporte = meshPS1(new THREE.CylinderGeometry(0.45, 0.75, 2.2, 6), matTelh, 0.75);
  suporte.position.y = 6.9;
  const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), matCristal);
  cristal.position.y = 8.75;
  lv6.add(suporte, cristal);
  g.add(lv6);

  return {
    grupo: g,
    cristal,
    tocha,
    atualizarNivel(nv) {
      g.visible = nv >= 2;
      lv2.visible = nv >= 2;
      lv4.visible = nv >= 4;
      lv6.visible = nv >= 6;
    },
  };
}

/**
 * Constrói o conjunto de Torres de Vigilância & Defesas nas pontes e bordas costeiras.
 */
function construirTorresVigilancia(faccao, mats) {
  const isSol = faccao === 'solaris';
  const lado = isSol ? -1 : 1;
  const matTelh = isSol ? mats.telhadoSol : mats.telhadoUmb;
  const matCristal = isSol ? mats.cristalSol : mats.cristalUmb;

  const grupo = new THREE.Group();
  grupo.name = `infra_defesas_${faccao}`;

  const torres = [];
  const specs = [
    // Cabeceira da ponte na Ilha Central (x = ±37.2, z = ±5.6)
    { x: lado * 37.2, z: -5.6, rot: lado < 0 ? -Math.PI * 0.5 : Math.PI * 0.5 },
    { x: lado * 37.2, z: 5.6, rot: lado < 0 ? -Math.PI * 0.5 : Math.PI * 0.5 },
    // Cabeceira da ponte na Ilha da Facção (x = ±60.8, z = ±5.6)
    { x: lado * 60.8, z: -5.6, rot: lado < 0 ? Math.PI * 0.5 : -Math.PI * 0.5 },
    { x: lado * 60.8, z: 5.6, rot: lado < 0 ? Math.PI * 0.5 : -Math.PI * 0.5 },
    // Vigias costeiras da Ilha da Facção
    { x: lado * 61.5, z: -20.0, rot: lado < 0 ? Math.PI * 0.5 : -Math.PI * 0.5 },
    { x: lado * 61.5, z: 20.0, rot: lado < 0 ? Math.PI * 0.5 : -Math.PI * 0.5 },
  ];

  for (const s of specs) {
    const t = criarTorreVigilancia(s.x, s.z, s.rot, matTelh, matCristal, mats);
    grupo.add(t.grupo);
    torres.push(t);
  }

  return {
    grupo,
    torres,
    atualizarNivel(nv) {
      for (const t of torres) t.atualizarNivel(nv);
    },
  };
}

/**
 * Cria toda a infraestrutura evolutiva (Lv.1 -> Lv.8) e anexa na cena.
 * @param {THREE.Scene | THREE.Object3D} cena
 * @param {THREE.Texture | null} [texturaPS1]
 */
export function criarInfraestruturaReinos(cena, texturaPS1 = null) {
  const raiz = new THREE.Group();
  raiz.name = 'infraestrutura_reinos';
  if (cena && typeof cena.add === 'function') {
    cena.add(raiz);
  }

  const mats = criarPaletaMateriais(texturaPS1);

  const prefeitura = construirPrefeituraEvolucao(mats);
  const portoSol = construirPortoEFrota('solaris', mats);
  const portoUmb = construirPortoEFrota('umbra', mats);
  const escolaSol = construirEscolaCentroTreino('solaris', mats);
  const escolaUmb = construirEscolaCentroTreino('umbra', mats);
  const fazendaSol = construirFazendasProducao('solaris', mats);
  const fazendaUmb = construirFazendasProducao('umbra', mats);
  const mercadoSol = construirComercioMercado('solaris', mats);
  const mercadoUmb = construirComercioMercado('umbra', mats);
  const defesasSol = construirTorresVigilancia('solaris', mats);
  const defesasUmb = construirTorresVigilancia('umbra', mats);

  raiz.add(
    prefeitura.grupo,
    portoSol.grupo,
    portoUmb.grupo,
    escolaSol.grupo,
    escolaUmb.grupo,
    fazendaSol.grupo,
    fazendaUmb.grupo,
    mercadoSol.grupo,
    mercadoUmb.grupo,
    defesasSol.grupo,
    defesasUmb.grupo
  );

  let nvPrefAtual = 1;
  let nvSolAtual = 1;
  let nvUmbAtual = 1;

  function atualizarNiveis(popSolaris = 0, popUmbra = 0) {
    const popSol = Math.max(0, Number(popSolaris) || 0);
    const popUmb = Math.max(0, Number(popUmbra) || 0);

    const infoSol = calcularNivelPorPop(popSol);
    const infoUmb = calcularNivelPorPop(popUmb);
    const infoPref = calcularNivelPorPop(Math.min(popSol, popUmb));

    const mudouPrefeitura = infoPref.nivel !== nvPrefAtual;
    nvPrefAtual = infoPref.nivel;
    nvSolAtual = infoSol.nivel;
    nvUmbAtual = infoUmb.nivel;

    prefeitura.atualizarNivel(nvPrefAtual);

    portoSol.atualizarNivel(nvSolAtual);
    escolaSol.atualizarNivel(nvSolAtual);
    fazendaSol.atualizarNivel(nvSolAtual);
    mercadoSol.atualizarNivel(nvSolAtual);
    defesasSol.atualizarNivel(nvSolAtual);

    portoUmb.atualizarNivel(nvUmbAtual);
    escolaUmb.atualizarNivel(nvUmbAtual);
    fazendaUmb.atualizarNivel(nvUmbAtual);
    mercadoUmb.atualizarNivel(nvUmbAtual);
    defesasUmb.atualizarNivel(nvUmbAtual);

    return {
      nvPrefeitura: nvPrefAtual,
      nvSolaris: nvSolAtual,
      nvUmbra: nvUmbAtual,
      mudouPrefeitura,
      tituloPrefeitura: infoPref.titulo,
      tituloSolaris: infoSol.titulo,
      tituloUmbra: infoUmb.titulo,
    };
  }

  // Inicializa no Lv.1
  atualizarNiveis(0, 0);

  function atualizarAnimacao(dt = 0.016, t = 0, ehNoite = false) {
    const dts = Math.min(0.1, Math.max(0, Number(dt) || 0));
    const tempo = Number(t) || 0;

    // 1. Moinhos das duas ilhas girando
    for (const eixo of fazendaSol.pasMoinhos) {
      if (eixo.parent && eixo.parent.visible) eixo.rotation.z -= dts * 0.95;
    }
    for (const eixo of fazendaUmb.pasMoinhos) {
      if (eixo.parent && eixo.parent.visible) eixo.rotation.z -= dts * 0.95;
    }

    // 2. Navios navegando em rotas elípticas + balanço nas ondas
    const animarFrota = (porto) => {
      porto.matLant.emissiveIntensity = ehNoite ? 2.8 : 1.1;
      for (const n of porto.navios) {
        if (!n.root.parent || !n.root.parent.visible) continue;
        if (n.modo === 'elipse') {
          const ang = tempo * n.vel + n.fase;
          const x = n.cx + Math.cos(ang) * n.rx;
          const z = n.cz + Math.sin(ang) * n.rz;
          const dx = -Math.sin(ang) * n.rx * n.vel;
          const dz = Math.cos(ang) * n.rz * n.vel;
          n.root.position.set(x, 0.08 + Math.sin(tempo * 2.2 + n.fase) * 0.04, z);
          n.root.rotation.y = Math.atan2(dx, dz);
        } else {
          n.root.position.y = 0.08 + Math.sin(tempo * 2.4 + n.fase) * 0.035;
        }
        n.hullGroup.rotation.z = Math.sin(tempo * 1.9 + n.fase) * 0.055;
        n.hullGroup.rotation.x = Math.cos(tempo * 1.5 + n.fase) * 0.035;
      }
    };
    animarFrota(portoSol);
    animarFrota(portoUmb);

    // 3. Cristais flutuantes das Escolas (Lv.8)
    for (const cf of [...escolaSol.cristaisFlutuantes, ...escolaUmb.cristaisFlutuantes]) {
      if (cf.mesh.parent && cf.mesh.parent.visible) {
        cf.mesh.rotation.y += dts * 1.1;
        cf.mesh.position.y = cf.baseY + Math.sin(tempo * 2.0 + cf.fase) * 0.35;
      }
    }

    // 4. Prefeitura Imperial: halo giratório, coroa e braseiros
    if (prefeitura.anelHalo && prefeitura.anelHalo.parent.visible) {
      prefeitura.anelHalo.rotation.y += dts * 0.9;
    }
    if (prefeitura.coroaImperial && prefeitura.coroaImperial.parent.visible) {
      prefeitura.coroaImperial.rotation.y -= dts * 0.65;
    }
    if (prefeitura.cristalTopo && prefeitura.cristalTopo.parent.visible) {
      prefeitura.cristalTopo.rotation.y += dts * 1.4;
      prefeitura.cristalTopo.position.y = 26.1 + Math.sin(tempo * 2.3) * 0.25;
    }
    for (let i = 0; i < prefeitura.braseiros.length; i++) {
      const f = prefeitura.braseiros[i];
      if (f.parent && f.parent.visible) {
        const s = 0.88 + Math.sin(tempo * 9.5 + i * 1.7) * 0.16;
        f.scale.set(1, s, 1);
      }
    }
    for (let i = 0; i < prefeitura.bandeiras.length; i++) {
      const b = prefeitura.bandeiras[i];
      if (b.parent && b.parent.visible) {
        b.rotation.y = Math.sin(tempo * 3.1 + i * 1.3) * 0.16;
      }
    }

    // 5. Torres de vigilância: cristais girando e brilho noturno
    mats.cristalSol.emissiveIntensity = ehNoite ? 2.6 : 1.4;
    mats.cristalUmb.emissiveIntensity = ehNoite ? 2.6 : 1.4;
    mats.cristalImp.emissiveIntensity = ehNoite ? 2.9 : 1.7;
    mats.vitral.emissiveIntensity = ehNoite ? 2.1 : 1.15;

    const animarDefesas = (def) => {
      for (let i = 0; i < def.torres.length; i++) {
        const tr = def.torres[i];
        if (!tr.grupo.visible) continue;
        tr.tocha.scale.y = 0.86 + Math.sin(tempo * 10 + i * 2.1) * 0.18;
        if (tr.cristal.parent && tr.cristal.parent.visible) {
          tr.cristal.rotation.y += dts * 1.35;
          tr.cristal.position.y = 8.75 + Math.sin(tempo * 2.5 + i) * 0.18;
        }
      }
    };
    animarDefesas(defesasSol);
    animarDefesas(defesasUmb);
  }

  return {
    raiz,
    atualizarNiveis,
    atualizarAnimacao,
  };
}
