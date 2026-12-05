// Dungeon 3D PS1 · Reinos da Muralha
// - criarEntradaDungeon(): arco gótico de pedra com caveiras e tochas, escada descendo pro escuro e portão de ferro
// - criarArenaDungeon(): salão de pedra circular com pilares quebrados, braseiros de fogo azul/roxo e chão rúnico
// Tudo em matPS1/meshPS1 (vertex snap + texturas pixeladas) — pronto pra plugar no mapa.js
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1 } from './ps1.js';

// ============================================================================
// PEÇAS COMPARTILHADAS
// ============================================================================
function criarMateriais() {
  return {
    pedra: matPS1(0x4a4658, 'pedra'),
    pedraEscura: matPS1(0x2c2a36, 'pedra'),
    pedraMusgo: matPS1(0x3e4a3a, 'pedra'),
    chao: matPS1(0x2a2834, 'chao_pedra'),
    osso: matPS1(0xd8ccb0, 'ruido'),
    vazio: matPS1(0x030206, 'ruido', { semTextura: true }),
    ferro: matPS1(0x3a3c46, 'metal'),
    ferroEscuro: matPS1(0x22232a, 'metal'),
    madeira: matPS1(0x3a2a1c, 'madeira'),
    fogo: matPS1(0xff8a28, 'ruido', { semTextura: true, emissive: 0xff5a10, emissiveIntensity: 2.4 }),
    fogoAzul: matPS1(0x58b8ff, 'ruido', { semTextura: true, emissive: 0x2a6cff, emissiveIntensity: 2.6 }),
    fogoRoxo: matPS1(0xb46cff, 'ruido', { semTextura: true, emissive: 0x7a22ff, emissiveIntensity: 2.6 }),
    olhoCaveira: matPS1(0x66ffe0, 'ruido', { semTextura: true, emissive: 0x22e8c0, emissiveIntensity: 1.8 }),
  };
}

// Caveira low-poly PS1 (crânio + órbitas + mandíbula), ~0.42 de altura com escala 1
function criarCaveira(mat, escala = 1, olhosBrilham = false) {
  const g = new THREE.Group();
  const cranio = meshPS1(new THREE.IcosahedronGeometry(0.2, 0), mat.osso, 0.3);
  cranio.scale.set(1, 0.92, 1.05);
  cranio.position.y = 0.22;
  const face = meshPS1(new THREE.BoxGeometry(0.24, 0.16, 0.2), mat.osso, 0.3);
  face.position.set(0, 0.12, 0.05);
  const matOrbita = olhosBrilham ? mat.olhoCaveira : mat.vazio;
  for (const lx of [-0.065, 0.065]) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.065, 0.04), matOrbita);
    o.position.set(lx, 0.2, 0.18);
    g.add(o);
  }
  const nariz = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.03), mat.vazio);
  nariz.position.set(0, 0.13, 0.16);
  const mand = meshPS1(new THREE.BoxGeometry(0.2, 0.06, 0.16), mat.osso, 0.3);
  mand.position.set(0, 0.03, 0.06);
  for (let i = -2; i <= 2; i++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.02), mat.vazio);
    d.position.set(i * 0.035, 0.075, 0.15);
    g.add(d);
  }
  g.add(cranio, face, nariz, mand);
  g.scale.setScalar(escala);
  return g;
}

// Tocha de parede: suporte de ferro + chama emissiva + luz pontual
function criarTocha(mat, matChama, corLuz, intensidade = 2.2) {
  const g = new THREE.Group();
  const suporte = meshPS1(new THREE.BoxGeometry(0.08, 0.08, 0.36), mat.ferro, 0.3);
  suporte.position.set(0, 0, 0.18);
  const haste = meshPS1(new THREE.CylinderGeometry(0.05, 0.035, 0.42, 5), mat.madeira, 0.3);
  haste.position.set(0, 0.16, 0.36);
  const copa = meshPS1(new THREE.CylinderGeometry(0.11, 0.06, 0.12, 6), mat.ferroEscuro, 0.3);
  copa.position.set(0, 0.4, 0.36);
  const chama = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), matChama);
  chama.position.set(0, 0.6, 0.36);
  const luz = new THREE.PointLight(corLuz, intensidade, 9, 1.6);
  luz.position.set(0, 0.75, 0.5);
  g.add(suporte, haste, copa, chama, luz);
  return { grupo: g, chama, luz, base: intensidade, fase: Math.random() * 10 };
}

// Braseiro de pé (bacia de ferro sobre coluna) — usado na arena
function criarBraseiro(mat, matChama, corLuz) {
  const g = new THREE.Group();
  const pe = meshPS1(new THREE.CylinderGeometry(0.34, 0.46, 0.22, 6), mat.pedraEscura, 0.4);
  pe.position.y = 0.11;
  const col = meshPS1(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 6), mat.pedra, 0.4);
  col.position.y = 0.77;
  const bacia = meshPS1(new THREE.CylinderGeometry(0.52, 0.26, 0.3, 7), mat.ferroEscuro, 0.35);
  bacia.position.y = 1.47;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const garra = meshPS1(new THREE.ConeGeometry(0.06, 0.24, 4), mat.ferro, 0.2);
    garra.position.set(Math.cos(a) * 0.5, 1.68, Math.sin(a) * 0.5);
    garra.rotation.z = -Math.cos(a) * 0.35;
    garra.rotation.x = Math.sin(a) * 0.35;
    g.add(garra);
  }
  const chamas = [];
  for (let i = 0; i < 3; i++) {
    const ch = new THREE.Mesh(new THREE.ConeGeometry(0.2 - i * 0.04, 0.7 - i * 0.12, 5), matChama);
    const a = (i / 3) * Math.PI * 2;
    ch.position.set(Math.cos(a) * 0.12 * (i > 0 ? 1 : 0), 1.92, Math.sin(a) * 0.12 * (i > 0 ? 1 : 0));
    g.add(ch);
    chamas.push(ch);
  }
  const luz = new THREE.PointLight(corLuz, 3.2, 13, 1.5);
  luz.position.y = 2.3;
  g.add(pe, col, bacia, luz);
  return { grupo: g, chamas, luz, base: 3.2, fase: Math.random() * 10 };
}

function animarFogo(itens, t) {
  for (const it of itens) {
    const lista = it.chamas || [it.chama];
    lista.forEach((c, i) => {
      c.scale.set(1, 0.82 + Math.sin(t * (11 + i * 3) + it.fase) * 0.22, 1);
      c.rotation.y = t * (2.2 + i);
    });
    it.luz.intensity = it.base * (0.86 + Math.sin(t * 13 + it.fase) * 0.09 + Math.sin(t * 29 + it.fase * 2) * 0.05);
  }
}

// Pedregulho irregular (para entulho e encosta rochosa)
function criarPedregulho(mat, r, rnd) {
  const m = meshPS1(new THREE.DodecahedronGeometry(r, 0), mat, 0.5);
  m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
  m.scale.set(1 + rnd() * 0.4, 0.7 + rnd() * 0.4, 1 + rnd() * 0.3);
  return m;
}

function geradorAleatorio(semente) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// ============================================================================
// ENTRADA DA MASMORRA GÓTICA
// ============================================================================
/**
 * Entrada da Dungeon: encosta rochosa, arco gótico com caveiras e tochas,
 * escada descendo pro escuro e portão de ferro (levadiço).
 * Origem no chão, de frente pra +Z. Ocupa ~8 × 7 e ~6.5 de altura.
 * @returns {{ grupo, atualizar(dt,t), abrirPortao(), fecharPortao(), pontosFogo, hit, pontoPorta }}
 */
export function criarEntradaDungeon(opts = {}) {
  const mat = criarMateriais();
  const rnd = geradorAleatorio(opts.semente || 7);
  const grupo = new THREE.Group();
  grupo.name = 'dungeon_entrada';

  // --- Encosta rochosa atrás do arco (a masmorra "entra" na rocha) ---
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.05 + (i / 15) * 0.9);
    const r = 2.6 + rnd() * 1.4;
    const p = criarPedregulho(i % 3 === 0 ? mat.pedraMusgo : mat.pedraEscura, 0.9 + rnd() * 0.9, rnd);
    p.position.set(Math.cos(a) * r * 1.25, 0.4 + rnd() * 2.6, -Math.sin(a) * r - 0.6);
    grupo.add(p);
  }
  const morro = meshPS1(new THREE.CylinderGeometry(2.6, 4.2, 4.6, 8, 1, false, Math.PI * 0.5, Math.PI), mat.pedraEscura, 1.0);
  morro.position.set(0, 2.3, -1.2);
  morro.rotation.y = Math.PI;
  grupo.add(morro);

  // --- Piso de pedra na frente ---
  const piso = meshPS1(new THREE.BoxGeometry(5.6, 0.16, 3.4), mat.chao, 0.8, { castShadow: false });
  piso.position.set(0, 0.08, 1.2);
  grupo.add(piso);

  // --- Pilares do arco ---
  const LARG = 1.55; // meia-largura do vão
  for (const lado of [-1, 1]) {
    const base = meshPS1(new THREE.BoxGeometry(1.0, 0.5, 1.0), mat.pedraEscura, 0.5);
    base.position.set(lado * (LARG + 0.42), 0.25, 0);
    const pilar = meshPS1(new THREE.BoxGeometry(0.78, 3.2, 0.82), mat.pedra, 0.5);
    pilar.position.set(lado * (LARG + 0.42), 2.1, 0);
    const capitel = meshPS1(new THREE.BoxGeometry(0.98, 0.26, 0.98), mat.pedraEscura, 0.5);
    capitel.position.set(lado * (LARG + 0.42), 3.82, 0);
    grupo.add(base, pilar, capitel);

    // Pináculo gótico em cima de cada pilar
    const pin = meshPS1(new THREE.ConeGeometry(0.32, 1.3, 4), mat.pedraEscura, 0.4);
    pin.position.set(lado * (LARG + 0.42), 5.9, 0);
    pin.rotation.y = Math.PI / 4;
    grupo.add(pin);

    // Pilha de caveiras na base
    for (let k = 0; k < 3; k++) {
      const cav = criarCaveira(mat, 0.85 - k * 0.1);
      cav.position.set(lado * (LARG + 0.42) + (k - 1) * 0.26 * lado, 0.5 + (k === 2 ? 0.3 : 0), 0.62 + (k === 1 ? 0.14 : 0));
      cav.rotation.y = lado * 0.3 + (rnd() - 0.5) * 0.6;
      grupo.add(cav);
    }
  }

  // --- Arco ogival (dois arcos de círculo que se encontram em ponta) ---
  const segs = 7;
  const raioArco = LARG * 1.6;
  const centroOgiva = raioArco - LARG - 0.42; // distância do centro de cada arco até o eixo
  const aFim = Math.acos(centroOgiva / raioArco); // ângulo em que as duas metades se encontram no topo
  for (const lado of [-1, 1]) {
    const cx = -lado * centroOgiva; // centro do arco do lado oposto (forma ogiva)
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * aFim;
      const a1 = ((i + 1) / segs) * aFim;
      const am = (a0 + a1) / 2;
      const x = cx + lado * Math.cos(am) * raioArco;
      const y = 3.95 + Math.sin(am) * raioArco;
      const bloco = meshPS1(new THREE.BoxGeometry(0.82, raioArco * (a1 - a0) + 0.06, 0.86), i % 2 ? mat.pedra : mat.pedraEscura, 0.45);
      bloco.position.set(x, y, 0);
      bloco.rotation.z = lado * am;
      grupo.add(bloco);
    }
  }
  // Pedra-chave com caveira de olhos brilhantes
  const chave = meshPS1(new THREE.BoxGeometry(0.72, 0.8, 0.94), mat.pedraEscura, 0.45);
  chave.position.set(0, 3.95 + raioArco * Math.sin(aFim) + 0.05, 0);
  grupo.add(chave);
  const caveiraChave = criarCaveira(mat, 1.35, true);
  caveiraChave.position.set(0, chave.position.y - 0.32, 0.36);
  grupo.add(caveiraChave);
  const luzChave = new THREE.PointLight(0x44ffd8, 1.2, 4, 1.8);
  luzChave.position.set(0, chave.position.y - 0.05, 0.9);
  grupo.add(luzChave);

  // Parede escura do fundo do vão (o "nada" pra onde a escada desce)
  const fundoVao = new THREE.Mesh(new THREE.PlaneGeometry(LARG * 2.2, 5.2), mat.vazio);
  fundoVao.position.set(0, 2.2, -3.6);
  grupo.add(fundoVao);
  for (const lado of [-1, 1]) {
    const paredeTunel = meshPS1(new THREE.BoxGeometry(0.3, 4.4, 3.6), mat.pedraEscura, 0.6);
    paredeTunel.position.set(lado * (LARG + 0.1), 1.6, -1.8);
    grupo.add(paredeTunel);
  }
  const tetoTunel = meshPS1(new THREE.BoxGeometry(LARG * 2.4, 0.3, 3.6), mat.pedraEscura, 0.6);
  tetoTunel.position.set(0, 3.7, -1.8);
  grupo.add(tetoTunel);

  // --- Escada descendo pro escuro (degraus cada vez mais escuros) ---
  const nDegraus = 9;
  for (let i = 0; i < nDegraus; i++) {
    const k = i / (nDegraus - 1);
    const cor = new THREE.Color(0x4a4658).multiplyScalar(1 - k * 0.85);
    const m = matPS1(cor.getHex(), 'pedra');
    const d = meshPS1(new THREE.BoxGeometry(LARG * 2 - 0.1, 0.24, 0.42), m, 0.4, { castShadow: false });
    d.position.set(0, 0.06 - i * 0.24, 0.2 - i * 0.4);
    grupo.add(d);
  }
  // Névoa escura no fundo da escada (planos semitransparentes empilhados)
  const matNevoa = new THREE.MeshBasicMaterial({ color: 0x05040a, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(LARG * 2.1, 4), matNevoa);
    n.position.set(0, 1.0 - i * 0.3, -1.2 - i * 0.8);
    grupo.add(n);
  }

  // --- Portão de ferro (levadiço) ---
  const portao = new THREE.Group();
  const larguraP = LARG * 2 - 0.1;
  const alturaP = 3.4;
  for (let i = 0; i <= 7; i++) {
    const x = -larguraP / 2 + (i / 7) * larguraP;
    const barra = meshPS1(new THREE.BoxGeometry(0.09, alturaP, 0.09), mat.ferro, 0.3);
    barra.position.set(x, alturaP / 2, 0);
    const ponta = meshPS1(new THREE.ConeGeometry(0.07, 0.24, 4), mat.ferro, 0.2);
    ponta.position.set(x, -0.1, 0);
    ponta.rotation.x = Math.PI;
    portao.add(barra, ponta);
  }
  for (const y of [0.55, 1.6, 2.65]) {
    const trav = meshPS1(new THREE.BoxGeometry(larguraP + 0.1, 0.12, 0.12), mat.ferroEscuro, 0.3);
    trav.position.set(0, y, 0.02);
    portao.add(trav);
  }
  portao.position.set(0, 0.16, 0.18);
  grupo.add(portao);

  // Correntes do levadiço
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const elo = meshPS1(new THREE.TorusGeometry(0.06, 0.02, 3, 6), mat.ferroEscuro, 0.2);
      elo.position.set(lado * (larguraP / 2 - 0.08), 3.6 + i * 0.12, 0.32);
      elo.rotation.y = i % 2 ? Math.PI / 2 : 0;
      grupo.add(elo);
    }
  }

  // --- Tochas nos pilares ---
  const tochas = [];
  for (const lado of [-1, 1]) {
    const t = criarTocha(mat, mat.fogo, 0xff8a30, 2.4);
    t.grupo.position.set(lado * (LARG + 0.42), 2.5, 0.41);
    grupo.add(t.grupo);
    tochas.push(t);
  }

  // --- Ossos espalhados e placa rúnica ---
  for (let i = 0; i < 7; i++) {
    const osso = meshPS1(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 4), mat.osso, 0.2);
    osso.position.set((rnd() - 0.5) * 4.6, 0.19, 1.2 + rnd() * 1.6);
    osso.rotation.set(Math.PI / 2, rnd() * Math.PI, 0);
    grupo.add(osso);
  }
  const placa = meshPS1(new THREE.BoxGeometry(0.9, 1.1, 0.18), mat.pedraEscura, 0.4);
  placa.position.set(2.75, 0.6, 1.8);
  placa.rotation.set(-0.08, -0.4, 0.06);
  grupo.add(placa);
  const matRuna = matPS1(0x9a6cff, 'ruido', { semTextura: true, emissive: 0x6a2cff, emissiveIntensity: 1.6 });
  for (let i = 0; i < 3; i++) {
    const runa = new THREE.Mesh(new THREE.BoxGeometry(0.5 - i * 0.1, 0.06, 0.04), matRuna);
    runa.position.set(0, 0.25 - i * 0.22, 0.1);
    placa.add(runa);
  }

  // --- Alvo de clique (pra o mapa abrir a arena) ---
  const hit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 5.6, 3.2), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 2.6, 0.4);
  hit.userData = { tipoClick: 'dungeon' };
  grupo.add(hit);

  // --- Animação ---
  const estado = { portaoAlvo: 0, portaoAtual: 0 };
  function abrirPortao() { estado.portaoAlvo = 1; }
  function fecharPortao() { estado.portaoAlvo = 0; }

  function atualizar(dt, t) {
    animarFogo(tochas, t);
    estado.portaoAtual += (estado.portaoAlvo - estado.portaoAtual) * Math.min(1, dt * 1.6);
    portao.position.y = 0.16 + estado.portaoAtual * (alturaP - 0.4);
    matRuna.emissiveIntensity = 1.3 + Math.sin(t * 2.2) * 0.5;
    mat.olhoCaveira.emissiveIntensity = 1.5 + Math.sin(t * 3.1) * 0.6;
    luzChave.intensity = 1.0 + Math.sin(t * 3.1) * 0.35;
  }

  // Pontos de fogo (coordenadas locais do grupo) pra partículas do vfx3d
  const pontosFogo = tochas.map((t) => ({
    x: t.grupo.position.x, y: t.grupo.position.y + 0.62, z: t.grupo.position.z + 0.36, tipo: 'fogo',
  }));

  return {
    grupo,
    atualizar,
    abrirPortao,
    fecharPortao,
    pontosFogo,
    hit,
    pontoPorta: new THREE.Vector3(0, 0, 1.6),
  };
}

// ============================================================================
// ARENA INTERNA DA DUNGEON
// ============================================================================
/**
 * Arena: salão circular de pedra, pilares (alguns quebrados), braseiros de fogo
 * azul/roxo, chão rúnico pulsante e trono do Boss ao fundo (−Z).
 * Centro na origem. Raio útil ~9.
 * @returns {{ grupo, atualizar(dt,t), pontosFogo, raio, centroBoss, limites, setRunasAtivas(v) }}
 */
export function criarArenaDungeon(opts = {}) {
  const mat = criarMateriais();
  const rnd = geradorAleatorio(opts.semente || 13);
  const grupo = new THREE.Group();
  grupo.name = 'dungeon_arena';
  const R = opts.raio || 11;

  // --- Chão ---
  const chao = meshPS1(new THREE.CylinderGeometry(R, R, 0.2, 20), mat.chao, 1.0, { castShadow: false });
  chao.position.y = -0.1;
  grupo.add(chao);

  // --- Círculo rúnico (anéis + glifos + estrela central) ---
  const matRunaChao = new THREE.MeshBasicMaterial({ color: 0x7a4cff });
  const matRunaChao2 = new THREE.MeshBasicMaterial({ color: 0x3ad8ff });
  const runas = new THREE.Group();
  runas.position.y = 0.012;
  grupo.add(runas);
  for (const [r, m] of [[4.6, matRunaChao], [3.9, matRunaChao2], [1.4, matRunaChao]]) {
    const anel = new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r, 40), m);
    anel.rotation.x = -Math.PI / 2;
    runas.add(anel);
  }
  // Glifos entre os anéis
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const glifo = new THREE.Group();
    const h = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.06), i % 2 ? matRunaChao : matRunaChao2);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.3), i % 2 ? matRunaChao : matRunaChao2);
    v.position.x = (i % 3 - 1) * 0.12;
    glifo.add(h, v);
    glifo.rotation.x = -Math.PI / 2;
    glifo.position.set(Math.cos(a) * 4.25, 0, Math.sin(a) * 4.25);
    glifo.rotation.z = -a;
    runas.add(glifo);
  }
  // Estrela de 5 pontas (pentagrama) inscrita no anel interno
  const pontos = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    pontos.push(new THREE.Vector2(Math.cos(a) * 3.85, Math.sin(a) * 3.85));
  }
  for (let i = 0; i < 5; i++) {
    const p0 = pontos[i];
    const p1 = pontos[(i + 2) % 5];
    const len = p0.distanceTo(p1);
    const linha = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.07), matRunaChao2);
    linha.rotation.x = -Math.PI / 2;
    linha.rotation.z = -Math.atan2(p1.y - p0.y, p1.x - p0.x);
    linha.position.set((p0.x + p1.x) / 2, 0.002, (p0.y + p1.y) / 2);
    runas.add(linha);
  }

  // --- Paredes circulares com arcos cegos ---
  const nParedes = 16;
  for (let i = 0; i < nParedes; i++) {
    const a = (i / nParedes) * Math.PI * 2;
    const larg = 2 * R * Math.sin(Math.PI / nParedes) + 0.1;
    const parede = meshPS1(new THREE.BoxGeometry(larg, 6.5, 0.8), i % 2 ? mat.pedra : mat.pedraEscura, 0.9);
    parede.position.set(Math.cos(a) * (R + 0.3), 3.25, Math.sin(a) * (R + 0.3));
    parede.rotation.y = -a + Math.PI / 2;
    grupo.add(parede);
    // Nicho escuro (arco cego) — exceto atrás do trono
    if (i !== 12) {
      const nicho = new THREE.Mesh(new THREE.PlaneGeometry(larg * 0.5, 2.6), mat.vazio);
      nicho.position.set(Math.cos(a) * (R - 0.12), 1.6, Math.sin(a) * (R - 0.12));
      nicho.rotation.y = -a - Math.PI / 2;
      grupo.add(nicho);
      if (i % 4 === 1) {
        const cav = criarCaveira(mat, 0.9, i % 8 === 1);
        cav.position.set(Math.cos(a) * (R - 0.35), 0.35, Math.sin(a) * (R - 0.35));
        cav.rotation.y = -a - Math.PI / 2;
        grupo.add(cav);
      }
    }
  }

  // --- Pilares (alguns quebrados, com entulho) ---
  const nPilares = 8;
  for (let i = 0; i < nPilares; i++) {
    const a = (i / nPilares) * Math.PI * 2 + Math.PI / nPilares;
    const x = Math.cos(a) * (R - 3.2);
    const z = Math.sin(a) * (R - 3.2);
    const quebrado = i % 3 === 1;
    const alt = quebrado ? 1.6 + rnd() * 1.4 : 6.2;
    const base = meshPS1(new THREE.BoxGeometry(1.1, 0.4, 1.1), mat.pedraEscura, 0.5);
    base.position.set(x, 0.2, z);
    const fuste = meshPS1(new THREE.CylinderGeometry(0.42, 0.48, alt, 8), mat.pedra, 0.6);
    fuste.position.set(x, 0.4 + alt / 2, z);
    grupo.add(base, fuste);
    if (quebrado) {
      // Topo quebrado caído no chão + pedregulhos
      const pedaco = meshPS1(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 8), mat.pedra, 0.6);
      const ad = a + 0.5;
      pedaco.position.set(x + Math.cos(ad) * 1.4, 0.42, z + Math.sin(ad) * 1.4);
      pedaco.rotation.set(Math.PI / 2, 0, ad);
      grupo.add(pedaco);
      const ponta = meshPS1(new THREE.ConeGeometry(0.48, 0.5, 8), mat.pedraEscura, 0.4);
      ponta.position.set(x, 0.4 + alt + 0.12, z);
      ponta.rotation.set(rnd() * 0.5, 0, rnd() * 0.5);
      grupo.add(ponta);
      for (let k = 0; k < 4; k++) {
        const p = criarPedregulho(mat.pedraEscura, 0.18 + rnd() * 0.2, rnd);
        p.position.set(x + (rnd() - 0.5) * 2.2, 0.15, z + (rnd() - 0.5) * 2.2);
        grupo.add(p);
      }
    } else {
      const capitel = meshPS1(new THREE.BoxGeometry(1.15, 0.36, 1.15), mat.pedraEscura, 0.5);
      capitel.position.set(x, 0.4 + alt + 0.18, z);
      grupo.add(capitel);
    }
  }

  // --- Braseiros azul/roxo ---
  const braseiros = [];
  const nBras = 6;
  for (let i = 0; i < nBras; i++) {
    const a = (i / nBras) * Math.PI * 2;
    const azul = i % 2 === 0;
    const b = criarBraseiro(mat, azul ? mat.fogoAzul : mat.fogoRoxo, azul ? 0x3a8cff : 0x9a3cff);
    b.grupo.position.set(Math.cos(a) * (R - 1.4), 0, Math.sin(a) * (R - 1.4));
    b.tipo = azul ? 'azul' : 'roxo';
    grupo.add(b.grupo);
    braseiros.push(b);
  }

  // --- Trono do Boss no fundo (−Z) ---
  const trono = new THREE.Group();
  trono.position.set(0, 0, -(R - 2.0));
  grupo.add(trono);
  for (let i = 0; i < 3; i++) {
    const deg = meshPS1(new THREE.BoxGeometry(5.2 - i * 1.1, 0.3, 2.6 - i * 0.5), mat.pedraEscura, 0.6);
    deg.position.y = 0.15 + i * 0.3;
    trono.add(deg);
  }
  const assento = meshPS1(new THREE.BoxGeometry(1.8, 0.5, 1.2), mat.pedra, 0.5);
  assento.position.set(0, 1.15, -0.2);
  const encosto = meshPS1(new THREE.BoxGeometry(1.9, 3.6, 0.4), mat.pedra, 0.6);
  encosto.position.set(0, 2.7, -0.75);
  trono.add(assento, encosto);
  for (const lado of [-1, 1]) {
    const espinho = meshPS1(new THREE.ConeGeometry(0.22, 1.4, 4), mat.pedraEscura, 0.3);
    espinho.position.set(lado * 0.8, 5.1, -0.75);
    trono.add(espinho);
  }
  const caveiraTrono = criarCaveira(mat, 1.6, true);
  caveiraTrono.position.set(0, 3.9, -0.5);
  trono.add(caveiraTrono);

  // --- Correntes pendendo do escuro ---
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 3 + rnd() * 4;
    const n = 6 + Math.floor(rnd() * 6);
    for (let k = 0; k < n; k++) {
      const elo = meshPS1(new THREE.TorusGeometry(0.08, 0.025, 3, 6), mat.ferroEscuro, 0.2);
      elo.position.set(Math.cos(a) * r, 8.5 - k * 0.15, Math.sin(a) * r);
      elo.rotation.y = k % 2 ? Math.PI / 2 : 0;
      grupo.add(elo);
    }
  }

  // Luz ambiente fria da arena (bem fraca — o clima vem dos braseiros)
  const luzRuna = new THREE.PointLight(0x6a4cff, 1.6, 10, 1.4);
  luzRuna.position.set(0, 0.6, 0);
  grupo.add(luzRuna);

  let runasAtivas = 1;
  function setRunasAtivas(v) { runasAtivas = v; }

  function atualizar(dt, t) {
    animarFogo(braseiros, t);
    const pulso = 0.55 + Math.sin(t * 1.8) * 0.25;
    const k = pulso * runasAtivas + 0.15;
    matRunaChao.color.setRGB(0.48 * k * 2.2, 0.3 * k * 2.2, 1.0 * k * 2.2);
    matRunaChao2.color.setRGB(0.23 * k * 2.0, 0.85 * k * 2.0, 1.0 * k * 2.0);
    runas.rotation.y = t * 0.05;
    luzRuna.intensity = 1.0 + k * 1.4;
    mat.olhoCaveira.emissiveIntensity = 1.4 + Math.sin(t * 2.6) * 0.6;
  }

  const pontosFogo = braseiros.map((b) => ({
    x: b.grupo.position.x, y: 2.05, z: b.grupo.position.z, tipo: b.tipo,
  }));

  return {
    grupo,
    atualizar,
    pontosFogo,
    raio: R,
    centroBoss: new THREE.Vector3(0, 0, -(R - 4.5)),
    limites: { raio: R - 1.6 },
    setRunasAtivas,
  };
}
