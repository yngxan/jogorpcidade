// Economia, Lotes/Vaguinhas, Evolução da Casa, Persistência de Avatar e Carteira PNG

export const TRABALHOS = [
  { id: 'fazendeiro', nome: 'Fazendeiro', desc: 'Colhe trigo fora da muralha', ouroBase: 14 },
  { id: 'lenhador', nome: 'Lenhador', desc: 'Corta madeira na borda da mata', ouroBase: 16 },
  { id: 'mineiro', nome: 'Mineiro', desc: 'Extrai ferro e cristal pro clã', ouroBase: 18 },
  { id: 'ferreiro', nome: 'Ferreiro / Alquimista', desc: 'Forja armas e poções de guerra', ouroBase: 22 },
  { id: 'guarda', nome: 'Guarda da Muralha', desc: 'Patrulha a fronteira central', ouroBase: 20 },
];

export const NOMES_CASAS = ['Cabana Simples', 'Casa de Pedra', 'Mini-Torre Nobre'];
export const LOTES_POR_BAIRRO = 24;

export function normalizarLoteLocal(idx) {
  const n = Math.trunc(Number(idx));
  if (!Number.isFinite(n)) return 0;
  return ((n % LOTES_POR_BAIRRO) + LOTES_POR_BAIRRO) % LOTES_POR_BAIRRO;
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
  const bairro = Math.floor((numero - 1) / LOTES_POR_BAIRRO) + 1;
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
    trabalho: 'fazendeiro',
    nivelEstudo: 1,
    nivelOficina: 1,
    nivelCasa: 1, // 1 = Cabana, 2 = Casa de Pedra, 3 = Mini-Torre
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
        Object.assign(estado, d, { arroba: info.arroba, numero: info.numero });
        estado.loteLocal = normalizarLoteLocal(estado.loteLocal);
        estado.avatar = Object.assign(padraoAvatar(), d.avatar || {});
        return estado;
      }
    } catch (_) {}
    estado.classe = info.numero % 2 === 0 ? 'guerreiro' : 'mago';
    estado.nivel = 1;
    estado.xp = 0;
    estado.xpProx = 40;
    estado.ouro = 45;
    estado.trabalho = 'fazendeiro';
    estado.nivelEstudo = 1;
    estado.nivelOficina = 1;
    estado.nivelCasa = 1;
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

  function ganhoTrabalho() {
    const t = TRABALHOS.find((x) => x.id === estado.trabalho) || TRABALHOS[0];
    return Math.round(t.ouroBase * (1 + (estado.nivelOficina - 1) * 0.5));
  }

  function ganhoEstudo() {
    return Math.round(22 * (1 + (estado.nivelEstudo - 1) * 0.5));
  }

  function custoEstudo() { return 30 * estado.nivelEstudo; }
  function custoOficina() { return 35 * estado.nivelOficina; }
  function custoCasa() { return estado.nivelCasa >= 3 ? 0 : (estado.nivelCasa === 1 ? 40 : 85); }

  function ganharXP(qtd) {
    const xpGanho = Math.max(0, Math.round(qtd));
    estado.xp += xpGanho;
    let subiu = false;
    while (estado.xp >= estado.xpProx && estado.nivel < 10) {
      estado.xp -= estado.xpProx;
      estado.nivel += 1;
      estado.xpProx = Math.round(estado.xpProx * 1.35);
      subiu = true;
    }
    if (estado.nivel >= 10) estado.xp = estado.xpProx;
    salvar();
    return { xpGanho, subiu };
  }

  function treinar() {
    return ganharXP(ganhoEstudo());
  }

  function trabalhar() {
    const ganho = ganhoTrabalho();
    estado.ouro += ganho;
    salvar();
    return { ganho };
  }

  function ganharOuro(qtd) {
    estado.ouro += Math.max(0, Math.round(qtd));
    salvar();
    return estado.ouro;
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
    const c = custoCasa();
    if (estado.ouro < c) return false;
    estado.ouro -= c;
    estado.nivelCasa += 1;
    salvar();
    return true;
  }

  function setTrabalho(id) {
    if (TRABALHOS.some((t) => t.id === id)) {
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
    ganharXP,
    ganharOuro,
    ganharPontosCla,
    melhorarEstudo,
    melhorarOficina,
    evoluirCasa,
    setTrabalho,
    setLoteLocal,
    setAvatar,
    setPin,
    ganhoTrabalho,
    ganhoEstudo,
    custoEstudo,
    custoOficina,
    custoCasa,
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
    const linhas = [
      ['ENDEREÇO', `BAIRRO #${estado.bairro} · LOTE #${estado.loteLocal + 1}`],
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
