// Chat Retrô do Próprio Time (Clã) + Chat Global (Todos) com Tags de Level e Classe

const STORAGE_KEY = 'reinos_chat_msgs_v1';
const CANAL_BC = 'reinos_chat';
const MAX_MSGS = 60;
const MAX_TEXTO = 140;

const MENSAGENS_INICIAIS = [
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
];

function formatarHoraAgora() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function normalizarMsg(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const canal = raw.canal === 'cla' ? 'cla' : 'global';
  const faccao = raw.faccao === 'umbra' ? 'umbra' : 'solaris';
  const classe = raw.classe === 'guerreiro' ? 'guerreiro' : 'mago';
  const nivel = Math.max(1, Math.min(99, Number(raw.nivel) || 1));
  const arroba = String(raw.arroba || '@morador').trim().slice(0, 26) || '@morador';
  const texto = String(raw.texto || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTO);
  if (!texto) return null;
  return {
    id: String(raw.id || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    canal,
    faccao,
    arroba: arroba.startsWith('@') ? arroba : `@${arroba}`,
    nivel,
    classe,
    texto,
    hora: String(raw.hora || formatarHoraAgora()).slice(0, 5),
  };
}

export function criarChat(getMoradorEstado, opcoes = {}) {
  const ouvintes = new Set();
  const enviarRemoto = typeof opcoes?.enviarRemoto === 'function' ? opcoes.enviarRemoto : null;
  let mensagens = [];

  function carregar() {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (Array.isArray(parsed) && parsed.length > 0) {
          mensagens = parsed.map(normalizarMsg).filter(Boolean).slice(-MAX_MSGS);
          if (mensagens.length > 0) return;
        }
      }
    } catch (_) {}
    mensagens = MENSAGENS_INICIAIS.map((m) => ({ ...m }));
    salvar();
  }

  function salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mensagens.slice(-MAX_MSGS)));
    } catch (_) {}
  }

  function notificar(msg) {
    for (const cb of ouvintes) {
      try {
        cb(msg);
      } catch (_) {}
    }
  }

  function registrarMensagem(msg) {
    if (!msg || mensagens.some((m) => m.id === msg.id)) return false;
    mensagens.push(msg);
    if (mensagens.length > MAX_MSGS) {
      mensagens = mensagens.slice(-MAX_MSGS);
    }
    salvar();
    notificar(msg);
    return true;
  }

  let bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CANAL_BC);
      bc.onmessage = (ev) => {
        const msg = normalizarMsg(ev?.data);
        if (msg) registrarMensagem(msg);
      };
    }
  } catch (_) {
    bc = null;
  }

  carregar();

  function listar(canal = 'global', faccaoAtual) {
    const c = canal === 'cla' ? 'cla' : 'global';
    const fac = faccaoAtual || getMoradorEstado?.()?.faccao || 'solaris';
    if (c === 'cla') {
      return mensagens.filter((m) => m.canal === 'cla' && m.faccao === fac);
    }
    return mensagens.filter((m) => m.canal === 'global');
  }

  function enviar(canal, texto) {
    const limpo = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTO);
    if (!limpo) return null;
    const estado = getMoradorEstado?.() || {};
    const msg = normalizarMsg({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      canal: canal === 'cla' ? 'cla' : 'global',
      faccao: estado.faccao === 'umbra' ? 'umbra' : 'solaris',
      arroba: estado.arroba || '@morador',
      nivel: estado.nivel || 1,
      classe: estado.classe === 'guerreiro' ? 'guerreiro' : 'mago',
      texto: limpo,
      hora: formatarHoraAgora(),
    });
    if (!msg) return null;
    registrarMensagem(msg);
    let enviouWS = false;
    if (enviarRemoto) {
      try {
        enviouWS = !!enviarRemoto(msg);
      } catch (_) {}
    }
    if (!enviouWS) {
      try {
        bc?.postMessage(msg);
      } catch (_) {}
    }
    return msg;
  }

  function receberRemoto(raw) {
    const msg = normalizarMsg(raw);
    if (!msg) return false;
    return registrarMensagem(msg);
  }

  function importarHistorico({ global: globLista, cla: claLista, faccao } = {}) {
    const novasGlobal = Array.isArray(globLista) ? globLista.map(normalizarMsg).filter(Boolean) : [];
    const novasCla = Array.isArray(claLista) ? claLista.map(normalizarMsg).filter(Boolean) : [];
    const fac = faccao === 'umbra' ? 'umbra' : (getMoradorEstado?.()?.faccao === 'umbra' ? 'umbra' : 'solaris');

    let mudou = false;
    if (novasGlobal.length > 0) {
      mensagens = mensagens.filter((m) => m.canal !== 'global');
      mensagens.push(...novasGlobal.slice(-MAX_MSGS));
      mudou = true;
    }
    if (novasCla.length > 0) {
      mensagens = mensagens.filter((m) => !(m.canal === 'cla' && m.faccao === fac));
      mensagens.push(...novasCla.slice(-MAX_MSGS));
      mudou = true;
    }

    if (mudou) {
      const vistos = new Set();
      mensagens = mensagens.filter((m) => {
        if (vistos.has(m.id)) return false;
        vistos.add(m.id);
        return true;
      }).slice(-MAX_MSGS * 2);
      salvar();
    }
    return mudou;
  }

  function onNovaMensagem(cb) {
    if (typeof cb !== 'function') return () => {};
    ouvintes.add(cb);
    return () => ouvintes.delete(cb);
  }

  return {
    listar,
    enviar,
    receberRemoto,
    importarHistorico,
    onNovaMensagem,
  };
}
