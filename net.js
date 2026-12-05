// Cliente Multiplayer WebSocket com fallback automático offline (localStorage) e reconexão suave

const WS_URL_STORAGE_KEY = 'reinos_ws_url';
const HEARTBEAT_MS = 20000;
const PONG_TIMEOUT_MS = 10000;
const BACKOFF_PASSOS_MS = [2000, 4000, 8000, 15000, 30000];

function normalizarUrlWS(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let url = s;
  if (url.startsWith('http://')) url = 'ws://' + url.slice(7);
  else if (url.startsWith('https://')) url = 'wss://' + url.slice(8);
  else if (!url.startsWith('ws://') && !url.startsWith('wss://')) {
    const proto = typeof location !== 'undefined' && location.protocol === 'https:' ? 'wss://' : 'ws://';
    url = proto + url.replace(/^\/+/, '');
  }
  try {
    const u = new URL(url);
    if (!u.pathname || u.pathname === '/') u.pathname = '/ws';
    return u.toString();
  } catch (_) {
    return null;
  }
}

function resolverUrlWS() {
  if (typeof window === 'undefined' || typeof location === 'undefined') return null;

  const qs = new URLSearchParams(location.search).get('ws');
  if (qs) {
    const norm = normalizarUrlWS(qs);
    if (norm) {
      try { localStorage.setItem(WS_URL_STORAGE_KEY, norm); } catch (_) {}
      return norm;
    }
  }

  if (window.REINOS_WS_URL) {
    const norm = normalizarUrlWS(window.REINOS_WS_URL);
    if (norm) return norm;
  }

  try {
    const salva = localStorage.getItem(WS_URL_STORAGE_KEY);
    if (salva) {
      const norm = normalizarUrlWS(salva);
      if (norm) return norm;
    }
  } catch (_) {}

  if (location.protocol !== 'http:' && location.protocol !== 'https:') return null;
  if (location.hostname.endsWith('.github.io')) return null;

  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

function empacotarJogador(jogador) {
  if (!jogador || typeof jogador !== 'object') return null;
  const av = jogador.avatar || {};
  return {
    arroba: jogador.arroba || '@morador',
    faccao: jogador.faccao === 'umbra' ? 'umbra' : 'solaris',
    lote: Number(jogador.loteLocal ?? jogador.lote ?? 0) || 0,
    loteLocal: Number(jogador.loteLocal ?? jogador.lote ?? 0) || 0,
    nivel: Number(jogador.nivel) || 1,
    classe: jogador.classe === 'guerreiro' ? 'guerreiro' : 'mago',
    casaNivel: Number(jogador.nivelCasa ?? jogador.casaNivel ?? 1) || 1,
    nivelCasa: Number(jogador.nivelCasa ?? jogador.casaNivel ?? 1) || 1,
    skin: String(av.skin || jogador.skin || 'normal'),
    pet: String(av.pet || jogador.pet || 'nenhum'),
    trabalho: String(jogador.trabalho || 'fazendeiro'),
    faseRotina: String(jogador.faseRotina || 'manha'),
    pontosCla: Math.max(0, Math.round(Number(jogador.pontosCla) || 0)),
    ouro: Math.max(0, Math.round(Number(jogador.ouro) || 0)),
    pos: jogador.pos ? {
      x: Math.round(Number(jogador.pos.x || 0) * 100) / 100,
      y: Math.round(Number(jogador.pos.y || 0) * 100) / 100,
      z: Math.round(Number(jogador.pos.z || 0) * 100) / 100,
    } : null,
    avatar: {
      sexo: av.sexo === 'F' ? 'F' : 'M',
      skin: String(av.skin || 'normal'),
      pele: Number(av.pele) || 0xd2a486,
      cabeloEstilo: String(av.cabeloEstilo || 'curto'),
      barbaEstilo: String(av.barbaEstilo || 'nenhuma'),
      cabeloCor: Number(av.cabeloCor) || 0x2d201a,
      roupaCor: Number(av.roupaCor) || 0x9e927c,
      capa: String(av.capa || 'nenhuma'),
      aura: String(av.aura || 'nenhuma'),
      pet: String(av.pet || 'nenhum'),
    },
  };
}

export function criarClienteRede() {
  const ouvintes = new Set();
  const url = resolverUrlWS();

  let ws = null;
  let estadoConexao = 'offline'; // 'offline' | 'conectando' | 'online'
  let jogadorAtual = null;
  let tentativas = 0;
  let timerReconexao = null;
  let timerPing = null;
  let timerPong = null;
  let ultimoEnvioEstadoMs = 0;
  let timerThrottleEstado = null;
  let pendenteEstado = null;

  const onlineMap = new Map();
  let placarAtual = null;
  let guerraAtual = null;
  let topMvpsAtual = [];
  let bossAtual = null;
  let obrasAtual = null;
  let demandaAtual = null;
  let totalMoradores = 0;
  let onlineCount = 0;

  function emitir(tipo, payload = {}) {
    const evento = { tipo, ...payload, status: status() };
    for (const cb of ouvintes) {
      try {
        cb(evento);
      } catch (_) {}
    }
  }

  function limparTimersHeartbeat() {
    if (timerPing) { clearInterval(timerPing); timerPing = null; }
    if (timerPong) { clearTimeout(timerPong); timerPong = null; }
  }

  function iniciarHeartbeat() {
    limparTimersHeartbeat();
    timerPing = setInterval(() => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      try {
        ws.send(JSON.stringify({ tipo: 'ping', t: Date.now() }));
      } catch (_) {
        return;
      }
      if (timerPong) clearTimeout(timerPong);
      timerPong = setTimeout(() => {
        try { ws?.close(); } catch (_) {}
      }, PONG_TIMEOUT_MS);
    }, HEARTBEAT_MS);
  }

  function atualizarListaOnline(lista) {
    onlineMap.clear();
    if (Array.isArray(lista)) {
      for (const j of lista) {
        if (j?.arroba) onlineMap.set(j.arroba, j);
      }
    }
    onlineCount = onlineMap.size;
  }

  function agendarReconexao() {
    if (!url || timerReconexao) return;
    const delay = BACKOFF_PASSOS_MS[Math.min(tentativas, BACKOFF_PASSOS_MS.length - 1)];
    tentativas += 1;
    timerReconexao = setTimeout(() => {
      timerReconexao = null;
      abrirSocket();
    }, delay);
  }

  function enviarPacote(obj) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(obj));
      return true;
    } catch (_) {
      return false;
    }
  }

  function abrirSocket() {
    if (!url || typeof WebSocket === 'undefined') return;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;

    estadoConexao = 'conectando';
    emitir('status');

    let sock;
    try {
      sock = new WebSocket(url);
    } catch (_) {
      estadoConexao = 'offline';
      agendarReconexao();
      return;
    }
    ws = sock;

    sock.onopen = () => {
      tentativas = 0;
      estadoConexao = 'online';
      iniciarHeartbeat();
      if (jogadorAtual) {
        enviarPacote({ tipo: 'entrar', arroba: jogadorAtual.arroba, jogador: jogadorAtual });
      }
      emitir('status');
    };

    sock.onmessage = (ev) => {
      if (timerPong) { clearTimeout(timerPong); timerPong = null; }
      let msg;
      try {
        msg = JSON.parse(String(ev.data));
      } catch (_) {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.tipo === 'pong') return;

      if (msg.tipo === 'boas_vindas') {
        atualizarListaOnline(msg.online);
        if (msg.placar) placarAtual = msg.placar;
        if (msg.guerra) guerraAtual = msg.guerra;
        if (Array.isArray(msg.topMvps)) topMvpsAtual = msg.topMvps;
        if (msg.boss) bossAtual = msg.boss;
        if (msg.obras) obrasAtual = msg.obras;
        if (msg.demanda) demandaAtual = msg.demanda;
        if (typeof msg.totalMoradores === 'number') totalMoradores = msg.totalMoradores;
        if (typeof msg.onlineCount === 'number') onlineCount = msg.onlineCount;
        emitir('presenca', { online: Array.from(onlineMap.values()), placar: placarAtual });
        if (placarAtual) emitir('placar_estado', { placar: placarAtual, topMvps: topMvpsAtual });
        if (bossAtual) emitir('boss_estado', { boss: bossAtual });
        if (obrasAtual) emitir('obras_estado', { obras: obrasAtual });
        if (demandaAtual) emitir('demanda_estado', { demanda: demandaAtual });
        if (msg.chats?.global) {
          emitir('historico_chat', { global: msg.chats.global, cla: [] });
        }
        return;
      }

      if (msg.tipo === 'historico_chat') {
        emitir('historico_chat', {
          global: Array.isArray(msg.global) ? msg.global : [],
          cla: Array.isArray(msg.cla) ? msg.cla : [],
          faccao: msg.faccao,
        });
        return;
      }

      if (msg.tipo === 'presenca') {
        atualizarListaOnline(msg.online);
        if (msg.placar) placarAtual = msg.placar;
        if (typeof msg.totalMoradores === 'number') totalMoradores = msg.totalMoradores;
        if (typeof msg.onlineCount === 'number') onlineCount = msg.onlineCount;
        emitir('presenca', {
          evento: msg.evento,
          arroba: msg.arroba,
          online: Array.from(onlineMap.values()),
          placar: placarAtual,
        });
        return;
      }

      if (msg.tipo === 'placar' || msg.tipo === 'placar_estado') {
        if (msg.placar) placarAtual = msg.placar;
        if (Array.isArray(msg.topMvps)) topMvpsAtual = msg.topMvps;
        if (typeof msg.totalMoradores === 'number') totalMoradores = msg.totalMoradores;
        if (typeof msg.onlineCount === 'number') onlineCount = msg.onlineCount;
        emitir('placar_estado', {
          placar: placarAtual,
          topMvps: topMvpsAtual,
          ultimaAcao: msg.ultimaAcao || null,
        });
        return;
      }

      if (msg.tipo === 'guerra_resultado') {
        if (msg.placar) placarAtual = msg.placar;
        if (msg.guerra) guerraAtual = msg.guerra;
        if (Array.isArray(msg.topMvps)) topMvpsAtual = msg.topMvps;
        emitir('guerra_resultado', {
          vencedor: msg.vencedor,
          forcaSolaris: msg.forcaSolaris,
          forcaUmbra: msg.forcaUmbra,
          placar: placarAtual,
          guerra: guerraAtual,
          topMvps: topMvpsAtual,
        });
        return;
      }

      if (msg.tipo === 'estado_jogador' && msg.jogador?.arroba) {
        onlineMap.set(msg.jogador.arroba, msg.jogador);
        onlineCount = onlineMap.size;
        emitir('estado_jogador', {
          jogador: msg.jogador,
          online: Array.from(onlineMap.values()),
        });
        return;
      }

      if (msg.tipo === 'boss_estado' && msg.boss) {
        bossAtual = msg.boss;
        emitir('boss_estado', {
          bossId: msg.bossId || 'lich',
          boss: msg.boss,
          atacante: msg.atacante,
          faccao: msg.faccao,
          skill: msg.skill,
          dano: msg.dano,
          respawn: !!msg.respawn,
        });
        return;
      }

      if (msg.tipo === 'boss_derrotado' && msg.boss) {
        bossAtual = msg.boss;
        emitir('boss_derrotado', {
          bossId: msg.bossId || 'lich',
          boss: msg.boss,
          matador: msg.matador,
          faccao: msg.faccao,
          skill: msg.skill,
          dano: msg.dano,
        });
        return;
      }

      if (msg.tipo === 'obras_estado' && msg.obras) {
        obrasAtual = msg.obras;
        emitir('obras_estado', {
          obras: msg.obras,
          faccao: msg.faccao,
          valor: msg.valor,
          autor: msg.autor,
        });
        return;
      }

      if (msg.tipo === 'demanda_estado' && msg.demanda) {
        demandaAtual = msg.demanda;
        emitir('demanda_estado', {
          demanda: msg.demanda,
          faccao: msg.faccao,
          recurso: msg.recurso,
          trabalho: msg.trabalho,
          autor: msg.autor,
        });
        return;
      }

      if (msg.tipo === 'chat' && msg.msg) {
        emitir('chat', { msg: msg.msg });
      }
    };

    sock.onerror = () => {};

    sock.onclose = () => {
      if (ws === sock) ws = null;
      limparTimersHeartbeat();
      const mudou = estadoConexao !== 'offline';
      estadoConexao = 'offline';
      onlineMap.clear();
      onlineCount = 0;
      if (mudou) emitir('status');
      agendarReconexao();
    };
  }

  function conectar(jogador) {
    const emp = empacotarJogador(jogador);
    if (emp) jogadorAtual = emp;

    if (!url) {
      estadoConexao = 'offline';
      emitir('status');
      return false;
    }

    if (ws && ws.readyState === WebSocket.OPEN && jogadorAtual) {
      enviarPacote({ tipo: 'entrar', arroba: jogadorAtual.arroba, jogador: jogadorAtual });
      return true;
    }

    abrirSocket();
    return true;
  }

  function enviarEstado(jogador, opcoes = {}) {
    const emp = empacotarJogador(jogador);
    if (!emp) return false;
    jogadorAtual = emp;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;

    const tipo = opcoes.mover ? 'mover' : 'estado';
    const agora = Date.now();
    const minIntervalo = opcoes.imediato ? 0 : (opcoes.mover ? 900 : 250);

    if (agora - ultimoEnvioEstadoMs >= minIntervalo) {
      ultimoEnvioEstadoMs = agora;
      if (timerThrottleEstado) {
        clearTimeout(timerThrottleEstado);
        timerThrottleEstado = null;
      }
      pendenteEstado = null;
      return enviarPacote({ tipo, arroba: emp.arroba, jogador: emp });
    }

    pendenteEstado = { tipo, arroba: emp.arroba, jogador: emp };
    if (!timerThrottleEstado) {
      timerThrottleEstado = setTimeout(() => {
        timerThrottleEstado = null;
        if (!pendenteEstado) return;
        const pkt = pendenteEstado;
        pendenteEstado = null;
        ultimoEnvioEstadoMs = Date.now();
        enviarPacote(pkt);
      }, minIntervalo);
    }
    return true;
  }

  function enviarChat(msg) {
    if (!msg || typeof msg !== 'object') return false;
    return enviarPacote({
      tipo: 'chat',
      id: msg.id,
      canal: msg.canal === 'cla' ? 'cla' : 'global',
      faccao: msg.faccao === 'umbra' ? 'umbra' : 'solaris',
      arroba: msg.arroba,
      nivel: msg.nivel,
      classe: msg.classe,
      texto: msg.texto,
      hora: msg.hora,
    });
  }

  function enviarAtaqueBoss({ dano, skill, arroba, faccao, bossId, andar } = {}) {
    const d = Math.max(1, Math.min(300, Math.round(Number(dano) || 0)));
    if (!d) return false;
    return enviarPacote({
      tipo: 'boss_ataque',
      dano: d,
      skill: String(skill || 'corte'),
      bossId: bossId || (Number(andar) === 2 ? 'aranha' : 'lich'),
      andar: Number(andar) || (bossId === 'aranha' ? 2 : 1),
      arroba: arroba || jogadorAtual?.arroba || '@morador',
      faccao: faccao === 'umbra' ? 'umbra' : (jogadorAtual?.faccao || 'solaris'),
    });
  }

  function enviarContribuicaoObra({ faccao, valor = 5, arroba } = {}) {
    const v = Math.max(1, Math.min(50, Math.round(Number(valor) || 0)));
    if (!v) return false;
    return enviarPacote({
      tipo: 'obra_contribuir',
      faccao: faccao === 'umbra' ? 'umbra' : (jogadorAtual?.faccao || 'solaris'),
      valor: v,
      arroba: arroba || jogadorAtual?.arroba || '@morador',
    });
  }

  function enviarPontosCla({ arroba, faccao, pontos } = {}) {
    const p = Math.max(1, Math.min(300, Math.round(Number(pontos) || 0)));
    if (!p) return false;
    return enviarPacote({
      tipo: 'pontos_cla',
      arroba: arroba || jogadorAtual?.arroba || '@morador',
      faccao: faccao === 'umbra' ? 'umbra' : (jogadorAtual?.faccao || 'solaris'),
      pontos: p,
    });
  }

  function enviarResolverGuerra({ imposto } = {}) {
    return enviarPacote({
      tipo: 'guerra_resolver',
      imposto: Number.isFinite(Number(imposto)) ? Number(imposto) : undefined,
    });
  }

  function enviarTrabalhoFeito({ faccao, trabalho, recurso, ouro } = {}) {
    return enviarPacote({
      tipo: 'trabalho_feito',
      faccao: faccao === 'umbra' ? 'umbra' : (jogadorAtual?.faccao || 'solaris'),
      trabalho: String(trabalho || 'fazendeiro'),
      recurso: recurso || undefined,
      ouro: Math.max(0, Math.round(Number(ouro) || 0)),
    });
  }

  function onEvento(cb) {
    if (typeof cb !== 'function') return () => {};
    ouvintes.add(cb);
    return () => ouvintes.delete(cb);
  }

  function status() {
    return {
      estado: estadoConexao,
      online: Array.from(onlineMap.values()),
      onlineCount,
      placar: placarAtual,
      guerra: guerraAtual,
      topMvps: topMvpsAtual,
      boss: bossAtual,
      obras: obrasAtual,
      demanda: demandaAtual,
      totalMoradores,
      url,
    };
  }

  return {
    conectar,
    enviarEstado,
    enviarChat,
    enviarAtaqueBoss,
    enviarContribuicaoObra,
    enviarPontosCla,
    enviarResolverGuerra,
    enviarTrabalhoFeito,
    onEvento,
    status,
  };
}
