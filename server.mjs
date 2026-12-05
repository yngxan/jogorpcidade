import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarServidorWS } from './ws-nativo.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4177);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(dir, 'data');
const ESTADO_FILE = path.join(DATA_DIR, 'estado.json');
const MAX_CHATS_CANAL = 80;
const MAX_TEXTO_CHAT = 140;
const BOSS_HP_MAX = 1000;
const BOSS_RESPAWN_MS = 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const MENSAGENS_SEED = {
  global: [
    {
      id: 'seed_g1',
      canal: 'global',
      faccao: 'solaris',
      arroba: '@prefeito',
      nivel: 10,
      classe: 'guerreiro',
      texto: 'Muralha de pé! Treinem na Escola que domingo às 20h a Guerra começa!',
      hora: '09:00',
    },
    {
      id: 'seed_g2',
      canal: 'global',
      faccao: 'umbra',
      arroba: '@kauan_umbra',
      nivel: 4,
      classe: 'mago',
      texto: 'Alguém mais upando pra pegar Nv.10 antes da Muralha cair?',
      hora: '09:04',
    },
    {
      id: 'seed_g3',
      canal: 'global',
      faccao: 'solaris',
      arroba: '@bia.forja',
      nivel: 7,
      classe: 'guerreiro',
      texto: 'Evoluí minha cabana pra Casa de Pedra! Bora Solaris!',
      hora: '09:08',
    },
  ],
  solaris: [
    {
      id: 'seed_s1',
      canal: 'cla',
      faccao: 'solaris',
      arroba: '@bia.forja',
      nivel: 7,
      classe: 'guerreiro',
      texto: 'Time Solaris: foquem na Oficina pra subir a torre rápido!',
      hora: '09:10',
    },
    {
      id: 'seed_s2',
      canal: 'cla',
      faccao: 'solaris',
      arroba: '@leo_sol',
      nivel: 10,
      classe: 'mago',
      texto: 'Magia arcana pronta! Domingo a Prefeitura será nossa!',
      hora: '09:12',
    },
  ],
  umbra: [
    {
      id: 'seed_u1',
      canal: 'cla',
      faccao: 'umbra',
      arroba: '@kauan_umbra',
      nivel: 4,
      classe: 'mago',
      texto: 'Umbra reunida! Quem tá na Mina garantindo cristal pro clã?',
      hora: '09:11',
    },
    {
      id: 'seed_u2',
      canal: 'cla',
      faccao: 'umbra',
      arroba: '@nyx.sombra',
      nivel: 10,
      classe: 'guerreiro',
      texto: 'Tropa Nv.10 pronta pra invadir o centro no domingo!',
      hora: '09:14',
    },
  ],
};

function normalizarArroba(raw) {
  const limpo = String(raw || '@morador').trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._-]/g, '').slice(0, 24);
  return '@' + (limpo || 'morador');
}

function hashFaccaoPadrao(arroba) {
  const s = arroba.replace(/^@+/, '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 2 === 0 ? 'solaris' : 'umbra';
}

function formatarHoraAgora() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function sanitizarPos(pos) {
  if (!pos || typeof pos !== 'object') return null;
  const x = Number(pos.x);
  const y = Number(pos.y || 0);
  const z = Number(pos.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return {
    x: Math.max(-60, Math.min(60, Math.round(x * 100) / 100)),
    y: Math.max(-5, Math.min(20, Math.round((Number.isFinite(y) ? y : 0) * 100) / 100)),
    z: Math.max(-60, Math.min(60, Math.round(z * 100) / 100)),
  };
}

function sanitizarAvatar(av) {
  if (!av || typeof av !== 'object') return {};
  return {
    sexo: av.sexo === 'F' ? 'F' : 'M',
    skin: String(av.skin || 'normal').slice(0, 28),
    pele: Number(av.pele) || 0xd2a486,
    cabeloEstilo: String(av.cabeloEstilo || 'curto').slice(0, 20),
    barbaEstilo: String(av.barbaEstilo || 'nenhuma').slice(0, 20),
    cabeloCor: Number(av.cabeloCor) || 0x2d201a,
    roupaCor: Number(av.roupaCor) || 0x9e927c,
    capa: String(av.capa || 'nenhuma').slice(0, 24),
    aura: String(av.aura || 'nenhuma').slice(0, 24),
    pet: String(av.pet || 'nenhum').slice(0, 24),
  };
}

function normalizarMorador(raw, anterior = null) {
  const arroba = normalizarArroba(raw?.arroba || anterior?.arroba);
  const faccao = raw?.faccao === 'umbra' || raw?.faccao === 'solaris'
    ? raw.faccao
    : (anterior?.faccao || hashFaccaoPadrao(arroba));
  const classe = raw?.classe === 'guerreiro' || raw?.classe === 'mago'
    ? raw.classe
    : (anterior?.classe || 'mago');
  const nivel = Math.max(1, Math.min(99, Number(raw?.nivel ?? anterior?.nivel) || 1));
  const loteRaw = raw?.lote ?? raw?.loteLocal ?? anterior?.lote ?? anterior?.loteLocal ?? 0;
  const lote = Math.max(0, Math.min(29, Math.floor(Number(loteRaw) || 0)));
  const casaRaw = raw?.casaNivel ?? raw?.nivelCasa ?? anterior?.casaNivel ?? 1;
  const casaNivel = Math.max(1, Math.min(3, Math.floor(Number(casaRaw) || 1)));
  const avatar = sanitizarAvatar(raw?.avatar || anterior?.avatar);
  const skin = String(raw?.skin || avatar.skin || anterior?.skin || 'normal').slice(0, 28);
  const pet = String(raw?.pet || avatar.pet || anterior?.pet || 'nenhum').slice(0, 24);
  avatar.skin = skin;
  avatar.pet = pet;
  const trabalho = String(raw?.trabalho || anterior?.trabalho || 'fazendeiro').slice(0, 24);
  const faseRotina = String(raw?.faseRotina || anterior?.faseRotina || 'manha').slice(0, 16);
  const pos = sanitizarPos(raw?.pos) || anterior?.pos || null;
  const pontosCla = Math.max(0, Math.round(Number(raw?.pontosCla ?? anterior?.pontosCla) || 0));
  const ouro = Math.max(0, Math.round(Number(raw?.ouro ?? anterior?.ouro) || 0));

  return {
    arroba,
    faccao,
    lote,
    loteLocal: lote,
    nivel,
    classe,
    casaNivel,
    nivelCasa: casaNivel,
    skin,
    pet,
    trabalho,
    faseRotina,
    pos,
    pontosCla,
    ouro,
    avatar,
    atualizadoEm: Date.now(),
  };
}

function normalizarChatMsg(raw, fallbackFaccao = 'solaris') {
  if (!raw || typeof raw !== 'object') return null;
  const texto = String(raw.texto || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTO_CHAT);
  if (!texto) return null;
  const canal = raw.canal === 'cla' || raw.canal === 'solaris' || raw.canal === 'umbra' ? 'cla' : 'global';
  const faccao = raw.faccao === 'umbra' ? 'umbra' : (raw.faccao === 'solaris' ? 'solaris' : fallbackFaccao);
  return {
    id: String(raw.id || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`).slice(0, 48),
    canal,
    faccao,
    arroba: normalizarArroba(raw.arroba),
    nivel: Math.max(1, Math.min(99, Number(raw.nivel) || 1)),
    classe: raw.classe === 'guerreiro' ? 'guerreiro' : 'mago',
    texto,
    hora: String(raw.hora || formatarHoraAgora()).slice(0, 5),
  };
}

function normalizarBoss(raw) {
  const hpMax = Math.max(100, Math.min(100000, Math.round(Number(raw?.hpMax) || BOSS_HP_MAX)));
  let hp = Number(raw?.hp);
  if (!Number.isFinite(hp) || hp <= 0) hp = hpMax;
  hp = Math.max(0, Math.min(hpMax, Math.round(hp)));
  return {
    hp,
    hpMax,
    derrotas: Math.max(0, Math.floor(Number(raw?.derrotas) || 0)),
    ultimoMatador: raw?.ultimoMatador ? normalizarArroba(raw.ultimoMatador) : null,
  };
}

function normalizarObras(raw) {
  const meta = Math.max(10, Math.min(10000, Math.round(Number(raw?.meta) || 100)));
  const solRaw = Number(raw?.solaris ?? 20);
  const umbRaw = Number(raw?.umbra ?? 15);
  return {
    solaris: Math.max(0, Math.min(meta, Math.round(Number.isFinite(solRaw) ? solRaw : 20))),
    umbra: Math.max(0, Math.min(meta, Math.round(Number.isFinite(umbRaw) ? umbRaw : 15))),
    meta,
  };
}

function normalizarPlacar(raw, moradores = {}) {
  if (raw && typeof raw === 'object' && (raw.solaris !== undefined || raw.umbra !== undefined)) {
    return {
      solaris: Math.max(0, Math.round(Number(raw.solaris) || 0)),
      umbra: Math.max(0, Math.round(Number(raw.umbra) || 0)),
    };
  }
  let solaris = 0;
  let umbra = 0;
  for (const m of Object.values(moradores)) {
    if (m.faccao === 'umbra') umbra += Number(m.pontosCla) || 0;
    else solaris += Number(m.pontosCla) || 0;
  }
  return { solaris, umbra };
}

function normalizarGuerra(raw) {
  const dono = raw?.donoPrefeitura === 'solaris' || raw?.donoPrefeitura === 'umbra' ? raw.donoPrefeitura : 'neutra';
  const imposto = Math.max(5, Math.min(20, Math.round(Number(raw?.imposto) || 10)));
  const revolta = Math.max(0, Math.min(30, Math.round(Number(raw?.revolta ?? Math.round(((imposto - 5) / 15) * 30)))));
  return {
    donoPrefeitura: dono,
    imposto,
    revolta,
    ultimaGuerra: raw?.ultimaGuerra || null,
    topMvps: Array.isArray(raw?.topMvps) ? raw.topMvps.slice(0, 3) : [],
  };
}

function carregarEstadoDisco() {
  const padrao = {
    moradores: {},
    chats: {
      global: MENSAGENS_SEED.global.map((m) => ({ ...m })),
      solaris: MENSAGENS_SEED.solaris.map((m) => ({ ...m })),
      umbra: MENSAGENS_SEED.umbra.map((m) => ({ ...m })),
    },
    boss: normalizarBoss(null),
    obras: normalizarObras(null),
    placar: { solaris: 0, umbra: 0 },
    guerra: normalizarGuerra(null),
    atualizadoEm: Date.now(),
  };

  try {
    if (!fs.existsSync(ESTADO_FILE)) return padrao;
    const raw = fs.readFileSync(ESTADO_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return padrao;

    const moradores = {};
    if (parsed.moradores && typeof parsed.moradores === 'object') {
      for (const [k, v] of Object.entries(parsed.moradores)) {
        const m = normalizarMorador({ ...v, arroba: v?.arroba || k });
        moradores[m.arroba] = m;
      }
    }

    const limparCanal = (arr, fallbackFaccao) => {
      if (!Array.isArray(arr)) return [];
      return arr.map((m) => normalizarChatMsg(m, fallbackFaccao)).filter(Boolean).slice(-MAX_CHATS_CANAL);
    };

    const chats = {
      global: limparCanal(parsed.chats?.global, 'solaris'),
      solaris: limparCanal(parsed.chats?.solaris, 'solaris'),
      umbra: limparCanal(parsed.chats?.umbra, 'umbra'),
    };
    if (chats.global.length === 0) chats.global = padrao.chats.global;
    if (chats.solaris.length === 0) chats.solaris = padrao.chats.solaris;
    if (chats.umbra.length === 0) chats.umbra = padrao.chats.umbra;

    return {
      moradores,
      chats,
      boss: normalizarBoss(parsed.boss),
      obras: normalizarObras(parsed.obras),
      placar: normalizarPlacar(parsed.placar, moradores),
      guerra: normalizarGuerra(parsed.guerra),
      atualizadoEm: Number(parsed.atualizadoEm) || Date.now(),
    };
  } catch (err) {
    console.warn('[estado] Falha ao ler estado.json, iniciando limpo:', err.message);
    return padrao;
  }
}

const estado = carregarEstadoDisco();
let saveTimer = null;
let bossRespawnTimer = null;
let salvando = false;
let salvarNovamente = false;

function escreverEstadoAtomicoSync() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${ESTADO_FILE}.${process.pid}.tmp`;
  estado.atualizadoEm = Date.now();
  fs.writeFileSync(tmp, JSON.stringify(estado, null, 2), 'utf8');
  fs.renameSync(tmp, ESTADO_FILE);
}

async function escreverEstadoAtomicoAsync() {
  if (salvando) {
    salvarNovamente = true;
    return;
  }
  salvando = true;
  try {
    await fs.promises.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${ESTADO_FILE}.${process.pid}.tmp`;
    estado.atualizadoEm = Date.now();
    await fs.promises.writeFile(tmp, JSON.stringify(estado, null, 2), 'utf8');
    await fs.promises.rename(tmp, ESTADO_FILE);
  } catch (err) {
    console.error('[estado] Erro ao salvar estado.json:', err.message);
  } finally {
    salvando = false;
    if (salvarNovamente) {
      salvarNovamente = false;
      agendarSalvar(250);
    }
  }
}

function agendarSalvar(delayMs = 600) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    escreverEstadoAtomicoAsync();
  }, delayMs);
  saveTimer.unref?.();
}

function calcularPlacar() {
  return {
    solaris: estado.placar.solaris || 0,
    umbra: estado.placar.umbra || 0,
    total: Object.keys(estado.moradores).length,
  };
}

function calcularTopMvps(limite = 3) {
  return Object.values(estado.moradores)
    .slice()
    .sort((a, b) => {
      const dp = (b.pontosCla || 0) - (a.pontosCla || 0);
      if (dp !== 0) return dp;
      const dn = (b.nivel || 1) - (a.nivel || 1);
      if (dn !== 0) return dn;
      return (b.nivelCasa || 1) - (a.nivelCasa || 1);
    })
    .slice(0, limite)
    .map((m) => ({
      arroba: m.arroba,
      faccao: m.faccao,
      pontosCla: m.pontosCla || 0,
      nivel: m.nivel || 1,
      classe: m.classe || 'mago',
    }));
}

function somarPontosCla(arroba, faccao, pontos) {
  const pts = Math.max(1, Math.min(300, Math.round(Number(pontos) || 0)));
  if (!pts) return null;
  const fac = faccao === 'umbra' ? 'umbra' : 'solaris';
  const arr = normalizarArroba(arroba);
  estado.placar[fac] = (estado.placar[fac] || 0) + pts;
  const atual = estado.moradores[arr] || normalizarMorador({ arroba: arr, faccao: fac });
  atual.pontosCla = (atual.pontosCla || 0) + pts;
  atual.faccao = fac;
  atual.atualizadoEm = Date.now();
  estado.moradores[arr] = atual;
  agendarSalvar();
  return { arroba: arr, faccao: fac, pontos: pts };
}

function resolverGuerraServidor(impostoOpcional) {
  if (Number.isFinite(Number(impostoOpcional))) {
    const imp = Math.max(5, Math.min(20, Math.round(Number(impostoOpcional))));
    estado.guerra.imposto = imp;
    estado.guerra.revolta = Math.round(((imp - 5) / 15) * 30);
  }
  const sol = estado.placar.solaris || 0;
  const umb = estado.placar.umbra || 0;
  const dono = estado.guerra.donoPrefeitura;
  const revolta = estado.guerra.revolta || 0;

  const effSol = sol * (dono === 'solaris' ? (1 - revolta / 100) : 1);
  const effUmb = umb * (dono === 'umbra' ? (1 - revolta / 100) : 1);

  let vencedor;
  if (Math.abs(effSol - effUmb) > 0.001) {
    vencedor = effSol > effUmb ? 'solaris' : 'umbra';
  } else {
    // Desempate determinístico por soma de níveis dos moradores; persistindo empate, desafiante leva
    let nvSol = 0, nvUmb = 0;
    for (const m of Object.values(estado.moradores)) {
      if (m.faccao === 'umbra') nvUmb += m.nivel || 1;
      else nvSol += m.nivel || 1;
    }
    if (nvSol !== nvUmb) vencedor = nvSol > nvUmb ? 'solaris' : 'umbra';
    else vencedor = dono === 'solaris' ? 'umbra' : 'solaris';
  }

  const topMvps = calcularTopMvps(3);
  estado.guerra.donoPrefeitura = vencedor;
  estado.guerra.ultimaGuerra = Date.now();
  estado.guerra.topMvps = topMvps;
  agendarSalvar();

  return {
    vencedor,
    forcaSolaris: Math.round(effSol),
    forcaUmbra: Math.round(effUmb),
    placar: calcularPlacar(),
    guerra: { ...estado.guerra },
    topMvps,
  };
}

const sessoes = new Map();

function listarOnline() {
  const porArroba = new Map();
  for (const jogador of sessoes.values()) {
    if (!jogador?.arroba) continue;
    porArroba.set(jogador.arroba, jogador);
  }
  return Array.from(porArroba.values());
}

function enviarJSON(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (urlPath === '/api/health' || urlPath === '/health') {
    enviarJSON(res, 200, { ok: true, uptime: Math.round(process.uptime()) });
    return;
  }

  if (urlPath === '/api/estado') {
    const online = listarOnline();
    const placar = calcularPlacar();
    const topMvps = calcularTopMvps(3);
    enviarJSON(res, 200, {
      ok: true,
      placar,
      guerra: { ...estado.guerra },
      topMvps,
      totalMoradores: placar.total,
      onlineCount: online.length,
      online,
      boss: { ...estado.boss },
      obras: { ...estado.obras },
      chats: {
        global: estado.chats.global.slice(-30),
        solaris: estado.chats.solaris.slice(-30),
        umbra: estado.chats.umbra.slice(-30),
      },
      atualizadoEm: estado.atualizadoEm,
    });
    return;
  }

  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const seg0 = rel.split('/')[0];
  if (seg0 === 'data' || seg0 === 'deploy' || rel === 'server.mjs' || rel === 'ws-nativo.mjs') {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  let full = path.resolve(dir, rel);
  const relCheck = path.relative(dir, full);
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    full = path.join(full, 'index.html');
  }

  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  });
  fs.createReadStream(full).pipe(res);
});

const wss = criarServidorWS(server, { path: '/ws', heartbeatMs: 25000 });

function emitirPresenca(evento, arroba = null) {
  const online = listarOnline();
  const placar = calcularPlacar();
  wss.broadcast({
    tipo: 'presenca',
    evento,
    arroba,
    onlineCount: online.length,
    online,
    placar,
    totalMoradores: placar.total,
  });
}

wss.on('connection', (cliente) => {
  const placarInicial = calcularPlacar();
  const onlineInicial = listarOnline();
  const topMvpsInicial = calcularTopMvps(3);
  cliente.send({
    tipo: 'boas_vindas',
    onlineCount: onlineInicial.length,
    online: onlineInicial,
    placar: placarInicial,
    guerra: { ...estado.guerra },
    topMvps: topMvpsInicial,
    totalMoradores: placarInicial.total,
    boss: { ...estado.boss },
    obras: { ...estado.obras },
    chats: {
      global: estado.chats.global,
    },
  });

  cliente.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch (_) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (msg.tipo === 'ping') {
      cliente.send({ tipo: 'pong', t: msg.t || Date.now() });
      return;
    }

    if (msg.tipo === 'entrar') {
      const arroba = normalizarArroba(msg.arroba || msg.jogador?.arroba);
      const existente = estado.moradores[arroba] || null;
      const jogador = normalizarMorador({ ...(msg.jogador || {}), arroba }, existente);
      estado.moradores[arroba] = jogador;
      sessoes.set(cliente, jogador);
      agendarSalvar();

      const fac = jogador.faccao === 'umbra' ? 'umbra' : 'solaris';
      const placar = calcularPlacar();
      const online = listarOnline();

      cliente.send({
        tipo: 'historico_chat',
        global: estado.chats.global,
        cla: estado.chats[fac],
        faccao: fac,
      });

      cliente.send({
        tipo: 'placar_estado',
        placar,
        topMvps: calcularTopMvps(3),
        totalMoradores: placar.total,
        onlineCount: online.length,
      });

      cliente.send({
        tipo: 'boss_estado',
        boss: { ...estado.boss },
      });

      cliente.send({
        tipo: 'obras_estado',
        obras: { ...estado.obras },
      });

      emitirPresenca('entrou', arroba);
      return;
    }

    if (msg.tipo === 'mover' || msg.tipo === 'estado') {
      const atual = sessoes.get(cliente);
      const arroba = normalizarArroba(msg.arroba || msg.jogador?.arroba || atual?.arroba);
      if (!arroba) return;
      const base = estado.moradores[arroba] || atual || null;
      const jogador = normalizarMorador({ ...(msg.jogador || {}), arroba }, base);
      estado.moradores[arroba] = jogador;
      sessoes.set(cliente, jogador);

      let ganhouPontos = false;
      if (base) {
        const dNivel = Math.max(0, (jogador.nivel || 1) - (base.nivel || 1));
        const dCasa = Math.max(0, (jogador.casaNivel || 1) - (base.casaNivel || 1));
        const ptsEvo = dNivel * 10 + dCasa * 25;
        if (ptsEvo > 0) {
          somarPontosCla(arroba, jogador.faccao, ptsEvo);
          ganhouPontos = true;
        }
      }
      agendarSalvar();

      wss.broadcast(
        { tipo: 'estado_jogador', jogador },
        (c) => c !== cliente
      );

      if (ganhouPontos) {
        const placar = calcularPlacar();
        wss.broadcast({
          tipo: 'placar_estado',
          placar,
          topMvps: calcularTopMvps(3),
          totalMoradores: placar.total,
          onlineCount: listarOnline().length,
        });
      }
      return;
    }

    if (msg.tipo === 'pontos_cla') {
      const sessao = sessoes.get(cliente);
      const resPts = somarPontosCla(
        msg.arroba || sessao?.arroba,
        msg.faccao || sessao?.faccao,
        msg.pontos
      );
      if (!resPts) return;
      const placar = calcularPlacar();
      wss.broadcast({
        tipo: 'placar_estado',
        placar,
        topMvps: calcularTopMvps(3),
        ultimaAcao: resPts,
        totalMoradores: placar.total,
        onlineCount: listarOnline().length,
      });
      return;
    }

    if (msg.tipo === 'guerra_resolver') {
      const resultado = resolverGuerraServidor(msg.imposto);
      wss.broadcast({
        tipo: 'guerra_resultado',
        ...resultado,
      });
      return;
    }

    if (msg.tipo === 'boss_ataque') {
      if (estado.boss.hp <= 0) {
        cliente.send({ tipo: 'boss_estado', boss: { ...estado.boss } });
        return;
      }
      const danoRaw = Number(msg.dano);
      if (!Number.isFinite(danoRaw) || danoRaw <= 0) return;
      const dano = Math.max(1, Math.min(300, Math.round(danoRaw)));
      const sessao = sessoes.get(cliente);
      const arroba = normalizarArroba(msg.arroba || sessao?.arroba);
      const faccao = msg.faccao === 'umbra' ? 'umbra' : (msg.faccao === 'solaris' ? 'solaris' : (sessao?.faccao || 'solaris'));
      const skill = String(msg.skill || 'corte').slice(0, 20);

      estado.boss.hp = Math.max(0, estado.boss.hp - dano);
      agendarSalvar();

      wss.broadcast({
        tipo: 'boss_estado',
        boss: { ...estado.boss },
        atacante: arroba,
        faccao,
        skill,
        dano,
      });

      if (estado.boss.hp <= 0) {
        estado.boss.derrotas += 1;
        estado.boss.ultimoMatador = arroba;
        somarPontosCla(arroba, faccao, 50);
        agendarSalvar();

        wss.broadcast({
          tipo: 'boss_derrotado',
          boss: { ...estado.boss },
          matador: arroba,
          faccao,
          skill,
          dano,
        });
        wss.broadcast({
          tipo: 'placar_estado',
          placar: calcularPlacar(),
          topMvps: calcularTopMvps(3),
        });

        if (bossRespawnTimer) clearTimeout(bossRespawnTimer);
        bossRespawnTimer = setTimeout(() => {
          bossRespawnTimer = null;
          estado.boss.hp = estado.boss.hpMax;
          agendarSalvar();
          wss.broadcast({
            tipo: 'boss_estado',
            boss: { ...estado.boss },
            respawn: true,
          });
        }, BOSS_RESPAWN_MS);
        bossRespawnTimer.unref?.();
      }
      return;
    }

    if (msg.tipo === 'obra_contribuir') {
      const faccao = msg.faccao === 'umbra' ? 'umbra' : 'solaris';
      const valRaw = Number(msg.valor);
      if (!Number.isFinite(valRaw) || valRaw <= 0) return;
      const valor = Math.max(1, Math.min(50, Math.round(valRaw)));
      const sessao = sessoes.get(cliente);
      const arroba = normalizarArroba(msg.arroba || sessao?.arroba);

      const meta = estado.obras.meta || 100;
      const antes = estado.obras[faccao] || 0;
      estado.obras[faccao] = Math.min(meta, antes + valor);
      somarPontosCla(arroba, faccao, Math.max(1, Math.min(50, valor * 3)));
      agendarSalvar();

      wss.broadcast({
        tipo: 'obras_estado',
        obras: { ...estado.obras },
        faccao,
        valor,
        autor: arroba,
      });
      wss.broadcast({
        tipo: 'placar_estado',
        placar: calcularPlacar(),
        topMvps: calcularTopMvps(3),
      });
      return;
    }

    if (msg.tipo === 'chat') {
      const sessao = sessoes.get(cliente);
      const faccaoFallback = sessao?.faccao || 'solaris';
      const normalizada = normalizarChatMsg({
        ...msg,
        arroba: sessao?.arroba || msg.arroba,
        faccao: sessao?.faccao || msg.faccao,
        nivel: sessao?.nivel || msg.nivel,
        classe: sessao?.classe || msg.classe,
      }, faccaoFallback);
      if (!normalizada) return;

      const chaveCanal = normalizada.canal === 'cla'
        ? (normalizada.faccao === 'umbra' ? 'umbra' : 'solaris')
        : 'global';

      const lista = estado.chats[chaveCanal];
      if (!lista.some((m) => m.id === normalizada.id)) {
        lista.push(normalizada);
        if (lista.length > MAX_CHATS_CANAL) {
          estado.chats[chaveCanal] = lista.slice(-MAX_CHATS_CANAL);
        }
        agendarSalvar();
      }

      wss.broadcast({ tipo: 'chat', msg: normalizada }, (c) => {
        if (normalizada.canal === 'global') return true;
        const s = sessoes.get(c);
        return !s || s.faccao === normalizada.faccao;
      });
    }
  });

  cliente.on('close', () => {
    const jogador = sessoes.get(cliente);
    sessoes.delete(cliente);
    if (jogador?.arroba) {
      emitirPresenca('saiu', jogador.arroba);
    }
  });
});

function encerrarLimpo() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (bossRespawnTimer) {
    clearTimeout(bossRespawnTimer);
    bossRespawnTimer = null;
  }
  try {
    escreverEstadoAtomicoSync();
  } catch (_) {}
  wss.fecharTudo();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref?.();
}

process.on('SIGINT', encerrarLimpo);
process.on('SIGTERM', encerrarLimpo);

server.listen(PORT, HOST, () => {
  console.log(`Reinos da Muralha (HTTP + WS) rodando em http://${HOST}:${PORT}`);
});
