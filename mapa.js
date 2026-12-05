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

const VIZINHOS_SOL = [
  '@lucas_sol', '@bia.forja', '@pedro.mago', '@rafa_knights', '@gabi.ouro', '@diego_br',
  '@matheus.v', '@ana_solaris', '@kaua_lote', '@thiago_esp', '@bruna_rp', '@vitor_99',
  '@caio_war', '@lari.fire', '@joao_ferro', '@igor_pv', '@nina_sol', '@leo_trigo',
];

const VIZINHOS_UMB = [
  '@kauan_umbra', '@mago_lote', '@shiru_ps1', '@luan_dark', '@sofia.lua', '@enzo_arc',
  '@yuri_necro', '@clara_ice', '@renan_xp', '@bela_umbra', '@davi_staff', '@leticia_m',
  '@heitor_01', '@maya_rune', '@guilherme', '@tati_crow', '@arthur_v', '@nico_void',
];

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
  // 1. TERRENO + CALÇAMENTO DE PEDRAS + ESTRADAS
  // =======================================================
  const chaoSol = meshPS1(new THREE.BoxGeometry(66, 0.4, 92), matGramaSol, 2.6, { castShadow: false });
  chaoSol.position.set(-33, -0.2, 0);
  grupo.add(chaoSol);

  const chaoUmb = meshPS1(new THREE.BoxGeometry(66, 0.4, 92), matGramaUmb, 2.6, { castShadow: false });
  chaoUmb.position.set(33, -0.2, 0);
  grupo.add(chaoUmb);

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
  // 2. ILUMINAÇÃO ESTILO RAYTRACING (SOMBRAS SUAVES + GI)
  // =======================================================
  const lua = new THREE.Mesh(new THREE.CircleGeometry(2.8, 12), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, fog: false }));
  lua.position.set(-14, 22, -38);
  lua.visible = false;
  grupo.add(lua);

  const sol = new THREE.Mesh(new THREE.CircleGeometry(3.2, 12), new THREE.MeshBasicMaterial({ color: 0xffe896, transparent: true, fog: false }));
  sol.position.set(16, 24, -40);
  grupo.add(sol);

  const estrelasGrupo = new THREE.Group();
  const matEstrela = new THREE.MeshBasicMaterial({ color: 0xdce6ff, transparent: true, opacity: 0, fog: false });
  for (let i = 0; i < 55; i++) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), matEstrela);
    const ang = (i / 55) * Math.PI * 2;
    const rad = 36 + (i % 4) * 3;
    e.position.set(Math.cos(ang) * rad, 16 + (i % 7) * 2.2, Math.sin(ang) * rad);
    estrelasGrupo.add(e);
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

  let loteJogadorAtual = null;

  for (const faccao of ['solaris', 'umbra']) {
    const isSol = faccao === 'solaris';
    const lado = isSol ? -1 : 1;
    const viz = isSol ? VIZINHOS_SOL : VIZINHOS_UMB;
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

      const ocupadoInicial = idx < 16;
      const donoInicial = ocupadoInicial ? viz[idx % viz.length] : null;
      const nivelInicial = ocupadoInicial ? (idx < 3 ? 2 : 1) : 0;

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
        x,
        z,
        ocupado: ocupadoInicial,
        dono: donoInicial,
        ehJogador: false,
        nivelCasa: nivelInicial,
        animSubir: 0,
        root,
        vagaGrupo,
        casaContainer,
        matTelh,
        marcadorVaga,
      };

      function reconstruirVisual(animar = false) {
        while (casaContainer.children.length > 0) casaContainer.remove(casaContainer.children[0]);
        if (loteObj.ocupado) {
          vagaGrupo.visible = false;
          marcadorVaga.ativo = false;
          const m = construirMeshCasa(loteObj.matTelh, loteObj.nivelCasa || 1);
          m.rotation.y = z > 0 ? Math.PI : 0;
          casaContainer.add(m);
          if (animar) {
            loteObj.animSubir = 1.0;
            casaContainer.scale.y = 0.05;
          } else {
            casaContainer.scale.y = 1.0;
          }
        } else {
          vagaGrupo.visible = true;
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

  function focarJogador(arroba, faccao, loteLocal, nivelCasa = 1, animar = true) {
    const total = coordsLotes.length;
    const idxNorm = ((Math.trunc(Number(loteLocal) || 0) % total) + total) % total;
    if (loteJogadorAtual && loteJogadorAtual.dono === arroba) {
      loteJogadorAtual.ehJogador = false;
      if (loteJogadorAtual.loteLocal !== idxNorm || loteJogadorAtual.faccao !== faccao) {
        loteJogadorAtual.ocupado = false;
        loteJogadorAtual.dono = null;
        loteJogadorAtual.reconstruirVisual(false);
      }
    }

    const alvo = lotes.find((l) => l.faccao === faccao && l.loteLocal === idxNorm)
      || lotes.find((l) => l.faccao === faccao && !l.ocupado)
      || lotes.find((l) => l.faccao === faccao);

    if (!alvo) return null;
    const eraNovo = !alvo.ocupado || !alvo.ehJogador || alvo.nivelCasa !== nivelCasa;
    alvo.ocupado = true;
    alvo.dono = arroba;
    alvo.ehJogador = true;
    alvo.nivelCasa = nivelCasa;
    alvo.reconstruirVisual(animar && eraNovo);
    loteJogadorAtual = alvo;

    beaconGrupo.visible = true;
    beaconGrupo.position.set(alvo.x, 0, alvo.z);
    beaconMat.color.setHex(faccao === 'solaris' ? 0xffc844 : 0x55ffe0);

    marcadorJogador.ativo = true;
    marcadorJogador.texto = `${arroba} · LOTE #${alvo.loteLocal + 1}`;
    marcadorJogador.estilo = faccao === 'solaris' ? 'jogador_sol' : 'jogador_umb';
    marcadorJogador.pos.set(alvo.x, nivelCasa === 3 ? 7.4 : (nivelCasa === 2 ? 5.2 : 4.2), alvo.z);

    return { x: alvo.x, z: alvo.z, lote: alvo };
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

  let seed = 77;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Arbustos e pedras espalhados pelas bordas pra dar vida ao terreno
  for (let i = 0; i < 45; i++) {
    const x = (r() - 0.5) * 64;
    const z = (r() - 0.5) * 44;
    if (Math.abs(x) < 26.5 && Math.abs(z) < 14.5) continue;
    if (Math.abs(x) < 6.0 && z < -19.5 && z > -31.5) continue;
    if (Math.abs(x) < 3.2) continue;
    const ehPedra = i % 2 === 0;
    const deco = meshPS1(
      new THREE.DodecahedronGeometry(0.42 + r() * 0.35, 0),
      ehPedra ? matPedra : matArbusto,
      0.5
    );
    deco.position.set(x, 0.25, z);
    deco.scale.y = 0.65;
    grupo.add(deco);
  }

  // Floresta de pinheiros ao longe
  for (let i = 0; i < 145; i++) {
    const x = (r() - 0.5) * 106;
    const z = (r() - 0.5) * 78;
    if (Math.abs(x) < 28.5 && Math.abs(z) < 16.5) continue;
    if (Math.abs(x) < 38.0 && Math.abs(z - 0.6) < 7.0) continue;
    if (Math.abs(x) < 6.5 && z < -19.0 && z > -32.0) continue;
    if (Math.abs(x) < 3.2) continue;

    const a = new THREE.Group();
    a.position.set(x, 0, z);
    a.scale.setScalar(1.05 + r() * 1.15);
    const tr = meshPS1(new THREE.CylinderGeometry(0.18, 0.28, 1.5, 5), matMadeiraEscura, 0.55);
    tr.position.y = 0.75;
    const matF = r() > 0.5 ? matFolha1 : matFolha2;
    const c1 = meshPS1(new THREE.ConeGeometry(1.35, 2.2, 6), matF, 0.9);
    c1.position.y = 2.25;
    const c2 = meshPS1(new THREE.ConeGeometry(1.0, 1.85, 6), matF, 0.9);
    c2.position.y = 3.5;
    a.add(tr, c1, c2);
    grupo.add(a);
  }

  // =======================================================
  // 7. PERSONAGENS ANIME PS1 REAIS ANDANDO PELO MUNDO + ROTINA VIVA!
  // =======================================================
  const FASES_ROTINA = ['manha', 'tarde', 'noite'];
  const DURACAO_FASE_S = 18;
  const TRABALHOS_NPC = ['fazendeiro', 'lenhador', 'mineiro', 'ferreiro', 'guarda'];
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
    const trabalho = TRABALHOS_NPC[idx % TRABALHOS_NPC.length];

    pers.root.position.set(loteCasa.x, 0, portaCasaZ(loteCasa));
    unidades.push({
      pers,
      faccao,
      trabalho,
      loteCasa,
      idx,
      fase: idx * 1.3,
      acaoCd: 0.6 + (idx % 4) * 0.45,
      alvoGuerraZ: -3.5 + (idx % 6) * 1.35,
    });
  }

  for (let i = 0; i < 6; i++) criarMoradorMapa('solaris', i);
  for (let i = 0; i < 6; i++) criarMoradorMapa('umbra', i);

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
      mineiro: '⛏ Mata',
      ferreiro: '⚒ Oficina',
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

  function getAlvoRotina(faccao, trabalho, fase, slotIdx, loteCasa, t) {
    const lado = faccao === 'solaris' ? -1 : 1;
    if (fase === 'manha') {
      const col = (slotIdx % 3) - 1;
      const row = Math.floor(slotIdx / 3) % 2;
      const bonecoAlvoX = lado * 10.5 + (col < 0 ? -1.55 : 1.55);
      return {
        x: lado * 10.5 + col * 1.45,
        z: 1.35 + (row === 0 ? -0.45 : 0.9),
        miraX: bonecoAlvoX,
        miraZ: 1.35,
        ageNoLocal: true,
      };
    }
    if (fase === 'tarde') {
      if (trabalho === 'fazendeiro') {
        const offX = Math.sin(t * 0.45 + slotIdx * 1.7) * 1.8;
        const offZ = ((slotIdx % 3) - 1) * 1.1;
        return { x: lado * 31.0 + offX, z: 0.6 + offZ, ageNoLocal: true };
      }
      if (trabalho === 'lenhador' || trabalho === 'mineiro') {
        const ladoMata = trabalho === 'lenhador' ? -1 : 1;
        const offX = ((slotIdx % 2) - 0.5) * 1.3;
        const offZ = Math.cos(t * 0.4 + slotIdx * 1.3) * 1.0;
        return { x: lado * 26.5 + offX, z: ladoMata * 8.5 + offZ, ageNoLocal: true };
      }
      if (trabalho === 'guarda') {
        const zPat = Math.sin(t * 0.52 + slotIdx * 1.9) * 5.0;
        return { x: lado * 4.0, z: zPat, miraX: 0, miraZ: zPat, ageNoLocal: false };
      }
      // ferreiro (praça/oficina)
      const offX = ((slotIdx % 2) - 0.5) * 1.2;
      const offZ = Math.sin(t * 0.5 + slotIdx) * 0.8;
      return { x: lado * 12.5 + offX, z: 2.0 + offZ, ageNoLocal: true };
    }
    // noite -> frente da própria casa/lote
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
  const PRESETS_LUZ = {
    manha: {
      ceu: C(0x6ea6dc), nevoa: C(0x8ec0e8), perto: 66, longe: 185,
      sol: 2.55, corSol: C(0xfff2d8), posSol: new THREE.Vector3(22, 34, 18),
      bounce: 0.78, corBounce: C(0x88bcff), lua: 0.0,
      janela: 0.35, fogo: 2.0, discoSol: 1, discoLua: 0, estrelas: 0,
      corDiscoSol: C(0xffe896), posDiscoSol: new THREE.Vector3(16, 24, -40),
      bloom: 0.45, saturacao: 1.0, vinheta: 0.22,
    },
    tarde: {
      ceu: C(0xd98c62), nevoa: C(0xe6a77a), perto: 52, longe: 165,
      sol: 2.1, corSol: C(0xffb06a), posSol: new THREE.Vector3(34, 13, 6),
      bounce: 0.55, corBounce: C(0x9a7cff), lua: 0.0,
      janela: 0.95, fogo: 3.2, discoSol: 1, discoLua: 0.25, estrelas: 0,
      corDiscoSol: C(0xff9a4a), posDiscoSol: new THREE.Vector3(28, 9, -36),
      bloom: 0.7, saturacao: 1.12, vinheta: 0.32,
    },
    noite: {
      ceu: C(0x100d22), nevoa: C(0x15112c), perto: 36, longe: 98,
      sol: 0.0, corSol: C(0xff8a50), posSol: new THREE.Vector3(36, 4, 0),
      bounce: 0.25, corBounce: C(0x5a6cff), lua: 1.15,
      janela: 1.7, fogo: 5.8, discoSol: 0, discoLua: 1, estrelas: 1,
      corDiscoSol: C(0xff6a30), posDiscoSol: new THREE.Vector3(30, 2, -34),
      bloom: 1.05, saturacao: 0.92, vinheta: 0.48,
    },
  };
  // Estado de luz atual (interpolado a cada frame em direção ao alvo)
  const luzAtual = {};
  for (const [k, v] of Object.entries(PRESETS_LUZ.manha)) luzAtual[k] = v && v.clone ? v.clone() : v;
  let luzAlvo = PRESETS_LUZ.manha;

  function aplicarLuz() {
    const L = luzAtual;
    sol.visible = L.discoSol > 0.01;
    sol.material.opacity = L.discoSol;
    sol.material.color.copy(L.corDiscoSol).multiplyScalar(2.8);
    sol.position.copy(L.posDiscoSol);
    lua.visible = L.discoLua > 0.01;
    lua.material.opacity = L.discoLua;
    lua.material.color.setRGB(1.5, 1.6, 1.9);
    estrelasGrupo.visible = L.estrelas > 0.01;
    matEstrela.opacity = L.estrelas;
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
    const alvoCena = cenaVinculada;
    if (alvoCena && grupo.visible) {
      alvoCena.background.copy(L.ceu);
      if (alvoCena.fog) {
        alvoCena.fog.color.copy(L.nevoa);
        alvoCena.fog.near = L.perto;
        alvoCena.fog.far = L.longe;
      }
    }
    if (vfx) vfx.setNevoa(L.perto * 0.6, L.longe);
  }

  function interpolarLuz(k) {
    for (const [chave, alvo] of Object.entries(luzAlvo)) {
      const atual = luzAtual[chave];
      if (typeof alvo === 'number') luzAtual[chave] = atual + (alvo - atual) * k;
      else if (alvo.isColor) atual.lerp(alvo, k);
      else if (alvo.isVector3) atual.lerp(alvo, k);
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

  function iniciarGuerra(onFim) {
    if (estado.emGuerra) return;
    estado.emGuerra = true;
    estado.guerraT = 6.2;
    estado.onFim = onFim;
    aoEvento('guerra', { x: 0, y: 3.0, z: 0 });
    atualizarMarcadorBonecoJogador();
  }

  function setPrefeitoFalando(ativo) {
    if (prefeitoNpc.setFalando) prefeitoNpc.setFalando(ativo);
  }

  function moverPersonagemRotina(ent, alvo, dt, vel, intervaloAcao) {
    const pos = ent.pers.root.position;
    const dx = alvo.x - pos.x;
    const dz = alvo.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const andando = dist > 0.16;

    if (andando) {
      const passo = Math.min(dist, vel * dt);
      pos.x += (dx / dist) * passo;
      pos.z += (dz / dist) * passo;
      ent.pers.root.rotation.y = Math.atan2(dx, dz);
    } else if (alvo.miraX !== undefined && alvo.miraZ !== undefined) {
      const mdx = alvo.miraX - pos.x;
      const mdz = alvo.miraZ - pos.z;
      if (Math.hypot(mdx, mdz) > 0.05) {
        ent.pers.root.rotation.y = Math.atan2(mdx, mdz);
      }
    }

    if (!andando && alvo.ageNoLocal) {
      ent.acaoCd -= dt;
      if (ent.acaoCd <= 0) {
        ent.acaoCd = intervaloAcao;
        if (ent.pers.dispararAcao) ent.pers.dispararAcao();
        // Faíscas de golpe (treino / guerra) na frente do boneco
        if (vfx) {
          const ry = ent.pers.root.rotation.y;
          const cor = (ent.faccao || ent.estadoSnapshot?.faccao) === 'umbra' ? 0x66ffe0 : 0xffa030;
          setTimeout(() => vfx.impacto(pos, Math.sin(ry), Math.cos(ry), cor), 180);
        }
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

  function atualizar(dt, t, foco) {
    // Transição suave de luz (constante de tempo ~0.9s → quase completa em ~3s)
    interpolarLuz(1 - Math.exp(-dt / 0.9));
    aplicarLuz();
    atualizarVFX(dt, foco);
    if (vfx) vfx.atualizar(dt);

    orbePref.rotation.y = t * 1.4;
    prefeitoNpc.atualizar(dt, false);
    entradaDungeon.atualizar(dt, t);
    for (const p of pasMoinho) p.rotation.z -= dt * 0.9;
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
        const alvoX = u.faccao === 'solaris' ? -2.8 : 2.8;
        moverPersonagemRotina(u, {
          x: alvoX,
          z: u.alvoGuerraZ,
          miraX: 0,
          miraZ: u.alvoGuerraZ,
          ageNoLocal: true,
        }, dt, 4.8, 1.05);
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
        }, dt, 5.0, 0.95);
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
        }, dt, 4.8, 1.0);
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
        const chanceSol = estado.prefeito === 'neutro'
          ? 0.5
          : (estado.prefeito === 'solaris'
              ? 0.52 - (estado.revolta / 100)
              : 0.48 + (estado.revolta / 100));
        const vencedor = Math.random() < chanceSol ? 'solaris' : 'umbra';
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
        const alvo = getAlvoRotina(u.faccao, u.trabalho, estado.faseRotina, u.idx, u.loteCasa, t);
        moverPersonagemRotina(u, alvo, dt, 3.4, 2.0 + (u.idx % 3) * 0.4);
      }

      if (bonecoJogador) {
        const st = bonecoJogador.estadoSnapshot;
        const lote = loteJogadorAtual
          || lotes.find((l) => l.faccao === st.faccao && l.loteLocal === (st.loteLocal % coordsLotes.length));
        const alvoJ = getAlvoRotina(st.faccao, st.trabalho, estado.faseRotina, 1, lote, t);
        moverPersonagemRotina(bonecoJogador, alvoJ, dt, 3.8, 1.8);
        atualizarMarcadorBonecoJogador();
      }

      for (const ent of jogadoresOnline.values()) {
        const st = ent.snapshot;
        const alvoO = ent.alvoPos
          ? { x: ent.alvoPos.x, z: ent.alvoPos.z, ageNoLocal: false }
          : getAlvoRotina(st.faccao, st.trabalho || 'fazendeiro', estado.faseRotina, ent.slotIdx, ent.loteCasa, t);
        moverPersonagemRotina(ent, alvoO, dt, 4.0, 2.0);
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
    getPosBonecoJogador,
    setPrefeitoFalando,
    iniciarGuerra,
    entradaDungeon,
    posDungeon,
    atualizar,
  };
}
