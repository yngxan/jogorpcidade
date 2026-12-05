// Pacote 3D PS1 Dark Fantasy / Wizardcore · Reinos da Muralha
// Skins especiais, Prefeito da Muralha, Pets 3D animados e Armas/Itens — 100% compatível com ps1.js e personagens.js
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1, snapUniform } from './ps1.js';

// ============================================================================
// CATÁLOGOS (prontos para plugar na loja / menu de customização)
// ============================================================================
export const SKINS_CATALOGO = [
  { id: 'esqueleto', nome: 'Esqueleto', subtitulo: 'Ossada Maldita · Aceita Elmo e Chapéu' },
  { id: 'prefeito', nome: 'Prefeito da Muralha', subtitulo: 'Cartola Gótica · Cetro & Pergaminho' },
  { id: 'espectro', nome: 'Espectro Encapuzado', subtitulo: 'Manto Flutuante da Fenda' },
  { id: 'cavaleiro_abissal', nome: 'Cavaleiro Abissal', subtitulo: 'Armadura Negra · Visor em Brasa' },
  { id: 'templario_solaris', nome: 'Templário Solaris', subtitulo: 'Bronze/Ouro · Brasão Solar & Capa' },
  { id: 'boss_lich', nome: '👑 BOSS · Lich Rei da Fenda', subtitulo: 'Dungeon · 2,6× maior · Golpe de Área & Raio Arcano', boss: true },
  { id: 'boss_aranha', nome: '👑 BOSS · Rainha Tecelã do Abismo', subtitulo: 'Dungeon · Mulher-aranha · Abdômen pulsante · Teia & Pisão', boss: true },
];

export const CHAPEUS_CATALOGO = [
  { id: 'nenhum', nome: 'Sem Chapéu' },
  { id: 'mago', nome: 'Chapéu de Mago' },
  { id: 'guerreiro', nome: 'Elmo de Guerreiro' },
];

export const PETS_CATALOGO = [
  { id: 'nenhum', nome: 'Sem Pet' },
  { id: 'corvo', nome: 'Corvo Sombrio' },
  { id: 'lobo', nome: 'Lobo de Guerra' },
  { id: 'espirito', nome: 'Espírito Arcano' },
  { id: 'cranio_flamejante', nome: 'Crânio Flamejante' },
  { id: 'dragaozinho', nome: 'Dragãozinho PS1' },
  { id: 'gato_mago', nome: 'Gato Negro de Mago' },
];

export const ARMAS_CATALOGO = [
  { id: 'nenhuma', nome: 'Sem Arma' },
  { id: 'cajado_caveira', nome: 'Cajado de Caveira', mao: 'direita', tipoAcao: 'magia' },
  { id: 'espada_flamejante', nome: 'Espada Flamejante', mao: 'direita', tipoAcao: 'golpe' },
  { id: 'machado_batalha', nome: 'Machado de Batalha', mao: 'direita', tipoAcao: 'golpe' },
  { id: 'escudo_cla', nome: 'Escudo do Clã', mao: 'esquerda', tipoAcao: 'defesa' },
];

// Paletas de facção coerentes com personagens.js
const PALETAS = {
  umbra: {
    principal: 0x26289e,
    principalEmissive: 0x0d1052,
    cristal: 0x8858e8,
    cristalEmissive: 0x3b1688,
    brilho: 0x4effe0,
    brilhoEmissive: 0x22e8c0,
    fogo: 0x8a52ff,
    fogoClaro: 0x62ffe8,
    metalClaro: 0xc2ccd8,
    ouro: 0xa89258,
    capa: 0x2a248a,
  },
  solaris: {
    principal: 0x8e1e26,
    principalEmissive: 0x3e0b10,
    cristal: 0xc83834,
    cristalEmissive: 0x6e1612,
    brilho: 0xffa634,
    brilhoEmissive: 0xff5a12,
    fogo: 0xff5c14,
    fogoClaro: 0xffdc55,
    metalClaro: 0xd8c6a2,
    ouro: 0xdcb048,
    capa: 0x9c1e24,
  },
  neutro: {
    principal: 0xe8e4dc,
    principalEmissive: 0x28241e,
    cristal: 0xf0c456,
    cristalEmissive: 0xb88218,
    brilho: 0xf0c456,
    brilhoEmissive: 0xb88218,
    fogo: 0xffc844,
    fogoClaro: 0xfff0aa,
    metalClaro: 0xe8e4dc,
    ouro: 0xf0c456,
    capa: 0xe8e4dc,
  },
};

function getPaleta(faccao) {
  if (faccao === 'solaris') return PALETAS.solaris;
  if (faccao === 'neutro') return PALETAS.neutro;
  return PALETAS.umbra;
}

function criarSombra(raio = 0.36) {
  const s = new THREE.Mesh(
    new THREE.CircleGeometry(raio, 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x050408, transparent: true, opacity: 0.58 })
  );
  s.position.y = 0.008;
  return s;
}

// ============================================================================
// EQUIPAMENTOS DE CABEÇA (usáveis no Esqueleto e em personagens.js)
// ============================================================================
export function criarChapeuMago(opts = {}) {
  const faccao = opts.faccao || 'umbra';
  const pal = getPaleta(faccao);
  const g = new THREE.Group();
  g.name = 'chapeu_mago';
  g.position.set(0, 0.11, -0.01);
  g.rotation.x = -0.06;

  const matManto = matPS1(pal.principal, 'manto_arcano', {
    emissive: pal.principalEmissive,
    emissiveIntensity: 0.25,
    doubleSide: true,
  });
  const matFaixa = matPS1(pal.ouro, 'couro');
  const matFivela = matPS1(pal.brilho, 'ruido', {
    semTextura: true,
    emissive: pal.brilhoEmissive,
    emissiveIntensity: 1.1,
  });

  const aba = meshPS1(new THREE.ConeGeometry(0.43, 0.085, 9), matManto, 0.45);
  aba.position.y = 0.01;
  g.add(aba);

  const faixa = meshPS1(new THREE.CylinderGeometry(0.148, 0.168, 0.062, 8), matFaixa, 0.3);
  faixa.position.y = 0.065;
  g.add(faixa);

  const fivela = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.025), matFivela);
  fivela.position.set(0, 0.065, 0.158);
  g.add(fivela);

  const cone1 = meshPS1(new THREE.CylinderGeometry(0.084, 0.148, 0.28, 8), matManto, 0.42);
  cone1.position.y = 0.22;
  g.add(cone1);

  const pontaG = new THREE.Group();
  pontaG.position.set(0, 0.35, 0);
  pontaG.rotation.z = -0.24;
  pontaG.rotation.x = -0.16;
  g.add(pontaG);

  const cone2 = meshPS1(new THREE.ConeGeometry(0.084, 0.29, 7), matManto, 0.42);
  cone2.position.y = 0.135;
  pontaG.add(cone2);

  g.userData.setFaccao = (id) => {
    const p = getPaleta(id);
    matManto.color.setHex(p.principal);
    matManto.emissive.setHex(p.principalEmissive);
    matFaixa.color.setHex(p.ouro);
    matFivela.color.setHex(p.brilho);
    matFivela.emissive.setHex(p.brilhoEmissive);
  };
  return g;
}

export function criarElmoGuerreiro(opts = {}) {
  const faccao = opts.faccao || 'umbra';
  const pal = getPaleta(faccao);
  const g = new THREE.Group();
  g.name = 'elmo_guerreiro';
  g.position.set(0, 0.045, 0);

  const matFerro = matPS1(0x768090, 'metal');
  const matFerroClaro = matPS1(0xb8c3d4, 'metal');
  const matFerroEscuro = matPS1(0x3a404c, 'metal');
  const matDetalhe = matPS1(pal.ouro, 'metal');
  const matPenacho = matPS1(pal.capa, 'manto_arcano', { doubleSide: true });

  // Calota gótica (aberta na frente para mostrar os olhos brilhantes do esqueleto!)
  const calota = meshPS1(new THREE.CylinderGeometry(0.142, 0.162, 0.175, 8), matFerro, 0.32);
  calota.position.y = 0.055;
  g.add(calota);

  const crista = meshPS1(new THREE.ConeGeometry(0.142, 0.12, 8), matFerroClaro, 0.32);
  crista.position.y = 0.20;
  g.add(crista);

  const borda = meshPS1(new THREE.CylinderGeometry(0.168, 0.168, 0.036, 8), matDetalhe, 0.32);
  borda.position.y = -0.022;
  g.add(borda);

  // Nasal central enquadrando os olhos brilhantes
  const nasal = meshPS1(new THREE.BoxGeometry(0.028, 0.125, 0.032), matFerroClaro, 0.24);
  nasal.position.set(0, -0.072, 0.158);
  g.add(nasal);

  // Protetores de bochecha e nuca
  for (const lado of [-1, 1]) {
    const bochecha = meshPS1(new THREE.BoxGeometry(0.034, 0.155, 0.12), matFerroEscuro, 0.3);
    bochecha.position.set(lado * 0.152, -0.088, -0.005);
    bochecha.rotation.z = -lado * 0.08;
    g.add(bochecha);

    // Pequenas asas/chifres laterais estilo PS1 medieval
    const aleta = meshPS1(new THREE.ConeGeometry(0.024, 0.11, 4), matDetalhe, 0.22);
    aleta.position.set(lado * 0.165, 0.10, -0.01);
    aleta.rotation.z = -lado * 0.72;
    g.add(aleta);
  }
  const nuca = meshPS1(new THREE.BoxGeometry(0.24, 0.14, 0.04), matFerroEscuro, 0.3);
  nuca.position.set(0, -0.085, -0.142);
  g.add(nuca);

  // Crista/penacho traseiro curto
  const penacho = meshPS1(new THREE.BoxGeometry(0.042, 0.12, 0.16), matPenacho, 0.28);
  penacho.position.set(0, 0.21, -0.08);
  penacho.rotation.x = -0.35;
  g.add(penacho);

  g.userData.setFaccao = (id) => {
    const p = getPaleta(id);
    matDetalhe.color.setHex(p.ouro);
    matPenacho.color.setHex(p.capa);
  };
  return g;
}

// ============================================================================
// HELPER: Crânio Facetado PS1 (reutilizado na skin Esqueleto, Pet Crânio e Cajado)
// ============================================================================
function construirCranioPS1(opts = {}) {
  const escala = opts.escala ?? 1;
  const corOlho = opts.corOlho ?? 0x4effe0;
  const corOlhoEmissive = opts.corOlhoEmissive ?? 0x22ffd8;
  const comLuz = opts.comLuz ?? true;

  const matOsso = opts.matOsso || matPS1(0xdad0b8, 'pedra');
  const matOssoClaro = opts.matOssoClaro || matPS1(0xeee5cf, 'pele');
  const matOssoSombra = opts.matOssoSombra || matPS1(0xa49980, 'pedra');
  const matOrbita = matPS1(0x06040a, 'ruido', { semTextura: true });
  const matOlho = matPS1(corOlho, 'ruido', {
    semTextura: true,
    emissive: corOlhoEmissive,
    emissiveIntensity: 2.2,
  });

  const grupo = new THREE.Group();
  grupo.scale.setScalar(escala);

  // Calota craniana facetada (silhueta icônica PS1)
  const calota = meshPS1(new THREE.DodecahedronGeometry(0.145, 0), matOsso, 0.34);
  calota.scale.set(0.95, 0.98, 1.06);
  calota.position.set(0, 0.042, -0.012);
  grupo.add(calota);

  // Testa / arcada supraciliar saliente (dá expressão feroz e funda as órbitas!)
  const testa = meshPS1(new THREE.BoxGeometry(0.225, 0.042, 0.075), matOssoClaro, 0.28);
  testa.position.set(0, 0.064, 0.105);
  grupo.add(testa);

  // Ponte nasal
  const ponte = meshPS1(new THREE.BoxGeometry(0.032, 0.068, 0.048), matOssoClaro, 0.22);
  ponte.position.set(0, 0.015, 0.122);
  grupo.add(ponte);

  // Maçãs do rosto (zigomáticos) e têmporas cavadas
  for (const lado of [-1, 1]) {
    const zigoma = meshPS1(new THREE.BoxGeometry(0.068, 0.048, 0.095), matOssoClaro, 0.26);
    zigoma.position.set(lado * 0.095, -0.022, 0.086);
    zigoma.rotation.y = lado * 0.24;
    grupo.add(zigoma);

    const arcoLat = meshPS1(new THREE.BoxGeometry(0.028, 0.034, 0.11), matOssoSombra, 0.25);
    arcoLat.position.set(lado * 0.122, -0.018, 0.015);
    grupo.add(arcoLat);

    // Órbita funda negra
    const orbita = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.048, 0.042), matOrbita);
    orbita.position.set(lado * 0.052, 0.022, 0.114);
    orbita.rotation.z = -lado * 0.12;
    grupo.add(orbita);

    // Olho brilhante dentro da órbita
    const brilho = new THREE.Mesh(new THREE.OctahedronGeometry(0.020, 0), matOlho);
    brilho.scale.set(1.1, 0.85, 0.7);
    brilho.position.set(lado * 0.052, 0.021, 0.130);
    grupo.add(brilho);
  }

  // Cavidade nasal triangular invertida
  const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.044, 3), matOrbita);
  nariz.position.set(0, -0.026, 0.134);
  grupo.add(nariz);

  // Maxilar superior + dentes superiores visíveis
  const maxilar = meshPS1(new THREE.BoxGeometry(0.145, 0.036, 0.095), matOsso, 0.26);
  maxilar.position.set(0, -0.056, 0.088);
  grupo.add(maxilar);

  for (let i = -2; i <= 2; i++) {
    const dente = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.016), matOssoClaro);
    dente.position.set(i * 0.025, -0.080, 0.128 - Math.abs(i) * 0.005);
    grupo.add(dente);
  }

  // Interior escuro da boca (para quando a mandíbula abre!)
  const bocaFundo = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.055, 0.07), matOrbita);
  bocaFundo.position.set(0, -0.082, 0.075);
  grupo.add(bocaFundo);

  // Mandíbula articulada!
  const mandibula = new THREE.Group();
  mandibula.position.set(0, -0.058, 0.025);
  grupo.add(mandibula);

  const queixo = meshPS1(new THREE.BoxGeometry(0.132, 0.038, 0.092), matOsso, 0.26);
  queixo.position.set(0, -0.058, 0.068);
  mandibula.add(queixo);

  for (const lado of [-1, 1]) {
    const ramo = meshPS1(new THREE.BoxGeometry(0.024, 0.072, 0.042), matOssoSombra, 0.24);
    ramo.position.set(lado * 0.068, -0.028, 0.026);
    ramo.rotation.x = 0.22;
    mandibula.add(ramo);
  }
  for (let i = -1.5; i <= 1.5; i += 1) {
    const dInf = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.020, 0.015), matOssoClaro);
    dInf.position.set(i * 0.027, -0.036, 0.105 - Math.abs(i) * 0.004);
    mandibula.add(dInf);
  }

  let luzOlhos = null;
  if (comLuz) {
    luzOlhos = new THREE.PointLight(corOlho, 0.95, 1.8, 1.8);
    luzOlhos.position.set(0, 0.02, 0.19);
    grupo.add(luzOlhos);
  }

  function setCorOlhos(corHex, emissiveHex) {
    matOlho.color.setHex(corHex);
    matOlho.emissive.setHex(emissiveHex ?? corHex);
    if (luzOlhos) luzOlhos.color.setHex(corHex);
  }

  return { grupo, mandibula, matOlho, luzOlhos, setCorOlhos };
}

// ============================================================================
// HELPER: Gerenciador de slots de armas/escudos nas skins
// ============================================================================
function criarControleEquipamento(maoD, maoE) {
  let armaD = null;
  let armaE = null;

  function setArma(armaObj) {
    if (armaD && armaD.root.parent) armaD.root.parent.remove(armaD.root);
    armaD = armaObj || null;
    if (armaD) maoD.add(armaD.root);
  }

  function setEscudo(escudoObj) {
    if (armaE && armaE.root.parent) armaE.root.parent.remove(armaE.root);
    armaE = escudoObj || null;
    if (armaE) maoE.add(armaE.root);
  }

  function atualizarArmas(dt, t, atacando) {
    if (armaD && armaD.atualizar) armaD.atualizar(dt, t, atacando);
    if (armaE && armaE.atualizar) armaE.atualizar(dt, t, atacando);
  }

  function setFaccaoArmas(id) {
    if (armaD && armaD.setFaccao) armaD.setFaccao(id);
    if (armaE && armaE.setFaccao) armaE.setFaccao(id);
  }

  return {
    setArma,
    setEscudo,
    atualizarArmas,
    setFaccaoArmas,
    getArma: () => armaD,
    getEscudo: () => armaE,
  };
}

// ============================================================================
// SKIN 1 (PRIORIDADE MÁXIMA): ESQUELETO PS1 DARK FANTASY
// ============================================================================
export function criarSkinEsqueleto(opts = {}) {
  const root = new THREE.Group();
  root.name = 'skin_esqueleto';

  const matOsso = matPS1(0xdad0b8, 'pedra');
  const matOssoClaro = matPS1(0xeee6d0, 'pele');
  const matOssoSombra = matPS1(0x9e937a, 'pedra');
  const matFerroVelho = matPS1(0x464854, 'metal');
  const matTrapo = matPS1(0x3a2634, 'manto_arcano', { doubleSide: true });

  root.add(criarSombra(0.34));

  const raiz = new THREE.Group();
  raiz.position.set(0, 0.86, 0);
  root.add(raiz);

  // --- BACIA ÓSSEA (PÉLVIS) ---
  const sacro = meshPS1(new THREE.CylinderGeometry(0.055, 0.036, 0.14, 5), matOssoSombra, 0.26);
  sacro.position.set(0, 0.01, -0.025);
  raiz.add(sacro);

  const pubis = meshPS1(new THREE.BoxGeometry(0.14, 0.055, 0.065), matOsso, 0.25);
  pubis.position.set(0, -0.045, 0.035);
  raiz.add(pubis);

  for (const lado of [-1, 1]) {
    const ilio = meshPS1(new THREE.BoxGeometry(0.085, 0.125, 0.115), matOsso, 0.28);
    ilio.position.set(lado * 0.115, 0.025, 0.0);
    ilio.rotation.z = -lado * 0.34;
    ilio.rotation.y = lado * 0.25;
    raiz.add(ilio);

    const anel = meshPS1(new THREE.BoxGeometry(0.045, 0.055, 0.042), matOssoSombra, 0.22);
    anel.position.set(lado * 0.092, -0.052, 0.022);
    raiz.add(anel);
  }

  // Cinto rasgado leve (não cobre os ossos, dá contraste medieval!)
  const fivelaCinto = meshPS1(new THREE.BoxGeometry(0.062, 0.052, 0.032), matFerroVelho, 0.22);
  fivelaCinto.position.set(0, 0.048, 0.072);
  raiz.add(fivelaCinto);
  const trapoFrente = meshPS1(new THREE.BoxGeometry(0.11, 0.23, 0.022), matTrapo, 0.32);
  trapoFrente.position.set(0, -0.085, 0.078);
  trapoFrente.rotation.x = -0.08;
  raiz.add(trapoFrente);

  // --- TRONCO: COLUNA VERTEBRAL + CAIXA TORÁCICA ABERTA COM COSTELAS ---
  const tronco = new THREE.Group();
  tronco.position.set(0, 0.08, 0);
  raiz.add(tronco);

  // Coluna vertebral (7 vértebras com espinhos dorsais)
  for (let i = 0; i < 7; i++) {
    const y = 0.02 + i * 0.068;
    const zCurva = Math.sin((i / 6) * Math.PI) * -0.025 - 0.028;
    const vert = meshPS1(new THREE.CylinderGeometry(0.038, 0.042, 0.048, 6), matOssoSombra, 0.24);
    vert.position.set(0, y, zCurva);
    tronco.add(vert);

    // Apófise espinhosa atrás (leitura absurda no 360°)
    const esp = meshPS1(new THREE.ConeGeometry(0.018, 0.052, 4), matOsso, 0.2);
    esp.rotation.x = -Math.PI * 0.6;
    esp.position.set(0, y - 0.008, zCurva - 0.042);
    tronco.add(esp);
  }

  // Esterno na frente do peito
  const esterno = meshPS1(new THREE.BoxGeometry(0.062, 0.255, 0.034), matOssoClaro, 0.26);
  esterno.position.set(0, 0.305, 0.112);
  esterno.rotation.x = 0.08;
  tronco.add(esterno);

  // 4 Pares de costelas arqueadas formando uma caixa torácica VAZADA real!
  const costelasCfg = [
    { y: 0.40, larg: 0.175, prof: 0.115, fecha: true },
    { y: 0.335, larg: 0.195, prof: 0.125, fecha: true },
    { y: 0.270, larg: 0.185, prof: 0.118, fecha: true },
    { y: 0.205, larg: 0.155, prof: 0.098, fecha: false }, // costela flutuante
  ];

  for (const cfg of costelasCfg) {
    for (const lado of [-1, 1]) {
      // Segmento traseiro (da coluna pra fora)
      const cTras = meshPS1(new THREE.BoxGeometry(cfg.larg * 0.62, 0.024, 0.024), matOsso, 0.24);
      cTras.position.set(lado * cfg.larg * 0.42, cfg.y, -0.042);
      cTras.rotation.y = -lado * 0.38;
      cTras.rotation.z = -lado * 0.08;
      tronco.add(cTras);

      // Segmento lateral (curva de fora para frente)
      const cLat = meshPS1(new THREE.BoxGeometry(0.024, 0.024, cfg.prof * 1.15), matOssoClaro, 0.24);
      cLat.position.set(lado * cfg.larg * 0.86, cfg.y - 0.008, 0.022);
      cLat.rotation.y = lado * 0.18;
      tronco.add(cLat);

      // Segmento frontal ligando ao esterno
      if (cfg.fecha) {
        const cFrente = meshPS1(new THREE.BoxGeometry(cfg.larg * 0.68, 0.022, 0.022), matOssoClaro, 0.24);
        cFrente.position.set(lado * cfg.larg * 0.46, cfg.y - 0.012, 0.096);
        cFrente.rotation.y = lado * 0.34;
        cFrente.rotation.z = lado * 0.06;
        tronco.add(cFrente);
      }
    }
  }

  // Clavículas e escápulas (dão a silhueta larga nos ombros!)
  for (const lado of [-1, 1]) {
    const clav = meshPS1(new THREE.CylinderGeometry(0.017, 0.019, 0.21, 5), matOssoClaro, 0.24);
    clav.rotation.z = Math.PI / 2 - lado * 0.12;
    clav.rotation.y = -lado * 0.22;
    clav.position.set(lado * 0.115, 0.445, 0.068);
    tronco.add(clav);

    const escap = meshPS1(new THREE.BoxGeometry(0.095, 0.145, 0.026), matOssoSombra, 0.26);
    escap.position.set(lado * 0.105, 0.365, -0.082);
    escap.rotation.y = -lado * 0.24;
    escap.rotation.z = lado * 0.12;
    tronco.add(escap);
  }

  // --- PESCOÇO VERTEBRAL + CRÂNIO FACETADO ---
  const pescoco = new THREE.Group();
  pescoco.position.set(0, 0.48, 0);
  tronco.add(pescoco);

  for (let i = 0; i < 3; i++) {
    const vC = meshPS1(new THREE.CylinderGeometry(0.032, 0.036, 0.036, 6), matOssoSombra, 0.22);
    vC.position.set(0, 0.015 + i * 0.044, -0.01);
    pescoco.add(vC);
  }

  const cabecaGrupo = new THREE.Group();
  cabecaGrupo.position.set(0, 0.225, 0.005);
  pescoco.add(cabecaGrupo);

  const cranio = construirCranioPS1({
    escala: 1.0,
    matOsso,
    matOssoClaro,
    matOssoSombra,
    corOlho: 0x4effe0,
    corOlhoEmissive: 0x22ffd8,
    comLuz: true,
  });
  cabecaGrupo.add(cranio.grupo);

  // --- CHAPÉU DE MAGO & ELMO DE GUERREIRO VESTÍVEIS POR CIMA DO CRÂNIO ---
  const chapeuMago = criarChapeuMago({ faccao: opts.faccao || 'umbra' });
  const elmoGuerreiro = criarElmoGuerreiro({ faccao: opts.faccao || 'umbra' });
  chapeuMago.visible = false;
  elmoGuerreiro.visible = false;
  cabecaGrupo.add(chapeuMago, elmoGuerreiro);

  let chapeuAtual = 'nenhum';
  function setChapeu(tipo = 'nenhum') {
    chapeuAtual = tipo;
    chapeuMago.visible = tipo === 'mago';
    elmoGuerreiro.visible = tipo === 'guerreiro';
  }
  if (opts.chapeu) setChapeu(opts.chapeu);

  // --- BRAÇOS ÓSSEOS (úmero + cotovelo + rádio/ulna + mão em garra) ---
  function criarBracoOsseo(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.225, 0.42, 0);
    tronco.add(ombro);

    const juntaOmbro = meshPS1(new THREE.OctahedronGeometry(0.044, 0), matOssoClaro, 0.24);
    juntaOmbro.position.set(lado * 0.012, -0.015, 0);
    ombro.add(juntaOmbro);

    const umero = meshPS1(new THREE.CylinderGeometry(0.022, 0.019, 0.23, 5), matOsso, 0.25);
    umero.position.set(lado * 0.022, -0.135, 0);
    ombro.add(umero);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(lado * 0.024, -0.26, 0);
    ombro.add(cotovelo);

    const juntaCot = meshPS1(new THREE.OctahedronGeometry(0.034, 0), matOssoSombra, 0.22);
    cotovelo.add(juntaCot);

    // Dois ossos fininhos paralelos no antebraço (rádio e ulna!)
    const radio = meshPS1(new THREE.CylinderGeometry(0.013, 0.012, 0.24, 5), matOsso, 0.22);
    radio.position.set(0.012, -0.125, 0.008);
    const ulna = meshPS1(new THREE.CylinderGeometry(0.013, 0.011, 0.24, 5), matOssoSombra, 0.22);
    ulna.position.set(-0.012, -0.125, -0.008);
    cotovelo.add(radio, ulna);

    const mao = new THREE.Group();
    mao.position.set(0, -0.26, 0);
    cotovelo.add(mao);

    const palma = meshPS1(new THREE.BoxGeometry(0.056, 0.062, 0.036), matOssoClaro, 0.22);
    mao.add(palma);
    for (const dx of [-0.02, 0, 0.02]) {
      const dedo = meshPS1(new THREE.BoxGeometry(0.012, 0.055, 0.014), matOsso, 0.2);
      dedo.position.set(dx, -0.048, 0.012);
      dedo.rotation.x = 0.25;
      mao.add(dedo);
    }

    return { ombro, cotovelo, mao };
  }

  const bracoE = criarBracoOsseo(-1);
  const bracoD = criarBracoOsseo(1);

  // --- PERNAS ÓSSEAS (fêmur + patela + tíbia/fíbula + pé esquelético) ---
  function criarPernaOssea(lado) {
    const quad = new THREE.Group();
    quad.position.set(lado * 0.105, -0.07, 0);
    raiz.add(quad);

    const cabFemur = meshPS1(new THREE.OctahedronGeometry(0.040, 0), matOssoSombra, 0.24);
    quad.add(cabFemur);

    const femur = meshPS1(new THREE.CylinderGeometry(0.028, 0.023, 0.36, 5), matOsso, 0.26);
    femur.position.y = -0.19;
    quad.add(femur);

    const joelho = new THREE.Group();
    joelho.position.set(0, -0.38, 0);
    quad.add(joelho);

    const patela = meshPS1(new THREE.OctahedronGeometry(0.038, 0), matOssoClaro, 0.24);
    patela.position.set(0, 0, 0.016);
    joelho.add(patela);

    const tibia = meshPS1(new THREE.CylinderGeometry(0.022, 0.018, 0.34, 5), matOsso, 0.25);
    tibia.position.set(lado * -0.008, -0.17, 0.004);
    const fibula = meshPS1(new THREE.CylinderGeometry(0.012, 0.011, 0.32, 4), matOssoSombra, 0.22);
    fibula.position.set(lado * 0.018, -0.17, -0.008);
    joelho.add(tibia, fibula);

    // Tornozelo + pé esquelético
    const calcanhar = meshPS1(new THREE.BoxGeometry(0.068, 0.056, 0.088), matOssoSombra, 0.24);
    calcanhar.position.set(0, -0.365, -0.01);
    joelho.add(calcanhar);

    for (const dx of [-0.024, 0, 0.024]) {
      const metatarso = meshPS1(new THREE.BoxGeometry(0.016, 0.026, 0.125), matOssoClaro, 0.22);
      metatarso.position.set(dx, -0.385, 0.065);
      joelho.add(metatarso);
    }

    return { quad, joelho };
  }

  const pernaE = criarPernaOssea(-1);
  const pernaD = criarPernaOssea(1);

  const equip = criarControleEquipamento(bracoD.mao, bracoE.mao);
  let modoOlhos = opts.corOlhos || 'ciano';

  function setCorOlhos(modo) {
    modoOlhos = modo;
    if (modo === 'fogo') {
      cranio.setCorOlhos(0xff8c1a, 0xff4500);
    } else if (modo === 'roxo') {
      cranio.setCorOlhos(0xd855ff, 0x9018ff);
    } else {
      cranio.setCorOlhos(0x4effe0, 0x22ffd8);
    }
  }
  setCorOlhos(modoOlhos);

  function setFaccao(id) {
    const pal = getPaleta(id);
    matTrapo.color.setHex(id === 'solaris' ? 0x5c181e : 0x2b1d4a);
    chapeuMago.userData.setFaccao(id);
    elmoGuerreiro.userData.setFaccao(id);
    equip.setFaccaoArmas(id);
    if (id === 'solaris') setCorOlhos('fogo');
    else setCorOlhos('ciano');
  }

  const anim = { t: Math.random() * 10, acaoT: 0 };
  function dispararAcao() {
    anim.acaoT = 0.72;
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;
    const resp = Math.sin(t * 2.5);

    raiz.position.y = 0.86 + (andando ? Math.abs(Math.sin(t * 8.2)) * 0.048 : resp * 0.010);
    tronco.rotation.x = andando ? 0.09 : resp * 0.022;

    // Cabeça com leve inclinação curiosa/sinistra + mandíbula mexendo
    cabecaGrupo.rotation.y = Math.sin(t * 0.9) * 0.09;
    cabecaGrupo.rotation.z = Math.sin(t * 1.45) * 0.035;
    cranio.mandibula.rotation.x = 0.04 + Math.max(0, Math.sin(t * 2.1)) * 0.09;

    // Pulso nos olhos brilhantes
    const pulso = 2.0 + Math.sin(t * 5.2) * 0.45;
    cranio.matOlho.emissiveIntensity = pulso;
    if (cranio.luzOlhos) cranio.luzOlhos.intensity = 0.85 + Math.sin(t * 5.2) * 0.25;

    if (andando) {
      const s = Math.sin(t * 8.2);
      pernaE.quad.rotation.x = s * 0.56;
      pernaD.quad.rotation.x = -s * 0.56;
      pernaE.joelho.rotation.x = Math.max(0, -s * 0.48);
      pernaD.joelho.rotation.x = Math.max(0, s * 0.48);
      bracoE.ombro.rotation.x = -s * 0.44;
      bracoE.cotovelo.rotation.x = -0.24;
      bracoD.ombro.rotation.x = -0.22 + s * 0.34;
      bracoD.cotovelo.rotation.x = -0.36;
    } else {
      pernaE.quad.rotation.x *= 0.85;
      pernaD.quad.rotation.x *= 0.85;
      pernaE.joelho.rotation.x *= 0.85;
      pernaD.joelho.rotation.x *= 0.85;
      bracoE.ombro.rotation.x = resp * 0.04;
      bracoE.ombro.rotation.z = 0.08;
      bracoE.cotovelo.rotation.x = equip.getEscudo() ? -0.62 : -0.22;
      bracoD.ombro.rotation.x = -0.24 - resp * 0.04;
      bracoD.ombro.rotation.z = -0.08;
      bracoD.cotovelo.rotation.x = -0.38;
    }

    const atacando = anim.acaoT > 0;
    if (atacando) {
      anim.acaoT = Math.max(0, anim.acaoT - dt);
      const p = 1 - anim.acaoT / 0.72;
      const arco = Math.sin(p * Math.PI);
      const modoMagia = chapeuAtual === 'mago' || (equip.getArma() && equip.getArma().id === 'cajado_caveira');

      // Mandíbula abre num grito macabro durante o ataque!
      cranio.mandibula.rotation.x = 0.08 + arco * 0.42;
      cranio.matOlho.emissiveIntensity = 2.4 + arco * 2.2;
      if (cranio.luzOlhos) cranio.luzOlhos.intensity = 1.0 + arco * 2.4;

      if (modoMagia) {
        bracoD.ombro.rotation.x = -0.25 - arco * 1.45;
        bracoD.cotovelo.rotation.x = -0.35 + arco * 0.25;
        bracoE.ombro.rotation.x = -arco * 0.75;
        tronco.rotation.y = -arco * 0.18;
      } else {
        bracoD.ombro.rotation.x = -0.22 - Math.sin(p * Math.PI * 1.45) * 1.5;
        bracoD.ombro.rotation.z = -0.10 - arco * 0.28;
        bracoD.cotovelo.rotation.x = -0.35 + arco * 0.28;
        tronco.rotation.y = -arco * 0.36;
      }
    } else {
      tronco.rotation.y *= 0.85;
    }

    equip.atualizarArmas(dt, t, atacando);
  }

  return {
    root,
    id: 'esqueleto',
    slots: { cabeca: cabecaGrupo, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAcao,
    setFaccao,
    setChapeu,
    setCorOlhos,
    setArma: equip.setArma,
    setEscudo: equip.setEscudo,
    getChapeu: () => chapeuAtual,
  };
}

// ============================================================================
// SKIN 2: ESPECTRO ENCAPUZADO (Wraith Flutuante com Manto Rasgado & Fumaça)
// ============================================================================
export function criarSkinEspectro(opts = {}) {
  const root = new THREE.Group();
  root.name = 'skin_espectro';

  const pal = getPaleta(opts.faccao || 'umbra');

  const matManto = matPS1(0x14121e, 'manto_arcano', { doubleSide: true });
  const matMantoBorda = matPS1(0x282144, 'manto_arcano', {
    emissive: 0x100a28,
    emissiveIntensity: 0.35,
    doubleSide: true,
  });
  const matVazio = matPS1(0x030206, 'ruido', { semTextura: true });
  const matOlho = matPS1(pal.brilho, 'ruido', {
    semTextura: true,
    emissive: pal.brilhoEmissive,
    emissiveIntensity: 2.5,
  });
  const matCorrente = matPS1(0x4b4e5c, 'metal');
  const matGarra = matPS1(0x64788c, 'cristal_armadura', {
    emissive: pal.brilhoEmissive,
    emissiveIntensity: 0.45,
  });

  // Poça de sombra pulsante embaixo (ele flutua acima!)
  const sombra = criarSombra(0.42);
  root.add(sombra);

  // Partículas sombrias flutuando embaixo do manto
  const fumacaGrupo = new THREE.Group();
  root.add(fumacaGrupo);
  const matFumacaEsc = new THREE.MeshBasicMaterial({ color: 0x120d1f });
  const matFumacaBrilho = new THREE.MeshBasicMaterial({ color: pal.brilho });
  const particulas = [];
  for (let i = 0; i < 14; i++) {
    const brilhante = i % 3 === 0;
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(brilhante ? 0.032 : 0.058, 0),
      brilhante ? matFumacaBrilho : matFumacaEsc
    );
    fumacaGrupo.add(m);
    particulas.push({
      mesh: m,
      ang: (i / 14) * Math.PI * 2,
      raio: 0.14 + (i % 4) * 0.075,
      fase: i * 0.55,
      vel: 0.55 + (i % 3) * 0.25,
    });
  }

  const luzBase = new THREE.PointLight(pal.brilho, 1.2, 2.2, 1.6);
  luzBase.position.set(0, 0.35, 0);
  root.add(luzBase);

  // Corpo flutuante
  const raiz = new THREE.Group();
  raiz.position.set(0, 0.96, 0);
  root.add(raiz);

  const tronco = new THREE.Group();
  tronco.position.set(0, 0.06, 0);
  raiz.add(tronco);

  // Torso do manto + capa sobre os ombros
  const torsoManto = meshPS1(new THREE.CylinderGeometry(0.23, 0.18, 0.50, 7), matManto, 0.42);
  torsoManto.scale.set(1.08, 1, 0.78);
  torsoManto.position.y = 0.24;
  tronco.add(torsoManto);

  const xale = meshPS1(new THREE.ConeGeometry(0.36, 0.26, 7), matMantoBorda, 0.42);
  xale.position.y = 0.41;
  tronco.add(xale);

  // Cinto de correntes/faixa
  const cinto = meshPS1(new THREE.CylinderGeometry(0.20, 0.20, 0.07, 7), matCorrente, 0.28);
  cinto.position.y = 0.02;
  raiz.add(cinto);

  // Saia do manto + 8 tiras rasgadas ondulantes (flutuam sem pernas!)
  const saiaBase = meshPS1(new THREE.CylinderGeometry(0.20, 0.34, 0.52, 8), matManto, 0.48);
  saiaBase.position.y = -0.26;
  raiz.add(saiaBase);

  const tiras = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const pivo = new THREE.Group();
    pivo.position.set(Math.cos(ang) * 0.27, -0.46, Math.sin(ang) * 0.24);
    pivo.rotation.y = -ang + Math.PI / 2;
    const h = 0.28 + (i % 3) * 0.09;
    const tira = meshPS1(
      new THREE.ConeGeometry(0.085, h, 3),
      i % 2 === 0 ? matManto : matMantoBorda,
      0.34
    );
    tira.rotation.x = Math.PI;
    tira.position.y = -h * 0.45;
    pivo.add(tira);
    raiz.add(pivo);
    tiras.push({ pivo, fase: i * 0.85, baseRot: 0.14 });
  }

  // --- CAPUZ VAZIO COM 2 OLHOS BRILHANTES ---
  const cabecaGrupo = new THREE.Group();
  cabecaGrupo.position.set(0, 0.66, 0.01);
  tronco.add(cabecaGrupo);

  // Interior totalmente negro do capuz
  const rostoVazio = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.24, 7), matVazio);
  rostoVazio.position.set(0, 0.0, -0.01);
  cabecaGrupo.add(rostoVazio);

  // Estrutura externa do capuz profundo + ponta caída atrás
  const capuzCorpo = meshPS1(new THREE.CylinderGeometry(0.165, 0.205, 0.30, 7, 1, true), matManto, 0.38);
  capuzCorpo.position.set(0, 0.02, -0.015);
  cabecaGrupo.add(capuzCorpo);

  const capuzTopo = meshPS1(new THREE.ConeGeometry(0.185, 0.24, 7), matManto, 0.38);
  capuzTopo.position.set(0, 0.22, -0.04);
  capuzTopo.rotation.x = -0.38;
  cabecaGrupo.add(capuzTopo);

  const capuzPonta = meshPS1(new THREE.ConeGeometry(0.09, 0.28, 5), matMantoBorda, 0.34);
  capuzPonta.position.set(0, 0.16, -0.22);
  capuzPonta.rotation.x = -1.25;
  cabecaGrupo.add(capuzPonta);

  // Aba frontal projetada do capuz (esconde o rosto na sombra!)
  const abaCapuz = meshPS1(new THREE.BoxGeometry(0.24, 0.05, 0.12), matMantoBorda, 0.3);
  abaCapuz.position.set(0, 0.135, 0.125);
  abaCapuz.rotation.x = 0.24;
  cabecaGrupo.add(abaCapuz);

  // 2 Olhos brilhantes em fenda dentro do vazio negro
  const olhos = [];
  for (const lado of [-1, 1]) {
    const olho = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), matOlho);
    olho.scale.set(1.45, 0.62, 0.5);
    olho.position.set(lado * 0.052, 0.025, 0.118);
    olho.rotation.z = -lado * 0.24;
    cabecaGrupo.add(olho);
    olhos.push(olho);
  }
  const luzOlhos = new THREE.PointLight(pal.brilho, 0.9, 1.5, 1.6);
  luzOlhos.position.set(0, 0.02, 0.18);
  cabecaGrupo.add(luzOlhos);

  // --- BRAÇOS COM MANGAS LARGAS RASGADAS + MÃOS FANTASMAGÓRICAS ---
  function criarBracoEspectro(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.23, 0.42, 0);
    tronco.add(ombro);

    const mangaSup = meshPS1(new THREE.CylinderGeometry(0.095, 0.11, 0.28, 6), matManto, 0.4);
    mangaSup.position.set(lado * 0.02, -0.11, 0);
    ombro.add(mangaSup);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(lado * 0.025, -0.26, 0);
    ombro.add(cotovelo);

    const mangaInf = meshPS1(new THREE.CylinderGeometry(0.095, 0.165, 0.27, 6), matMantoBorda, 0.4);
    mangaInf.position.y = -0.12;
    cotovelo.add(mangaInf);

    const mao = new THREE.Group();
    mao.position.set(0, -0.26, 0);
    cotovelo.add(mao);

    // Mão espectral com garras longas
    const palma = meshPS1(new THREE.BoxGeometry(0.055, 0.068, 0.04), matGarra, 0.24);
    mao.add(palma);
    for (const dx of [-0.022, 0, 0.022]) {
      const garra = meshPS1(new THREE.ConeGeometry(0.010, 0.075, 4), matGarra, 0.2);
      garra.rotation.x = Math.PI + 0.2;
      garra.position.set(dx, -0.06, 0.012);
      mao.add(garra);
    }

    return { ombro, cotovelo, mao };
  }

  const bracoE = criarBracoEspectro(-1);
  const bracoD = criarBracoEspectro(1);
  const equip = criarControleEquipamento(bracoD.mao, bracoE.mao);

  function setCorOlhos(modo) {
    const hex = modo === 'fogo' ? 0xff8c1a : modo === 'roxo' ? 0xd855ff : 0x4effe0;
    const emi = modo === 'fogo' ? 0xff4500 : modo === 'roxo' ? 0x9018ff : 0x22ffd8;
    matOlho.color.setHex(hex);
    matOlho.emissive.setHex(emi);
    matGarra.emissive.setHex(emi);
    matFumacaBrilho.color.setHex(hex);
    luzOlhos.color.setHex(hex);
    luzBase.color.setHex(hex);
  }

  function setFaccao(id) {
    const p = getPaleta(id);
    matMantoBorda.color.setHex(id === 'solaris' ? 0x4a1218 : 0x282144);
    matMantoBorda.emissive.setHex(id === 'solaris' ? 0x24060a : 0x100a28);
    setCorOlhos(id === 'solaris' ? 'fogo' : 'ciano');
    equip.setFaccaoArmas(id);
  }

  const anim = { t: Math.random() * 10, acaoT: 0 };
  function dispararAcao() {
    anim.acaoT = 0.78;
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;

    // Levitação sobrenatural contínua
    const flutua = Math.sin(t * 2.4) * 0.075;
    raiz.position.y = 0.96 + flutua;
    sombra.scale.setScalar(0.92 - flutua * 1.1);

    tronco.rotation.x = andando ? 0.24 : 0.05 + Math.sin(t * 1.7) * 0.04;
    cabecaGrupo.rotation.y = Math.sin(t * 0.8) * 0.08;

    // Ondulação das tiras do manto
    const velTira = andando ? 7.5 : 3.2;
    for (const tr of tiras) {
      tr.pivo.rotation.x = tr.baseRot + (andando ? 0.22 : 0) + Math.sin(t * velTira + tr.fase) * 0.18;
    }

    // Fumaça sombria subindo em espiral
    const atacando = anim.acaoT > 0;
    const boost = atacando ? 1.55 : 1.0;
    for (const p of particulas) {
      const a = p.ang + t * p.vel * boost;
      const h = ((t * 0.42 * p.vel + p.fase) % 0.85);
      const r = p.raio * (1 + h * 0.45) * (atacando ? 1.25 : 1);
      p.mesh.position.set(Math.cos(a) * r, 0.08 + h, Math.sin(a) * r);
      p.mesh.rotation.y += dt * 2.2;
      p.mesh.scale.setScalar(1.1 - h * 0.95);
    }

    bracoE.ombro.rotation.x = -0.18 + Math.sin(t * 2.2) * 0.08;
    bracoE.ombro.rotation.z = 0.14;
    bracoE.cotovelo.rotation.x = equip.getEscudo() ? -0.65 : -0.35;
    bracoD.ombro.rotation.x = -0.28 - Math.sin(t * 2.2) * 0.08;
    bracoD.ombro.rotation.z = -0.14;
    bracoD.cotovelo.rotation.x = -0.42;

    if (atacando) {
      anim.acaoT = Math.max(0, anim.acaoT - dt);
      const p = 1 - anim.acaoT / 0.78;
      const arco = Math.sin(p * Math.PI);
      raiz.position.z = arco * 0.24;
      tronco.rotation.x = 0.18 + arco * 0.22;
      bracoD.ombro.rotation.x = -0.35 - arco * 1.45;
      bracoE.ombro.rotation.x = -0.25 - arco * 1.05;
      matOlho.emissiveIntensity = 2.6 + arco * 2.5;
      luzOlhos.intensity = 1.0 + arco * 2.5;
    } else {
      raiz.position.z *= 0.86;
      matOlho.emissiveIntensity = 2.2 + Math.sin(t * 4.5) * 0.4;
      luzOlhos.intensity = 0.85 + Math.sin(t * 4.5) * 0.2;
    }

    equip.atualizarArmas(dt, t, atacando);
  }

  return {
    root,
    id: 'espectro',
    slots: { cabeca: cabecaGrupo, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAcao,
    setFaccao,
    setCorOlhos,
    setChapeu: () => {},
    setArma: equip.setArma,
    setEscudo: equip.setEscudo,
  };
}

// ============================================================================
// SKIN 3: CAVALEIRO ABISSAL (Armadura Negra Pesada, Chifres, Espinhos & Brasa)
// ============================================================================
export function criarSkinCavaleiroAbissal(opts = {}) {
  const root = new THREE.Group();
  root.name = 'skin_cavaleiro_abissal';

  const matAcoNegro = matPS1(0x1f212c, 'metal');
  const matAcoGrafite = matPS1(0x3b4052, 'metal');
  const matAcoFrio = matPS1(0x5c647a, 'metal');
  const matBrasa = matPS1(0xff5218, 'ruido', {
    semTextura: true,
    emissive: 0xff3000,
    emissiveIntensity: 2.3,
  });
  const matCapa = matPS1(0x281018, 'manto_arcano', { doubleSide: true });

  root.add(criarSombra(0.42));

  const raiz = new THREE.Group();
  raiz.position.set(0, 0.86, 0);
  root.add(raiz);

  // Cintura blindada + saiote de placas (tassets)
  const cintura = meshPS1(new THREE.CylinderGeometry(0.21, 0.23, 0.20, 6), matAcoGrafite, 0.36);
  cintura.scale.set(1.08, 1, 0.78);
  raiz.add(cintura);

  for (const lado of [-1, 1]) {
    const tasset = meshPS1(new THREE.BoxGeometry(0.14, 0.24, 0.14), matAcoNegro, 0.32);
    tasset.position.set(lado * 0.145, -0.14, 0.03);
    tasset.rotation.z = -lado * 0.12;
    raiz.add(tasset);
  }

  const tronco = new THREE.Group();
  tronco.position.set(0, 0.08, 0);
  raiz.add(tronco);

  // Peitoral angular pesado + fenda de brasa no peito
  const peitoral = meshPS1(new THREE.CylinderGeometry(0.275, 0.205, 0.54, 6), matAcoNegro, 0.42);
  peitoral.scale.set(1.12, 1, 0.78);
  peitoral.position.y = 0.26;
  tronco.add(peitoral);

  const cristaPeito = meshPS1(new THREE.BoxGeometry(0.16, 0.32, 0.07), matAcoGrafite, 0.3);
  cristaPeito.position.set(0, 0.30, 0.175);
  tronco.add(cristaPeito);

  const nucleoBrasa = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), matBrasa);
  nucleoBrasa.scale.set(0.7, 1.35, 0.45);
  nucleoBrasa.position.set(0, 0.33, 0.215);
  tronco.add(nucleoBrasa);

  // Gorgerim com espinhos no pescoço
  const gorgerim = meshPS1(new THREE.CylinderGeometry(0.14, 0.19, 0.12, 6), matAcoGrafite, 0.32);
  gorgerim.position.y = 0.52;
  tronco.add(gorgerim);

  // Capa rasgada pesada nas costas
  const capaGrupo = new THREE.Group();
  capaGrupo.position.set(0, 0.46, -0.18);
  tronco.add(capaGrupo);
  const capaPano = meshPS1(new THREE.BoxGeometry(0.50, 0.98, 0.035), matCapa, 0.45);
  capaPano.position.set(0, -0.48, -0.04);
  capaPano.rotation.x = 0.14;
  capaGrupo.add(capaPano);

  // --- ELMO ABISSAL COM CHIFRES & VISOR EM BRASA ---
  const cabecaGrupo = new THREE.Group();
  cabecaGrupo.position.set(0, 0.72, 0);
  tronco.add(cabecaGrupo);

  const casco = meshPS1(new THREE.CylinderGeometry(0.152, 0.148, 0.30, 6), matAcoNegro, 0.36);
  cabecaGrupo.add(casco);

  const topoElmo = meshPS1(new THREE.ConeGeometry(0.152, 0.14, 6), matAcoGrafite, 0.34);
  topoElmo.position.y = 0.22;
  cabecaGrupo.add(topoElmo);

  // Crista dentada no topo
  for (let i = 0; i < 3; i++) {
    const dente = meshPS1(new THREE.ConeGeometry(0.024, 0.095, 4), matAcoFrio, 0.22);
    dente.position.set(0, 0.22 - i * 0.04, 0.04 - i * 0.075);
    dente.rotation.x = -0.35 - i * 0.25;
    cabecaGrupo.add(dente);
  }

  // Visor brilhando em brasa (em V agressivo!)
  for (const lado of [-1, 1]) {
    const fenda = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.022, 0.03), matBrasa);
    fenda.position.set(lado * 0.046, 0.02, 0.142);
    fenda.rotation.z = -lado * 0.22;
    cabecaGrupo.add(fenda);

    // Chifres curvos em 2 segmentos!
    const chifreBase = meshPS1(new THREE.ConeGeometry(0.042, 0.18, 5), matAcoFrio, 0.28);
    chifreBase.position.set(lado * 0.16, 0.11, 0.01);
    chifreBase.rotation.z = -lado * 0.95;
    chifreBase.rotation.x = 0.18;
    cabecaGrupo.add(chifreBase);

    const chifrePonta = meshPS1(new THREE.ConeGeometry(0.026, 0.18, 5), matAcoGrafite, 0.26);
    chifrePonta.position.set(lado * 0.265, 0.21, 0.055);
    chifrePonta.rotation.z = -lado * 0.25;
    chifrePonta.rotation.x = 0.36;
    cabecaGrupo.add(chifrePonta);
  }

  const luzVisor = new THREE.PointLight(0xff4c18, 1.1, 1.8, 1.6);
  luzVisor.position.set(0, 0.02, 0.22);
  cabecaGrupo.add(luzVisor);

  // --- BRAÇOS COM OMBREIRAS DE ESPINHOS ---
  function criarBracoAbissal(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.255, 0.44, 0);
    tronco.add(ombro);

    const pauldr1 = meshPS1(new THREE.ConeGeometry(0.18, 0.22, 5), matAcoNegro, 0.38);
    pauldr1.rotation.z = -lado * 0.58;
    pauldr1.position.set(lado * 0.05, 0.055, 0);
    ombro.add(pauldr1);

    const pauldr2 = meshPS1(new THREE.ConeGeometry(0.15, 0.19, 5), matAcoGrafite, 0.36);
    pauldr2.rotation.z = -lado * 0.92;
    pauldr2.position.set(lado * 0.09, -0.04, 0);
    ombro.add(pauldr2);

    // 3 Espinhos brutais na ombreira
    for (let i = 0; i < 3; i++) {
      const sp = meshPS1(new THREE.ConeGeometry(0.024, 0.13, 4), matAcoFrio, 0.22);
      sp.position.set(lado * (0.11 + i * 0.025), 0.12 - i * 0.05, (i - 1) * 0.055);
      sp.rotation.z = -lado * (0.45 + i * 0.24);
      ombro.add(sp);
    }

    const bracoSup = meshPS1(new THREE.CylinderGeometry(0.072, 0.064, 0.24, 6), matAcoGrafite, 0.32);
    bracoSup.position.set(lado * 0.02, -0.14, 0);
    ombro.add(bracoSup);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(lado * 0.025, -0.26, 0);
    ombro.add(cotovelo);

    const espinhoCot = meshPS1(new THREE.ConeGeometry(0.028, 0.11, 4), matAcoFrio, 0.22);
    espinhoCot.position.set(lado * 0.05, 0.0, -0.05);
    espinhoCot.rotation.x = -0.9;
    cotovelo.add(espinhoCot);

    const manopla = meshPS1(new THREE.CylinderGeometry(0.076, 0.066, 0.26, 6), matAcoNegro, 0.34);
    manopla.position.y = -0.13;
    cotovelo.add(manopla);

    const mao = new THREE.Group();
    mao.position.set(0, -0.26, 0);
    cotovelo.add(mao);

    const luva = meshPS1(new THREE.BoxGeometry(0.095, 0.095, 0.095), matAcoGrafite, 0.28);
    mao.add(luva);

    return { ombro, cotovelo, mao };
  }

  const bracoE = criarBracoAbissal(-1);
  const bracoD = criarBracoAbissal(1);

  // --- PERNAS BLINDADAS COM JOELHEIRAS PONTUDAS ---
  function criarPernaAbissal(lado) {
    const quad = new THREE.Group();
    quad.position.set(lado * 0.115, -0.07, 0);
    raiz.add(quad);

    const coxeira = meshPS1(new THREE.CylinderGeometry(0.108, 0.094, 0.38, 6), matAcoNegro, 0.36);
    coxeira.position.y = -0.19;
    quad.add(coxeira);

    const joelho = new THREE.Group();
    joelho.position.set(0, -0.38, 0);
    quad.add(joelho);

    const joelheira = meshPS1(new THREE.ConeGeometry(0.072, 0.12, 4), matAcoFrio, 0.26);
    joelheira.rotation.x = Math.PI * 0.45;
    joelheira.position.set(0, 0.0, 0.085);
    joelho.add(joelheira);

    const greva = meshPS1(new THREE.CylinderGeometry(0.094, 0.080, 0.31, 6), matAcoNegro, 0.34);
    greva.position.y = -0.15;
    joelho.add(greva);

    const sabaton = meshPS1(new THREE.BoxGeometry(0.148, 0.155, 0.24), matAcoGrafite, 0.32);
    sabaton.position.set(0, -0.34, 0.042);
    joelho.add(sabaton);

    return { quad, joelho };
  }

  const pernaE = criarPernaAbissal(-1);
  const pernaD = criarPernaAbissal(1);

  const equip = criarControleEquipamento(bracoD.mao, bracoE.mao);

  function setCorOlhos(modo) {
    const hex = modo === 'ciano' ? 0x4effe0 : modo === 'roxo' ? 0xd838ff : 0xff5218;
    const emi = modo === 'ciano' ? 0x16e8c8 : modo === 'roxo' ? 0x9810ff : 0xff2800;
    matBrasa.color.setHex(hex);
    matBrasa.emissive.setHex(emi);
    luzVisor.color.setHex(hex);
  }

  function setFaccao(id) {
    if (id === 'solaris') {
      matCapa.color.setHex(0x6e141a);
      setCorOlhos('fogo');
    } else {
      matCapa.color.setHex(0x1f1238);
      setCorOlhos('roxo');
    }
    equip.setFaccaoArmas(id);
  }

  const anim = { t: Math.random() * 10, acaoT: 0 };
  function dispararAcao() {
    anim.acaoT = 0.74;
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;
    const resp = Math.sin(t * 1.9);

    raiz.position.y = 0.86 + (andando ? Math.abs(Math.sin(t * 7.2)) * 0.04 : resp * 0.010);
    tronco.rotation.x = andando ? 0.08 : resp * 0.016;
    cabecaGrupo.rotation.y = Math.sin(t * 0.7) * 0.05;
    capaGrupo.rotation.x = (andando ? 0.32 : 0.08) + Math.sin(t * (andando ? 7.2 : 2.2)) * 0.07;

    if (andando) {
      const s = Math.sin(t * 7.2);
      pernaE.quad.rotation.x = s * 0.48;
      pernaD.quad.rotation.x = -s * 0.48;
      pernaE.joelho.rotation.x = Math.max(0, -s * 0.38);
      pernaD.joelho.rotation.x = Math.max(0, s * 0.38);
      bracoE.ombro.rotation.x = -s * 0.36;
      bracoE.cotovelo.rotation.x = equip.getEscudo() ? -0.62 : -0.22;
      bracoD.ombro.rotation.x = -0.22 + s * 0.28;
      bracoD.cotovelo.rotation.x = -0.34;
    } else {
      pernaE.quad.rotation.x *= 0.85;
      pernaD.quad.rotation.x *= 0.85;
      pernaE.joelho.rotation.x *= 0.85;
      pernaD.joelho.rotation.x *= 0.85;
      bracoE.ombro.rotation.x = resp * 0.03;
      bracoE.ombro.rotation.z = 0.10;
      bracoE.cotovelo.rotation.x = equip.getEscudo() ? -0.64 : -0.20;
      bracoD.ombro.rotation.x = -0.24 - resp * 0.03;
      bracoD.ombro.rotation.z = -0.10;
      bracoD.cotovelo.rotation.x = -0.36;
    }

    const atacando = anim.acaoT > 0;
    if (atacando) {
      anim.acaoT = Math.max(0, anim.acaoT - dt);
      const p = 1 - anim.acaoT / 0.74;
      const arco = Math.sin(p * Math.PI);
      bracoD.ombro.rotation.x = -0.25 - Math.sin(p * Math.PI * 1.45) * 1.55;
      bracoD.ombro.rotation.z = -0.14 - arco * 0.28;
      bracoD.cotovelo.rotation.x = -0.32 + arco * 0.26;
      tronco.rotation.y = -arco * 0.38;
      matBrasa.emissiveIntensity = 2.5 + arco * 2.5;
      luzVisor.intensity = 1.2 + arco * 2.6;
    } else {
      tronco.rotation.y *= 0.85;
      matBrasa.emissiveIntensity = 2.1 + Math.sin(t * 4.2) * 0.4;
      luzVisor.intensity = 1.0 + Math.sin(t * 4.2) * 0.25;
    }

    equip.atualizarArmas(dt, t, atacando);
  }

  return {
    root,
    id: 'cavaleiro_abissal',
    slots: { cabeca: cabecaGrupo, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAcao,
    setFaccao,
    setCorOlhos,
    setChapeu: () => {},
    setArma: equip.setArma,
    setEscudo: equip.setEscudo,
  };
}

// ============================================================================
// SKIN 4: TEMPLÁRIO SOLARIS (Armadura Bronze/Ouro, Cruz Solar & Capa Vermelha)
// ============================================================================
export function criarSkinTemplarioSolaris(opts = {}) {
  const root = new THREE.Group();
  root.name = 'skin_templario_solaris';

  const matOuro = matPS1(0xd2a442, 'metal');
  const matBronze = matPS1(0x8e6224, 'metal');
  const matAco = matPS1(0xb8beca, 'metal');
  const matTabardo = matPS1(0xe2dac8, 'tecido');
  const matCapa = matPS1(0x9e1a22, 'manto_arcano', { doubleSide: true });
  const matCruz = matPS1(0xc42024, 'manto_arcano', {
    emissive: 0x520808,
    emissiveIntensity: 0.35,
  });
  const matSolBrilho = matPS1(0xffce4a, 'ruido', {
    semTextura: true,
    emissive: 0xff8c18,
    emissiveIntensity: 1.4,
  });
  const matVisor = matPS1(0x0b0810, 'ruido', { semTextura: true });

  root.add(criarSombra(0.39));

  const raiz = new THREE.Group();
  raiz.position.set(0, 0.86, 0);
  root.add(raiz);

  // Cintura + tabardo dianteiro e traseiro com cruz
  const cinto = meshPS1(new THREE.CylinderGeometry(0.205, 0.215, 0.16, 6), matBronze, 0.34);
  cinto.scale.set(1.06, 1, 0.76);
  raiz.add(cinto);

  const tabardoFrente = meshPS1(new THREE.BoxGeometry(0.24, 0.56, 0.03), matTabardo, 0.36);
  tabardoFrente.position.set(0, -0.26, 0.145);
  raiz.add(tabardoFrente);

  const bordaTab = meshPS1(new THREE.BoxGeometry(0.25, 0.055, 0.034), matOuro, 0.28);
  bordaTab.position.set(0, -0.52, 0.146);
  raiz.add(bordaTab);

  const tronco = new THREE.Group();
  tronco.position.set(0, 0.08, 0);
  raiz.add(tronco);

  // Peitoral bronze/ouro + sobreveste templária + brasão solar em relevo
  const peitoral = meshPS1(new THREE.CylinderGeometry(0.255, 0.195, 0.52, 6), matOuro, 0.4);
  peitoral.scale.set(1.10, 1, 0.76);
  peitoral.position.y = 0.25;
  tronco.add(peitoral);

  const panoPeito = meshPS1(new THREE.BoxGeometry(0.26, 0.44, 0.05), matTabardo, 0.36);
  panoPeito.position.set(0, 0.25, 0.165);
  tronco.add(panoPeito);

  // Cruz Templária + Sol central no peito
  const cruzV = meshPS1(new THREE.BoxGeometry(0.052, 0.30, 0.028), matCruz, 0.24);
  cruzV.position.set(0, 0.27, 0.192);
  const cruzH = meshPS1(new THREE.BoxGeometry(0.21, 0.052, 0.028), matCruz, 0.24);
  cruzH.position.set(0, 0.31, 0.192);
  const solCentro = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), matSolBrilho);
  solCentro.scale.set(1, 1, 0.45);
  solCentro.position.set(0, 0.31, 0.212);
  tronco.add(cruzV, cruzH, solCentro);

  // Capa Vermelha Majestosa nas costas com fecho dourado
  const capaGrupo = new THREE.Group();
  capaGrupo.position.set(0, 0.46, -0.16);
  tronco.add(capaGrupo);
  const capaPano = meshPS1(new THREE.BoxGeometry(0.54, 1.06, 0.038), matCapa, 0.45);
  capaPano.position.set(0, -0.52, -0.045);
  capaPano.rotation.x = 0.13;
  const capaBorda = meshPS1(new THREE.BoxGeometry(0.55, 0.075, 0.042), matOuro, 0.32);
  capaBorda.position.set(0, -1.02, -0.115);
  capaBorda.rotation.x = 0.13;
  const capaFecho = meshPS1(new THREE.BoxGeometry(0.42, 0.07, 0.07), matOuro, 0.28);
  capaGrupo.add(capaPano, capaBorda, capaFecho);

  // --- GRANDE ELMO TEMPLÁRIO (GREAT HELM) + COROA SOLAR ---
  const cabecaGrupo = new THREE.Group();
  cabecaGrupo.position.set(0, 0.71, 0);
  tronco.add(cabecaGrupo);

  const elmoBalde = meshPS1(new THREE.CylinderGeometry(0.155, 0.152, 0.31, 8), matOuro, 0.34);
  cabecaGrupo.add(elmoBalde);

  const gorgerim = meshPS1(new THREE.CylinderGeometry(0.125, 0.175, 0.12, 7), matBronze, 0.32);
  gorgerim.position.y = -0.18;
  cabecaGrupo.add(gorgerim);

  // Cruz dourada em relevo na frente do elmo + visor estreito
  const visorH = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.026, 0.032), matVisor);
  visorH.position.set(0, 0.035, 0.145);
  const faixaV = meshPS1(new THREE.BoxGeometry(0.036, 0.26, 0.026), matBronze, 0.24);
  faixaV.position.set(0, -0.005, 0.154);
  const faixaH = meshPS1(new THREE.BoxGeometry(0.22, 0.030, 0.024), matBronze, 0.24);
  faixaH.position.set(0, 0.035, 0.152);
  cabecaGrupo.add(visorH, faixaV, faixaH);

  // Coroa / auréola solar de 7 pontas no topo do elmo
  const aroCoroa = meshPS1(new THREE.CylinderGeometry(0.165, 0.165, 0.042, 8), matBronze, 0.28);
  aroCoroa.position.y = 0.155;
  cabecaGrupo.add(aroCoroa);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const raio = meshPS1(new THREE.ConeGeometry(0.024, 0.11, 4), matOuro, 0.22);
    raio.position.set(Math.cos(a) * 0.145, 0.215, Math.sin(a) * 0.145);
    raio.rotation.z = -Math.cos(a) * 0.25;
    raio.rotation.x = Math.sin(a) * 0.25;
    cabecaGrupo.add(raio);
  }

  // --- BRAÇOS E PERNAS TEMPLÁRIAS ---
  function criarBracoTemplario(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.245, 0.43, 0);
    tronco.add(ombro);

    const ombreira = meshPS1(new THREE.CylinderGeometry(0.115, 0.145, 0.18, 6), matOuro, 0.34);
    ombreira.position.set(lado * 0.03, 0.02, 0);
    ombreira.rotation.z = -lado * 0.32;
    ombro.add(ombreira);

    const seloOmbro = meshPS1(new THREE.BoxGeometry(0.03, 0.09, 0.09), matCruz, 0.22);
    seloOmbro.position.set(lado * 0.145, 0.01, 0);
    ombro.add(seloOmbro);

    const bracoSup = meshPS1(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 6), matAco, 0.32);
    bracoSup.position.set(lado * 0.02, -0.14, 0);
    ombro.add(bracoSup);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(lado * 0.024, -0.26, 0);
    ombro.add(cotovelo);

    const manopla = meshPS1(new THREE.CylinderGeometry(0.072, 0.064, 0.26, 6), matBronze, 0.34);
    manopla.position.y = -0.13;
    cotovelo.add(manopla);

    const mao = new THREE.Group();
    mao.position.set(0, -0.26, 0);
    cotovelo.add(mao);
    mao.add(meshPS1(new THREE.BoxGeometry(0.09, 0.09, 0.09), matOuro, 0.28));

    return { ombro, cotovelo, mao };
  }

  const bracoE = criarBracoTemplario(-1);
  const bracoD = criarBracoTemplario(1);

  function criarPernaTemplaria(lado) {
    const quad = new THREE.Group();
    quad.position.set(lado * 0.11, -0.07, 0);
    raiz.add(quad);

    const coxa = meshPS1(new THREE.CylinderGeometry(0.098, 0.086, 0.38, 6), matAco, 0.34);
    coxa.position.y = -0.19;
    quad.add(coxa);

    const joelho = new THREE.Group();
    joelho.position.set(0, -0.38, 0);
    quad.add(joelho);

    const joelheira = meshPS1(new THREE.OctahedronGeometry(0.076, 0), matOuro, 0.28);
    joelheira.position.set(0, 0, 0.045);
    joelho.add(joelheira);

    const greva = meshPS1(new THREE.CylinderGeometry(0.088, 0.076, 0.31, 6), matBronze, 0.34);
    greva.position.y = -0.15;
    joelho.add(greva);

    const bota = meshPS1(new THREE.BoxGeometry(0.14, 0.15, 0.225), matOuro, 0.32);
    bota.position.set(0, -0.34, 0.036);
    joelho.add(bota);

    return { quad, joelho };
  }

  const pernaE = criarPernaTemplaria(-1);
  const pernaD = criarPernaTemplaria(1);

  const equip = criarControleEquipamento(bracoD.mao, bracoE.mao);

  function setFaccao(id) {
    if (id === 'umbra') {
      matOuro.color.setHex(0xb8c2d8);
      matBronze.color.setHex(0x525874);
      matCapa.color.setHex(0x232482);
      matCruz.color.setHex(0x6444d8);
      matCruz.emissive.setHex(0x261266);
      matSolBrilho.color.setHex(0x55ffe0);
      matSolBrilho.emissive.setHex(0x1ee0c0);
    } else {
      matOuro.color.setHex(0xd2a442);
      matBronze.color.setHex(0x8e6224);
      matCapa.color.setHex(0x9e1a22);
      matCruz.color.setHex(0xc42024);
      matCruz.emissive.setHex(0x520808);
      matSolBrilho.color.setHex(0xffce4a);
      matSolBrilho.emissive.setHex(0xff8c18);
    }
    equip.setFaccaoArmas(id);
  }
  if (opts.faccao) setFaccao(opts.faccao);

  const anim = { t: Math.random() * 10, acaoT: 0 };
  function dispararAcao() {
    anim.acaoT = 0.70;
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;
    const resp = Math.sin(t * 2.1);

    raiz.position.y = 0.86 + (andando ? Math.abs(Math.sin(t * 8.0)) * 0.042 : resp * 0.011);
    tronco.rotation.x = andando ? 0.07 : resp * 0.015;
    cabecaGrupo.rotation.y = Math.sin(t * 0.75) * 0.05;
    capaGrupo.rotation.x = (andando ? 0.36 : 0.10) + Math.sin(t * (andando ? 8.0 : 2.5)) * 0.08;
    tabardoFrente.rotation.x = (andando ? -0.14 : -0.02) + Math.sin(t * (andando ? 8.0 : 2.5)) * 0.06;

    if (andando) {
      const s = Math.sin(t * 8.0);
      pernaE.quad.rotation.x = s * 0.50;
      pernaD.quad.rotation.x = -s * 0.50;
      pernaE.joelho.rotation.x = Math.max(0, -s * 0.40);
      pernaD.joelho.rotation.x = Math.max(0, s * 0.40);
      bracoE.ombro.rotation.x = -s * 0.38;
      bracoE.cotovelo.rotation.x = equip.getEscudo() ? -0.62 : -0.20;
      bracoD.ombro.rotation.x = -0.20 + s * 0.30;
      bracoD.cotovelo.rotation.x = -0.34;
    } else {
      pernaE.quad.rotation.x *= 0.85;
      pernaD.quad.rotation.x *= 0.85;
      pernaE.joelho.rotation.x *= 0.85;
      pernaD.joelho.rotation.x *= 0.85;
      bracoE.ombro.rotation.x = resp * 0.03;
      bracoE.ombro.rotation.z = 0.07;
      bracoE.cotovelo.rotation.x = equip.getEscudo() ? -0.65 : -0.18;
      bracoD.ombro.rotation.x = -0.22 - resp * 0.03;
      bracoD.ombro.rotation.z = -0.07;
      bracoD.cotovelo.rotation.x = -0.36;
    }

    const atacando = anim.acaoT > 0;
    if (atacando) {
      anim.acaoT = Math.max(0, anim.acaoT - dt);
      const p = 1 - anim.acaoT / 0.70;
      const arco = Math.sin(p * Math.PI);
      bracoD.ombro.rotation.x = -0.22 - Math.sin(p * Math.PI * 1.45) * 1.45;
      bracoD.ombro.rotation.z = -0.12 - arco * 0.25;
      bracoD.cotovelo.rotation.x = -0.35 + arco * 0.25;
      tronco.rotation.y = -arco * 0.32;
      matSolBrilho.emissiveIntensity = 1.6 + arco * 2.4;
    } else {
      tronco.rotation.y *= 0.85;
      matSolBrilho.emissiveIntensity = 1.3 + Math.sin(t * 3.5) * 0.3;
    }

    equip.atualizarArmas(dt, t, atacando);
  }

  return {
    root,
    id: 'templario_solaris',
    slots: { cabeca: cabecaGrupo, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAcao,
    setFaccao,
    setCorOlhos: () => {},
    setChapeu: () => {},
    setArma: equip.setArma,
    setEscudo: equip.setEscudo,
  };
}

// ============================================================================
// PERSONAGEM OFICIAL: PREFEITO DA MURALHA (Anime PS1 Dark Fantasy Aristocrático)
// ============================================================================
function criarTexOlhoPrefeito(corHex, corClaraHex, lado = 1) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 32, 32);
  if (lado < 0) {
    g.translate(32, 0);
    g.scale(-1, 1);
  }
  const cEsc = new THREE.Color(corHex).multiplyScalar(0.45);
  const cBase = new THREE.Color(corHex);
  const cCl = new THREE.Color(corClaraHex);
  const hex = (col) => '#' + col.getHexString();

  // Olho anime mais astuto/carismático
  g.fillStyle = '#f4f0ea';
  g.fillRect(3, 9, 25, 17);
  g.fillRect(5, 7, 21, 20);
  g.fillStyle = '#cbd0de';
  g.fillRect(4, 8, 23, 5);

  g.fillStyle = hex(cEsc);
  g.fillRect(8, 9, 14, 16);
  g.fillStyle = hex(cBase);
  g.fillRect(9, 12, 12, 11);
  g.fillStyle = hex(cCl);
  g.fillRect(11, 18, 8, 4);

  g.fillStyle = '#110d1a';
  g.fillRect(12, 14, 6, 7);
  g.fillStyle = '#ffffff';
  g.fillRect(10, 12, 4, 4);
  g.fillRect(16, 19, 2, 2);

  g.fillStyle = '#140f1c';
  g.fillRect(2, 6, 26, 4);
  g.fillRect(25, 8, 5, 3);
  g.fillStyle = '#2d2438';
  g.fillRect(6, 25, 18, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function criarMatOlhoPrefeito(tex) {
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

export function criarPrefeito(opts = {}) {
  const root = new THREE.Group();
  root.name = 'personagem_prefeito';

  const faccaoIni = opts.faccao || 'solaris';
  const pal = getPaleta(faccaoIni);

  // Materiais nobres Dark Fantasy PS1
  const matPele = matPS1(0xdcb498, 'pele');
  const matPeleSombra = matPS1(0xb8896c, 'pele');
  const matCabelo = matPS1(0xc8c6d2, 'tecido'); // grisalho aristocrático
  const matSobr = matPS1(0x7c788a, 'ruido', { semTextura: true });
  const matVeludo = matPS1(0x1b1628, 'manto_arcano', { doubleSide: true });
  const matVeludoEsc = matPS1(0x110e1a, 'manto_arcano', { doubleSide: true });
  const matCamisa = matPS1(0xeae2d2, 'tecido');
  const matPeleBranca = matPS1(0xf2ece0, 'tecido'); // gola fofa de arminho/pele branca!
  const matOuro = matPS1(0xdfb242, 'metal');
  const matOuroBrilho = matPS1(0xffe066, 'ruido', {
    semTextura: true,
    emissive: 0xffa818,
    emissiveIntensity: 1.45,
  });
  const matFaixa = matPS1(pal.capa, 'manto_arcano', {
    emissive: pal.principalEmissive,
    emissiveIntensity: 0.30,
    doubleSide: true,
  });
  const matCapa = matPS1(pal.capa, 'manto_arcano', {
    emissive: pal.principalEmissive,
    emissiveIntensity: 0.22,
    doubleSide: true,
  });
  const matCristal = matPS1(pal.brilho, 'ruido', {
    semTextura: true,
    emissive: pal.brilhoEmissive,
    emissiveIntensity: 2.0,
  });
  const matBota = matPS1(0x1d161b, 'couro');
  const matPergaminho = matPS1(0xe6d6b0, 'tecido', { doubleSide: true });
  const matSelo = matPS1(0xb81c24, 'ruido', { semTextura: true });
  const matMadeira = matPS1(0x5a3820, 'madeira');

  root.add(criarSombra(0.40));

  const raiz = new THREE.Group();
  raiz.position.set(0, 0.88, 0);
  root.add(raiz);

  // Quadril + abas longas do casaco real de veludo
  const quadril = meshPS1(new THREE.CylinderGeometry(0.175, 0.195, 0.16, 6), matVeludoEsc, 0.34);
  quadril.scale.set(1.06, 1, 0.76);
  raiz.add(quadril);

  const cinto = meshPS1(new THREE.CylinderGeometry(0.188, 0.188, 0.06, 6), matOuro, 0.28);
  cinto.scale.set(1.06, 1, 0.78);
  cinto.position.y = 0.055;
  raiz.add(cinto);

  const fivela = meshPS1(new THREE.BoxGeometry(0.075, 0.072, 0.04), matOuroBrilho, 0.24);
  fivela.position.set(0, 0.055, 0.145);
  raiz.add(fivela);

  // Abas do casaco real (aberto na frente, longo atrás e laterais!)
  const casacoTras = meshPS1(new THREE.BoxGeometry(0.36, 0.56, 0.032), matVeludo, 0.42);
  casacoTras.position.set(0, -0.24, -0.135);
  casacoTras.rotation.x = 0.12;
  const casacoBordaT = meshPS1(new THREE.BoxGeometry(0.37, 0.052, 0.036), matOuro, 0.28);
  casacoBordaT.position.set(0, -0.50, -0.165);
  raiz.add(casacoTras, casacoBordaT);
  for (const lado of [-1, 1]) {
    const aba = meshPS1(new THREE.BoxGeometry(0.12, 0.50, 0.18), matVeludo, 0.36);
    aba.position.set(lado * 0.165, -0.21, 0.01);
    aba.rotation.z = -lado * 0.12;
    raiz.add(aba);
  }

  // --- TRONCO REAL DE VELUDO + BOTÕES + FAIXA DE PREFEITO + GOLA DE PELE BRANCA ---
  const tronco = new THREE.Group();
  tronco.position.set(0, 0.08, 0);
  raiz.add(tronco);

  const peito = meshPS1(new THREE.CylinderGeometry(0.235, 0.172, 0.48, 6), matVeludo, 0.38);
  peito.scale.set(1.08, 1, 0.74);
  peito.position.y = 0.24;
  tronco.add(peito);

  // Peitilho da camisa clara + gravata/lenço aristocrático
  const peitilho = meshPS1(new THREE.BoxGeometry(0.095, 0.24, 0.03), matCamisa, 0.28);
  peitilho.position.set(0, 0.35, 0.158);
  tronco.add(peitilho);

  // Botões dourados duplos no casaco real
  for (let i = 0; i < 3; i++) {
    for (const l of [-1, 1]) {
      const bot = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), matOuro);
      bot.position.set(l * 0.072, 0.14 + i * 0.095, 0.162 - i * 0.004);
      tronco.add(bot);
    }
  }

  // FAIXA OFICIAL DE PREFEITO cruzando o peito (muda com setFaccao: Solaris/Umbra!)
  const faixaFrente = meshPS1(new THREE.BoxGeometry(0.088, 0.56, 0.032), matFaixa, 0.32);
  faixaFrente.position.set(0.0, 0.245, 0.166);
  faixaFrente.rotation.z = 0.56;
  const faixaTras = meshPS1(new THREE.BoxGeometry(0.088, 0.56, 0.032), matFaixa, 0.32);
  faixaTras.position.set(0.0, 0.245, -0.158);
  faixaTras.rotation.z = -0.56;
  const medalhao = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), matOuroBrilho);
  medalhao.scale.set(1, 1, 0.45);
  medalhao.position.set(-0.075, 0.34, 0.186);
  const gemaMedalhao = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), matCristal);
  gemaMedalhao.position.set(-0.075, 0.34, 0.205);
  tronco.add(faixaFrente, faixaTras, medalhao, gemaMedalhao);

  // GOLA ALTA DE PELE BRANCA NOS OMBROS (silhueta majestosa de Prefeito!)
  const golaPeleG = new THREE.Group();
  golaPeleG.position.set(0, 0.465, 0);
  tronco.add(golaPeleG);
  const anelPele = meshPS1(new THREE.CylinderGeometry(0.25, 0.285, 0.115, 8), matPeleBranca, 0.34);
  anelPele.scale.set(1.12, 1, 0.78);
  golaPeleG.add(anelPele);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tufo = meshPS1(new THREE.DodecahedronGeometry(0.068, 0), matPeleBranca, 0.24);
    tufo.position.set(Math.cos(a) * 0.24, 0.035 + (i % 2) * 0.015, Math.sin(a) * 0.165);
    golaPeleG.add(tufo);
  }

  // CAPA LONGA NOBRE nas costas
  const capaGrupo = new THREE.Group();
  capaGrupo.position.set(0, 0.47, -0.165);
  tronco.add(capaGrupo);
  const capaPano = meshPS1(new THREE.BoxGeometry(0.56, 1.12, 0.036), matCapa, 0.48);
  capaPano.position.set(0, -0.55, -0.045);
  capaPano.rotation.x = 0.13;
  const capaBorda = meshPS1(new THREE.BoxGeometry(0.57, 0.075, 0.042), matOuro, 0.32);
  capaBorda.position.set(0, -1.08, -0.118);
  capaBorda.rotation.x = 0.13;
  capaGrupo.add(capaPano, capaBorda);

  // --- PESCOÇO + CABEÇA ANIME PS1 CARISMÁTICA + MONÓCULO + CARTOLA GÓTICA ---
  const pescoco = new THREE.Group();
  pescoco.position.set(0, 0.49, 0);
  tronco.add(pescoco);

  const colo = meshPS1(new THREE.CylinderGeometry(0.056, 0.068, 0.10, 6), matPeleSombra, 0.28);
  colo.position.y = 0.045;
  pescoco.add(colo);

  const cabecaGrupo = new THREE.Group();
  cabecaGrupo.position.y = 0.22;
  pescoco.add(cabecaGrupo);

  // Rosto Anime PS1 (queixo afinado aristocrático)
  const perfilCab = [
    new THREE.Vector2(0.002, -0.134),
    new THREE.Vector2(0.056, -0.118),
    new THREE.Vector2(0.104, -0.068),
    new THREE.Vector2(0.128, -0.010),
    new THREE.Vector2(0.132,  0.048),
    new THREE.Vector2(0.118,  0.100),
    new THREE.Vector2(0.078,  0.130),
    new THREE.Vector2(0.002,  0.140),
  ];
  const geoCab = new THREE.LatheGeometry(perfilCab, 8);
  geoCab.rotateY(Math.PI / 8);
  const cabecaMesh = meshPS1(geoCab, matPele, 0.34);
  cabecaMesh.scale.set(0.97, 1.0, 1.03);
  cabecaGrupo.add(cabecaMesh);

  for (const lado of [-1, 1]) {
    const orelha = meshPS1(new THREE.BoxGeometry(0.024, 0.052, 0.036), matPeleSombra, 0.24);
    orelha.position.set(lado * 0.122, -0.005, -0.012);
    cabecaGrupo.add(orelha);
  }

  const nariz = meshPS1(new THREE.ConeGeometry(0.016, 0.040, 3), matPeleSombra, 0.22);
  nariz.rotation.x = 0.18;
  nariz.position.set(0, -0.030, 0.132);
  cabecaGrupo.add(nariz);

  // Boca articulada (abre e fecha suavemente quando fala!) + bigode aristocrático + cavanhaque!
  const bocaGrupo = new THREE.Group();
  bocaGrupo.position.set(0, -0.076, 0.110);
  cabecaGrupo.add(bocaGrupo);

  const bocaFechada = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.009, 0.012),
    matPS1(0x7c463d, 'ruido', { semTextura: true })
  );
  bocaGrupo.add(bocaFechada);

  const bocaAbertaG = new THREE.Group();
  const bocaFundo = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.026, 0.012),
    matPS1(0x280d14, 'ruido', { semTextura: true })
  );
  const dentesSup = new THREE.Mesh(
    new THREE.BoxGeometry(0.030, 0.007, 0.014),
    matPS1(0xf2ece0, 'ruido', { semTextura: true })
  );
  dentesSup.position.y = 0.009;
  const labioInf = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.006, 0.014),
    matPS1(0x8e4c44, 'ruido', { semTextura: true })
  );
  labioInf.position.y = -0.013;
  bocaAbertaG.add(bocaFundo, dentesSup, labioInf);
  bocaAbertaG.scale.set(1, 0.01, 1);
  bocaAbertaG.visible = false;
  bocaGrupo.add(bocaAbertaG);

  const bigodes = [];
  for (const lado of [-1, 1]) {
    const big = meshPS1(new THREE.ConeGeometry(0.018, 0.078, 4), matCabelo, 0.22);
    big.rotation.z = -lado * (Math.PI * 0.44);
    big.position.set(lado * 0.038, -0.056, 0.124);
    cabecaGrupo.add(big);
    bigodes.push({ mesh: big, lado });
  }
  const cavanhaque = meshPS1(new THREE.ConeGeometry(0.026, 0.068, 4), matCabelo, 0.22);
  cavanhaque.rotation.x = Math.PI + 0.18;
  cavanhaque.position.set(0, -0.118, 0.082);
  cabecaGrupo.add(cavanhaque);

  // Cabelo grisalho nobre saindo sob a cartola (costeletas + nuca)
  const nucaCab = meshPS1(new THREE.CylinderGeometry(0.132, 0.122, 0.15, 7), matCabelo, 0.3);
  nucaCab.position.set(0, -0.005, -0.048);
  nucaCab.scale.set(0.98, 1, 0.72);
  cabecaGrupo.add(nucaCab);
  for (const lado of [-1, 1]) {
    const cost = meshPS1(new THREE.ConeGeometry(0.032, 0.145, 4), matCabelo, 0.24);
    cost.scale.set(1, 1, 0.5);
    cost.rotation.set(Math.PI - 0.08, 0, -lado * 0.12);
    cost.position.set(lado * 0.118, -0.018, 0.038);
    cabecaGrupo.add(cost);
  }

  // Olhos Anime PS1 expressivos (piscam!)
  const olhos = [];
  const matsOlho = [];
  const geoOlho = new THREE.PlaneGeometry(0.056, 0.058);
  for (const lado of [-1, 1]) {
    const tex = criarTexOlhoPrefeito(0xd08822, 0xffe46a, lado);
    const matO = criarMatOlhoPrefeito(tex);
    matsOlho.push({ mat: matO, lado });
    const olhoG = new THREE.Group();
    olhoG.position.set(lado * 0.049, 0.008, 0.125);
    olhoG.rotation.y = lado * 0.26;
    olhoG.add(new THREE.Mesh(geoOlho, matO));
    cabecaGrupo.add(olhoG);
    olhos.push(olhoG);

    // Sobrancelha expressiva (direita ligeiramente erguida no monóculo!)
    const sobr = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.015, 0.015), matSobr);
    sobr.position.set(lado * 0.050, lado > 0 ? 0.056 : 0.048, 0.128);
    sobr.rotation.y = lado * 0.24;
    sobr.rotation.z = lado > 0 ? 0.18 : 0.08;
    cabecaGrupo.add(sobr);
  }

  // MONÓCULO DOURADO BRILHANTE no olho direito!
  const monoculoG = new THREE.Group();
  monoculoG.position.set(0.052, 0.008, 0.136);
  monoculoG.rotation.y = 0.26;
  const aroMon = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 4, 8), matOuroBrilho);
  const lenteMon = new THREE.Mesh(
    new THREE.CircleGeometry(0.032, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe898, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  const correnteMon = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.115, 0.007), matOuro);
  correnteMon.position.set(0.040, -0.055, -0.012);
  correnteMon.rotation.z = 0.24;
  monoculoG.add(aroMon, lenteMon, correnteMon);
  cabecaGrupo.add(monoculoG);

  // CARTOLA GÓTICA / COROA DE PREFEITO!
  const cartola = new THREE.Group();
  cartola.position.set(0, 0.12, -0.012);
  cartola.rotation.x = -0.10;
  cartola.rotation.z = -0.05; // inclinação estilosa!
  cabecaGrupo.add(cartola);

  const abaCart = meshPS1(new THREE.CylinderGeometry(0.27, 0.28, 0.032, 9), matVeludoEsc, 0.36);
  const copaCart = meshPS1(new THREE.CylinderGeometry(0.185, 0.145, 0.33, 8), matVeludo, 0.38);
  copaCart.position.y = 0.18;
  const faixaCart = meshPS1(new THREE.CylinderGeometry(0.156, 0.150, 0.068, 8), matFaixa, 0.3);
  faixaCart.position.y = 0.055;
  const aroOuroCart = meshPS1(new THREE.CylinderGeometry(0.192, 0.188, 0.026, 8), matOuro, 0.26);
  aroOuroCart.position.y = 0.345;
  cartola.add(abaCart, copaCart, faixaCart, aroOuroCart);

  // Mini Coroa / Brasão Dourado da Muralha na frente da cartola!
  const brasaoBase = meshPS1(new THREE.BoxGeometry(0.11, 0.048, 0.028), matOuro, 0.22);
  brasaoBase.position.set(0, 0.072, 0.158);
  cartola.add(brasaoBase);
  for (const bx of [-0.038, 0, 0.038]) {
    const pontaC = meshPS1(new THREE.ConeGeometry(0.016, bx === 0 ? 0.065 : 0.048, 4), matOuroBrilho, 0.2);
    pontaC.position.set(bx, 0.118, 0.160);
    cartola.add(pontaC);
  }
  const gemaCart = new THREE.Mesh(new THREE.OctahedronGeometry(0.020, 0), matCristal);
  gemaCart.position.set(0, 0.072, 0.176);
  cartola.add(gemaCart);

  // --- BRAÇOS NOBRES + CETRO DOURADO (MÃO D) + PERGAMINHO DAS LEIS (MÃO E) ---
  function criarBracoNobre(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.235, 0.425, 0);
    tronco.add(ombro);

    const mangaSup = meshPS1(new THREE.CylinderGeometry(0.074, 0.064, 0.25, 6), matVeludo, 0.34);
    mangaSup.position.set(lado * 0.02, -0.12, 0);
    ombro.add(mangaSup);

    const cotovelo = new THREE.Group();
    cotovelo.position.set(lado * 0.022, -0.26, 0);
    ombro.add(cotovelo);

    const mangaInf = meshPS1(new THREE.CylinderGeometry(0.062, 0.056, 0.24, 6), matVeludo, 0.32);
    mangaInf.position.y = -0.12;
    const punhoOuro = meshPS1(new THREE.CylinderGeometry(0.064, 0.068, 0.055, 6), matOuro, 0.24);
    punhoOuro.position.y = -0.21;
    cotovelo.add(mangaInf, punhoOuro);

    const mao = new THREE.Group();
    mao.position.set(0, -0.255, 0);
    cotovelo.add(mao);
    mao.add(meshPS1(new THREE.BoxGeometry(0.070, 0.076, 0.070), matCamisa, 0.26)); // luvas brancas de prefeito!

    return { ombro, cotovelo, mao };
  }

  const bracoE = criarBracoNobre(-1);
  const bracoD = criarBracoNobre(1);

  // CETRO DOURADO DA MURALHA (Mão Direita — balança da justiça + cristal brilhando!)
  const cetroPrefeito = new THREE.Group();
  cetroPrefeito.position.set(0.02, 0.0, 0.045);
  cetroPrefeito.rotation.x = Math.PI * 0.22;
  bracoD.mao.add(cetroPrefeito);

  const hasteCetro = meshPS1(new THREE.CylinderGeometry(0.020, 0.022, 1.38, 6), matVeludoEsc, 0.32);
  hasteCetro.position.y = 0.02;
  const pontaBaseCetro = meshPS1(new THREE.ConeGeometry(0.024, 0.11, 5), matOuro, 0.22);
  pontaBaseCetro.rotation.x = Math.PI;
  pontaBaseCetro.position.y = -0.71;
  const anelPunhoC = meshPS1(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 6), matOuro, 0.24);
  anelPunhoC.position.y = 0.0;
  cetroPrefeito.add(hasteCetro, pontaBaseCetro, anelPunhoC);

  // Cabeça do Cetro: travessa da balança + 2 pratinhos + cristal brilhante!
  const cabecaCetro = new THREE.Group();
  cabecaCetro.position.y = 0.74;
  cetroPrefeito.add(cabecaCetro);

  const pedestalCetro = meshPS1(new THREE.CylinderGeometry(0.055, 0.032, 0.08, 6), matOuro, 0.24);
  cabecaCetro.add(pedestalCetro);

  // Balança articulada que oscila organicamente com os gestos do Prefeito!
  const balancaGrupo = new THREE.Group();
  balancaGrupo.position.y = 0.08;
  cabecaCetro.add(balancaGrupo);

  const travessaBalanca = meshPS1(new THREE.BoxGeometry(0.28, 0.022, 0.022), matOuro, 0.22);
  balancaGrupo.add(travessaBalanca);

  const pratosBalanca = [];
  for (const lado of [-1, 1]) {
    const pratoPivo = new THREE.Group();
    pratoPivo.position.set(lado * 0.125, -0.005, 0);
    const hasteP = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.095, 0.008), matOuro);
    hasteP.position.y = -0.05;
    const prato = meshPS1(new THREE.ConeGeometry(0.042, 0.028, 6), matOuroBrilho, 0.2);
    prato.rotation.x = Math.PI;
    prato.position.y = -0.10;
    pratoPivo.add(hasteP, prato);
    balancaGrupo.add(pratoPivo);
    pratosBalanca.push(pratoPivo);
  }

  const cristalCetro = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), matCristal);
  cristalCetro.position.y = 0.175;
  const luzCetro = new THREE.PointLight(pal.brilho, 1.5, 3.0, 1.5);
  luzCetro.position.y = 0.175;
  cabecaCetro.add(cristalCetro, luzCetro);

  // PERGAMINHO OFICIAL DAS LEIS (Mão Esquerda!)
  const pergaminhoGrupo = new THREE.Group();
  pergaminhoGrupo.position.set(-0.02, -0.02, 0.075);
  pergaminhoGrupo.rotation.set(0.32, 0.25, -0.12);
  bracoE.mao.add(pergaminhoGrupo);

  const folhaPerg = meshPS1(new THREE.BoxGeometry(0.24, 0.30, 0.014), matPergaminho, 0.32);
  pergaminhoGrupo.add(folhaPerg);
  for (const py of [-0.155, 0.155]) {
    const rolo = meshPS1(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 6), matMadeira, 0.24);
    rolo.rotation.z = Math.PI / 2;
    rolo.position.y = py;
    pergaminhoGrupo.add(rolo);
    for (const px of [-0.15, 0.15]) {
      const pontaR = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), matOuro);
      pontaR.position.set(px, py, 0);
      pergaminhoGrupo.add(pontaR);
    }
  }
  // Linhas de lei + selo vermelho de cera no pergaminho
  const matTinta = new THREE.MeshBasicMaterial({ color: 0x3b2a1e });
  for (let i = 0; i < 4; i++) {
    const linha = new THREE.Mesh(new THREE.BoxGeometry(0.16 - (i % 2) * 0.04, 0.012, 0.018), matTinta);
    linha.position.set(-0.01, 0.08 - i * 0.042, 0.004);
    pergaminhoGrupo.add(linha);
  }
  const selo = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.018, 6), matSelo);
  selo.rotation.x = Math.PI / 2;
  selo.position.set(0.055, -0.085, 0.006);
  pergaminhoGrupo.add(selo);

  // --- PERNAS E BOTAS NOBRES ---
  function criarPernaNobre(lado) {
    const quad = new THREE.Group();
    quad.position.set(lado * 0.10, -0.07, 0);
    raiz.add(quad);

    const coxa = meshPS1(new THREE.CylinderGeometry(0.072, 0.058, 0.39, 6), matVeludoEsc, 0.34);
    coxa.position.y = -0.195;
    quad.add(coxa);

    const joelho = new THREE.Group();
    joelho.position.set(0, -0.39, 0);
    quad.add(joelho);

    const canela = meshPS1(new THREE.CylinderGeometry(0.056, 0.048, 0.24, 6), matBota, 0.32);
    canela.position.y = -0.12;
    const dobraOuro = meshPS1(new THREE.CylinderGeometry(0.068, 0.058, 0.055, 6), matOuro, 0.24);
    dobraOuro.position.y = -0.12;
    const bota = meshPS1(new THREE.BoxGeometry(0.115, 0.115, 0.21), matBota, 0.3);
    bota.position.set(0, -0.355, 0.038);
    joelho.add(canela, dobraOuro, bota);

    return { quad, joelho };
  }

  const pernaE = criarPernaNobre(-1);
  const pernaD = criarPernaNobre(1);

  // Faíscas douradas de proclamação (disparadas quando bate o cetro no chão!)
  const faiscasGrupo = new THREE.Group();
  root.add(faiscasGrupo);
  const matFaiscaOuro = new THREE.MeshBasicMaterial({ color: 0xffe258 });
  const faiscas = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), matFaiscaOuro);
    m.visible = false;
    faiscasGrupo.add(m);
    faiscas.push({
      mesh: m,
      ang: (i / 12) * Math.PI * 2,
      vel: 0.75 + (i % 3) * 0.28,
      alt: 0.45 + (i % 4) * 0.24,
    });
  }

  // Controle de equipamentos (permite trocar na vitrine, mas restaura Cetro/Pergaminho se remover!)
  const equip = criarControleEquipamento(bracoD.mao, bracoE.mao);
  function setArma(armaObj) {
    equip.setArma(armaObj);
    cetroPrefeito.visible = !armaObj;
  }
  function setEscudo(escudoObj) {
    equip.setEscudo(escudoObj);
    pergaminhoGrupo.visible = !escudoObj;
  }

  function setFaccao(id) {
    const isNeutro = id === 'neutro';
    const p = getPaleta(id);
    matFaixa.color.setHex(isNeutro ? 0xe8e4dc : p.capa);
    matFaixa.emissive.setHex(isNeutro ? 0x28241e : p.principalEmissive);
    matCapa.color.setHex(isNeutro ? 0xe8e4dc : p.capa);
    matCapa.emissive.setHex(isNeutro ? 0x28241e : p.principalEmissive);
    matCristal.color.setHex(isNeutro ? 0xf0c456 : p.brilho);
    matCristal.emissive.setHex(isNeutro ? 0xb88218 : p.brilhoEmissive);
    luzCetro.color.setHex(isNeutro ? 0xf0c456 : p.brilho);
    matFaiscaOuro.color.setHex(id === 'umbra' ? 0x62ffe8 : 0xffe258);
    for (const item of matsOlho) {
      const ant = item.mat.map;
      item.mat.map = criarTexOlhoPrefeito(
        id === 'umbra' ? 0x26c6da : 0xd08822,
        id === 'umbra' ? 0x7effec : 0xffe46a,
        item.lado
      );
      item.mat.needsUpdate = true;
      if (ant) ant.dispose();
    }
    equip.setFaccaoArmas(id);
  }
  setFaccao(faccaoIni);

  const anim = {
    t: Math.random() * 10,
    acaoT: 0,
    piscaT: 2.2 + Math.random() * 2.5,
    falando: false,
    falaPeso: 0,
    bocaAtual: 0,
    capaRotX: 0.09,
    capaVelX: 0,
    balancaAng: 0,
  };

  function setFalando(ativo) {
    anim.falando = Boolean(ativo);
  }

  function dispararAcao() {
    anim.acaoT = 0.92;
  }

  const lerp = (a, b, k) => a + (b - a) * Math.min(1, k);

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;
    const kSuave = Math.min(1, dt * 8.5);
    const kRapido = Math.min(1, dt * 14.0);

    // Transição suave para o modo conversa (sem trancos!)
    anim.falaPeso = lerp(anim.falaPeso, anim.falando ? 1 : 0, dt * 6.5);
    const fw = anim.falaPeso;

    // Piscada carismática dos olhos!
    anim.piscaT -= dt;
    let escOlho = 1;
    if (anim.piscaT < 0) {
      if (anim.piscaT > -0.12) escOlho = 0.08;
      else anim.piscaT = (anim.falando ? 2.0 : 2.8) + Math.random() * 2.8;
    }
    for (const o of olhos) o.scale.y = escOlho;

    const resp = Math.sin(t * 2.1);
    const respSec = Math.sin(t * 1.05);
    const atacando = anim.acaoT > 0;

    // --- BOCA ARTICULADA (ritmo orgânico de fala / proclamação!) ---
    let bocaAlvo = 0;
    if (atacando) {
      const pA = 1 - anim.acaoT / 0.92;
      bocaAlvo = pA < 0.55 ? 0.55 + Math.sin(pA * 18) * 0.35 : (1 - pA) * 0.9;
    } else if (fw > 0.02) {
      // Mistura de 3 senoides pra cadência natural de sílabas + pequenas pausas
      const pausa = Math.sin(t * 2.1) > -0.62 ? 1 : 0.15;
      const silaba = Math.max(0, Math.sin(t * 12.5) * 0.55 + Math.sin(t * 19.3) * 0.32 + Math.sin(t * 6.8) * 0.25 + 0.30);
      bocaAlvo = Math.min(1, silaba * pausa) * fw;
    }
    anim.bocaAtual = lerp(anim.bocaAtual, bocaAlvo, kRapido);
    const ab = anim.bocaAtual;
    if (ab > 0.06) {
      bocaFechada.visible = false;
      bocaAbertaG.visible = true;
      bocaAbertaG.scale.set(0.88 + ab * 0.28, 0.22 + ab * 0.98, 1);
    } else {
      bocaFechada.visible = true;
      bocaAbertaG.visible = false;
    }
    cavanhaque.position.y = -0.118 - ab * 0.014;
    for (const bg of bigodes) {
      bg.mesh.rotation.z = -bg.lado * (Math.PI * 0.44 - ab * 0.08);
    }

    // --- ALVOS FLUIDOS DE CORPO, CABEÇA E BRAÇOS ---
    const raizYAlvo = 0.88 + (andando ? Math.abs(Math.sin(t * 7.8)) * 0.042 : resp * 0.012 + fw * Math.sin(t * 4.2) * 0.008);
    raiz.position.y = lerp(raiz.position.y, raizYAlvo, kSuave);

    let trX = andando ? 0.065 : resp * 0.018 + fw * Math.sin(t * 2.8) * 0.035;
    let trY = fw * Math.sin(t * 1.45) * 0.14;
    let trZ = fw * Math.sin(t * 1.9) * 0.035;

    // Cabeça expressiva (olha pros lados, inclina e acena suavemente quando conversa!)
    let cabX = -0.02 + resp * 0.02 + fw * (Math.sin(t * 4.4) * 0.075 + Math.sin(t * 2.1) * 0.04);
    let cabY = Math.sin(t * 0.92) * 0.11 + fw * Math.sin(t * 1.85) * 0.19;
    let cabZ = Math.sin(t * 1.35) * 0.035 + fw * Math.sin(t * 2.45) * 0.10;

    // Braços e punhos
    let bEOmbX, bEOmbZ, bECotX, bEMaoX = 0, bEMaoZ = 0;
    let bDOmbX, bDOmbZ, bDCotX, bDMaoX = 0, bDMaoZ = 0;

    if (andando) {
      const s = Math.sin(t * 7.8);
      pernaE.quad.rotation.x = lerp(pernaE.quad.rotation.x, s * 0.48, kRapido);
      pernaD.quad.rotation.x = lerp(pernaD.quad.rotation.x, -s * 0.48, kRapido);
      pernaE.joelho.rotation.x = lerp(pernaE.joelho.rotation.x, Math.max(0, -s * 0.38), kRapido);
      pernaD.joelho.rotation.x = lerp(pernaD.joelho.rotation.x, Math.max(0, s * 0.38), kRapido);

      bEOmbX = -0.38 - s * 0.16;
      bEOmbZ = 0.08;
      bECotX = -0.58;
      bDOmbX = -0.24 + s * 0.22;
      bDOmbZ = -0.08;
      bDCotX = -0.34;
    } else {
      pernaE.quad.rotation.x = lerp(pernaE.quad.rotation.x, 0, kSuave);
      pernaD.quad.rotation.x = lerp(pernaD.quad.rotation.x, 0, kSuave);
      pernaE.joelho.rotation.x = lerp(pernaE.joelho.rotation.x, 0, kSuave);
      pernaD.joelho.rotation.x = lerp(pernaD.joelho.rotation.x, 0, kSuave);

      // Base idle imponente + camada fluida de conversa (pergaminho + cetro gesticulando!)
      const gFalaE = Math.sin(t * 3.1);
      const gFalaD = Math.sin(t * 2.6 + 0.9);

      bEOmbX = -0.42 + respSec * 0.05 + fw * (-0.22 + gFalaE * 0.16);
      bEOmbZ = 0.08 + fw * (0.08 + Math.sin(t * 2.2) * 0.07);
      bECotX = -0.62 + resp * 0.04 + fw * (-0.12 + Math.cos(t * 3.1) * 0.14);
      bEMaoX = fw * Math.sin(t * 3.8) * 0.18;
      bEMaoZ = fw * Math.cos(t * 2.6) * 0.14;

      bDOmbX = -0.26 - resp * 0.05 + fw * (-0.34 + gFalaD * 0.24);
      bDOmbZ = -0.08 - fw * (0.10 + Math.sin(t * 2.0) * 0.08);
      bDCotX = -0.34 + respSec * 0.04 + fw * (-0.24 + Math.cos(t * 2.6) * 0.18);
      bDMaoX = fw * Math.sin(t * 3.4) * 0.20;
      bDMaoZ = fw * Math.sin(t * 2.3) * 0.12;
    }

    if (atacando) {
      anim.acaoT = Math.max(0, anim.acaoT - dt);
      const p = 1 - anim.acaoT / 0.92;
      // Fase 1 (0..0.42): ergue cetro e pergaminho proclamando a lei!
      // Fase 2 (0.42..1.0): BATE o cetro no chão soltando onda de faíscas douradas!
      const ergue = p < 0.42 ? Math.sin((p / 0.42) * Math.PI * 0.5) : Math.cos(((p - 0.42) / 0.58) * Math.PI * 0.5);
      const bate = p >= 0.38 ? Math.sin(Math.min(1, (p - 0.38) / 0.22) * Math.PI) : 0;

      bEOmbX = -0.45 - ergue * 0.72;
      bECotX = -0.52 + ergue * 0.22;
      bDOmbX = p < 0.42 ? -0.25 - ergue * 1.28 : -0.14 + bate * 0.48;
      bDCotX = -0.32 + ergue * 0.25;
      trY = Math.sin(p * Math.PI) * 0.18;
      cabX = -ergue * 0.12 + bate * 0.14;

      luzCetro.intensity = 1.6 + (p >= 0.42 ? (1 - (p - 0.42) / 0.58) * 4.2 : ergue * 1.8);

      if (p >= 0.42) {
        const q = (p - 0.42) / 0.58;
        for (const f of faiscas) {
          f.mesh.visible = true;
          const r = 0.22 + q * 0.95 * f.vel;
          const a = f.ang + q * 2.8;
          f.mesh.position.set(Math.cos(a) * r, 0.12 + Math.sin(q * Math.PI) * f.alt, Math.sin(a) * r);
          f.mesh.rotation.y += dt * 5;
          f.mesh.scale.setScalar(1.25 * (1 - q * 0.75));
        }
      } else {
        for (const f of faiscas) f.mesh.visible = false;
      }
    } else {
      luzCetro.intensity = 1.45 + Math.sin(t * 4.0) * 0.25 + fw * 0.35;
      for (const f of faiscas) f.mesh.visible = false;
    }

    // Aplica interpolação fluida em todas as juntas (zero pulo entre estados!)
    const kJunta = atacando ? kRapido : kSuave;
    tronco.rotation.x = lerp(tronco.rotation.x, trX, kJunta);
    tronco.rotation.y = lerp(tronco.rotation.y, trY, kJunta);
    tronco.rotation.z = lerp(tronco.rotation.z, trZ, kJunta);

    cabecaGrupo.rotation.x = lerp(cabecaGrupo.rotation.x, cabX, kSuave);
    cabecaGrupo.rotation.y = lerp(cabecaGrupo.rotation.y, cabY, kSuave);
    cabecaGrupo.rotation.z = lerp(cabecaGrupo.rotation.z, cabZ, kSuave);

    bracoE.ombro.rotation.x = lerp(bracoE.ombro.rotation.x, bEOmbX, kJunta);
    bracoE.ombro.rotation.z = lerp(bracoE.ombro.rotation.z, bEOmbZ, kJunta);
    bracoE.cotovelo.rotation.x = lerp(bracoE.cotovelo.rotation.x, bECotX, kJunta);
    bracoE.mao.rotation.x = lerp(bracoE.mao.rotation.x, bEMaoX, kSuave);
    bracoE.mao.rotation.z = lerp(bracoE.mao.rotation.z, bEMaoZ, kSuave);

    bracoD.ombro.rotation.x = lerp(bracoD.ombro.rotation.x, bDOmbX, kJunta);
    bracoD.ombro.rotation.z = lerp(bracoD.ombro.rotation.z, bDOmbZ, kJunta);
    bracoD.cotovelo.rotation.x = lerp(bracoD.cotovelo.rotation.x, bDCotX, kJunta);
    bracoD.mao.rotation.x = lerp(bracoD.mao.rotation.x, bDMaoX, kSuave);
    bracoD.mao.rotation.z = lerp(bracoD.mao.rotation.z, bDMaoZ, kSuave);

    // Física leve de mola na capa nobre
    const capaAlvoX = (andando ? 0.34 : 0.09) + Math.sin(t * (andando ? 7.8 : 2.3)) * 0.065 + (atacando ? 0.14 : 0);
    anim.capaVelX += (capaAlvoX - anim.capaRotX) * Math.min(1, dt * 18);
    anim.capaVelX *= Math.pow(0.18, dt);
    anim.capaRotX += anim.capaVelX * dt * 5;
    capaGrupo.rotation.x = anim.capaRotX;
    capaGrupo.rotation.z = lerp(capaGrupo.rotation.z, -trY * 0.45 + Math.sin(t * 1.9) * 0.03, kSuave);

    // Balança do cetro oscilando suavemente + pratos contrabalançados pela gravidade
    cristalCetro.rotation.y += dt * (atacando ? 5.5 : 2.4 + fw * 1.4);
    const balAlvo = Math.sin(t * (2.6 + fw * 2.2)) * (0.10 + fw * 0.10) + (atacando ? Math.sin(t * 14) * 0.24 : 0);
    anim.balancaAng = lerp(anim.balancaAng, balAlvo, dt * 7);
    balancaGrupo.rotation.z = anim.balancaAng;
    for (const pr of pratosBalanca) {
      pr.rotation.z = -anim.balancaAng * 0.85;
    }

    equip.atualizarArmas(dt, t, atacando);
  }

  return {
    root,
    id: 'prefeito',
    slots: { cabeca: cabecaGrupo, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAcao,
    setFalando,
    isFalando: () => anim.falando,
    setFaccao,
    setCorOlhos: () => {},
    setChapeu: () => {},
    setArma,
    setEscudo,
  };
}

// ============================================================================
// BOSS 1 DA DUNGEON: LICH REI DA FENDA (~2,6× maior que o boneco normal)
// - Levita sobre um manto rasgado, costelas expostas com alma pulsando no peito
// - Coroa de espinhos, cajado com orbe arcano e esfera de magia na mão esquerda
// - atualizar(dt, andando): respiração pesada, levitação, manto ondulando, runas orbitando
// - dispararAtaque(tipo?): alterna 'area' (golpe do cajado no chão + onda) e 'raio' (raio arcano)
//   opts.aoAtaque({ tipo, origem, alvo, raio }) é chamado no impacto (posições em coordenadas do mundo)
// ============================================================================
const PALETA_BOSS = {
  umbra: { magia: 0xa46cff, magiaEm: 0x6a1cff, alma: 0x5cfff0, almaEm: 0x18d8c8, trim: 0x3a2a70, trimEm: 0x2a0c6a, onda: 0x9a5cff },
  solaris: { magia: 0xffa040, magiaEm: 0xff4a08, alma: 0xffe070, almaEm: 0xffa010, trim: 0x6a2418, trimEm: 0x5a1004, onda: 0xff8a2a },
  neutro: { magia: 0xf0c456, magiaEm: 0xb88218, alma: 0xfff0b0, almaEm: 0xd8a020, trim: 0x5a4a30, trimEm: 0x3a2808, onda: 0xf0c456 },
};

// Sorteia um item da lista sem repetir o anterior (variação de ataques/gestos dos bosses)
function sortearSemRepetir(lista, ultimo) {
  const ops = lista.filter((x) => x !== ultimo);
  return ops[Math.floor(Math.random() * ops.length)];
}

export function criarBossLich(opts = {}) {
  const ESCALA = opts.escala ?? 2.6;
  let pal = PALETA_BOSS[opts.faccao] || PALETA_BOSS.umbra;
  const root = new THREE.Group();
  root.name = 'boss_lich';

  // ---------- Materiais ----------
  const matManto = matPS1(0x2c2440, 'manto_arcano', { doubleSide: true });
  const matMantoBorda = matPS1(pal.trim, 'manto_arcano', { emissive: pal.trimEm, emissiveIntensity: 0.9, doubleSide: true });
  const matOsso = matPS1(0xd2c6a8, 'pedra');
  const matOssoEsc = matPS1(0x9a8e74, 'pedra');
  const matMetal = matPS1(0x2a2a36, 'metal');
  const matOuro = matPS1(0xc89a3a, 'metal', { emissive: 0x3a2404, emissiveIntensity: 0.6 });
  const matMagia = matPS1(pal.magia, 'ruido', { semTextura: true, emissive: pal.magiaEm, emissiveIntensity: 2.8 });
  const matAlma = matPS1(pal.alma, 'ruido', { semTextura: true, emissive: pal.almaEm, emissiveIntensity: 2.6 });
  const matMadeira = matPS1(0x2a1e16, 'madeira');

  // Sombra no chão (fica no root, não sobe com a levitação)
  const sombra = criarSombra(0.5 * ESCALA * 0.62);
  root.add(sombra);

  // Corpo escalado (todo o modelo é construído em escala de boneco normal e depois ampliado)
  const corpo = new THREE.Group();
  corpo.scale.setScalar(ESCALA);
  root.add(corpo);
  const raiz = new THREE.Group(); // sobe/desce com a levitação
  corpo.add(raiz);

  // ---------- Manto (saia rasgada flutuante) ----------
  const saia = meshPS1(new THREE.CylinderGeometry(0.24, 0.5, 0.95, 9, 1, true), matManto, 0.5);
  saia.position.y = 0.58;
  raiz.add(saia);
  // Faixa rúnica na frente do manto + barra brilhante
  const faixa = meshPS1(new THREE.BoxGeometry(0.16, 0.9, 0.02), matMantoBorda, 0.3);
  faixa.position.set(0, 0.6, 0.38);
  faixa.rotation.x = -0.26;
  raiz.add(faixa);
  for (let i = 0; i < 4; i++) {
    const runa = new THREE.Mesh(new THREE.BoxGeometry(0.08 - (i % 2) * 0.03, 0.025, 0.01), matMagia);
    runa.position.set(0, 0.88 - i * 0.17, 0.32 + i * 0.045);
    runa.rotation.x = -0.26;
    raiz.add(runa);
  }
  const barra = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.012, 3, 18), matMagia);
  barra.rotation.x = Math.PI / 2;
  barra.position.y = 0.13;
  raiz.add(barra);
  const cinto = meshPS1(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 9), matMantoBorda, 0.3);
  cinto.position.y = 1.03;
  raiz.add(cinto);
  const fivela = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.03), matMagia);
  fivela.position.set(0, 1.03, 0.25);
  raiz.add(fivela);

  const tiras = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const pivo = new THREE.Group();
    pivo.position.set(Math.cos(a) * 0.46, 0.14, Math.sin(a) * 0.46);
    pivo.rotation.y = -a + Math.PI / 2;
    const comp = 0.32 + (i % 3) * 0.1;
    const tira = meshPS1(new THREE.BoxGeometry(0.15, comp, 0.02), i % 2 ? matManto : matMantoBorda, 0.25);
    tira.position.y = -comp / 2;
    pivo.add(tira);
    raiz.add(pivo);
    tiras.push({ pivo, fase: i * 0.7, base: 0.18 });
  }

  // Correntes penduradas no cinto
  for (const lado of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const elo = meshPS1(new THREE.TorusGeometry(0.025, 0.008, 3, 6), matMetal, 0.1);
      elo.position.set(lado * 0.2, 0.98 - k * 0.05, 0.16);
      elo.rotation.y = k % 2 ? Math.PI / 2 : 0;
      raiz.add(elo);
    }
  }

  // ---------- Tronco: coluna + costelas + alma pulsante ----------
  const tronco = new THREE.Group();
  tronco.position.y = 1.06;
  raiz.add(tronco);
  const peito = new THREE.Group(); // escala com a respiração
  tronco.add(peito);
  const coluna = meshPS1(new THREE.CylinderGeometry(0.035, 0.04, 0.5, 5), matOssoEsc, 0.2);
  coluna.position.set(0, 0.25, -0.08);
  peito.add(coluna);
  for (let i = 0; i < 5; i++) {
    const r = 0.16 - Math.abs(i - 2) * 0.012;
    const costela = meshPS1(new THREE.TorusGeometry(r, 0.016, 3, 9, Math.PI * 1.25), matOsso, 0.15);
    costela.position.set(0, 0.1 + i * 0.075, -0.04);
    costela.rotation.set(Math.PI / 2, 0, Math.PI * 1.375);
    peito.add(costela);
  }
  const esterno = meshPS1(new THREE.BoxGeometry(0.04, 0.3, 0.03), matOsso, 0.15);
  esterno.position.set(0, 0.26, 0.12);
  peito.add(esterno);
  const alma = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), matAlma);
  alma.position.set(0, 0.24, 0.0);
  peito.add(alma);
  const luzAlma = new THREE.PointLight(pal.alma, 1.6, 2.4, 1.6);
  luzAlma.position.set(0, 0.24, 0.12);
  peito.add(luzAlma);

  // Gola alta do manto atrás da cabeça + ombreiras com espinhos
  const gola = meshPS1(new THREE.CylinderGeometry(0.3, 0.19, 0.4, 8, 1, true, Math.PI * 0.45, Math.PI * 1.1), matMantoBorda, 0.3);
  gola.position.set(0, 0.66, -0.04);
  tronco.add(gola);
  const capa = meshPS1(new THREE.CylinderGeometry(0.24, 0.44, 0.95, 8, 1, true, Math.PI * 0.62, Math.PI * 0.76), matManto, 0.4);
  capa.position.set(0, -0.02, -0.06);
  tronco.add(capa);
  const ombreiras = [];
  for (const lado of [-1, 1]) {
    const omb = new THREE.Group();
    omb.position.set(lado * 0.24, 0.5, 0);
    const casco = meshPS1(new THREE.SphereGeometry(0.13, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), matMetal, 0.2);
    casco.scale.set(1.15, 0.8, 1);
    const borda = meshPS1(new THREE.TorusGeometry(0.13, 0.015, 3, 8), matOuro, 0.1);
    borda.rotation.x = Math.PI / 2;
    omb.add(casco, borda);
    for (let k = 0; k < 3; k++) {
      const esp = meshPS1(new THREE.ConeGeometry(0.03, 0.18 - k * 0.03, 4), matOssoEsc, 0.1);
      esp.position.set(lado * (0.03 + k * 0.04), 0.1 - k * 0.02, -0.03 + k * 0.03);
      esp.rotation.z = -lado * (0.35 + k * 0.25);
      omb.add(esp);
    }
    tronco.add(omb);
    ombreiras.push(omb);
  }

  // ---------- Cabeça: crânio + coroa de espinhos ----------
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 0.72, 0.02);
  tronco.add(cabeca);
  const cranio = construirCranioPS1({ escala: 1.15, corOlho: pal.alma, corOlhoEmissive: pal.almaEm, matOsso, matOssoSombra: matOssoEsc });
  cabeca.add(cranio.grupo);
  const coroa = new THREE.Group();
  coroa.position.y = 0.11;
  cabeca.add(coroa);
  const aro = meshPS1(new THREE.CylinderGeometry(0.115, 0.125, 0.045, 8), matOuro, 0.15);
  coroa.add(aro);
  const gemasCoroa = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const alt = i === 0 ? 0.2 : (i % 2 ? 0.1 : 0.15);
    const esp = meshPS1(new THREE.ConeGeometry(0.024, alt, 4), matOuro, 0.1);
    esp.position.set(Math.sin(a) * 0.115, alt / 2 + 0.02, Math.cos(a) * 0.115);
    esp.rotation.x = Math.cos(a) * 0.18;
    esp.rotation.z = -Math.sin(a) * 0.18;
    coroa.add(esp);
    if (i % 2 === 0) {
      const gema = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), matMagia);
      gema.position.set(Math.sin(a) * 0.125, 0.0, Math.cos(a) * 0.125);
      coroa.add(gema);
      gemasCoroa.push(gema);
    }
  }

  // ---------- Braços esqueléticos ----------
  function criarBraco(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.27, 0.46, 0);
    tronco.add(ombro);
    const manga = meshPS1(new THREE.CylinderGeometry(0.07, 0.12, 0.3, 6, 1, true), matManto, 0.2);
    manga.position.y = -0.14;
    ombro.add(manga);
    const umero = meshPS1(new THREE.CylinderGeometry(0.022, 0.02, 0.3, 4), matOsso, 0.15);
    umero.position.y = -0.17;
    ombro.add(umero);
    const cotovelo = new THREE.Group();
    cotovelo.position.y = -0.32;
    ombro.add(cotovelo);
    const radio = meshPS1(new THREE.CylinderGeometry(0.018, 0.016, 0.28, 4), matOsso, 0.15);
    radio.position.y = -0.14;
    cotovelo.add(radio);
    const pulseira = meshPS1(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6), matOuro, 0.1);
    pulseira.position.y = -0.24;
    cotovelo.add(pulseira);
    const mao = new THREE.Group();
    mao.position.y = -0.3;
    cotovelo.add(mao);
    const palma = meshPS1(new THREE.BoxGeometry(0.06, 0.05, 0.035), matOsso, 0.1);
    mao.add(palma);
    for (let f = 0; f < 4; f++) {
      const dedo = meshPS1(new THREE.ConeGeometry(0.009, 0.08, 3), matOssoEsc, 0.05);
      dedo.position.set((f - 1.5) * 0.016, -0.06, 0.01);
      dedo.rotation.x = Math.PI + 0.3;
      mao.add(dedo);
    }
    return { ombro, cotovelo, mao };
  }
  const bracoD = criarBraco(-1);
  const bracoE = criarBraco(1);

  // Cajado na mão direita (crânio-gaiola + orbe + anel flutuante)
  const cajado = new THREE.Group();
  cajado.position.set(0, -0.02, 0.02);
  bracoD.mao.add(cajado);
  const haste = meshPS1(new THREE.CylinderGeometry(0.018, 0.024, 1.9, 5), matMadeira, 0.3);
  haste.position.y = 0.2;
  cajado.add(haste);
  const pontaInf = meshPS1(new THREE.ConeGeometry(0.03, 0.12, 4), matOuro, 0.1);
  pontaInf.position.y = -0.8;
  pontaInf.rotation.x = Math.PI;
  cajado.add(pontaInf);
  const topoCajado = new THREE.Group();
  topoCajado.position.y = 1.18;
  cajado.add(topoCajado);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const garra = meshPS1(new THREE.ConeGeometry(0.02, 0.24, 3), matOssoEsc, 0.08);
    garra.position.set(Math.cos(a) * 0.07, 0.05, Math.sin(a) * 0.07);
    garra.rotation.z = -Math.cos(a) * 0.45;
    garra.rotation.x = Math.sin(a) * 0.45;
    topoCajado.add(garra);
  }
  const orbe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), matMagia);
  orbe.position.y = 0.07;
  topoCajado.add(orbe);
  const anelOrbe = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.008, 3, 12), matMagia);
  anelOrbe.position.y = 0.07;
  topoCajado.add(anelOrbe);
  const luzOrbe = new THREE.PointLight(pal.magia, 1.8, 3.2, 1.6);
  luzOrbe.position.y = 0.07;
  topoCajado.add(luzOrbe);

  // Esfera arcana flutuando sobre a mão esquerda
  const esferaMao = new THREE.Group();
  esferaMao.position.set(0, 0.02, 0.1);
  bracoE.mao.add(esferaMao);
  const esfera = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), matAlma);
  esferaMao.add(esfera);
  const anelEsfera = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.006, 3, 10), matAlma);
  esferaMao.add(anelEsfera);

  // ---------- Runas orbitando o Lich ----------
  const runas = [];
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), i % 2 ? matMagia : matAlma);
    r.scale.set(0.6, 1.4, 0.6);
    raiz.add(r);
    runas.push({ mesh: r, fase: (i / 5) * Math.PI * 2, alt: 0.9 + (i % 3) * 0.22 });
  }

  // ---------- Efeitos próprios do ataque (sem depender do vfx3d) ----------
  const matOnda = new THREE.MeshBasicMaterial({ color: pal.onda, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 28), matOnda);
  onda.rotation.x = -Math.PI / 2;
  onda.position.y = 0.04;
  onda.visible = false;
  root.add(onda);
  const matRaio = new THREE.MeshBasicMaterial({ color: pal.magia, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const raio = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), matRaio);
  raio.visible = false;
  root.add(raio);
  const nucleoRaio = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  raio.add(nucleoRaio);
  nucleoRaio.scale.set(0.4, 0.4, 1);

  // ---------- Facção e olhos ----------
  function aplicarPaleta() {
    matMagia.color.setHex(pal.magia);
    matMagia.emissive.setHex(pal.magiaEm);
    matAlma.color.setHex(pal.alma);
    matAlma.emissive.setHex(pal.almaEm);
    matMantoBorda.color.setHex(pal.trim);
    matMantoBorda.emissive.setHex(pal.trimEm);
    luzAlma.color.setHex(pal.alma);
    luzOrbe.color.setHex(pal.magia);
    matOnda.color.setHex(pal.onda);
    matRaio.color.setHex(pal.magia);
    cranio.setCorOlhos(pal.alma, pal.almaEm);
  }
  function setFaccao(id) {
    pal = PALETA_BOSS[id] || PALETA_BOSS.umbra;
    aplicarPaleta();
  }
  function setCorOlhos(modo) {
    if (modo === 'fogo') cranio.setCorOlhos(0xff8c1a, 0xff4500);
    else if (modo === 'roxo') cranio.setCorOlhos(0xd855ff, 0x9018ff);
    else if (modo === 'ciano') cranio.setCorOlhos(0x4effe0, 0x22ffd8);
    else cranio.setCorOlhos(pal.alma, pal.almaEm);
  }

  // ---------- Animação ----------
  // 4 ataques sorteados sem repetir + velocidade/lado/intensidade variando a cada golpe
  const ATAQUES_LICH = ['area', 'raio', 'chuva', 'leque'];
  const DUR_LICH = { area: 1.9, raio: 1.9, chuva: 2.3, leque: 1.9 };
  const GESTOS_LICH = ['olhar', 'risada', 'cajado'];
  const anim = {
    t: Math.random() * 10, ataqueT: 0, dur: 1.9, vel: 1, lado: 1, var: 0.5, tipo: 'area', ultimo: '',
    impactou: false, ondaT: 0, raioT: 0, gesto: null, ultGesto: '', proxGesto: 3 + Math.random() * 3,
  };
  const _v1 = new THREE.Vector3();
  const _v2 = new THREE.Vector3();

  function dispararAtaque(tipo) {
    if (anim.ataqueT > 0) return;
    anim.tipo = tipo || sortearSemRepetir(ATAQUES_LICH, anim.ultimo);
    anim.ultimo = anim.tipo;
    anim.vel = 0.85 + Math.random() * 0.35;
    anim.lado = Math.random() < 0.5 ? -1 : 1;
    anim.var = Math.random();
    anim.dur = DUR_LICH[anim.tipo] || 1.9;
    anim.ataqueT = anim.dur;
    anim.impactou = false;
    anim.gesto = null;
  }

  function avisar(ev) {
    if (opts.aoAtaque) opts.aoAtaque({ faccao: opts.faccao || 'umbra', var: anim.var, ...ev });
  }

  function getPontoOrbe(alvo = new THREE.Vector3()) {
    return orbe.getWorldPosition(alvo);
  }

  function impacto() {
    root.updateMatrixWorld(true);
    const origem = getPontoOrbe(_v1).clone();
    const E = ESCALA * 0.62;
    if (anim.tipo === 'area') {
      anim.ondaT = 0.9;
      onda.visible = true;
      const alvo = root.localToWorld(_v2.set(0, 0.05, 0.9 * ESCALA * 0.4)).clone();
      avisar({ tipo: 'area', origem, alvo, raio: 2.6 * E });
    } else if (anim.tipo === 'raio') {
      anim.raioT = 0.55;
      raio.visible = true;
      const alvo = root.localToWorld(_v2.set(0, 0.05, 3.2 * E)).clone();
      avisar({ tipo: 'raio', origem, alvo, raio: 0.6 * ESCALA });
    } else if (anim.tipo === 'chuva') {
      // Chuva de meteoros arcanos em volta de um ponto à frente (sorteado de um lado)
      const cx = anim.lado * (0.3 + anim.var * 0.8) * E;
      const cz = (2.0 + anim.var * 0.8) * E;
      const alvos = [];
      const n = 5 + Math.round(anim.var * 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 1.5 * E;
        alvos.push(root.localToWorld(new THREE.Vector3(cx + Math.cos(a) * r, 0.05, cz + Math.sin(a) * r)));
      }
      avisar({ tipo: 'chuva', origem, alvo: alvos[0].clone(), alvos, raio: 1.5 * E });
    } else {
      // Leque: rajada de orbes varrendo de um lado ao outro
      const alvos = [];
      const n = 4 + Math.round(anim.var * 2);
      for (let i = 0; i < n; i++) {
        const a = anim.lado * (-0.65 + (i / (n - 1)) * 1.3);
        const d = (3.0 + Math.random() * 0.6) * E;
        alvos.push(root.localToWorld(new THREE.Vector3(Math.sin(a) * d, 0.05, Math.cos(a) * d)));
      }
      avisar({ tipo: 'leque', origem, alvo: alvos[0].clone(), alvos, raio: 0.5 * ESCALA });
    }
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;

    // Levitação pesada + sombra respirando
    const flut = Math.sin(t * 1.3) * 0.05 + (andando ? Math.abs(Math.sin(t * 2.6)) * 0.03 : 0);
    raiz.position.y = 0.2 + flut;
    sombra.scale.setScalar(1 - flut * 1.6);
    sombra.material.opacity = 0.5 - flut * 1.2;

    // Respiração pesada (peito expande, ombros sobem)
    const resp = Math.sin(t * 1.05);
    peito.scale.set(1 + resp * 0.05, 1 + resp * 0.03, 1 + resp * 0.06);
    for (const o of ombreiras) o.position.y = 0.5 + resp * 0.012;
    tronco.rotation.x = (andando ? 0.16 : 0.04) + resp * 0.015;
    tronco.rotation.y = 0;
    cabeca.rotation.y = Math.sin(t * 0.45) * 0.28;
    cabeca.rotation.x = -0.06 + Math.sin(t * 0.9) * 0.04;
    cranio.mandibula.rotation.x = 0.05 + Math.max(0, Math.sin(t * 0.7)) * 0.08;

    // Manto ondulando
    const vel = andando ? 6.0 : 2.4;
    for (const tr of tiras) {
      tr.pivo.rotation.x = tr.base + (andando ? -0.25 : 0) + Math.sin(t * vel + tr.fase) * 0.2;
    }

    // Brilhos
    const pulso = 0.5 + Math.sin(t * 2.2) * 0.5;
    matAlma.emissiveIntensity = 2.0 + pulso * 1.4;
    luzAlma.intensity = 1.2 + pulso * 0.9;
    alma.rotation.y = t * 1.2;
    alma.scale.setScalar(1 + resp * 0.15);
    anelOrbe.rotation.x = t * 1.6;
    anelOrbe.rotation.y = t * 0.9;
    anelEsfera.rotation.x = t * 2.1;
    esfera.position.y = Math.sin(t * 2.8) * 0.02;
    for (const g of gemasCoroa) g.rotation.y = t * 2;

    // Braços em pose de idle
    bracoD.ombro.rotation.set(-0.35 + resp * 0.03, 0, 0.18);
    bracoD.cotovelo.rotation.x = -0.75;
    bracoE.ombro.rotation.set(-0.55 + Math.sin(t * 1.4) * 0.06, 0, -0.32);
    bracoE.cotovelo.rotation.x = -1.05;
    cajado.rotation.x = 0.75;

    let velRunas = 0.8;
    let raioRunas = 0.62;
    let carga = 0;

    // ---------- Ataque ----------
    if (anim.ataqueT > 0) {
      anim.ataqueT = Math.max(0, anim.ataqueT - dt * anim.vel);
      const p = 1 - anim.ataqueT / anim.dur;
      const ease = (x) => x * x * (3 - 2 * x);
      if (anim.tipo === 'chuva') {
        // Ergue os dois braços pro céu, flutua mais alto e invoca os meteoros
        if (p < 0.4) {
          const k = ease(p / 0.4);
          carga = k;
          bracoD.ombro.rotation.x = -0.35 - k * 2.5;
          bracoE.ombro.rotation.x = -0.55 - k * 2.4;
          bracoE.ombro.rotation.z = -0.32 - k * 0.35;
          bracoD.ombro.rotation.z = 0.18 + k * 0.2;
          tronco.rotation.x = -k * 0.22;
          cabeca.rotation.x = -0.06 - k * 0.4;
          cabeca.rotation.y *= 1 - k;
          raiz.position.y += k * 0.3;
        } else if (p < 0.72) {
          carga = 1;
          const tr = Math.sin(t * 38) * 0.03;
          bracoD.ombro.rotation.x = -2.85 + tr;
          bracoE.ombro.rotation.x = -2.95 - tr;
          bracoE.ombro.rotation.z = -0.67;
          bracoD.ombro.rotation.z = 0.38;
          tronco.rotation.x = -0.22;
          cabeca.rotation.x = -0.46;
          cabeca.rotation.y = 0;
          raiz.position.y += 0.3 + Math.sin(t * 9) * 0.02;
          if (p >= 0.44 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else {
          const k = ease((p - 0.72) / 0.28);
          carga = 1 - k;
          bracoD.ombro.rotation.x = -2.85 + k * 2.5;
          bracoE.ombro.rotation.x = -2.95 + k * 2.4;
          tronco.rotation.x = -0.22 * (1 - k) + 0.04 * k;
          cabeca.rotation.x = -0.46 * (1 - k) - 0.06 * k;
          raiz.position.y += 0.3 * (1 - k);
        }
      } else if (anim.tipo === 'leque') {
        // Gira o tronco pra um lado, carrega e varre o cajado soltando a rajada
        const L = anim.lado;
        if (p < 0.38) {
          const k = ease(p / 0.38);
          carga = k;
          tronco.rotation.y = L * k * 0.7;
          bracoD.ombro.rotation.x = -0.35 - k * 1.35;
          bracoD.ombro.rotation.z = 0.18 + k * 0.4;
          bracoD.cotovelo.rotation.x = -0.75 + k * 0.6;
          bracoE.ombro.rotation.x = -0.55 - k * 0.5;
          cabeca.rotation.y = L * k * 0.4;
        } else if (p < 0.64) {
          const s = ease((p - 0.38) / 0.26);
          carga = 1;
          tronco.rotation.y = L * (0.7 - s * 1.4);
          bracoD.ombro.rotation.x = -1.7;
          bracoD.ombro.rotation.z = 0.58 - s * 0.5;
          bracoD.cotovelo.rotation.x = -0.15;
          bracoE.ombro.rotation.x = -1.05;
          cajado.rotation.x = 1.4;
          cabeca.rotation.y = L * (0.4 - s * 0.8);
          if (s >= 0.08 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else {
          const k = ease((p - 0.64) / 0.36);
          carga = 1 - k;
          tronco.rotation.y = -L * 0.7 * (1 - k);
          bracoD.ombro.rotation.x = -1.7 + k * 1.35;
          bracoD.ombro.rotation.z = 0.08 + k * 0.1;
          bracoE.ombro.rotation.x = -1.05 + k * 0.5;
          cajado.rotation.x = 1.4 - k * 0.65;
          cabeca.rotation.y = -L * 0.4 * (1 - k);
        }
      } else if (anim.tipo === 'area') {
        if (p < 0.45) {
          // Carrega: ergue o cajado acima da cabeça
          const k = ease(p / 0.45);
          carga = k;
          bracoD.ombro.rotation.x = -0.35 - k * 2.4;
          bracoD.ombro.rotation.z = 0.18 - k * 0.1;
          bracoD.cotovelo.rotation.x = -0.75 + k * 0.45;
          bracoE.ombro.rotation.x = -0.55 - k * 1.6;
          tronco.rotation.x = -k * 0.18;
          raiz.position.y += k * 0.12;
        } else if (p < 0.58) {
          // Desce o cajado com tudo no chão
          const k = ease((p - 0.45) / 0.13);
          carga = 1 - k * 0.3;
          bracoD.ombro.rotation.x = -2.75 + k * 2.2;
          bracoD.cotovelo.rotation.x = -0.3 - k * 0.2;
          bracoE.ombro.rotation.x = -2.15 + k * 1.4;
          tronco.rotation.x = -0.18 + k * 0.5;
          raiz.position.y += 0.12 - k * 0.2;
          if (k >= 0.95 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else {
          // Recupera
          const k = ease((p - 0.58) / 0.42);
          carga = 0.7 * (1 - k);
          bracoD.ombro.rotation.x = -0.55 + k * 0.2;
          bracoE.ombro.rotation.x = -0.75 + k * 0.2;
          tronco.rotation.x = 0.32 * (1 - k) + 0.04 * k;
          raiz.position.y -= 0.08 * (1 - k);
        }
      } else {
        // Raio arcano: aponta o cajado pra frente e dispara
        if (p < 0.4) {
          const k = ease(p / 0.4);
          carga = k;
          bracoD.ombro.rotation.x = -0.35 - k * 1.25;
          bracoD.cotovelo.rotation.x = -0.75 + k * 0.7;
          bracoE.ombro.rotation.x = -0.55 - k * 0.9;
          bracoE.ombro.rotation.z = -0.32 + k * 0.2;
          cabeca.rotation.y *= 1 - k;
        } else if (p < 0.72) {
          carga = 1;
          bracoD.ombro.rotation.x = -1.6 + Math.sin(t * 40) * 0.02;
          bracoD.cotovelo.rotation.x = -0.05;
          bracoE.ombro.rotation.x = -1.45;
          tronco.rotation.x = -0.08;
          cabeca.rotation.y = 0;
          cajado.rotation.x = 1.55;
          if (!anim.impactou) { anim.impactou = true; impacto(); }
        } else {
          const k = ease((p - 0.72) / 0.28);
          carga = 1 - k;
          bracoD.ombro.rotation.x = -1.6 + k * 1.25;
          bracoE.ombro.rotation.x = -1.45 + k * 0.9;
          cajado.rotation.x = 1.55 - k * 0.8;
        }
      }
      velRunas = 0.8 + carga * 5;
      raioRunas = 0.62 - carga * 0.3;
    }

    // ---------- Gestos de idle sorteados (olhar em volta, risada, bater o cajado) ----------
    if (anim.ataqueT <= 0 && !anim.gesto) {
      anim.proxGesto -= dt;
      if (anim.proxGesto <= 0 && !andando) {
        const tipo = sortearSemRepetir(GESTOS_LICH, anim.ultGesto);
        anim.ultGesto = tipo;
        anim.gesto = { tipo, t: 0, dur: tipo === 'risada' ? 2.0 : 1.7, lado: Math.random() < 0.5 ? -1 : 1 };
        anim.proxGesto = 4 + Math.random() * 5;
      }
    }
    if (anim.gesto) {
      const g = anim.gesto;
      g.t += dt;
      const k = Math.sin(Math.min(1, g.t / g.dur) * Math.PI); // 0 → 1 → 0
      if (g.tipo === 'olhar') {
        cabeca.rotation.y = cabeca.rotation.y * (1 - k) + g.lado * 0.8 * k;
        cabeca.rotation.x += k * 0.08;
        carga = Math.max(carga, k * 0.45);
      } else if (g.tipo === 'risada') {
        const sac = Math.sin(g.t * 28);
        cabeca.rotation.x = -0.06 - k * 0.42;
        cranio.mandibula.rotation.x = 0.05 + k * (0.22 + sac * 0.08);
        for (const o of ombreiras) o.position.y += sac * 0.014 * k;
        tronco.rotation.x -= k * 0.12;
        carga = Math.max(carga, k * 0.3);
      } else {
        // Ergue o cajado e bate no chão no meio do gesto
        const u = Math.min(1, g.t / g.dur);
        const sobe = u < 0.5 ? Math.sin((u / 0.5) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.5) * 8);
        bracoD.ombro.rotation.x = -0.35 - sobe * 0.7;
        raiz.position.y += sobe * 0.04;
        if (u > 0.5 && u < 0.62) carga = Math.max(carga, 0.9);
      }
      if (g.t >= g.dur) anim.gesto = null;
    }

    // Carga deixa orbe, olhos e coroa mais fortes
    orbe.scale.setScalar(1 + carga * 0.9 + Math.sin(t * 6) * 0.06);
    matMagia.emissiveIntensity = 2.6 + carga * 3.5 + Math.sin(t * 5) * 0.3;
    luzOrbe.intensity = 1.5 + carga * 4;
    anim.carga = carga;
    if (cranio.matOlho) cranio.matOlho.emissiveIntensity = 2.2 + carga * 3;

    for (const r of runas) {
      const a = r.fase + t * velRunas;
      r.mesh.position.set(Math.cos(a) * raioRunas, r.alt + Math.sin(t * 2 + r.fase) * 0.06, Math.sin(a) * raioRunas);
      r.mesh.rotation.y = t * 3;
    }

    // Onda de choque própria
    if (anim.ondaT > 0) {
      anim.ondaT = Math.max(0, anim.ondaT - dt);
      const k = 1 - anim.ondaT / 0.9;
      const r = 0.3 + k * 2.6 * ESCALA * 0.62;
      onda.scale.set(r, r, r);
      onda.position.z = 0.9 * ESCALA * 0.4;
      matOnda.opacity = (1 - k) * 0.9;
      if (anim.ondaT === 0) onda.visible = false;
    }

    // Raio arcano próprio (do orbe até o chão à frente)
    if (anim.raioT > 0) {
      anim.raioT = Math.max(0, anim.raioT - dt);
      root.updateMatrixWorld(true);
      const de = root.worldToLocal(getPontoOrbe(_v1));
      const para = _v2.set(0, 0.05, 3.2 * ESCALA * 0.62);
      raio.position.copy(de);
      raio.lookAt(root.localToWorld(para.clone()));
      const len = de.distanceTo(para);
      const k = anim.raioT / 0.55;
      const larg = (0.06 + Math.sin(t * 60) * 0.015) * ESCALA * k;
      raio.scale.set(larg, larg, len);
      matRaio.opacity = Math.min(1, k * 1.6);
      nucleoRaio.material.opacity = Math.min(1, k * 1.8);
      if (anim.raioT === 0) raio.visible = false;
    }
  }

  aplicarPaleta();
  if (opts.corOlhos) setCorOlhos(opts.corOlhos);

  return {
    root,
    id: 'boss_lich',
    ehBoss: true,
    escala: ESCALA,
    alturaFoco: 1.25 * ESCALA,
    slots: { cabeca, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAtaque,
    dispararAcao: () => dispararAtaque(),
    getPontoOrbe,
    // Âncoras pros efeitos do catálogo/jogo (rastro do cajado, aura, carga de magia)
    pontosFX: { ponta: orbe, base: pontaInf, mao: esfera, chao: raiz },
    getEstadoFX: () => ({ atacando: anim.ataqueT > 0, tipo: anim.tipo, carga: anim.carga || 0, dur: anim.dur / anim.vel }),
    setAoAtaque: (fn) => { opts.aoAtaque = fn; },
    setFaccao,
    setCorOlhos,
    // O Boss usa o próprio cajado: ignora chapéu, arma e escudo da loja
    setChapeu: () => {},
    setArma: () => {},
    setEscudo: () => {},
  };
}

// ============================================================================
// BOSS 2 DA DUNGEON: RAINHA TECELÃ DO ABISMO (mulher-aranha, ~2,4× o boneco)
// - Tronco de mulher em armadura-espartilho de quitina com filigrana dourada,
//   cabelo longo, tiara de chifres e 4 olhinhos de aranha na testa
// - Corpo de aranha com 8 patas articuladas (3 juntas cada) e abdômen que PULSA
//   como um coração (batida dupla) com veias e marca de ampulheta brilhando
// - atualizar(dt, andando): respiração, pulsação, cabelo, marcha das 8 patas
// - dispararAtaque(tipo?): alterna 'area' (empina e crava as patas no chão) e
//   'teia' (lança uma bola de teia com as mãos)
//   opts.aoAtaque({ tipo, origem, alvo, raio }) no impacto (coordenadas do mundo)
// ============================================================================
const PALETA_ARANHA = {
  umbra: { veia: 0xc070ff, veiaEm: 0x8a1cff, olho: 0xff5af0, olhoEm: 0xd010c8, quitina: 0x5a4478, quitinaEm: 0x2a0c48, trim: 0xb89048, labios: 0x6a1040 },
  solaris: { veia: 0xff8a30, veiaEm: 0xff3a08, olho: 0xffd040, olhoEm: 0xff7a00, quitina: 0x784030, quitinaEm: 0x401204, trim: 0xe0b050, labios: 0x8a1418 },
  neutro: { veia: 0xf0c456, veiaEm: 0xb88218, olho: 0xfff0b0, olhoEm: 0xd8a020, quitina: 0x6a5a4a, quitinaEm: 0x2a1e10, trim: 0xf0c456, labios: 0x7a2030 },
};

export function criarBossAranha(opts = {}) {
  const ESCALA = opts.escala ?? 2.4;
  let pal = PALETA_ARANHA[opts.faccao] || PALETA_ARANHA.umbra;
  const root = new THREE.Group();
  root.name = 'boss_aranha';

  // ---------- Materiais ----------
  const matQuitina = matPS1(pal.quitina, 'cristal_armadura', { emissive: pal.quitinaEm, emissiveIntensity: 0.6 });
  const matQuitinaEsc = matPS1(0x2e2238, 'cristal_armadura', { emissive: 0x140820, emissiveIntensity: 0.5 });
  const matPele = matPS1(0xe6c4b8, 'pele', { emissive: 0x3a2020, emissiveIntensity: 0.35 });
  const matCorpete = matPS1(0x4a2a60, 'couro', { emissive: 0x1a0828, emissiveIntensity: 0.4 });
  const matOuro = matPS1(pal.trim, 'metal', { emissive: 0x3a2404, emissiveIntensity: 0.5 });
  const matCabelo = matPS1(0x2a1c3a, 'tecido', { emissive: 0x100818, emissiveIntensity: 0.4 });
  const matVeia = matPS1(pal.veia, 'ruido', { semTextura: true, emissive: pal.veiaEm, emissiveIntensity: 2.4 });
  const matOlho = matPS1(pal.olho, 'ruido', { semTextura: true, emissive: pal.olhoEm, emissiveIntensity: 2.6 });
  const matLabios = matPS1(pal.labios, 'ruido', { semTextura: true });
  const matSeda = matPS1(0xd8d0e8, 'tecido', { emissive: 0x2a2440, emissiveIntensity: 0.4, doubleSide: true });

  const sombra = criarSombra(0.95 * ESCALA * 0.62);
  sombra.scale.z = 1.3;
  root.add(sombra);

  const corpo = new THREE.Group();
  corpo.scale.setScalar(ESCALA);
  root.add(corpo);
  const raiz = new THREE.Group(); // sobe/desce e inclina (empinar no ataque)
  raiz.position.y = 0;
  corpo.add(raiz);

  // ---------- Cefalotórax ----------
  const cefalo = meshPS1(new THREE.SphereGeometry(1, 8, 6), matQuitina, 0.3);
  cefalo.scale.set(0.4, 0.24, 0.5);
  cefalo.position.set(0, 0.56, 0.12);
  raiz.add(cefalo);
  // Placas de quitina em cima
  for (let i = 0; i < 3; i++) {
    const placa = meshPS1(new THREE.BoxGeometry(0.34 - i * 0.07, 0.04, 0.16), matQuitinaEsc, 0.2);
    placa.position.set(0, 0.77 - i * 0.015, 0.22 - i * 0.18);
    placa.rotation.x = -0.12 + i * 0.12;
    raiz.add(placa);
  }

  // ---------- Abdômen pulsante ----------
  const abdomenPivo = new THREE.Group();
  abdomenPivo.position.set(0, 0.66, -0.3);
  raiz.add(abdomenPivo);
  const abdomen = new THREE.Group();
  abdomen.position.set(0, 0.12, -0.5);
  abdomenPivo.add(abdomen);
  const bolsa = meshPS1(new THREE.SphereGeometry(1, 10, 8), matQuitina, 0.35);
  bolsa.scale.set(0.46, 0.4, 0.6);
  abdomen.add(bolsa);
  // Veias: anéis parciais em volta do abdômen
  const veias = [];
  for (let i = 0; i < 5; i++) {
    const z = -0.42 + i * 0.2;
    const k = Math.sqrt(Math.max(0, 1 - (z / 0.6) ** 2));
    const veia = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 3, 14, Math.PI * 1.25), matVeia);
    veia.scale.set(0.47 * k, 0.41 * k, 1);
    veia.position.z = z;
    veia.rotation.z = Math.PI * 1.875 - Math.PI * 0.5;
    abdomen.add(veia);
    veias.push(veia);
  }
  // Veia central ao longo do dorso
  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1.0), matVeia);
  dorsal.position.set(0, 0.4, 0);
  abdomen.add(dorsal);
  // Marca de ampulheta brilhante nas costas
  const ampulheta = new THREE.Group();
  ampulheta.position.set(0, 0.3, -0.38);
  ampulheta.rotation.x = -0.75;
  for (const s of [1, -1]) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 3), matVeia);
    tri.position.y = s * 0.07;
    tri.rotation.z = s > 0 ? Math.PI : 0;
    ampulheta.add(tri);
  }
  abdomen.add(ampulheta);
  // Espinhos no dorso + fiandeiras na ponta
  for (let i = 0; i < 5; i++) {
    const esp = meshPS1(new THREE.ConeGeometry(0.035, 0.16, 4), matQuitinaEsc, 0.1);
    const z = 0.36 - i * 0.18;
    esp.position.set(0, 0.38 * Math.sqrt(Math.max(0.15, 1 - (z / 0.6) ** 2)) + 0.05, z);
    esp.rotation.x = -0.35;
    abdomen.add(esp);
  }
  for (const lx of [-0.06, 0.06]) {
    const fi = meshPS1(new THREE.ConeGeometry(0.03, 0.12, 4), matQuitinaEsc, 0.1);
    fi.position.set(lx, -0.08, -0.62);
    fi.rotation.x = -Math.PI / 2 - 0.4;
    abdomen.add(fi);
  }
  const luzAbdomen = new THREE.PointLight(pal.veia, 2.2, 3.0 * ESCALA, 1.4);
  luzAbdomen.position.set(0, 0.5, 0);
  abdomen.add(luzAbdomen);

  // ---------- 8 patas articuladas ----------
  const patas = [];
  const ANG = [-0.95, -0.35, 0.25, 0.85]; // da frente pra trás (lado direito)
  const ZS = [0.32, 0.18, 0.04, -0.1];
  const geoFemur = new THREE.CylinderGeometry(0.035, 0.05, 1, 5).rotateZ(-Math.PI / 2).translate(0.5, 0, 0);
  const geoTibia = new THREE.CylinderGeometry(0.02, 0.035, 1, 5).rotateZ(-Math.PI / 2).translate(0.5, 0, 0);
  for (const lado of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const quadril = new THREE.Group();
      quadril.position.set(lado * 0.28, 0.55, ZS[i]);
      const angBase = lado > 0 ? ANG[i] : Math.PI - ANG[i];
      quadril.rotation.y = angBase;
      raiz.add(quadril);
      const elev = new THREE.Group();
      quadril.add(elev);
      const lenF = 0.6 - Math.abs(i - 1.5) * 0.04;
      const lenT = 0.86 - Math.abs(i - 1.5) * 0.04;
      const femur = meshPS1(geoFemur, matQuitina, 0.2);
      femur.scale.set(lenF, 1, 1);
      elev.add(femur);
      const joelho = new THREE.Group();
      joelho.position.x = lenF;
      elev.add(joelho);
      const bola = meshPS1(new THREE.IcosahedronGeometry(0.055, 0), matQuitinaEsc, 0.1);
      joelho.add(bola);
      const espJ = meshPS1(new THREE.ConeGeometry(0.025, 0.14, 4), matQuitinaEsc, 0.08);
      espJ.position.y = 0.08;
      joelho.add(espJ);
      const tibia = meshPS1(geoTibia, matQuitinaEsc, 0.2);
      tibia.scale.set(lenT, 1, 1);
      joelho.add(tibia);
      // Faixa de veia brilhando na tíbia
      const faixa = new THREE.Mesh(new THREE.BoxGeometry(lenT * 0.5, 0.012, 0.012), matVeia);
      faixa.position.set(lenT * 0.4, 0.028, 0);
      joelho.add(faixa);
      const pe = new THREE.Group();
      pe.position.x = lenT;
      joelho.add(pe);
      const garra = meshPS1(new THREE.ConeGeometry(0.022, 0.16, 4), matOuro, 0.06);
      garra.rotation.z = Math.PI / 2 + 0.9;
      garra.position.set(0.04, -0.05, 0);
      pe.add(garra);
      patas.push({ lado, i, quadril, elev, joelho, pe, angBase, grupoA: (i + (lado > 0 ? 0 : 1)) % 2 === 0, fase: i * 0.9 + (lado > 0 ? 0 : 0.4) });
    }
  }

  // Quelíceras/presas na frente do cefalotórax
  const presas = [];
  for (const lx of [-0.07, 0.07]) {
    const presa = meshPS1(new THREE.ConeGeometry(0.03, 0.16, 4), matOuro, 0.06);
    presa.position.set(lx, 0.44, 0.58);
    presa.rotation.x = Math.PI + 0.5;
    raiz.add(presa);
    // ponta da presa (de onde pinga o veneno)
    const ponta = new THREE.Object3D();
    ponta.position.y = -0.08;
    presa.add(ponta);
    presas.push(ponta);
  }

  // ---------- Tronco feminino ----------
  const tronco = new THREE.Group();
  tronco.position.set(0, 0.7, 0.44);
  raiz.add(tronco);
  // Junção quitina → quadril
  const juncao = meshPS1(new THREE.CylinderGeometry(0.15, 0.22, 0.18, 8), matQuitina, 0.2);
  juncao.position.y = 0.05;
  tronco.add(juncao);
  const cinturaG = new THREE.Group();
  cinturaG.position.y = 0.14;
  tronco.add(cinturaG);
  const cintura = meshPS1(new THREE.CylinderGeometry(0.105, 0.15, 0.2, 8), matCorpete, 0.2);
  cintura.position.y = 0.08;
  cinturaG.add(cintura);
  const peito = new THREE.Group(); // respira
  peito.position.y = 0.27;
  cinturaG.add(peito);
  const torax = meshPS1(new THREE.CylinderGeometry(0.15, 0.11, 0.24, 8), matCorpete, 0.2);
  peito.add(torax);
  // Busto coberto pelo corpete de quitina (elegante, sem nudez)
  for (const lx of [-0.065, 0.065]) {
    const taca = meshPS1(new THREE.SphereGeometry(0.075, 7, 5), matQuitina, 0.12);
    taca.scale.set(1, 0.9, 0.8);
    taca.position.set(lx, 0.04, 0.09);
    peito.add(taca);
  }
  // Filigrana dourada do espartilho
  const decote = meshPS1(new THREE.TorusGeometry(0.15, 0.01, 3, 12, Math.PI), matOuro, 0.08);
  decote.position.set(0, 0.06, 0.02);
  decote.rotation.set(-0.15, 0, Math.PI);
  peito.add(decote);
  for (let i = 0; i < 4; i++) {
    const laco = meshPS1(new THREE.BoxGeometry(0.1 - i * 0.012, 0.012, 0.01), matOuro, 0.06);
    laco.position.set(0, -0.08 - i * 0.05, 0.13 - i * 0.004);
    peito.add(laco);
  }
  const gema = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), matVeia);
  gema.position.set(0, 0.02, 0.165);
  peito.add(gema);
  // Gola em leque de espinhos de quitina atrás do pescoço
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.4;
    const esp = meshPS1(new THREE.ConeGeometry(0.022, 0.28 - Math.abs(i - 4) * 0.025, 4), i % 2 ? matQuitinaEsc : matQuitina, 0.08);
    esp.position.set(Math.sin(a) * 0.13, 0.2 + Math.cos(a) * 0.08, -0.07);
    esp.rotation.z = -a * 0.85;
    esp.rotation.x = -0.35;
    peito.add(esp);
  }
  // Ombros e pescoço
  const ombros = meshPS1(new THREE.BoxGeometry(0.32, 0.05, 0.12), matPele, 0.12);
  ombros.position.y = 0.13;
  peito.add(ombros);
  const pescoco = meshPS1(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 6), matPele, 0.1);
  pescoco.position.y = 0.2;
  peito.add(pescoco);
  const colar = meshPS1(new THREE.TorusGeometry(0.048, 0.01, 3, 10), matOuro, 0.06);
  colar.position.y = 0.19;
  colar.rotation.x = Math.PI / 2;
  peito.add(colar);

  // ---------- Cabeça ----------
  const cabeca = new THREE.Group();
  cabeca.position.y = 0.33;
  peito.add(cabeca);
  const rosto = meshPS1(new THREE.SphereGeometry(0.085, 8, 6), matPele, 0.1);
  rosto.scale.set(0.92, 1.12, 0.95);
  cabeca.add(rosto);
  const queixo = meshPS1(new THREE.ConeGeometry(0.05, 0.06, 6), matPele, 0.06);
  queixo.position.set(0, -0.085, 0.02);
  queixo.rotation.x = Math.PI;
  cabeca.add(queixo);
  for (const lx of [-0.032, 0.032]) {
    const olho = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.013, 0.01), matOlho);
    olho.position.set(lx, 0.008, 0.08);
    olho.rotation.z = lx > 0 ? -0.18 : 0.18;
    cabeca.add(olho);
  }
  // 4 olhinhos de aranha na testa
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.008, 0), matOlho);
    o.position.set((i - 1.5) * 0.02, 0.055 - Math.abs(i - 1.5) * 0.006, 0.074);
    cabeca.add(o);
  }
  const boca = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.01), matLabios);
  boca.position.set(0, -0.045, 0.078);
  cabeca.add(boca);
  const luzOlhos = new THREE.PointLight(pal.olho, 1.0, 1.2 * ESCALA, 1.6);
  luzOlhos.position.set(0, 0.02, 0.2);
  cabeca.add(luzOlhos);

  // Cabelo longo: calota + mechas que balançam
  const calota = meshPS1(new THREE.SphereGeometry(0.095, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), matCabelo, 0.1);
  calota.position.set(0, 0.012, -0.008);
  cabeca.add(calota);
  const mechas = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * Math.PI * 1.15; // arco por trás da cabeça, de uma orelha à outra
    const pivo = new THREE.Group();
    pivo.position.set(Math.sin(a) * 0.088, 0.02, -Math.cos(a) * 0.088);
    const comp = 0.36 + (i % 3) * 0.06 - Math.abs(i - 4) * 0.015;
    const mecha = meshPS1(new THREE.BoxGeometry(0.04, comp, 0.02), matCabelo, 0.08);
    mecha.position.y = -comp / 2;
    pivo.add(mecha);
    pivo.rotation.y = -a;
    cabeca.add(pivo);
    mechas.push({ pivo, fase: i * 0.6 });
  }
  // Tiara de chifres de quitina curvados pra trás
  const tiara = new THREE.Group();
  tiara.position.y = 0.075;
  cabeca.add(tiara);
  const aroTiara = meshPS1(new THREE.TorusGeometry(0.075, 0.008, 3, 12, Math.PI), matOuro, 0.05);
  aroTiara.rotation.set(-Math.PI / 2 + 0.3, 0, 0);
  tiara.add(aroTiara);
  for (const lx of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const chifre = meshPS1(new THREE.ConeGeometry(0.018 - k * 0.003, 0.2 - k * 0.04, 4), matQuitinaEsc, 0.06);
      chifre.position.set(lx * (0.04 + k * 0.022), 0.06 - k * 0.012, -0.02 - k * 0.012);
      chifre.rotation.set(-0.55 - k * 0.15, 0, -lx * (0.25 + k * 0.2));
      tiara.add(chifre);
    }
  }
  const gemaTiara = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), matVeia);
  gemaTiara.position.set(0, 0.012, 0.07);
  tiara.add(gemaTiara);

  // ---------- Braços com manoplas-garra ----------
  function criarBraco(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.16, 0.12, 0);
    peito.add(ombro);
    const ombreira = meshPS1(new THREE.SphereGeometry(0.05, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), matQuitina, 0.06);
    ombreira.scale.set(1.2, 0.8, 1);
    ombro.add(ombreira);
    const espO = meshPS1(new THREE.ConeGeometry(0.014, 0.1, 4), matQuitinaEsc, 0.04);
    espO.position.set(lado * 0.03, 0.05, 0);
    espO.rotation.z = -lado * 0.6;
    ombro.add(espO);
    const braco = meshPS1(new THREE.CylinderGeometry(0.026, 0.022, 0.2, 6), matPele, 0.06);
    braco.position.y = -0.11;
    ombro.add(braco);
    const cotovelo = new THREE.Group();
    cotovelo.position.y = -0.21;
    ombro.add(cotovelo);
    const manopla = meshPS1(new THREE.CylinderGeometry(0.03, 0.022, 0.2, 6), matQuitina, 0.06);
    manopla.position.y = -0.1;
    cotovelo.add(manopla);
    const veiaB = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.14, 0.008), matVeia);
    veiaB.position.set(0, -0.1, 0.03);
    cotovelo.add(veiaB);
    const mao = new THREE.Group();
    mao.position.y = -0.21;
    cotovelo.add(mao);
    for (let f = 0; f < 4; f++) {
      const g = meshPS1(new THREE.ConeGeometry(0.007, 0.08, 3), matOuro, 0.03);
      g.position.set((f - 1.5) * 0.011, -0.04, 0.008);
      g.rotation.x = Math.PI + 0.25;
      mao.add(g);
    }
    return { ombro, cotovelo, mao };
  }
  const bracoD = criarBraco(-1);
  const bracoE = criarBraco(1);

  // Fios de seda pendurados entre as patas da frente (detalhe)
  for (const lado of [-1, 1]) {
    const fio = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), matSeda);
    fio.position.set(lado * 0.36, 0.62, 0.3);
    fio.rotation.y = lado * 0.9;
    matSeda.transparent = true;
    matSeda.opacity = 0.35;
    raiz.add(fio);
  }

  // Bola de teia que aparece entre as mãos no ataque
  const bolaTeia = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), matSeda);
  bolaTeia.visible = false;
  peito.add(bolaTeia);

  // ---------- Facção / olhos ----------
  function aplicarPaleta() {
    matQuitina.color.setHex(pal.quitina);
    matQuitina.emissive.setHex(pal.quitinaEm);
    matVeia.color.setHex(pal.veia);
    matVeia.emissive.setHex(pal.veiaEm);
    matOlho.color.setHex(pal.olho);
    matOlho.emissive.setHex(pal.olhoEm);
    matOuro.color.setHex(pal.trim);
    matLabios.color.setHex(pal.labios);
    luzAbdomen.color.setHex(pal.veia);
    luzOlhos.color.setHex(pal.olho);
  }
  function setFaccao(id) {
    pal = PALETA_ARANHA[id] || PALETA_ARANHA.umbra;
    aplicarPaleta();
  }
  function setCorOlhos(modo) {
    const mapa = { fogo: [0xff8c1a, 0xff4500], roxo: [0xd855ff, 0x9018ff], ciano: [0x4effe0, 0x22ffd8] };
    const c = mapa[modo] || [pal.olho, pal.olhoEm];
    matOlho.color.setHex(c[0]);
    matOlho.emissive.setHex(c[1]);
    luzOlhos.color.setHex(c[0]);
  }

  // ---------- Animação ----------
  // 4 ataques sorteados sem repetir + velocidade/lado/intensidade variando a cada golpe
  const ATAQUES = ['area', 'teia', 'investida', 'veneno'];
  const DUR = { area: 1.7, teia: 1.5, investida: 1.35, veneno: 1.8 };
  const GESTOS = ['cabelo', 'patas', 'sibilo'];
  const anim = {
    t: Math.random() * 10, ataqueT: 0, dur: 1, vel: 1, lado: 1, var: 0.5, tipo: 'area', ultimo: '',
    impactou: false, gesto: null, ultGesto: '', proxGesto: 3 + Math.random() * 3,
  };
  const _v = new THREE.Vector3();

  function dispararAtaque(tipo) {
    if (anim.ataqueT > 0) return;
    anim.tipo = tipo || sortearSemRepetir(ATAQUES, anim.ultimo);
    anim.ultimo = anim.tipo;
    anim.vel = 0.85 + Math.random() * 0.35;
    anim.lado = Math.random() < 0.5 ? -1 : 1;
    anim.var = Math.random();
    anim.dur = DUR[anim.tipo] || 1.6;
    anim.ataqueT = anim.dur;
    anim.impactou = false;
    anim.gesto = null;
  }

  function avisar(ev) {
    if (opts.aoAtaque) opts.aoAtaque({ faccao: opts.faccao || 'umbra', var: anim.var, ...ev });
  }

  function getPontoMaos(alvo = new THREE.Vector3()) {
    root.updateMatrixWorld(true);
    return peito.localToWorld(alvo.set(0, 0.0, 0.32));
  }

  function impacto() {
    root.updateMatrixWorld(true);
    if (anim.tipo === 'area') {
      const alvo = root.localToWorld(_v.set(0, 0.05, 1.2 * ESCALA)).clone();
      avisar({ tipo: 'area', origem: alvo.clone(), alvo, raio: 1.3 * ESCALA });
    } else if (anim.tipo === 'teia') {
      const origem = getPontoMaos(new THREE.Vector3());
      const alvo = root.localToWorld(_v.set(anim.lado * anim.var * 0.6 * ESCALA, 0.05, (3.0 + anim.var * 0.8) * ESCALA)).clone();
      avisar({ tipo: 'teia', origem, alvo, raio: 0.9 * ESCALA });
    } else if (anim.tipo === 'investida') {
      // Bote: crava as patas da frente e as presas logo à frente
      const alvo = root.localToWorld(_v.set(0, 0.05, 1.75 * ESCALA)).clone();
      avisar({ tipo: 'investida', origem: alvo.clone(), alvo, raio: 0.75 * ESCALA });
    } else {
      // Veneno: o abdômen sobe por cima do corpo e borrifa gotas em arco
      const origem = abdomen.localToWorld(new THREE.Vector3(0, 0.15, -0.55));
      const alvos = [];
      const n = 3 + Math.round(anim.var * 2);
      for (let i = 0; i < n; i++) {
        const a = anim.lado * (-0.5 + (i / (n - 1)) * 1.0) + (Math.random() - 0.5) * 0.15;
        const d = (2.4 + Math.random() * 1.2) * ESCALA;
        alvos.push(root.localToWorld(new THREE.Vector3(Math.sin(a) * d, 0.05, Math.cos(a) * d)));
      }
      avisar({ tipo: 'veneno', origem, alvo: alvos[0].clone(), alvos, raio: 0.55 * ESCALA });
    }
  }

  // Batida de coração dupla (tum-tum ... pausa)
  function batida(t) {
    const c = (t * 0.95) % 1;
    const b1 = Math.exp(-((c - 0.08) ** 2) / 0.002);
    const b2 = Math.exp(-((c - 0.26) ** 2) / 0.003) * 0.7;
    return b1 + b2;
  }

  function atualizar(dt, andando = false) {
    anim.t += dt;
    const t = anim.t;
    const pulso = batida(t);

    // Abdômen pulsando + veias acendendo em cada batida
    abdomen.scale.set(1 + pulso * 0.07, 1 + pulso * 0.09, 1 + pulso * 0.05);
    abdomenPivo.rotation.x = -0.18 + Math.sin(t * 0.8) * 0.04 + (andando ? Math.sin(t * 7) * 0.03 : 0);
    abdomenPivo.rotation.y = Math.sin(t * 0.6) * 0.06;
    matVeia.emissiveIntensity = 1.6 + pulso * 3.2;
    luzAbdomen.intensity = 0.9 + pulso * 2.2;
    for (let i = 0; i < veias.length; i++) {
      veias[i].scale.x = veias[i].scale.y * (0.47 / 0.41) * (1 + pulso * 0.02);
    }

    // Respiração do tronco, cabelo e cabeça
    const resp = Math.sin(t * 1.6);
    peito.scale.set(1 + resp * 0.025, 1 + resp * 0.02, 1 + resp * 0.03);
    cinturaG.rotation.z = Math.sin(t * 0.7) * 0.06;
    cinturaG.rotation.x = 0.04 + Math.sin(t * 0.9) * 0.03;
    cabeca.rotation.y = Math.sin(t * 0.5) * 0.3;
    cabeca.rotation.z = Math.sin(t * 0.7 + 1) * 0.06;
    for (const m of mechas) {
      m.pivo.rotation.x = 0.15 + Math.sin(t * 1.8 + m.fase) * 0.08 + (andando ? 0.2 : 0);
    }
    matOlho.emissiveIntensity = 2.2 + Math.sin(t * 3) * 0.5;

    // Braços: pose elegante (uma mão perto do quadril, outra levemente erguida)
    bracoD.ombro.rotation.set(-0.15 + Math.sin(t * 1.1) * 0.05, 0, 0.35);
    bracoD.cotovelo.rotation.x = -0.6;
    bracoE.ombro.rotation.set(-0.45 + Math.sin(t * 1.3 + 1) * 0.07, 0, -0.5);
    bracoE.cotovelo.rotation.x = -1.2;

    // Corpo: leve balanço; andando sobe e desce com a marcha
    raiz.position.y = Math.sin(t * 1.6) * 0.01 + (andando ? Math.abs(Math.sin(t * 7)) * 0.025 : 0);
    raiz.rotation.x = 0;
    raiz.position.z = 0;

    // Patas: marcha alternada (grupo A e B) ou tremidinhas no idle
    const vel = 7;
    for (const p of patas) {
      let elev = 0.75;
      let dobra = -1.9;
      let giro = 0;
      if (andando) {
        const fase = t * vel + (p.grupoA ? 0 : Math.PI);
        const sobe = Math.max(0, Math.sin(fase));
        elev += sobe * 0.35;
        dobra += sobe * 0.25;
        giro = Math.cos(fase) * 0.2;
      } else {
        elev += Math.sin(t * 2.3 + p.fase) * 0.02;
        // Tremidinha aleatória de uma pata de vez em quando
        if (Math.sin(t * 0.9 + p.fase * 3) > 0.97) elev += 0.1;
      }
      p.estado = { elev, dobra, giro };
    }

    // ---------- Ataques ----------
    let carga = 0;
    if (anim.ataqueT > 0) {
      anim.ataqueT = Math.max(0, anim.ataqueT - dt * anim.vel);
      const pr = 1 - anim.ataqueT / anim.dur;
      const ease = (x) => x * x * (3 - 2 * x);
      if (anim.tipo === 'investida') {
        // Encolhe pra trás, dá o bote pra frente cravando as patas e volta
        let z = 0, incl = 0, frente = 0, cint = 0, bracos = 0;
        if (pr < 0.4) {
          const k = ease(pr / 0.4);
          z = -k * 0.16; incl = -k * 0.12; frente = k * 0.55; cint = -k * 0.22; bracos = -k * 0.4; carga = k;
          raiz.position.y -= k * 0.05;
        } else if (pr < 0.55) {
          const s = ease((pr - 0.4) / 0.15);
          z = -0.16 + s * 0.52; incl = -0.12 + s * 0.36; frente = 0.55 - s * 0.95; cint = -0.22 + s * 0.55; bracos = -0.4 + s * 1.6; carga = 1;
          if (s >= 0.9 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else {
          const k = ease((pr - 0.55) / 0.45);
          z = 0.36 * (1 - k); incl = 0.24 * (1 - k); frente = -0.4 * (1 - k); cint = 0.33 * (1 - k); bracos = 1.2 * (1 - k); carga = 1 - k;
        }
        raiz.position.z = z;
        raiz.rotation.x = incl;
        cinturaG.rotation.x = cint;
        for (const p of patas) {
          if (p.i <= 1) { p.estado.elev += frente * (p.i === 0 ? 1 : 0.6); p.estado.dobra += Math.max(0, frente) * 0.6; }
        }
        bracoD.ombro.rotation.x = -0.15 - bracos * 1.1;
        bracoE.ombro.rotation.x = -0.45 - bracos * 0.9;
        bracoD.ombro.rotation.z = 0.35 - Math.max(0, bracos) * 0.3;
        bracoE.ombro.rotation.z = -0.5 + Math.max(0, bracos) * 0.4;
        cabeca.rotation.x = Math.max(0, bracos) * 0.15;
      } else if (anim.tipo === 'veneno') {
        // Abdômen sobe por cima do corpo (escorpião), pulsa rápido e borrifa
        let ergue = 0;
        if (pr < 0.45) { const k = ease(pr / 0.45); ergue = k; carga = k; }
        else if (pr < 0.62) {
          const s = (pr - 0.45) / 0.17;
          ergue = 1 - Math.sin(s * Math.PI) * 0.18; carga = 1;
          if (s >= 0.2 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else { const k = ease((pr - 0.62) / 0.38); ergue = 1 - k; carga = 1 - k; }
        abdomenPivo.rotation.x += ergue * 1.15;
        const vib = 1 + Math.sin(t * 34) * 0.05 * carga;
        abdomen.scale.multiplyScalar(vib);
        raiz.rotation.x = ergue * 0.1;
        cinturaG.rotation.z += anim.lado * ergue * 0.18;
        cabeca.rotation.y = cabeca.rotation.y * (1 - ergue) + anim.lado * 0.35 * ergue;
        bracoD.ombro.rotation.z = 0.35 + ergue * 0.5;
        bracoE.ombro.rotation.z = -0.5 - ergue * 0.4;
        for (const p of patas) if (p.i >= 2) p.estado.elev -= ergue * 0.12;
      } else if (anim.tipo === 'area') {
        // Empina nas patas de trás, ergue as da frente e crava no chão
        let emp = 0;
        let ergue = 0;
        if (pr < 0.45) { const k = ease(pr / 0.45); emp = k; ergue = k; carga = k; }
        else if (pr < 0.58) {
          const k = ease((pr - 0.45) / 0.13);
          emp = 1 - k * 1.15; ergue = 1 - k * 1.2; carga = 1;
          if (k >= 0.95 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else { const k = ease((pr - 0.58) / 0.42); emp = -0.15 * (1 - k); ergue = -0.2 * (1 - k); carga = 1 - k; }
        raiz.rotation.x = -emp * 0.42;
        raiz.position.y += Math.max(0, emp) * 0.18;
        raiz.position.z = -Math.max(0, emp) * 0.12;
        for (const p of patas) {
          if (p.i <= 1) {
            p.estado.elev += ergue * (p.i === 0 ? 1.25 : 0.8);
            p.estado.dobra += ergue * 0.9;
            p.estado.giro += (p.lado > 0 ? -1 : 1) * ergue * 0.25;
          } else if (p.i === 3) {
            p.estado.elev -= Math.max(0, emp) * 0.25;
          }
        }
        bracoD.ombro.rotation.x = -0.15 - Math.max(0, ergue) * 1.9;
        bracoE.ombro.rotation.x = -0.45 - Math.max(0, ergue) * 1.6;
        bracoD.ombro.rotation.z = 0.35 + Math.max(0, ergue) * 0.3;
        bracoE.ombro.rotation.z = -0.5 - Math.max(0, ergue) * 0.1;
        cabeca.rotation.x = -Math.max(0, ergue) * 0.25;
      } else {
        // Teia: junta as mãos na frente do peito, carrega a bola e arremessa
        if (pr < 0.5) {
          const k = ease(pr / 0.5);
          carga = k;
          bracoD.ombro.rotation.set(-0.15 - k * 1.1, 0, 0.35 - k * 0.65);
          bracoE.ombro.rotation.set(-0.45 - k * 0.8, 0, -0.5 + k * 0.8);
          bracoD.cotovelo.rotation.x = -0.6 - k * 0.6;
          bracoE.cotovelo.rotation.x = -1.2;
          cinturaG.rotation.x = -k * 0.15;
          bolaTeia.visible = true;
          bolaTeia.position.set(0, 0.0, 0.2);
          bolaTeia.scale.setScalar(0.3 + k * 1.2);
          bolaTeia.rotation.y = t * 6;
        } else if (pr < 0.62) {
          const k = ease((pr - 0.5) / 0.12);
          carga = 1;
          bracoD.ombro.rotation.set(-1.25 - k * 0.35, 0, -0.3);
          bracoE.ombro.rotation.set(-1.25 - k * 0.35, 0, 0.3);
          bracoD.cotovelo.rotation.x = -1.2 + k * 1.1;
          bracoE.cotovelo.rotation.x = -1.2 + k * 1.1;
          cinturaG.rotation.x = -0.15 + k * 0.45;
          bolaTeia.visible = false;
          if (k >= 0.6 && !anim.impactou) { anim.impactou = true; impacto(); }
        } else {
          const k = ease((pr - 0.62) / 0.38);
          carga = 1 - k;
          bracoD.ombro.rotation.set(-1.6 + k * 1.45, 0, -0.3 + k * 0.65);
          bracoE.ombro.rotation.set(-1.6 + k * 1.15, 0, 0.3 - k * 0.8);
          bracoD.cotovelo.rotation.x = -0.1 - k * 0.5;
          bracoE.cotovelo.rotation.x = -0.1 - k * 1.1;
          cinturaG.rotation.x = 0.3 * (1 - k);
        }
        // Abdômen se ergue durante o ataque
        abdomenPivo.rotation.x += carga * 0.35;
      }
    } else {
      bolaTeia.visible = false;
    }

    // ---------- Gestos de idle sorteados (ajeita o cabelo, tamborila as patas, sibila) ----------
    if (anim.ataqueT <= 0 && !anim.gesto) {
      anim.proxGesto -= dt;
      if (anim.proxGesto <= 0 && !andando) {
        const tipo = sortearSemRepetir(GESTOS, anim.ultGesto);
        anim.ultGesto = tipo;
        anim.gesto = { tipo, t: 0, dur: tipo === 'cabelo' ? 2.2 : 1.6, lado: Math.random() < 0.5 ? -1 : 1 };
        anim.proxGesto = 4 + Math.random() * 5;
      }
    }
    if (anim.gesto) {
      const g = anim.gesto;
      g.t += dt;
      const k = Math.sin(Math.min(1, g.t / g.dur) * Math.PI);
      if (g.tipo === 'cabelo') {
        // Leva a mão direita até o cabelo e inclina a cabeça
        bracoD.ombro.rotation.x = -0.15 - k * 2.5;
        bracoD.ombro.rotation.z = 0.35 + k * 0.35;
        bracoD.cotovelo.rotation.x = -0.6 - k * 1.5;
        cabeca.rotation.z = -k * 0.22;
        cabeca.rotation.y *= 1 - k * 0.7;
        for (const m of mechas) m.pivo.rotation.x += k * 0.12 * Math.sin(g.t * 5 + m.fase);
      } else if (g.tipo === 'patas') {
        // Tamborila as patas da frente no chão, uma de cada vez
        for (const p of patas) {
          if (p.i <= 1) p.estado.elev += Math.max(0, Math.sin(g.t * 13 + (p.lado > 0 ? 0 : Math.PI) + p.i)) * 0.28 * k;
        }
      } else {
        // Sibila: inclina pra frente, olhos acendem, abdômen tremendo
        cinturaG.rotation.x += k * 0.25;
        cabeca.rotation.x = -k * 0.12;
        abdomen.scale.multiplyScalar(1 + Math.sin(g.t * 40) * 0.03 * k);
        carga = Math.max(carga, k * 0.6);
      }
      if (g.t >= g.dur) anim.gesto = null;
    }
    matVeia.emissiveIntensity += carga * 2.0;
    matOlho.emissiveIntensity += carga * 2.5;
    luzOlhos.intensity = 0.6 + carga * 1.6;
    anim.carga = carga;

    for (const p of patas) {
      p.elev.rotation.z = p.estado.elev;
      p.joelho.rotation.z = p.estado.dobra;
      p.quadril.rotation.y = p.angBase + (p.lado > 0 ? p.estado.giro : -p.estado.giro);
    }
  }

  aplicarPaleta();
  if (opts.corOlhos) setCorOlhos(opts.corOlhos);

  return {
    root,
    id: 'boss_aranha',
    ehBoss: true,
    escala: ESCALA,
    alturaFoco: 1.25 * ESCALA,
    // Enquadramentos de câmera da vitrine (em metros, já na escala final)
    focos: {
      corpo: { dist: 3.3 * ESCALA, y: 0.75 * ESCALA, x: 0 },
      rosto: { dist: 0.65 * ESCALA, y: 1.64 * ESCALA, x: 0 },
      arma: { dist: 1.9 * ESCALA, y: 0.75 * ESCALA, x: 0 },
    },
    slots: { cabeca, maoD: bracoD.mao, maoE: bracoE.mao, tronco },
    atualizar,
    dispararAtaque,
    dispararAcao: () => dispararAtaque(),
    getPontoMaos,
    // Âncoras pros efeitos do catálogo/jogo (rastro das patas, veneno pingando, carga)
    pontosFX: {
      presas,
      patasFrente: patas.filter((p) => p.i === 0).map((p) => ({ pe: p.pe, joelho: p.joelho })),
      fiandeira: (() => { const o = new THREE.Object3D(); o.position.set(0, 0.15, -0.55); abdomen.add(o); return o; })(),
      peito,
    },
    getEstadoFX: () => ({ atacando: anim.ataqueT > 0, tipo: anim.tipo, carga: anim.carga || 0, dur: anim.dur / anim.vel }),
    setAoAtaque: (fn) => { opts.aoAtaque = fn; },
    setFaccao,
    setCorOlhos,
    setChapeu: () => {},
    setArma: () => {},
    setEscudo: () => {},
  };
}

// Factory unificada de skins
export function criarSkin(id = 'esqueleto', opts = {}) {
  switch (id) {
    case 'boss_aranha': return criarBossAranha(opts);
    case 'boss_lich': return criarBossLich(opts);
    case 'prefeito': return criarPrefeito(opts);
    case 'espectro': return criarSkinEspectro(opts);
    case 'cavaleiro_abissal': return criarSkinCavaleiroAbissal(opts);
    case 'templario_solaris': return criarSkinTemplarioSolaris(opts);
    case 'esqueleto':
    default: return criarSkinEsqueleto(opts);
  }
}

// ============================================================================
// 6 PETS 3D PS1 ANIMADOS
// ============================================================================
export function criarPet(id, opts = {}) {
  const pal = getPaleta(opts.faccao || 'umbra');
  const root = new THREE.Group();
  root.name = `pet_${id}`;

  // 1) CORVO SOMBRIO (melhorado — asas articuladas em 2 seções, cauda em leque, olhos brilhantes)
  if (id === 'corvo') {
    const matPena = matPS1(0x1b1a26, 'tecido');
    const matPenaAzulada = matPS1(0x2c2b44, 'manto_arcano');
    const matBico = matPS1(0xd2a442, 'metal');
    const matOlho = matPS1(pal.brilho, 'ruido', { semTextura: true, emissive: pal.brilhoEmissive, emissiveIntensity: 2.0 });

    const corpoG = new THREE.Group();
    root.add(corpoG);

    const corpo = meshPS1(new THREE.CylinderGeometry(0.065, 0.088, 0.26, 6), matPena, 0.25);
    corpo.rotation.x = Math.PI * 0.42;
    corpoG.add(corpo);

    const peito = meshPS1(new THREE.OctahedronGeometry(0.082, 0), matPenaAzulada, 0.24);
    peito.position.set(0, -0.02, 0.06);
    corpoG.add(peito);

    // Cabeça + bico curvo + olhos brilhantes
    const cab = new THREE.Group();
    cab.position.set(0, 0.095, 0.14);
    corpoG.add(cab);
    cab.add(meshPS1(new THREE.DodecahedronGeometry(0.068, 0), matPena, 0.22));

    const bico1 = meshPS1(new THREE.ConeGeometry(0.026, 0.095, 4), matBico, 0.18);
    bico1.rotation.x = Math.PI * 0.56;
    bico1.position.set(0, -0.01, 0.085);
    cab.add(bico1);

    for (const l of [-1, 1]) {
      const ol = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), matOlho);
      ol.position.set(l * 0.048, 0.014, 0.042);
      cab.add(ol);
    }

    // Cauda em leque (3 penas)
    for (const a of [-0.28, 0, 0.28]) {
      const rabo = meshPS1(new THREE.BoxGeometry(0.045, 0.014, 0.19), matPenaAzulada, 0.24);
      rabo.position.set(Math.sin(a) * 0.05, -0.03, -0.18);
      rabo.rotation.y = a;
      rabo.rotation.x = -0.15;
      corpoG.add(rabo);
    }

    // Asas articuladas (ombro + ponta)
    function criarAsa(lado) {
      const ombro = new THREE.Group();
      ombro.position.set(lado * 0.07, 0.04, 0.02);
      const interna = meshPS1(new THREE.BoxGeometry(0.20, 0.022, 0.15), matPena, 0.26);
      interna.position.x = lado * 0.10;
      ombro.add(interna);

      const ponta = new THREE.Group();
      ponta.position.set(lado * 0.19, 0, -0.01);
      const externa = meshPS1(new THREE.ConeGeometry(0.075, 0.24, 4), matPenaAzulada, 0.26);
      externa.scale.set(1, 1, 0.25);
      externa.rotation.z = -lado * Math.PI / 2;
      externa.position.x = lado * 0.11;
      ponta.add(externa);
      ombro.add(ponta);
      corpoG.add(ombro);
      return { ombro, ponta };
    }
    const asaE = criarAsa(-1);
    const asaD = criarAsa(1);

    // Posição padrão ao lado do personagem (altura do ombro)
    const offsetPadrao = new THREE.Vector3(-0.62, 1.54, 0.12);
    root.position.copy(offsetPadrao);

    return {
      root,
      id,
      offsetPadrao,
      alturaFoco: 0.0,
      setFaccao(f) {
        const p = getPaleta(f);
        matOlho.color.setHex(p.brilho);
        matOlho.emissive.setHex(p.brilhoEmissive);
      },
      atualizar(dt, t) {
        corpoG.position.y = Math.sin(t * 4.4) * 0.08;
        corpoG.rotation.z = Math.sin(t * 2.2) * 0.08;
        cab.rotation.y = Math.sin(t * 1.9) * 0.28;
        const bate = Math.sin(t * 10.5);
        asaE.ombro.rotation.z = bate * 0.58;
        asaD.ombro.rotation.z = -bate * 0.58;
        asaE.ponta.rotation.z = Math.sin(t * 10.5 - 0.8) * 0.42;
        asaD.ponta.rotation.z = -Math.sin(t * 10.5 - 0.8) * 0.42;
      },
    };
  }

  // 2) LOBO DE GUERRA (melhorado — juba eriçada, focinho com presas, coleira blindada, 4 patas articuladas)
  if (id === 'lobo') {
    const matPelo = matPS1(0x6c6878, 'tecido');
    const matPeloEsc = matPS1(0x34313d, 'tecido');
    const matBarriga = matPS1(0x9a96a4, 'tecido');
    const matArmadura = matPS1(0x4a5060, 'metal');
    const matDente = matPS1(0xeee8d8, 'ruido', { semTextura: true });
    const matOlho = matPS1(0xffb428, 'ruido', { semTextura: true, emissive: 0xff6e00, emissiveIntensity: 2.0 });

    root.add(criarSombra(0.30));

    const corpoG = new THREE.Group();
    corpoG.position.y = 0.34;
    root.add(corpoG);

    const torso = meshPS1(new THREE.BoxGeometry(0.22, 0.21, 0.46), matPelo, 0.3);
    corpoG.add(torso);
    const barriga = meshPS1(new THREE.BoxGeometry(0.18, 0.07, 0.38), matBarriga, 0.28);
    barriga.position.y = -0.10;
    corpoG.add(barriga);

    // Juba eriçada + placa de peito
    const juba = meshPS1(new THREE.ConeGeometry(0.17, 0.24, 6), matPeloEsc, 0.28);
    juba.rotation.x = Math.PI * 0.46;
    juba.position.set(0, 0.06, 0.19);
    corpoG.add(juba);

    const placaPeito = meshPS1(new THREE.BoxGeometry(0.20, 0.14, 0.08), matArmadura, 0.24);
    placaPeito.position.set(0, -0.02, 0.23);
    corpoG.add(placaPeito);

    // Cabeça + focinho + presas + orelhas
    const cab = new THREE.Group();
    cab.position.set(0, 0.15, 0.27);
    corpoG.add(cab);

    cab.add(meshPS1(new THREE.BoxGeometry(0.175, 0.165, 0.19), matPelo, 0.26));
    const foc = meshPS1(new THREE.BoxGeometry(0.095, 0.078, 0.14), matPeloEsc, 0.22);
    foc.position.set(0, -0.025, 0.135);
    cab.add(foc);
    const nariz = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.028), matPS1(0x121016, 'ruido', { semTextura: true }));
    nariz.position.set(0, -0.005, 0.205);
    cab.add(nariz);

    for (const l of [-1, 1]) {
      const orelha = meshPS1(new THREE.ConeGeometry(0.038, 0.11, 4), matPeloEsc, 0.2);
      orelha.position.set(l * 0.062, 0.125, -0.01);
      orelha.rotation.z = -l * 0.14;
      cab.add(orelha);

      const olho = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.018), matOlho);
      olho.position.set(l * 0.055, 0.028, 0.092);
      cab.add(olho);

      const presa = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.032, 3), matDente);
      presa.rotation.x = Math.PI;
      presa.position.set(l * 0.030, -0.068, 0.165);
      cab.add(presa);
    }

    // 4 Patas articuladas
    const patas = [];
    for (const [lx, pz, fase] of [[-0.08, 0.15, 0], [0.08, 0.15, Math.PI], [-0.08, -0.15, Math.PI], [0.08, -0.15, 0]]) {
      const pivo = new THREE.Group();
      pivo.position.set(lx, -0.06, pz);
      const perna = meshPS1(new THREE.BoxGeometry(0.064, 0.27, 0.068), matPeloEsc, 0.24);
      perna.position.y = -0.135;
      const pe = meshPS1(new THREE.BoxGeometry(0.072, 0.055, 0.10), matPelo, 0.22);
      pe.position.set(0, -0.26, 0.02);
      pivo.add(perna, pe);
      corpoG.add(pivo);
      patas.push({ pivo, fase });
    }

    // Cauda peluda
    const raboG = new THREE.Group();
    raboG.position.set(0, 0.05, -0.22);
    const rabo = meshPS1(new THREE.ConeGeometry(0.052, 0.28, 5), matPelo, 0.25);
    rabo.rotation.x = -Math.PI * 0.62;
    rabo.position.set(0, 0.06, -0.12);
    raboG.add(rabo);
    corpoG.add(raboG);

    const offsetPadrao = new THREE.Vector3(-0.66, 0, 0.20);
    root.position.copy(offsetPadrao);

    return {
      root,
      id,
      offsetPadrao,
      alturaFoco: 0.36,
      setFaccao(f) {
        const p = getPaleta(f);
        matOlho.color.setHex(f === 'umbra' ? 0x55ffe0 : 0xffaa28);
        matOlho.emissive.setHex(f === 'umbra' ? 0x1ee0c0 : 0xff5a00);
        matArmadura.color.setHex(f === 'umbra' ? 0x4b3888 : 0x8e5828);
      },
      atualizar(dt, t, andando = false) {
        corpoG.position.y = 0.34 + (andando ? Math.abs(Math.sin(t * 9.5)) * 0.045 : Math.sin(t * 3.0) * 0.012);
        cab.rotation.y = Math.sin(t * 1.4) * 0.14;
        cab.rotation.x = Math.sin(t * 3.0) * 0.04;
        raboG.rotation.y = Math.sin(t * 7.8) * 0.42;
        for (const pt of patas) {
          pt.pivo.rotation.x = andando ? Math.sin(t * 9.5 + pt.fase) * 0.55 : 0;
        }
      },
    };
  }

  // 3) ESPÍRITO ARCANO (melhorado — cristal facetado, 2 anéis rúnicos cruzados, faíscas e cauda etérea)
  if (id === 'espirito') {
    const matCore = matPS1(pal.brilho, 'ruido', { semTextura: true, emissive: pal.brilhoEmissive, emissiveIntensity: 2.0 });
    const matAnel1 = new THREE.MeshBasicMaterial({ color: pal.cristal });
    const matAnel2 = new THREE.MeshBasicMaterial({ color: pal.brilho });

    const corpoG = new THREE.Group();
    root.add(corpoG);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), matCore);
    core.scale.set(0.9, 1.35, 0.9);
    corpoG.add(core);

    const cauda = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 5), matAnel1);
    cauda.rotation.x = Math.PI;
    cauda.position.y = -0.20;
    corpoG.add(cauda);

    const anel1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 4, 8), matAnel1);
    const anel2 = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.012, 4, 8), matAnel2);
    corpoG.add(anel1, anel2);

    const faiscas = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), matAnel2);
      corpoG.add(f);
      faiscas.push({ mesh: f, ang: (i / 4) * Math.PI * 2 });
    }

    const luz = new THREE.PointLight(pal.brilho, 1.5, 2.8, 1.5);
    corpoG.add(luz);

    const offsetPadrao = new THREE.Vector3(-0.56, 1.42, 0.14);
    root.position.copy(offsetPadrao);

    return {
      root,
      id,
      offsetPadrao,
      alturaFoco: 0.0,
      setFaccao(f) {
        const p = getPaleta(f);
        matCore.color.setHex(p.brilho);
        matCore.emissive.setHex(p.brilhoEmissive);
        matAnel1.color.setHex(p.cristal);
        matAnel2.color.setHex(p.brilho);
        luz.color.setHex(p.brilho);
      },
      atualizar(dt, t) {
        corpoG.position.y = Math.sin(t * 3.1) * 0.10;
        core.rotation.y += dt * 2.4;
        anel1.rotation.x += dt * 2.1;
        anel1.rotation.y += dt * 1.4;
        anel2.rotation.z -= dt * 1.9;
        anel2.rotation.x -= dt * 1.2;
        cauda.scale.y = 0.85 + Math.sin(t * 6.5) * 0.22;
        for (const f of faiscas) {
          const a = f.ang + t * 2.8;
          f.mesh.position.set(Math.cos(a) * 0.25, Math.sin(t * 4 + f.ang) * 0.09, Math.sin(a) * 0.25);
        }
      },
    };
  }

  // 4) CRÂNIO FLAMEJANTE FLUTUANTE (mini-crânio PS1 com coroa de chamas e mandíbula tagarelando!)
  if (id === 'cranio_flamejante') {
    const corpoG = new THREE.Group();
    root.add(corpoG);

    const miniCranio = construirCranioPS1({
      escala: 0.82,
      corOlho: 0xffd84a,
      corOlhoEmissive: 0xff6200,
      comLuz: false,
    });
    corpoG.add(miniCranio.grupo);

    const matChamaExt = matPS1(0xff5212, 'ruido', { semTextura: true, emissive: 0xff3200, emissiveIntensity: 1.9 });
    const matChamaInt = matPS1(0xffe048, 'ruido', { semTextura: true, emissive: 0xffa812, emissiveIntensity: 2.3 });

    const chamas = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const interno = i % 2 === 0;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(interno ? 0.044 : 0.058, interno ? 0.22 : 0.28, 4),
        interno ? matChamaInt : matChamaExt
      );
      cone.position.set(Math.cos(a) * 0.075, 0.14, Math.sin(a) * 0.075 - 0.01);
      cone.rotation.z = -Math.cos(a) * 0.28;
      cone.rotation.x = Math.sin(a) * 0.28;
      corpoG.add(cone);
      chamas.push({ mesh: cone, fase: i * 0.9, baseY: 0.14 });
    }

    // Faíscas subindo
    const brasas = [];
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.020, 0), matChamaInt);
      corpoG.add(b);
      brasas.push({ mesh: b, ang: (i / 5) * Math.PI * 2, fase: i * 0.7 });
    }

    const luz = new THREE.PointLight(0xff6e18, 1.8, 3.0, 1.5);
    luz.position.set(0, 0.12, 0.06);
    corpoG.add(luz);

    const offsetPadrao = new THREE.Vector3(-0.58, 1.48, 0.16);
    root.position.copy(offsetPadrao);

    return {
      root,
      id,
      offsetPadrao,
      alturaFoco: 0.04,
      setFaccao(f) {
        if (f === 'umbra') {
          matChamaExt.color.setHex(0x8c38ff);
          matChamaExt.emissive.setHex(0x5210e8);
          matChamaInt.color.setHex(0x55ffe0);
          matChamaInt.emissive.setHex(0x1ce8c0);
          miniCranio.setCorOlhos(0x55ffe0, 0x1ee8c8);
          luz.color.setHex(0x6c9eff);
        } else {
          matChamaExt.color.setHex(0xff5212);
          matChamaExt.emissive.setHex(0xff3200);
          matChamaInt.color.setHex(0xffe048);
          matChamaInt.emissive.setHex(0xffa812);
          miniCranio.setCorOlhos(0xffd84a, 0xff6200);
          luz.color.setHex(0xff6e18);
        }
      },
      atualizar(dt, t) {
        corpoG.position.y = Math.sin(t * 3.6) * 0.09;
        corpoG.rotation.y = Math.sin(t * 1.5) * 0.25;
        miniCranio.mandibula.rotation.x = 0.06 + Math.abs(Math.sin(t * 5.2)) * 0.24;
        for (const c of chamas) {
          c.mesh.scale.y = 0.82 + Math.sin(t * 11.5 + c.fase) * 0.34;
          c.mesh.scale.x = 0.9 + Math.cos(t * 9.5 + c.fase) * 0.16;
        }
        for (const b of brasas) {
          const h = (t * 0.65 + b.fase) % 0.45;
          b.mesh.position.set(Math.cos(b.ang + t * 2) * 0.11, 0.16 + h, Math.sin(b.ang + t * 2) * 0.11);
          b.mesh.scale.setScalar(1.0 - h * 1.8);
        }
        luz.intensity = 1.6 + Math.sin(t * 13) * 0.35;
      },
    };
  }

  // 5) DRAGÃOZINHO PS1 (batendo asas de membrana, chifrinhos, cauda pontuda e brilho na boca)
  if (id === 'dragaozinho') {
    const matEscama = matPS1(0x8e242c, 'cristal_armadura');
    const matBarriga = matPS1(0xd2a85a, 'couro');
    const matAsa = matPS1(0x521622, 'manto_arcano', { doubleSide: true });
    const matChifre = matPS1(0xded2b8, 'pedra');
    const matOlho = matPS1(0xffe038, 'ruido', { semTextura: true, emissive: 0xffa800, emissiveIntensity: 2.2 });

    const corpoG = new THREE.Group();
    root.add(corpoG);

    // Corpo compacto em ângulo de voo
    const torso = meshPS1(new THREE.CylinderGeometry(0.075, 0.095, 0.28, 6), matEscama, 0.26);
    torso.rotation.x = Math.PI * 0.42;
    corpoG.add(torso);

    const peito = meshPS1(new THREE.BoxGeometry(0.11, 0.10, 0.20), matBarriga, 0.24);
    peito.position.set(0, -0.04, 0.02);
    corpoG.add(peito);

    // Pescoço + cabeça dracônica + chifres + focinho
    const cab = new THREE.Group();
    cab.position.set(0, 0.12, 0.16);
    corpoG.add(cab);

    cab.add(meshPS1(new THREE.BoxGeometry(0.12, 0.105, 0.13), matEscama, 0.24));
    const foc = meshPS1(new THREE.BoxGeometry(0.078, 0.065, 0.11), matEscama, 0.22);
    foc.position.set(0, -0.018, 0.10);
    cab.add(foc);

    for (const l of [-1, 1]) {
      const chif = meshPS1(new THREE.ConeGeometry(0.020, 0.105, 4), matChifre, 0.2);
      chif.position.set(l * 0.048, 0.082, -0.035);
      chif.rotation.x = -0.55;
      chif.rotation.z = -l * 0.28;
      cab.add(chif);

      const ol = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.018, 0.016), matOlho);
      ol.position.set(l * 0.058, 0.015, 0.042);
      cab.add(ol);
    }

    // Cristas dorsais + cauda articulada com ponta em seta
    for (let i = 0; i < 3; i++) {
      const cr = meshPS1(new THREE.ConeGeometry(0.018, 0.055, 3), matChifre, 0.18);
      cr.position.set(0, 0.085 - i * 0.018, 0.04 - i * 0.08);
      cr.rotation.x = -0.35;
      corpoG.add(cr);
    }

    const caudaG = new THREE.Group();
    caudaG.position.set(0, -0.02, -0.14);
    const caudaSeg = meshPS1(new THREE.ConeGeometry(0.045, 0.28, 5), matEscama, 0.24);
    caudaSeg.rotation.x = -Math.PI * 0.56;
    caudaSeg.position.set(0, -0.02, -0.13);
    const seta = meshPS1(new THREE.ConeGeometry(0.045, 0.09, 3), matChifre, 0.2);
    seta.rotation.x = -Math.PI * 0.55;
    seta.position.set(0, -0.04, -0.27);
    caudaG.add(caudaSeg, seta);
    corpoG.add(caudaG);

    // Patinhas recolhidas em voo
    for (const l of [-1, 1]) {
      const pata = meshPS1(new THREE.BoxGeometry(0.036, 0.08, 0.055), matEscama, 0.2);
      pata.position.set(l * 0.065, -0.095, -0.02);
      pata.rotation.x = 0.45;
      corpoG.add(pata);
    }

    // Asas de dragão articuladas (estrutura + membrana)
    function criarAsaDragao(lado) {
      const ombro = new THREE.Group();
      ombro.position.set(lado * 0.075, 0.055, 0.02);

      const osso1 = meshPS1(new THREE.CylinderGeometry(0.014, 0.012, 0.22, 4), matEscama, 0.22);
      osso1.rotation.z = Math.PI / 2;
      osso1.position.set(lado * 0.11, 0.02, 0.02);
      ombro.add(osso1);

      const memb1 = meshPS1(new THREE.BoxGeometry(0.22, 0.012, 0.19), matAsa, 0.28);
      memb1.position.set(lado * 0.11, 0, -0.05);
      ombro.add(memb1);

      const ponta = new THREE.Group();
      ponta.position.set(lado * 0.21, 0.015, 0.01);
      const memb2 = meshPS1(new THREE.ConeGeometry(0.11, 0.24, 3), matAsa, 0.28);
      memb2.scale.set(1, 1, 0.14);
      memb2.rotation.z = -lado * Math.PI / 2;
      memb2.position.set(lado * 0.11, 0, -0.03);
      ponta.add(memb2);

      ombro.add(ponta);
      corpoG.add(ombro);
      return { ombro, ponta };
    }
    const asaE = criarAsaDragao(-1);
    const asaD = criarAsaDragao(1);

    const offsetPadrao = new THREE.Vector3(-0.62, 1.56, 0.10);
    root.position.copy(offsetPadrao);

    return {
      root,
      id,
      offsetPadrao,
      alturaFoco: 0.0,
      setFaccao(f) {
        if (f === 'umbra') {
          matEscama.color.setHex(0x4a289e);
          matAsa.color.setHex(0x221258);
          matOlho.color.setHex(0x55ffe0);
          matOlho.emissive.setHex(0x1ce8c0);
        } else {
          matEscama.color.setHex(0x8e242c);
          matAsa.color.setHex(0x521622);
          matOlho.color.setHex(0xffe038);
          matOlho.emissive.setHex(0xffa800);
        }
      },
      atualizar(dt, t) {
        corpoG.position.y = Math.sin(t * 4.8) * 0.095;
        corpoG.rotation.x = Math.sin(t * 4.8) * 0.08;
        cab.rotation.y = Math.sin(t * 1.8) * 0.22;
        caudaG.rotation.y = Math.sin(t * 5.2) * 0.34;
        const b = Math.sin(t * 9.8);
        asaE.ombro.rotation.z = b * 0.65;
        asaD.ombro.rotation.z = -b * 0.65;
        asaE.ponta.rotation.z = Math.sin(t * 9.8 - 0.7) * 0.45;
        asaD.ponta.rotation.z = -Math.sin(t * 9.8 - 0.7) * 0.45;
      },
    };
  }

  // 6) GATO NEGRO DE MAGO (olhos amarelos brilhantes, mini chapéu pontudo e cauda em S!)
  const matGato = matPS1(0x171520, 'tecido');
  const matGatoOrelhaInt = matPS1(0x422634, 'tecido');
  const matOlhoAmarelo = matPS1(0xffe438, 'ruido', { semTextura: true, emissive: 0xffb800, emissiveIntensity: 2.1 });
  const matPupila = matPS1(0x09080c, 'ruido', { semTextura: true });
  const matMiniChap = matPS1(pal.principal, 'manto_arcano', { doubleSide: true });
  const matPingente = matPS1(0xe2b842, 'metal');

  root.add(criarSombra(0.24));

  const corpoG = new THREE.Group();
  corpoG.position.y = 0.22;
  root.add(corpoG);

  const torso = meshPS1(new THREE.BoxGeometry(0.16, 0.16, 0.32), matGato, 0.26);
  corpoG.add(torso);

  // Coleira + medalhão dourado
  const coleira = meshPS1(new THREE.CylinderGeometry(0.072, 0.082, 0.032, 6), matMiniChap, 0.22);
  coleira.rotation.x = Math.PI * 0.38;
  coleira.position.set(0, 0.055, 0.145);
  corpoG.add(coleira);
  const pingente = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), matPingente);
  pingente.position.set(0, 0.028, 0.185);
  corpoG.add(pingente);

  // Cabeça felina + orelhas pontudas + olhos amarelos brilhantes + mini chapéu de mago!
  const cab = new THREE.Group();
  cab.position.set(0, 0.135, 0.165);
  corpoG.add(cab);

  cab.add(meshPS1(new THREE.DodecahedronGeometry(0.095, 0), matGato, 0.24));
  const focinho = meshPS1(new THREE.BoxGeometry(0.058, 0.042, 0.055), matGato, 0.2);
  focinho.position.set(0, -0.025, 0.082);
  cab.add(focinho);
  const nariz = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.015), matGatoOrelhaInt);
  nariz.position.set(0, -0.012, 0.112);
  cab.add(nariz);

  const olhosGato = [];
  for (const l of [-1, 1]) {
    const orelha = meshPS1(new THREE.ConeGeometry(0.036, 0.095, 4), matGato, 0.2);
    orelha.position.set(l * 0.058, 0.105, -0.005);
    orelha.rotation.z = -l * 0.18;
    cab.add(orelha);

    const olG = new THREE.Group();
    olG.position.set(l * 0.038, 0.018, 0.086);
    const iris = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.026, 0.014), matOlhoAmarelo);
    const pup = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.024, 0.017), matPupila);
    olG.add(iris, pup);
    cab.add(olG);
    olhosGato.push(olG);
  }

  // Mini chapéu de mago tortinho no topo da cabeça do gato!
  const miniChap = new THREE.Group();
  miniChap.position.set(0.01, 0.095, -0.01);
  miniChap.rotation.z = -0.14;
  miniChap.rotation.x = -0.10;
  const miniAba = meshPS1(new THREE.ConeGeometry(0.145, 0.035, 8), matMiniChap, 0.26);
  const miniCone = meshPS1(new THREE.ConeGeometry(0.068, 0.175, 6), matMiniChap, 0.24);
  miniCone.position.set(-0.01, 0.095, -0.01);
  miniCone.rotation.z = 0.16;
  const miniFaixa = meshPS1(new THREE.CylinderGeometry(0.066, 0.072, 0.025, 6), matPingente, 0.2);
  miniFaixa.position.y = 0.025;
  miniChap.add(miniAba, miniCone, miniFaixa);
  cab.add(miniChap);

  // 4 Patinhas
  const patas = [];
  for (const [lx, pz, fase] of [[-0.055, 0.11, 0], [0.055, 0.11, Math.PI], [-0.055, -0.11, Math.PI], [0.055, -0.11, 0]]) {
    const pivo = new THREE.Group();
    pivo.position.set(lx, -0.04, pz);
    const pata = meshPS1(new THREE.BoxGeometry(0.044, 0.18, 0.048), matGato, 0.22);
    pata.position.y = -0.09;
    pivo.add(pata);
    corpoG.add(pivo);
    patas.push({ pivo, fase });
  }

  // Cauda longa articulada em S erguida!
  const rabo1 = new THREE.Group();
  rabo1.position.set(0, 0.05, -0.15);
  const seg1 = meshPS1(new THREE.CylinderGeometry(0.020, 0.024, 0.18, 5), matGato, 0.2);
  seg1.position.set(0, 0.08, -0.03);
  seg1.rotation.x = -0.35;
  rabo1.add(seg1);

  const rabo2 = new THREE.Group();
  rabo2.position.set(0, 0.16, -0.06);
  const seg2 = meshPS1(new THREE.CylinderGeometry(0.016, 0.020, 0.16, 5), matGato, 0.2);
  seg2.position.set(0, 0.07, 0.02);
  seg2.rotation.x = 0.35;
  rabo2.add(seg2);
  rabo1.add(rabo2);
  corpoG.add(rabo1);

  const offsetPadrao = new THREE.Vector3(-0.56, 0, 0.24);
  root.position.copy(offsetPadrao);
  let piscaT = 2.4;

  return {
    root,
    id: 'gato_mago',
    offsetPadrao,
    alturaFoco: 0.26,
    setFaccao(f) {
      const p = getPaleta(f);
      matMiniChap.color.setHex(p.principal);
    },
    atualizar(dt, t, andando = false) {
      piscaT -= dt;
      let sy = 1;
      if (piscaT < 0) {
        if (piscaT > -0.13) sy = 0.12;
        else piscaT = 2.5 + Math.random() * 2.8;
      }
      for (const o of olhosGato) o.scale.y = sy;

      corpoG.position.y = 0.22 + (andando ? Math.abs(Math.sin(t * 10.5)) * 0.035 : Math.sin(t * 2.8) * 0.008);
      cab.rotation.y = Math.sin(t * 1.2) * 0.22;
      rabo1.rotation.z = Math.sin(t * 3.4) * 0.26;
      rabo2.rotation.z = Math.sin(t * 3.4 - 0.9) * 0.36;
      for (const pt of patas) {
        pt.pivo.rotation.x = andando ? Math.sin(t * 10.5 + pt.fase) * 0.52 : 0;
      }
    },
  };
}

// ============================================================================
// 4 ARMAS / ITENS ESPECIAIS 3D PS1
// ============================================================================
export function criarArma(id, opts = {}) {
  const pal = getPaleta(opts.faccao || 'umbra');
  const root = new THREE.Group();
  root.name = `arma_${id}`;

  // 1) CAJADO DE CAVEIRA (haste retorcida + garras + crânio 3D brilhante + faíscas)
  if (id === 'cajado_caveira') {
    root.position.set(0.03, 0.0, 0.045);
    root.rotation.x = Math.PI * 0.24;

    const matMadeira = matPS1(0x3a2518, 'madeira');
    const matCouro = matPS1(0x5c3420, 'couro');
    const matFerro = matPS1(0x4a4e5c, 'metal');

    // Haste longa retorcida em 3 segmentos
    const h1 = meshPS1(new THREE.CylinderGeometry(0.022, 0.026, 0.72, 6), matMadeira, 0.32);
    h1.position.y = -0.26;
    const punho = meshPS1(new THREE.CylinderGeometry(0.029, 0.029, 0.22, 6), matCouro, 0.24);
    const h2 = meshPS1(new THREE.CylinderGeometry(0.024, 0.022, 0.56, 6), matMadeira, 0.32);
    h2.position.set(0.018, 0.36, 0);
    h2.rotation.z = -0.07;
    const h3 = meshPS1(new THREE.CylinderGeometry(0.028, 0.024, 0.34, 6), matMadeira, 0.3);
    h3.position.set(0.015, 0.78, 0.01);
    h3.rotation.z = 0.08;
    root.add(h1, punho, h2, h3);

    // Anel + 4 garras metálicas segurando o crânio
    const topo = new THREE.Group();
    topo.position.set(0.005, 0.98, 0.015);
    root.add(topo);

    const anel = meshPS1(new THREE.CylinderGeometry(0.068, 0.042, 0.075, 6), matFerro, 0.24);
    topo.add(anel);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const garra = meshPS1(new THREE.ConeGeometry(0.016, 0.14, 4), matFerro, 0.2);
      garra.position.set(Math.cos(a) * 0.068, 0.07, Math.sin(a) * 0.068);
      garra.rotation.z = Math.cos(a) * 0.32;
      garra.rotation.x = -Math.sin(a) * 0.32;
      topo.add(garra);
    }

    // Crânio 3D no topo com chifrinhos
    const cranioTopo = construirCranioPS1({
      escala: 0.68,
      corOlho: pal.brilho,
      corOlhoEmissive: pal.brilhoEmissive,
      comLuz: true,
    });
    cranioTopo.grupo.position.y = 0.125;
    topo.add(cranioTopo.grupo);

    for (const l of [-1, 1]) {
      const chif = meshPS1(new THREE.ConeGeometry(0.018, 0.11, 4), matFerro, 0.2);
      chif.position.set(l * 0.085, 0.185, 0);
      chif.rotation.z = -l * 0.65;
      topo.add(chif);
    }

    // Faíscas orbitando a caveira
    const matFaisca = new THREE.MeshBasicMaterial({ color: pal.brilho });
    const faiscas = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), matFaisca);
      topo.add(m);
      faiscas.push({ mesh: m, ang: (i / 5) * Math.PI * 2 });
    }

    return {
      root,
      id,
      mao: 'direita',
      setFaccao(f) {
        const p = getPaleta(f);
        cranioTopo.setCorOlhos(p.brilho, p.brilhoEmissive);
        matFaisca.color.setHex(p.brilho);
      },
      atualizar(dt, t, atacando) {
        const vel = atacando ? 6.5 : 2.4;
        const raio = atacando ? 0.22 : 0.14;
        for (const f of faiscas) {
          const a = f.ang + t * vel;
          f.mesh.position.set(Math.cos(a) * raio, 0.12 + Math.sin(t * 4 + f.ang) * 0.06, Math.sin(a) * raio);
          f.mesh.rotation.y += dt * 3;
        }
        cranioTopo.mandibula.rotation.x = atacando ? 0.35 : 0.04 + Math.max(0, Math.sin(t * 3.0)) * 0.10;
      },
    };
  }

  // 2) ESPADA FLAMEJANTE (guarda dracônica + lâmina de aço escuro + chamas facetadas animadas!)
  if (id === 'espada_flamejante') {
    root.position.set(0, -0.01, 0.045);
    root.rotation.x = Math.PI * 0.42;

    const matCabo = matPS1(0x3a2016, 'couro');
    const matGuarda = matPS1(0x36323e, 'metal');
    const matAco = matPS1(0x282632, 'metal');
    const matFogo = matPS1(0xff6214, 'ruido', { semTextura: true, emissive: 0xff3200, emissiveIntensity: 2.1 });
    const matFogoClaro = matPS1(0xffe252, 'ruido', { semTextura: true, emissive: 0xffa614, emissiveIntensity: 2.4 });

    root.add(meshPS1(new THREE.CylinderGeometry(0.020, 0.022, 0.19, 6), matCabo, 0.25));
    const pomo = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), matFogo);
    pomo.position.y = -0.11;
    root.add(pomo);

    // Guarda em asas angulares
    const guardaC = meshPS1(new THREE.BoxGeometry(0.28, 0.042, 0.056), matGuarda, 0.25);
    guardaC.position.y = 0.095;
    root.add(guardaC);
    for (const l of [-1, 1]) {
      const asaG = meshPS1(new THREE.ConeGeometry(0.028, 0.12, 4), matGuarda, 0.22);
      asaG.position.set(l * 0.145, 0.125, 0);
      asaG.rotation.z = -l * 0.72;
      root.add(asaG);
    }

    // Lâmina principal + núcleo incandescente
    const lamina = meshPS1(new THREE.BoxGeometry(0.072, 0.78, 0.022), matAco, 0.34);
    lamina.position.y = 0.50;
    root.add(lamina);
    const ponta = meshPS1(new THREE.ConeGeometry(0.052, 0.17, 4), matAco, 0.26);
    ponta.rotation.y = Math.PI / 4;
    ponta.position.y = 0.975;
    root.add(ponta);

    const nucleo = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.76, 0.028), matFogoClaro);
    nucleo.position.y = 0.52;
    root.add(nucleo);

    // Línguas de fogo animadas ao longo da lâmina
    const linguas = [];
    for (let i = 0; i < 8; i++) {
      const lado = i % 2 === 0 ? 1 : -1;
      const y = 0.22 + i * 0.105;
      const chama = new THREE.Mesh(
        new THREE.ConeGeometry(0.034, 0.13 + (i % 3) * 0.03, 4),
        i % 3 === 0 ? matFogoClaro : matFogo
      );
      chama.position.set(lado * 0.045, y, 0);
      chama.rotation.z = -lado * 0.42;
      root.add(chama);
      linguas.push({ mesh: chama, fase: i * 0.85 });
    }

    const luz = new THREE.PointLight(0xff6a18, 1.7, 2.8, 1.5);
    luz.position.set(0, 0.62, 0.06);
    root.add(luz);

    return {
      root,
      id,
      mao: 'direita',
      setFaccao(f) {
        if (f === 'umbra') {
          matFogo.color.setHex(0x8e3aff);
          matFogo.emissive.setHex(0x5212e8);
          matFogoClaro.color.setHex(0x62ffe8);
          matFogoClaro.emissive.setHex(0x20e4c8);
          luz.color.setHex(0x768eff);
        } else {
          matFogo.color.setHex(0xff6214);
          matFogo.emissive.setHex(0xff3200);
          matFogoClaro.color.setHex(0xffe252);
          matFogoClaro.emissive.setHex(0xffa614);
          luz.color.setHex(0xff6a18);
        }
      },
      atualizar(dt, t, atacando) {
        const amp = atacando ? 1.55 : 1.0;
        for (const lg of linguas) {
          lg.mesh.scale.y = (0.78 + Math.sin(t * 14 + lg.fase) * 0.36) * amp;
          lg.mesh.scale.x = 0.85 + Math.cos(t * 11 + lg.fase) * 0.22;
        }
        luz.intensity = (1.5 + Math.sin(t * 15) * 0.35) * (atacando ? 1.8 : 1.0);
      },
    };
  }

  // 3) MACHADO DE BATALHA (lâmina dupla barbada brutal + cravos + runa central brilhante)
  if (id === 'machado_batalha') {
    root.position.set(0, -0.01, 0.045);
    root.rotation.x = Math.PI * 0.38;

    const matCabo = matPS1(0x4c301c, 'madeira');
    const matFerroEsc = matPS1(0x3a3e4c, 'metal');
    const matLamina = matPS1(0x9ca6b8, 'metal');
    const matRuna = matPS1(pal.brilho, 'ruido', { semTextura: true, emissive: pal.brilhoEmissive, emissiveIntensity: 1.7 });

    // Cabo reforçado longo
    const cabo = meshPS1(new THREE.CylinderGeometry(0.024, 0.026, 1.12, 6), matCabo, 0.34);
    cabo.position.y = 0.34;
    root.add(cabo);

    for (const yAnel of [-0.16, 0.14, 0.56, 0.84]) {
      const anel = meshPS1(new THREE.CylinderGeometry(0.031, 0.031, 0.045, 6), matFerroEsc, 0.24);
      anel.position.y = yAnel;
      root.add(anel);
    }

    // Cravo inferior e cravo superior
    const pontaInf = meshPS1(new THREE.ConeGeometry(0.026, 0.10, 4), matFerroEsc, 0.22);
    pontaInf.rotation.x = Math.PI;
    pontaInf.position.y = -0.26;
    const pontaSup = meshPS1(new THREE.ConeGeometry(0.036, 0.18, 4), matLamina, 0.24);
    pontaSup.position.y = 0.99;
    root.add(pontaInf, pontaSup);

    // Bloco central da cabeça + runa brilhante dos 2 lados
    const bloco = meshPS1(new THREE.BoxGeometry(0.11, 0.16, 0.072), matFerroEsc, 0.28);
    bloco.position.y = 0.72;
    root.add(bloco);

    for (const lz of [-1, 1]) {
      const runa = new THREE.Mesh(new THREE.OctahedronGeometry(0.030, 0), matRuna);
      runa.scale.set(0.85, 1.3, 0.35);
      runa.position.set(0, 0.72, lz * 0.040);
      root.add(runa);
    }

    // Lâmina dupla barbada (esquerda e direita)
    for (const lado of [-1, 1]) {
      const corpoLam = meshPS1(new THREE.BoxGeometry(0.17, 0.22, 0.026), matFerroEsc, 0.3);
      corpoLam.position.set(lado * 0.125, 0.72, 0);
      root.add(corpoLam);

      const fioC = meshPS1(new THREE.BoxGeometry(0.06, 0.32, 0.016), matLamina, 0.26);
      fioC.position.set(lado * 0.21, 0.72, 0);
      root.add(fioC);

      const barbaSup = meshPS1(new THREE.ConeGeometry(0.042, 0.12, 4), matLamina, 0.22);
      barbaSup.position.set(lado * 0.215, 0.90, 0);
      barbaSup.rotation.z = -lado * 0.32;
      root.add(barbaSup);

      const barbaInf = meshPS1(new THREE.ConeGeometry(0.042, 0.13, 4), matLamina, 0.22);
      barbaInf.position.set(lado * 0.215, 0.53, 0);
      barbaInf.rotation.z = Math.PI + lado * 0.32;
      root.add(barbaInf);
    }

    return {
      root,
      id,
      mao: 'direita',
      setFaccao(f) {
        const p = getPaleta(f);
        matRuna.color.setHex(p.brilho);
        matRuna.emissive.setHex(p.brilhoEmissive);
      },
      atualizar(dt, t, atacando) {
        matRuna.emissiveIntensity = (atacando ? 3.2 : 1.5) + Math.sin(t * 4.5) * 0.35;
      },
    };
  }

  // 4) ESCUDO DO CLÃ (escudo gota medieval com borda metálica, umbo e brasão Solaris/Umbra em relevo)
  root.position.set(-0.07, 0.05, 0.05);
  root.rotation.set(0.15, -Math.PI * 0.42, 0.08);

  const matFundo = matPS1(pal.principal, 'manto_arcano', { emissive: pal.principalEmissive, emissiveIntensity: 0.25 });
  const matBorda = matPS1(pal.ouro, 'metal');
  const matAco = matPS1(0x525866, 'metal');
  const matBrasao = matPS1(pal.brilho, 'ruido', { semTextura: true, emissive: pal.brilhoEmissive, emissiveIntensity: 1.35 });

  // Corpo superior + ponta inferior em gota (kite shield)
  const corpoSup = meshPS1(new THREE.BoxGeometry(0.42, 0.42, 0.045), matFundo, 0.38);
  corpoSup.position.y = 0.10;
  root.add(corpoSup);

  const pontaInf = meshPS1(new THREE.ConeGeometry(0.28, 0.38, 4), matFundo, 0.38);
  pontaInf.scale.set(1.06, 1, 0.18);
  pontaInf.rotation.y = Math.PI / 4;
  pontaInf.rotation.x = Math.PI;
  pontaInf.position.y = -0.29;
  root.add(pontaInf);

  // Moldura metálica rebitada
  const bordaSup = meshPS1(new THREE.BoxGeometry(0.46, 0.052, 0.058), matBorda, 0.28);
  bordaSup.position.y = 0.31;
  root.add(bordaSup);
  for (const l of [-1, 1]) {
    const bordaLat = meshPS1(new THREE.BoxGeometry(0.048, 0.44, 0.056), matBorda, 0.28);
    bordaLat.position.set(l * 0.21, 0.10, 0);
    root.add(bordaLat);
  }

  // Cruz/brasão em relevo + gema central do clã
  const barraV = meshPS1(new THREE.BoxGeometry(0.068, 0.62, 0.025), matBorda, 0.28);
  barraV.position.set(0, 0.0, 0.032);
  const barraH = meshPS1(new THREE.BoxGeometry(0.36, 0.068, 0.025), matBorda, 0.28);
  barraH.position.set(0, 0.10, 0.032);
  root.add(barraV, barraH);

  const umbo = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), matBrasao);
  umbo.scale.set(1, 1, 0.55);
  umbo.position.set(0, 0.10, 0.055);
  root.add(umbo);

  // Alça traseira
  const alca = meshPS1(new THREE.BoxGeometry(0.18, 0.045, 0.05), matAco, 0.22);
  alca.position.set(0, 0.05, -0.045);
  root.add(alca);

  return {
    root,
    id: 'escudo_cla',
    mao: 'esquerda',
    setFaccao(f) {
      const p = getPaleta(f);
      matFundo.color.setHex(p.principal);
      matFundo.emissive.setHex(p.principalEmissive);
      matBorda.color.setHex(p.ouro);
      matBrasao.color.setHex(p.brilho);
      matBrasao.emissive.setHex(p.brilhoEmissive);
    },
    atualizar(dt, t, atacando) {
      umbo.rotation.z += dt * (atacando ? 4.5 : 1.1);
      matBrasao.emissiveIntensity = (atacando ? 2.4 : 1.25) + Math.sin(t * 3.8) * 0.25;
    },
  };
}
