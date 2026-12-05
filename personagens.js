// Personagens Anime PS1 · Estética JRPG Clássico (Vagrant Story / FF7 / Mega Man Legends / Frieren PS1)
// Nível 1: roupa medieval estilizada JRPG + Elmo Aberto & Espada (Guerreiro) | Chapéu aba larga & Cajado 50cm (Mago)
// Nível 10 (Elite): Cavaleiro de Cristal (pernas blindadas, sem saia) | Arquimago (manto + mangas contínuas + cajado alto)
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1, snapUniform } from './ps1.js';

// ============================================================================
// GERADOR DE OLHO ANIME PS1 (CanvasTexture 32x32 NearestFilter + Vertex Snap)
// ============================================================================
function criarTexturaOlhoAnime(corIrisHex, corIrisClaraHex, lado = 1, estilo = 'guerreiro', sexo = 'M') {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 32, 32);

  // Espelha horizontalmente para o olho esquerdo/direito ficarem perfeitamente simétricos
  if (lado < 0) {
    g.translate(32, 0);
    g.scale(-1, 1);
  }

  const fem = sexo === 'F';
  const cEscura = new THREE.Color(corIrisHex).multiplyScalar(0.45);
  const cBase = new THREE.Color(corIrisHex);
  const cClara = new THREE.Color(corIrisClaraHex);

  const hex = (col) => '#' + col.getHexString();

  // 1) Esclera branca com leve sombra azulada no topo (clássico de anime JRPG!)
  g.fillStyle = '#f4f0ea';
  if (estilo === 'guerreiro' && !fem) {
    g.fillRect(3, 8, 25, 19);
    g.fillRect(5, 6, 21, 22);
    g.fillStyle = '#cbd0de';
    g.fillRect(4, 7, 23, 5);
  } else {
    // Mago ou Feminino: olho levemente maior e mais expressivo
    g.fillRect(3, 6, 25, 22);
    g.fillRect(5, 4, 21, 25);
    g.fillStyle = '#cfd4e4';
    g.fillRect(4, 5, 23, 5);
  }

  // 2) Íris grande em 3 tons PS1 (topo escuro -> cor principal -> brilho inferior)
  const ix = 7;
  const iy = (estilo === 'guerreiro' && !fem) ? 8 : 6;
  const iw = 16;
  const ih = (estilo === 'guerreiro' && !fem) ? 18 : 21;

  g.fillStyle = hex(cEscura);
  g.fillRect(ix, iy, iw, ih);
  g.fillStyle = hex(cBase);
  g.fillRect(ix + 1, iy + 3, iw - 2, ih - 5);
  g.fillStyle = hex(cClara);
  g.fillRect(ix + 3, iy + ih - 7, iw - 6, 5);

  // 3) Pupila central profunda
  g.fillStyle = '#110d1a';
  g.fillRect(ix + 5, iy + 6, 6, 8);

  // 4) Highlights brancos (brilho grande no canto superior + pontinhos cintilantes!)
  g.fillStyle = '#ffffff';
  g.fillRect(ix + 2, iy + 3, 5, 5);
  g.fillRect(ix + 10, iy + ih - 6, 3, 3);
  if (fem) {
    g.fillRect(ix + 11, iy + 5, 2, 2); // brilho extra anime feminino
  }

  // 5) Contorno superior (cílio estilizado anime — mais longo e curvado no Feminino!)
  g.fillStyle = '#140f1c';
  if (fem) {
    g.fillRect(2, 4, 26, 4);
    g.fillRect(4, 3, 24, 3);
    // Cílios puxados longos no canto externo (2 pontinhas anime!)
    g.fillRect(25, 5, 6, 4);
    g.fillRect(28, 3, 4, 3);
    g.fillRect(27, 9, 5, 3);
    // Linha inferior suave + mini cílio
    g.fillStyle = '#2d2438';
    g.fillRect(6, 28, 19, 2);
    g.fillRect(24, 26, 3, 2);
  } else {
    g.fillRect(2, 5, 25, 4);
    g.fillRect(4, 4, 22, 3);
    g.fillRect(25, 7, 5, 4); // puxadinho externo do cílio
    g.fillRect(27, 10, 3, 3);
    g.fillStyle = '#2d2438';
    g.fillRect(6, 27, 18, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function criarMaterialOlhoAnime(tex) {
  const m = new THREE.MeshLambertMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.35,
    flatShading: true,
    emissive: new THREE.Color(0x2d2b3c),
    emissiveIntensity: 0.42,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = snapUniform;
    sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       if (uSnap.x > 0.0) {
         vec4 q = gl_Position;
         q.xy /= q.w;
         q.xy = floor(q.xy * uSnap + 0.5) / uSnap;
         q.xy *= q.w;
         gl_Position = q;
       }`
    );
  };
  return m;
}

function criarParticulasMagia(cor = 0x55ffd8) {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: cor });
  const faixas = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), mat);
    m.visible = false;
    grupo.add(m);
    faixas.push({
      mesh: m,
      ang: (i / 8) * Math.PI * 2,
      vel: 0.65 + (i % 3) * 0.28,
      alt: 0.14 + (i % 2) * 0.18,
    });
  }
  return { grupo, faixas };
}

// Helper para criar mecha de cabelo anime pontuda (pirâmide facetada achatada)
function criarMecha(raio, alt, mat, achatarZ = 0.48) {
  const m = meshPS1(new THREE.ConeGeometry(raio, alt, 4), mat, 0.28);
  m.scale.set(1, 1, achatarZ);
  return m;
}

export function criarPersonagem(classe = 'guerreiro') {
  const root = new THREE.Group();
  root.name = `personagem_${classe}`;

  // ==========================================================================
  // MATERIAIS BASE (Look 2 PS1 + contraste JRPG)
  // ==========================================================================
  const matPele = matPS1(0xdcb498, 'pele');
  const matPeleSombra = matPS1(0xb8896c, 'pele');
  const matBoca = matPS1(0x8e564a, 'ruido', { semTextura: true });
  const matSobr = matPS1(classe === 'mago' ? 0x6e6a78 : 0x241a16, 'ruido', { semTextura: true });
  const matTunica = matPS1(0x9e927c, 'tecido');
  const matTunicaEscura = matPS1(0x6e6352, 'tecido');
  const matGolaClara = matPS1(0xd8ceb8, 'tecido');
  const matCinto = matPS1(0x462b1c, 'couro');
  const matFivela = matPS1(0xc4a45a, 'metal');
  const matCalca = matPS1(0x2b2838, 'tecido');
  const matBota = matPS1(0x3a2419, 'couro');
  const matBotaDobra = matPS1(0x5a3a26, 'couro');
  const matCabelo = matPS1(classe === 'mago' ? 0xd8d4cc : 0x2c2234, 'tecido');
  const matCabeloSombra = matPS1(classe === 'mago' ? 0xb4b0a8 : 0x211928, 'tecido');
  const matCapa = matPS1(0x8e1e26, 'manto_arcano', { doubleSide: true });

  // Materiais de Metal / Cristal / Manto Arcano
  const matFerro = matPS1(0x7c8696, 'metal');
  const matFerroClaro = matPS1(0xc2cde0, 'metal');
  const matFerroEscuro = matPS1(0x3a404e, 'metal');
  const matVisor = matPS1(0x0c0a12, 'ruido', { semTextura: true });

  const matCristalArmadura = matPS1(0x8858e8, 'cristal_armadura', {
    emissive: 0x3b1688,
    emissiveIntensity: 0.48,
  });
  const matCristalEscuro = matPS1(0x4b28a8, 'cristal_armadura', {
    emissive: 0x1d0e58,
    emissiveIntensity: 0.35,
  });
  const matEspadaCristal = matPS1(0xb8a2ff, 'cristal_armadura', {
    emissive: 0x5838cc,
    emissiveIntensity: 0.58,
  });

  const matMantoAzul = matPS1(0x1c2298, 'manto_arcano', {
    emissive: 0x0a0d48,
    emissiveIntensity: 0.25,
    doubleSide: true,
  });
  const matChapeuFaixa = matPS1(0xc29a42, 'couro');
  const matMadeira = matPS1(0x563822, 'madeira');
  const matGema = matPS1(0x4effd0, 'ruido', {
    semTextura: true,
    emissive: 0x22e8b8,
    emissiveIntensity: 1.6,
  });

  // Sombra octogonal PS1
  const sombra = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x050408, transparent: true, opacity: 0.56 })
  );
  sombra.position.y = 0.008;
  root.add(sombra);

  // ==========================================================================
  // PROPORÇÕES ANIME PS1 (esguias, cintura fina, silhueta JRPG ~1.84m)
  // ==========================================================================
  const raiz = new THREE.Group();
  raiz.position.set(0, 0.88, 0);
  root.add(raiz);

  // Quadril esguio + cinto medieval + bolsinha JRPG + barra recortada da túnica Nv.1
  const quadril = meshPS1(new THREE.CylinderGeometry(0.155, 0.165, 0.15, 6), matCalca, 0.34);
  quadril.scale.set(1.04, 1, 0.72);
  raiz.add(quadril);

  const cinto = meshPS1(new THREE.CylinderGeometry(0.168, 0.172, 0.062, 6), matCinto, 0.3);
  cinto.scale.set(1.06, 1, 0.76);
  cinto.position.y = 0.055;
  raiz.add(cinto);

  const fivela = meshPS1(new THREE.BoxGeometry(0.068, 0.068, 0.036), matFivela, 0.24);
  fivela.position.set(0, 0.055, 0.125);
  raiz.add(fivela);

  const bolsinha = meshPS1(new THREE.BoxGeometry(0.068, 0.092, 0.068), matBotaDobra, 0.26);
  bolsinha.position.set(0.165, 0.01, 0.04);
  bolsinha.rotation.z = -0.15;
  raiz.add(bolsinha);

  // Abas recortadas da túnica Nv.1 (dá silhueta JRPG em vez de bloco reto!)
  const abasTunicaGrupo = new THREE.Group();
  raiz.add(abasTunicaGrupo);
  const abaFrente = meshPS1(new THREE.BoxGeometry(0.16, 0.22, 0.025), matTunica, 0.34);
  abaFrente.position.set(0, -0.075, 0.118);
  abaFrente.rotation.x = -0.10;
  const abaBordaF = meshPS1(new THREE.BoxGeometry(0.165, 0.032, 0.028), matTunicaEscura, 0.28);
  abaBordaF.position.set(0, -0.175, 0.128);
  const abaTras = meshPS1(new THREE.BoxGeometry(0.22, 0.24, 0.025), matTunicaEscura, 0.34);
  abaTras.position.set(0, -0.085, -0.116);
  abaTras.rotation.x = 0.12;
  abasTunicaGrupo.add(abaFrente, abaBordaF, abaTras);
  for (const lado of [-1, 1]) {
    const abaLat = meshPS1(new THREE.BoxGeometry(0.028, 0.20, 0.145), matTunica, 0.32);
    abaLat.position.set(lado * 0.162, -0.068, -0.005);
    abaLat.rotation.z = -lado * 0.16;
    abasTunicaGrupo.add(abaLat);
  }

  // Saiote / barra medieval delicada sobre a túnica Nv.1 (modo Feminino!)
  const saioteFem = new THREE.Group();
  const saioteCorpo = meshPS1(new THREE.CylinderGeometry(0.158, 0.275, 0.34, 8), matTunica, 0.38);
  saioteCorpo.position.y = -0.14;
  saioteCorpo.scale.set(1.02, 1, 0.86);
  const saioteBorda = meshPS1(new THREE.CylinderGeometry(0.262, 0.282, 0.045, 8), matTunicaEscura, 0.32);
  saioteBorda.position.y = -0.305;
  saioteBorda.scale.set(1.02, 1, 0.86);
  const saioteFita = meshPS1(new THREE.BoxGeometry(0.068, 0.28, 0.022), matGolaClara, 0.28);
  saioteFita.position.set(0, -0.14, 0.205);
  saioteFita.rotation.x = -0.22;
  saioteFem.add(saioteCorpo, saioteBorda, saioteFita);
  saioteFem.visible = false;
  raiz.add(saioteFem);

  // --- TRONCO ANIME EM V (cintura afinada + peito desenhado + gola em V) ---
  const tronco = new THREE.Group();
  tronco.position.set(0, 0.08, 0);
  raiz.add(tronco);

  const peito = meshPS1(new THREE.CylinderGeometry(0.215, 0.148, 0.46, 6), matTunica, 0.36);
  peito.scale.set(1.06, 1, 0.68);
  peito.position.y = 0.23;
  tronco.add(peito);

  // Silhueta sutil da túnica feminina (visível apenas no modo Feminino Nv.1)
  const bustoFem = meshPS1(new THREE.CylinderGeometry(0.16, 0.13, 0.13, 6), matTunica, 0.32);
  bustoFem.scale.set(1.02, 1.0, 0.68);
  bustoFem.position.set(0, 0.31, 0.082);
  bustoFem.visible = false;
  tronco.add(bustoFem);

  // Detalhe de colete / lapela em V no peito (estilo túnica JRPG!)
  const faixaPeitoE = meshPS1(new THREE.BoxGeometry(0.042, 0.26, 0.028), matTunicaEscura, 0.28);
  faixaPeitoE.position.set(-0.052, 0.34, 0.132);
  faixaPeitoE.rotation.z = 0.22;
  const faixaPeitoD = meshPS1(new THREE.BoxGeometry(0.042, 0.26, 0.028), matTunicaEscura, 0.28);
  faixaPeitoD.position.set(0.052, 0.34, 0.132);
  faixaPeitoD.rotation.z = -0.22;
  const golaV = meshPS1(new THREE.CylinderGeometry(0.115, 0.155, 0.068, 6), matGolaClara, 0.3);
  golaV.position.y = 0.455;
  const brocheGola = meshPS1(new THREE.OctahedronGeometry(0.026, 0), matFivela, 0.22);
  brocheGola.position.set(0, 0.405, 0.145);
  tronco.add(faixaPeitoE, faixaPeitoD, golaV, brocheGola);

  // --- PESCOÇO ESGUIO + CABEÇA ANIME PS1 (QUEIXO AFINADO EM V!) ---
  const pescoco = new THREE.Group();
  pescoco.position.set(0, 0.47, 0);
  tronco.add(pescoco);

  const colo = meshPS1(new THREE.CylinderGeometry(0.052, 0.064, 0.105, 6), matPeleSombra, 0.28);
  colo.position.y = 0.045;
  pescoco.add(colo);

  const cabecaGrupo = new THREE.Group();
  cabecaGrupo.position.y = 0.215;
  pescoco.add(cabecaGrupo);

  // Rosto (escondido no Guerreiro Nv.10 pelo elmo fechado; 100% visível no Nv.1 e Mago!)
  const rostoGrupo = new THREE.Group();
  cabecaGrupo.add(rostoGrupo);

  // Cabeça facetada com queixo afinado estilo Mega Man Legends / Vagrant Story / FF8 PS1
  const perfilCabeca = [
    new THREE.Vector2(0.002, -0.136), // ponta do queixo
    new THREE.Vector2(0.054, -0.120), // queixo afinado em V
    new THREE.Vector2(0.102, -0.070), // linha da mandíbula
    new THREE.Vector2(0.128, -0.010), // bochechas
    new THREE.Vector2(0.132,  0.048), // linha dos olhos / testa
    new THREE.Vector2(0.118,  0.100), // curva superior da testa
    new THREE.Vector2(0.076,  0.132), // coroa
    new THREE.Vector2(0.002,  0.142), // topo
  ];
  const geoCabeca = new THREE.LatheGeometry(perfilCabeca, 8);
  geoCabeca.rotateY(Math.PI / 8); // alinha face limpa pra frente (+Z)
  const cabeca = meshPS1(geoCabeca, matPele, 0.34);
  cabeca.scale.set(0.96, 1.0, 1.03);
  rostoGrupo.add(cabeca);

  // Orelhas pequenas estilizadas
  for (const lado of [-1, 1]) {
    const orelha = meshPS1(new THREE.BoxGeometry(0.024, 0.052, 0.036), matPeleSombra, 0.24);
    orelha.position.set(lado * 0.122, -0.005, -0.012);
    orelha.rotation.z = -lado * 0.15;
    rostoGrupo.add(orelha);
  }

  // Narizinho anime delicado em prisma triangular
  const nariz = meshPS1(new THREE.ConeGeometry(0.015, 0.038, 3), matPeleSombra, 0.22);
  nariz.rotation.x = 0.18;
  nariz.position.set(0, -0.032, 0.131);
  rostoGrupo.add(nariz);

  // Boca anime sutil e expressiva
  const boca = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.010, 0.012), matBoca);
  boca.position.set(0, -0.076, 0.106);
  rostoGrupo.add(boca);

  // Blush rosado suave nas bochechas (modo Feminino Anime PS1!)
  const matBlush = new THREE.MeshBasicMaterial({ color: 0xe87b8e, transparent: true, opacity: 0.42 });
  const blushGrupo = new THREE.Group();
  for (const lado of [-1, 1]) {
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.016), matBlush);
    bl.position.set(lado * 0.070, -0.035, 0.112);
    bl.rotation.y = lado * 0.44;
    blushGrupo.add(bl);
  }
  blushGrupo.visible = false;
  rostoGrupo.add(blushGrupo);

  // --- OLHOS GRANDES E EXPRESSIVOS ANIME PS1 (COM PISCADA E SUPORTE M/F!) ---
  const corIrisAtual = {
    base: classe === 'mago' ? 0x26c6da : 0x3b78e8,
    clara: classe === 'mago' ? 0x7effec : 0x8cc8ff,
  };
  let sexoOlhoAtual = 'M';
  const olhos = [];
  const matsOlho = [];
  const sobrancelhas = [];
  const geoOlho = new THREE.PlaneGeometry(0.060, 0.062);

  for (const lado of [-1, 1]) {
    const texOlho = criarTexturaOlhoAnime(corIrisAtual.base, corIrisAtual.clara, lado, classe, sexoOlhoAtual);
    const matOlhoA = criarMaterialOlhoAnime(texOlho);
    matsOlho.push({ mat: matOlhoA, lado });

    const olhoG = new THREE.Group();
    olhoG.position.set(lado * 0.049, 0.006, 0.124);
    olhoG.rotation.y = lado * 0.26;
    const meshOlho = new THREE.Mesh(geoOlho, matOlhoA);
    olhoG.add(meshOlho);
    rostoGrupo.add(olhoG);
    olhos.push(olhoG);

    // Sobrancelha anime estilizada (fina e expressiva!)
    const sobr = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.014), matSobr);
    sobr.position.set(lado * 0.050, 0.050, 0.128);
    sobr.rotation.y = lado * 0.24;
    sobr.rotation.z = classe === 'guerreiro' ? -lado * 0.20 : lado * 0.08;
    rostoGrupo.add(sobr);
    sobrancelhas.push({ mesh: sobr, lado });
  }

  function atualizarCorOlhos(corBase, corClara, sexo = sexoOlhoAtual) {
    corIrisAtual.base = corBase;
    corIrisAtual.clara = corClara;
    sexoOlhoAtual = sexo;
    for (const item of matsOlho) {
      const antiga = item.mat.map;
      item.mat.map = criarTexturaOlhoAnime(corBase, corClara, item.lado, classe, sexo);
      item.mat.needsUpdate = true;
      if (antiga) antiga.dispose();
    }
  }

  // Helper Kingdom Hearts: mecha em 2 segmentos curvados (base volumosa + ponta afiada angulada!)
  function criarMechaKH(larg, altBase, altPonta, mat = matCabelo, curvaX = 0.28, curvaZ = 0, achatarZ = 0.56) {
    const g = new THREE.Group();
    const base = meshPS1(new THREE.CylinderGeometry(larg * 0.72, larg, altBase, 4), mat, 0.28);
    base.scale.set(1, 1, achatarZ);
    base.position.y = altBase * 0.5;
    g.add(base);

    const pontaG = new THREE.Group();
    pontaG.position.y = altBase * 0.94;
    pontaG.rotation.set(curvaX, 0, curvaZ);
    const ponta = meshPS1(new THREE.ConeGeometry(larg * 0.74, altPonta, 4), mat, 0.28);
    ponta.scale.set(1, 1, achatarZ);
    ponta.position.y = altPonta * 0.48;
    pontaG.add(ponta);
    g.add(pontaG);
    return g;
  }

  // Mechas laterais femininas suaves estilo Kairi/Tifa emoldurando o rosto (curto / longo no modo F)
  const mechasFem = new THREE.Group();
  for (const lado of [-1, 1]) {
    const mLat1 = criarMechaKH(0.032, 0.11, 0.15, matCabelo, -0.22, lado * 0.26, 0.46);
    mLat1.rotation.set(Math.PI - 0.10, 0, lado * 0.08);
    mLat1.position.set(lado * 0.118, 0.035, 0.068);
    const mLat2 = criarMechaKH(0.026, 0.08, 0.12, matCabeloSombra, -0.18, lado * 0.30, 0.44);
    mLat2.rotation.set(Math.PI - 0.16, 0, lado * 0.14);
    mLat2.position.set(lado * 0.098, 0.045, 0.095);
    mechasFem.add(mLat1, mLat2);
  }
  mechasFem.visible = false;
  rostoGrupo.add(mechasFem);

  // ==========================================================================
  // CABELOS ESTILO KINGDOM HEARTS (Sora / Roxas / Riku / Kairi / Cloud PS1-PS2)
  // ==========================================================================
  const cabelos = {};
  const mechasLongasAnim = []; // pivôs animados no atualizar() para o cabelo longo!

  function criarCascoCapilar() {
    const g = new THREE.Group();
    const topo = meshPS1(new THREE.DodecahedronGeometry(0.146, 0), matCabelo, 0.3);
    topo.scale.set(1.02, 0.78, 1.08);
    topo.position.set(0, 0.072, -0.014);
    const nuca = meshPS1(new THREE.CylinderGeometry(0.136, 0.122, 0.165, 7), matCabeloSombra, 0.3);
    nuca.position.set(0, -0.008, -0.048);
    nuca.scale.set(0.98, 1, 0.76);
    g.add(topo, nuca);
    return g;
  }

  // 1) CURTO KINGDOM HEARTS (Roxas / Squall — topo volumoso desfiado, costeletas pra frente, franja cruzada!)
  const cabCurto = new THREE.Group();
  cabCurto.add(criarCascoCapilar());

  // Camada superior volumosa estilo Roxas (6 mechas largas curvadas no topo/lados)
  const topoRoxasCfg = [
    [-0.085, 0.115,  0.02, 0.048, 0.07, 0.13,  0.18,  0.72, -0.35,  0.22],
    [ 0.085, 0.115,  0.02, 0.048, 0.07, 0.13,  0.18, -0.72, -0.35, -0.22],
    [-0.040, 0.132, -0.02, 0.052, 0.07, 0.14, -0.35,  0.34, -0.40,  0.18],
    [ 0.045, 0.132, -0.02, 0.052, 0.07, 0.14, -0.38, -0.30, -0.40, -0.18],
    [-0.105, 0.075, -0.04, 0.044, 0.06, 0.13, -0.25,  1.12, -0.32,  0.28],
    [ 0.105, 0.075, -0.04, 0.044, 0.06, 0.13, -0.25, -1.12, -0.32, -0.28],
  ];
  for (const [x, y, z, l, b, p, rx, rz, cx, cz] of topoRoxasCfg) {
    const m = criarMechaKH(l, b, p, matCabelo, cx, cz, 0.54);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    cabCurto.add(m);
  }

  // Franja assimétrica estilosa em camadas (deixa olhos anime bem visíveis!)
  const franjaRoxasCfg = [
    [-0.088, 0.105, 0.102, 0.038, 0.065, 0.105,  0.22, -0.22, -0.16],
    [-0.042, 0.112, 0.122, 0.036, 0.060, 0.095,  0.18, -0.14, -0.22],
    [ 0.008, 0.116, 0.128, 0.038, 0.055, 0.095, -0.18, -0.14,  0.20],
    [ 0.052, 0.110, 0.120, 0.036, 0.062, 0.100, -0.24, -0.16,  0.18],
    [ 0.092, 0.102, 0.100, 0.038, 0.068, 0.110, -0.28, -0.20,  0.14],
  ];
  for (const [x, y, z, l, b, p, rz, rx, cz] of franjaRoxasCfg) {
    const m = criarMechaKH(l, b, p, matCabelo, -0.22, cz, 0.44);
    m.rotation.set(Math.PI + rx, 0, rz);
    m.position.set(x, y, z);
    cabCurto.add(m);
  }

  // Costeletas icônicas voltadas pra frente no queixo (pique Roxas / Squall!)
  for (const lado of [-1, 1]) {
    const cost1 = criarMechaKH(0.036, 0.095, 0.125, matCabelo, -0.42, lado * 0.24, 0.52);
    cost1.rotation.set(Math.PI - 0.12, 0, -lado * 0.10);
    cost1.position.set(lado * 0.124, 0.055, 0.042);
    const cost2 = criarMechaKH(0.030, 0.075, 0.105, matCabeloSombra, -0.35, lado * 0.18, 0.48);
    cost2.rotation.set(Math.PI - 0.22, 0, -lado * 0.22);
    cost2.position.set(lado * 0.128, 0.030, -0.010);
    cabCurto.add(cost1, cost2);
  }

  // Nuca arrepiada em camadas (5 pontinhas estilosas vistas de costas!)
  for (const [ox, oy, oz, rz, rx] of [
    [-0.088, 0.01, -0.118,  0.42, 0.62],
    [-0.044, -0.01, -0.132, 0.22, 0.55],
    [ 0.000, -0.015, -0.138, 0.00, 0.52],
    [ 0.044, -0.01, -0.132, -0.22, 0.55],
    [ 0.088, 0.01, -0.118, -0.42, 0.62],
  ]) {
    const tras = criarMechaKH(0.038, 0.06, 0.115, matCabeloSombra, 0.34, 0, 0.5);
    tras.rotation.set(Math.PI + rx, 0, rz);
    tras.position.set(ox, oy, oz);
    cabCurto.add(tras);
  }
  rostoGrupo.add(cabCurto);
  cabelos.curto = cabCurto;

  // 2) LONGO KINGDOM HEARTS (Riku / Kairi / Sephiroth — camadas volumosas curvas + balanço leve!)
  const cabLongo = new THREE.Group();
  cabLongo.add(criarCascoCapilar());

  // Volume no alto da cabeça + franja repartida em camadas curvas
  const franjaRikuCfg = [
    [-0.088, 0.108, 0.105, 0.042, 0.075, 0.120,  0.30, -0.18, -0.22],
    [-0.038, 0.116, 0.125, 0.034, 0.060, 0.095,  0.22, -0.14, -0.28],
    [ 0.004, 0.118, 0.132, 0.024, 0.048, 0.085, -0.12, -0.12,  0.24], // fio fino central KH!
    [ 0.038, 0.116, 0.125, 0.034, 0.060, 0.095, -0.22, -0.14,  0.28],
    [ 0.088, 0.108, 0.105, 0.042, 0.075, 0.120, -0.30, -0.18,  0.22],
  ];
  for (const [x, y, z, l, b, p, rz, rx, cz] of franjaRikuCfg) {
    const m = criarMechaKH(l, b, p, matCabelo, -0.24, cz, 0.44);
    m.rotation.set(Math.PI + rx, 0, rz);
    m.position.set(x, y, z);
    cabLongo.add(m);
  }

  // Mechas frontais longas em 2 camadas caindo sobre os ombros (com leve balanço!)
  for (const lado of [-1, 1]) {
    const pivoF = new THREE.Group();
    pivoF.position.set(lado * 0.128, 0.065, 0.046);
    const mF1 = criarMechaKH(0.042, 0.16, 0.19, matCabelo, -0.28, lado * 0.24, 0.52);
    mF1.rotation.set(Math.PI - 0.08, 0, -lado * 0.08);
    const mF2 = criarMechaKH(0.034, 0.12, 0.16, matCabeloSombra, -0.20, lado * 0.16, 0.48);
    mF2.rotation.set(Math.PI - 0.16, 0, -lado * 0.18);
    mF2.position.set(lado * 0.012, -0.02, -0.028);
    pivoF.add(mF1, mF2);
    cabLongo.add(pivoF);
    mechasLongasAnim.push({ pivo: pivoF, fase: lado * 0.7, baseX: 0, amp: 0.06 });
  }

  // 7 Mechas longas volumosas em 2 camadas nas costas (curvadas pra fora nas pontas, estilo Riku/Kairi!)
  const costasKH = [
    [-0.125, 0.045, -0.055,  0.24, 0.19, 0.20, 0.048, matCabelo,       0.0],
    [-0.082, 0.055, -0.095,  0.14, 0.23, 0.24, 0.054, matCabelo,       0.4],
    [-0.036, 0.060, -0.115,  0.06, 0.26, 0.25, 0.056, matCabeloSombra, 0.8],
    [ 0.000, 0.062, -0.122,  0.00, 0.28, 0.26, 0.060, matCabelo,       1.2],
    [ 0.036, 0.060, -0.115, -0.06, 0.26, 0.25, 0.056, matCabeloSombra, 1.6],
    [ 0.082, 0.055, -0.095, -0.14, 0.23, 0.24, 0.054, matCabelo,       2.0],
    [ 0.125, 0.045, -0.055, -0.24, 0.19, 0.20, 0.048, matCabelo,       2.4],
  ];
  for (const [ox, oy, oz, rz, b, p, l, mat, fase] of costasKH) {
    const pivo = new THREE.Group();
    pivo.position.set(ox, oy, oz);
    const mecha = criarMechaKH(l, b, p, mat, 0.32, -rz * 0.6, 0.52);
    mecha.rotation.set(Math.PI + 0.16, 0, rz);
    pivo.add(mecha);
    cabLongo.add(pivo);
    mechasLongasAnim.push({ pivo, fase, baseX: 0, amp: 0.085 });
  }
  rostoGrupo.add(cabLongo);
  cabelos.longo = cabLongo;

  // 3) ESPETADO KINGDOM HEARTS (Sora / Cloud PS1-PS2 — leque 3D dramático em 2 camadas + franja cruzada!)
  const cabEspetado = new THREE.Group();
  cabEspetado.add(criarCascoCapilar());

  // Camada principal: 9 grandes espigas 3D em leque dramático (Sora/Cloud!)
  const espigasKH = [
    // Topo frontal e central (Cloud/Sora varrendo pra cima/lado)
    [ 0.02, 0.128,  0.045, 0.054, 0.095, 0.185,  0.20, -0.24, -0.25, -0.22, matCabelo],
    [-0.065, 0.125,  0.030, 0.052, 0.090, 0.175,  0.14,  0.55, -0.22,  0.24, matCabelo],
    [ 0.085, 0.120,  0.020, 0.052, 0.090, 0.175,  0.12, -0.68, -0.24, -0.26, matCabelo],
    // Grandes pontas laterais abertas (assinatura do Sora!)
    [-0.125, 0.085, -0.015, 0.054, 0.095, 0.180, -0.08,  1.12, -0.22,  0.26, matCabelo],
    [ 0.125, 0.085, -0.015, 0.054, 0.095, 0.180, -0.08, -1.12, -0.22, -0.26, matCabelo],
    // Camada traseira alta (leque volumoso atrás!)
    [-0.075, 0.115, -0.075, 0.054, 0.095, 0.195, -0.62,  0.48, -0.28,  0.20, matCabeloSombra],
    [ 0.000, 0.125, -0.088, 0.058, 0.100, 0.205, -0.70,  0.00, -0.30,  0.00, matCabelo],
    [ 0.075, 0.115, -0.075, 0.054, 0.095, 0.195, -0.62, -0.48, -0.28, -0.20, matCabeloSombra],
    // Espiga inferior lateral / nuca pra fechar a silhueta 360°
    [-0.110, 0.018, -0.070, 0.044, 0.075, 0.155, -0.35,  1.45, -0.25,  0.22, matCabeloSombra],
    [ 0.110, 0.018, -0.070, 0.044, 0.075, 0.155, -0.35, -1.45, -0.25, -0.22, matCabeloSombra],
    [ 0.000, 0.025, -0.125, 0.050, 0.080, 0.165, -1.25,  0.00, -0.28,  0.00, matCabeloSombra],
  ];
  for (const [x, y, z, l, b, p, rx, rz, cx, cz, mat] of espigasKH) {
    const sp = criarMechaKH(l, b, p, mat, cx, cz, 0.58);
    sp.position.set(x, y, z);
    sp.rotation.set(rx, 0, rz);
    cabEspetado.add(sp);
  }

  // Franja cruzada dramática na testa (estilo Sora/Cloud sem tampar os olhos!)
  const franjaEspCfg = [
    [-0.085, 0.105, 0.108, 0.040, 0.070, 0.115,  0.34, -0.18, -0.28],
    [-0.032, 0.115, 0.126, 0.036, 0.065, 0.105, -0.28, -0.14,  0.30], // cruza por cima!
    [ 0.028, 0.116, 0.130, 0.038, 0.068, 0.112,  0.26, -0.15, -0.28], // cruza em X!
    [ 0.085, 0.105, 0.108, 0.040, 0.070, 0.115, -0.34, -0.18,  0.28],
  ];
  for (const [x, y, z, l, b, p, rz, rx, cz] of franjaEspCfg) {
    const mf = criarMechaKH(l, b, p, matCabelo, -0.22, cz, 0.45);
    mf.rotation.set(Math.PI + rx, 0, rz);
    mf.position.set(x, y, z);
    cabEspetado.add(mf);
  }
  for (const lado of [-1, 1]) {
    const cost = criarMechaKH(0.036, 0.09, 0.13, matCabelo, -0.36, lado * 0.22, 0.50);
    cost.rotation.set(Math.PI - 0.08, 0, -lado * 0.14);
    cost.position.set(lado * 0.125, 0.055, 0.042);
    cabEspetado.add(cost);
  }
  rostoGrupo.add(cabEspetado);
  cabelos.espetado = cabEspetado;

  // --- BARBAS CUSTOMIZÁVEIS (ajustadas ao queixo afinado anime!) ---
  const barbas = {};

  const barbaCurta = new THREE.Group();
  const queixoB = meshPS1(new THREE.ConeGeometry(0.068, 0.10, 5), matCabelo, 0.26);
  queixoB.rotation.x = Math.PI + 0.18;
  queixoB.position.set(0, -0.115, 0.072);
  const bigodeC = meshPS1(new THREE.BoxGeometry(0.105, 0.022, 0.032), matCabelo, 0.22);
  bigodeC.position.set(0, -0.058, 0.112);
  barbaCurta.add(queixoB, bigodeC);
  rostoGrupo.add(barbaCurta);
  barbas.curta = barbaCurta;

  const barbaMago = new THREE.Group();
  const coneBarba = meshPS1(new THREE.ConeGeometry(0.088, 0.34, 5), matCabelo, 0.28);
  coneBarba.rotation.x = Math.PI - 0.08;
  coneBarba.position.set(0, -0.23, 0.095);
  const bigodeM = meshPS1(new THREE.BoxGeometry(0.145, 0.030, 0.038), matCabelo, 0.24);
  bigodeM.position.set(0, -0.056, 0.115);
  barbaMago.add(coneBarba, bigodeM);
  rostoGrupo.add(barbaMago);
  barbas.mago = barbaMago;

  // --- CAPA NAS COSTAS (CUSTOM / LOJA) ---
  const capaGrupo = new THREE.Group();
  capaGrupo.position.set(0, 0.43, -0.125);
  tronco.add(capaGrupo);
  const capaPano = meshPS1(new THREE.BoxGeometry(0.46, 0.98, 0.032), matCapa, 0.42);
  capaPano.position.set(0, -0.49, -0.04);
  capaPano.rotation.x = 0.12;
  capaGrupo.add(capaPano);
  const capaFecho = meshPS1(new THREE.BoxGeometry(0.34, 0.055, 0.055), matFivela, 0.25);
  capaFecho.position.set(0, 0.0, 0.01);
  capaGrupo.add(capaFecho);
  capaGrupo.visible = false;

  // --- AURA DE PARTÍCULAS (CUSTOM / LOJA) ---
  const auraGrupo = new THREE.Group();
  root.add(auraGrupo);
  const matAura = new THREE.MeshBasicMaterial({ color: 0xff8830 });
  const auraItens = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), matAura);
    auraGrupo.add(m);
    auraItens.push({ mesh: m, ang: (i / 10) * Math.PI * 2, alt: (i / 10) * 1.65 });
  }
  auraGrupo.visible = false;

  // --- PETS COMPANHEIROS PS1 (corvo, lobo, espirito) ---
  const pets = {};

  // 1) Corvo Sombrio
  const petCorvo = new THREE.Group();
  petCorvo.position.set(-0.56, 1.48, 0.08);
  const matCorvo = matPS1(0x1f1d28, 'tecido');
  const matBico = matPS1(0xd8a842, 'metal');
  const matOlhoPet = matPS1(0x55ffe0, 'ruido', { semTextura: true, emissive: 0x22e8c0, emissiveIntensity: 1.8 });
  const corvoCorpo = meshPS1(new THREE.BoxGeometry(0.14, 0.14, 0.22), matCorvo, 0.25);
  const corvoCab = meshPS1(new THREE.BoxGeometry(0.11, 0.11, 0.11), matCorvo, 0.22);
  corvoCab.position.set(0, 0.08, 0.11);
  const corvoBico = meshPS1(new THREE.ConeGeometry(0.03, 0.09, 4), matBico, 0.2);
  corvoBico.rotation.x = Math.PI / 2;
  corvoBico.position.set(0, 0.07, 0.20);
  for (const l of [-1, 1]) {
    const olC = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.015), matOlhoPet);
    olC.position.set(l * 0.052, 0.095, 0.15);
    petCorvo.add(olC);
  }
  const asaE = new THREE.Group();
  asaE.position.set(-0.07, 0.04, 0);
  const asaEM = meshPS1(new THREE.BoxGeometry(0.24, 0.025, 0.14), matCorvo, 0.25);
  asaEM.position.x = -0.12;
  asaE.add(asaEM);
  const asaD = new THREE.Group();
  asaD.position.set(0.07, 0.04, 0);
  const asaDM = meshPS1(new THREE.BoxGeometry(0.24, 0.025, 0.14), matCorvo, 0.25);
  asaDM.position.x = 0.12;
  asaD.add(asaDM);
  petCorvo.add(corvoCorpo, corvoCab, corvoBico, asaE, asaD);
  petCorvo.visible = false;
  root.add(petCorvo);
  pets.corvo = { grupo: petCorvo, asaE, asaD };

  // 2) Lobo de Guerra PS1
  const petLobo = new THREE.Group();
  petLobo.position.set(-0.58, 0, 0.18);
  const matLobo = matPS1(0x6e6a78, 'tecido');
  const matLoboEsc = matPS1(0x3a3742, 'tecido');
  const loboCorpo = meshPS1(new THREE.BoxGeometry(0.22, 0.22, 0.44), matLobo, 0.3);
  loboCorpo.position.y = 0.32;
  const loboCab = meshPS1(new THREE.BoxGeometry(0.18, 0.17, 0.20), matLobo, 0.28);
  loboCab.position.set(0, 0.46, 0.24);
  const loboFoc = meshPS1(new THREE.BoxGeometry(0.10, 0.08, 0.12), matLoboEsc, 0.22);
  loboFoc.position.set(0, 0.42, 0.36);
  for (const l of [-1, 1]) {
    const or = meshPS1(new THREE.ConeGeometry(0.04, 0.10, 4), matLoboEsc, 0.2);
    or.position.set(l * 0.06, 0.58, 0.22);
    petLobo.add(or);
    const olL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.016), matOlhoPet);
    olL.position.set(l * 0.052, 0.49, 0.34);
    petLobo.add(olL);
    for (const pz of [-0.14, 0.14]) {
      const pata = meshPS1(new THREE.BoxGeometry(0.065, 0.24, 0.065), matLoboEsc, 0.25);
      pata.position.set(l * 0.075, 0.12, pz);
      petLobo.add(pata);
    }
  }
  const loboRabo = meshPS1(new THREE.BoxGeometry(0.06, 0.06, 0.22), matLobo, 0.25);
  loboRabo.position.set(0, 0.38, -0.28);
  loboRabo.rotation.x = 0.45;
  petLobo.add(loboCorpo, loboCab, loboFoc, loboRabo);
  petLobo.visible = false;
  root.add(petLobo);
  pets.lobo = { grupo: petLobo, rabo: loboRabo };

  // 3) Espírito Arcano
  const petEsp = new THREE.Group();
  petEsp.position.set(-0.52, 1.38, 0.12);
  const espCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.10, 0),
    new THREE.MeshBasicMaterial({ color: 0x66ffe0 })
  );
  const espAnel = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.018, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0xb678ff })
  );
  const espLuz = new THREE.PointLight(0x66ffe0, 1.4, 2.5, 1.5);
  petEsp.add(espCore, espAnel, espLuz);
  petEsp.visible = false;
  root.add(petEsp);
  pets.espirito = { grupo: petEsp, core: espCore, anel: espAnel };

  // ==========================================================================
  // BRAÇOS & PERNAS ESTILIZADOS ANIME JRPG (braçadeiras + botas com dobra/cano!)
  // ==========================================================================
  function criarBraco(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.215, 0.415, 0);
    tronco.add(ombro);

    // Manguinha dobrada / ombreira de pano
    const deltoide = meshPS1(new THREE.CylinderGeometry(0.068, 0.062, 0.145, 6), matTunica, 0.3);
    deltoide.position.set(lado * 0.018, -0.048, 0);
    ombro.add(deltoide);

    const bracoSup = meshPS1(new THREE.CylinderGeometry(0.048, 0.042, 0.185, 6), matPele, 0.3);
    bracoSup.position.set(lado * 0.022, -0.175, 0);
    ombro.add(bracoSup);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(lado * 0.022, -0.26, 0);
    ombro.add(cotovelo);

    const antebraco = meshPS1(new THREE.CylinderGeometry(0.043, 0.036, 0.24, 6), matPele, 0.3);
    antebraco.position.y = -0.12;
    cotovelo.add(antebraco);

    // Braçadeira estilizada JRPG no pulso/antebraço!
    const bracadeira = meshPS1(new THREE.CylinderGeometry(0.049, 0.043, 0.13, 6), matBotaDobra, 0.26);
    bracadeira.position.y = -0.165;
    cotovelo.add(bracadeira);

    const mao = new THREE.Group();
    mao.position.set(0, -0.255, 0);
    cotovelo.add(mao);

    const punho = meshPS1(new THREE.BoxGeometry(0.066, 0.074, 0.066), matPeleSombra, 0.28);
    mao.add(punho);

    return { ombro, cotovelo, mao, deltoide, bracoSup, antebraco, bracadeira, punho };
  }

  const bracoE = criarBraco(-1);
  const bracoD = criarBraco(1);

  function criarPerna(lado) {
    const quad = new THREE.Group();
    quad.position.set(lado * 0.095, -0.07, 0);
    raiz.add(quad);

    const coxa = meshPS1(new THREE.CylinderGeometry(0.068, 0.054, 0.39, 6), matCalca, 0.34);
    coxa.position.y = -0.195;
    quad.add(coxa);

    const joelho = new THREE.Group();
    joelho.position.set(0, -0.39, 0);
    quad.add(joelho);

    const canela = meshPS1(new THREE.CylinderGeometry(0.052, 0.044, 0.15, 6), matCalca, 0.34);
    canela.position.y = -0.075;
    joelho.add(canela);

    // Bota medieval JRPG com dobra/cano virado (cuff) no meio da canela!
    const botaCuff = meshPS1(new THREE.CylinderGeometry(0.068, 0.052, 0.082, 6), matBotaDobra, 0.28);
    botaCuff.position.y = -0.165;
    joelho.add(botaCuff);

    const botaCano = meshPS1(new THREE.CylinderGeometry(0.052, 0.048, 0.16, 6), matBota, 0.3);
    botaCano.position.y = -0.265;
    joelho.add(botaCano);

    const botaPe = meshPS1(new THREE.BoxGeometry(0.102, 0.095, 0.19), matBota, 0.3);
    botaPe.position.set(0, -0.37, 0.036);
    joelho.add(botaPe);

    const botaBico = meshPS1(new THREE.ConeGeometry(0.056, 0.075, 4), matBota, 0.24);
    botaBico.rotation.x = Math.PI / 2;
    botaBico.rotation.y = Math.PI / 4;
    botaBico.position.set(0, -0.382, 0.155);
    joelho.add(botaBico);

    return { quad, joelho };
  }

  const pernaE = criarPerna(-1);
  const pernaD = criarPerna(1);

  // ==========================================================================
  // EQUIPAMENTOS NÍVEL 1 + PRÉVIA NÍVEL 10 (ELITE)
  // ==========================================================================
  const grupoNv1 = [abasTunicaGrupo];
  const grupoNv10 = [];
  let luzMagia = null;
  let particulas = null;
  let cristalMesh = null;
  let cristalMesh10 = null;

  if (classe === 'guerreiro') {
    const matCabo = matPS1(0x4b2c1a, 'couro');

    // --- CAPACETE NÍVEL 1 (Elmo JRPG aberto na frente: deixa franja + olhos anime bem visíveis!) ---
    const elmo1 = new THREE.Group();
    elmo1.position.set(0, 0.048, -0.008);
    cabecaGrupo.add(elmo1);
    grupoNv1.push(elmo1);

    const calota1 = meshPS1(new THREE.CylinderGeometry(0.132, 0.148, 0.145, 8), matFerro, 0.32);
    calota1.position.y = 0.078;
    elmo1.add(calota1);

    const crista1 = meshPS1(new THREE.ConeGeometry(0.132, 0.11, 8), matFerroClaro, 0.32);
    crista1.position.y = 0.205;
    elmo1.add(crista1);

    // Aro frontal / diadema metálico acima da franja
    const borda1 = meshPS1(new THREE.CylinderGeometry(0.156, 0.156, 0.032, 8), matFerroEscuro, 0.3);
    borda1.position.y = 0.015;
    elmo1.add(borda1);

    const emblemaElmo = meshPS1(new THREE.OctahedronGeometry(0.026, 0), matFivela, 0.22);
    emblemaElmo.position.set(0, 0.032, 0.156);
    elmo1.add(emblemaElmo);

    // Protetores laterais de bochecha + aletas estilizadas (rosto anime fica aberto e legível!)
    for (const lado of [-1, 1]) {
      const bochecha = meshPS1(new THREE.BoxGeometry(0.028, 0.135, 0.095), matFerroEscuro, 0.28);
      bochecha.position.set(lado * 0.144, -0.055, -0.022);
      bochecha.rotation.z = -lado * 0.08;
      elmo1.add(bochecha);

      const aleta = meshPS1(new THREE.ConeGeometry(0.022, 0.105, 4), matFerroClaro, 0.22);
      aleta.position.set(lado * 0.158, 0.095, -0.015);
      aleta.rotation.z = -lado * 0.65;
      aleta.rotation.x = -0.25;
      elmo1.add(aleta);
    }

    // --- ESPADA NÍVEL 1 ESTILIZADA JRPG (mão direita) ---
    const espada1 = new THREE.Group();
    espada1.position.set(0, -0.01, 0.045);
    espada1.rotation.x = Math.PI * 0.42;
    bracoD.mao.add(espada1);
    grupoNv1.push(espada1);

    espada1.add(meshPS1(new THREE.CylinderGeometry(0.017, 0.019, 0.18, 6), matCabo, 0.24));
    const pomo1 = meshPS1(new THREE.OctahedronGeometry(0.034, 0), matFivela, 0.22);
    pomo1.position.y = -0.105;
    espada1.add(pomo1);

    // Guarda estilizada JRPG com pontas angulares + gema central
    const guarda1 = meshPS1(new THREE.BoxGeometry(0.24, 0.034, 0.044), matFerroEscuro, 0.24);
    guarda1.position.y = 0.09;
    espada1.add(guarda1);
    for (const l of [-1, 1]) {
      const pontaG = meshPS1(new THREE.ConeGeometry(0.020, 0.065, 4), matFivela, 0.2);
      pontaG.position.set(l * 0.13, 0.105, 0);
      pontaG.rotation.z = -l * 0.9;
      espada1.add(pontaG);
    }
    const gemaG1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), matGema);
    gemaG1.position.set(0, 0.09, 0.026);
    espada1.add(gemaG1);

    // Lâmina estilizada com núcleo em 2 tons
    const lamina1 = meshPS1(new THREE.BoxGeometry(0.072, 0.68, 0.018), matFerroClaro, 0.32);
    lamina1.position.y = 0.44;
    espada1.add(lamina1);
    const vinco1 = meshPS1(new THREE.BoxGeometry(0.026, 0.56, 0.024), matFerro, 0.28);
    vinco1.position.y = 0.40;
    espada1.add(vinco1);
    const ponta1 = meshPS1(new THREE.ConeGeometry(0.052, 0.16, 4), matFerroClaro, 0.25);
    ponta1.rotation.y = Math.PI / 4;
    ponta1.position.y = 0.86;
    espada1.add(ponta1);

    // --- PRÉVIA NÍVEL 10: CAVALEIRO DE CRISTAL ANIME PS1 (SEM SAIA, PERNAS BLINDADAS!) ---
    const elmo10 = new THREE.Group();
    elmo10.position.y = 0.02;
    cabecaGrupo.add(elmo10);
    grupoNv10.push(elmo10);

    const casco10 = meshPS1(new THREE.CylinderGeometry(0.146, 0.132, 0.29, 6), matCristalArmadura, 0.38);
    casco10.position.y = 0.01;
    elmo10.add(casco10);
    const bico10 = meshPS1(new THREE.ConeGeometry(0.146, 0.18, 6), matCristalArmadura, 0.38);
    bico10.position.y = 0.245;
    elmo10.add(bico10);
    // Aletas / chifres cristalinos estilizados no elmo Nv.10
    for (const lado of [-1, 1]) {
      const aleta10 = meshPS1(new THREE.ConeGeometry(0.030, 0.17, 4), matEspadaCristal, 0.26);
      aleta10.position.set(lado * 0.145, 0.14, -0.02);
      aleta10.rotation.z = -lado * 0.55;
      aleta10.rotation.x = -0.35;
      elmo10.add(aleta10);
    }
    const gorgerim10 = meshPS1(new THREE.CylinderGeometry(0.11, 0.15, 0.13, 6), matFerroEscuro, 0.32);
    gorgerim10.position.y = -0.165;
    elmo10.add(gorgerim10);
    const visorH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.030, 0.03), matVisor);
    visorH.position.set(0, 0.022, 0.136);
    const visorV = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.145, 0.03), matVisor);
    visorV.position.set(0, -0.035, 0.136);
    elmo10.add(visorH, visorV);

    // Peitoral facetado em V (cintura fina heroica!) + cintura blindada (SEM SAIA)
    const peitoral10 = meshPS1(new THREE.CylinderGeometry(0.245, 0.168, 0.50, 6), matCristalArmadura, 0.42);
    peitoral10.scale.set(1.08, 1, 0.74);
    peitoral10.position.y = 0.245;
    tronco.add(peitoral10);
    const nucleo10 = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), matEspadaCristal);
    nucleo10.scale.set(0.8, 1.3, 0.45);
    nucleo10.position.set(0, 0.32, 0.165);
    tronco.add(nucleo10);
    const cintura10 = meshPS1(new THREE.CylinderGeometry(0.178, 0.186, 0.18, 6), matCristalEscuro, 0.38);
    cintura10.scale.set(1.05, 1, 0.74);
    cintura10.position.y = -0.01;
    raiz.add(cintura10);
    grupoNv10.push(peitoral10, nucleo10, cintura10);

    for (const [lado, braco] of [[-1, bracoE], [1, bracoD]]) {
      const ombr = new THREE.Group();
      const placa1 = meshPS1(new THREE.ConeGeometry(0.165, 0.24, 5), matCristalArmadura, 0.38);
      placa1.rotation.z = -lado * 0.58;
      placa1.position.set(lado * 0.055, 0.06, 0);
      const placa2 = meshPS1(new THREE.ConeGeometry(0.135, 0.19, 5), matCristalEscuro, 0.36);
      placa2.rotation.z = -lado * 0.88;
      placa2.position.set(lado * 0.10, -0.03, 0);
      const malhaBraco = meshPS1(new THREE.CylinderGeometry(0.062, 0.054, 0.24, 6), matFerroEscuro, 0.32);
      malhaBraco.position.set(lado * 0.022, -0.145, 0);
      const manopla = meshPS1(new THREE.CylinderGeometry(0.066, 0.056, 0.25, 6), matCristalArmadura, 0.35);
      manopla.position.y = -0.125;
      const luva = meshPS1(new THREE.BoxGeometry(0.082, 0.085, 0.082), matCristalArmadura, 0.3);
      ombr.add(placa1, placa2, malhaBraco);
      braco.ombro.add(ombr);
      braco.cotovelo.add(manopla);
      braco.mao.add(luva);
      grupoNv10.push(ombr, manopla, luva);
    }

    // Pernas 100% blindadas (coxeiras + joelheiras de cristal + grevas + botas blindadas — ZERO SAIA!)
    for (const perna of [pernaE, pernaD]) {
      const coxeira = meshPS1(new THREE.CylinderGeometry(0.092, 0.076, 0.39, 6), matCristalArmadura, 0.36);
      coxeira.position.y = -0.195;
      perna.quad.add(coxeira);

      const placaCoxa = meshPS1(new THREE.BoxGeometry(0.118, 0.24, 0.128), matCristalEscuro, 0.34);
      placaCoxa.position.set(0, -0.165, 0.015);
      perna.quad.add(placaCoxa);

      const joelheira = meshPS1(new THREE.OctahedronGeometry(0.082, 0), matEspadaCristal, 0.3);
      joelheira.position.set(0, -0.015, 0.044);
      perna.joelho.add(joelheira);

      const greva = meshPS1(new THREE.CylinderGeometry(0.080, 0.066, 0.32, 6), matCristalArmadura, 0.35);
      greva.position.y = -0.155;
      perna.joelho.add(greva);

      const bota10 = meshPS1(new THREE.BoxGeometry(0.126, 0.145, 0.225), matCristalArmadura, 0.32);
      bota10.position.set(0, -0.355, 0.04);
      perna.joelho.add(bota10);

      grupoNv10.push(coxeira, placaCoxa, joelheira, greva, bota10);
    }

    // Espada Grande de Cristal JRPG
    const espada10 = new THREE.Group();
    espada10.position.set(0, -0.01, 0.045);
    espada10.rotation.x = Math.PI * 0.42;
    bracoD.mao.add(espada10);
    grupoNv10.push(espada10);

    espada10.add(meshPS1(new THREE.CylinderGeometry(0.019, 0.021, 0.19, 6), matCabo, 0.25));
    const guarda10 = meshPS1(new THREE.BoxGeometry(0.28, 0.042, 0.056), matFerroEscuro, 0.25);
    guarda10.position.y = 0.095;
    espada10.add(guarda10);
    const lam10 = meshPS1(new THREE.BoxGeometry(0.092, 0.84, 0.024), matEspadaCristal, 0.38);
    lam10.position.y = 0.53;
    espada10.add(lam10);
    const pt10 = meshPS1(new THREE.ConeGeometry(0.065, 0.18, 4), matEspadaCristal, 0.3);
    pt10.rotation.y = Math.PI / 4;
    pt10.position.y = 1.04;
    espada10.add(pt10);
  } else {
    // --- MAGO: CHAPÉU PONTUDO DE ABA LARGA (posicionado alto/recuado pra revelar franja + olhos anime!) ---
    const chapeu = new THREE.Group();
    chapeu.position.set(0, 0.125, -0.022);
    chapeu.rotation.x = -0.14;
    cabecaGrupo.add(chapeu);

    const aba = meshPS1(new THREE.ConeGeometry(0.43, 0.085, 9), matMantoAzul, 0.45);
    aba.position.y = 0.01;
    chapeu.add(aba);

    const faixa = meshPS1(new THREE.CylinderGeometry(0.142, 0.162, 0.060, 8), matChapeuFaixa, 0.3);
    faixa.position.y = 0.065;
    chapeu.add(faixa);

    const fivelaChap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.024), matGema);
    fivelaChap.position.set(0, 0.065, 0.155);
    chapeu.add(fivelaChap);

    const cone1 = meshPS1(new THREE.CylinderGeometry(0.082, 0.142, 0.28, 8), matMantoAzul, 0.42);
    cone1.position.y = 0.22;
    chapeu.add(cone1);

    const pontaG = new THREE.Group();
    pontaG.position.set(0, 0.35, 0);
    pontaG.rotation.z = -0.26;
    pontaG.rotation.x = -0.18;
    chapeu.add(pontaG);

    const cone2 = meshPS1(new THREE.ConeGeometry(0.082, 0.29, 7), matMantoAzul, 0.42);
    cone2.position.y = 0.135;
    pontaG.add(cone2);

    // --- CAJADO CURTO NÍVEL 1 (~50 cm proporcional a 1.84 m) ---
    const cajado1 = new THREE.Group();
    cajado1.position.set(0, -0.01, 0.045);
    cajado1.rotation.x = Math.PI * 0.42;
    bracoD.mao.add(cajado1);
    grupoNv1.push(cajado1);

    const h1 = meshPS1(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 6), matMadeira, 0.28);
    h1.position.y = 0.05;
    cajado1.add(h1);
    const h2 = meshPS1(new THREE.CylinderGeometry(0.017, 0.019, 0.22, 6), matMadeira, 0.28);
    h2.position.set(0.012, 0.28, 0);
    h2.rotation.z = -0.12;
    cajado1.add(h2);

    const garra = meshPS1(new THREE.CylinderGeometry(0.036, 0.022, 0.052, 6), matChapeuFaixa, 0.24);
    garra.position.set(0.022, 0.40, 0);
    cajado1.add(garra);

    // Aro crescente envolvendo a gema (toque anime/Frieren!)
    const aro1 = meshPS1(new THREE.TorusGeometry(0.068, 0.010, 4, 8), matChapeuFaixa, 0.22);
    aro1.position.set(0.024, 0.465, 0);
    cajado1.add(aro1);

    cristalMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), matGema);
    cristalMesh.position.set(0.024, 0.465, 0);
    cajado1.add(cristalMesh);

    luzMagia = new THREE.PointLight(0x38ffd0, 1.5, 2.5, 1.5);
    luzMagia.position.set(0.024, 0.465, 0);
    cajado1.add(luzMagia);

    particulas = criarParticulasMagia(0x66ffe0);
    particulas.grupo.position.set(0.024, 0.465, 0);
    cajado1.add(particulas.grupo);

    // --- PRÉVIA NÍVEL 10: ARQUIMAGO ANIME PS1 (manto estilizado + mangas contínuas + cajado alto!) ---
    const mantoTronco10 = meshPS1(new THREE.CylinderGeometry(0.235, 0.175, 0.50, 7), matMantoAzul, 0.48);
    mantoTronco10.scale.set(1.08, 1, 0.74);
    mantoTronco10.position.y = 0.245;
    tronco.add(mantoTronco10);

    // Estola / faixa dourada vertical na frente do manto
    const estola10 = meshPS1(new THREE.BoxGeometry(0.075, 0.48, 0.026), matChapeuFaixa, 0.3);
    estola10.position.set(0, 0.24, 0.165);
    tronco.add(estola10);

    const golaManto10 = meshPS1(new THREE.CylinderGeometry(0.145, 0.19, 0.105, 7), matMantoAzul, 0.4);
    golaManto10.position.y = 0.48;
    tronco.add(golaManto10);

    const mantoSaia10 = meshPS1(new THREE.CylinderGeometry(0.185, 0.37, 0.90, 8), matMantoAzul, 0.55);
    mantoSaia10.position.y = -0.40;
    raiz.add(mantoSaia10);

    const barraOuro10 = meshPS1(new THREE.CylinderGeometry(0.355, 0.378, 0.065, 8), matChapeuFaixa, 0.36);
    barraOuro10.position.y = -0.83;
    raiz.add(barraOuro10);

    grupoNv10.push(mantoTronco10, estola10, golaManto10, mantoSaia10, barraOuro10);

    // Mangas longas contínuas (boca larga estilizada JRPG)
    for (const [lado, braco] of [[-1, bracoE], [1, bracoD]]) {
      const mangaSup = meshPS1(new THREE.CylinderGeometry(0.088, 0.080, 0.28, 6), matMantoAzul, 0.42);
      mangaSup.position.set(lado * 0.015, -0.11, 0);
      braco.ombro.add(mangaSup);

      const mangaInf = meshPS1(new THREE.CylinderGeometry(0.078, 0.128, 0.26, 6), matMantoAzul, 0.42);
      mangaInf.position.set(0, -0.12, 0);
      braco.cotovelo.add(mangaInf);

      const punhoOuro = meshPS1(new THREE.CylinderGeometry(0.122, 0.132, 0.032, 6), matChapeuFaixa, 0.28);
      punhoOuro.position.set(0, -0.235, 0);
      braco.cotovelo.add(punhoOuro);

      grupoNv10.push(mangaSup, mangaInf, punhoOuro);
    }

    // Cajado alto retorcido (~1.75 m em pé ao lado do Arquimago!)
    const cajado10 = new THREE.Group();
    cajado10.position.set(0.05, 0.0, 0.05);
    cajado10.rotation.x = Math.PI * 0.18;
    bracoD.mao.add(cajado10);
    grupoNv10.push(cajado10);

    const hasteLonga = meshPS1(new THREE.CylinderGeometry(0.021, 0.027, 1.65, 6), matMadeira, 0.38);
    hasteLonga.position.y = 0.12;
    cajado10.add(hasteLonga);

    const aro10 = meshPS1(new THREE.TorusGeometry(0.105, 0.014, 4, 8), matChapeuFaixa, 0.28);
    aro10.position.set(0.0, 0.96, 0.02);
    cajado10.add(aro10);

    const pontaCaj = meshPS1(new THREE.ConeGeometry(0.026, 0.22, 5), matMadeira, 0.3);
    pontaCaj.position.set(0.018, 1.12, 0);
    pontaCaj.rotation.z = -0.14;
    cajado10.add(pontaCaj);

    cristalMesh10 = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), matGema);
    cristalMesh10.position.set(0.0, 0.96, 0.02);
    cajado10.add(cristalMesh10);
  }

  let nivelAtual = 1;
  let custom = {
    sexo: 'M',
    pele: 0xdcb498,
    cabeloEstilo: classe === 'mago' ? 'longo' : 'curto',
    barbaEstilo: 'nenhuma',
    cabeloCor: classe === 'mago' ? 0xd8d4cc : 0x2c2234,
    roupaCor: 0x9e927c,
    capa: 'nenhuma',
    aura: 'nenhuma',
    pet: 'nenhum',
  };

  function sincronizarVisibilidadeNivelESexo() {
    const is10 = nivelAtual === 10;
    const fem = custom.sexo === 'F';
    for (const o of grupoNv1) o.visible = !is10;
    for (const o of grupoNv10) o.visible = is10;
    if (classe === 'guerreiro') {
      rostoGrupo.visible = !is10;
    }
    // No Nv. 1 Feminino usa saiote delicado medieval + silhueta feminina; no Nv. 10 mantém elite limpa (sem saia no Guerreiro!)
    abasTunicaGrupo.visible = !is10 && !fem;
    saioteFem.visible = !is10 && fem;
    bustoFem.visible = !is10 && fem;
  }

  function setNivel(nv) {
    nivelAtual = nv;
    sincronizarVisibilidadeNivelESexo();
  }

  // Paletas da Facção (Umbra = roxo/índigo/ciano | Solaris = carmesim/rubi/dourado/fogo)
  function setFaccao(id) {
    if (id === 'solaris') {
      matCristalArmadura.color.setHex(0xc83834);
      matCristalArmadura.emissive.setHex(0x6e1612);
      matCristalEscuro.color.setHex(0x7c1c1e);
      matCristalEscuro.emissive.setHex(0x3a0a0c);
      matEspadaCristal.color.setHex(0xffb85c);
      matEspadaCristal.emissive.setHex(0xc85a14);

      matMantoAzul.color.setHex(0x8e1e26);
      matMantoAzul.emissive.setHex(0x3a0a10);
      matChapeuFaixa.color.setHex(0xdcb048);
      matGema.color.setHex(0xffae38);
      matGema.emissive.setHex(0xff6e18);
      matOlhoPet.color.setHex(0xffae38);
      matOlhoPet.emissive.setHex(0xff6e18);
      if (luzMagia) luzMagia.color.setHex(0xff9438);
      if (particulas) {
        for (const f of particulas.faixas) f.mesh.material.color.setHex(0xffb84d);
      }
      // Olhos anime acompanham a aura da facção Solaris!
      if (classe === 'mago') atualizarCorOlhos(0xe68a18, 0xffe26a);
      else atualizarCorOlhos(0xd04824, 0xffaa44);
    } else {
      matCristalArmadura.color.setHex(0x8858e8);
      matCristalArmadura.emissive.setHex(0x3b1688);
      matCristalEscuro.color.setHex(0x4b28a8);
      matCristalEscuro.emissive.setHex(0x1d0e58);
      matEspadaCristal.color.setHex(0xb8a2ff);
      matEspadaCristal.emissive.setHex(0x5838cc);

      matMantoAzul.color.setHex(0x1c2298);
      matMantoAzul.emissive.setHex(0x0a0d48);
      matChapeuFaixa.color.setHex(0xc29a42);
      matGema.color.setHex(0x4effd0);
      matGema.emissive.setHex(0x22e8b8);
      matOlhoPet.color.setHex(0x55ffe0);
      matOlhoPet.emissive.setHex(0x22e8c0);
      if (luzMagia) luzMagia.color.setHex(0x38ffd0);
      if (particulas) {
        for (const f of particulas.faixas) f.mesh.material.color.setHex(0x66ffe0);
      }
      // Olhos anime na paleta Umbra!
      if (classe === 'mago') atualizarCorOlhos(0x26c6da, 0x7effec);
      else atualizarCorOlhos(0x3b78e8, 0x8cc8ff);
    }
  }

  function aplicarCustom(patch = {}) {
    const sexoAntes = custom.sexo;
    Object.assign(custom, patch);
    if (custom.sexo !== 'F') custom.sexo = 'M';
    const fem = custom.sexo === 'F';

    // Pele + sombra automática
    const cPele = new THREE.Color(custom.pele);
    matPele.color.copy(cPele);
    matPeleSombra.color.copy(cPele).multiplyScalar(0.82);

    // Rosto e proporções Masculino / Feminino Anime PS1
    if (sexoAntes !== custom.sexo) {
      atualizarCorOlhos(corIrisAtual.base, corIrisAtual.clara, custom.sexo);
    }
    blushGrupo.visible = fem;
    boca.scale.set(fem ? 0.78 : 1.0, fem ? 1.15 : 1.0, 1.0);
    matBoca.color.setHex(fem ? 0xc86476 : 0x8e564a);
    rostoGrupo.scale.set(fem ? 0.96 : 1.0, fem ? 0.98 : 1.0, fem ? 0.98 : 1.0);
    for (const s of sobrancelhas) {
      s.mesh.scale.set(fem ? 0.92 : 1.0, fem ? 0.72 : 1.0, 1.0);
      s.mesh.rotation.z = fem ? s.lado * 0.14 : (classe === 'guerreiro' ? -s.lado * 0.20 : s.lado * 0.08);
    }

    // Silhueta: ombros mais esguios + cintura marcada no Feminino vs ombros largos no Masculino
    peito.scale.set(fem ? 0.92 : 1.06, 1.0, fem ? 0.66 : 0.68);
    quadril.scale.set(fem ? 1.08 : 1.04, 1.0, fem ? 0.76 : 0.72);
    cinto.scale.set(fem ? 0.96 : 1.06, 1.0, fem ? 0.72 : 0.76);
    bracoE.ombro.position.x = fem ? -0.190 : -0.215;
    bracoD.ombro.position.x = fem ? 0.190 : 0.215;
    bracoE.ombro.scale.set(fem ? 0.90 : 1.0, 1.0, fem ? 0.90 : 1.0);
    bracoD.ombro.scale.set(fem ? 0.90 : 1.0, 1.0, fem ? 0.90 : 1.0);
    pernaE.quad.scale.set(fem ? 0.92 : 1.0, 1.0, fem ? 0.92 : 1.0);
    pernaD.quad.scale.set(fem ? 0.92 : 1.0, 1.0, fem ? 0.92 : 1.0);

    // Cabelo, barba e sobrancelha
    const cCab = new THREE.Color(custom.cabeloCor);
    matCabelo.color.copy(cCab);
    matCabeloSombra.color.copy(cCab).multiplyScalar(0.82);
    matSobr.color.copy(cCab).multiplyScalar(0.72);

    cabelos.curto.visible = custom.cabeloEstilo === 'curto';
    cabelos.longo.visible = custom.cabeloEstilo === 'longo';
    cabelos.espetado.visible = custom.cabeloEstilo === 'espetado';
    mechasFem.visible = fem && (custom.cabeloEstilo === 'curto' || custom.cabeloEstilo === 'longo');

    barbas.curta.visible = custom.barbaEstilo === 'curta';
    barbas.mago.visible = custom.barbaEstilo === 'mago';

    // Cor da túnica padrão Nv. 1
    const cRoupa = new THREE.Color(custom.roupaCor);
    matTunica.color.copy(cRoupa);
    matTunicaEscura.color.copy(cRoupa).multiplyScalar(0.72);

    // Capa nas costas
    const coresCapa = {
      solaris: 0x8e1e26,
      umbra: 0x2a248a,
      negra: 0x1b1922,
      dourada: 0xb88c2c,
    };
    if (custom.capa !== 'nenhuma' && coresCapa[custom.capa]) {
      capaGrupo.visible = true;
      matCapa.color.setHex(coresCapa[custom.capa]);
    } else {
      capaGrupo.visible = false;
    }

    // Aura
    const coresAura = {
      fogo: 0xff8c28,
      arcana: 0x55ffe0,
      sombra: 0xa44eff,
    };
    if (custom.aura !== 'nenhuma' && coresAura[custom.aura]) {
      auraGrupo.visible = true;
      matAura.color.setHex(coresAura[custom.aura]);
    } else {
      auraGrupo.visible = false;
    }

    // Pet companheiro
    pets.corvo.grupo.visible = custom.pet === 'corvo';
    pets.lobo.grupo.visible = custom.pet === 'lobo';
    pets.espirito.grupo.visible = custom.pet === 'espirito';

    sincronizarVisibilidadeNivelESexo();
  }
  setNivel(1);
  aplicarCustom();

  const anim = { t: Math.random() * 10, acaoT: 0, piscaT: 2 + Math.random() * 3 };

  function dispararAcao() {
    anim.acaoT = 0.68;
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;

    // Piscada dos olhos anime PS1
    anim.piscaT -= dt;
    let escOlho = 1;
    if (anim.piscaT < 0) {
      if (anim.piscaT > -0.12) escOlho = 0.08;
      else anim.piscaT = 2.6 + Math.random() * 3.0;
    }
    for (const o of olhos) o.scale.y = escOlho;

    const resp = Math.sin(anim.t * 2.2);
    raiz.position.y = 0.88 + (andando ? Math.abs(Math.sin(anim.t * 8.5)) * 0.045 : resp * 0.012);
    tronco.rotation.x = andando ? 0.07 : resp * 0.018;
    cabecaGrupo.rotation.y = Math.sin(anim.t * 0.85) * 0.06;

    if (andando) {
      const s = Math.sin(anim.t * 8.5);
      pernaE.quad.rotation.x = s * 0.52;
      pernaD.quad.rotation.x = -s * 0.52;
      pernaE.joelho.rotation.x = Math.max(0, -s * 0.42);
      pernaD.joelho.rotation.x = Math.max(0, s * 0.42);
      bracoE.ombro.rotation.x = -s * 0.42;
      bracoE.cotovelo.rotation.x = -0.22;
      bracoD.ombro.rotation.x = -0.20 + s * 0.32;
      bracoD.cotovelo.rotation.x = -0.35;
    } else {
      pernaE.quad.rotation.x *= 0.85;
      pernaD.quad.rotation.x *= 0.85;
      pernaE.joelho.rotation.x *= 0.85;
      pernaD.joelho.rotation.x *= 0.85;
      bracoE.ombro.rotation.x = resp * 0.035;
      bracoE.ombro.rotation.z = 0.06;
      bracoE.cotovelo.rotation.x = -0.16;
      bracoD.ombro.rotation.x = -0.22 - resp * 0.035;
      bracoD.ombro.rotation.z = -0.06;
      bracoD.cotovelo.rotation.x = -0.36;
    }

    if (anim.acaoT > 0) {
      anim.acaoT = Math.max(0, anim.acaoT - dt);
      const p = 1 - anim.acaoT / 0.68;
      const arco = Math.sin(p * Math.PI);
      if (classe === 'guerreiro') {
        bracoD.ombro.rotation.x = -0.22 - Math.sin(p * Math.PI * 1.45) * 1.45;
        bracoD.ombro.rotation.z = -0.12 - arco * 0.25;
        bracoD.cotovelo.rotation.x = -0.35 + arco * 0.25;
        tronco.rotation.y = -arco * 0.32;
      } else {
        bracoD.ombro.rotation.x = -0.25 - arco * 1.28;
        bracoD.cotovelo.rotation.x = -0.4 + arco * 0.3;
        tronco.rotation.y = -arco * 0.16;
        if (luzMagia) luzMagia.intensity = 1.5 + arco * 4.5;
        if (particulas) {
          for (const f of particulas.faixas) {
            f.mesh.visible = true;
            const r = 0.06 + p * 0.48 * f.vel;
            const a = f.ang + p * 5.2;
            f.mesh.position.set(Math.cos(a) * r, p * f.alt, Math.sin(a) * r);
            f.mesh.scale.setScalar(1.15 * (1 - p * 0.7));
          }
        }
      }
    } else {
      tronco.rotation.y *= 0.85;
      if (luzMagia) luzMagia.intensity = 1.4 + Math.sin(anim.t * 4.5) * 0.28;
      if (particulas) for (const f of particulas.faixas) f.mesh.visible = false;
    }

    if (cristalMesh) cristalMesh.rotation.y += dt * 2.4;
    if (cristalMesh10) cristalMesh10.rotation.y += dt * 2.4;

    // Movimento leve das camadas do cabelo longo (estilo Riku/Kairi/Sephiroth!)
    if (cabelos.longo.visible) {
      const freqCab = andando ? 8.5 : 2.3;
      const inclBase = andando ? 0.14 : 0.0;
      for (const m of mechasLongasAnim) {
        m.pivo.rotation.x = inclBase + Math.sin(anim.t * freqCab + m.fase) * m.amp * (andando ? 1.65 : 1.0);
        m.pivo.rotation.z = Math.cos(anim.t * (freqCab * 0.7) + m.fase) * (m.amp * 0.35);
      }
    }

    if (capaGrupo.visible) {
      capaGrupo.rotation.x = (andando ? 0.34 : 0.08) + Math.sin(anim.t * (andando ? 8.5 : 2.6)) * 0.08;
    }
    if (auraGrupo.visible) {
      for (const it of auraItens) {
        const a = it.ang + anim.t * 1.9;
        const y = ((it.alt + anim.t * 0.55) % 1.75) + 0.1;
        it.mesh.position.set(Math.cos(a) * 0.42, y, Math.sin(a) * 0.42);
        it.mesh.rotation.y += dt * 3;
      }
    }
    if (pets.corvo.grupo.visible) {
      pets.corvo.grupo.position.y = 1.48 + Math.sin(anim.t * 4.2) * 0.07;
      const bate = Math.sin(anim.t * 11.0) * 0.55;
      pets.corvo.asaE.rotation.z = bate;
      pets.corvo.asaD.rotation.z = -bate;
    }
    if (pets.lobo.grupo.visible) {
      pets.lobo.rabo.rotation.y = Math.sin(anim.t * 7.5) * 0.38;
    }
    if (pets.espirito.grupo.visible) {
      pets.espirito.grupo.position.y = 1.38 + Math.sin(anim.t * 3.0) * 0.09;
      pets.espirito.core.rotation.y += dt * 2.5;
      pets.espirito.anel.rotation.x += dt * 2.2;
      pets.espirito.anel.rotation.y += dt * 1.5;
    }
  }

  return { root, classe, atualizar, dispararAcao, setNivel, setFaccao, aplicarCustom, getNivel: () => nivelAtual };
}
