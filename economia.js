// Economia, Lotes/Vaguinhas, Evolução da Casa, Persistência de Avatar e Carteira PNG

export const EMPREGOS = [
  { id: 'fazendeiro', nome: 'Fazendeiro', desc: 'Colhe trigo fora da muralha', ouroBase: 14, recurso: 'comida', nivelCidadeMin: 1 },
  { id: 'lenhador', nome: 'Lenhador', desc: 'Corta madeira na borda da mata', ouroBase: 16, recurso: 'madeira', nivelCidadeMin: 1 },
  { id: 'mineiro', nome: 'Mineiro', desc: 'Extrai ferro e cristal pro clã', ouroBase: 18, recurso: 'minerio', nivelCidadeMin: 1 },
  { id: 'ferreiro', nome: 'Ferreiro / Alquimista', desc: 'Forja armas e poções de guerra', ouroBase: 22, recurso: 'minerio', nivelCidadeMin: 1 },
  { id: 'guarda', nome: 'Guarda da Muralha', desc: 'Patrulha a fronteira central', ouroBase: 20, recurso: 'defesa', nivelCidadeMin: 1 },
  { id: 'cacador', nome: '🏹 Caçador', desc: 'Abate feras na orla da floresta', ouroBase: 24, recurso: 'comida', nivelCidadeMin: 2 },
  { id: 'mercador', nome: '⚖ Mercador', desc: 'Negocia no item mais escasso', ouroBase: 28, recurso: 'comida', nivelCidadeMin: 3, usaMaiorDemanda: true },
  { id: 'navegador', nome: '⛵ Navegador', desc: 'Rotas marítimas pelos píeres', ouroBase: 34, recurso: 'madeira', nivelCidadeMin: 4 },
  { id: 'alquimista', nome: '⚗ Alquimista', desc: 'Elixires e defesa arcana da cidade', ouroBase: 38, recurso: 'defesa', nivelCidadeMin: 5 },
];

export const TRABALHOS = EMPREGOS;

export function metaObraPorNivel(nv = 1) {
  return Math.round(100 * Math.pow(2.2, Math.max(0, (Number(nv) || 1) - 1)));
}

const DEMANDA_PADRAO = () => ({
  solaris: {
    estoques: { comida: 50, madeira: 30, minerio: 50, defesa: 50 },
    multiplicadores: { comida: 1.0, madeira: 1.32, minerio: 1.0, defesa: 1.0 },
    destaque: '🪵 Obra do Porto! Lenhador/Navegador +32%',
  },
  umbra: {
    estoques: { comida: 50, madeira: 50, minerio: 32, defesa: 50 },
    multiplicadores: { comida: 1.0, madeira: 1.0, minerio: 1.29, defesa: 1.0 },
    destaque: '⛏ Forja aquecida! Mineiro/Ferreiro +29%',
  },
});

let demandaCidadeEstado = DEMANDA_PADRAO();

export function setDemandaCidade(demanda) {
  if (!demanda || typeof demanda !== 'object') return demandaCidadeEstado;
  const base = DEMANDA_PADRAO();
  for (const fac of ['solaris', 'umbra']) {
    if (demanda[fac] && typeof demanda[fac] === 'object') {
      base[fac] = {
        estoques: { ...base[fac].estoques, ...(demanda[fac].estoques || {}) },
        multiplicadores: { ...base[fac].multiplicadores, ...(demanda[fac].multiplicadores || {}) },
        destaque: String(demanda[fac].destaque || base[fac].destaque),
      };
    }
  }
  demandaCidadeEstado = base;
  return demandaCidadeEstado;
}

export function getDemandaCidade() {
  return demandaCidadeEstado;
}

export function getMultiplicadorEmprego(idEmprego, faccao = 'solaris') {
  const emp = EMPREGOS.find((t) => t.id === idEmprego) || EMPREGOS[0];
  const fac = faccao === 'umbra' ? 'umbra' : 'solaris';
  const mults = demandaCidadeEstado[fac]?.multiplicadores || {};
  let mult = 1.0;
  if (emp.usaMaiorDemanda) {
    const vals = Object.values(mults).map(Number).filter(Number.isFinite);
    mult = vals.length > 0 ? Math.max(...vals) : 1.0;
  } else {
    mult = Number(mults[emp.recurso] ?? 1.0);
  }
  return Math.round(Math.max(0.65, Math.min(1.80, mult)) * 100) / 100;
}

export function getDestaqueDemanda(faccao = 'solaris') {
  const fac = faccao === 'umbra' ? 'umbra' : 'solaris';
  return demandaCidadeEstado[fac]?.destaque || '⚖ Estoques equilibrados · Preços normais';
}

export const NOMES_CASAS = ['Cabana Simples', 'Casa de Pedra', 'Mini-Torre Nobre'];

const OBRAS_STORAGE_KEY = 'reinos_obras_v1';

export function getObrasLocal() {
  const padrao = { solaris: 20, umbra: 15, meta: 100 };
  try {
    const salvo = localStorage.getItem(OBRAS_STORAGE_KEY);
    if (!salvo) return padrao;
    const d = JSON.parse(salvo);
    if (!d || typeof d !== 'object') return padrao;
    const meta = Math.max(10, Number(d.meta) || 100);
    return {
      solaris: Math.max(0, Math.min(meta, Math.round(Number(d.solaris ?? 20)))),
      umbra: Math.max(0, Math.min(meta, Math.round(Number(d.umbra ?? 15)))),
      meta,
    };
  } catch (_) {
    return padrao;
  }
}

export function setObrasLocal(patch) {
  const atual = getObrasLocal();
  const meta = Math.max(10, Number(patch?.meta ?? atual.meta) || 100);
  const prox = {
    solaris: Math.max(0, Math.min(meta, Math.round(Number(patch?.solaris ?? atual.solaris)))),
    umbra: Math.max(0, Math.min(meta, Math.round(Number(patch?.umbra ?? atual.umbra)))),
    meta,
  };
  try {
    localStorage.setItem(OBRAS_STORAGE_KEY, JSON.stringify(prox));
  } catch (_) {}
  return prox;
}
export const LOTES_POR_BAIRRO = 24;
export const MAX_BAIRROS = 99;
export const MAX_LOTES_LADO = 50000;
export const FOCOS_ROTINA = ['auto', 'ouro', 'xp', 'dungeon', 'obra'];

function energiaMaxPorNivel(nivel) {
  return (Number(nivel) || 1) >= 4 ? 11 : 10;
}

export function normalizarLoteLocal(idx) {
  const n = Math.trunc(Number(idx));
  if (!Number.isFinite(n)) return 0;
  return ((n % MAX_LOTES_LADO) + MAX_LOTES_LADO) % MAX_LOTES_LADO;
}

export function normalizarBairro(b) {
  const n = Math.trunc(Number(b));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(MAX_BAIRROS, n);
}

export function hashArroba(arroba) {
  const s = (arroba || '@morador').toLowerCase().replace(/^@+/, '').trim() || 'morador';
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const abs = Math.abs(h);
  const numero = (abs % 240000) + 1;
  const bairro = (Math.floor((numero - 1) / LOTES_POR_BAIRRO) % MAX_BAIRROS) + 1;
  const loteLocal = (numero - 1) % LOTES_POR_BAIRRO; // 0..23 dentro do bairro do clã
  return {
    arroba: '@' + s,
    numero,
    bairro,
    loteLocal,
    faccao: abs % 2 === 0 ? 'solaris' : 'umbra',
  };
}

export function criarMoradorEstado(arrobaInicial = '@yngxan') {
  const padraoAvatar = () => ({
    sexo: 'M', // 'M' | 'F'
    skin: 'normal', // 'normal' | 'esqueleto' | 'espectro' | 'cavaleiro_abissal' | 'templario_solaris' | 'prefeito'
    pele: 0xd2a486,
    cabeloEstilo: 'curto',
    barbaEstilo: 'nenhuma',
    cabeloCor: 0x2d201a,
    roupaCor: 0x9e927c,
    capa: 'nenhuma',
    aura: 'nenhuma',
    pet: 'nenhum',
  });

  const estado = {
    arroba: '@yngxan',
    numero: 1,
    bairro: 1,
    loteLocal: 0,
    faccao: 'solaris',
    classe: 'mago',
    nivel: 1,
    xp: 0,
    xpProx: 40,
    ouro: 45,
    energia: 10,
    energiaMax: 10,
    ultimoTickTs: Date.now(),
    foco: 'auto',
    trabalho: 'fazendeiro',
    nivelEstudo: 1,
    nivelOficina: 1,
    nivelCasa: 1, // 1 = Cabana, 2 = Casa de Pedra, 3 = Mini-Torre
    forjaNivel: 0, // 0..10 (+12% dano por nível)
    pontosCla: 0,
    pin: null,
    avatar: padraoAvatar(),
  };

  function carregar(novoArroba) {
    const info = hashArroba(novoArroba);
    estado.arroba = info.arroba;
    estado.numero = info.numero;
    estado.bairro = info.bairro;
    estado.loteLocal = info.loteLocal;
    estado.faccao = info.faccao;
    try {
      const salvo = localStorage.getItem(`reinos_v2_${info.arroba}`);
      if (salvo) {
        const d = JSON.parse(salvo);
        Object.assign(estado, d, {
          arroba: info.arroba,
          numero: info.numero,
          bairro: info.bairro,
        });
        estado.loteLocal = normalizarLoteLocal(estado.loteLocal);
        estado.energiaMax = energiaMaxPorNivel(estado.nivel);
        const en = Number(d.energia);
        estado.energia = Number.isFinite(en)
          ? Math.max(0, Math.min(estado.energiaMax, Math.trunc(en)))
          : estado.energiaMax;
        estado.ultimoTickTs = Number(d.ultimoTickTs) || Date.now();
        estado.foco = FOCOS_ROTINA.includes(d.foco) ? d.foco : 'auto';
        estado.forjaNivel = Math.max(0, Math.min(10, Math.floor(Number(d.forjaNivel) || 0)));
        estado.avatar = Object.assign(padraoAvatar(), d.avatar || {});
        return estado;
      }
    } catch (_) {}
    estado.classe = info.numero % 2 === 0 ? 'guerreiro' : 'mago';
    estado.nivel = 1;
    estado.xp = 0;
    estado.xpProx = 40;
    estado.ouro = 45;
    estado.energiaMax = energiaMaxPorNivel(1);
    estado.energia = estado.energiaMax;
    estado.ultimoTickTs = Date.now();
    estado.foco = 'auto';
    estado.trabalho = 'fazendeiro';
    estado.nivelEstudo = 1;
    estado.nivelOficina = 1;
    estado.nivelCasa = 1;
    estado.forjaNivel = 0;
    estado.pontosCla = 0;
    estado.pin = null;
    estado.avatar = padraoAvatar();
    if (estado.classe === 'mago') {
      estado.avatar.cabeloEstilo = 'longo';
      estado.avatar.cabeloCor = 0xd8d4ca;
    }
    return estado;
  }

  function salvar() {
    try {
      localStorage.setItem(`reinos_v2_${estado.arroba}`, JSON.stringify(estado));
    } catch (_) {}
  }

  function getBonusNivel(nv = estado.nivel) {
    const nivel = Math.max(1, Math.min(10, Number(nv) || 1));
    const ouroXp = nivel >= 9 ? 1.5 : nivel >= 5 ? 1.25 : nivel >= 2 ? 1.1 : 1.0;
    const danoBase = nivel >= 10 ? 2.0 : nivel >= 3 ? 1.15 : 1.0;
    const forja = Math.max(0, Math.min(10, Number(estado.forjaNivel) || 0));
    const dano = Math.round(danoBase * (1 + forja * 0.12) * 100) / 100;
    return { nivel, ouroXp, dano, forjaNivel: forja };
  }

  function temBonusObra() {
    const obras = getObrasLocal();
    return (obras[estado.faccao === 'umbra' ? 'umbra' : 'solaris'] || 0) >= (obras.meta || 100);
  }

  function ganhoTrabalho() {
    const t = EMPREGOS.find((x) => x.id === estado.trabalho) || EMPREGOS[0];
    const multObra = temBonusObra() ? 1.15 : 1.0;
    const multDemanda = getMultiplicadorEmprego(t.id, estado.faccao);
    return Math.round(t.ouroBase * (1 + (estado.nivelOficina - 1) * 0.5) * getBonusNivel().ouroXp * multObra * multDemanda);
  }

  function ganhoEstudo() {
    const multObra = temBonusObra() ? 1.15 : 1.0;
    return Math.round(22 * (1 + (estado.nivelEstudo - 1) * 0.5) * getBonusNivel().ouroXp * multObra);
  }

  function custoEstudo() { return 30 * estado.nivelEstudo; }
  function custoOficina() { return 35 * estado.nivelOficina; }
  function custoCasa() { return estado.nivelCasa >= 3 ? 0 : (estado.nivelCasa === 1 ? 40 : 85); }
  function nivelRequisitoCasa() {
    if (estado.nivelCasa === 1) return 3;
    if (estado.nivelCasa === 2) return 6;
    return 0;
  }

  function ganharXP(qtd) {
    const xpGanho = Math.max(0, Math.round(qtd));
    estado.xp += xpGanho;
    let subiu = false;
    while (estado.xp >= estado.xpProx && estado.nivel < 10) {
      estado.xp -= estado.xpProx;
      estado.nivel += 1;
      estado.xpProx = Math.round(estado.xpProx * 1.35);
      const novoMax = energiaMaxPorNivel(estado.nivel);
      if (novoMax > estado.energiaMax) {
        estado.energia = Math.min(novoMax, estado.energia + (novoMax - estado.energiaMax));
      }
      estado.energiaMax = novoMax;
      subiu = true;
    }
    if (estado.nivel >= 10) estado.xp = estado.xpProx;
    salvar();
    return { xpGanho, subiu };
  }

  function treinar(opts = {}) {
    if ((estado.energia || 0) < 1) {
      return { ok: false, motivo: 'sem_energia', msg: 'Sem energia! Aguarde a Noite para descansar.' };
    }
    estado.energia = Math.max(0, estado.energia - 1);
    const bonusTiming = !!opts?.naHoraCerta;
    const base = ganhoEstudo();
    const xp = bonusTiming ? Math.round(base * 1.25) : base;
    const { xpGanho, subiu } = ganharXP(xp);
    return { ok: true, xpGanho, subiu, bonusTiming, energia: estado.energia, energiaMax: estado.energiaMax };
  }

  function trabalhar(opts = {}) {
    if ((estado.energia || 0) < 1) {
      return { ok: false, motivo: 'sem_energia', msg: 'Sem energia! Aguarde a Noite para descansar.' };
    }
    estado.energia = Math.max(0, estado.energia - 1);
    const bonusTiming = !!opts?.naHoraCerta;
    const emp = EMPREGOS.find((x) => x.id === estado.trabalho) || EMPREGOS[0];
    const multDemanda = getMultiplicadorEmprego(emp.id, estado.faccao);
    const base = ganhoTrabalho();
    const ganho = bonusTiming ? Math.round(base * 1.25) : base;
    estado.ouro += ganho;
    salvar();
    return {
      ok: true,
      ganho,
      multDemanda,
      recurso: emp.recurso,
      trabalho: emp.id,
      bonusTiming,
      energia: estado.energia,
      energiaMax: estado.energiaMax,
    };
  }

  function processarCicloRotina(faseConcluida) {
    estado.ultimoTickTs = Date.now();
    if (faseConcluida === 'manha') {
      const multFoco = estado.foco === 'xp' ? 1.4 : 1.0;
      const xp = Math.round(ganhoEstudo() * 0.6 * multFoco);
      const { xpGanho, subiu } = ganharXP(xp);
      return { fase: 'manha', tipo: 'xp', xpGanho, subiu };
    }
    if (faseConcluida === 'tarde') {
      const multFoco = estado.foco === 'ouro' ? 1.4 : 1.0;
      const ouroGanho = Math.round(ganhoTrabalho() * 0.6 * multFoco);
      estado.ouro += ouroGanho;
      salvar();
      return { fase: 'tarde', tipo: 'ouro', ouroGanho };
    }
    if (faseConcluida === 'noite') {
      const rec = estado.nivelCasa >= 2 ? 3 : 2;
      const antes = estado.energia;
      estado.energia = Math.min(estado.energiaMax, estado.energia + rec);
      const energiaGanho = estado.energia - antes;
      const pontosClaGanho = estado.foco === 'obra' ? 10 : 5;
      estado.pontosCla = (estado.pontosCla || 0) + pontosClaGanho;
      salvar();
      return {
        fase: 'noite',
        tipo: 'descanso',
        energiaGanho,
        pontosClaGanho,
        energia: estado.energia,
        energiaMax: estado.energiaMax,
      };
    }
    salvar();
    return { fase: faseConcluida, tipo: 'noop' };
  }

  function calcularGanhoOffline() {
    const agora = Date.now();
    const diff = agora - (Number(estado.ultimoTickTs) || agora);
    if (diff < 120000) return { ciclos: 0, ouro: 0, xp: 0, energiaGanho: 0, impostoDescontado: 0, subiu: false };

    const tetoMs = 8 * 3600 * 1000;
    const elapsed = Math.min(tetoMs, diff);
    const ciclos = Math.max(1, Math.floor(elapsed / 180000));

    // Eficiência offline reduzida (50%) + desconto de 10% de imposto anti-inflação
    const multXp = estado.foco === 'xp' ? 1.4 : 1.0;
    const multOuro = estado.foco === 'ouro' ? 1.4 : 1.0;
    const xpTotal = Math.round(ciclos * ganhoEstudo() * 0.6 * multXp * 0.5);
    const ouroBruto = Math.round(ciclos * ganhoTrabalho() * 0.6 * multOuro * 0.5);
    const impostoDescontado = Math.round(ouroBruto * 0.10);
    const ouroTotal = Math.max(0, ouroBruto - impostoDescontado);
    const recPorCiclo = estado.nivelCasa >= 2 ? 3 : 2;
    const antesEn = estado.energia;
    estado.energia = Math.min(estado.energiaMax, estado.energia + ciclos * recPorCiclo);
    const energiaGanho = estado.energia - antesEn;

    estado.ouro += ouroTotal;
    estado.pontosCla = (estado.pontosCla || 0) + ciclos * (estado.foco === 'obra' ? 10 : 5);
    estado.ultimoTickTs = agora;
    const { subiu } = ganharXP(xpTotal);

    return { ciclos, ouro: ouroTotal, xp: xpTotal, energiaGanho, impostoDescontado, subiu };
  }

  function setFoco(novoFoco) {
    if (FOCOS_ROTINA.includes(novoFoco)) {
      estado.foco = novoFoco;
      salvar();
      return true;
    }
    return false;
  }

  function ganharOuro(qtd) {
    estado.ouro += Math.max(0, Math.round(qtd));
    salvar();
    return estado.ouro;
  }

  function gastarOuro(qtd) {
    const q = Math.max(0, Math.round(Number(qtd) || 0));
    if (q <= 0 || estado.ouro < q) return false;
    estado.ouro -= q;
    salvar();
    return true;
  }

  function ganharPontosCla(qtd) {
    estado.pontosCla = (estado.pontosCla || 0) + Math.max(0, Math.round(qtd));
    salvar();
    return estado.pontosCla;
  }

  function melhorarEstudo() {
    const c = custoEstudo();
    if (estado.ouro < c) return false;
    estado.ouro -= c;
    estado.nivelEstudo += 1;
    salvar();
    return true;
  }

  function melhorarOficina() {
    const c = custoOficina();
    if (estado.ouro < c) return false;
    estado.ouro -= c;
    estado.nivelOficina += 1;
    salvar();
    return true;
  }

  function evoluirCasa() {
    if (estado.nivelCasa >= 3) return false;
    if (estado.nivel < nivelRequisitoCasa()) return false;
    const c = custoCasa();
    if (estado.ouro < c) return false;
    estado.ouro -= c;
    estado.nivelCasa += 1;
    salvar();
    return true;
  }

  function custoForja(nv = estado.forjaNivel) {
    const n = Math.max(0, Math.min(10, Math.floor(Number(nv) || 0)));
    if (n >= 10) return 0;
    return Math.round(30 * Math.pow(1.65, n));
  }

  function forjarArma() {
    const atual = Math.max(0, Math.min(10, Math.floor(Number(estado.forjaNivel) || 0)));
    if (atual >= 10) {
      return { ok: false, motivo: 'maximo', forjaNivel: 10, custo: 0 };
    }
    const custo = custoForja(atual);
    if (estado.ouro < custo) {
      return { ok: false, motivo: 'sem_ouro', forjaNivel: atual, custo };
    }
    estado.ouro -= custo;
    estado.forjaNivel = atual + 1;
    salvar();
    return { ok: true, forjaNivel: estado.forjaNivel, custo, bonusDano: getBonusNivel().dano };
  }

  function setTrabalho(id) {
    if (EMPREGOS.some((t) => t.id === id)) {
      estado.trabalho = id;
      salvar();
    }
  }

  function setLoteLocal(idx) {
    estado.loteLocal = normalizarLoteLocal(idx);
    salvar();
  }

  function setAvatar(patch) {
    Object.assign(estado.avatar, patch);
    salvar();
  }

  function setPin(codigo) {
    estado.pin = codigo;
    salvar();
  }

  carregar(arrobaInicial);

  return {
    estado,
    carregar,
    salvar,
    treinar,
    trabalhar,
    processarCicloRotina,
    calcularGanhoOffline,
    setFoco,
    getBonusNivel,
    temBonusObra,
    ganharXP,
    ganharOuro,
    gastarOuro,
    ganharPontosCla,
    melhorarEstudo,
    melhorarOficina,
    evoluirCasa,
    custoForja,
    forjarArma,
    setDemandaCidade,
    getMultiplicadorEmprego: (id = estado.trabalho, fac = estado.faccao) => getMultiplicadorEmprego(id, fac),
    getDestaqueDemanda: (fac = estado.faccao) => getDestaqueDemanda(fac),
    setTrabalho,
    setLoteLocal,
    setAvatar,
    setPin,
    ganhoTrabalho,
    ganhoEstudo,
    custoEstudo,
    custoOficina,
    custoCasa,
    nivelRequisitoCasa,
  };
}

export function desenharCarteiraCanvas(canvasDestino, estado, fotoDataUrl) {
  const ctx = canvasDestino.getContext('2d');
  const W = canvasDestino.width;
  const H = canvasDestino.height;
  const isSol = estado.faccao === 'solaris';

  ctx.fillStyle = isSol ? '#1c0f14' : '#110d20';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = isSol ? '#e0a944' : '#7ae8d8';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.strokeStyle = '#5e503c';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  ctx.fillStyle = isSol ? '#7c1e26' : '#33206e';
  ctx.fillRect(28, 28, W - 56, 76);

  ctx.fillStyle = '#f5dc96';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CARTEIRA DE MORADOR', W / 2, 60);

  ctx.fillStyle = '#e6e0f0';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText(isSol ? 'CLÃ CIDADE SOLARIS · REINO DA MURALHA' : 'CLÃ CIDADE UMBRA · REINO DA MURALHA', W / 2, 86);

  const fx = 46, fy = 118, fw = W - 92, fh = 304;
  ctx.fillStyle = '#09070f';
  ctx.fillRect(fx, fy, fw, fh);
  ctx.strokeStyle = isSol ? '#b88b3a' : '#64529a';
  ctx.lineWidth = 3;
  ctx.strokeRect(fx, fy, fw, fh);

  const terminarTexto = () => {
    const yBase = 456;
    ctx.textAlign = 'left';

    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillText(estado.arroba, 42, yBase);

    ctx.textAlign = 'right';
    ctx.fillStyle = isSol ? '#ff9d66' : '#66ffe0';
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText(`Nº ${estado.numero.toLocaleString('pt-BR')}`, W - 42, yBase - 2);

    ctx.strokeStyle = '#4a3f5c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, yBase + 14);
    ctx.lineTo(W - 42, yBase + 14);
    ctx.stroke();

    const trab = TRABALHOS.find((t) => t.id === estado.trabalho)?.nome || 'Fazendeiro';
    const classeTxt = estado.classe === 'guerreiro' ? 'GUERREIRO' : 'MAGO';
    const casaTxt = NOMES_CASAS[Math.min(2, (estado.nivelCasa || 1) - 1)];
    const casaNum = normalizarLoteLocal(estado.lotIdx ?? estado.loteLocal) + 1;
    const linhas = [
      ['ENDEREÇO', `${isSol ? 'SOLARIS' : 'UMBRA'} · CASA #${casaNum}`],
      ['CLASSE', `${classeTxt} · NV. ${estado.nivel}`],
      ['CASA', casaTxt.toUpperCase()],
      ['TRABALHO', trab.toUpperCase()],
      ['OURO NO COFRE', `${estado.ouro} MOEDAS`],
    ];

    let y = yBase + 42;
    for (const [k, v] of linhas) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a89ec0';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.fillText(k, 42, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#f4eedc';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillText(v, W - 42, y);
      y += 28;
    }

    ctx.save();
    ctx.translate(W - 108, H - 64);
    ctx.rotate(-0.14);
    ctx.strokeStyle = isSol ? '#d45848' : '#7b68ee';
    ctx.lineWidth = 3;
    ctx.strokeRect(-72, -20, 144, 40);
    ctx.fillStyle = isSol ? '#ff8a7a' : '#b2a6ff';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PREFEITURA OFICIAL', 0, -2);
    ctx.fillText('DA MURALHA', 0, 12);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9288a8';
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText('Poste nos Stories e defenda seu clã!', 42, H - 42);
  };

  if (fotoDataUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.imageSmoothingEnabled = false;
      const sx = img.width * 0.22;
      const sy = img.height * 0.04;
      const sw = img.width * 0.56;
      const sh = img.height * 0.84;
      ctx.drawImage(img, sx, sy, sw, sh, fx + 2, fy + 2, fw - 4, fh - 4);
      terminarTexto();
    };
    img.src = fotoDataUrl;
  } else {
    terminarTexto();
  }
}

function quebrarLinhasCanvas(ctx, texto, maxLargura) {
  const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return ['MORADOR DA MURALHA'];
  const linhas = [];
  let atual = palavras[0];
  for (let i = 1; i < palavras.length; i++) {
    const teste = `${atual} ${palavras[i]}`;
    if (ctx.measureText(teste).width <= maxLargura) {
      atual = teste;
    } else {
      linhas.push(atual);
      atual = palavras[i];
    }
  }
  linhas.push(atual);
  return linhas.slice(0, 3);
}

/**
 * Gera card vertical 720x1280 (9:16 Stories) em estilo Dark Fantasy PS1 / Grimorio
 * e retorna o dataURL PNG. Dispara evento 'reinos:card'.
 */
export function gerarCardStories(estado, opts = {}) {
  const W = 720;
  const H = 1280;
  const canvas = opts.canvas || document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const st = estado || {};
  const isSol = st.faccao !== 'umbra';
  const arroba = String(st.arroba || '@morador').startsWith('@') ? String(st.arroba || '@morador') : `@${st.arroba}`;
  const nivel = Math.max(1, Math.trunc(Number(st.nivel) || 1));
  const classeNome = st.classe === 'guerreiro' ? 'Guerreiro' : 'Mago';
  const casaNum = normalizarLoteLocal(st.lotIdx ?? st.loteLocal) + 1;
  const ouro = Math.max(0, Math.round(Number(st.ouro) || 0));
  const pontosCla = Math.max(0, Math.round(Number(st.pontosCla) || 0));
  const casaNome = NOMES_CASAS[Math.min(2, Math.max(0, (Number(st.nivelCasa) || 1) - 1))];
  const titulo = String(opts.titulo || 'MORADOR DA MURALHA').toUpperCase();
  const subtitulo = opts.subtitulo ? String(opts.subtitulo) : '';

  const corOuro = '#e8c97e';
  const corCiano = '#66ffe0';
  const corAcento = isSol ? '#ff9d66' : corCiano;

  // 1. Gradiente noturno
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#070511');
  grad.addColorStop(0.45, isSol ? '#1b0d1b' : '#0f1028');
  grad.addColorStop(1, '#090714');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Halo mistico central
  const halo = ctx.createRadialGradient(W / 2, 520, 20, W / 2, 520, 390);
  halo.addColorStop(0, isSol ? 'rgba(255, 160, 72, 0.22)' : 'rgba(102, 255, 224, 0.20)');
  halo.addColorStop(0.6, 'rgba(92, 60, 170, 0.10)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // 2. Estrelas pixeladas deterministicas
  let semente = (Number(st.numero) || 1337) >>> 0;
  const proxRnd = () => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 4294967296;
  };
  for (let i = 0; i < 95; i++) {
    const sx = Math.floor(32 + proxRnd() * (W - 64));
    const sy = Math.floor(36 + proxRnd() * (H - 240));
    const tam = i % 9 === 0 ? 4 : (i % 3 === 0 ? 3 : 2);
    ctx.fillStyle = i % 7 === 0 ? corCiano : (i % 5 === 0 ? '#ffe9a8' : '#d8d4f0');
    ctx.globalAlpha = 0.28 + proxRnd() * 0.65;
    ctx.fillRect(sx, sy, tam, tam);
    if (i % 13 === 0) {
      ctx.fillRect(sx - 3, sy + 1, tam + 6, 2);
      ctx.fillRect(sx + 1, sy - 3, 2, tam + 6);
    }
  }
  ctx.globalAlpha = 1;

  // Silhueta da Muralha / Torres ao fundo inferior
  ctx.fillStyle = '#0d0919';
  ctx.fillRect(36, H - 230, W - 72, 130);
  for (let bx = 46; bx < W - 64; bx += 42) {
    ctx.fillRect(bx, H - 252, 24, 22);
  }
  ctx.fillRect(64, H - 308, 66, 80);
  ctx.fillRect(W - 130, H - 308, 66, 80);

  // 3. Moldura Grimorio Dourada + Ciano
  ctx.strokeStyle = corOuro;
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = corCiano;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = 'rgba(232, 201, 126, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, W - 92, H - 92);

  // Cantoneiras ornamentais PS1
  const cantos = [
    [22, 22], [W - 46, 22], [22, H - 46], [W - 46, H - 46],
  ];
  for (const [cx, cy] of cantos) {
    ctx.fillStyle = corOuro;
    ctx.fillRect(cx, cy, 24, 24);
    ctx.fillStyle = '#120d22';
    ctx.fillRect(cx + 5, cy + 5, 14, 14);
    ctx.fillStyle = corCiano;
    ctx.fillRect(cx + 9, cy + 9, 6, 6);
  }

  // 4. Cabecalho do Grimorio + Cla
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a89ec8';
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillText('GRIMORIO OFICIAL · CRONICA DE GUERRA', W / 2, 92);

  ctx.fillStyle = isSol ? 'rgba(138, 32, 40, 0.88)' : 'rgba(34, 28, 92, 0.88)';
  ctx.fillRect(150, 114, W - 300, 42);
  ctx.strokeStyle = corAcento;
  ctx.lineWidth = 2;
  ctx.strokeRect(150, 114, W - 300, 42);
  ctx.fillStyle = '#fff5d8';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText(isSol ? 'CLA CIDADE SOLARIS' : 'CLA CIDADE UMBRA', W / 2, 142);

  // 5. Faixa do Titulo da Conquista
  ctx.fillStyle = 'rgba(18, 12, 34, 0.92)';
  ctx.fillRect(62, 188, W - 124, 148);
  ctx.strokeStyle = corOuro;
  ctx.lineWidth = 3;
  ctx.strokeRect(62, 188, W - 124, 148);

  ctx.font = 'bold 34px "Courier New", monospace';
  const linhasTit = quebrarLinhasCanvas(ctx, titulo, W - 170);
  ctx.fillStyle = '#ffe9a8';
  const baseTitY = linhasTit.length === 1 ? 268 : (linhasTit.length === 2 ? 246 : 230);
  linhasTit.forEach((ln, idx) => {
    ctx.fillText(ln, W / 2, baseTitY + idx * 42);
  });
  if (subtitulo) {
    ctx.fillStyle = corCiano;
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText(subtitulo.slice(0, 44), W / 2, 318);
  }

  // 6. Brasao central estilizado (Escudo + Runas)
  const bx = W / 2;
  const by = 486;
  ctx.save();
  ctx.translate(bx, by);
  ctx.strokeStyle = corOuro;
  ctx.lineWidth = 4;
  ctx.fillStyle = isSol ? '#2b121c' : '#141332';
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(92, -68);
  ctx.lineTo(78, 42);
  ctx.lineTo(0, 108);
  ctx.lineTo(-78, 42);
  ctx.lineTo(-92, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = corCiano;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.lineTo(74, -56);
  ctx.lineTo(62, 34);
  ctx.lineTo(0, 88);
  ctx.lineTo(-62, 34);
  ctx.lineTo(-74, -56);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = corAcento;
  ctx.font = 'bold 58px "Courier New", monospace';
  ctx.fillText(isSol ? '☀' : '🌙', 0, 10);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText(`NV.${nivel}`, 0, 56);
  ctx.restore();

  // 7. @arroba em destaque + Classe
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px "Courier New", monospace';
  ctx.fillText(arroba.slice(0, 22), W / 2, 668);

  ctx.fillStyle = corAcento;
  ctx.font = 'bold 25px "Courier New", monospace';
  ctx.fillText(`Nv.${nivel} · ${classeNome} · ${casaNome}`, W / 2, 712);

  // Linha divisoria runica
  ctx.strokeStyle = '#564a70';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(86, 748);
  ctx.lineTo(W - 86, 748);
  ctx.stroke();

  // 8. Cartoes de Dados do Grimorio
  const cards = [
    { rotulo: 'ENDERECO NA MURALHA', valor: `${isSol ? 'Solaris' : 'Umbra'} · Casa #${casaNum}`, cor: '#ffe9a8' },
    { rotulo: 'OURO NO COFRE', valor: `${ouro.toLocaleString('pt-BR')} MOEDAS`, cor: '#ffd24d' },
    { rotulo: 'PONTOS DE CLA', valor: `${pontosCla.toLocaleString('pt-BR')} PTS`, cor: corCiano },
  ];

  let cy = 782;
  for (const card of cards) {
    ctx.fillStyle = 'rgba(18, 14, 34, 0.90)';
    ctx.fillRect(72, cy, W - 144, 92);
    ctx.strokeStyle = '#564a70';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, cy, W - 144, 92);
    ctx.fillStyle = corOuro;
    ctx.fillRect(72, cy, 8, 92);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#b4aacd';
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText(card.rotulo, 102, cy + 32);

    ctx.fillStyle = card.cor;
    ctx.font = 'bold 29px "Courier New", monospace';
    ctx.fillText(card.valor, 102, cy + 72);
    cy += 110;
  }

  // Carimbo oficial
  ctx.save();
  ctx.translate(W - 168, H - 156);
  ctx.rotate(-0.12);
  ctx.strokeStyle = isSol ? '#d45848' : '#7b68ee';
  ctx.lineWidth = 3;
  ctx.strokeRect(-98, -26, 196, 52);
  ctx.fillStyle = isSol ? '#ff9888' : '#b8adff';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PREFEITURA OFICIAL', 0, -4);
  ctx.fillText('REINOS DA MURALHA', 0, 16);
  ctx.restore();

  // 9. Rodape obrigatorio
  ctx.fillStyle = 'rgba(12, 9, 24, 0.95)';
  ctx.fillRect(48, H - 108, W - 96, 52);
  ctx.strokeStyle = corOuro;
  ctx.lineWidth = 2;
  ctx.strokeRect(48, H - 108, W - 96, 52);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('REINOS DA MURALHA · JOGUE AGORA', W / 2, H - 74);

  if (!opts.silencioso && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('reinos:card', { detail: { tipo: 'stories' } }));
  }

  return canvas.toDataURL('image/png');
}

export function baixarCardStories(estado, opts = {}) {
  const dataUrl = gerarCardStories(estado, opts);
  const raw = String(estado?.arroba || '@morador').trim().replace(/[^a-zA-Z0-9._@-]/g, '') || '@morador';
  const arrobaArquivo = raw.startsWith('@') ? raw : `@${raw}`;
  const link = document.createElement('a');
  link.download = `reinos-stories-${arrobaArquivo}.png`;
  link.href = dataUrl;
  link.click();
  return dataUrl;
}
