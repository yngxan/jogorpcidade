// Mapa 3D PS1 HD Dark Fantasy · Arquitetura Nível Estúdio:
// - Palácio/Prefeitura Gótica Monumental (4 torres, relógio dourado, vitral, escadaria real + @prefeito clicável)
// - Cabanas em 2 águas perfeitas (frontão enxaimel, varanda com pilares, chaminé, lanterna)
// - Vaguinhas limpas com pedras nos cantos + postes de luz, arbustos, pedras e poço na praça
// - Rótulos exportados como pontos 3D (renderizados em HTML 100% nítido sobre o canvas!)
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1 } from './ps1.js';
import { criarPersonagem } from './personagens.js';
import { criarPrefeito, criarSkin } from './skins3d.js';
import { criarEntradaDungeon } from './dungeon3d.js';
import { criarSistemaExpansao, expandirPontoIlha } from './expansao.js';

const PREFIXOS_SIM = [
  'lucas', 'bia', 'pedro', 'rafa', 'gabi', 'diego', 'matheus', 'ana', 'kaua', 'thiago',
  'bruna', 'vitor', 'caio', 'lari', 'joao', 'igor', 'nina', 'leo', 'kauan', 'shiru',
  'luan', 'sofia', 'enzo', 'yuri', 'clara', 'renan', 'bela', 'davi', 'leticia', 'heitor',
];
function nomeSimulado(faccao, bairro, idx) {
  const base = PREFIXOS_SIM[(idx + bairro * 7 + (faccao === 'umbra' ? 11 : 0)) % PREFIXOS_SIM.length];
  return `@${base}_${(bairro - 1) * 24 + idx + 1}`;
}

// Helper: Telhado em 2 águas perfeito (dois planos/placas inclinadas + 2 frontões triangulares fechados!)
function criarTelhadoDuasAguas(largura, profundidade, altura, matTelhado, matFrontao, matMadeira) {
  const g = new THREE.Group();
  const meiaLarg = largura / 2;
  const compAgua = Math.hypot(meiaLarg + 0.22, altura);
  const ang = Math.atan2(altura, meiaLarg);

  // Água esquerda e direita
  const aguaE = meshPS1(new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.45), matTelhado, 0.85);
  aguaE.position.set(-meiaLarg / 2 - 0.05, altura / 2, 0);
  aguaE.rotation.z = ang;
  g.add(aguaE);

  const aguaD = meshPS1(new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.45), matTelhado, 0.85);
  aguaD.position.set(meiaLarg / 2 + 0.05, altura / 2, 0);
  aguaD.rotation.z = -ang;
  g.add(aguaD);

  // Cumeeira de madeira no topo
  const cum = meshPS1(new THREE.BoxGeometry(0.22, 0.20, profundidade + 0.56), matMadeira, 0.55);
  cum.position.y = altura + 0.04;
  g.add(cum);

  // Frontões triangulares fechando frente e trás da casa!
  const shape = new THREE.Shape();
  shape.moveTo(-meiaLarg, 0);
  shape.lineTo(meiaLarg, 0);
  shape.lineTo(0, altura);
  shape.closePath();
  const frontaoGeo = new THREE.ExtrudeGeometry(shape, { depth: profundidade, bevelEnabled: false });
  frontaoGeo.translate(0, 0, -profundidade / 2);
  const frontao = meshPS1(frontaoGeo, matFrontao, 0.82);
  g.add(frontao);

  return g;
}

export function criarMapaMuralha(opcoes = {}) {
  const grupo = new THREE.Group();
  // VFX (partículas) opcional, injetado pelo main.js
  const vfx = opcoes.vfx || null;
  // Callback de eventos visuais pro main.js (tremer câmera, flash, onda...)
  const aoEvento = typeof opcoes.aoEvento === 'function' ? opcoes.aoEvento : () => {};
  if (vfx) grupo.add(vfx.grupo);
  const posLanternas = [];
  const fogosEscola = [];
  const forjas = {};
  const minas = {};
  const arvoresLenhador = { solaris: [], umbra: [] };

  // Materiais ricos PS1 HD
  const matGramaSol = matPS1(0x4b5c34, 'chao_pedra');
  const matGramaUmb = matPS1(0x2a4542, 'chao_pedra');
  const matTerra = matPS1(0x755c43, 'chao_pedra');
  const matCalcada = matPS1(0x887f82, 'chao_pedra');
  const matVagaChao = matPS1(0x866d50, 'chao_pedra');
  const matPedra = matPS1(0x7d7580, 'pedra');
  const matPedraClara = matPS1(0x9a929e, 'pedra');
  const matPedraEscura = matPS1(0x4b4554, 'pedra');
  const matReboco = matPS1(0xd2c4aa, 'tecido');
  const matMadeira = matPS1(0x744e30, 'madeira');
  const matMadeiraEscura = matPS1(0x442b1a, 'madeira');
  const matFerro = matPS1(0x525866, 'metal');
  const matTelhadoSol = matPS1(0xa82a32, 'tecido');
  const matTelhadoUmb = matPS1(0x3a2a8c, 'manto_arcano');
  const matTelhadoEscola = matPS1(0x8a683c, 'madeira');
  const matTrigo = matPS1(0xe0b848, 'tecido');
  const matFolha1 = matPS1(0x254c29, 'tecido');
  const matFolha2 = matPS1(0x326236, 'tecido');
  const matArbusto = matPS1(0x3b6e3c, 'tecido');
  const matPalha = matPS1(0xd4ae6a, 'tecido');
  const matJanela = matPS1(0xffe088, 'ruido', { semTextura: true, emissive: 0xffbe48, emissiveIntensity: 0.48 });
  const matVitral = matPS1(0x66e8ff, 'ruido', { semTextura: true, emissive: 0x38c4ff, emissiveIntensity: 1.2 });
  const matLanterna = matPS1(0xffc858, 'ruido', { semTextura: true, emissive: 0xff9a28, emissiveIntensity: 1.9 });
  const matFogo = matPS1(0xff8e24, 'ruido', { semTextura: true, emissive: 0xff6a10, emissiveIntensity: 2.2 });
  const matCristal = matPS1(0x55ffe0, 'ruido', { semTextura: true, emissive: 0x22e0be, emissiveIntensity: 1.7 });
  const matOuro = matPS1(0xf0c456, 'metal');
  const matAgua = matPS1(0x3a82c4, 'ruido', { semTextura: true, emissive: 0x164470, emissiveIntensity: 0.4 });

  const matPrefBandeira = matPS1(0xa62834, 'manto_arcano', { doubleSide: true });
  const matPrefDetalhe = matPS1(0xf0c456, 'metal');

  // Lista de rótulos 3D para o main.js projetar em HTML 100% nítido!
  const marcadores = [];
  function registrarMarcador(id, texto, pos, estilo = 'padrao') {
    const m = { id, texto, pos: pos.clone(), estilo, ativo: true };
    marcadores.push(m);
    return m;
  }

  // =======================================================
  // 1. ILHA 3D ESTILIZADA PS1 + PENHASCOS + RELEVOS + ÁGUA/PORTO
  // =======================================================
  const ANG_BAIA_SOL = 2.04;
  const ANG_BAIA_UMB = 1.10;
  function distAng(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }
  function fatorBaia(ang) {
    const dSol = distAng(ang, ANG_BAIA_SOL);
    const dUmb = distAng(ang, ANG_BAIA_UMB);
    return Math.exp(-Math.pow(dSol / 0.22, 2)) + Math.exp(-Math.pow(dUmb / 0.22, 2));
  }
  function raioIlha(ang) {
    const base = 45.4
      + Math.sin(ang * 3 + 0.5) * 1.35
      + Math.cos(ang * 5 - 0.8) * 0.75;
    // Mantém a crista central (x = 0) firme até z = ±45 para apoiar toda a Muralha Divisória
    const cristaMuralha = 2.0 * Math.exp(-Math.pow(Math.cos(ang) / 0.14, 2));
    return base + cristaMuralha - 18.2 * fatorBaia(ang);
  }

  // Malha da ilha em 48 setores angulares divididos exatamente em x = 0 (Solaris x<=0, Umbra x>=0)
  const N_ANG_ILHA = 48;
  const posTopoSol = [];
  const posTopoUmb = [];
  const posPenhasco = [];
  function pushTri(arr, a, b, c) {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
  function pontoIlha(ang, escalaR, y) {
    const rad = raioIlha(ang) * escalaR;
    return [Math.cos(ang) * rad, y, Math.sin(ang) * rad];
  }
  for (let i = 0; i < N_ANG_ILHA; i++) {
    const a0 = (i / N_ANG_ILHA) * Math.PI * 2;
    const a1 = ((i + 1) / N_ANG_ILHA) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const ehSolaris = Math.cos(am) < 0;
    const arrTopo = ehSolaris ? posTopoSol : posTopoUmb;

    // Anéis planos do platô (y = 0) garantindo área 100% nivelada sob cidade, fazendas e dungeon
    const pC = [0, 0, 0];
    const r1_0 = pontoIlha(a0, 0.52, 0), r1_1 = pontoIlha(a1, 0.52, 0);
    const r2_0 = pontoIlha(a0, 0.86, 0), r2_1 = pontoIlha(a1, 0.86, 0);
    const b0 = pontoIlha(a0, 1.0, 0), b1 = pontoIlha(a1, 1.0, 0);
    pushTri(arrTopo, pC, r1_1, r1_0);
    pushTri(arrTopo, r1_0, r1_1, r2_1);
    pushTri(arrTopo, r1_0, r2_1, r2_0);
    pushTri(arrTopo, r2_0, r2_1, b1);
    pushTri(arrTopo, r2_0, b1, b0);

    // Encosta / penhasco descendo para baixo do nível da água (y = -2.8)
    const j0 = Math.sin(i * 2.7) * 0.18;
    const j1 = Math.sin((i + 1) * 2.7) * 0.18;
    const kBaia0 = Math.min(1, fatorBaia(a0));
    const kBaia1 = Math.min(1, fatorBaia(a1));
    const escMed0 = 1.045 + kBaia0 * 0.035;
    const escMed1 = 1.045 + kBaia1 * 0.035;
    const m0 = pontoIlha(a0, escMed0, -0.78 + j0);
    const m1 = pontoIlha(a1, escMed1, -0.78 + j1);
    const f0 = pontoIlha(a0, 1.13 + kBaia0 * 0.05, -2.8);
    const f1 = pontoIlha(a1, 1.13 + kBaia1 * 0.05, -2.8);
    pushTri(posPenhasco, b0, b1, m1);
    pushTri(posPenhasco, b0, m1, m0);
    pushTri(posPenhasco, m0, m1, f1);
    pushTri(posPenhasco, m0, f1, f0);
  }

  function criarMalhaSetores(posicoes, mat, metro) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
    const m = meshPS1(geo, mat, metro, { castShadow: false });
    m.userData.naoAgrupar = true;
    return m;
  }
  const meshTopoSol = criarMalhaSetores(posTopoSol, matGramaSol, 2.6);
  const meshTopoUmb = criarMalhaSetores(posTopoUmb, matGramaUmb, 2.6);
  const meshPenhasco = criarMalhaSetores(posPenhasco, matPedraEscura, 1.8);
  grupo.add(meshTopoSol, meshTopoUmb, meshPenhasco);

  // Relevos orgânicos nas bordas (fora de lotes, escolas, fazendas, Prefeitura, Dungeon e baías)
  const MORROS_BORDA = [
    { x: -16, z: -24, r: 6.2, h: 3.1 },
    { x: -25, z: -21, r: 5.8, h: 2.7 },
    { x: -32, z: -16, r: 5.0, h: 2.3 },
    { x: -22, z: -31, r: 6.0, h: 3.5 },
    { x: 16, z: -24, r: 6.2, h: 3.1 },
    { x: 25, z: -21, r: 5.8, h: 2.7 },
    { x: 32, z: -16, r: 5.0, h: 2.3 },
    { x: 22, z: -31, r: 6.0, h: 3.5 },
    { x: -36, z: 11, r: 5.4, h: 2.5 },
    { x: 36, z: 11, r: 5.4, h: 2.5 },
    { x: -26, z: 20, r: 5.6, h: 2.9 },
    { x: 26, z: 20, r: 5.6, h: 2.9 },
    { x: -31, z: 15.5, r: 4.5, h: 2.0 },
    { x: 31, z: 15.5, r: 4.5, h: 2.0 },
  ];

  function alturaRelevo(x, z) {
    let hMax = 0;
    for (const m of MORROS_BORDA) {
      const d = Math.hypot(x - m.x, z - m.z);
      if (d < m.r) {
        const k = 0.5 * (1 + Math.cos((Math.PI * d) / m.r));
        const h = m.h * k;
        if (h > hMax) hMax = h;
      }
    }
    return hMax;
  }

  const elementosBorda = [];
  for (let idxM = 0; idxM < MORROS_BORDA.length; idxM++) {
    const m = MORROS_BORDA[idxM];
    const segs = 8;
    const aneis = [0.48, 1.0];
    const posM = [];
    const pontoMorro = (ang, fR) => {
      const wob = 1 + Math.sin(ang * 3 + idxM) * 0.12;
      const rad = m.r * fR * wob;
      const k = 0.5 * (1 + Math.cos(Math.PI * Math.min(1, fR)));
      return [Math.cos(ang) * rad, m.h * k - 0.06, Math.sin(ang) * rad];
    };
    const pico = [0, m.h, 0];
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2;
      const a1 = ((s + 1) / segs) * Math.PI * 2;
      const p10 = pontoMorro(a0, aneis[0]), p11 = pontoMorro(a1, aneis[0]);
      const p20 = pontoMorro(a0, aneis[1]), p21 = pontoMorro(a1, aneis[1]);
      pushTri(posM, pico, p11, p10);
      pushTri(posM, p10, p11, p21);
      pushTri(posM, p10, p21, p20);
    }
    const geoM = new THREE.BufferGeometry();
    geoM.setAttribute('position', new THREE.Float32BufferAttribute(posM, 3));
    const meshM = meshPS1(geoM, m.x < 0 ? matGramaSol : matGramaUmb, 2.2, { castShadow: true });
    meshM.position.set(m.x, 0, m.z);
    grupo.add(meshM);
    elementosBorda.push({ obj: meshM, bx: m.x, bz: m.z });

    // Pequenos afloramentos de rocha na encosta do morro
    for (let k = 0; k < 2; k++) {
      const angR = idxM * 1.9 + k * 2.4;
      const rx = m.x + Math.cos(angR) * m.r * 0.68;
      const rz = m.z + Math.sin(angR) * m.r * 0.68;
      const rocha = meshPS1(new THREE.DodecahedronGeometry(0.65 + (k % 2) * 0.3, 0), matPedra, 0.7);
      rocha.position.set(rx, alturaRelevo(rx, rz) + 0.15, rz);
      rocha.scale.set(1.2, 0.7, 1.0);
      rocha.rotation.y = angR;
      grupo.add(rocha);
      elementosBorda.push({ obj: rocha, bx: rx, bz: rz });
    }
  }

  // Água animada ao redor da ilha (y = -1.2) + espuma na borda costeira
  const matAguaMar = matPS1(0x1f82ad, 'ruido', { emissive: 0x0b3c58, emissiveIntensity: 0.48 });
  const geoAgua = new THREE.PlaneGeometry(2600, 2600, 40, 40);
  geoAgua.rotateX(-Math.PI / 2);
  const uvAgua = geoAgua.attributes.uv;
  for (let i = 0; i < uvAgua.count; i++) {
    uvAgua.setXY(i, uvAgua.getX(i) * 370, uvAgua.getY(i) * 370);
  }
  const planoAgua = new THREE.Mesh(geoAgua, matAguaMar);
  planoAgua.position.y = -1.2;
  planoAgua.receiveShadow = true;
  grupo.add(planoAgua);
  const posAgua = geoAgua.attributes.position;
  const baseAguaXZ = new Float32Array(posAgua.count * 2);
  for (let i = 0; i < posAgua.count; i++) {
    baseAguaXZ[i * 2] = posAgua.getX(i);
    baseAguaXZ[i * 2 + 1] = posAgua.getZ(i);
  }

  const posEspuma = [];
  for (let i = 0; i < N_ANG_ILHA; i++) {
    const a0 = (i / N_ANG_ILHA) * Math.PI * 2;
    const a1 = ((i + 1) / N_ANG_ILHA) * Math.PI * 2;
    const k0 = Math.min(1, fatorBaia(a0));
    const k1 = Math.min(1, fatorBaia(a1));
    const in0 = pontoIlha(a0, 1.055 + k0 * 0.035, 0);
    const in1 = pontoIlha(a1, 1.055 + k1 * 0.035, 0);
    const out0 = pontoIlha(a0, 1.125 + k0 * 0.045, 0);
    const out1 = pontoIlha(a1, 1.125 + k1 * 0.045, 0);
    pushTri(posEspuma, in0, in1, out1);
    pushTri(posEspuma, in0, out1, out0);
  }
  const geoEspuma = new THREE.BufferGeometry();
  geoEspuma.setAttribute('position', new THREE.Float32BufferAttribute(posEspuma, 3));
  const matEspuma = new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const espumaAnel = new THREE.Mesh(geoEspuma, matEspuma);
  espumaAnel.position.y = -1.14;
  espumaAnel.userData.naoAgrupar = true;
  grupo.add(espumaAnel);

  // Guarda as posições base de cada malha da ilha pra deformação suave na expansão
  const malhasTerreno = [meshTopoSol, meshTopoUmb, meshPenhasco, espumaAnel].map((mesh) => {
    const attr = mesh.geometry.attributes.position;
    const baseXZ = new Float32Array(attr.count * 2);
    for (let i = 0; i < attr.count; i++) {
      baseXZ[i * 2] = attr.getX(i);
      baseXZ[i * 2 + 1] = attr.getZ(i);
    }
    return { mesh, attr, baseXZ };
  });

  function aplicarExpansaoTerreno(fator) {
    for (const item of malhasTerreno) {
      const { mesh, attr, baseXZ } = item;
      for (let i = 0; i < attr.count; i++) {
        const [nx, nz] = expandirPontoIlha(baseXZ[i * 2], baseXZ[i * 2 + 1], fator);
        attr.setX(i, nx);
        attr.setZ(i, nz);
      }
      attr.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
    }
    for (const b of elementosBorda) {
      const [nx, nz] = expandirPontoIlha(b.bx, b.bz, fator);
      b.obj.position.x = nx;
      b.obj.position.z = nz;
    }
  }

  // 2 Píeres / Cais de madeira na baía sul (1 Solaris, 1 Umbra) + trilha de acesso
  function criarPierPorto(px, isSol) {
    const pier = new THREE.Group();
    grupo.add(pier);

    // Trilha ligando a avenida transversal (z = 14.5) até a cabeceira do píer (z = 22.4)
    const dirX = isSol ? -1 : 1;
    for (let s = 0; s < 5; s++) {
      const k = s / 4;
      const ped = meshPS1(new THREE.BoxGeometry(2.1, 0.05, 2.0), matTerra, 0.9, { castShadow: false });
      ped.position.set(dirX * (10.5 + k * 2.0), 0.025, 15.2 + k * 6.8);
      pier.add(ped);
    }

    // Cabeceira de pedra/madeira na beira da praia + rampa suave até o deck sobre a água
    const cabeceira = meshPS1(new THREE.BoxGeometry(3.2, 0.35, 2.4), matPedra, 0.8);
    cabeceira.position.set(px, -0.08, 22.5);
    pier.add(cabeceira);

    const rampa = meshPS1(new THREE.BoxGeometry(2.6, 0.16, 2.3), matMadeira, 0.55);
    rampa.position.set(px, -0.26, 24.5);
    rampa.rotation.x = 0.22;
    pier.add(rampa);

    // Deck principal avançando sobre a água da baía (z = 25.5 até z = 33.4, y = -0.52)
    for (let i = 0; i < 8; i++) {
      const pz = 25.9 + i * 1.02;
      const prancha = meshPS1(new THREE.BoxGeometry(2.7, 0.14, 0.88), i % 2 === 0 ? matMadeira : matMadeiraEscura, 0.5);
      prancha.position.set(px, -0.52, pz);
      pier.add(prancha);
    }
    // Longarinas laterais
    for (const sx of [-1.22, 1.22]) {
      const viga = meshPS1(new THREE.BoxGeometry(0.16, 0.18, 8.2), matMadeiraEscura, 0.6);
      viga.position.set(px + sx, -0.64, 29.4);
      pier.add(viga);
    }
    // Estacas fincadas na água + cabeços de amarração
    for (const pz of [25.8, 28.4, 31.0, 33.3]) {
      for (const sx of [-1.28, 1.28]) {
        const estaca = meshPS1(new THREE.CylinderGeometry(0.13, 0.16, 2.75, 6), matMadeiraEscura, 0.45);
        estaca.position.set(px + sx, -1.25, pz);
        pier.add(estaca);
      }
    }
    // Caixote + poste de lanterna na ponta do píer
    const caixote = meshPS1(new THREE.BoxGeometry(0.68, 0.62, 0.68), matMadeira, 0.4);
    caixote.position.set(px - 0.72, -0.14, 32.1);
    caixote.rotation.y = 0.35;
    pier.add(caixote);

    const posteP = meshPS1(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 5), matMadeiraEscura, 0.45);
    posteP.position.set(px + 1.08, 0.38, 33.0);
    const lantP = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.32, 0.24),
      isSol ? matLanterna : matCristal
    );
    lantP.position.set(px + 1.08, 1.32, 33.0);
    pier.add(posteP, lantP);
    posLanternas.push({ x: px + 1.08, y: 1.32, z: 33.0 });
  }
  criarPierPorto(-12.5, true);
  criarPierPorto(12.5, false);

  // Avenida central de pedras ligando Oeste <-> Prefeitura <-> Leste
  const estradaH = meshPS1(new THREE.BoxGeometry(70, 0.06, 3.0), matCalcada, 1.5, { castShadow: false });
  estradaH.position.set(0, 0.03, 0);
  grupo.add(estradaH);

  // Ruas transversais + praça central em cada cidade
  for (const lado of [-1, 1]) {
    const estV = meshPS1(new THREE.BoxGeometry(2.4, 0.05, 29), matTerra, 1.5, { castShadow: false });
    estV.position.set(lado * 10.5, 0.025, 0);
    grupo.add(estV);

    const praca = meshPS1(new THREE.CylinderGeometry(4.2, 4.4, 0.07, 10), matCalcada, 1.4, { castShadow: false });
    praca.position.set(lado * 10.5, 0.035, 1.5);
    grupo.add(praca);

    // Poço medieval na praça de cada cidade
    const poco = new THREE.Group();
    poco.position.set(lado * 13.4, 0, 2.2);
    const pBase = meshPS1(new THREE.CylinderGeometry(0.68, 0.76, 0.72, 8), matPedra, 0.5);
    pBase.position.y = 0.36;
    const pAgua = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.05, 8), matAgua);
    pAgua.position.y = 0.56;
    const pE = meshPS1(new THREE.BoxGeometry(0.10, 1.35, 0.10), matMadeiraEscura, 0.4);
    pE.position.set(-0.56, 1.0, 0);
    const pD = pE.clone(); pD.position.x = 0.56;
    const pTel = criarTelhadoDuasAguas(1.35, 1.05, 0.55, lado < 0 ? matTelhadoSol : matTelhadoUmb, matMadeira, matMadeiraEscura);
    pTel.position.y = 1.65;
    poco.add(pBase, pAgua, pE, pD, pTel);
    grupo.add(poco);

    // Forja + Bigorna simples PS1 ao lado da praça de cada cidade
    const fxForja = lado * 12.8;
    const fzForja = 4.9;
    const forjaG = new THREE.Group();
    forjaG.position.set(fxForja, 0, fzForja);
    const fBase = meshPS1(new THREE.BoxGeometry(1.15, 0.72, 0.95), matPedraEscura, 0.55);
    fBase.position.y = 0.36;
    const fCapuz = meshPS1(new THREE.BoxGeometry(0.86, 0.82, 0.72), matPedra, 0.55);
    fCapuz.position.set(0, 1.13, 0.08);
    const fChamine = meshPS1(new THREE.CylinderGeometry(0.22, 0.32, 0.65, 5), matPedraEscura, 0.5);
    fChamine.position.set(0, 1.85, 0.12);
    const fBrasa = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.34), matFogo);
    fBrasa.position.set(0, 0.64, -0.34);
    const balde = meshPS1(new THREE.CylinderGeometry(0.22, 0.19, 0.42, 6), matMadeira, 0.4);
    balde.position.set(lado * 0.78, 0.21, -0.18);
    const baldeAgua = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 6), matAgua);
    baldeAgua.position.set(lado * 0.78, 0.41, -0.18);
    forjaG.add(fBase, fCapuz, fChamine, fBrasa, balde, baldeAgua);
    grupo.add(forjaG);

    const bxBigorna = fxForja - lado * 0.95;
    const bzBigorna = fzForja - 0.55;
    const bigornaG = new THREE.Group();
    bigornaG.position.set(bxBigorna, 0, bzBigorna);
    const bToco = meshPS1(new THREE.CylinderGeometry(0.25, 0.30, 0.50, 6), matMadeiraEscura, 0.45);
    bToco.position.y = 0.25;
    const bPe = meshPS1(new THREE.BoxGeometry(0.42, 0.14, 0.28), matFerro, 0.4);
    bPe.position.y = 0.57;
    const bTopo = meshPS1(new THREE.BoxGeometry(0.62, 0.18, 0.28), matFerro, 0.4);
    bTopo.position.y = 0.73;
    const bChifre = meshPS1(new THREE.ConeGeometry(0.10, 0.26, 4), matFerro, 0.35);
    bChifre.rotation.z = lado < 0 ? Math.PI / 2 : -Math.PI / 2;
    bChifre.position.set(lado < 0 ? -0.40 : 0.40, 0.74, 0);
    bigornaG.add(bToco, bPe, bTopo, bChifre);
    grupo.add(bigornaG);

    forjas[lado < 0 ? 'solaris' : 'umbra'] = {
      x: fxForja,
      z: fzForja,
      bigornaX: bxBigorna,
      bigornaY: 0.84,
      bigornaZ: bzBigorna,
    };

    // Postes de luz medievais ao longo da avenida
    for (const px of [7.2, 14.5, 21.8]) {
      const poste = new THREE.Group();
      poste.position.set(lado * px, 0, 1.85);
      const haste = meshPS1(new THREE.CylinderGeometry(0.06, 0.09, 2.5, 5), matFerro, 0.5);
      haste.position.y = 1.25;
      const braco = meshPS1(new THREE.BoxGeometry(0.45, 0.07, 0.07), matFerro, 0.4);
      braco.position.set(0, 2.42, -0.18);
      const lant = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.28, 0.20), matLanterna);
      lant.position.set(0, 2.24, -0.34);
      poste.add(haste, braco, lant);
      posLanternas.push({ x: lado * px, y: 2.24, z: 1.85 - 0.34 });
      grupo.add(poste);
    }
  }

  // =======================================================
  // 2. CÉU 3D REAL (SOL + LUA + ESTRELAS) & ILUMINAÇÃO
  // =======================================================
  // Sol 3D: icosaedro PS1 dourado emissivo + halo duplo suave (sem névoa!)
  const solGrupo = new THREE.Group();
  const solCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe896, transparent: true, fog: false });
  const solCore = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 1), solCoreMat);
  const solHaloInMat = new THREE.MeshBasicMaterial({
    color: 0xffd260,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const solHaloIn = new THREE.Mesh(new THREE.SphereGeometry(6.6, 10, 8), solHaloInMat);
  const solHaloOutMat = new THREE.MeshBasicMaterial({
    color: 0xffa838,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const solHaloOut = new THREE.Mesh(new THREE.SphereGeometry(9.6, 10, 8), solHaloOutMat);
  solGrupo.add(solCore, solHaloIn, solHaloOut);
  solGrupo.scale.setScalar(4.8);
  grupo.add(solGrupo);

  // Lua 3D: esfera/icosaedro prateado-azulado emissivo + aura suave (sem névoa!)
  const luaGrupo = new THREE.Group();
  const luaCoreMat = new THREE.MeshBasicMaterial({ color: 0xdceaff, transparent: true, fog: false });
  const luaCore = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), luaCoreMat);
  const luaAuraInMat = new THREE.MeshBasicMaterial({
    color: 0x82b2ff,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const luaAuraIn = new THREE.Mesh(new THREE.SphereGeometry(5.2, 10, 8), luaAuraInMat);
  const luaAuraOutMat = new THREE.MeshBasicMaterial({
    color: 0x5c8eff,
    transparent: true,
    opacity: 0.10,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const luaAuraOut = new THREE.Mesh(new THREE.SphereGeometry(7.6, 10, 8), luaAuraOutMat);
  luaGrupo.add(luaCore, luaAuraIn, luaAuraOut);
  luaGrupo.scale.setScalar(4.8);
  luaGrupo.visible = false;
  grupo.add(luaGrupo);

  // Estrelas 3D: domo de THREE.Points (~260 estrelas pixeladas em 2 camadas com cintilação)
  function criarTexEstrelaPixel() {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 1, 2, 6);
    ctx.fillRect(1, 3, 6, 2);
    ctx.fillRect(2, 2, 4, 4);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }
  const texEstrelaPixel = criarTexEstrelaPixel();
  const estrelasGrupo = new THREE.Group();
  const camadasEstrelas = [];
  let starSeed = 1337;
  const sr = () => ((starSeed = (starSeed * 16807) % 2147483647) / 2147483647);
  const coresEstrelas = [
    new THREE.Color(0xdce6ff),
    new THREE.Color(0xaee8ff),
    new THREE.Color(0xffe8b5),
  ];
  for (let camada = 0; camada < 2; camada++) {
    const qtd = 130;
    const posE = new Float32Array(qtd * 3);
    const corE = new Float32Array(qtd * 3);
    for (let i = 0; i < qtd; i++) {
      const theta = sr() * Math.PI * 2;
      const phi = Math.acos(0.08 + sr() * 0.90);
      const rad = 520 + sr() * 90;
      posE[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      posE[i * 3 + 1] = Math.cos(phi) * rad;
      posE[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
      const col = coresEstrelas[(i + camada) % coresEstrelas.length];
      corE[i * 3] = col.r;
      corE[i * 3 + 1] = col.g;
      corE[i * 3 + 2] = col.b;
    }
    const geoE = new THREE.BufferGeometry();
    geoE.setAttribute('position', new THREE.BufferAttribute(posE, 3));
    geoE.setAttribute('color', new THREE.BufferAttribute(corE, 3));
    const matE = new THREE.PointsMaterial({
      size: camada === 0 ? 4.0 : 2.8,
      sizeAttenuation: true,
      map: texEstrelaPixel,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      depthWrite: false,
      fog: false,
      alphaTest: 0.05,
    });
    const pts = new THREE.Points(geoE, matE);
    estrelasGrupo.add(pts);
    camadasEstrelas.push({ mat: matE, fase: camada * 1.9, vel: 2.1 + camada * 0.9 });
  }
  estrelasGrupo.visible = false;
  grupo.add(estrelasGrupo);

  const luzSolDia = new THREE.DirectionalLight(0xfff2d8, 2.55);
  luzSolDia.position.set(22, 34, 18);
  luzSolDia.castShadow = true;
  luzSolDia.shadow.mapSize.set(2048, 2048);
  luzSolDia.shadow.camera.near = 2;
  luzSolDia.shadow.camera.far = 98;
  const sCam = 40;
  luzSolDia.shadow.camera.left = -sCam;
  luzSolDia.shadow.camera.right = sCam;
  luzSolDia.shadow.camera.top = sCam;
  luzSolDia.shadow.camera.bottom = -sCam;
  luzSolDia.shadow.bias = -0.0007;
  grupo.add(luzSolDia);

  const luzBounce = new THREE.DirectionalLight(0x88bcff, 0.78);
  luzBounce.position.set(-20, 14, -18);
  grupo.add(luzBounce);

  const luzLuaNoite = new THREE.DirectionalLight(0x88a8ff, 0.0);
  luzLuaNoite.position.set(-16, 26, -16);
  luzLuaNoite.castShadow = true;
  luzLuaNoite.shadow.mapSize.set(1024, 1024);
  luzLuaNoite.shadow.camera.left = -sCam;
  luzLuaNoite.shadow.camera.right = sCam;
  luzLuaNoite.shadow.camera.top = sCam;
  luzLuaNoite.shadow.camera.bottom = -sCam;
  luzLuaNoite.shadow.bias = -0.001;
  grupo.add(luzLuaNoite);

  // =======================================================
  // 3. PALÁCIO / PREFEITURA MONUMENTAL NO CENTRO + MURALHA
  // =======================================================
  const alvosClick = [];

  // =======================================================
  // 2B. OBRAS COLETIVAS / MONUMENTOS JUNTO À ÁGUA (FAROL DO PORTO)
  // =======================================================
  const obrasColetivas = {};

  function criarMonumentosObras() {
    const configs = [
      { faccao: 'solaris', x: -16.4, z: 20.5, nome: 'Farol Solar do Porto', estilo: 'obra_sol' },
      { faccao: 'umbra', x: 16.4, z: 20.5, nome: 'Farol Umbral do Porto', estilo: 'obra_umb' },
    ];

    for (const cfg of configs) {
      const isSol = cfg.faccao === 'solaris';
      const root = new THREE.Group();
      root.position.set(cfg.x, 0, cfg.z);
      grupo.add(root);

      const visual = new THREE.Group();
      root.add(visual);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 6.8, 3.8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 3.2;
      hitbox.userData = { tipoClick: 'obra', faccao: cfg.faccao, x: cfg.x, z: cfg.z, nome: cfg.nome };
      root.add(hitbox);
      alvosClick.push(hitbox);

      const marcador = registrarMarcador(
        `obra_${cfg.faccao}`,
        '🏗 FAROL · 20/100',
        new THREE.Vector3(cfg.x, 4.4, cfg.z),
        cfg.estilo
      );

      const obra = {
        ...cfg,
        root,
        visual,
        marcador,
        estagio: -1,
        progresso: isSol ? 20 : 15,
        meta: 100,
        farolTopo: null,
        auraTopo: null,
        animPop: 0,
      };

      function reconstruirEstagio(estagio) {
        while (visual.children.length > 0) visual.remove(visual.children[0]);
        obra.farolTopo = null;
        obra.auraTopo = null;
        obra.estagio = estagio;

        const matTelh = isSol ? matTelhadoSol : matTelhadoUmb;
        const matLuz = isSol ? matLanterna : matCristal;

        // Base circular de pedra do canteiro
        const basePedra = meshPS1(new THREE.CylinderGeometry(1.95, 2.2, 0.45, 8), matPedraEscura, 0.9);
        basePedra.position.y = 0.22;
        visual.add(basePedra);

        if (estagio === 0) {
          // 0–49%: fundação, andaimes de madeira e caixotes
          const fund = meshPS1(new THREE.CylinderGeometry(1.35, 1.5, 0.75, 8), matPedra, 0.8);
          fund.position.y = 0.82;
          visual.add(fund);

          for (const ang of [0.4, 2.0, 3.6, 5.2]) {
            const px = Math.cos(ang) * 1.65;
            const pz = Math.sin(ang) * 1.65;
            const poste = meshPS1(new THREE.CylinderGeometry(0.08, 0.09, 2.5, 5), matMadeiraEscura, 0.45);
            poste.position.set(px, 1.45, pz);
            visual.add(poste);
          }
          const tabua1 = meshPS1(new THREE.BoxGeometry(2.7, 0.12, 0.35), matMadeira, 0.5);
          tabua1.position.set(0, 1.85, 1.42);
          const tabua2 = tabua1.clone();
          tabua2.position.set(0, 1.85, -1.42);
          const caix1 = meshPS1(new THREE.BoxGeometry(0.72, 0.66, 0.72), matMadeira, 0.4);
          caix1.position.set(-1.35, 0.76, 1.15);
          caix1.rotation.y = 0.35;
          const caix2 = meshPS1(new THREE.BoxGeometry(0.56, 0.52, 0.56), matMadeiraEscura, 0.4);
          caix2.position.set(1.25, 0.70, 1.05);
          caix2.rotation.y = -0.4;
          visual.add(tabua1, tabua2, caix1, caix2);
        } else if (estagio === 1) {
          // 50–99%: torre erguida pela metade com andaimes superiores
          const corpo = meshPS1(new THREE.CylinderGeometry(1.15, 1.45, 3.1, 8), matPedraClara, 0.9);
          corpo.position.y = 1.98;
          const faixa = meshPS1(new THREE.CylinderGeometry(1.22, 1.28, 0.4, 8), matTelh, 0.6);
          faixa.position.y = 2.6;
          visual.add(corpo, faixa);

          for (const ang of [0.3, 1.9, 3.5, 5.1]) {
            const px = Math.cos(ang) * 1.55;
            const pz = Math.sin(ang) * 1.55;
            const poste = meshPS1(new THREE.CylinderGeometry(0.08, 0.09, 4.1, 5), matMadeiraEscura, 0.45);
            poste.position.set(px, 2.25, pz);
            visual.add(poste);
          }
          const vigaSup = meshPS1(new THREE.BoxGeometry(2.8, 0.14, 0.28), matMadeira, 0.5);
          vigaSup.position.set(0, 3.65, 1.35);
          const vigaLat = meshPS1(new THREE.BoxGeometry(0.28, 0.14, 2.8), matMadeira, 0.5);
          vigaLat.position.set(1.35, 3.2, 0);
          visual.add(vigaSup, vigaLat);
        } else {
          // 100%: Farol Monumento pronto com cristal/lanterna emissiva girando no topo!
          const corpo = meshPS1(new THREE.CylinderGeometry(1.05, 1.5, 4.4, 8), matPedraClara, 0.9);
          corpo.position.y = 2.62;
          const cinta = meshPS1(new THREE.CylinderGeometry(1.24, 1.32, 0.42, 8), matTelh, 0.6);
          cinta.position.y = 3.2;
          const sacada = meshPS1(new THREE.CylinderGeometry(1.42, 1.18, 0.36, 8), matPedraEscura, 0.65);
          sacada.position.y = 4.92;
          const cupula = meshPS1(new THREE.ConeGeometry(1.35, 1.35, 8), matTelh, 0.75);
          cupula.position.y = 6.75;
          const pinaculo = meshPS1(new THREE.OctahedronGeometry(0.28, 0), matOuro, 0.35);
          pinaculo.position.y = 7.55;

          const porta = meshPS1(new THREE.BoxGeometry(0.68, 1.25, 0.2), matMadeiraEscura, 0.5);
          porta.position.set(0, 1.05, 1.38);

          const farolTopo = new THREE.Group();
          farolTopo.position.y = 5.62;
          const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), matLuz);
          const anel = meshPS1(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 8), matOuro, 0.4);
          anel.position.y = -0.35;
          farolTopo.add(cristal, anel);

          const auraTopo = new THREE.Mesh(
            new THREE.SphereGeometry(1.05, 8, 6),
            new THREE.MeshBasicMaterial({
              color: isSol ? 0xffbe48 : 0x55ffe0,
              transparent: true,
              opacity: 0.24,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          auraTopo.position.y = 5.62;

          visual.add(corpo, cinta, sacada, cupula, pinaculo, porta, farolTopo, auraTopo);
          obra.farolTopo = farolTopo;
          obra.auraTopo = auraTopo;
        }
      }

      obra.reconstruirEstagio = reconstruirEstagio;
      reconstruirEstagio(0);
      obrasColetivas[cfg.faccao] = obra;
    }
  }
  criarMonumentosObras();

  function atualizarObra(faccao, progresso, meta = 100) {
    const obra = obrasColetivas[faccao === 'umbra' ? 'umbra' : 'solaris'];
    if (!obra) return;
    const m = Math.max(1, Number(meta) || 100);
    const p = Math.max(0, Number(progresso) || 0);
    obra.progresso = p;
    obra.meta = m;

    const pct = p / m;
    const novoEstagio = pct >= 1 ? 2 : (pct >= 0.5 ? 1 : 0);
    if (novoEstagio !== obra.estagio) {
      obra.reconstruirEstagio(novoEstagio);
      obra.animPop = 1.0;
    }

    const pronto = p >= m;
    obra.marcador.texto = pronto ? '✨ FAROL PRONTO' : `🏗 FAROL · ${Math.min(m, Math.round(p))}/${m}`;
    obra.marcador.pos.set(obra.x, novoEstagio === 2 ? 8.2 : (novoEstagio === 1 ? 5.2 : 3.4), obra.z);
  }

  function animarContribuicaoObra(faccao) {
    const obra = obrasColetivas[faccao === 'umbra' ? 'umbra' : 'solaris'];
    if (!obra) return;
    obra.animPop = 1.0;
    const isSol = obra.faccao === 'solaris';
    if (vfx) {
      vfx.construcao({ x: obra.x, z: obra.z });
      vfx.emitir(38, {
        x: obra.x,
        y: obra.estagio === 2 ? 5.2 : 2.1,
        z: obra.z,
        esfera: [0.6, 1.8],
        velY: [2.2, 5.2],
        vida: [0.55, 1.15],
        tam: [0.1, 0.2],
        tamFim: 0.0,
        cor: isSol ? 0xffd258 : 0x55ffe0,
        corFim: 0xffffff,
        intensidade: 2.6,
        gravidade: 5.5,
      });
    }
  }

  const pisoPref = meshPS1(new THREE.CylinderGeometry(5.6, 5.9, 0.22, 12), matCalcada, 1.2, { castShadow: false });
  pisoPref.position.y = 0.11;
  grupo.add(pisoPref);

  const pref = new THREE.Group();
  grupo.add(pref);

  // Salão principal octogonal com molduras e vitral
  const salao = meshPS1(new THREE.CylinderGeometry(3.1, 3.35, 3.4, 8), matPedraClara, 1.1);
  salao.position.y = 1.9;
  pref.add(salao);

  const cornija1 = meshPS1(new THREE.CylinderGeometry(3.45, 3.3, 0.35, 8), matPedraEscura, 0.9);
  cornija1.position.y = 3.7;
  pref.add(cornija1);

  // 4 Torrezinhas góticas nos cantos do Palácio da Prefeitura
  for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const tx = Math.cos(ang) * 2.85;
    const tz = Math.sin(ang) * 2.85;
    const tCorpo = meshPS1(new THREE.CylinderGeometry(0.68, 0.78, 5.2, 6), matPedra, 0.85);
    tCorpo.position.set(tx, 2.7, tz);
    const tCone = meshPS1(new THREE.ConeGeometry(0.88, 1.65, 6), matPrefBandeira, 0.8);
    tCone.position.set(tx, 6.1, tz);
    pref.add(tCorpo, tCone);
  }

  // Torre Central do Relógio
  const torreRelogio = meshPS1(new THREE.CylinderGeometry(1.75, 2.05, 4.4, 8), matPedra, 1.0);
  torreRelogio.position.y = 5.8;
  pref.add(torreRelogio);

  // Relógio Dourado gigante na frente da torre!
  const relogioAro = meshPS1(new THREE.CylinderGeometry(0.85, 0.85, 0.18, 10), matPrefDetalhe, 0.5);
  relogioAro.rotation.x = Math.PI / 2;
  relogioAro.position.set(0, 6.1, 1.88);
  const relogioFundo = new THREE.Mesh(new THREE.CircleGeometry(0.68, 10), new THREE.MeshBasicMaterial({ color: 0x161224 }));
  relogioFundo.position.set(0, 6.1, 1.98);
  const ponteiro1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.04), matPrefDetalhe);
  ponteiro1.position.set(0, 6.26, 2.01);
  const ponteiro2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.04), matPrefDetalhe);
  ponteiro2.position.set(0.14, 6.1, 2.01);
  pref.add(relogioAro, relogioFundo, ponteiro1, ponteiro2);

  // Telhado agudo monumental + Orbe Real girando
  const prefTelhado = meshPS1(new THREE.ConeGeometry(2.35, 3.4, 8), matPrefBandeira, 1.0);
  prefTelhado.position.y = 9.7;
  pref.add(prefTelhado);

  const orbePref = meshPS1(new THREE.OctahedronGeometry(0.52, 0), matPrefDetalhe, 0.45);
  orbePref.position.y = 11.75;
  pref.add(orbePref);

  // Escadaria Real + Arco de Entrada com Vitral
  const escada1 = meshPS1(new THREE.BoxGeometry(2.6, 0.28, 1.4), matPedraClara, 0.8);
  escada1.position.set(0, 0.34, 3.4);
  const tapeteReal = meshPS1(new THREE.BoxGeometry(1.4, 0.08, 2.1), matPrefBandeira, 0.6);
  tapeteReal.position.set(0, 0.50, 3.55);
  const portalPref = meshPS1(new THREE.BoxGeometry(1.5, 2.3, 0.25), matMadeiraEscura, 0.6);
  portalPref.position.set(0, 1.65, 3.15);
  const vitral = new THREE.Mesh(new THREE.CircleGeometry(0.55, 8), matVitral);
  vitral.position.set(0, 3.05, 3.25);
  pref.add(escada1, tapeteReal, portalPref, vitral);

  registrarMarcador('prefeitura', 'PREFEITURA', new THREE.Vector3(0, 12.6, 0), 'prefeitura');

  // Personagem Oficial do PREFEITO DA MURALHA clicável na escadaria!
  const prefeitoNpc = criarPrefeito({ faccao: 'neutro' });
  prefeitoNpc.root.scale.setScalar(1.0);
  prefeitoNpc.root.position.set(0, 0.52, 3.85);
  pref.add(prefeitoNpc.root);

  const hitPrefeito = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.8, 2.0),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitPrefeito.position.set(0, 1.6, 3.85);
  hitPrefeito.userData = { tipoClick: 'prefeito' };
  pref.add(hitPrefeito);
  alvosClick.push(hitPrefeito);

  registrarMarcador('npc_prefeito', '@prefeito', new THREE.Vector3(0, 3.15, 3.85), 'prefeito');

  // Muralha Circular + Muralha Divisória de ponta a ponta (destrutíveis na Guerra!)
  const blocosMuralha = [];
  function adicionarBlocoMuralha(x, z, w, h, d, rotY = 0, mat = matPedra) {
    const m = meshPS1(new THREE.BoxGeometry(w, h, d), mat, 1.05);
    m.position.set(x, h / 2, z);
    m.rotation.y = rotY;
    grupo.add(m);
    blocosMuralha.push({
      mesh: m,
      baseY: h / 2,
      quedaRotX: (Math.random() - 0.5) * 1.4,
      quedaRotZ: (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.8),
      atraso: Math.random() * 0.45,
    });
  }

  const segAnel = 12, raioAnel = 5.65;
  for (let i = 0; i < segAnel; i++) {
    // Deixa a abertura frontal livre pra ver o Prefeito e a escadaria!
    if (i === 2 || i === 3) continue;
    const a1 = (i / segAnel) * Math.PI * 2;
    const a2 = ((i + 1) / segAnel) * Math.PI * 2;
    const am = (a1 + a2) / 2;
    const comp = 2 * raioAnel * Math.sin(Math.PI / segAnel) + 0.24;
    const isPortao = i === 0 || i === 5 || i === 6 || i === 11;
    adicionarBlocoMuralha(Math.cos(am) * raioAnel, Math.sin(am) * raioAnel, comp, isPortao ? 2.4 : 2.9, 0.85, -am + Math.PI / 2, isPortao ? matFerro : matPedra);
  }

  for (const dir of [-1, 1]) {
    for (let s = 0; s < 16; s++) {
      if (dir === -1 && s >= 7 && s <= 9) continue; // Vão na borda norte da Muralha pra Entrada da Dungeon
      const z = dir * (6.8 + s * 2.45);
      adicionarBlocoMuralha(0, z, 1.25, 2.9, 2.5, 0, s % 2 === 0 ? matPedra : matPedraEscura);
    }
    for (const tz of [19.0, 33.5]) {
      const tMarco = meshPS1(new THREE.CylinderGeometry(1.1, 1.25, 4.4, 7), matPedraEscura, 1.0);
      tMarco.position.set(0, 2.2, dir * tz);
      grupo.add(tMarco);
      const cMarco = meshPS1(new THREE.ConeGeometry(1.3, 1.4, 7), matPrefBandeira, 0.9);
      cMarco.position.set(0, 5.1, dir * tz);
      grupo.add(cMarco);
    }
  }

  // =======================================================
  // 3b. ENTRADA DA DUNGEON (BORDA CENTRAL/NORTE DA MURALHA)
  // =======================================================
  const posDungeon = { x: 0, y: 0, z: -25.8 };
  const entradaDungeon = criarEntradaDungeon();
  entradaDungeon.grupo.position.set(posDungeon.x, posDungeon.y, posDungeon.z);
  entradaDungeon.abrirPortao();
  grupo.add(entradaDungeon.grupo);
  alvosClick.push(entradaDungeon.hit);
  registrarMarcador('dungeon_lich', '⚔ DUNGEON · LICH', new THREE.Vector3(posDungeon.x, 6.4, posDungeon.z), 'dungeon');

  const poeiras = [];
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x9c8f82 : 0xffaa44 })
    );
    p.visible = false;
    grupo.add(p);
    poeiras.push({ mesh: p, fase: i * 0.65 });
  }

  // =======================================================
  // 4. ESCOLAS / CENTROS DE TREINO (COM TELHADO 2 ÁGUAS LIMPO!)
  // =======================================================
  const chamas = [];
  const luzesFogo = [];

  function criarEscolaETreino(cx, cz, isSol) {
    const esc = new THREE.Group();
    esc.position.set(cx, 0, cz);
    grupo.add(esc);

    const base = meshPS1(new THREE.BoxGeometry(4.4, 2.4, 3.2), matPedraClara, 0.95);
    base.position.set(0, 1.2, -2.0);
    esc.add(base);

    const telh = criarTelhadoDuasAguas(4.4, 3.2, 1.65, isSol ? matTelhadoSol : matTelhadoUmb, matReboco, matMadeiraEscura);
    telh.position.set(0, 2.4, -2.0);
    esc.add(telh);

    const porta = meshPS1(new THREE.BoxGeometry(0.95, 1.55, 0.14), matMadeiraEscura, 0.55);
    porta.position.set(0, 0.78, -0.36);
    esc.add(porta);

    for (const jx of [-1.35, 1.35]) {
      const mold = meshPS1(new THREE.BoxGeometry(0.68, 0.72, 0.12), matMadeiraEscura, 0.45);
      mold.position.set(jx, 1.5, -0.37);
      const jan = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.14), matJanela);
      jan.position.set(jx, 1.5, -0.36);
      esc.add(mold, jan);
    }

    registrarMarcador(
      isSol ? 'escola_sol' : 'escola_umb',
      isSol ? 'ESCOLA SOLARIS' : 'ESCOLA UMBRA',
      new THREE.Vector3(cx, 4.7, cz - 2.0),
      isSol ? 'solaris' : 'umbra'
    );

    for (const bx of [-1.55, 1.55]) {
      const b = new THREE.Group();
      b.position.set(bx, 0, 1.35);
      const est = meshPS1(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 5), matMadeira, 0.35);
      est.position.y = 0.68;
      const br = meshPS1(new THREE.BoxGeometry(0.88, 0.09, 0.09), matMadeira, 0.35);
      br.position.y = 1.02;
      const sc = meshPS1(new THREE.CylinderGeometry(0.18, 0.16, 0.58, 6), matPalha, 0.35);
      sc.position.y = 0.96;
      b.add(est, br, sc);
      esc.add(b);
    }

    const pedraF = meshPS1(new THREE.CylinderGeometry(0.62, 0.72, 0.22, 7), matPedraEscura, 0.45);
    pedraF.position.set(0, 0.11, 1.4);
    esc.add(pedraF);
    const ch = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 5), isSol ? matFogo : matCristal);
    ch.position.set(0, 0.56, 1.4);
    esc.add(ch);
    chamas.push(ch);
    fogosEscola.push({ x: cx, y: 0.78, z: cz + 1.4, sol: isSol });

    const luz = new THREE.PointLight(isSol ? 0xff8828 : 0x44ffd8, 2.0, 16, 1.4);
    luz.position.set(cx, 2.0, cz + 1.4);
    grupo.add(luz);
    luzesFogo.push(luz);

    const hitEsc = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 4.4, 4.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitEsc.position.set(0, 2.0, -1.6);
    hitEsc.userData = { tipoClick: 'escola', faccao: isSol ? 'solaris' : 'umbra', x: cx, z: cz - 1.6 };
    esc.add(hitEsc);
    alvosClick.push(hitEsc);
  }

  criarEscolaETreino(-10.5, 0, true);
  criarEscolaETreino(10.5, 0, false);

  // =======================================================
  // 5. CASAS ENXAIMEL PERFEITAS (TELHADO 2 ÁGUAS + VARANDA!) + VAGUINHAS
  // =======================================================
  const lotes = [];

  function construirMeshCasa(matTelhado, nivelCasa = 1) {
    const c = new THREE.Group();
    if (nivelCasa === 1) {
      // NV. 1: CABANA ENXAIMEL COM TELHADO 2 ÁGUAS LIMPO, VARANDA E BARRIL!
      const base = meshPS1(new THREE.BoxGeometry(2.65, 0.46, 2.35), matPedraEscura, 0.8);
      base.position.y = 0.23;
      c.add(base);

      const corpo = meshPS1(new THREE.BoxGeometry(2.48, 1.56, 2.16), matReboco, 0.85);
      corpo.position.y = 1.24;
      c.add(corpo);

      // Vigas enxaimel nos 4 cantos e travessa horizontal
      for (const vx of [-1.22, 1.22]) {
        for (const vz of [-1.06, 1.06]) {
          const viga = meshPS1(new THREE.BoxGeometry(0.15, 1.60, 0.15), matMadeiraEscura, 0.55);
          viga.position.set(vx, 1.24, vz);
          c.add(viga);
        }
      }
      const cintaF = meshPS1(new THREE.BoxGeometry(2.54, 0.13, 0.13), matMadeiraEscura, 0.55);
      cintaF.position.set(0, 1.98, 1.06);
      const cintaT = cintaF.clone(); cintaT.position.z = -1.06;
      c.add(cintaF, cintaT);

      // Telhado 2 águas perfeito (frontão fechado + cumeeira!)
      const telh = criarTelhadoDuasAguas(2.56, 2.24, 1.28, matTelhado, matReboco, matMadeiraEscura);
      telh.position.y = 2.02;
      c.add(telh);

      // Chaminé de pedra
      const cham = meshPS1(new THREE.BoxGeometry(0.42, 1.25, 0.42), matPedra, 0.6);
      cham.position.set(0.75, 2.95, -0.45);
      c.add(cham);

      // Varandinha de entrada (degrau + 2 pilares + toldo + porta + lanterna)
      const degrau = meshPS1(new THREE.BoxGeometry(1.15, 0.22, 0.65), matPedra, 0.6);
      degrau.position.set(-0.34, 0.11, 1.38);
      const batente = meshPS1(new THREE.BoxGeometry(0.78, 1.50, 0.14), matMadeiraEscura, 0.5);
      batente.position.set(-0.34, 0.98, 1.08);
      const porta = meshPS1(new THREE.BoxGeometry(0.64, 1.40, 0.16), matMadeira, 0.5);
      porta.position.set(-0.34, 0.96, 1.10);
      const toldo = meshPS1(new THREE.BoxGeometry(1.18, 0.10, 0.68), matMadeiraEscura, 0.5);
      toldo.position.set(-0.34, 1.78, 1.36);
      toldo.rotation.x = 0.22;
      for (const px of [-0.84, 0.16]) {
        const pil = meshPS1(new THREE.BoxGeometry(0.10, 1.55, 0.10), matMadeiraEscura, 0.45);
        pil.position.set(px, 0.98, 1.62);
        c.add(pil);
      }
      const lant = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.15), matLanterna);
      lant.position.set(0.16, 1.52, 1.62);
      c.add(degrau, batente, porta, toldo, lant);

      // Janelas com moldura e floreira
      const moldJ = meshPS1(new THREE.BoxGeometry(0.60, 0.60, 0.10), matMadeiraEscura, 0.45);
      moldJ.position.set(0.66, 1.36, 1.08);
      const vidJ = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.12), matJanela);
      vidJ.position.set(0.66, 1.36, 1.09);
      const barril = meshPS1(new THREE.CylinderGeometry(0.22, 0.20, 0.48, 7), matMadeira, 0.4);
      barril.position.set(0.95, 0.46, 1.35);
      c.add(moldJ, vidJ, barril);
    } else if (nivelCasa === 2) {
      // NV. 2: SOBRADO MEDIEVAL DE PEDRA + ENXAIMEL SALIENTE!
      const terreo = meshPS1(new THREE.BoxGeometry(2.68, 1.65, 2.38), matPedra, 0.85);
      terreo.position.y = 0.82;
      const sobrado = meshPS1(new THREE.BoxGeometry(2.96, 1.42, 2.62), matReboco, 0.85);
      sobrado.position.y = 2.35;
      const telh = criarTelhadoDuasAguas(3.04, 2.70, 1.45, matTelhado, matReboco, matMadeiraEscura);
      telh.position.y = 3.06;
      const cham = meshPS1(new THREE.BoxGeometry(0.48, 1.6, 0.48), matPedraEscura, 0.6);
      cham.position.set(0.95, 3.9, -0.45);
      const porta = meshPS1(new THREE.BoxGeometry(0.76, 1.48, 0.14), matMadeiraEscura, 0.5);
      porta.position.set(0, 0.74, 1.20);
      const j1 = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.50, 0.12), matJanela);
      j1.position.set(-0.78, 2.35, 1.32);
      const j2 = j1.clone(); j2.position.x = 0.78;
      const j3 = j1.clone(); j3.position.set(0, 2.35, 1.32);
      c.add(terreo, sobrado, telh, cham, porta, j1, j2, j3);
    } else {
      // NV. 3: FORTALEZA / MINI-TORRE NOBRE
      const base = meshPS1(new THREE.BoxGeometry(2.8, 1.85, 2.6), matPedraEscura, 0.9);
      base.position.y = 0.92;
      const torre = meshPS1(new THREE.CylinderGeometry(1.14, 1.35, 2.8, 7), matPedraClara, 0.85);
      torre.position.y = 3.1;
      const cone = meshPS1(new THREE.ConeGeometry(1.52, 1.95, 7), matTelhado, 0.85);
      cone.position.y = 5.42;
      const ponta = meshPS1(new THREE.OctahedronGeometry(0.36, 0), matOuro, 0.4);
      ponta.position.y = 6.65;
      const porta = meshPS1(new THREE.BoxGeometry(0.78, 1.50, 0.14), matFerro, 0.5);
      porta.position.set(0, 0.75, 1.31);
      const j1 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.12), matJanela);
      j1.position.set(0, 3.25, 1.18);
      c.add(base, torre, cone, ponta, porta, j1);
    }
    return c;
  }

  // VAGUINHA LIVRE mais limpa e charmosa (pedras de fundação nos cantos + postes + lanterninha)
  function criarVaguinhaVisual() {
    const v = new THREE.Group();
    const solo = meshPS1(new THREE.BoxGeometry(2.95, 0.08, 2.65), matVagaChao, 0.85, { castShadow: false });
    solo.position.y = 0.04;
    v.add(solo);

    // Moldura baixa de pedras + 4 estacas de madeira com lanterninha na frente
    for (const sx of [-1.36, 1.36]) {
      for (const sz of [-1.22, 1.22]) {
        const pedraC = meshPS1(new THREE.BoxGeometry(0.34, 0.24, 0.34), matPedra, 0.45);
        pedraC.position.set(sx, 0.12, sz);
        const est = meshPS1(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 5), matMadeiraEscura, 0.4);
        est.position.set(sx, 0.44, sz);
        v.add(pedraC, est);
      }
    }
    const tabuaF = meshPS1(new THREE.BoxGeometry(2.74, 0.08, 0.06), matMadeira, 0.45);
    tabuaF.position.set(0, 0.52, 1.22);
    const tabuaT = tabuaF.clone(); tabuaT.position.z = -1.22;
    const tabuaE = meshPS1(new THREE.BoxGeometry(0.06, 0.08, 2.46), matMadeira, 0.45);
    tabuaE.position.set(-1.36, 0.52, 0);
    const tabuaD = tabuaE.clone(); tabuaD.position.x = 1.36;
    v.add(tabuaF, tabuaT, tabuaE, tabuaD);
    return v;
  }

  const coordsLotes = [];
  const xCols = [7.4, 15.6, 20.0, 24.4];
  const zRows = [-12.2, -7.9, -3.6, 4.4, 8.7, 13.0];
  for (const z of zRows) for (const x of xCols) coordsLotes.push([x, z]);

  const beaconGrupo = new THREE.Group();
  beaconGrupo.visible = false;
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  const beaconFeixe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 10.5, 8, 1, true), beaconMat);
  beaconFeixe.position.y = 5.25;
  beaconGrupo.add(beaconFeixe);
  grupo.add(beaconGrupo);

  // Segundo feixe vertical brilhante + anel pulsante no chão exclusivo do Tutorial
  const tutorialBeacon = new THREE.Group();
  tutorialBeacon.visible = false;
  const tutFeixeMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tutFeixe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.72, 14.0, 10, 1, true), tutFeixeMat);
  tutFeixe.position.y = 7.0;
  const tutAnelMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tutAnel = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.45, 24), tutAnelMat);
  tutAnel.rotation.x = -Math.PI / 2;
  tutAnel.position.y = 0.09;
  tutorialBeacon.add(tutFeixe, tutAnel);
  grupo.add(tutorialBeacon);

  function setBeaconTutorial(x, z, corHex = 0xffd258) {
    if (x === null || x === undefined || x === false) {
      tutorialBeacon.visible = false;
      return;
    }
    tutorialBeacon.visible = true;
    tutorialBeacon.position.set(x, 0, z);
    tutFeixeMat.color.setHex(corHex);
    tutAnelMat.color.setHex(corHex);
  }

  const marcadorJogador = registrarMarcador('jogador', '@yngxan', new THREE.Vector3(0, 5, 0), 'jogador');
  marcadorJogador.ativo = false;

  const MAX_BAIRROS = 99;
  let bairroAtual = 1;
  let populacaoSimulada = 0;
  let jogadorInfo = null; // { arroba, faccao, loteLocal, bairro, nivelCasa }
  let loteJogadorAtual = null;

  function normalizarBairroMapa(numBairro) {
    const n = Math.trunc(Number(numBairro));
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(MAX_BAIRROS, n);
  }

  for (const faccao of ['solaris', 'umbra']) {
    const isSol = faccao === 'solaris';
    const lado = isSol ? -1 : 1;
    const matTelh = isSol ? matTelhadoSol : matTelhadoUmb;

    coordsLotes.forEach(([cx, cz], idx) => {
      const x = lado * cx;
      const z = cz;
      const root = new THREE.Group();
      root.position.set(x, 0, z);
      grupo.add(root);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 3.8, 2.9),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.6;
      root.add(hitbox);

      // Reino começa zerado: todas as vagas livres (VAGA #) até jogadores ou simulação ocuparem!
      const ocupadoInicial = false;
      const donoInicial = null;
      const nivelInicial = 0;

      const vagaGrupo = criarVaguinhaVisual();
      root.add(vagaGrupo);

      const casaContainer = new THREE.Group();
      root.add(casaContainer);

      // Marcador HTML nítido pra cada vaguinha livre!
      const marcadorVaga = registrarMarcador(
        `vaga_${faccao}_${idx}`,
        `VAGA #${idx + 1}`,
        new THREE.Vector3(x, 1.35, z),
        'vaga'
      );

      const loteObj = {
        id: `${faccao}_${idx}`,
        faccao,
        loteLocal: idx,
        bairro: bairroAtual,
        numeroGlobal: idx + 1,
        x,
        z,
        ocupado: ocupadoInicial,
        dono: donoInicial,
        ehJogador: false,
        nivelCasa: nivelInicial,
        animSubir: 0,
        _nivelVisual: 0,
        root,
        vagaGrupo,
        casaContainer,
        matTelh,
        marcadorVaga,
      };

      function reconstruirVisual(animar = false) {
        if (loteObj.ocupado) {
          vagaGrupo.visible = false;
          marcadorVaga.ativo = false;
          const nv = loteObj.nivelCasa || 1;
          if (loteObj._nivelVisual !== nv || casaContainer.children.length === 0 || animar) {
            while (casaContainer.children.length > 0) casaContainer.remove(casaContainer.children[0]);
            const m = construirMeshCasa(loteObj.matTelh, nv);
            m.rotation.y = z > 0 ? Math.PI : 0;
            casaContainer.add(m);
            loteObj._nivelVisual = nv;
          }
          if (animar) {
            loteObj.animSubir = 1.0;
            casaContainer.scale.y = 0.05;
          } else {
            loteObj.animSubir = 0;
            casaContainer.scale.y = 1.0;
          }
        } else {
          while (casaContainer.children.length > 0) casaContainer.remove(casaContainer.children[0]);
          loteObj._nivelVisual = 0;
          loteObj.animSubir = 0;
          vagaGrupo.visible = true;
          marcadorVaga.texto = `VAGA #${loteObj.numeroGlobal}`;
          marcadorVaga.ativo = true;
        }
      }

      loteObj.reconstruirVisual = reconstruirVisual;
      reconstruirVisual(false);

      hitbox.userData = { tipoClick: 'lote', lote: loteObj };
      alvosClick.push(hitbox);
      lotes.push(loteObj);
    });
  }

  function aplicarBairroNosLotes(animarJogador = false, animarSim = false) {
    const total = coordsLotes.length;
    const qtdSimPorLado = populacaoSimulada > 0 ? Math.min(total, Math.ceil(populacaoSimulada / 2)) : 0;
    loteJogadorAtual = null;

    for (const l of lotes) {
      const idx = l.loteLocal;
      l.bairro = bairroAtual;
      l.numeroGlobal = (bairroAtual - 1) * total + idx + 1;

      const ehLoteDoJogador = !!(
        jogadorInfo
        && bairroAtual === jogadorInfo.bairro
        && l.faccao === jogadorInfo.faccao
        && l.loteLocal === jogadorInfo.loteLocal
      );

      if (ehLoteDoJogador) {
        const eraNovo = !l.ocupado || !l.ehJogador || l.nivelCasa !== jogadorInfo.nivelCasa;
        l.ocupado = true;
        l.dono = jogadorInfo.arroba;
        l.ehJogador = true;
        l.nivelCasa = jogadorInfo.nivelCasa || 1;
        loteJogadorAtual = l;
        l.reconstruirVisual(animarJogador && eraNovo);
      } else {
        l.ehJogador = false;
        if (qtdSimPorLado > 0 && idx < qtdSimPorLado) {
          const eraNovo = !l.ocupado;
          const semente = bairroAtual * 37 + idx * 13 + (l.faccao === 'solaris' ? 5 : 11);
          l.ocupado = true;
          l.dono = nomeSimulado(l.faccao, bairroAtual, idx);
          l.nivelCasa = semente % 9 === 0 ? 3 : (semente % 4 === 0 ? 2 : 1);
          l.reconstruirVisual(animarSim && eraNovo);
        } else {
          l.ocupado = false;
          l.dono = null;
          l.nivelCasa = 0;
          l.reconstruirVisual(false);
        }
      }
    }

    if (loteJogadorAtual && jogadorInfo) {
      beaconGrupo.visible = true;
      beaconGrupo.position.set(loteJogadorAtual.x, 0, loteJogadorAtual.z);
      beaconMat.color.setHex(jogadorInfo.faccao === 'solaris' ? 0xffc844 : 0x55ffe0);

      marcadorJogador.ativo = true;
      marcadorJogador.texto = `${jogadorInfo.arroba} · LOTE #${loteJogadorAtual.numeroGlobal}`;
      marcadorJogador.estilo = jogadorInfo.faccao === 'solaris' ? 'jogador_sol' : 'jogador_umb';
      const nv = loteJogadorAtual.nivelCasa || 1;
      marcadorJogador.pos.set(loteJogadorAtual.x, nv === 3 ? 7.4 : (nv === 2 ? 5.2 : 4.2), loteJogadorAtual.z);
    } else {
      beaconGrupo.visible = false;
      marcadorJogador.ativo = false;
    }
  }

  function setBairroAtual(numBairro) {
    bairroAtual = normalizarBairroMapa(numBairro);
    aplicarBairroNosLotes(false);
    return bairroAtual;
  }

  function getBairroAtual() {
    return bairroAtual;
  }

  function focarJogador(arroba, faccao, loteLocal, nivelCasa = 1, animar = true, bairro = jogadorInfo?.bairro ?? 1) {
    const total = coordsLotes.length;
    const idxNorm = ((Math.trunc(Number(loteLocal) || 0) % total) + total) % total;
    const bairroNorm = normalizarBairroMapa(bairro);
    jogadorInfo = {
      arroba,
      faccao,
      loteLocal: idxNorm,
      bairro: bairroNorm,
      nivelCasa: nivelCasa || 1,
    };

    aplicarBairroNosLotes(animar);

    if (loteJogadorAtual) {
      return { x: loteJogadorAtual.x, z: loteJogadorAtual.z, lote: loteJogadorAtual };
    }

    const lado = faccao === 'solaris' ? -1 : 1;
    const [cx, cz] = coordsLotes[idxNorm] || [15.6, -3.6];
    return { x: lado * cx, z: cz, lote: null };
  }

  function selecionarPorRay(raycaster) {
    const hits = raycaster.intersectObjects(alvosClick, false);
    if (hits.length > 0) return { ...hits[0].object.userData, ponto: hits[0].point.clone() };
    return null;
  }

  // =======================================================
  // 6. FAZENDAS + PEDRAS, ARBUSTOS E MATA AO LONGE
  // =======================================================
  const pasMoinho = [];
  function criarFazenda(fx, fz, lado) {
    const fzG = new THREE.Group();
    fzG.position.set(fx, 0, fz);
    grupo.add(fzG);

    const solo = meshPS1(new THREE.BoxGeometry(6.2, 0.1, 5.2), matMadeiraEscura, 0.9, { castShadow: false });
    solo.position.y = 0.05;
    fzG.add(solo);

    for (let rz = -1.9; rz <= 1.9; rz += 0.72) {
      const trigo = meshPS1(new THREE.BoxGeometry(5.4, 0.52, 0.38), matTrigo, 0.6);
      trigo.position.set(0, 0.31, rz);
      fzG.add(trigo);
    }

    const moinho = new THREE.Group();
    moinho.position.set(lado * 4.2, 0, -1.6);
    const mTorre = meshPS1(new THREE.CylinderGeometry(0.8, 1.25, 4.0, 6), matReboco, 0.9);
    mTorre.position.y = 2.0;
    const mTopo = meshPS1(new THREE.ConeGeometry(1.05, 1.05, 6), matTelhadoEscola, 0.8);
    mTopo.position.y = 4.5;
    const eixo = new THREE.Group();
    eixo.position.set(0, 3.5, 0.88);
    for (let i = 0; i < 4; i++) {
      const pa = meshPS1(new THREE.BoxGeometry(0.28, 1.8, 0.06), matPalha, 0.45);
      pa.position.y = 0.9;
      const br = new THREE.Group();
      br.rotation.z = (i * Math.PI) / 2;
      br.add(pa);
      eixo.add(br);
    }
    moinho.add(mTorre, mTopo, eixo);
    fzG.add(moinho);
    pasMoinho.push(eixo);

    registrarMarcador(lado < 0 ? 'faz_sol' : 'faz_umb', 'FAZENDA', new THREE.Vector3(fx, 3.8, fz), 'fazenda');

    const hitFaz = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 3.6, 6.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitFaz.position.set(0, 1.5, 0);
    hitFaz.userData = { tipoClick: 'fazenda', faccao: lado < 0 ? 'solaris' : 'umbra', x: fx, z: fz };
    fzG.add(hitFaz);
    alvosClick.push(hitFaz);
  }

  criarFazenda(-31.0, 0.6, -1);
  criarFazenda(31.0, 0.6, 1);

  // Afloramento de Cristal/Mina por lado nas bordas
  for (const lado of [-1, 1]) {
    const mx = lado * 29.5;
    const mz = 10.5;
    const my = alturaRelevo(mx, mz);
    const minaG = new THREE.Group();
    minaG.position.set(mx, my, mz);
    const r1 = meshPS1(new THREE.DodecahedronGeometry(0.95, 0), matPedraEscura, 0.7);
    r1.position.set(0, 0.42, 0);
    r1.scale.set(1.25, 0.75, 1.1);
    const r2 = meshPS1(new THREE.DodecahedronGeometry(0.65, 0), matPedra, 0.55);
    r2.position.set(lado * 0.65, 0.28, -0.45);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 5), matCristal);
    c1.position.set(-lado * 0.15, 0.92, 0.10);
    c1.rotation.set(0.18, 0.4, -lado * 0.22);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 5), matCristal);
    c2.position.set(lado * 0.35, 0.74, -0.22);
    c2.rotation.set(-0.24, 0.1, lado * 0.28);
    const o1 = meshPS1(new THREE.OctahedronGeometry(0.28, 0), matOuro, 0.35);
    o1.position.set(-lado * 0.48, 0.52, -0.28);
    minaG.add(r1, r2, c1, c2, o1);
    grupo.add(minaG);
    minas[lado < 0 ? 'solaris' : 'umbra'] = { x: mx, y: my, z: mz };
  }

  let seed = 77;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  function pontoNoPlatoIlha(x, z, margem = 0.89) {
    const ang = Math.atan2(z, x);
    if (Math.hypot(x, z) > raioIlha(ang) * margem) return false;
    // Evita trilhas, cabeceiras dos píeres e canteiros dos monumentos nas baías sul
    if (z > 13.8 && (Math.abs(x + 12.5) < 2.6 || Math.abs(x - 12.5) < 2.6)) return false;
    if (z > 16.5 && (Math.hypot(x + 16.4, z - 20.5) < 3.6 || Math.hypot(x - 16.4, z - 20.5) < 3.6)) return false;
    return true;
  }

  // Arbustos e pedras espalhados pelas bordas pra dar vida ao terreno
  for (let i = 0; i < 65; i++) {
    const x = (r() - 0.5) * 76;
    const z = (r() - 0.5) * 68;
    if (!pontoNoPlatoIlha(x, z, 0.90)) continue;
    if (Math.abs(x) < 26.5 && Math.abs(z) < 14.5) continue;
    if (Math.abs(x) < 6.0 && z < -19.5 && z > -31.5) continue;
    if (Math.abs(x) < 3.2) continue;
    if (Math.hypot(Math.abs(x) - 29.5, z - 10.5) < 3.5) continue;
    const ehPedra = i % 2 === 0;
    const deco = meshPS1(
      new THREE.DodecahedronGeometry(0.42 + r() * 0.35, 0),
      ehPedra ? matPedra : matArbusto,
      0.5
    );
    deco.position.set(x, alturaRelevo(x, z) + 0.22, z);
    deco.scale.y = 0.65;
    grupo.add(deco);
    elementosBorda.push({ obj: deco, bx: x, bz: z });
  }

  function criarArvorePinheiro(x, z, esc, moverComIlha = true) {
    const y = Math.max(0, alturaRelevo(x, z) - 0.08);
    const a = new THREE.Group();
    a.position.set(x, y, z);
    a.scale.setScalar(esc);
    const tr = meshPS1(new THREE.CylinderGeometry(0.18, 0.28, 1.5, 5), matMadeiraEscura, 0.55);
    tr.position.y = 0.75;
    const matF = r() > 0.5 ? matFolha1 : matFolha2;
    const c1 = meshPS1(new THREE.ConeGeometry(1.35, 2.2, 6), matF, 0.9);
    c1.position.y = 2.25;
    const c2 = meshPS1(new THREE.ConeGeometry(1.0, 1.85, 6), matF, 0.9);
    c2.position.y = 3.5;
    a.add(tr, c1, c2);
    grupo.add(a);
    const ent = { group: a, x, y, z, sway: 0, swayDirX: 0, swayDirZ: 0 };
    if (moverComIlha) elementosBorda.push({ obj: a, bx: x, bz: z });
    return ent;
  }

  const arvoresCand = { solaris: [], umbra: [] };
  // Floresta de pinheiros ao longe (apoiados nos relevos da ilha, nunca na água!)
  for (let i = 0; i < 165; i++) {
    const x = (r() - 0.5) * 84;
    const z = (r() - 0.5) * 78;
    if (!pontoNoPlatoIlha(x, z, 0.88)) continue;
    if (Math.abs(x) < 28.5 && Math.abs(z) < 16.5) continue;
    if (Math.abs(x) < 38.0 && Math.abs(z - 0.6) < 7.0) continue;
    if (Math.abs(x) < 6.5 && z < -19.0 && z > -32.0) continue;
    if (Math.abs(x) < 3.4) continue;
    if (Math.hypot(Math.abs(x) - 29.5, z - 10.5) < 3.6) continue;

    const pertoLenhador = alturaRelevo(x, z) < 0.85 && Math.hypot(x, z) < 37.5 && Math.abs(x) > 28.5 && z < -5.5;
    const arv = criarArvorePinheiro(x, z, 1.05 + r() * 1.15, !pertoLenhador);
    if (pertoLenhador) {
      arvoresCand[x < 0 ? 'solaris' : 'umbra'].push(arv);
    }
  }

  for (const faccao of ['solaris', 'umbra']) {
    const lado = faccao === 'solaris' ? -1 : 1;
    const cand = arvoresCand[faccao].sort(
      (a, b) => Math.hypot(a.x - lado * 30.0, a.z + 10.5) - Math.hypot(b.x - lado * 30.0, b.z + 10.5)
    );
    arvoresLenhador[faccao].push(...cand.slice(0, 4));
    const extras = [
      [lado * 29.6, -9.2],
      [lado * 31.4, -11.8],
      [lado * 28.9, -13.4],
    ];
    for (const [ex, ez] of extras) {
      if (arvoresLenhador[faccao].length >= 3) break;
      if (arvoresLenhador[faccao].some((t) => Math.hypot(t.x - ex, t.z - ez) < 2.4)) continue;
      arvoresLenhador[faccao].push(criarArvorePinheiro(ex, ez, 1.25, false));
    }
  }

  // =======================================================
  // 7. PERSONAGENS ANIME PS1 REAIS ANDANDO PELO MUNDO + ROTINA VIVA!
  // =======================================================
  const FASES_ROTINA = ['manha', 'tarde', 'noite'];
  const DURACAO_FASE_S = 18;
  const TRABALHOS_NPC = ['lenhador', 'ferreiro', 'mineiro', 'fazendeiro', 'construtor'];
  const ICONES_TRABALHO = {
    lenhador: '🪓',
    ferreiro: '⚒',
    mineiro: '⛏',
    fazendeiro: '🌾',
    construtor: '🔨',
    guarda: '🛡',
  };
  const unidades = [];
  const pelesDemo = [0xf0c8a8, 0xd2a486, 0xa67454, 0x684532];
  const cabelosDemo = [0x2d201a, 0x121016, 0xd8d4ca, 0x9c3d22, 0xd4a846];
  const estilosDemo = ['curto', 'longo', 'espetado'];
  const roupasDemo = [0x9e927c, 0x7c282e, 0x2f3b7c, 0x32583a, 0xa67c32];

  function portaCasaZ(lote) {
    return lote ? lote.z + (lote.z > 0 ? -1.8 : 1.8) : 1.8;
  }

  function criarMoradorMapa(faccao, idx) {
    const isSol = faccao === 'solaris';
    const classe = idx % 2 === 0 ? 'guerreiro' : 'mago';
    const pers = criarPersonagem(classe);
    pers.setFaccao(faccao);
    pers.setNivel(idx === 0 ? 10 : 1);
    pers.aplicarCustom({
      sexo: idx % 3 === 1 ? 'F' : 'M',
      pele: pelesDemo[idx % pelesDemo.length],
      cabeloCor: cabelosDemo[idx % cabelosDemo.length],
      cabeloEstilo: estilosDemo[idx % estilosDemo.length],
      roupaCor: roupasDemo[(idx + (isSol ? 1 : 2)) % roupasDemo.length],
      pet: 'nenhum',
    });

    pers.root.scale.setScalar(0.68);
    grupo.add(pers.root);

    const lado = isSol ? -1 : 1;
    const lotesFac = lotes.filter((l) => l.faccao === faccao && l.ocupado);
    const loteCasa = lotesFac[idx % Math.max(1, lotesFac.length)] || { x: lado * 15.6, z: -3.6 };
    const trabalho = idx === 0 ? 'guarda' : TRABALHOS_NPC[(idx - 1) % TRABALHOS_NPC.length];

    const zInicial = idx === 0 ? (-2.5 + (isSol ? 0 : 1.5)) : portaCasaZ(loteCasa);
    const xInicial = idx === 0 ? (lado * 4.0) : loteCasa.x;
    pers.root.position.set(xInicial, 0, zInicial);
    const marcador = registrarMarcador(
      `npc_${faccao}_${idx}`,
      idx === 0 ? '🛡' : '📚',
      new THREE.Vector3(xInicial, 1.95, zInicial),
      'bolha_npc'
    );
    const ativoInicial = idx === 0;
    pers.root.visible = ativoInicial;
    marcador.ativo = ativoInicial;
    unidades.push({
      pers,
      faccao,
      trabalho,
      loteCasa,
      marcador,
      idx,
      ativo: ativoInicial,
      fase: idx * 1.3,
      acaoCd: 0.6 + (idx % 4) * 0.45,
      vfxPendente: null,
      alvoGuerraZ: -3.5 + (idx % 6) * 1.35,
    });
  }

  for (let i = 0; i < 10; i++) criarMoradorMapa('solaris', i);
  for (let i = 0; i < 10; i++) criarMoradorMapa('umbra', i);

  function atualizarVisibilidadeNPCs() {
    const ativosPorLado = populacaoSimulada <= 0
      ? 1
      : Math.min(10, Math.max(2, Math.round(2 + (populacaoSimulada / 100) * 3)));
    for (const u of unidades) {
      const ativo = u.idx < ativosPorLado;
      u.ativo = ativo;
      u.pers.root.visible = ativo;
      u.marcador.ativo = ativo;
      if (ativo && u.idx > 0) {
        const lotesFac = lotes.filter((l) => l.faccao === u.faccao && l.ocupado);
        if (lotesFac.length > 0) {
          u.loteCasa = lotesFac[u.idx % lotesFac.length];
        }
      }
    }
  }

  // Personagem real do jogador no Mapa + marcador nítido sobre a cabeça
  const marcadorBonecoJogador = registrarMarcador('boneco_jogador', '@yngxan · 📚 Escola', new THREE.Vector3(0, 2.0, 0), 'boneco_sol');
  marcadorBonecoJogador.ativo = false;
  let bonecoJogador = null; // { pers, estadoSnapshot, acaoCd, alvoGuerraZ }
  let cenaVinculada = null;
  let aoConcluirFaseCb = null;

  function setAoConcluirFase(fn) {
    aoConcluirFaseCb = typeof fn === 'function' ? fn : null;
  }

  function getProgressoFase() {
    const restanteS = Math.max(0, Math.ceil(DURACAO_FASE_S - estado.faseTimer));
    const pct = Math.min(100, Math.max(0, Math.round((estado.faseTimer / DURACAO_FASE_S) * 100)));
    return { fase: estado.faseRotina, restanteS, pct };
  }

  // Estado
  const estado = {
    prefeito: 'neutro',
    imposto: 10,
    revolta: 15,
    emGuerra: false,
    muralhaCaida: 0,
    guerraT: 0,
    periodo: 'dia',
    faseRotina: 'manha',
    faseTimer: 0,
    ultimoResultado: 'Prefeitura Neutra (sem dono) · 1ª Guerra no Domingo!',
  };

  function textoRotuloBonecoJogador() {
    if (!bonecoJogador) return '';
    const st = bonecoJogador.estadoSnapshot;
    if (estado.emGuerra) return `${st.arroba} · ⚔ Muralha`;
    if (estado.faseRotina === 'manha') return `${st.arroba} · 📚 Escola`;
    if (estado.faseRotina === 'noite') return `${st.arroba} · 🏠 Casa`;
    const mapTrab = {
      fazendeiro: '🌾 Fazenda',
      lenhador: '🪓 Mata',
      mineiro: '⛏ Mina',
      ferreiro: '⚒ Forja',
      construtor: '🔨 Obra',
      guarda: '🛡 Muralha',
    };
    return `${st.arroba} · ${mapTrab[st.trabalho] || '⚒ Trabalho'}`;
  }

  function atualizarMarcadorBonecoJogador() {
    if (!bonecoJogador) {
      marcadorBonecoJogador.ativo = false;
      return;
    }
    const st = bonecoJogador.estadoSnapshot;
    const p = bonecoJogador.pers.root.position;
    marcadorBonecoJogador.ativo = true;
    marcadorBonecoJogador.texto = textoRotuloBonecoJogador();
    marcadorBonecoJogador.estilo = st.faccao === 'solaris' ? 'boneco_sol' : 'boneco_umb';
    marcadorBonecoJogador.pos.set(p.x, 1.95, p.z);
  }

  function criarMeshPersonagemSnap(snap) {
    const av = snap.avatar || {};
    const skin = av.skin || snap.skin || 'normal';
    const usaSkinEspecial = skin && skin !== 'normal';
    let pers;
    if (usaSkinEspecial) {
      pers = criarSkin(skin, { faccao: snap.faccao });
      if (skin === 'esqueleto' && pers?.setChapeu) {
        pers.setChapeu(snap.classe === 'mago' ? 'mago' : 'guerreiro');
      }
    } else {
      pers = criarPersonagem(snap.classe === 'guerreiro' ? 'guerreiro' : 'mago');
      pers.setNivel((snap.nivel || 1) >= 10 ? 10 : 1);
      pers.setFaccao(snap.faccao === 'umbra' ? 'umbra' : 'solaris');
      pers.aplicarCustom({
        sexo: av.sexo || 'M',
        pele: av.pele ?? 0xd2a486,
        cabeloEstilo: av.cabeloEstilo || 'curto',
        barbaEstilo: av.barbaEstilo || 'nenhuma',
        cabeloCor: av.cabeloCor ?? 0x2d201a,
        roupaCor: av.roupaCor ?? 0x9e927c,
        capa: av.capa || 'nenhuma',
        aura: av.aura || 'nenhuma',
        pet: 'nenhum',
      });
    }
    pers.root.scale.setScalar(0.68);
    return pers;
  }

  function sincronizarBonecoJogador(moradorEstado) {
    if (!moradorEstado) return;
    const snap = {
      ...moradorEstado,
      avatar: { ...(moradorEstado.avatar || {}) },
    };
    const idxSnap = ((Math.trunc(Number(snap.loteLocal) || 0) % coordsLotes.length) + coordsLotes.length) % coordsLotes.length;
    const lote = loteJogadorAtual
      || lotes.find((l) => l.faccao === snap.faccao && l.loteLocal === idxSnap)
      || lotes.find((l) => l.faccao === snap.faccao);

    let posAnterior = null;
    let rotAnterior = 0;
    if (bonecoJogador) {
      if (bonecoJogador.hitbox) {
        const idxHit = alvosClick.indexOf(bonecoJogador.hitbox);
        if (idxHit >= 0) alvosClick.splice(idxHit, 1);
      }
      const mesmoDono = bonecoJogador.estadoSnapshot.arroba === snap.arroba
        && bonecoJogador.estadoSnapshot.faccao === snap.faccao;
      if (mesmoDono) {
        posAnterior = bonecoJogador.pers.root.position.clone();
        rotAnterior = bonecoJogador.pers.root.rotation.y;
      }
      grupo.remove(bonecoJogador.pers.root);
    }

    const pers = criarMeshPersonagemSnap(snap);
    if (posAnterior) {
      pers.root.position.copy(posAnterior);
      pers.root.rotation.y = rotAnterior;
    } else if (lote) {
      pers.root.position.set(lote.x, 0, portaCasaZ(lote));
    }
    grupo.add(pers.root);

    const hitBoneco = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.4, 1.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBoneco.position.set(0, 1.2, 0);
    hitBoneco.userData = { tipoClick: 'meu_boneco' };
    pers.root.add(hitBoneco);
    alvosClick.push(hitBoneco);

    bonecoJogador = {
      pers,
      hitbox: hitBoneco,
      estadoSnapshot: snap,
      acaoCd: 0.9,
      alvoGuerraZ: -1.0,
    };
    atualizarMarcadorBonecoJogador();
  }

  const jogadoresOnline = new Map();

  function assinaturaOnline(j) {
    const av = j.avatar || {};
    return [
      j.faccao,
      j.classe,
      (j.nivel || 1) >= 10 ? 10 : 1,
      j.skin || av.skin || 'normal',
      av.sexo || 'M',
      av.pele ?? '',
      av.cabeloEstilo || '',
      av.barbaEstilo || '',
      av.cabeloCor ?? '',
      av.roupaCor ?? '',
      av.capa || '',
      av.aura || '',
    ].join('|');
  }

  function removerJogadorOnline(arroba) {
    const ent = jogadoresOnline.get(arroba);
    if (!ent) return;
    grupo.remove(ent.pers.root);
    const idxMarc = marcadores.indexOf(ent.marcador);
    if (idxMarc >= 0) marcadores.splice(idxMarc, 1);
    jogadoresOnline.delete(arroba);
  }

  function sincronizarJogadoresOnline(lista, meuArroba) {
    const eu = String(meuArroba || '').toLowerCase();
    const validos = (Array.isArray(lista) ? lista : [])
      .filter((j) => j?.arroba && j.arroba.toLowerCase() !== eu)
      .slice(0, 24);

    const ativos = new Set(validos.map((j) => j.arroba));
    for (const arroba of Array.from(jogadoresOnline.keys())) {
      if (!ativos.has(arroba)) removerJogadorOnline(arroba);
    }

    validos.forEach((j, i) => {
      const faccao = j.faccao === 'umbra' ? 'umbra' : 'solaris';
      const loteIdx = ((Math.trunc(Number(j.lote ?? j.loteLocal ?? 0) || 0) % coordsLotes.length) + coordsLotes.length) % coordsLotes.length;
      const loteCasa = lotes.find((l) => l.faccao === faccao && l.loteLocal === loteIdx)
        || lotes.find((l) => l.faccao === faccao);
      const posAlvo = (j.pos && Number.isFinite(j.pos.x) && Number.isFinite(j.pos.z))
        ? { x: j.pos.x, z: j.pos.z }
        : (loteCasa ? { x: loteCasa.x, z: portaCasaZ(loteCasa) } : { x: faccao === 'solaris' ? -10 : 10, z: 1.5 });

      const sig = assinaturaOnline(j);
      let ent = jogadoresOnline.get(j.arroba);

      if (!ent || ent.assinatura !== sig) {
        const posAnt = ent ? ent.pers.root.position.clone() : null;
        const rotAnt = ent ? ent.pers.root.rotation.y : 0;
        if (ent) {
          grupo.remove(ent.pers.root);
        }
        const pers = criarMeshPersonagemSnap(j);
        if (posAnt) {
          pers.root.position.copy(posAnt);
          pers.root.rotation.y = rotAnt;
        } else {
          pers.root.position.set(posAlvo.x, 0, posAlvo.z);
        }
        grupo.add(pers.root);

        const marcador = ent?.marcador || registrarMarcador(
          `online_${j.arroba}`,
          `${j.arroba} · Nv.${j.nivel || 1}`,
          new THREE.Vector3(posAlvo.x, 1.95, posAlvo.z),
          faccao === 'umbra' ? 'boneco_umb' : 'boneco_sol'
        );

        ent = {
          arroba: j.arroba,
          pers,
          assinatura: sig,
          marcador,
          snapshot: j,
          loteCasa,
          slotIdx: i + 2,
          acaoCd: 1.2,
          alvoPos: j.pos ? posAlvo : null,
          alvoGuerraZ: -2.5 + (i % 5) * 1.2,
        };
        jogadoresOnline.set(j.arroba, ent);
      } else {
        ent.snapshot = j;
        ent.loteCasa = loteCasa;
        ent.alvoPos = j.pos ? posAlvo : null;
      }

      ent.marcador.ativo = true;
      ent.marcador.texto = `${j.arroba} · Nv.${j.nivel || 1}`;
      ent.marcador.estilo = faccao === 'umbra' ? 'boneco_umb' : 'boneco_sol';
    });
  }

  function getPosBonecoJogador() {
    if (bonecoJogador) {
      const p = bonecoJogador.pers.root.position;
      return { x: p.x, y: p.y, z: p.z };
    }
    if (loteJogadorAtual) {
      return { x: loteJogadorAtual.x, y: 0, z: portaCasaZ(loteJogadorAtual) };
    }
    return { x: 0, y: 0, z: 0 };
  }

  function getAlvoRotina(faccao, trabalho, fase, slotIdx, loteCasa, t, noiteNaPraca = false) {
    const lado = faccao === 'solaris' ? -1 : 1;
    if (fase === 'manha') {
      const col = (slotIdx % 5) - 2;
      const row = Math.floor(slotIdx / 5) % 2;
      const bonecoAlvoX = lado * 10.5 + (col < 0 ? -1.55 : 1.55);
      return {
        x: lado * 10.5 + col * 0.95,
        z: row === 0 ? 0.45 : 2.35,
        miraX: bonecoAlvoX,
        miraZ: 1.35,
        ageNoLocal: true,
        tipoAcao: 'treino',
      };
    }
    if (fase === 'tarde') {
      if (trabalho === 'fazendeiro') {
        const passo = Math.floor(t / 3.2) + slotIdx * 3;
        const colF = ((passo * 37) % 5) - 2;
        const rowF = ((passo * 19) % 5) - 2;
        const fx = lado * 31.0 + colF * 1.05;
        const fz = 0.6 + rowF * 0.72;
        return {
          x: fx,
          z: fz,
          miraX: lado * 31.0,
          miraZ: 0.6,
          ageNoLocal: true,
          tipoAcao: 'fazendeiro',
          alvoVfx: { x: fx, y: 0.55, z: fz },
        };
      }
      if (trabalho === 'lenhador') {
        const listaArv = arvoresLenhador[faccao] || [];
        const arv = listaArv[slotIdx % Math.max(1, listaArv.length)];
        if (arv) {
          const vx = lado * 24.0 - arv.x;
          const vz = -4.0 - arv.z;
          const vLen = Math.hypot(vx, vz) || 1;
          return {
            x: arv.x + (vx / vLen) * 1.35,
            z: arv.z + (vz / vLen) * 1.35,
            miraX: arv.x,
            miraZ: arv.z,
            ageNoLocal: true,
            tipoAcao: 'lenhador',
            arvore: arv,
          };
        }
      }
      if (trabalho === 'mineiro') {
        const m = minas[faccao];
        if (m) {
          const baseAng = Math.atan2(2.0 - m.z, lado * 24.0 - m.x);
          const ang = baseAng + (slotIdx % 2 === 0 ? -0.45 : 0.45);
          return {
            x: m.x + Math.cos(ang) * 1.45,
            z: m.z + Math.sin(ang) * 1.45,
            miraX: m.x,
            miraZ: m.z,
            ageNoLocal: true,
            tipoAcao: 'mineiro',
            alvoVfx: { x: m.x, y: m.y + 0.65, z: m.z },
          };
        }
      }
      if (trabalho === 'ferreiro') {
        const f = forjas[faccao];
        if (f) {
          const offAng = slotIdx % 2 === 0 ? -0.35 : 0.75;
          return {
            x: f.bigornaX - lado * Math.sin(offAng) * 0.95,
            z: f.bigornaZ - Math.cos(offAng) * 0.95,
            miraX: f.bigornaX,
            miraZ: f.bigornaZ,
            ageNoLocal: true,
            tipoAcao: 'ferreiro',
            alvoVfx: { x: f.bigornaX, y: f.bigornaY, z: f.bigornaZ },
          };
        }
      }
      if (trabalho === 'construtor') {
        const obras = lotes.filter((l) => l.faccao === faccao && !l.ocupado);
        const poolObra = obras.length > 0 ? obras : lotes.filter((l) => l.faccao === faccao);
        const obra = poolObra[slotIdx % Math.max(1, poolObra.length)] || loteCasa;
        const ox = obra ? obra.x + (slotIdx % 2 === 0 ? -1.35 : 1.35) : lado * 15.6;
        const oz = obra ? portaCasaZ(obra) : 1.8;
        return {
          x: ox,
          z: oz,
          miraX: obra ? obra.x : ox,
          miraZ: obra ? obra.z : oz,
          ageNoLocal: true,
          tipoAcao: 'construtor',
          alvoVfx: { x: obra ? obra.x : ox, y: 0.55, z: obra ? obra.z : oz },
        };
      }
      if (trabalho === 'guarda') {
        const zPat = Math.sin(t * 0.52 + slotIdx * 1.9) * 5.0;
        return { x: lado * 4.0, z: zPat, miraX: 0, miraZ: zPat, ageNoLocal: false };
      }
      const offX = ((slotIdx % 2) - 0.5) * 1.2;
      const offZ = Math.sin(t * 0.5 + slotIdx) * 0.8;
      return { x: lado * 12.5 + offX, z: 2.0 + offZ, ageNoLocal: true };
    }
    // noite -> metade se reúne em círculo na Praça Central em volta da fogueira; metade descansa em casa
    if (noiteNaPraca && slotIdx % 2 === 1) {
      const idxPraca = Math.floor(slotIdx / 2) % 5;
      const angsPraca = [-0.35, 0.45, 1.25, 2.05, 2.60];
      const ang = angsPraca[idxPraca];
      const rPraca = 2.05;
      const fxFogo = lado * 10.5;
      const fzFogo = 1.4;
      return {
        x: fxFogo - lado * Math.cos(ang) * rPraca,
        z: fzFogo + Math.sin(ang) * rPraca,
        miraX: fxFogo,
        miraZ: fzFogo,
        ageNoLocal: false,
        gestoFogo: true,
      };
    }
    const lx = loteCasa ? loteCasa.x : lado * 15.6;
    const lz = loteCasa ? loteCasa.z : -3.6;
    const frenteZ = portaCasaZ(loteCasa || { x: lx, z: lz });
    return {
      x: lx,
      z: frenteZ,
      miraX: lx,
      miraZ: lz + (lz > 0 ? -4.0 : 4.0),
      ageNoLocal: false,
    };
  }

  function aplicarCorPrefeitura(dono) {
    estado.prefeito = dono;
    prefeitoNpc.setFaccao(dono);
    if (dono === 'neutro') {
      matPrefBandeira.color.setHex(0xe8e4dc);
      matPrefDetalhe.color.setHex(0xf0c456);
    } else if (dono === 'solaris') {
      matPrefBandeira.color.setHex(0xa62834);
      matPrefDetalhe.color.setHex(0xf0c456);
    } else {
      matPrefBandeira.color.setHex(0x482692);
      matPrefDetalhe.color.setHex(0x66ffe0);
    }
  }
  aplicarCorPrefeitura('neutro');

  // ===== CICLO DIA / TARDE / NOITE COM TRANSIÇÃO SUAVE =====
  const C = (h) => new THREE.Color(h);
  let fatorTerrenoAplicado = 1.0;
  function posAstro(ang, alvo) {
    return alvo.set(
      Math.cos(ang) * 510,
      Math.sin(ang) * 280,
      -430 - Math.abs(Math.sin(ang)) * 90
    );
  }
  const PRESETS_LUZ = {
    manha: {
      ceu: C(0x6ea6dc), nevoa: C(0x8ec0e8), perto: 66, longe: 185,
      sol: 2.55, corSol: C(0xfff2d8), posSol: new THREE.Vector3(22, 34, 18),
      bounce: 0.78, corBounce: C(0x88bcff), lua: 0.0,
      janela: 0.35, fogo: 2.0, discoSol: 1, discoLua: 0, estrelas: 0.0,
      angSol: 0.48, angLua: 4.35,
      corDiscoSol: C(0xffe896), posDiscoSol: posAstro(0.48, new THREE.Vector3()),
      bloom: 0.45, saturacao: 1.0, vinheta: 0.22,
    },
    tarde: {
      ceu: C(0xd98c62), nevoa: C(0xe6a77a), perto: 52, longe: 165,
      sol: 2.1, corSol: C(0xffb06a), posSol: new THREE.Vector3(34, 13, 6),
      bounce: 0.55, corBounce: C(0x9a7cff), lua: 0.0,
      janela: 0.95, fogo: 3.2, discoSol: 1, discoLua: 0.35, estrelas: 0.2,
      angSol: 2.68, angLua: 0.18,
      corDiscoSol: C(0xff9a4a), posDiscoSol: posAstro(2.68, new THREE.Vector3()),
      bloom: 0.7, saturacao: 1.12, vinheta: 0.32,
    },
    noite: {
      ceu: C(0x100d22), nevoa: C(0x15112c), perto: 36, longe: 98,
      sol: 0.0, corSol: C(0xff8a50), posSol: new THREE.Vector3(36, 4, 0),
      bounce: 0.25, corBounce: C(0x5a6cff), lua: 1.15,
      janela: 1.7, fogo: 5.8, discoSol: 0, discoLua: 1, estrelas: 1.0,
      angSol: 3.92, angLua: 1.92,
      corDiscoSol: C(0xff6a30), posDiscoSol: posAstro(3.92, new THREE.Vector3()),
      bloom: 1.05, saturacao: 0.92, vinheta: 0.48,
    },
  };
  // Estado de luz atual (interpolado a cada frame em direção ao alvo)
  const luzAtual = {};
  for (const [k, v] of Object.entries(PRESETS_LUZ.manha)) luzAtual[k] = v && v.clone ? v.clone() : v;
  let luzAlvo = PRESETS_LUZ.manha;

  let tempoCeu = 0;
  function aplicarLuz() {
    const L = luzAtual;
    posAstro(L.angSol, solGrupo.position);
    L.posDiscoSol.copy(solGrupo.position);
    solGrupo.visible = L.discoSol > 0.01 && solGrupo.position.y > -24;
    solCoreMat.opacity = L.discoSol;
    solCoreMat.color.copy(L.corDiscoSol).multiplyScalar(2.4);
    solHaloInMat.color.copy(L.corDiscoSol);
    solHaloInMat.opacity = 0.30 * L.discoSol;
    solHaloOutMat.opacity = 0.13 * L.discoSol;

    posAstro(L.angLua, luaGrupo.position);
    luaGrupo.visible = L.discoLua > 0.01 && luaGrupo.position.y > -24;
    luaCoreMat.opacity = L.discoLua;
    luaCoreMat.color.setRGB(1.4, 1.55, 1.85);
    luaAuraInMat.opacity = 0.24 * L.discoLua;
    luaAuraOutMat.opacity = 0.10 * L.discoLua;

    estrelasGrupo.visible = L.estrelas > 0.01;
    for (const c of camadasEstrelas) {
      c.mat.opacity = L.estrelas * (0.82 + 0.18 * Math.sin(tempoCeu * c.vel + c.fase));
    }
    luzSolDia.intensity = L.sol;
    luzSolDia.color.copy(L.corSol);
    luzSolDia.position.copy(L.posSol);
    luzBounce.intensity = L.bounce;
    luzBounce.color.copy(L.corBounce);
    luzLuaNoite.intensity = L.lua;
    // Performance: mapa de sombra só é re-renderizado quando a luz está acesa
    luzSolDia.shadow.autoUpdate = L.sol > 0.05;
    luzLuaNoite.shadow.autoUpdate = L.lua > 0.02;
    matJanela.emissiveIntensity = L.janela;
    for (const l of luzesFogo) l.intensity = L.fogo;
    const kFog = 1 + Math.max(0, fatorTerrenoAplicado - 1) * 1.45;
    const alvoCena = cenaVinculada;
    if (alvoCena && grupo.visible) {
      alvoCena.background.copy(L.ceu);
      if (alvoCena.fog) {
        alvoCena.fog.color.copy(L.nevoa);
        alvoCena.fog.near = L.perto * kFog;
        alvoCena.fog.far = L.longe * kFog;
      }
    }
    if (vfx) vfx.setNevoa(L.perto * 0.6 * kFog, L.longe * kFog);
  }

  function interpolarLuz(k) {
    for (const [chave, alvo] of Object.entries(luzAlvo)) {
      if (chave === 'posDiscoSol') continue;
      const atual = luzAtual[chave];
      if (chave === 'angSol' || chave === 'angLua') {
        const delta = Math.atan2(Math.sin(alvo - atual), Math.cos(alvo - atual));
        luzAtual[chave] = atual + delta * k;
      } else if (typeof alvo === 'number') {
        luzAtual[chave] = atual + (alvo - atual) * k;
      } else if (alvo.isColor) {
        atual.lerp(alvo, k);
      } else if (alvo.isVector3) {
        atual.lerp(alvo, k);
      }
    }
  }

  function presetDaFase(fase) {
    return PRESETS_LUZ[fase] || PRESETS_LUZ.manha;
  }

  // Troca de período IMEDIATA (usada ao voltar do quarto / carteira)
  function setPeriodo(periodo, cenaRef) {
    if (cenaRef && cenaRef !== false) cenaVinculada = cenaRef;
    estado.periodo = periodo;
    if (periodo === 'noite') luzAlvo = PRESETS_LUZ.noite;
    else luzAlvo = estado.faseRotina === 'noite' ? PRESETS_LUZ.manha : presetDaFase(estado.faseRotina);
    interpolarLuz(1);
    if (cenaRef === false) {
      const salva = cenaVinculada;
      cenaVinculada = null;
      aplicarLuz();
      cenaVinculada = salva;
    } else {
      aplicarLuz();
    }
  }

  function getLuz() {
    return luzAtual;
  }

  function getFogos() {
    return fogosEscola;
  }

  // Troca de fase da rotina. Por padrão a luz faz transição suave (~3s);
  // passe imediato = true para cortar direto (ex: ao abrir o mapa).
  function setFaseRotina(fase, cenaRef, imediato = false) {
    if (cenaRef && cenaRef !== false) cenaVinculada = cenaRef;
    const f = FASES_ROTINA.includes(fase) ? fase : 'manha';
    estado.faseRotina = f;
    estado.faseTimer = 0;
    estado.periodo = f === 'noite' ? 'noite' : 'dia';
    luzAlvo = presetDaFase(f);
    if (imediato || cenaRef === false) setPeriodo(estado.periodo, cenaRef);
    atualizarMarcadorBonecoJogador();
  }

  function setImposto(valor) {
    estado.imposto = Math.max(5, Math.min(20, valor));
    estado.revolta = Math.round(((estado.imposto - 5) / 15) * 30);
  }

  function iniciarGuerra(onFim, opts = {}) {
    if (estado.emGuerra) return;
    estado.emGuerra = true;
    estado.guerraT = 6.2;
    estado.onFim = onFim;
    estado.opcoesGuerra = opts || {};
    aoEvento('guerra', { x: 0, y: 3.0, z: 0 });
    atualizarMarcadorBonecoJogador();
  }

  function aplicarResultadoGuerra({ vencedor, imposto, revolta } = {}) {
    const v = vencedor === 'umbra' ? 'umbra' : (vencedor === 'solaris' ? 'solaris' : 'neutro');
    if (Number.isFinite(Number(imposto))) setImposto(Number(imposto));
    if (Number.isFinite(Number(revolta))) estado.revolta = Math.max(0, Math.min(30, Math.round(Number(revolta))));
    if (v === 'solaris' || v === 'umbra') {
      aplicarCorPrefeitura(v);
      estado.ultimoResultado = `${v === 'solaris' ? 'CIDADE SOLARIS' : 'CIDADE UMBRA'} tomou a Prefeitura!`;
      estado.vencedorUltimo = v;
    }
  }

  function setPrefeitoFalando(ativo) {
    if (prefeitoNpc.setFalando) prefeitoNpc.setFalando(ativo);
  }

  function dispararVfxAcaoRotina(ent, alvo) {
    if (!vfx) return;
    const pos = ent.pers.root.position;
    const ry = ent.pers.root.rotation.y;
    const tipo = alvo?.tipoAcao;

    if (tipo === 'lenhador' && alvo.arvore) {
      const arv = alvo.arvore;
      arv.sway = 1.0;
      arv.swayDirX = Math.sin(ry);
      arv.swayDirZ = Math.cos(ry);
      vfx.emitir(12, {
        x: arv.x, y: arv.y + 2.2, z: arv.z, raio: 0.68,
        vel: [0, [-0.4, 0.5], 0], espalha: 1.4,
        vida: [0.5, 0.95], tam: [0.07, 0.12], tamFim: 0.02,
        cor: 0x7be058, corFim: 0x2f6b2c, intensidade: 1.8, gravidade: 2.8, arrasto: 1.2,
      });
      vfx.poeiraQueda({ x: arv.x, y: arv.y + 0.3, z: arv.z }, 0x5c7a44);
      return;
    }
    if (tipo === 'ferreiro' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(16, {
        x: pt.x, y: pt.y + 0.08, z: pt.z,
        esfera: [1.3, 2.9], esferaCima: true,
        vida: [0.32, 0.62], tam: [0.05, 0.09], tamFim: 0.0,
        cor: 0xffe280, corFim: 0xff6a10, intensidade: 3.4, intensidadeFim: 1.6,
        gravidade: 6.5, arrasto: 1.4,
      });
      return;
    }
    if (tipo === 'mineiro' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(10, {
        x: pt.x, y: pt.y, z: pt.z,
        esfera: [1.2, 2.7], esferaCima: true,
        vida: [0.35, 0.68], tam: [0.06, 0.10], tamFim: 0.0,
        cor: 0x7affff, corFim: 0x22c8ff, intensidade: 3.2,
        gravidade: 5.0, arrasto: 1.4,
      });
      vfx.emitir(7, {
        x: pt.x, y: pt.y, z: pt.z,
        esfera: [1.0, 2.3], esferaCima: true,
        vida: [0.32, 0.62], tam: [0.05, 0.09], tamFim: 0.0,
        cor: 0xffe26a, corFim: 0xffa820, intensidade: 2.8,
        gravidade: 5.5, arrasto: 1.4,
      });
      return;
    }
    if (tipo === 'fazendeiro' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(12, {
        x: pt.x, y: pt.y, z: pt.z, raio: 0.45,
        vel: [0, [0.8, 1.8], 0], espalha: 0.5,
        vida: [0.6, 1.1], tam: [0.06, 0.10], tamFim: 0.0,
        cor: 0xfff090, corFim: 0xffb828, intensidade: 2.8, arrasto: 1.0, osc: [0.06, 0.18],
      });
      return;
    }
    if (tipo === 'construtor' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(10, {
        aditivo: false,
        x: pt.x, y: pt.y, z: pt.z, raio: 0.5,
        vel: [0, [0.45, 1.05], 0], espalha: 0.85,
        vida: [0.8, 1.4], tam: [0.22, 0.36], tamFim: [0.55, 0.85],
        cor: 0xb09e84, corFim: 0xd0c4b2, alfa: [0.32, 0.48], arrasto: 1.4,
      });
      vfx.emitir(6, {
        x: pt.x, y: pt.y + 0.25, z: pt.z,
        esfera: [0.8, 1.6], esferaCima: true,
        vida: [0.25, 0.45], tam: [0.04, 0.07], tamFim: 0.0,
        cor: 0xffe098, corFim: 0xffa030, intensidade: 2.4, gravidade: 4.5,
      });
      return;
    }

    const cor = (ent.faccao || ent.estadoSnapshot?.faccao) === 'umbra' ? 0x66ffe0 : 0xffa030;
    vfx.impacto(pos, Math.sin(ry), Math.cos(ry), cor);
  }

  function moverPersonagemRotina(ent, alvo, dt, vel, intervaloAcao, t = 0) {
    const pos = ent.pers.root.position;
    const dx = alvo.x - pos.x;
    const dz = alvo.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const andando = dist > 0.16;

    if (andando) {
      const passo = Math.min(dist, vel * dt);
      pos.x += (dx / dist) * passo;
      pos.z += (dz / dist) * passo;
      pos.y = 0;
      ent.pers.root.rotation.y = Math.atan2(dx, dz);
    } else if (alvo.miraX !== undefined && alvo.miraZ !== undefined) {
      const mdx = alvo.miraX - pos.x;
      const mdz = alvo.miraZ - pos.z;
      let yawBase = ent.pers.root.rotation.y;
      if (Math.hypot(mdx, mdz) > 0.05) {
        yawBase = Math.atan2(mdx, mdz);
      }
      if (alvo.gestoFogo) {
        const f = ent.fase || 0;
        ent.pers.root.rotation.y = yawBase + Math.sin(t * 2.1 + f) * 0.22;
        pos.y = Math.max(0, Math.sin(t * 4.4 + f) * 0.028);
      } else {
        ent.pers.root.rotation.y = yawBase;
        pos.y = 0;
      }
    } else {
      pos.y = 0;
    }

    if (ent.vfxPendente) {
      ent.vfxPendente.t -= dt;
      if (ent.vfxPendente.t <= 0) {
        const pend = ent.vfxPendente;
        ent.vfxPendente = null;
        dispararVfxAcaoRotina(ent, pend.alvo);
      }
    }

    if (!andando && alvo.ageNoLocal) {
      ent.acaoCd -= dt;
      if (ent.acaoCd <= 0) {
        ent.acaoCd = intervaloAcao;
        if (ent.pers.dispararAcao) ent.pers.dispararAcao();
        if (vfx) ent.vfxPendente = { t: 0.18, alvo };
      }
    }
    ent.pers.atualizar(dt, andando);
  }

  // Emissores de partículas do mapa (fogo, cristais, lanternas, vagalumes, poeira)
  function atualizarVFX(dt, foco) {
    if (!vfx) return;
    const L = luzAtual;
    const noite = Math.min(1, L.fogo / 5.8);
    for (const f of fogosEscola) {
      if (f.sol) vfx.faiscasFogo(f, dt, 0.7 + noite * 0.8);
      else vfx.chamaCristal(f, dt, 0.7 + noite * 0.8);
    }
    const escuro = THREE.MathUtils.clamp((L.janela - 0.35) / 1.35, 0, 1);
    if (escuro > 0.05) {
      for (const p of posLanternas) vfx.brasaLanterna(p, dt, escuro * 1.5);
    }
    for (const p of entradaDungeon.pontosFogo) {
      vfx.faiscasFogo({ x: p.x + posDungeon.x, y: p.y + posDungeon.y, z: p.z + posDungeon.z }, dt, 0.9);
    }
    if (foco) {
      if (L.estrelas > 0.2) {
        // Vagalumes dourados do lado Solaris e cianos do lado Umbra
        const lado = foco.x < 0 ? 0xffe070 : 0x66ffe0;
        vfx.vagalumes(foco, dt, lado, L.estrelas);
      } else {
        vfx.poeiraAr(foco, dt, 1 - escuro * 0.6);
      }
    }
    vfx.orbeDourado({ x: 0, y: 11.75, z: 0 }, dt);
  }

  const expansao = criarSistemaExpansao(grupo, {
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
  });

  function simularPopulacao(qtd) {
    const alvo = Math.max(0, Math.min(100000, Math.round(Number(qtd) || 0)));
    const cresceu = alvo > populacaoSimulada;
    populacaoSimulada = alvo;
    expansao.definirPopulacao(alvo, false);
    aplicarBairroNosLotes(false, cresceu);
    atualizarVisibilidadeNPCs();
    return {
      populacao: populacaoSimulada,
      fator: expansao.getFatorAlvo(),
      raio: getRaioExpansao(),
    };
  }

  function getPopulacaoSimulada() {
    return populacaoSimulada;
  }

  function getFatorExpansao() {
    return Math.max(expansao.getFatorAtual(), expansao.getFatorAlvo());
  }

  function getRaioExpansao() {
    return 46 * getFatorExpansao();
  }

  function atualizar(dt, t, foco) {
    tempoCeu = t;
    const resExp = expansao.atualizar(dt, estado.muralhaCaida);
    if (resExp.mudou || Math.abs(resExp.fatorAtual - fatorTerrenoAplicado) > 0.0005) {
      fatorTerrenoAplicado = resExp.fatorAtual;
      aplicarExpansaoTerreno(fatorTerrenoAplicado);
    }
    // Transição suave de luz (constante de tempo ~0.9s → quase completa em ~3s)
    interpolarLuz(1 - Math.exp(-dt / 0.9));
    aplicarLuz();
    atualizarVFX(dt, foco);
    if (vfx) vfx.atualizar(dt);

    // Ondulação suave da água PS1 ao redor da ilha + respiração da espuma na borda
    for (let i = 0; i < posAgua.count; i++) {
      const wx = baseAguaXZ[i * 2];
      const wz = baseAguaXZ[i * 2 + 1];
      posAgua.setY(i, Math.sin(wx * 0.16 + t * 1.35) * 0.10 + Math.cos(wz * 0.19 - t * 1.05) * 0.08);
    }
    posAgua.needsUpdate = true;
    const pulsoEspuma = Math.sin(t * 2.1);
    espumaAnel.scale.set(1 + pulsoEspuma * 0.012, 1, 1 + pulsoEspuma * 0.012);
    matEspuma.opacity = 0.44 + pulsoEspuma * 0.13;

    orbePref.rotation.y = t * 1.4;
    prefeitoNpc.atualizar(dt, false);
    entradaDungeon.atualizar(dt, t);
    for (const p of pasMoinho) p.rotation.z -= dt * 0.9;
    for (const arr of [arvoresLenhador.solaris, arvoresLenhador.umbra]) {
      for (const arv of arr) {
        if (arv.sway > 0) {
          arv.sway = Math.max(0, arv.sway - dt * 2.8);
          const osc = Math.sin(arv.sway * Math.PI * 3.5) * arv.sway * 0.14;
          arv.group.rotation.z = -arv.swayDirX * osc;
          arv.group.rotation.x = arv.swayDirZ * osc;
        } else if (arv.group.rotation.x !== 0 || arv.group.rotation.z !== 0) {
          arv.group.rotation.x = 0;
          arv.group.rotation.z = 0;
        }
      }
    }
    chamas.forEach((c, i) => {
      c.scale.set(1, 0.85 + Math.sin(t * (12 + i * 3)) * 0.25, 1);
      c.rotation.y = t * 2.4;
    });

    for (const l of lotes) {
      if (l.animSubir > 0) {
        if (vfx && !l.vfxSubindo) {
          l.vfxSubindo = true;
          vfx.construcao({ x: l.x, z: l.z });
          aoEvento('construcao', { x: l.x, y: 1.0, z: l.z });
        }
        l.animSubir = Math.max(0, l.animSubir - dt * 1.8);
        if (l.animSubir <= 0) l.vfxSubindo = false;
        const s = 1 - l.animSubir;
        l.casaContainer.scale.y = Math.max(0.05, s + Math.sin(s * Math.PI) * 0.16);
      }
    }

    for (const obra of Object.values(obrasColetivas)) {
      if (obra.animPop > 0) {
        obra.animPop = Math.max(0, obra.animPop - dt * 2.6);
        const s = 1 + Math.sin(obra.animPop * Math.PI) * 0.12;
        obra.visual.scale.set(s, s, s);
      } else if (obra.visual.scale.x !== 1) {
        obra.visual.scale.set(1, 1, 1);
      }
      if (obra.farolTopo) {
        obra.farolTopo.rotation.y = t * 1.8;
        if (obra.auraTopo) {
          const pulso = 1 + Math.sin(t * 3.4) * 0.16;
          obra.auraTopo.scale.setScalar(pulso);
        }
        if (vfx && Math.random() < dt * 7) {
          const pLuz = { x: obra.x, y: 5.6, z: obra.z };
          if (obra.faccao === 'solaris') vfx.faiscasFogo(pLuz, dt, 0.9);
          else vfx.chamaCristal(pLuz, dt, 0.9);
        }
      }
    }

    if (beaconGrupo.visible) {
      beaconFeixe.rotation.y = t * 0.9;
      beaconMat.opacity = 0.22 + Math.sin(t * 3.5) * 0.08;
    }

    if (tutorialBeacon.visible) {
      tutFeixe.rotation.y = -t * 1.6;
      tutFeixeMat.opacity = 0.30 + Math.sin(t * 5.0) * 0.12;
      const pulse = 1.0 + Math.sin(t * 5.0) * 0.18;
      tutAnel.scale.set(pulse, pulse, 1);
      tutAnelMat.opacity = 0.56 + Math.sin(t * 5.0) * 0.24;
    }

    const alvoQueda = estado.emGuerra ? 1 : 0;
    estado.muralhaCaida = THREE.MathUtils.lerp(estado.muralhaCaida, alvoQueda, dt * (estado.emGuerra ? 1.8 : 1.2));
    for (const b of blocosMuralha) {
      const k = THREE.MathUtils.clamp((estado.muralhaCaida - b.atraso * 0.35) / 0.65, 0, 1);
      b.mesh.position.y = THREE.MathUtils.lerp(b.baseY, 0.22, k);
      b.mesh.rotation.x = b.quedaRotX * k;
      b.mesh.rotation.z = b.quedaRotZ * k;
      b.mesh.scale.y = THREE.MathUtils.lerp(1.0, 0.35, k);
      // Poeira e estilhaços quando cada bloco da Muralha desaba
      if (vfx) {
        if (k > 0.45 && !b.vfxCaiu) {
          b.vfxCaiu = true;
          vfx.poeiraQueda({ x: b.mesh.position.x, y: 0.8, z: b.mesh.position.z });
          aoEvento('queda', { x: b.mesh.position.x, y: 0.8, z: b.mesh.position.z });
        } else if (k < 0.05) {
          b.vfxCaiu = false;
        }
      }
    }

    if (estado.emGuerra) {
      estado.guerraT -= dt;
      for (const u of unidades) {
        if (!u.ativo) continue;
        const alvoX = u.faccao === 'solaris' ? -2.8 : 2.8;
        moverPersonagemRotina(u, {
          x: alvoX,
          z: u.alvoGuerraZ,
          miraX: 0,
          miraZ: u.alvoGuerraZ,
          ageNoLocal: true,
        }, dt, 4.8, 1.05, t);
        const p = u.pers.root.position;
        u.marcador.texto = '⚔';
        u.marcador.pos.set(p.x, 1.95, p.z);
      }
      if (bonecoJogador) {
        const st = bonecoJogador.estadoSnapshot;
        const alvoX = st.faccao === 'solaris' ? -2.6 : 2.6;
        moverPersonagemRotina(bonecoJogador, {
          x: alvoX,
          z: bonecoJogador.alvoGuerraZ,
          miraX: 0,
          miraZ: bonecoJogador.alvoGuerraZ,
          ageNoLocal: true,
        }, dt, 5.0, 0.95, t);
        atualizarMarcadorBonecoJogador();
      }
      for (const ent of jogadoresOnline.values()) {
        const alvoX = ent.snapshot.faccao === 'umbra' ? 2.4 : -2.4;
        moverPersonagemRotina(ent, {
          x: alvoX,
          z: ent.alvoGuerraZ,
          miraX: 0,
          miraZ: ent.alvoGuerraZ,
          ageNoLocal: true,
        }, dt, 4.8, 1.0, t);
        const p = ent.pers.root.position;
        ent.marcador.pos.set(p.x, 1.95, p.z);
      }
      for (const p of poeiras) {
        p.mesh.visible = true;
        const a = t * 2.5 + p.fase;
        const rad = 2.8 + Math.sin(t * 4 + p.fase) * 2.4;
        p.mesh.position.set(Math.cos(a) * rad, 0.8 + Math.abs(Math.sin(t * 7 + p.fase)) * 2.2, Math.sin(a) * rad);
        p.mesh.scale.setScalar(0.5 + Math.sin(t * 12 + p.fase) * 0.45);
      }
      if (estado.guerraT <= 0) {
        estado.emGuerra = false;
        for (const p of poeiras) p.mesh.visible = false;
        const opts = estado.opcoesGuerra || {};
        const fSol = Math.max(0, Number(opts.forcaSolaris ?? 50));
        const fUmb = Math.max(0, Number(opts.forcaUmbra ?? 50));
        const effSol = fSol * (estado.prefeito === 'solaris' ? (1 - estado.revolta / 100) : 1);
        const effUmb = fUmb * (estado.prefeito === 'umbra' ? (1 - estado.revolta / 100) : 1);
        let vencedor;
        if (opts.vencedorForcado === 'solaris' || opts.vencedorForcado === 'umbra') {
          vencedor = opts.vencedorForcado;
        } else if (Math.abs(effSol - effUmb) > 0.001) {
          vencedor = effSol > effUmb ? 'solaris' : 'umbra';
        } else {
          vencedor = estado.prefeito === 'solaris' ? 'umbra' : 'solaris';
        }
        estado.vencedorUltimo = vencedor;
        estado.forcaSolarisUltimo = Math.round(effSol);
        estado.forcaUmbraUltimo = Math.round(effUmb);
        aplicarCorPrefeitura(vencedor);
        aoEvento('vitoria', { x: 0, y: 6.0, z: 0, vencedor });
        if (vfx) {
          vfx.colunaNivel({ x: 0, y: 0.3, z: 0 });
          vfx.emitir(120, {
            x: 0, y: 11.0, z: 0, esfera: [3, 8],
            vida: [1.2, 2.2], tam: [0.1, 0.18], tamFim: 0.0,
            cor: vencedor === 'solaris' ? 0xffc04a : 0x66ffe0, corFim: 0xffffff,
            intensidade: 3.4, gravidade: 4.0, arrasto: 0.8,
          });
        }
        estado.ultimoResultado = `${vencedor === 'solaris' ? 'CIDADE SOLARIS' : 'CIDADE UMBRA'} tomou a Prefeitura!`;
        atualizarMarcadorBonecoJogador();
        if (estado.onFim) estado.onFim(estado);
      }
    } else {
      estado.faseTimer += dt;
      if (estado.faseTimer >= DURACAO_FASE_S) {
        const faseConcluida = estado.faseRotina;
        const prox = FASES_ROTINA[(FASES_ROTINA.indexOf(faseConcluida) + 1) % FASES_ROTINA.length];
        setFaseRotina(prox, cenaVinculada);
        if (aoConcluirFaseCb) aoConcluirFaseCb(faseConcluida, prox);
      }

      for (const u of unidades) {
        if (!u.ativo) continue;
        const alvo = getAlvoRotina(u.faccao, u.trabalho, estado.faseRotina, u.idx, u.loteCasa, t, true);
        moverPersonagemRotina(u, alvo, dt, 3.4, 2.0 + (u.idx % 3) * 0.4, t);
        const p = u.pers.root.position;
        if (estado.faseRotina === 'manha') u.marcador.texto = '📚';
        else if (estado.faseRotina === 'tarde') u.marcador.texto = ICONES_TRABALHO[u.trabalho] || '⚒';
        else u.marcador.texto = u.idx % 2 === 1 ? '🔥' : '💤';
        u.marcador.pos.set(p.x, 1.95, p.z);
      }

      if (bonecoJogador) {
        const st = bonecoJogador.estadoSnapshot;
        const lote = loteJogadorAtual
          || lotes.find((l) => l.faccao === st.faccao && l.loteLocal === (st.loteLocal % coordsLotes.length));
        const alvoJ = getAlvoRotina(st.faccao, st.trabalho, estado.faseRotina, 0, lote, t, false);
        moverPersonagemRotina(bonecoJogador, alvoJ, dt, 3.8, 1.8, t);
        atualizarMarcadorBonecoJogador();
      }

      for (const ent of jogadoresOnline.values()) {
        const st = ent.snapshot;
        const alvoO = ent.alvoPos
          ? { x: ent.alvoPos.x, z: ent.alvoPos.z, ageNoLocal: false }
          : getAlvoRotina(st.faccao, st.trabalho || 'fazendeiro', estado.faseRotina, ent.slotIdx, ent.loteCasa, t, false);
        moverPersonagemRotina(ent, alvoO, dt, 4.0, 2.0, t);
        const p = ent.pers.root.position;
        ent.marcador.pos.set(p.x, 1.95, p.z);
      }
    }
  }

  return {
    grupo,
    estado,
    lotes,
    marcadores,
    focarJogador,
    setBairroAtual,
    getBairroAtual,
    selecionarPorRay,
    setBeaconTutorial,
    setImposto,
    setPeriodo,
    setFaseRotina,
    setAoConcluirFase,
    getProgressoFase,
    getLuz,
    getFogos,
    sincronizarBonecoJogador,
    sincronizarJogadoresOnline,
    atualizarObra,
    animarContribuicaoObra,
    getPosBonecoJogador,
    setPrefeitoFalando,
    iniciarGuerra,
    aplicarResultadoGuerra,
    simularPopulacao,
    getPopulacaoSimulada,
    getFatorExpansao,
    getRaioExpansao,
    entradaDungeon,
    posDungeon,
    atualizar,
  };
}
