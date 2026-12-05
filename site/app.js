// ============================================================================
// REINOS DA MURALHA — SITE OFICIAL (Censo, Carteira PNG, Loja & Pix Simulado)
// Algoritmo de hash idêntico ao ../economia.js para paridade 1:1 com o Mundo 3D
// ============================================================================

const BAIRROS_SOLARIS = [
  'Bairro da Forja',
  'Distrito das Lanternas',
  'Ladeira Carmesim',
  'Praça do Trigo',
  'Bastião do Poente',
  'Vila dos Ferreiros',
];

const BAIRROS_UMBRA = [
  'Terraço das Runas',
  'Torre do Cais',
  'Beco do Cristal',
  'Alameda do Véu',
  'Mirante da Névoa',
  'Distrito dos Escribas',
];

const CLASSES_INICIAIS = [
  { id: 'mago', nome: 'Mago de Campo', arma: 'cajado' },
  { id: 'guerreiro', nome: 'Guerreiro da Muralha', arma: 'espada' },
  { id: 'alquimista', nome: 'Alquimista', arma: 'frasco' },
  { id: 'guardiao', nome: 'Guardião Arcano', arma: 'lanca' },
];

const OFICIOS = [
  'Fazendeiro',
  'Lenhador',
  'Mineiro',
  'Ferreiro / Alquimista',
  'Guarda da Muralha',
];

const STATUS_GUERRA_SOL = [
  'Escalado na Fronteira Sul',
  'Vanguarda da Chama',
  'Defensor do Portão Oeste',
  'Batedor da Prefeitura',
];

const STATUS_GUERRA_UMB = [
  'Escalado no Flanco Norte',
  'Ordem do Véu Arcano',
  'Guardião do Portão Leste',
  'Sitiante da Prefeitura',
];

const EXEMPLOS_SORTEIO = [
  'yngxan',
  'bia.solaris',
  'kauan_umbra',
  'mago_do_lote',
  'lara.arcana',
  'pedro_ferreiro',
  'gabi_da_muralha',
  'renan.ps1',
  'duda_carmesim',
  'thiago_runas',
  'vini.guerra',
  'mari_prefeitura',
];

// Catálogo completo da Loja da Muralha
const CATALOGO_LOJA = [
  // SKINS
  {
    id: 'skin-esqueleto',
    nome: 'Esqueleto da Cripta',
    categoria: 'skins',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Skin Rara',
    sprite: 'esqueleto',
    desc: 'Crânio ossudo PS1 com elmo partido e brilho frio nos olhos.',
  },
  {
    id: 'skin-espectro',
    nome: 'Espectro da Névoa',
    categoria: 'skins',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Skin Rara',
    sprite: 'espectro',
    desc: 'Manto translúcido e olhos ciano que flutuam na linha de frente.',
  },
  {
    id: 'skin-arquimago',
    nome: 'Arquimago da Torre',
    categoria: 'skins',
    preco: 7.9,
    raridade: 'raro',
    raridadeLabel: 'Skin Épica',
    sprite: 'arquimago',
    desc: 'Chapéu pontudo de aba larga, manto estelar e cajado rúnico.',
  },
  {
    id: 'skin-necromante',
    nome: 'Necromante Antigo',
    categoria: 'skins',
    preco: 7.9,
    raridade: 'raro',
    raridadeLabel: 'Skin Épica',
    sprite: 'necromante',
    desc: 'Capuz sombrio com colar de ossos e aura fúnebre nos ombros.',
  },
  {
    id: 'skin-cavaleiro-abissal',
    nome: 'Cavaleiro Abissal',
    categoria: 'skins',
    preco: 9.9,
    raridade: 'lendario',
    raridadeLabel: 'Lendária',
    sprite: 'cavaleiro',
    desc: 'Armadura forjada em ferro negro com chifres curvos e viseira acesa.',
  },
  {
    id: 'skin-templario-solaris',
    nome: 'Templário Solaris',
    categoria: 'skins',
    preco: 9.9,
    raridade: 'lendario',
    raridadeLabel: 'Lendária',
    sprite: 'templario',
    desc: 'Elmo dourado com penacho carmesim e placa solar no peito.',
  },

  // CAPAS (R$ 2)
  {
    id: 'capa-solaris',
    nome: 'Manto Carmesim Solaris',
    categoria: 'capas',
    preco: 2.0,
    raridade: 'comum',
    raridadeLabel: 'Capa · Clã',
    sprite: 'capa-solaris',
    desc: 'Tecido vermelho-rubi com barra de latão para ostentar o lado Oeste.',
  },
  {
    id: 'capa-umbra',
    nome: 'Manto Arcano Umbra',
    categoria: 'capas',
    preco: 2.0,
    raridade: 'comum',
    raridadeLabel: 'Capa · Clã',
    sprite: 'capa-umbra',
    desc: 'Capuz índigo noturno com bordado ciano das torres do Leste.',
  },
  {
    id: 'capa-guardiao',
    nome: 'Capa do Guardião',
    categoria: 'capas',
    preco: 2.0,
    raridade: 'comum',
    raridadeLabel: 'Capa',
    sprite: 'capa-guardiao',
    desc: 'Capa pesada de patrulha com fecho metálico da Muralha Central.',
  },

  // AURAS (R$ 5)
  {
    id: 'aura-brasa',
    nome: 'Aura Brasa Solar',
    categoria: 'auras',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Aura',
    sprite: 'aura-brasa',
    desc: 'Fagulhas de forja sobem ao redor do seu boneco no mapa e na Guerra.',
  },
  {
    id: 'aura-espectral',
    nome: 'Aura Véu Espectral',
    categoria: 'auras',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Aura',
    sprite: 'aura-espectral',
    desc: 'Névoa ciano arcana que destaca seu @ na câmera dos Reels.',
  },
  {
    id: 'aura-runas',
    nome: 'Aura Runas Douradas',
    categoria: 'auras',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Aura',
    sprite: 'aura-runas',
    desc: 'Círculo rúnico giratório aos pés do morador durante a batalha.',
  },

  // PETS (R$ 5)
  {
    id: 'pet-corvo',
    nome: 'Corvo Mensageiro',
    categoria: 'pets',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Pet',
    sprite: 'corvo',
    desc: 'Voa ao lado do seu ombro e vigia os muros antes da invasão.',
  },
  {
    id: 'pet-lobo',
    nome: 'Lobo da Fronteira',
    categoria: 'pets',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Pet',
    sprite: 'lobo',
    desc: 'Companheiro cinzento que acompanha seu boneco na patrulha.',
  },
  {
    id: 'pet-dragao',
    nome: 'Dragãozinho de Brasa',
    categoria: 'pets',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Pet',
    sprite: 'dragao',
    desc: 'Pequeno dragão alado que solta faíscas na linha de frente.',
  },
  {
    id: 'pet-cranio',
    nome: 'Crânio Flamejante',
    categoria: 'pets',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Pet',
    sprite: 'cranio',
    desc: 'Caveira flutuante envolta em fogo espectral estilo PS1.',
  },
  {
    id: 'pet-gato',
    nome: 'Gato Negro Arcano',
    categoria: 'pets',
    preco: 5.0,
    raridade: 'raro',
    raridadeLabel: 'Pet',
    sprite: 'gato',
    desc: 'Felino de olhos dourados que traz sorte no saque da oficina.',
  },

  // CLÃ & STATUS (ESPECIAIS)
  {
    id: 'trocar-cla',
    nome: 'Trocar de Clã (Selo do Traidor)',
    categoria: 'especiais',
    preco: 4.9,
    raridade: 'especial',
    raridadeLabel: 'Migração',
    sprite: 'traidor',
    desc: 'Transfere sua casa e seu @ entre Solaris e Umbra para lutar com seus amigos.',
  },
  {
    id: 'vip-mensal',
    nome: 'VIP Mensal da Muralha',
    categoria: 'especiais',
    preco: 9.9,
    recorrencia: '/mês',
    raridade: 'lendario',
    raridadeLabel: 'VIP · Mensal',
    sprite: 'vip',
    desc: 'Coroa no mapa, borda dourada na Carteira, 2x Ouro/XP e skin exclusiva mensal.',
  },
  {
    id: 'estatua-praca',
    nome: 'Estátua de Ouro na Praça',
    categoria: 'especiais',
    preco: 19.9,
    raridade: 'lendario',
    raridadeLabel: 'Limitada · 11/30',
    sprite: 'estatua',
    desc: 'Monumento fixo com seu @ gravado na Praça Central (apenas 30 unidades).',
  },
];

// ============================================================================
// HASH DETERMINÍSTICO (1:1 COM ../economia.js)
// ============================================================================
function limparArroba(valor) {
  const limpo = (valor || '')
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '')
    .trim();
  return limpo || 'yngxan';
}

function hashArroba(arroba) {
  const s = limparArroba(arroba);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const abs = Math.abs(h);
  const faccao = abs % 2 === 0 ? 'solaris' : 'umbra';
  const numero = (abs % 240000) + 1;

  // Derivados determinísticos secundários (sem mexer no nº nem na facção!)
  let h2 = 16777619 ^ abs;
  for (let i = s.length - 1; i >= 0; i--) {
    h2 ^= s.charCodeAt(i) * (i + 3);
    h2 = Math.imul(h2, 2246822519);
  }
  const seed = Math.abs(h2);

  const bairros = faccao === 'solaris' ? BAIRROS_SOLARIS : BAIRROS_UMBRA;
  const bairro = bairros[seed % bairros.length];
  const loteNum = ((seed >> 4) % 88) + 1;
  const loteCodigo = `${faccao === 'solaris' ? 'O' : 'L'}-${String(loteNum).padStart(2, '0')}`;
  const classeObj = CLASSES_INICIAIS[(seed >> 8) % CLASSES_INICIAIS.length];
  const oficio = OFICIOS[(seed >> 11) % OFICIOS.length];
  const statusLista = faccao === 'solaris' ? STATUS_GUERRA_SOL : STATUS_GUERRA_UMB;
  const statusGuerra = statusLista[(seed >> 14) % statusLista.length];

  return {
    raw: s,
    arroba: '@' + s,
    numero,
    numeroFmt: String(numero).padStart(6, '0').replace(/(\d{3})(\d{3})/, '$1.$2'),
    faccao,
    faccaoNome: faccao === 'solaris' ? 'Cidade Solaris' : 'Cidade Umbra',
    lado: faccao === 'solaris' ? 'Oeste da Muralha' : 'Leste da Muralha',
    bairro,
    loteCodigo,
    classe: classeObj,
    oficio,
    statusGuerra,
    seed,
  };
}

function formatarBRL(valor) {
  return 'R$ ' + valor.toFixed(2).replace('.', ',');
}

// ============================================================================
// ESTADO DA APLICAÇÃO
// ============================================================================
const estado = {
  moradorAtual: hashArroba('yngxan'),
  categoriaAtiva: 'todos',
  destinatarioLoja: 'yngxan',
  carrinho: [],
  placar: {
    popSol: 62418,
    popUmb: 58094,
  },
};

// ============================================================================
// 1. DIORAMA PIXEL-ART PS1 NO HERO (MURALHA + SOLARIS + PREFEITURA + UMBRA)
// ============================================================================
function iniciarDioramaHero() {
  const canvas = document.getElementById('canvas-diorama');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Estrelas fixas
  const estrelas = [];
  for (let i = 0; i < 42; i++) {
    estrelas.push({
      x: (i * 53 + 17) % W,
      y: (i * 29 + 7) % 52,
      bright: i % 3 === 0,
    });
  }

  // Fagulhas Solaris (esq) e Runas Umbra (dir)
  const particulas = [];
  for (let i = 0; i < 18; i++) {
    particulas.push({
      x: i < 9 ? 10 + (i * 11) : W - 10 - ((i - 9) * 11),
      y: 38 + ((i * 17) % 58),
      side: i < 9 ? 'sol' : 'umb',
      speed: 0.18 + (i % 4) * 0.08,
    });
  }

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function desenharCena(frame) {
    // Céu noturno em degraus PS1 (banding intencional, zero gradiente suave)
    px(0, 0, W, 24, '#090710');
    px(0, 24, W, 22, '#100c1b');
    px(0, 46, W, 24, '#181226');
    px(0, 70, W, 22, '#211930');

    // Estrelas
    for (let i = 0; i < estrelas.length; i++) {
      const s = estrelas[i];
      const pisca = ((frame >> 4) + i) % 7 === 0;
      px(s.x, s.y, 1, 1, pisca ? '#f2d48a' : s.bright ? '#b8b0cc' : '#58506e');
    }

    // Lua crescente
    px(134, 11, 12, 12, '#efe3bf');
    px(138, 10, 10, 10, '#090710');

    // Montanhas distantes
    for (let x = 0; x < W; x += 6) {
      const h = 14 + Math.round(Math.sin(x * 0.045) * 6 + Math.cos(x * 0.09) * 4);
      px(x, 82 - h, 6, h + 10, '#14101d');
    }

    // Chão de grama escura e estrada
    px(0, 88, W, 30, '#1a2319');
    px(0, 96, W, 12, '#2a221b');
    px(0, 108, W, 10, '#131913');

    // --- CIDADE SOLARIS (ESQUERDA / OESTE) ---
    // Torres e casas com telhado carmesim
    const casasSol = [
      { x: 10, w: 20, h: 28 },
      { x: 34, w: 24, h: 36 },
      { x: 62, w: 18, h: 26 },
      { x: 84, w: 20, h: 32 },
    ];
    for (const c of casasSol) {
      const top = 90 - c.h;
      px(c.x, top, c.w, c.h, '#4a414d');
      px(c.x + 2, top + 2, c.w - 4, c.h - 2, '#5d535f');
      // Telhado carmesim pontudo
      px(c.x - 2, top - 6, c.w + 4, 6, '#7e2028');
      px(c.x + 2, top - 11, c.w - 4, 5, '#a82c36');
      px(c.x + Math.floor(c.w / 2) - 2, top - 14, 4, 3, '#d8b05c');
      // Janelas acesas
      const flicker = ((frame >> 3) + c.x) % 5 === 0 ? '#ff9f43' : '#ffd274';
      px(c.x + 5, top + 8, 4, 5, flicker);
      if (c.w >= 20) px(c.x + c.w - 9, top + 8, 4, 5, '#ffd274');
      px(c.x + Math.floor(c.w / 2) - 2, 82, 5, 8, '#2b1b14');
    }
    // Estandarte Solaris
    px(52, 42, 2, 16, '#8c7240');
    px(54, 43, 9, 6, '#c93b3b');
    px(57, 45, 3, 2, '#f2d48a');

    // --- CIDADE UMBRA (DIREITA / LESTE) ---
    const casasUmb = [
      { x: 176, w: 20, h: 32 },
      { x: 200, w: 18, h: 26 },
      { x: 222, w: 24, h: 38 },
      { x: 250, w: 20, h: 28 },
    ];
    for (const c of casasUmb) {
      const top = 90 - c.h;
      px(c.x, top, c.w, c.h, '#37324a');
      px(c.x + 2, top + 2, c.w - 4, c.h - 2, '#474160');
      // Telhado arcano índigo
      px(c.x - 2, top - 6, c.w + 4, 6, '#23285c');
      px(c.x + 2, top - 12, c.w - 4, 6, '#323a7e');
      px(c.x + Math.floor(c.w / 2) - 1, top - 16, 3, 4, '#42c6b7');
      // Janelas ciano arcano
      const glow = ((frame >> 3) + c.x) % 5 === 0 ? '#8ef8ec' : '#42c6b7';
      px(c.x + 5, top + 8, 4, 5, glow);
      if (c.w >= 20) px(c.x + c.w - 9, top + 8, 4, 5, '#42c6b7');
      px(c.x + Math.floor(c.w / 2) - 2, 82, 5, 8, '#1a1728');
    }
    // Estandarte Umbra
    px(225, 38, 2, 16, '#7a98b0');
    px(216, 39, 9, 6, '#28367a');
    px(219, 41, 3, 2, '#7cece0');

    // --- MURALHA CENTRAL & PREFEITURA ---
    // Muralha de pedra cinza-azulada
    px(110, 56, 60, 42, '#494252');
    px(112, 58, 56, 38, '#5a5263');
    // Ameias da muralha
    for (let mx = 110; mx < 170; mx += 8) {
      px(mx, 51, 5, 5, '#685f72');
    }
    // Torre Central da Prefeitura (Ouro + Bandeira do detentor)
    px(126, 34, 28, 36, '#50475a');
    px(128, 36, 24, 32, '#655a70');
    px(123, 28, 34, 6, '#7b6134');
    px(129, 22, 22, 6, '#a48244');
    px(136, 17, 8, 5, '#d8b05c');
    // Bandeira no topo
    px(139, 10, 2, 8, '#efe6d2');
    px(141, 10, 9, 5, '#c93b3b');
    // Portão da Prefeitura
    px(133, 74, 14, 24, '#18121f');
    px(135, 76, 10, 22, '#2b2030');
    px(139, 76, 2, 22, '#140f1a');
    // Tochas laterais da Muralha
    const torchH = ((frame >> 2) % 2) === 0 ? 4 : 5;
    px(120, 74, 2, 6, '#5c3c24');
    px(119, 74 - torchH, 4, torchH, '#ff8e24');
    px(120, 75 - torchH, 2, 2, '#ffe484');

    px(158, 74, 2, 6, '#5c3c24');
    px(157, 74 - torchH, 4, torchH, '#42c6b7');
    px(158, 75 - torchH, 2, 2, '#c8fff8');

    // Mini silhuetas de moradores marchando na estrada
    const offset = reducedMotion ? 0 : Math.floor(Math.sin(frame * 0.05) * 3);
    px(96 + offset, 96, 4, 7, '#c93b3b');
    px(97 + offset, 94, 2, 2, '#e8c49a');
    px(103 + offset, 97, 4, 6, '#d8b05c');
    px(104 + offset, 95, 2, 2, '#e8c49a');

    px(180 - offset, 96, 4, 7, '#2d3b80');
    px(181 - offset, 94, 2, 2, '#e0c2a0');
    px(173 - offset, 97, 4, 6, '#42c6b7');
    px(174 - offset, 95, 2, 2, '#e0c2a0');

    // Partículas subindo
    for (const p of particulas) {
      if (!reducedMotion) {
        p.y -= p.speed;
        if (p.y < 24) p.y = 92;
      }
      px(p.x, p.y, 2, 2, p.side === 'sol' ? '#ff9d4d' : '#66ffe0');
    }
  }

  let frame = 0;
  desenharCena(0);
  if (!reducedMotion) {
    setInterval(() => {
      frame += 1;
      desenharCena(frame);
    }, 90);
  }
}

// ============================================================================
// 2. RETRATO PIXEL-ART PS1 DO MORADOR (POR @ + CLÃ + CLASSE)
// ============================================================================
function desenharRetratoMorador(canvas, morador) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  // Desenha numa grade 32x38 e escala x5 para ficar pixel-art nítido!
  const gW = 32;
  const gH = 38;
  const scale = Math.min(W / gW, H / gH);
  const offX = Math.floor((W - gW * scale) / 2);
  const offY = Math.floor((H - gH * scale) / 2);

  const isSol = morador.faccao === 'solaris';
  const seed = morador.seed;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = isSol ? '#180d12' : '#0e0e1e';
  ctx.fillRect(0, 0, W, H);

  function p(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(offX + x * scale),
      Math.round(offY + y * scale),
      Math.ceil(w * scale),
      Math.ceil(h * scale)
    );
  }

  // Fundo de parede/torre do clã
  p(0, 0, 32, 38, isSol ? '#1e1015' : '#101226');
  p(2, 2, 28, 22, isSol ? '#2c151c' : '#171c3a');
  // Arco gótico ao fundo
  p(8, 5, 16, 18, isSol ? '#3d1c24' : '#202854');
  p(10, 3, 12, 3, isSol ? '#3d1c24' : '#202854');
  // Janela iluminada
  p(14, 7, 4, 8, isSol ? '#d8b05c' : '#42c6b7');
  p(15, 8, 2, 6, isSol ? '#ffe9a8' : '#a8fff6');

  // Chão de pedra
  p(0, 30, 32, 8, '#282330');
  p(0, 30, 32, 1, '#443c50');
  // Sombra no chão
  p(9, 32, 14, 3, '#100d15');

  // Paletas determinísticas do morador
  const peles = ['#f0c6a2', '#d9a47b', '#a8704a', '#75492f', '#e5b890'];
  const pele = peles[seed % peles.length];
  const peleSombra = '#6d4732';

  const mantoPrincipal = isSol ? '#9e242c' : '#2b347a';
  const mantoSombra = isSol ? '#63151c' : '#1a204d';
  const detalhe = isSol ? '#e0b34f' : '#42c6b7';

  // Capa traseira
  p(9, 17, 14, 14, mantoSombra);
  p(8, 21, 16, 10, mantoSombra);

  // Botas
  p(11, 29, 4, 4, '#241b18');
  p(17, 29, 4, 4, '#241b18');

  // Corpo / Túnica
  p(11, 17, 10, 12, mantoPrincipal);
  p(15, 17, 2, 12, detalhe); // Faixa central do clã
  p(11, 23, 10, 2, '#3a2c24'); // Cinto
  p(15, 23, 2, 2, '#f2d48a'); // Fivela

  // Braços
  p(8, 18, 3, 8, mantoPrincipal);
  p(21, 18, 3, 8, mantoPrincipal);
  p(8, 25, 3, 2, pele);
  p(21, 25, 3, 2, pele);

  // Cabeça
  p(12, 10, 8, 7, pele);
  p(12, 16, 8, 1, peleSombra);
  // Olhos
  p(13, 13, 2, 1, '#120e18');
  p(17, 13, 2, 1, '#120e18');
  // Detalhe de brilho nos olhos pra mago/guardião
  if (morador.classe.id === 'mago' || morador.classe.id === 'guardiao') {
    p(14, 13, 1, 1, detalhe);
    p(18, 13, 1, 1, detalhe);
  }

  // Cabeça: Chapéu de Mago, Elmo de Guerreiro, Capuz de Alquimista ou Diadema
  if (morador.classe.id === 'mago') {
    p(9, 9, 14, 2, mantoPrincipal);
    p(11, 6, 10, 3, mantoPrincipal);
    p(13, 4, 6, 2, mantoPrincipal);
    p(15, 2, 3, 2, mantoSombra);
    p(11, 8, 10, 1, detalhe);
  } else if (morador.classe.id === 'guerreiro') {
    p(11, 8, 10, 4, '#6b7282');
    p(12, 7, 8, 2, '#8b94a6');
    p(15, 5, 2, 4, isSol ? '#c93b3b' : '#42c6b7'); // Penacho
    p(12, 11, 8, 1, '#3b404d');
  } else if (morador.classe.id === 'alquimista') {
    p(11, 8, 10, 3, mantoSombra);
    p(10, 10, 2, 7, mantoSombra);
    p(20, 10, 2, 7, mantoSombra);
    p(12, 9, 8, 1, detalhe);
  } else {
    // Guardião
    p(11, 8, 10, 3, '#4c465c');
    p(12, 7, 8, 1, detalhe);
    p(15, 6, 2, 2, '#f2d48a');
  }

  // Arma na mão direita conforme classe
  if (morador.classe.arma === 'cajado') {
    p(24, 11, 2, 20, '#6b472a');
    p(23, 8, 4, 4, detalhe);
    p(24, 9, 2, 2, '#ffffff');
  } else if (morador.classe.arma === 'espada') {
    p(24, 12, 2, 13, '#b8c2d4');
    p(25, 12, 1, 13, '#e8eef8');
    p(22, 24, 6, 2, '#d8b05c');
    p(24, 26, 2, 4, '#54351e');
  } else if (morador.classe.arma === 'frasco') {
    p(23, 21, 5, 6, '#384152');
    p(24, 22, 3, 4, isSol ? '#ff7c3b' : '#55ffe0');
    p(24, 19, 3, 2, '#d8b05c');
  } else {
    // Lança
    p(24, 8, 2, 23, '#735032');
    p(23, 5, 4, 4, '#cfd8e8');
    p(24, 4, 2, 2, '#ffffff');
  }
}

// ============================================================================
// 3. SPRITES PIXEL-ART PS1 PARA CADA ITEM DA LOJA (16x16 ESCALADO)
// ============================================================================
function desenharSpriteItem(canvas, tipo) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const g = 16;
  const s = W / g;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0a0810';
  ctx.fillRect(0, 0, W, H);

  function p(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x * s), Math.floor(y * s), Math.ceil(w * s), Math.ceil(h * s));
  }

  // Fundo sutil quadriculado de inventário PS1
  p(1, 1, 14, 14, '#120f1a');

  switch (tipo) {
    case 'esqueleto':
      p(5, 2, 6, 6, '#e6dec8');
      p(4, 3, 8, 4, '#e6dec8');
      p(5, 4, 2, 2, '#140f1c');
      p(9, 4, 2, 2, '#140f1c');
      p(6, 4, 1, 1, '#55ffe0');
      p(10, 4, 1, 1, '#55ffe0');
      p(6, 7, 4, 2, '#cfc5ad');
      p(6, 9, 4, 4, '#423b4f');
      p(5, 10, 6, 1, '#e6dec8');
      p(5, 12, 6, 1, '#e6dec8');
      break;

    case 'espectro':
      p(4, 2, 8, 10, '#2a5a6e');
      p(5, 3, 6, 8, '#42c6b7');
      p(6, 5, 1, 2, '#0a0810');
      p(9, 5, 1, 2, '#0a0810');
      p(4, 12, 2, 2, '#42c6b7');
      p(7, 12, 2, 3, '#7cece0');
      p(10, 12, 2, 2, '#42c6b7');
      break;

    case 'arquimago':
      p(3, 6, 10, 2, '#2d2468');
      p(5, 3, 6, 3, '#3b2f88');
      p(7, 1, 3, 2, '#4e3ea8');
      p(5, 5, 6, 1, '#d8b05c');
      p(5, 8, 6, 6, '#261e56');
      p(7, 8, 2, 6, '#d8b05c');
      p(12, 5, 1, 9, '#7b522c');
      p(11, 4, 3, 2, '#66ffe0');
      break;

    case 'necromante':
      p(4, 2, 8, 6, '#21192d');
      p(5, 3, 6, 4, '#0c0912');
      p(6, 5, 1, 1, '#b666ff');
      p(9, 5, 1, 1, '#b666ff');
      p(4, 8, 8, 6, '#2e223e');
      p(6, 8, 4, 2, '#e6dec8');
      p(12, 6, 2, 8, '#58486e');
      p(12, 4, 2, 2, '#b666ff');
      break;

    case 'cavaleiro':
      p(3, 2, 2, 3, '#a4acc0');
      p(11, 2, 2, 3, '#a4acc0');
      p(5, 3, 6, 5, '#3b4052');
      p(5, 5, 6, 1, '#ff5e4d');
      p(4, 8, 8, 6, '#2b2f3d');
      p(5, 9, 6, 4, '#4c5369');
      p(7, 9, 2, 4, '#c93b3b');
      break;

    case 'templario':
      p(7, 1, 2, 3, '#c93b3b');
      p(5, 3, 6, 5, '#d8b05c');
      p(6, 5, 4, 1, '#2a1a16');
      p(7, 4, 2, 3, '#2a1a16');
      p(4, 8, 8, 6, '#9e242c');
      p(6, 9, 4, 4, '#f2d48a');
      p(7, 10, 2, 2, '#c93b3b');
      break;

    case 'capa-solaris':
      p(5, 2, 6, 2, '#d8b05c');
      p(4, 4, 8, 10, '#9e242c');
      p(5, 5, 6, 8, '#c93b3b');
      p(4, 13, 8, 1, '#d8b05c');
      break;

    case 'capa-umbra':
      p(5, 2, 6, 2, '#7cece0');
      p(4, 4, 8, 10, '#1e2654');
      p(5, 5, 6, 8, '#2d3a80');
      p(4, 13, 8, 1, '#42c6b7');
      break;

    case 'capa-guardiao':
      p(5, 2, 6, 2, '#b8a990');
      p(4, 4, 8, 10, '#3a3f4d');
      p(5, 5, 6, 8, '#52586b');
      p(4, 13, 8, 1, '#8c7852');
      break;

    case 'aura-brasa':
      p(6, 5, 4, 6, '#382a38');
      p(3, 10, 10, 3, '#8a2618');
      p(4, 8, 2, 4, '#ff7728');
      p(10, 7, 2, 5, '#ff7728');
      p(7, 3, 2, 3, '#ffd274');
      p(3, 5, 2, 2, '#ffd274');
      p(11, 4, 2, 2, '#ff9d4d');
      break;

    case 'aura-espectral':
      p(6, 5, 4, 6, '#232844');
      p(3, 10, 10, 3, '#1f5c63');
      p(4, 7, 2, 5, '#42c6b7');
      p(10, 6, 2, 6, '#42c6b7');
      p(7, 2, 2, 3, '#98fff4');
      p(3, 4, 2, 2, '#7cece0');
      break;

    case 'aura-runas':
      p(3, 11, 10, 2, '#d8b05c');
      p(5, 10, 6, 4, '#7b6134');
      p(6, 5, 4, 6, '#2b2436');
      p(3, 4, 2, 2, '#f2d48a');
      p(11, 4, 2, 2, '#f2d48a');
      p(7, 2, 2, 2, '#fff0be');
      break;

    case 'corvo':
      p(4, 6, 8, 5, '#1d1b28');
      p(3, 7, 3, 3, '#2d2a3d');
      p(9, 4, 4, 4, '#242130');
      p(13, 5, 2, 2, '#d8b05c');
      p(11, 5, 1, 1, '#66ffe0');
      p(6, 11, 1, 3, '#7b6134');
      p(9, 11, 1, 3, '#7b6134');
      break;

    case 'lobo':
      p(4, 7, 7, 4, '#7c8294');
      p(3, 8, 2, 2, '#5c6170');
      p(9, 4, 4, 4, '#8f96aa');
      p(9, 3, 1, 2, '#5c6170');
      p(12, 3, 1, 2, '#5c6170');
      p(13, 6, 2, 2, '#cfd5e6');
      p(11, 5, 1, 1, '#ffd274');
      p(5, 11, 2, 3, '#5c6170');
      p(9, 11, 2, 3, '#5c6170');
      break;

    case 'dragao':
      p(2, 4, 5, 4, '#8a2028');
      p(5, 6, 6, 5, '#c93b3b');
      p(9, 4, 4, 4, '#e04e3e');
      p(13, 5, 2, 2, '#ff9d4d');
      p(11, 5, 1, 1, '#ffe994');
      p(6, 11, 2, 3, '#8a2028');
      p(9, 11, 2, 3, '#8a2028');
      break;

    case 'cranio':
      p(5, 2, 6, 4, '#ff6a18');
      p(6, 1, 4, 3, '#ffd274');
      p(4, 5, 8, 7, '#ece3ce');
      p(5, 7, 2, 2, '#140f1c');
      p(9, 7, 2, 2, '#140f1c');
      p(6, 7, 1, 1, '#ff7c2b');
      p(10, 7, 1, 1, '#ff7c2b');
      p(6, 11, 4, 2, '#cfc3a8');
      break;

    case 'gato':
      p(5, 4, 1, 2, '#1e1b29');
      p(10, 4, 1, 2, '#1e1b29');
      p(5, 5, 6, 4, '#1e1b29');
      p(6, 7, 1, 1, '#f2d48a');
      p(9, 7, 1, 1, '#f2d48a');
      p(5, 9, 6, 4, '#161420');
      p(11, 8, 2, 4, '#1e1b29');
      p(12, 7, 2, 2, '#2a263a');
      break;

    case 'traidor':
      p(3, 3, 5, 10, '#9e242c');
      p(8, 3, 5, 10, '#28367a');
      p(7, 2, 2, 12, '#0a0810');
      p(5, 6, 6, 4, '#d8b05c');
      p(7, 7, 2, 2, '#140f1c');
      break;

    case 'estatua':
      p(4, 12, 8, 3, '#6b5632');
      p(5, 11, 6, 1, '#a68542');
      p(6, 5, 4, 6, '#d8b05c');
      p(6, 2, 4, 3, '#f2d48a');
      p(5, 6, 1, 4, '#c49d4b');
      p(10, 6, 1, 4, '#c49d4b');
      p(7, 3, 2, 1, '#fff6cf');
      break;

    case 'vip':
      p(3, 5, 2, 6, '#d8b05c');
      p(7, 3, 2, 8, '#f2d48a');
      p(11, 5, 2, 6, '#d8b05c');
      p(3, 9, 10, 3, '#c49a44');
      p(5, 10, 2, 1, '#c93b3b');
      p(9, 10, 2, 1, '#42c6b7');
      p(7, 7, 2, 2, '#fff4c4');
      break;

    default:
      p(4, 4, 8, 8, '#d8b05c');
  }
}

// ============================================================================
// 4. CONTAGEM REGRESSIVA PRA GUERRA DE DOMINGO (20:00 BRT / UTC-3)
// ============================================================================
function calcularProximoDomingo20hBRT() {
  // Converte agora para horário de Brasília (UTC-3 fixo)
  const agora = new Date();
  const utcMs = agora.getTime() + agora.getTimezoneOffset() * 60000;
  const brt = new Date(utcMs - 3 * 3600000);

  const alvo = new Date(brt.getTime());
  const dia = brt.getDay(); // 0 = Domingo
  let diasAteDomingo = (7 - dia) % 7;
  if (diasAteDomingo === 0 && (brt.getHours() > 20 || (brt.getHours() === 20 && brt.getMinutes() >= 0))) {
    diasAteDomingo = 7;
  }
  alvo.setDate(brt.getDate() + diasAteDomingo);
  alvo.setHours(20, 0, 0, 0);

  return { diffMs: Math.max(0, alvo.getTime() - brt.getTime()), alvoBrt: alvo };
}

function iniciarContagemRegressiva() {
  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-mins');
  const elSecs = document.getElementById('cd-secs');
  const elDate = document.getElementById('war-next-date');

  const atualizar = () => {
    const { diffMs, alvoBrt } = calcularProximoDomingo20hBRT();
    const totalSeg = Math.floor(diffMs / 1000);
    const dias = Math.floor(totalSeg / 86400);
    const horas = Math.floor((totalSeg % 86400) / 3600);
    const mins = Math.floor((totalSeg % 3600) / 60);
    const segs = totalSeg % 60;

    elDays.textContent = String(dias).padStart(2, '0');
    elHours.textContent = String(horas).padStart(2, '0');
    elMins.textContent = String(mins).padStart(2, '0');
    elSecs.textContent = String(segs).padStart(2, '0');

    const dd = String(alvoBrt.getDate()).padStart(2, '0');
    const mm = String(alvoBrt.getMonth() + 1).padStart(2, '0');
    elDate.textContent = `Dom ${dd}/${mm} · 20h00 BRT`;
  };

  atualizar();
  setInterval(atualizar, 1000);
}

// ============================================================================
// 5. PLACAR AO VIVO SOLARIS VS UMBRA (PULSO SUTIL DE NOVOS MORADORES)
// ============================================================================
function atualizarPlacarDOM() {
  const { popSol, popUmb } = estado.placar;
  const total = popSol + popUmb;
  const pctSol = ((popSol / total) * 100).toFixed(1);
  const pctUmb = (100 - Number(pctSol)).toFixed(1);

  document.getElementById('score-solaris').textContent = `${pctSol}%`;
  document.getElementById('score-umbra').textContent = `${pctUmb}%`;
  document.getElementById('pop-solaris').textContent = `${popSol.toLocaleString('pt-BR')} moradores`;
  document.getElementById('pop-umbra').textContent = `${popUmb.toLocaleString('pt-BR')} moradores`;

  document.getElementById('tug-solaris').style.width = `${pctSol}%`;
  document.getElementById('tug-umbra').style.width = `${pctUmb}%`;

  const holder = document.getElementById('prefeitura-holder');
  if (popSol >= popUmb) {
    holder.textContent = 'Prefeitura: Solaris';
  } else {
    holder.textContent = 'Prefeitura: Umbra';
  }
}

function iniciarPlacarAoVivo() {
  atualizarPlacarDOM();
  setInterval(() => {
    if (Math.random() > 0.48) {
      estado.placar.popSol += Math.floor(Math.random() * 2) + 1;
    } else {
      estado.placar.popUmb += Math.floor(Math.random() * 2) + 1;
    }
    atualizarPlacarDOM();
  }, 5500);
}

// ============================================================================
// 6. CARTEIRA DE MORADOR INTERATIVA + EXPORT PNG (STORIES)
// ============================================================================
function atualizarCarteira(arrobaInput, sincronizarLoja = true) {
  const m = hashArroba(arrobaInput);
  estado.moradorAtual = m;

  const card = document.getElementById('resident-card');
  card.setAttribute('data-faction', m.faccao);

  document.getElementById('rc-clan-full').textContent =
    `CLÃ ${m.faccaoNome.toUpperCase()} · ${m.lado.toUpperCase()}`;
  document.getElementById('rc-lote-tag').textContent = `LOTE ${m.loteCodigo}`;
  document.getElementById('rc-handle').textContent = m.arroba;
  document.getElementById('rc-number').textContent = `Nº ${m.numeroFmt}`;
  document.getElementById('rc-faction-name').textContent = m.faccaoNome;
  document.getElementById('rc-district').textContent = `${m.bairro} · Lote ${m.loteCodigo}`;
  document.getElementById('rc-class').textContent = `${m.classe.nome} · Nv. 1`;
  document.getElementById('rc-job').textContent = m.oficio;
  document.getElementById('rc-war-status').textContent = m.statusGuerra;

  document.getElementById('dossier-summary').innerHTML =
    `<strong>${m.arroba}</strong> nasceu em <strong>${m.faccaoNome}</strong> sob o registro <strong>Nº ${m.numeroFmt}</strong>. Sua casa fica em <strong>${m.bairro} (Lote ${m.loteCodigo})</strong>, pronta para treinar na Escola e marchar na Guerra de Domingo.`;

  const linkMundo = document.getElementById('btn-ir-mundo-3d');
  linkMundo.href = `../index.html?arroba=${encodeURIComponent(m.raw)}`;

  const avatarCanvas = document.getElementById('canvas-avatar-preview');
  desenharRetratoMorador(avatarCanvas, m);

  if (sincronizarLoja) {
    estado.destinatarioLoja = m.raw;
    const shopInput = document.getElementById('input-shop-arroba');
    if (shopInput) shopInput.value = m.raw;
    atualizarBadgeDestinatarioLoja();
  }
}

function exportarCarteiraPNG() {
  const m = estado.moradorAtual;
  const canvas = document.getElementById('canvas-carteira-export');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const isSol = m.faccao === 'solaris';

  // Fundo dark fantasy PS1
  ctx.fillStyle = isSol ? '#170d12' : '#0d0e1c';
  ctx.fillRect(0, 0, W, H);

  // Moldura dupla forjada
  ctx.strokeStyle = isSol ? '#d8b05c' : '#42c6b7';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = '#5c492a';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Cabeçalho
  ctx.fillStyle = isSol ? '#5a181f' : '#1e2654';
  ctx.fillRect(46, 48, W - 92, 118);
  ctx.strokeStyle = isSol ? '#c93b3b' : '#42c6b7';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 48, W - 92, 118);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2d48a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('CARTEIRA DE MORADOR', W / 2, 102);

  ctx.fillStyle = '#efe6d2';
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillText(`REINOS DA MURALHA · ${m.faccaoNome.toUpperCase()}`, W / 2, 140);

  // Retrato PS1 em destaque no centro
  const avatarTemp = document.createElement('canvas');
  avatarTemp.width = 320;
  avatarTemp.height = 380;
  desenharRetratoMorador(avatarTemp, m);

  const rx = 180;
  const ry = 196;
  const rw = 360;
  const rh = 428;
  ctx.fillStyle = '#09070f';
  ctx.fillRect(rx - 8, ry - 8, rw + 16, rh + 16);
  ctx.strokeStyle = isSol ? '#d8b05c' : '#42c6b7';
  ctx.lineWidth = 4;
  ctx.strokeRect(rx - 8, ry - 8, rw + 16, rh + 16);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(avatarTemp, rx, ry, rw, rh);

  // Identidade @ + Nº
  const yId = 682;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d48a';
  ctx.font = 'bold 36px "Courier New", monospace';
  ctx.fillText(m.arroba, 62, yId);

  ctx.textAlign = 'right';
  ctx.fillStyle = isSol ? '#f07a5b' : '#7cece0';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillText(`Nº ${m.numeroFmt}`, W - 62, yId - 2);

  // Linha divisória
  ctx.strokeStyle = '#4a3d5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(62, yId + 22);
  ctx.lineTo(W - 62, yId + 22);
  ctx.stroke();

  // Tabela do Censo
  const linhas = [
    ['CLÃ', m.faccaoNome.toUpperCase()],
    ['BAIRRO / LOTE', `${m.bairro} (${m.loteCodigo})`],
    ['CLASSE INICIAL', `${m.classe.nome} · NV. 1`],
    ['OFÍCIO DIÁRIO', m.oficio],
    ['GUERRA DE DOMINGO', m.statusGuerra],
  ];

  let y = yId + 68;
  for (const [k, v] of linhas) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b4a894';
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText(k, 62, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#efe6d2';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(v, W - 62, y);
    y += 48;
  }

  // Carimbo oficial da Prefeitura
  ctx.save();
  ctx.translate(W - 165, H - 118);
  ctx.rotate(-0.12);
  ctx.strokeStyle = isSol ? '#c93b3b' : '#42c6b7';
  ctx.lineWidth = 4;
  ctx.strokeRect(-102, -32, 204, 64);
  ctx.fillStyle = isSol ? '#f07a5b' : '#7cece0';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PREFEITURA OFICIAL', 0, -5);
  ctx.fillText('DA MURALHA', 0, 18);
  ctx.restore();

  // Rodapé viral pros Stories
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b4a894';
  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.fillText('POSTE NOS STORIES E DEFENDA SEU CLÃ', 62, H - 106);
  ctx.fillStyle = '#d8b05c';
  ctx.font = '16px "Courier New", monospace';
  ctx.fillText('@reinosdamuralha · Solaris x Umbra', 62, H - 76);

  const link = document.createElement('a');
  link.download = `carteira-reinos-da-muralha-${m.raw}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  mostrarToast(`Carteira PNG de ${m.arroba} baixada!`);
}

// ============================================================================
// 7. LOJA DA MURALHA + CARRINHO + PIX SIMULADO
// ============================================================================
function atualizarBadgeDestinatarioLoja() {
  const info = hashArroba(estado.destinatarioLoja);
  const badge = document.getElementById('recipient-clan-info');
  if (badge) {
    badge.textContent = `${info.faccao === 'solaris' ? 'Solaris' : 'Umbra'} · Nº ${info.numeroFmt}`;
  }
  const cartLabel = document.getElementById('cart-target-label');
  if (cartLabel) {
    cartLabel.textContent = `Destino: ${info.arroba} (${info.faccao === 'solaris' ? 'Solaris' : 'Umbra'})`;
  }
}

function renderizarLoja() {
  const grid = document.getElementById('shop-grid');
  if (!grid) return;

  const itens = estado.categoriaAtiva === 'todos'
    ? CATALOGO_LOJA
    : CATALOGO_LOJA.filter((item) => item.categoria === estado.categoriaAtiva);

  grid.innerHTML = '';

  for (const item of itens) {
    const card = document.createElement('article');
    card.className = 'shop-item';

    const artWrap = document.createElement('div');
    artWrap.className = 'shop-item-art';
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    canvas.setAttribute('aria-hidden', 'true');
    desenharSpriteItem(canvas, item.sprite);
    artWrap.appendChild(canvas);

    const info = document.createElement('div');
    info.className = 'shop-item-info';

    const top = document.createElement('div');
    top.className = 'shop-item-top';
    top.innerHTML = `
      <h3 class="shop-item-name">${item.nome}</h3>
      <span class="shop-item-price">${formatarBRL(item.preco)}${item.recorrencia || ''}</span>
    `;

    const desc = document.createElement('p');
    desc.className = 'shop-item-desc';
    desc.textContent = item.desc;

    const foot = document.createElement('div');
    foot.className = 'shop-item-foot';

    const rarity = document.createElement('span');
    rarity.className = `rarity-tag rarity-${item.raridade}`;
    rarity.textContent = item.raridadeLabel;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-outline-gold btn-sm';
    const jaNoCesto = estado.carrinho.some((c) => c.id === item.id);
    btn.textContent = jaNoCesto ? 'No Cesto (+)' : 'Adicionar';
    btn.addEventListener('click', () => adicionarAoCarrinho(item.id));

    foot.appendChild(rarity);
    foot.appendChild(btn);

    info.appendChild(top);
    info.appendChild(desc);
    info.appendChild(foot);

    card.appendChild(artWrap);
    card.appendChild(info);
    grid.appendChild(card);
  }
}

function adicionarAoCarrinho(itemId) {
  const item = CATALOGO_LOJA.find((i) => i.id === itemId);
  if (!item) return;

  const existente = estado.carrinho.find((c) => c.id === itemId);
  if (existente) {
    existente.qtd += 1;
  } else {
    estado.carrinho.push({ ...item, qtd: 1 });
  }

  atualizarCarrinhoUI();
  renderizarLoja();
  mostrarToast(`${item.nome} adicionado ao cesto para @${limparArroba(estado.destinatarioLoja)}`);
}

function removerDoCarrinho(itemId) {
  estado.carrinho = estado.carrinho.filter((c) => c.id !== itemId);
  atualizarCarrinhoUI();
  renderizarLoja();
}

function calcularTotalCarrinho() {
  return estado.carrinho.reduce((acc, item) => acc + item.preco * item.qtd, 0);
}

function atualizarCarrinhoUI() {
  const totalItens = estado.carrinho.reduce((acc, item) => acc + item.qtd, 0);
  document.getElementById('nav-cart-count').textContent = String(totalItens);

  const lista = document.getElementById('cart-items-list');
  const totalEl = document.getElementById('cart-total-value');
  const btnPix = document.getElementById('btn-ir-pix');

  atualizarBadgeDestinatarioLoja();

  if (estado.carrinho.length === 0) {
    lista.innerHTML = '<div class="cart-empty">Seu cesto está vazio. Escolha skins, capas, auras, pets ou VIP na Loja da Muralha.</div>';
    totalEl.textContent = 'R$ 0,00';
    btnPix.disabled = true;
    return;
  }

  lista.innerHTML = '';
  for (const item of estado.carrinho) {
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div>
        <div class="cart-row-name">${item.nome}</div>
        <div class="cart-row-sub">${item.qtd}x &middot; ${formatarBRL(item.preco)}${item.recorrencia || ''}</div>
      </div>
      <div class="cart-row-right">
        <strong class="mono-num">${formatarBRL(item.preco * item.qtd)}</strong>
        <button type="button" class="btn-remove" aria-label="Remover ${item.nome}">Remover</button>
      </div>
    `;
    row.querySelector('.btn-remove').addEventListener('click', () => removerDoCarrinho(item.id));
    lista.appendChild(row);
  }

  totalEl.textContent = formatarBRL(calcularTotalCarrinho());
  btnPix.disabled = false;
}

function abrirCarrinho() {
  atualizarCarrinhoUI();
  document.getElementById('cart-backdrop').hidden = false;
  document.getElementById('cart-drawer').hidden = false;
}

function fecharCarrinho() {
  document.getElementById('cart-backdrop').hidden = true;
  document.getElementById('cart-drawer').hidden = true;
}

// QR Code ilustrativo procedural (prévia sem cobrança real)
function desenharQRSimulado(canvas, textoSeed) {
  const ctx = canvas.getContext('2d');
  const size = 21;
  const cell = Math.floor(canvas.width / size);
  const pad = Math.floor((canvas.width - size * cell) / 2);

  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#120e18';

  const drawFinder = (ox, oy) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (border || inner) {
          ctx.fillRect(pad + (ox + x) * cell, pad + (oy + y) * cell, cell, cell);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  let h = 2166136261;
  for (let i = 0; i < textoSeed.length; i++) {
    h ^= textoSeed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 8 && y < 8) ||
        (x >= size - 8 && y < 8) ||
        (x < 8 && y >= size - 8);
      if (inFinder) continue;
      h ^= (x * 31 + y * 17);
      h = Math.imul(h, 2246822519);
      if ((Math.abs(h) % 10) < 5) {
        ctx.fillRect(pad + x * cell, pad + y * cell, cell, cell);
      }
    }
  }
}

function abrirModalPix() {
  if (estado.carrinho.length === 0) return;
  fecharCarrinho();

  const alvo = hashArroba(estado.destinatarioLoja);
  const total = calcularTotalCarrinho();

  document.getElementById('pix-step-pay').hidden = false;
  document.getElementById('pix-step-done').hidden = true;
  document.getElementById('pix-copy-status').textContent = '';

  document.getElementById('pix-handle').textContent = `${alvo.arroba} (${alvo.faccaoNome})`;
  document.getElementById('pix-amount').textContent = formatarBRL(total);

  const ul = document.getElementById('pix-items-mini');
  ul.innerHTML = estado.carrinho
    .map((i) => `<li><span>${i.qtd}x ${i.nome}</span><span>${formatarBRL(i.preco * i.qtd)}</span></li>`)
    .join('');

  const codigoDemo = `00020126580014BR.GOV.BCB.PIX0128PREVIA-REINOS-DA-MURALHA520400005303986540${total.toFixed(2)}5802BR5918PREFEITURA MURALHA6009MURALHA3D62180514${alvo.raw.toUpperCase().slice(0, 14)}6304DEMO`;
  document.getElementById('pix-copy-code').value = codigoDemo;

  desenharQRSimulado(document.getElementById('canvas-pix-qr'), codigoDemo);
  document.getElementById('pix-modal-backdrop').hidden = false;
}

function fecharModalPix() {
  document.getElementById('pix-modal-backdrop').hidden = true;
}

// ============================================================================
// TOAST DE FEEDBACK
// ============================================================================
let toastTimer = null;
function mostrarToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2800);
}

// ============================================================================
// INICIALIZAÇÃO E EVENTOS
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  // 1. Renderizar sprites dos destaques VIP e Estátua
  document.querySelectorAll('canvas.item-sprite').forEach((canvas) => {
    desenharSpriteItem(canvas, canvas.dataset.sprite);
  });

  // 2. Diorama, Placar e Contagem Regressiva
  iniciarDioramaHero();
  iniciarPlacarAoVivo();
  iniciarContagemRegressiva();

  // 3. Carteira inicial (lê ?arroba= da URL se existir)
  const params = new URLSearchParams(window.location.search);
  const inicial = params.get('arroba') || 'yngxan';
  atualizarCarteira(inicial, true);

  // 4. Loja inicial
  renderizarLoja();
  atualizarCarrinhoUI();

  // Menu mobile
  const btnMenu = document.getElementById('btn-menu-mobile');
  const drawerMobile = document.getElementById('mobile-drawer');
  btnMenu.addEventListener('click', () => {
    const aberto = !drawerMobile.hidden;
    drawerMobile.hidden = aberto;
    btnMenu.setAttribute('aria-expanded', String(!aberto));
  });
  drawerMobile.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      drawerMobile.hidden = true;
      btnMenu.setAttribute('aria-expanded', 'false');
    });
  });

  // Busca no Hero -> atualiza Carteira e rola até ela
  const formHero = document.getElementById('form-busca-hero');
  const inputHero = document.getElementById('input-arroba-hero');
  formHero.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputHero.value.trim() || 'yngxan';
    atualizarCarteira(val, true);
    document.getElementById('carteira').scrollIntoView({ behavior: 'smooth', block: 'start' });
    mostrarToast(`Registro encontrado: ${estado.moradorAtual.arroba} em ${estado.moradorAtual.faccaoNome}`);
  });

  // Botões rápidos de @ no Hero
  document.querySelectorAll('.quick-handle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = btn.dataset.handle;
      inputHero.value = h;
      atualizarCarteira(h, true);
      document.getElementById('carteira').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Busca inline na seção da Carteira
  const formCarteira = document.getElementById('form-busca-carteira');
  const inputCarteira = document.getElementById('input-arroba-carteira');
  formCarteira.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!inputCarteira.value.trim()) return;
    atualizarCarteira(inputCarteira.value, true);
    inputHero.value = estado.moradorAtual.raw;
    mostrarToast(`Carteira gerada para ${estado.moradorAtual.arroba}`);
  });

  // Sortear outro @
  let idxSorteio = 1;
  document.getElementById('btn-sortear-arroba').addEventListener('click', () => {
    const prox = EXEMPLOS_SORTEIO[idxSorteio % EXEMPLOS_SORTEIO.length];
    idxSorteio += 1;
    inputCarteira.value = prox;
    inputHero.value = prox;
    atualizarCarteira(prox, true);
  });

  // Baixar PNG da Carteira
  document.getElementById('btn-baixar-carteira').addEventListener('click', exportarCarteiraPNG);

  // Botão "Equipar este @ na Loja"
  document.getElementById('btn-equipar-loja').addEventListener('click', () => {
    estado.destinatarioLoja = estado.moradorAtual.raw;
    document.getElementById('input-shop-arroba').value = estado.moradorAtual.raw;
    atualizarBadgeDestinatarioLoja();
    document.getElementById('loja').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Botões de destaques VIP e Estátua
  document.querySelectorAll('[data-add-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adicionarAoCarrinho(btn.dataset.addItem);
    });
  });

  // Campo de @ destinatário na Loja
  const shopInput = document.getElementById('input-shop-arroba');
  shopInput.addEventListener('input', () => {
    estado.destinatarioLoja = limparArroba(shopInput.value);
    atualizarBadgeDestinatarioLoja();
  });

  // Filtros de categoria da Loja
  document.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      estado.categoriaAtiva = tab.dataset.cat;
      renderizarLoja();
    });
  });

  // Carrinho Drawer
  document.getElementById('btn-abrir-carrinho').addEventListener('click', abrirCarrinho);
  document.getElementById('btn-fechar-carrinho').addEventListener('click', fecharCarrinho);
  document.getElementById('cart-backdrop').addEventListener('click', fecharCarrinho);
  document.getElementById('btn-limpar-carrinho').addEventListener('click', () => {
    estado.carrinho = [];
    atualizarCarrinhoUI();
    renderizarLoja();
  });
  document.getElementById('btn-ir-pix').addEventListener('click', abrirModalPix);

  // Modal Pix Simulado
  document.getElementById('btn-fechar-pix').addEventListener('click', fecharModalPix);
  document.getElementById('pix-modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'pix-modal-backdrop') fecharModalPix();
  });

  document.getElementById('btn-copiar-pix').addEventListener('click', async () => {
    const txt = document.getElementById('pix-copy-code').value;
    try {
      await navigator.clipboard.writeText(txt);
      document.getElementById('pix-copy-status').textContent = 'Código demonstrativo copiado!';
    } catch (_) {
      document.getElementById('pix-copy-code').select();
      document.execCommand('copy');
      document.getElementById('pix-copy-status').textContent = 'Código demonstrativo selecionado!';
    }
  });

  document.getElementById('btn-simular-pago').addEventListener('click', () => {
    const alvo = hashArroba(estado.destinatarioLoja);
    const qtd = estado.carrinho.reduce((a, b) => a + b.qtd, 0);
    document.getElementById('pix-step-pay').hidden = true;
    document.getElementById('pix-step-done').hidden = false;
    document.getElementById('pix-done-desc').innerHTML =
      `Simulação concluída para <strong>${alvo.arroba}</strong> (${qtd} item${qtd > 1 ? 'ns' : ''}). Na abertura oficial da Temporada 1, o equipamento entrará automaticamente no próximo lote do Censo.`;
    estado.carrinho = [];
    atualizarCarrinhoUI();
    renderizarLoja();
  });

  document.getElementById('btn-concluir-pix').addEventListener('click', fecharModalPix);

  // Formulário B2B ("Anuncie na Muralha")
  const formB2B = document.getElementById('form-b2b');
  const b2bMarca = document.getElementById('b2b-marca');
  const b2bFormato = document.getElementById('b2b-formato');
  const b2bObjetivo = document.getElementById('b2b-objetivo');
  const b2bMailto = document.getElementById('b2b-mailto');
  const b2bFeedback = document.getElementById('b2b-feedback');

  const atualizarLinkB2B = () => {
    const marca = b2bMarca.value.trim() || 'Minha Marca';
    const formato = b2bFormato.value;
    const obj = b2bObjetivo.value.trim() || 'Receber mídia kit e disponibilidade da temporada.';
    const assunto = encodeURIComponent(`Parceria Reinos da Muralha — ${marca} (${formato})`);
    const corpo = encodeURIComponent(
      `Olá equipe Reinos da Muralha,\n\nMarca: ${marca}\nFormato de interesse: ${formato}\nObjetivo: ${obj}\n\nAguardo o mídia kit e valores.`
    );
    b2bMailto.href = `mailto:parcerias@reinosdamuralha.com.br?subject=${assunto}&body=${corpo}`;
    return `Parceria Reinos da Muralha | Marca: ${marca} | Formato: ${formato} | Objetivo: ${obj}`;
  };

  [b2bMarca, b2bFormato, b2bObjetivo].forEach((el) => el.addEventListener('input', atualizarLinkB2B));
  atualizarLinkB2B();

  formB2B.addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = atualizarLinkB2B();
    try {
      await navigator.clipboard.writeText(texto);
      b2bFeedback.textContent = 'Resumo da parceria copiado! Envie por DM ou e-mail comercial.';
    } catch (_) {
      b2bFeedback.textContent = 'Proposta pronta no botão "Abrir no E-mail" abaixo.';
    }
  });

  // Tecla Escape fecha modais e gavetas
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      fecharCarrinho();
      fecharModalPix();
      drawerMobile.hidden = true;
      btnMenu.setAttribute('aria-expanded', 'false');
    }
  });
});
