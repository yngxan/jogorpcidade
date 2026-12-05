// Sistema de 3 Missões Diárias persistidas por data (YYYY-MM-DD) em localStorage

export const CHAVE_MISSOES = 'reinos_missoes_v1';

export const MISSOES_DIARIAS = [
  { id: 'treinar', titulo: 'Treinar na Escola', meta: 2, ouro: 60, xp: 30, acao: 'escola' },
  { id: 'trabalhar', titulo: 'Trabalhar / Farmar', meta: 2, ouro: 80, xp: 25, acao: 'trabalho' },
  { id: 'boss', titulo: 'Atacar o Boss na Dungeon', meta: 3, ouro: 120, xp: 50, acao: 'dungeon' },
];

export function dataHojeLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function criarEstadoVazio(data) {
  const missoes = {};
  for (const cfg of MISSOES_DIARIAS) {
    missoes[cfg.id] = { progresso: 0, resgatada: false };
  }
  return { data, missoes };
}

export function criarMissoesDiarias({ onMudanca, onResgate } = {}) {
  let estado = criarEstadoVazio(dataHojeLocal());

  function salvar() {
    try {
      localStorage.setItem(CHAVE_MISSOES, JSON.stringify(estado));
    } catch (_) {}
  }

  function garantirDiaAtual() {
    const hoje = dataHojeLocal();
    if (estado.data === hoje && estado.missoes) return false;
    estado = criarEstadoVazio(hoje);
    salvar();
    return true;
  }

  function carregar() {
    const hoje = dataHojeLocal();
    try {
      const bruto = localStorage.getItem(CHAVE_MISSOES);
      if (bruto) {
        const parsed = JSON.parse(bruto);
        if (parsed && parsed.data === hoje && parsed.missoes && typeof parsed.missoes === 'object') {
          const limpo = criarEstadoVazio(hoje);
          for (const cfg of MISSOES_DIARIAS) {
            const item = parsed.missoes[cfg.id];
            if (item && typeof item === 'object') {
              const prog = Math.max(0, Math.min(cfg.meta, Math.trunc(Number(item.progresso) || 0)));
              limpo.missoes[cfg.id] = { progresso: prog, resgatada: !!item.resgatada };
            }
          }
          estado = limpo;
          return estado;
        }
      }
    } catch (_) {}
    estado = criarEstadoVazio(hoje);
    salvar();
    return estado;
  }

  function listar() {
    garantirDiaAtual();
    return MISSOES_DIARIAS.map((cfg) => {
      const reg = estado.missoes[cfg.id] || { progresso: 0, resgatada: false };
      const progresso = Math.max(0, Math.min(cfg.meta, reg.progresso || 0));
      const completa = progresso >= cfg.meta;
      const resgatada = !!reg.resgatada;
      return {
        ...cfg,
        progresso,
        completa,
        resgatada,
        pronta: completa && !resgatada,
      };
    });
  }

  function contarProntas() {
    return listar().filter((m) => m.pronta).length;
  }

  function registrarProgresso(id, qtd = 1) {
    garantirDiaAtual();
    const cfg = MISSOES_DIARIAS.find((m) => m.id === id);
    if (!cfg) return false;
    const reg = estado.missoes[id] || (estado.missoes[id] = { progresso: 0, resgatada: false });
    if (reg.progresso >= cfg.meta) return false;

    const antes = reg.progresso;
    reg.progresso = Math.min(cfg.meta, reg.progresso + Math.max(1, Math.trunc(qtd)));
    if (reg.progresso === antes) return false;

    salvar();
    const completouAgora = antes < cfg.meta && reg.progresso >= cfg.meta;
    onMudanca?.(listar(), { id, completouAgora, cfg });
    return true;
  }

  function resgatar(id) {
    garantirDiaAtual();
    const cfg = MISSOES_DIARIAS.find((m) => m.id === id);
    const reg = estado.missoes[id];
    if (!cfg || !reg || reg.progresso < cfg.meta || reg.resgatada) return null;

    reg.resgatada = true;
    salvar();

    const detalhe = { tipo: 'resgate', id: cfg.id, ouro: cfg.ouro, xp: cfg.xp };
    onResgate?.(detalhe, cfg);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('reinos:missao', { detail: detalhe }));
    }
    onMudanca?.(listar(), { id, resgatadaAgora: true, cfg });
    return { id: cfg.id, ouro: cfg.ouro, xp: cfg.xp };
  }

  carregar();

  const onDungeon = (ev) => {
    if (ev?.detail?.tipo === 'ataque') {
      registrarProgresso('boss', 1);
    }
  };
  const onRotina = (ev) => {
    const d = ev?.detail;
    if (d?.tipo !== 'tick') return;
    if (d.fase === 'manha') registrarProgresso('treinar', 1);
    else if (d.fase === 'tarde') registrarProgresso('trabalhar', 1);
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('reinos:dungeon', onDungeon);
    window.addEventListener('reinos:rotina', onRotina);
  }

  return {
    get data() {
      garantirDiaAtual();
      return estado.data;
    },
    carregar,
    listar,
    contarProntas,
    registrarProgresso,
    resgatar,
    destruir() {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('reinos:dungeon', onDungeon);
        window.removeEventListener('reinos:rotina', onRotina);
      }
    },
  };
}
