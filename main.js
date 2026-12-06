import * as THREE from './vendor/three.module.min.js';
import { criarPipelinePS1, MODO_HD } from './ps1.js';
import { criarPersonagem } from './personagens.js';
import { criarQuartoDarkFantasy, criarEscritorioPrefeito } from './quarto.js';
import { criarMapaMuralha } from './mapa.js';
import { criarSkin, criarPet, criarBossLich, criarBossAranha } from './skins3d.js';
import { criarBossVoador, criarMobDungeon } from './combateMundo.js';
import { criarArenaDungeon } from './dungeon3d.js';
import { criarVFX3D } from './vfx3d.js';
import {
  EMPREGOS, TRABALHOS, NOMES_CASAS,
  criarMoradorEstado, desenharCarteiraCanvas, baixarCardStories, getObrasLocal, setObrasLocal,
} from './economia.js';
import { dadosMoradorDeterministico } from './layoutIlha.js';
import { criarChat } from './chat.js';
import { criarClienteRede } from './net.js';
import { criarVFX } from './vfx.js';
import { criarLotes3D } from './lotes3d.js';
import { criarMissoesDiarias } from './missoes.js';
import { tocarMusica, sfx, alternarMudo, estaMudo, desbloquearAudio } from './audio.js';

const canvas = document.getElementById('cena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const pipeline = criarPipelinePS1(renderer);
const cena = new THREE.Scene();
cena.background = new THREE.Color(0x6ea6dc);
cena.fog = new THREE.Fog(0x8ec0e8, 62, 175);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.25, 10000);

const luzAmb = new THREE.HemisphereLight(0xaad0ff, 0x423526, 0.85);
cena.add(luzAmb);

const luzChave = new THREE.DirectionalLight(0xffe4be, 0.9);
luzChave.position.set(2.5, 6.0, 4.5);
cena.add(luzChave);

// Cena 1: Mapa das 2 Cidades + Vaguinhas + Muralha + Prefeitura (ABRE AQUI DE DIA!)
const vfxMapa = criarVFX({ max: 2400 });
// Tremida de câmera (trauma² → shake suave, estilo preset de shake)
let trauma = 0;
function tremer(v) {
  trauma = Math.min(1, trauma + v);
}
const mapa = criarMapaMuralha({ vfx: vfxMapa, aoEvento: (tipo, p) => eventoVisual(tipo, p) });
cena.add(mapa.grupo);
// Performance: milhares de malhas estáticas do mapa viram poucos lotes (1 chamada de desenho cada).
// ?semlotes=1 desliga (pra comparar/depurar).
const lotesMapa = new URLSearchParams(location.search).has('semlotes') ? null : criarLotes3D(mapa.grupo);
// Sincroniza dentro do render: logo depois do three atualizar as matrizes e antes de desenhar
if (lotesMapa) cena.onBeforeRender = () => { if (mapa.grupo.visible) lotesMapa.sincronizar(undefined, false); };

// Cena 2: Meu Quarto (com Guerreiro/Mago Anime PS1 + Skins Especiais + Pets 3D)
const grupoQuarto = new THREE.Group();
grupoQuarto.visible = false;
cena.add(grupoQuarto);

const quarto = criarQuartoDarkFantasy();
grupoQuarto.add(quarto.grupo);

const escritorioPrefeito = criarEscritorioPrefeito();
escritorioPrefeito.grupo.visible = false;
grupoQuarto.add(escritorioPrefeito.grupo);

const guerreiro = criarPersonagem('guerreiro');
const mago = criarPersonagem('mago');
grupoQuarto.add(guerreiro.root, mago.root);

// Partículas do quarto (golpes, +XP, moedas, level up)
const vfxQuarto = criarVFX({ max: 700, escala: 0.3 });
vfxQuarto.setNevoa(30, 130);
grupoQuarto.add(vfxQuarto.grupo);

// Cena 3: Dungeon do Boss Lich Rei da Fenda (Arena + Boss + VFX 3D + Herói)
const grupoDungeon = new THREE.Group();
grupoDungeon.visible = false;
cena.add(grupoDungeon);

const arenaDungeon = criarArenaDungeon({ raio: 11 });
grupoDungeon.add(arenaDungeon.grupo);

const vfxDungeon = criarVFX3D({ max: 2200, chaoY: 0 });
grupoDungeon.add(vfxDungeon.grupo);

const bossLich = criarBossLich({ escala: 2.35, faccao: 'umbra' });
bossLich.root.position.copy(arenaDungeon.centroBoss);
bossLich.root.rotation.y = 0;
grupoDungeon.add(bossLich.root);

const bossAranha = criarBossAranha({ escala: 2.35, faccao: 'umbra' });
bossAranha.root.position.copy(arenaDungeon.centroBoss);
bossAranha.root.rotation.y = 0;
bossAranha.root.visible = false;
grupoDungeon.add(bossAranha.root);

const bossAurelion = criarBossVoador('aurelion');
bossAurelion.root.position.set(arenaDungeon.centroBoss.x, arenaDungeon.centroBoss.y + 2.4, arenaDungeon.centroBoss.z);
bossAurelion.root.rotation.y = 0;
bossAurelion.root.scale.setScalar(0.82);
bossAurelion.root.visible = false;
grupoDungeon.add(bossAurelion.root);

const bossMalakor = criarBossVoador('malakor');
bossMalakor.root.position.set(arenaDungeon.centroBoss.x, arenaDungeon.centroBoss.y + 2.4, arenaDungeon.centroBoss.z);
bossMalakor.root.rotation.y = 0;
bossMalakor.root.scale.setScalar(0.82);
bossMalakor.root.visible = false;
grupoDungeon.add(bossMalakor.root);

const grupoOndaMobs = new THREE.Group();
grupoDungeon.add(grupoOndaMobs);
let mobsOndaAtivos = [];

const escudoVisual = new THREE.Group();
const escudoAnel = new THREE.Mesh(
  new THREE.TorusGeometry(0.75, 0.045, 6, 24),
  new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
);
escudoAnel.rotation.x = Math.PI / 2;
escudoAnel.position.y = 0.95;
const escudoDomo = new THREE.Mesh(
  new THREE.SphereGeometry(0.82, 12, 8),
  new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
);
escudoDomo.position.y = 0.95;
escudoVisual.add(escudoAnel, escudoDomo);
escudoVisual.visible = false;
grupoDungeon.add(escudoVisual);

let heroiDungeonObj = null;

const COR_FACCAO = { solaris: 0xffa030, umbra: 0x66ffe0 };

// Converte ponto 3D em coordenada de tela (0..1), pra onda/flare/calor no pós-processo
const _vTela = new THREE.Vector3();
function paraTela(p) {
  _vTela.set(p.x, p.y ?? 0, p.z).project(camera);
  return {
    x: _vTela.x * 0.5 + 0.5,
    y: _vTela.y * 0.5 + 0.5,
    naFrente: _vTela.z < 1,
  };
}

function ondaEm(p, forca) {
  const s = paraTela(p);
  if (s.naFrente) pipeline.onda(s.x, s.y, forca);
}

// Eventos visuais vindos do mapa
function eventoVisual(tipo, p) {
  if (tipo === 'queda') {
    tremer(0.28);
    pipeline.chroma(0.004);
    sfx.pedras();
  } else if (tipo === 'construcao') {
    tremer(0.3);
    ondaEm(p, 0.6);
    pipeline.flash(0xffd890, 0.22);
    sfx.construir();
  } else if (tipo === 'guerra') {
    tremer(0.6);
    ondaEm(p, 1.0);
    pipeline.flash(0xffffff, 0.75);
    pipeline.chroma(0.008);
    sfx.guerra();
  } else if (tipo === 'vitoria') {
    tremer(0.5);
    ondaEm(p, 1.0);
    pipeline.flash(p.vencedor === 'solaris' ? 0xffb040 : 0x50ffe0, 0.85);
    sfx.levelUp();
  }
}

// Modos de tela: PS1 (padrão) → CRT → VHS (tecla V)
const MODOS_TELA = [
  { nome: 'PS1', scan: 0.06, grao: 0.035, vhs: 0, aberracao: 0.0012 },
  { nome: 'CRT', scan: 0.22, grao: 0.06, vhs: 0, aberracao: 0.0022 },
  { nome: 'VHS', scan: 0.14, grao: 0.09, vhs: 1, aberracao: 0.0016 },
];
let modoTela = 0;
function aplicarModoTela() {
  if (MODO_HD) {
    pipeline.setCRT(0, 0, 0);
    pipeline.setAberracaoBase(0);
    return;
  }
  const m = MODOS_TELA[modoTela];
  pipeline.setCRT(m.scan, m.grao, m.vhs);
  pipeline.setAberracaoBase(m.aberracao);
}
aplicarModoTela();

function vfxAtual() {
  if (tela === 'mapa') return vfxMapa;
  if (tela === 'dungeon') return vfxDungeon;
  return vfxQuarto;
}

function avatarAtivo() {
  return skinEspecialObj || (morador.estado.classe === 'guerreiro' ? guerreiro : mago);
}

// Posição onde os efeitos de ação nascem (boneco no mapa ou avatar no quarto)
function posEfeito() {
  if (tela === 'mapa') return mapa.getPosBonecoJogador();
  const p = avatarAtivo().root.position;
  return { x: p.x, y: p.y, z: p.z };
}

// Ação/ataque do avatar no quarto + faíscas de impacto no golpe
function acaoAvatar() {
  const av = avatarAtivo();
  av.dispararAcao();
  const ry = av.root.rotation.y;
  const cor = COR_FACCAO[morador.estado.faccao] || 0xffe9a8;
  if (morador.estado.classe === 'mago') {
    if (morador.estado.faccao === 'solaris') sfx.bolaFogo();
    else sfx.esferaArcana();
  } else {
    sfx.corte();
  }
  setTimeout(() => {
    const p = av.root.position;
    vfxQuarto.impacto({ x: p.x, y: p.y - 0.25, z: p.z }, Math.sin(ry) * 0.6, Math.cos(ry) * 0.6, cor);
    tremer(0.22);
    pipeline.chroma(0.005);
  }, 200);
}

// Containers dinâmicos de Skin Especial (Esqueleto/Espectro/Abissal/Templário) e Pet Extra (skins3d.js)
let skinEspecialObj = null;
let petExtraObj = null;

const morador = criarMoradorEstado('@yngxan');

// Estado de navegação e câmera
let tela = 'mapa'; // ABRE NO MAPA DE DIA!
let painelAberto = window.innerWidth > 720;
let nivelPreview = null; // null = usa nível real do morador
let skinPreviewTemp = null; // preview temporário (ex: 'prefeito') sem salvar no localStorage
let camYaw = 0.0;
let camPitch = 0.50;
let camDist = 38.0;
const camAlvo = new THREE.Vector3(0, 1.2, 0);
let vooAlvo = null; // { x, y, z, dist, pitch }
let seguindoBoneco = false;
let seguirZoomAlvo = null;
let cineCamTrava = false;
let cineHudOculta = false;

const btnSeguirBoneco = document.getElementById('btn-seguir-boneco');

function setSeguirBoneco(ativo) {
  seguindoBoneco = !!ativo;
  btnSeguirBoneco?.classList.toggle('ativo', seguindoBoneco);
  if (seguindoBoneco) {
    vooAlvo = null;
    seguirZoomAlvo = {
      dist: Math.min(camDist, 8.0),
      pitch: Math.min(camPitch, 0.34),
    };
  } else {
    seguirZoomAlvo = null;
  }
}

function sincronizarBotoesDemoFase() {
  document.querySelectorAll('[data-fase]').forEach((b) => {
    b.classList.toggle('ativo', b.dataset.fase === mapa.estado.faseRotina);
  });
}

let redeIniciada = false;

function sincronizarBonecoMapa() {
  const e = morador.estado;
  mapa.sincronizarBonecoJogador({
    ...e,
    nivel: nivelPreview ?? e.nivel,
  });
  if (redeIniciada) sincronizarRede();
}

const painelLateral = document.getElementById('painel-lateral');
const hudTopo = document.querySelector('.hud-topo');
const barraMapa = document.getElementById('barra-mapa');
const barraQuarto = document.getElementById('barra-quarto');
const barraDungeon = document.getElementById('barra-dungeon');
const dungeonHudTopo = document.getElementById('dungeon-hud-topo');
const dungBossNome = document.getElementById('dung-boss-nome');
const dungOndaBadge = document.getElementById('dung-onda-badge');
const dungTimerEl = document.getElementById('dung-timer');
const dungHpFill = document.getElementById('dung-hp-fill');
const dungHpTxt = document.getElementById('dung-hp-txt');
const dungPlayerHpFill = document.getElementById('dung-player-hp-fill');
const dungPlayerHpTxt = document.getElementById('dung-player-hp-txt');
const dungEscudoBadge = document.getElementById('dung-escudo-badge');
const dungLentoBadge = document.getElementById('dung-lento-badge');
const dungeonVitoria = document.getElementById('dungeon-vitoria');
const dungVitTitEl = document.getElementById('dung-vit-tit');
const dungVitSubEl = document.getElementById('dung-vit-sub');
const btnDungRenascer = document.getElementById('btn-dung-renascer');
const btnCardDungeon = document.getElementById('btn-card-dungeon');
const dungeonDanosEl = document.getElementById('dungeon-danos');
const cardLote = document.getElementById('card-lote');
const gavetaDemo = document.getElementById('gaveta-demo');
const modalEntrada = document.getElementById('modal-entrada');
const rotulos3dEl = document.getElementById('rotulos-3d');
const dialogoPrefeito = document.getElementById('dialogo-prefeito');
const dlgTexto = document.getElementById('dlg-texto');
const bannerTutorial = document.getElementById('banner-tutorial');
const tutPassoEl = document.getElementById('tut-passo');
const tutTextoEl = document.getElementById('tut-texto');
const btnIrTutorial = document.getElementById('btn-ir-tutorial');
const btnPularTutorial = document.getElementById('btn-pular-tutorial');
const btnDlgAutoflow = document.getElementById('btn-dlg-autoflow');
const btnTreinarEl = document.getElementById('btn-treinar');
const btnTrabalharEl = document.getElementById('btn-trabalhar');
const pilulaRotinaEl = document.getElementById('pilula-rotina');
const pilFaseEl = document.getElementById('pil-fase');
const pilEnergiaEl = document.getElementById('pil-energia');
const COOLDOWN_ROTINA_S = 15;
const cooldownAcao = { treinar: 0, trabalhar: 0 };
const ultimoSegCd = { treinar: -1, trabalhar: -1 };
let ultimoSegPilula = -1;
const painelMissoes = document.getElementById('painel-missoes');
const missoesListaEl = document.getElementById('missoes-lista');
const missoesSubEl = document.getElementById('missoes-sub');
const btnMissoesEl = document.getElementById('btn-missoes');
const badgeMissoesEl = document.getElementById('badge-missoes');
const btnFecharMissoes = document.getElementById('btn-fechar-missoes');
const btnSom = document.getElementById('btn-som');

function atualizarBotaoSom() {
  if (!btnSom) return;
  const m = estaMudo();
  btnSom.textContent = m ? '🔇' : '🔊';
  btnSom.title = m ? 'Som desligado (clicar para ligar)' : 'Som ligado (clicar para mutar)';
  btnSom.classList.toggle('ativo', !m);
}

function sincronizarMusicaContexto() {
  if (tela === 'dungeon') tocarMusica('boss');
  else if (mapa.estado.emGuerra) tocarMusica('guerra');
  else if (tela === 'quarto') tocarMusica('interior');
  else tocarMusica(mapa.estado.faseRotina || 'manha');
}

btnSom?.addEventListener('click', () => {
  desbloquearAudio();
  const m = alternarMudo();
  atualizarBotaoSom();
  if (!m) {
    sfx.clique();
    sincronizarMusicaContexto();
  }
});
atualizarBotaoSom();

window.addEventListener('reinos:dungeon', (e) => {
  const { tipo, skill, boss, escudo } = e.detail || {};
  if (tipo === 'ataque') {
    if (skill === 'corte' || skill === 'espada' || skill === 'investida') sfx.corte();
    else if (skill === 'fogo' || skill === 'explosao') sfx.bolaFogo();
    else if (skill === 'seta') sfx.esferaArcana();
    else if (skill === 'raio') sfx.raioArcano();
    else if (skill === 'area' || skill === 'terremoto') sfx.golpeArea();
    else if (skill === 'meteoro') {
      sfx.bolaFogo();
      setTimeout(() => sfx.golpeArea(), 65);
    }
  } else if (tipo === 'escudo') {
    sfx.escudo();
  } else if (tipo === 'dano_player') {
    sfx.danoPlayer(!!escudo);
  } else if (tipo === 'vitoria') {
    sfx.vitoriaBoss();
  } else if (tipo === 'derrota') {
    sfx.derrota();
  } else if (tipo === 'trocar_boss') {
    if (boss === 'aranha') sfx.bossAranha();
    else if (boss === 'aurelion' || boss === 'malakor') sfx.bossDragao();
    else sfx.bossLich();
  } else if (tipo === 'onda_limpa') {
    sfx.ondaLimpa();
  } else if (tipo === 'teia') {
    sfx.teia();
  } else if (tipo === 'veneno') {
    sfx.veneno();
  }
});

window.addEventListener('reinos:caca', () => {
  sfx.cacaMob();
});

window.addEventListener('reinos:pvp', (e) => {
  const tipo = e.detail?.tipo;
  if (tipo === 'inicio') sfx.gongoPvp();
  else if (tipo === 'vitoria') sfx.vitoriaBoss();
  else if (tipo === 'derrota') sfx.derrota();
});

window.addEventListener('reinos:rotina', (e) => {
  const { tipo } = e.detail || {};
  if (tipo === 'tick') sfx.tickRotina();
  else if (tipo === 'sem_energia') sfx.bloqueado();
});

window.addEventListener('reinos:missao', (e) => {
  if (e.detail?.tipo === 'resgate') {
    sfx.resgateMissao();
  }
});

window.addEventListener('reinos:obra', (e) => {
  const { tipo } = e.detail || {};
  if (tipo === 'concluida') sfx.monumentoPronto();
  else if (tipo === 'contribuir') sfx.contribuirObra();
});

window.addEventListener('reinos:guerra', (e) => {
  if (e.detail?.tipo === 'vitoria') {
    sfx.vitoriaGuerra();
  }
});

window.addEventListener('reinos:card', (e) => {
  if (e.detail?.tipo === 'stories') {
    sfx.fotoCard();
  }
});

// ============================================================
// CHAT RETRÔ PS1 (GLOBAL + CLÃ COM TAGS DE LEVEL E CLASSE)
// ============================================================
const boxChat = document.getElementById('box-chat');
const btnToggleChat = document.getElementById('btn-toggle-chat');
const btnMinChat = document.getElementById('btn-min-chat');
const chatTabGlobal = document.getElementById('chat-tab-global');
const chatTabCla = document.getElementById('chat-tab-cla');
const chatCanalBadge = document.getElementById('chat-canal-badge');
const chatListaEl = document.getElementById('chat-lista');
const chatForm = document.getElementById('chat-form');
const inpChat = document.getElementById('inp-chat');

let canalChat = 'global';
let chatAberto = false;
const net = criarClienteRede();
const chat = criarChat(() => ({
  ...morador.estado,
  nivel: nivelPreview ?? morador.estado.nivel,
}), {
  enviarRemoto: (msg) => net.enviarChat(msg),
});

const hudOnlineEl = document.getElementById('hud-online');
const hudOnlineNumEl = document.getElementById('hud-online-num');
const placarSolEl = document.getElementById('placar-sol');
const placarUmbEl = document.getElementById('placar-umb');

function snapshotRede() {
  return {
    ...morador.estado,
    nivel: nivelPreview ?? morador.estado.nivel,
    faseRotina: mapa.estado.faseRotina,
    pos: mapa.getPosBonecoJogador(),
  };
}

function sincronizarRede(opcoes = {}) {
  net.enviarEstado(snapshotRede(), opcoes);
}

// Ilha única centrada em (0, 0); raio = raio atual da ilha contínua
function maxCamDistMapa() {
  const raio = mapa.getRaioExpansao ? mapa.getRaioExpansao() : 46;
  const aspect = Math.max(0.5, camera.aspect || 1);
  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const distFit = Math.max(
    (raio * 1.18) / (tanHalfV * aspect),
    (raio * 1.22) / (tanHalfV * 0.85)
  );
  return Math.max(160, distFit * 1.15);
}

function maxCamPanMapa() {
  const raio = mapa.getRaioExpansao ? mapa.getRaioExpansao() : 46;
  const lim = Math.max(48, raio + 24);
  return {
    x: lim,
    zMin: -lim,
    zMax: lim,
  };
}

function atualizarPlacarTopo(st = net.status()) {
  if (!placarSolEl || !placarUmbEl) return;
  const popReinos = mapa.getPopulacaoReinos ? mapa.getPopulacaoReinos() : null;
  const popSim = mapa.getPopulacaoSimulada ? mapa.getPopulacaoSimulada() : 0;
  if (popSim > 0) {
    const solPop = popReinos ? popReinos.popSolaris : Math.ceil(popSim / 2);
    const umbPop = popReinos ? popReinos.popUmbra : Math.floor(popSim / 2);
    placarSolEl.textContent = `SOLARIS · ${solPop.toLocaleString('pt-BR')} mor.`;
    placarUmbEl.textContent = `UMBRA · ${umbPop.toLocaleString('pt-BR')} mor.`;
    return;
  }
  if (st.estado === 'online' && st.placar) {
    const lista = st.online || [];
    const solOn = lista.filter((j) => j.faccao !== 'umbra').length;
    const umbOn = lista.filter((j) => j.faccao === 'umbra').length;
    placarSolEl.textContent = `SOLARIS · ${(st.placar.solaris || 0).toLocaleString('pt-BR')} (${solOn} on)`;
    placarUmbEl.textContent = `UMBRA · ${(st.placar.umbra || 0).toLocaleString('pt-BR')} (${umbOn} on)`;
  } else {
    const e = morador.estado;
    const ptsCla = e.pontosCla || 0;
    placarSolEl.textContent = `SOLARIS · ${(e.faccao === 'solaris' ? ptsCla : 0).toLocaleString('pt-BR')}`;
    placarUmbEl.textContent = `UMBRA · ${(e.faccao === 'umbra' ? ptsCla : 0).toLocaleString('pt-BR')}`;
  }
}

function concederPontosCla(pontos, { enviarServidor = true } = {}) {
  const pts = Math.max(0, Math.round(Number(pontos) || 0));
  if (!pts) return 0;
  const total = morador.ganharPontosCla(pts);
  if (enviarServidor && net.status().estado === 'online') {
    net.enviarPontosCla({
      arroba: morador.estado.arroba,
      faccao: morador.estado.faccao,
      pontos: pts,
    });
  }
  return total;
}

function atualizarPresencaHUD(st = net.status()) {
  if (hudOnlineEl && hudOnlineNumEl) {
    hudOnlineEl.className = `hud-online ${st.estado === 'online' ? 'online' : (st.estado === 'conectando' ? 'conectando' : '')}`.trim();
    if (st.estado === 'online') {
      const n = st.onlineCount || 1;
      hudOnlineNumEl.innerHTML = `${n} <span class="hud-online-label">online</span>`;
      const nomes = (st.online || []).slice(0, 8).map((j) => j.arroba).join(', ');
      hudOnlineEl.title = nomes ? `Online agora (${n}): ${nomes}` : `${n} jogador(es) online`;
    } else if (st.estado === 'conectando') {
      hudOnlineNumEl.textContent = 'Conectando';
      hudOnlineEl.title = 'Conectando ao servidor multiplayer...';
    } else {
      hudOnlineNumEl.textContent = 'Local';
      hudOnlineEl.title = 'Modo local (offline) · Sem servidor multiplayer ativo';
    }
  }
  atualizarPlacarTopo(st);
}

hudOnlineEl?.addEventListener('click', () => {
  sfx.clique();
  const st = net.status();
  if (st.estado !== 'online') {
    toastEco('⚪ Modo local (offline) — jogando salvo no navegador');
    return;
  }
  const nomes = (st.online || []).slice(0, 6).map((j) => j.arroba).join(', ');
  const extra = (st.online?.length || 0) > 6 ? ` +${st.online.length - 6}` : '';
  toastEco(`🟢 ${st.onlineCount} online: ${nomes}${extra}`);
});

const cacheMoradoresMapa = new Map();

function atualizarCacheMoradoresRede(lista = []) {
  for (const j of lista) {
    if (!j?.arroba) continue;
    const faccao = j.faccao === 'umbra' ? 'umbra' : 'solaris';
    const lotIdx = Math.max(0, Math.trunc(Number(j.lotIdx ?? j.loteLocal ?? j.lote ?? 0) || 0));
    cacheMoradoresMapa.set(`${faccao}_${lotIdx}`, { ...j, faccao, lotIdx });
  }
}

function buscarMoradorCacheMultiplayer(faccao, lotIdx) {
  const f = faccao === 'umbra' ? 'umbra' : 'solaris';
  const idx = Math.trunc(Number(lotIdx) || 0);
  const lista = net.status().online || [];
  const onlineMatch = lista.find((j) => {
    const jf = j?.faccao === 'umbra' ? 'umbra' : 'solaris';
    const jl = Math.trunc(Number(j?.lotIdx ?? j?.loteLocal ?? j?.lote ?? -1));
    return jf === f && jl === idx;
  });
  if (onlineMatch) return onlineMatch;
  return cacheMoradoresMapa.get(`${f}_${idx}`) || null;
}

net.onEvento((ev) => {
  if (ev.tipo === 'chat' && ev.msg) {
    chat.receberRemoto(ev.msg);
    return;
  }
  if (ev.tipo === 'historico_chat') {
    if (chat.importarHistorico(ev) && chatAberto) {
      renderizarChat();
    }
    return;
  }
  if (ev.tipo === 'presenca' || ev.tipo === 'estado_jogador') {
    const listaOnline = ev.status?.online || [];
    atualizarCacheMoradoresRede(listaOnline);
    mapa.sincronizarJogadoresOnline(listaOnline, morador.estado.arroba);
    const donoSrv = ev.status?.guerra?.donoPrefeitura;
    if ((donoSrv === 'solaris' || donoSrv === 'umbra') && !mapa.estado.emGuerra && mapa.estado.prefeito !== donoSrv) {
      mapa.aplicarResultadoGuerra({
        vencedor: donoSrv,
        imposto: ev.status.guerra.imposto,
        revolta: ev.status.guerra.revolta,
      });
      atualizarHudGeral();
    }
    atualizarPresencaHUD(ev.status);
    return;
  }
  if (ev.tipo === 'placar' || ev.tipo === 'placar_estado' || ev.tipo === 'status') {
    if (ev.status?.estado === 'offline') {
      mapa.sincronizarJogadoresOnline([], morador.estado.arroba);
    }
    atualizarPresencaHUD(ev.status);
    return;
  }
  if (ev.tipo === 'guerra_resultado') {
    mapa.aplicarResultadoGuerra({
      vencedor: ev.vencedor,
      imposto: ev.guerra?.imposto,
      revolta: ev.guerra?.revolta,
    });
    atualizarHudGeral();
    mostrarResultadoGuerra({
      vencedor: ev.vencedor,
      forcaSolaris: ev.forcaSolaris,
      forcaUmbra: ev.forcaUmbra,
      placar: ev.placar,
      mvps: ev.topMvps || [],
    });
    return;
  }
  if (ev.tipo === 'boss_estado' && ev.boss) {
    if (combateDungeon.andar === 1 && combateDungeon.ondaAtual === 3) sincronizarBossRemoto(ev);
    return;
  }
  if (ev.tipo === 'boss_derrotado' && ev.boss) {
    if (combateDungeon.andar === 1 && combateDungeon.ondaAtual === 3) {
      derrotarBossDungeon(ev.skill || 'corte', ev.dano || 0, {
        matador: ev.matador,
        faccao: ev.faccao,
        semRespawnLocal: true,
      });
    }
    return;
  }
  if ((ev.tipo === 'demanda_estado' || ev.tipo === 'boas_vindas') && ev.demanda) {
    morador.setDemandaCidade(ev.demanda);
    atualizarHudGeral();
    return;
  }
  if (ev.tipo === 'obras_estado' && ev.obras) {
    const antesFac = ev.faccao ? (obrasEstado[ev.faccao] || 0) : 0;
    obrasEstado = setObrasLocal(ev.obras);
    sincronizarObrasMapa();
    if (ev.autor && ev.autor !== morador.estado.arroba && ev.faccao) {
      mapa.animarContribuicaoObra(ev.faccao);
      const meta = obrasEstado.meta || 100;
      const agora = obrasEstado[ev.faccao] || 0;
      if (antesFac < meta && agora >= meta) {
        const nomeF = ev.faccao === 'umbra' ? 'Farol Umbral' : 'Farol Solar';
        toastEco(`✨ ${ev.autor} concluiu o ${nomeF} (+15% Ouro/XP)!`);
      }
    }
    atualizarHudGeral();
  }
});
atualizarPresencaHUD();

function atualizarChatHeader() {
  const fac = morador.estado.faccao === 'umbra' ? 'umbra' : 'solaris';
  const nomeCla = fac === 'umbra' ? 'Umbra' : 'Solaris';
  if (chatTabCla) chatTabCla.textContent = `🛡 ${nomeCla}`;
  chatTabGlobal?.classList.toggle('ativo', canalChat === 'global');
  chatTabCla?.classList.toggle('ativo', canalChat === 'cla');
  if (chatCanalBadge) {
    chatCanalBadge.textContent = canalChat === 'cla' ? nomeCla.toUpperCase() : 'TODOS';
    chatCanalBadge.className = `chat-badge ${canalChat === 'cla' ? fac : ''}`;
  }
  if (inpChat) {
    inpChat.placeholder = canalChat === 'cla'
      ? `Falar no clã ${nomeCla}...`
      : 'Falar com todos...';
  }
}

function renderizarChat() {
  atualizarChatHeader();
  if (!chatListaEl) return;
  chatListaEl.textContent = '';
  const msgs = chat.listar(canalChat, morador.estado.faccao);
  for (const m of msgs) {
    const row = document.createElement('div');
    row.className = 'chat-msg';

    const tagNv = document.createElement('span');
    tagNv.className = 'tag-nv' + (m.nivel >= 10 ? ' elite' : '');
    tagNv.textContent = `NV.${m.nivel}`;

    const isGue = m.classe === 'guerreiro';
    const tagCls = document.createElement('span');
    tagCls.className = `tag-cls ${isGue ? 'guerreiro' : 'mago'}`;
    tagCls.textContent = isGue ? '⚔ GUE' : '✨ MAG';

    const arr = document.createElement('span');
    arr.className = `chat-arr ${m.faccao === 'umbra' ? 'umbra' : 'solaris'}`;
    arr.textContent = `${m.arroba}:`;

    const txt = document.createElement('span');
    txt.className = 'chat-txt';
    txt.textContent = m.texto;

    row.append(tagNv, tagCls, arr, txt);
    chatListaEl.appendChild(row);
  }
  chatListaEl.scrollTop = chatListaEl.scrollHeight;
}

function setChatAberto(aberto) {
  const mudou = !!aberto !== chatAberto;
  chatAberto = !!aberto;
  if (mudou) (chatAberto ? sfx.abrir() : sfx.fechar());
  if (chatAberto && window.innerWidth <= 720) {
    abrirOverlayMapa(null);
    if (tela === 'quarto' && painelAberto) {
      painelAberto = false;
      painelLateral?.classList.remove('aberto');
      document.getElementById('btn-toggle-painel')?.classList.remove('ativo');
    }
  }
  boxChat?.classList.toggle('aberto', chatAberto);
  btnToggleChat?.classList.toggle('ativo', chatAberto);
  if (chatAberto) renderizarChat();
}

btnToggleChat?.addEventListener('click', () => setChatAberto(!chatAberto));
btnMinChat?.addEventListener('click', () => setChatAberto(false));
[chatTabGlobal, chatTabCla].forEach((b) => {
  b?.addEventListener('click', () => {
    sfx.clique();
    canalChat = b.dataset.chatCanal === 'cla' ? 'cla' : 'global';
    renderizarChat();
  });
});
chatForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = inpChat?.value || '';
  const enviada = chat.enviar(canalChat, texto);
  if (enviada && inpChat) {
    sfx.chat();
    inpChat.value = '';
    renderizarChat();
  }
});
chat.onNovaMensagem((msg) => {
  if (!chatAberto) return;
  if (msg.canal === canalChat && (canalChat === 'global' || msg.faccao === morador.estado.faccao)) {
    renderizarChat();
  }
});

// ============================================================
// RÓTULOS HTML 2D PROJETADOS DO 3D (100% NÍTIDOS EM QUALQUER ZOOM!)
// ============================================================
const domRotulos = new Map();
const projVec = new THREE.Vector3();

function prioridadeRotulo(m) {
  if (m.id === 'boneco_jogador') return 0;
  if (m.id === 'jogador') return 1;
  if (m.id === 'npc_prefeito') return 2;
  if (m.id === 'dungeon_lich' || m.id.startsWith('obra_')) return 3;
  if (m.id === 'prefeitura') return 4;
  if (m.estilo === 'bolha_npc') return 6;
  return 5;
}

function atualizarRotulosHTML() {
  if (!rotulos3dEl) return;
  if (cineHudOculta || tela !== 'mapa') {
    rotulos3dEl.style.display = 'none';
    return;
  }
  rotulos3dEl.style.display = 'block';
  const rect = rotulos3dEl.getBoundingClientRect();
  const w = rect.width || window.innerWidth;
  const h = rect.height || window.innerHeight;
  const ehMob = w <= 720;
  const emReels = document.body.classList.contains('modo-reels');
  const hudLimpo = document.body.classList.contains('hud-limpo');
  const marTop = (emReels || hudLimpo) ? 10 : 52;
  const marBase = (emReels || hudLimpo) ? 10 : 55;
  const limiteVagaDist = ehMob ? 10.5 : 26;
  const limiteBolhaNpcDist = ehMob ? 14 : 19;

  const ativosIds = new Set();
  const visiveis = [];
  for (const m of mapa.marcadores) {
    ativosIds.add(m.id);
    let el = domRotulos.get(m.id);
    if (!el) {
      el = document.createElement('div');
      el.className = `rotulo-3d ${m.estilo}`;
      if (m.id === 'npc_prefeito') {
        el.addEventListener('click', () => abrirDialogoPrefeito('saudacao'));
      } else if (m.id === 'dungeon_lich') {
        el.addEventListener('click', () => abrirTela('dungeon'));
      } else if (m.id === 'obra_solaris' || m.id === 'obra_umbra') {
        const facObra = m.id === 'obra_umbra' ? 'umbra' : 'solaris';
        el.addEventListener('click', () => {
          sfx.clique();
          setSeguirBoneco(false);
          vooAlvo = { x: m.pos.x, y: 1.5, z: m.pos.z, dist: 14.5, pitch: 0.44 };
          abrirCardObra(facObra);
        });
      }
      rotulos3dEl.appendChild(el);
      domRotulos.set(m.id, el);
    }

    const prio = prioridadeRotulo(m);
    const ehSecundario = prio > 4;
    const ehEscolaOuFazenda = m.id.startsWith('escola_') || m.estilo === 'fazenda';
    if (
      !m.ativo
      || (camDist > 260 && m.id !== 'prefeitura')
      || (m.estilo === 'vaga' && camDist > limiteVagaDist)
      || (m.estilo === 'bolha_npc' && camDist >= limiteBolhaNpcDist)
      || (ehMob && camDist > 15 && ehEscolaOuFazenda)
      || (hudLimpo && ehSecundario)
    ) {
      el.style.display = 'none';
      continue;
    }

    projVec.copy(m.pos).project(camera);
    if (projVec.z > 1 || projVec.z < -1) {
      el.style.display = 'none';
      continue;
    }
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    if (sx < -40 || sx > w + 40 || sy < marTop || sy > h - marBase) {
      el.style.display = 'none';
      continue;
    }

    visiveis.push({ m, el, sx, sy, prio, distSq: camAlvo.distanceToSquared(m.pos) });
  }

  visiveis.sort((a, b) => (a.prio - b.prio) || (a.distSq - b.distSq));
  const limiteRotulos = ehMob ? 8 : visiveis.length;
  for (let i = 0; i < visiveis.length; i++) {
    const item = visiveis[i];
    if (i >= limiteRotulos) {
      item.el.style.display = 'none';
      continue;
    }
    if (item.el.textContent !== item.m.texto) item.el.textContent = item.m.texto;
    const cls = `rotulo-3d ${item.m.estilo}`;
    if (item.el.className !== cls) item.el.className = cls;
    item.el.style.display = item.m.estilo === 'bolha_npc' ? 'flex' : 'block';
    item.el.style.left = `${Math.round(item.sx)}px`;
    item.el.style.top = `${Math.round(item.sy)}px`;
  }

  for (const [id, el] of domRotulos.entries()) {
    if (!ativosIds.has(id)) {
      el.remove();
      domRotulos.delete(id);
    }
  }
}

// ============================================================
// DIÁLOGO RPG INTERATIVO COM O PREFEITO DA MURALHA
// ============================================================
let timerFala = null;
function falarTextoPrefeito(texto) {
  if (timerFala) clearInterval(timerFala);
  if (!dlgTexto) return;
  dlgTexto.textContent = '';
  mapa.setPrefeitoFalando(true);
  if (skinEspecialObj && skinEspecialObj.setFalando) skinEspecialObj.setFalando(true);
  let i = 0;
  let tickVoz = 0;
  timerFala = setInterval(() => {
    const trecho = texto.slice(i, i + 2);
    i += 2;
    dlgTexto.textContent = texto.slice(0, i);
    tickVoz++;
    if (tickVoz % 2 === 1 && /\S/.test(trecho)) {
      sfx.vozPrefeito();
    }
    if (i >= texto.length) {
      clearInterval(timerFala);
      timerFala = null;
      setTimeout(() => {
        mapa.setPrefeitoFalando(false);
        if (skinEspecialObj && skinEspecialObj.setFalando) skinEspecialObj.setFalando(false);
      }, 900);
    }
  }, 22);
}

const cardObra = document.getElementById('card-obra');
const obraTitEl = document.getElementById('obra-tit');
const obraSubEl = document.getElementById('obra-sub');
const obraBarFillEl = document.getElementById('obra-bar-fill');
const obraBarTxtEl = document.getElementById('obra-bar-txt');
const obraDescEl = document.getElementById('obra-desc');
const btnContribuirObra = document.getElementById('btn-contribuir-obra');
const btnFecharObra = document.getElementById('btn-fechar-obra');

let obrasEstado = getObrasLocal();
let obraSelecionada = 'solaris';

function sincronizarObrasMapa() {
  const meta = obrasEstado.meta || 100;
  mapa.atualizarObra('solaris', obrasEstado.solaris || 0, meta);
  mapa.atualizarObra('umbra', obrasEstado.umbra || 0, meta);
  if (cardObra?.classList.contains('aberto')) {
    renderizarCardObra();
  }
}

function renderizarCardObra() {
  if (!cardObra) return;
  const fac = obraSelecionada === 'umbra' ? 'umbra' : 'solaris';
  const meta = obrasEstado.meta || 100;
  const prog = Math.min(meta, Math.max(0, obrasEstado[fac] || 0));
  const pronto = prog >= meta;
  const pct = Math.min(100, Math.round((prog / meta) * 100));

  cardObra.classList.toggle('umbra', fac === 'umbra');
  if (obraTitEl) {
    obraTitEl.textContent = fac === 'umbra' ? '🏗 Farol Umbral do Porto' : '🏗 Farol Solar do Porto';
  }
  if (obraSubEl) {
    obraSubEl.textContent = pronto
      ? `✨ Monumento Concluído · ${fac === 'umbra' ? 'Cidade Umbra' : 'Cidade Solaris'}`
      : `Obra Coletiva · ${fac === 'umbra' ? 'Cidade Umbra' : 'Cidade Solaris'} (${pct}%)`;
  }
  if (obraBarFillEl) obraBarFillEl.style.width = `${pct}%`;
  if (obraBarTxtEl) obraBarTxtEl.textContent = `${prog} / ${meta} Ouro`;
  if (obraDescEl) {
    obraDescEl.textContent = pronto
      ? 'Monumento ativo! Todos do reino ganham +15% Ouro e +15% XP em treinos e trabalhos.'
      : 'Quanto mais a cidade contribuir, mais rápido o monumento fica pronto (+15% Ouro/XP pro reino!)';
  }
  if (btnContribuirObra) {
    btnContribuirObra.disabled = pronto;
    btnContribuirObra.textContent = pronto
      ? '✨ Monumento Pronto (+15% Ouro/XP)'
      : '🪙 Contribuir 5 Ouro (+10 XP · +15 Pts Clã)';
  }
}

function abrirCardObra(faccao = morador.estado.faccao) {
  obraSelecionada = faccao === 'umbra' ? 'umbra' : 'solaris';
  renderizarCardObra();
  abrirOverlayMapa('obra');
}

function contribuirObraAtual() {
  const fac = obraSelecionada === 'umbra' ? 'umbra' : 'solaris';
  const meta = obrasEstado.meta || 100;
  const progAntes = obrasEstado[fac] || 0;
  if (progAntes >= meta) {
    sfx.clique();
    toastEco('✨ Esse monumento já está concluído!');
    return;
  }
  if (!morador.gastarOuro(5)) {
    sfx.bloqueado();
    toastEco('Precisa de 5 Ouro para contribuir na obra!');
    return;
  }

  const progDepois = Math.min(meta, progAntes + 5);
  const concluidaAgora = progAntes < meta && progDepois >= meta;
  obrasEstado = setObrasLocal({ ...obrasEstado, [fac]: progDepois });
  const { subiu } = morador.ganharXP(10);
  morador.ganharPontosCla(15);

  mapa.atualizarObra(fac, progDepois, meta);
  mapa.animarContribuicaoObra(fac);
  tremer(0.22);
  pipeline.flash(fac === 'umbra' ? 0x66ffe0 : 0xffd258, concluidaAgora ? 0.55 : 0.18);

  if (net.status().estado === 'online') {
    net.enviarContribuicaoObra({ faccao: fac, valor: 5, arroba: morador.estado.arroba });
  }

  toastEco(
    concluidaAgora
      ? `✨ Monumento pronto! +15% Ouro/XP liberado para ${fac.toUpperCase()}!`
      : `🪙 +5 Ouro na obra! (+10 XP · +15 Pts Clã)`
  );
  if (subiu) {
    sincronizarBonecoMapa();
    setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 180);
  }
  atualizarHudGeral();
  renderizarCardObra();

  window.dispatchEvent(new CustomEvent('reinos:obra', {
    detail: {
      tipo: concluidaAgora ? 'concluida' : 'contribuir',
      faccao: fac,
      progresso: progDepois,
      meta,
    },
  }));
}

btnContribuirObra?.addEventListener('click', contribuirObraAtual);
btnFecharObra?.addEventListener('click', () => abrirOverlayMapa(null));

const cardGuerra = document.getElementById('card-guerra');
const guerraResTitEl = document.getElementById('guerra-res-tit');
const guerraResSubEl = document.getElementById('guerra-res-sub');
const guerraMvpsListaEl = document.getElementById('guerra-mvps-lista');
let ultimoResultadoGuerra = null;
document.getElementById('btn-fechar-guerra')?.addEventListener('click', () => abrirOverlayMapa(null));
document.getElementById('btn-card-guerra')?.addEventListener('click', () => {
  sfx.clique();
  const v = ultimoResultadoGuerra?.vencedor || (morador.estado.faccao === 'umbra' ? 'umbra' : 'solaris');
  const claVenc = v === 'umbra' ? 'UMBRA' : 'SOLARIS';
  const meuClaVenceu = morador.estado.faccao === v;
  const titulo = meuClaVenceu ? `⚔ ${claVenc} VENCEU A GUERRA!` : `⚔ GUERRA DA MURALHA · ${claVenc}`;
  const subtitulo = ultimoResultadoGuerra
    ? `Solaris ${ultimoResultadoGuerra.solPts} × ${ultimoResultadoGuerra.umbPts} Umbra`
    : 'Guerra pela Prefeitura';
  baixarCardStories(morador.estado, { titulo, subtitulo, tema: 'guerra' });
  toastEco('📸 Card 9:16 da Guerra salvo!');
});

function gerarMvpsLocais() {
  const e = morador.estado;
  const lista = [
    {
      arroba: e.arroba,
      faccao: e.faccao,
      pontosCla: e.pontosCla || 0,
      nivel: e.nivel || 1,
    },
    { arroba: '@bia.forja', faccao: 'solaris', pontosCla: 45, nivel: 7 },
    { arroba: '@kauan_umbra', faccao: 'umbra', pontosCla: 40, nivel: 6 },
    { arroba: '@leo_sol', faccao: 'solaris', pontosCla: 35, nivel: 8 },
  ];
  const porArroba = new Map();
  for (const item of lista) {
    if (!porArroba.has(item.arroba)) porArroba.set(item.arroba, item);
  }
  return Array.from(porArroba.values())
    .sort((a, b) => (b.pontosCla - a.pontosCla) || (b.nivel - a.nivel))
    .slice(0, 3);
}

function mostrarResultadoGuerra({ vencedor, forcaSolaris, forcaUmbra, placar, mvps } = {}) {
  const v = vencedor === 'umbra' ? 'umbra' : 'solaris';
  const listaMvps = Array.isArray(mvps) && mvps.length > 0 ? mvps.slice(0, 3) : gerarMvpsLocais();
  const solPts = placar?.solaris ?? forcaSolaris ?? 0;
  const umbPts = placar?.umbra ?? forcaUmbra ?? 0;
  ultimoResultadoGuerra = { vencedor: v, solPts, umbPts };

  if (cardGuerra) {
    cardGuerra.classList.toggle('umbra', v === 'umbra');
  }
  if (guerraResTitEl) {
    guerraResTitEl.textContent = v === 'umbra' ? '⚔ UMBRA TOMOU A PREFEITURA!' : '⚔ SOLARIS TOMOU A PREFEITURA!';
  }
  if (guerraResSubEl) {
    guerraResSubEl.textContent = `Placar: Solaris ${solPts} × ${umbPts} Umbra · Imposto ${mapa.estado.imposto}%`;
  }
  if (guerraMvpsListaEl) {
    guerraMvpsListaEl.textContent = '';
    const medalhas = ['🥇', '🥈', '🥉'];
    listaMvps.forEach((m, i) => {
      const row = document.createElement('div');
      row.className = `guerra-mvp-row ${m.faccao === 'umbra' ? 'umbra' : 'solaris'}`;
      const esq = document.createElement('span');
      esq.textContent = `${medalhas[i] || '•'} ${m.arroba} (Nv.${m.nivel || 1})`;
      const dir = document.createElement('span');
      dir.style.color = '#ffe9a8';
      dir.textContent = `${m.pontosCla || 0} pts`;
      row.append(esq, dir);
      guerraMvpsListaEl.appendChild(row);
    });
  }

  abrirOverlayMapa('guerra');
  window.dispatchEvent(new CustomEvent('reinos:guerra', {
    detail: { tipo: 'vitoria', vencedor: v, mvps: listaMvps },
  }));
}

function abrirOverlayMapa(qual) {
  const tinhaAberto = cardLote?.classList.contains('aberto')
    || cardObra?.classList.contains('aberto')
    || cardGuerra?.classList.contains('aberto')
    || dialogoPrefeito?.classList.contains('aberto')
    || gavetaDemo?.classList.contains('aberto')
    || painelMissoes?.classList.contains('aberto');
  if (qual && window.innerWidth <= 720 && chatAberto) {
    setChatAberto(false);
  }
  if (qual !== 'lote') cardLote?.classList.remove('aberto');
  if (qual !== 'obra') cardObra?.classList.remove('aberto');
  if (qual !== 'guerra') cardGuerra?.classList.remove('aberto');
  if (qual !== 'prefeito') fecharDialogoPrefeito();
  if (qual !== 'demo') gavetaDemo?.classList.remove('aberto');
  if (qual !== 'missoes') painelMissoes?.classList.remove('aberto');

  if (qual === 'lote') cardLote?.classList.add('aberto');
  else if (qual === 'obra') cardObra?.classList.add('aberto');
  else if (qual === 'guerra') cardGuerra?.classList.add('aberto');
  else if (qual === 'prefeito') dialogoPrefeito?.classList.add('aberto');
  else if (qual === 'demo') gavetaDemo?.classList.add('aberto');
  else if (qual === 'missoes') {
    painelMissoes?.classList.add('aberto');
    renderizarMissoes();
  }

  if (qual) sfx.abrir();
  else if (tinhaAberto) sfx.fechar();
}

function abrirDialogoPrefeito(tema = 'saudacao') {
  abrirOverlayMapa('prefeito');
  const e = mapa.estado;
  const isNeutro = e.prefeito === 'neutro';
  const claPref = e.prefeito === 'solaris' ? 'Cidade Solaris' : 'Cidade Umbra';
  const falas = {
    autoflow: `Salve, ${morador.estado.arroba}! Todo domingo a Muralha cai. Construa tua casa, treine pro teu clã e vença a Guerra!`,
    saudacao: isNeutro
      ? `Salve, ${morador.estado.arroba}! Ainda ninguém domina a Prefeitura! Ela está branca esperando o vencedor da 1ª Guerra de Domingo!`
      : `Salve, ${morador.estado.arroba}! Eu sou o Prefeito da Muralha. Hoje quem manda aqui é ${claPref}. Quer saber das leis, da Guerra ou da tua casa?`,
    guerra: `Todo domingo às 20h a Muralha Central DESABA! Solaris e Umbra marcham pro centro — quem vencer assume a Prefeitura e define os impostos da semana.`,
    imposto: `O imposto semanal está em ${e.imposto}% (sempre travado entre 5% e 20%). Quanto maior o imposto, maior a Revolta rival (+${e.revolta}% de força na Guerra!).`,
    casa: `Clica na tua casa ou em qualquer VAGA livre do teu clã! Dentro da casa tu treina na Escola, trabalha pra juntar Ouro e evolui de Cabana até Mini-Torre Nobre.`,
  };
  if (tela === 'mapa') {
    setSeguirBoneco(false);
    vooAlvo = { x: 0, y: 2.0, z: 3.85, dist: 11.5, pitch: 0.34 };
  }
  if (btnDlgAutoflow) {
    btnDlgAutoflow.style.display = tutorialPasso === 1 ? 'block' : 'none';
  }
  const textoFala = (tutorialPasso === 1 && tema === 'saudacao') ? falas.autoflow : (falas[tema] || falas.saudacao);
  falarTextoPrefeito(textoFala);
}

function fecharDialogoPrefeito() {
  if (timerFala) clearInterval(timerFala);
  dialogoPrefeito?.classList.remove('aberto');
  if (btnDlgAutoflow) btnDlgAutoflow.style.display = 'none';
  mapa.setPrefeitoFalando(false);
  if (skinEspecialObj && skinEspecialObj.setFalando) skinEspecialObj.setFalando(false);
}

function toastEco(msg) {
  const el = document.getElementById('eco-toast');
  if (el) el.textContent = msg;
}

function mostrarPopupFlutuante(texto, cor = '#66ffe0') {
  const el = document.createElement('div');
  el.className = 'popup-float';
  el.textContent = texto;
  el.style.color = cor;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

let timerDicaControle = null;
function agendarOcultarDica() {
  const dica = document.getElementById('dica-controle');
  if (!dica) return;
  dica.classList.remove('oculta');
  if (timerDicaControle) clearTimeout(timerDicaControle);
  timerDicaControle = setTimeout(() => {
    dica.classList.add('oculta');
    timerDicaControle = null;
  }, 6000);
}

function abrirAbaPainel(tab) {
  document.querySelectorAll('[data-ptab]').forEach((x) => x.classList.toggle('ativo', x.dataset.ptab === tab));
  const tabAv = document.getElementById('tab-avatar');
  const tabRot = document.getElementById('tab-rotina');
  const tabLoj = document.getElementById('tab-loja');
  tabAv?.classList.toggle('aba-ativa', tab === 'avatar');
  tabRot?.classList.toggle('aba-ativa', tab === 'rotina');
  tabLoj?.classList.toggle('aba-ativa', tab === 'loja');
}

// ============================================================
// AUTO-FLOW CINEMÁTICO EM 3 ETAPAS (BEACON + CÂMERA + FOCO)
// ============================================================
const TUTORIAL_KEY = 'reinos_tutorial_ok';
let tutorialPasso = 0; // 0 = inativo, 1..3 = etapas, 4 = concluído
let tutorialCasaConstruida = false;
let timerFimTutorial = null;
let tutorialTimerConstrucao = null;

function acharVagaLivreTutorial() {
  const vagasFac = mapa.obterVagas ? mapa.obterVagas(morador.estado.faccao) : [];
  const vagasTodas = mapa.obterVagas ? mapa.obterVagas() : [];
  const v = vagasFac[0] || vagasTodas[0];
  if (v) {
    return {
      ...v,
      loteLocal: v.lotIdx,
      numeroGlobal: v.lotIdx + 1,
      ocupado: false,
      ehJogador: false,
    };
  }
  return mapa.getLoteJogador?.() || mapa.lotes.find((l) => l.ehJogador) || mapa.lotes[0];
}

function focarObjetivoTutorial(autoAbrir = true) {
  if (tutorialPasso === 1) {
    if (tela !== 'mapa') abrirTela('mapa');
    setSeguirBoneco(false);
    mapa.setBeaconTutorial(0, 3.85, 0xffd258);
    vooAlvo = { x: 0, y: 2.0, z: 3.85, dist: 11.5, pitch: 0.34 };
    if (autoAbrir) abrirDialogoPrefeito('autoflow');
  } else if (tutorialPasso === 2) {
    if (tela !== 'mapa') abrirTela('mapa');
    setSeguirBoneco(false);
    if (!tutorialCasaConstruida) {
      const vaga = acharVagaLivreTutorial();
      if (vaga) {
        mapa.setBeaconTutorial(vaga.x, vaga.z, 0x38e8ff);
        vooAlvo = { x: vaga.x, y: 1.0, z: vaga.z, dist: 12.5, pitch: 0.46 };
        if (autoAbrir) mostrarCardLote(vaga);
      }
    } else {
      const casa = mapa.getLoteJogador?.() || mapa.lotes.find((l) => l.ehJogador);
      if (casa) {
        mapa.setBeaconTutorial(casa.x, casa.z, 0xffd258);
        vooAlvo = { x: casa.x, y: 1.0, z: casa.z, dist: 12.5, pitch: 0.46 };
        if (autoAbrir) mostrarCardLote(casa);
      }
    }
  } else if (tutorialPasso === 3) {
    if (tela !== 'quarto') abrirTela('quarto');
    painelAberto = true;
    if (window.innerWidth <= 720 && chatAberto) setChatAberto(false);
    painelLateral?.classList.add('aberto');
    document.getElementById('btn-toggle-painel')?.classList.add('ativo');
    abrirAbaPainel('rotina');
    btnTreinarEl?.classList.add('pulsa-ouro');
  }
}

function aplicarPassoTutorial(passo, { autoAbrir = false } = {}) {
  if (timerFimTutorial) {
    clearTimeout(timerFimTutorial);
    timerFimTutorial = null;
  }
  if (tutorialTimerConstrucao) {
    clearTimeout(tutorialTimerConstrucao);
    tutorialTimerConstrucao = null;
  }
  tutorialPasso = passo;
  document.body.classList.toggle('tutorial-ativo', passo >= 1 && passo <= 3);
  if (passo <= 0) {
    tutorialCasaConstruida = false;
    bannerTutorial?.classList.remove('aberto');
    btnTreinarEl?.classList.remove('pulsa-ouro');
    if (btnDlgAutoflow) btnDlgAutoflow.style.display = 'none';
    mapa.setBeaconTutorial(null);
    return;
  }

  bannerTutorial?.classList.add('aberto');
  if (btnIrTutorial) btnIrTutorial.style.display = 'inline-block';
  if (btnPularTutorial) btnPularTutorial.style.display = 'inline-block';

  if (passo === 1) {
    tutorialCasaConstruida = false;
    btnTreinarEl?.classList.remove('pulsa-ouro');
    if (tutPassoEl) tutPassoEl.textContent = '1/3';
    if (tutTextoEl) tutTextoEl.textContent = 'Prefeito chamando! Clique em "1. Ir pro meu Terreno →"';
    if (tela === 'mapa') mapa.setBeaconTutorial(0, 3.85, 0xffd258);
    else mapa.setBeaconTutorial(null);
    if (autoAbrir) focarObjetivoTutorial(true);
  } else if (passo === 2) {
    btnTreinarEl?.classList.remove('pulsa-ouro');
    if (tutPassoEl) tutPassoEl.textContent = '2/3';
    if (tutTextoEl) {
      tutTextoEl.textContent = tutorialCasaConstruida
        ? 'Casa pronta! Clique em "🚪 Entrar na Minha Casa →"'
        : 'Clique em "🔨 Construir Minha Casa aqui" na vaguinha marcada!';
    }
    if (autoAbrir) focarObjetivoTutorial(true);
    else {
      const alvo = tutorialCasaConstruida
        ? (mapa.getLoteJogador?.() || mapa.lotes.find((l) => l.ehJogador))
        : acharVagaLivreTutorial();
      if (tela === 'mapa' && alvo) mapa.setBeaconTutorial(alvo.x, alvo.z, tutorialCasaConstruida ? 0xffd258 : 0x38e8ff);
      else mapa.setBeaconTutorial(null);
    }
  } else if (passo === 3) {
    if (tutPassoEl) tutPassoEl.textContent = '3/3';
    if (tutTextoEl) tutTextoEl.textContent = 'Clique em Treinar na Escola (ou Trabalhar) pra ganhar +25 Ouro!';
    mapa.setBeaconTutorial(null);
    if (autoAbrir) focarObjetivoTutorial(true);
  }
}

function concluirTutorial() {
  if (tutorialPasso !== 3) return;
  tutorialPasso = 4;
  btnTreinarEl?.classList.remove('pulsa-ouro');
  try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch (_) {}
  morador.ganharOuro(25);
  atualizarHudGeral();
  toastEco('🎉 Pronto! Você já tá na Guerra de Domingo (+25 Ouro)');
  mapa.setBeaconTutorial(null);
  if (tutPassoEl) tutPassoEl.textContent = '✔';
  if (tutTextoEl) tutTextoEl.textContent = '🎉 Pronto! Você já tá na Guerra de Domingo (+25 Ouro)';
  if (btnIrTutorial) btnIrTutorial.style.display = 'none';
  if (btnPularTutorial) btnPularTutorial.style.display = 'none';
  bannerTutorial?.classList.add('aberto');
  timerFimTutorial = setTimeout(() => aplicarPassoTutorial(0), 3500);
}

function pularTutorial() {
  try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch (_) {}
  aplicarPassoTutorial(0);
}

function iniciarTutorialSePrimeiraVisita({ autoAbrir = true } = {}) {
  try {
    if (localStorage.getItem(TUTORIAL_KEY)) return false;
  } catch (_) {}
  if (tutorialPasso === 0) aplicarPassoTutorial(1, { autoAbrir });
  return tutorialPasso === 1;
}

function reiniciarTutorial() {
  try { localStorage.removeItem(TUTORIAL_KEY); } catch (_) {}
  abrirOverlayMapa(null);
  tutorialCasaConstruida = false;
  if (tela !== 'mapa') abrirTela('mapa');
  aplicarPassoTutorial(1, { autoAbrir: true });
}

// ============================================================
// GERENCIAMENTO DE AVATAR + SKINS ESPECIAIS + PETS 3D NO QUARTO
// ============================================================
function atualizarAvatar3D() {
  const e = morador.estado;
  const av = e.avatar;
  const nv = nivelPreview ?? (e.nivel >= 10 ? 10 : 1);
  const skinAtiva = skinPreviewTemp || av.skin;

  // Remove skin especial anterior se mudou
  if (skinEspecialObj) {
    grupoQuarto.remove(skinEspecialObj.root);
    skinEspecialObj = null;
  }
  if (petExtraObj) {
    grupoQuarto.remove(petExtraObj.root);
    petExtraObj = null;
  }

  quarto.setFaccao(e.faccao);

  const ehPrefeito = skinAtiva === 'prefeito';
  escritorioPrefeito.grupo.visible = ehPrefeito;
  quarto.grupo.visible = !ehPrefeito;

  const usaSkinEspecial = skinAtiva && skinAtiva !== 'normal';

  if (usaSkinEspecial) {
    guerreiro.root.visible = false;
    mago.root.visible = false;
    skinEspecialObj = criarSkin(skinAtiva, { faccao: e.faccao });
    if (skinEspecialObj) {
      skinEspecialObj.root.position.set(0, 0, 0.25);
      if (skinAtiva === 'esqueleto' && skinEspecialObj.setChapeu) {
        skinEspecialObj.setChapeu(e.classe === 'mago' ? 'mago' : 'guerreiro');
      }
      grupoQuarto.add(skinEspecialObj.root);
    }
  } else {
    guerreiro.root.visible = e.classe === 'guerreiro';
    mago.root.visible = e.classe === 'mago';
    guerreiro.root.position.set(0, 0, 0.25);
    mago.root.position.set(0, 0, 0.25);

    for (const p of [guerreiro, mago]) {
      p.setNivel(nv);
      p.setFaccao(e.faccao);
      p.aplicarCustom({
        sexo: av.sexo || 'M',
        pele: av.pele,
        cabeloEstilo: av.cabeloEstilo,
        barbaEstilo: av.barbaEstilo,
        cabeloCor: av.cabeloCor,
        roupaCor: av.roupaCor,
        capa: av.capa,
        aura: av.aura,
        pet: 'nenhum', // todos os 6 pets agora vêm do skins3d.js!
      });
    }
  }

  // Todos os 6 pets (Corvo, Lobo, Espírito, Dragãozinho, Crânio, Gato Mago) vêm do skins3d.js respeitando offsetPadrao.y!
  if (av.pet && av.pet !== 'nenhum') {
    petExtraObj = criarPet(av.pet, { faccao: e.faccao });
    if (petExtraObj) {
      const off = petExtraObj.offsetPadrao || { x: -0.62, y: 0, z: 0.1 };
      petExtraObj.root.position.set(off.x, off.y, 0.25 + off.z);
      grupoQuarto.add(petExtraObj.root);
    }
  }

  sincronizarBonecoMapa();
}

function sincronizarBotoesAvatar() {
  const e = morador.estado;
  const av = e.avatar;
  const marcar = (sel, val) => {
    const c = document.querySelector(sel);
    if (!c) return;
    c.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('ativo', (b.dataset.val || b.dataset.classe) === String(val));
    });
  };
  marcar('#grid-classe', e.classe);
  marcar('[data-grupo="sexo"]', av.sexo || 'M');
  marcar('#sw-pele', '0x' + av.pele.toString(16));
  marcar('#sw-cabelo', '0x' + av.cabeloCor.toString(16));
  marcar('#sw-roupa', '0x' + av.roupaCor.toString(16));
  marcar('[data-grupo="cabeloEstilo"]', av.cabeloEstilo);
  marcar('[data-grupo="barbaEstilo"]', av.barbaEstilo);
  marcar('[data-grupo="skin"]', av.skin);
  marcar('[data-grupo="capa"]', av.capa);
  marcar('[data-grupo="aura"]', av.aura);
  marcar('[data-grupo="pet"]', av.pet);
}

const ROTULO_FOCO = {
  auto: 'Auto',
  ouro: '+40% Ouro',
  xp: '+40% XP',
  dungeon: '+15% Dano',
  obra: '+Clã',
};

function atualizarPilulaRotina() {
  if (!pilulaRotinaEl) return;
  const mostrar = tela === 'mapa';
  pilulaRotinaEl.classList.toggle('oculta', !mostrar);
  if (!mostrar) return;
  const prog = mapa.getProgressoFase();
  const ROTULO_CURTO = {
    manha: '☀ Manhã',
    tarde: '🌤 Tarde',
    noite: '🌙 Noite',
  };
  if (pilFaseEl) pilFaseEl.textContent = `${ROTULO_CURTO[prog.fase] || '☀ Manhã'} · ${prog.restanteS}s`;
  if (pilEnergiaEl) {
    const e = morador.estado;
    pilEnergiaEl.textContent = `⚡ ${e.energia}/${e.energiaMax}`;
  }
}

function atualizarBotoesAcaoRotina() {
  const e = morador.estado;
  const fase = mapa.estado.faseRotina;
  const semEn = (e.energia || 0) <= 0;

  if (btnTreinarEl) {
    const cd = cooldownAcao.treinar;
    if (cd > 0) {
      const seg = Math.ceil(cd);
      const pct = Math.round(((COOLDOWN_ROTINA_S - cd) / COOLDOWN_ROTINA_S) * 100);
      btnTreinarEl.disabled = true;
      btnTreinarEl.textContent = `⏳ Treinar (${seg}s)`;
      btnTreinarEl.style.background = `linear-gradient(90deg, rgba(85,255,224,0.22) ${pct}%, #17272e ${pct}%)`;
    } else {
      btnTreinarEl.disabled = false;
      btnTreinarEl.style.background = '';
      if (semEn) {
        btnTreinarEl.textContent = '⚡ Sem Energia (Aguarde Noite)';
      } else {
        const naHora = fase === 'manha';
        const xp = naHora ? Math.round(morador.ganhoEstudo() * 1.25) : morador.ganhoEstudo();
        btnTreinarEl.textContent = naHora
          ? `☀ Treinar Agora (+${xp} XP · +25%!)`
          : `Treinar na Escola (+${xp} XP)`;
      }
    }
  }

  if (btnTrabalharEl) {
    const cd = cooldownAcao.trabalhar;
    if (cd > 0) {
      const seg = Math.ceil(cd);
      const pct = Math.round(((COOLDOWN_ROTINA_S - cd) / COOLDOWN_ROTINA_S) * 100);
      btnTrabalharEl.disabled = true;
      btnTrabalharEl.textContent = `⏳ Trabalhar (${seg}s)`;
      btnTrabalharEl.style.background = `linear-gradient(90deg, rgba(240,196,86,0.24) ${pct}%, #2b2113 ${pct}%)`;
    } else {
      btnTrabalharEl.disabled = false;
      btnTrabalharEl.style.background = '';
      if (semEn) {
        btnTrabalharEl.textContent = '⚡ Sem Energia (Aguarde Noite)';
      } else {
        const naHora = fase === 'tarde';
        const ouro = naHora ? Math.round(morador.ganhoTrabalho() * 1.25) : morador.ganhoTrabalho();
        btnTrabalharEl.textContent = naHora
          ? `🌤 Trabalhar Agora (+${ouro} Ouro · +25%!)`
          : `Trabalhar Agora (+${ouro} Ouro)`;
      }
    }
  }
}

function atualizarHudGeral() {
  const e = morador.estado;
  const me = mapa.estado;
  const bonusNv = morador.getBonusNivel();
  const st = document.getElementById('topo-status');
  const sub = document.getElementById('topo-sub');
  const infoInfra = mapa.getNivelInfra ? mapa.getNivelInfra() : { nvPrefeitura: 1, tituloPrefeitura: 'Vila Fundadora' };
  const nvPref = infoInfra.nvPrefeitura || 1;
  const titPref = String(infoInfra.tituloPrefeitura || 'Vila Fundadora').toUpperCase();
  const prefNivelTxt = nvPref > 1 ? `PREFEITURA NV.${nvPref} · ${titPref}` : `PREFEITURA NV.${nvPref}`;
  const prefNome = me.prefeito === 'neutro'
    ? 'NEUTRA'
    : (me.prefeito === 'solaris' ? 'SOLARIS' : 'UMBRA');
  if (st) {
    st.textContent = me.emGuerra
      ? '⚔ A MURALHA CAIU! GUERRA PELA PREFEITURA!'
      : `${prefNivelTxt} · ${prefNome} · IMP ${me.imposto}% · REV +${me.revolta}%`;
  }
  const ROTULO_FASE = {
    manha: '☀ MANHÃ · ESCOLA',
    tarde: '🌤 TARDE · TRABALHO',
    noite: '🌙 NOITE · EM CASA',
  };
  const faseTxt = ROTULO_FASE[me.faseRotina] || ROTULO_FASE.manha;
  const casaNumJogador = (Number(e.lotIdx ?? e.loteLocal) || 0) + 1;
  if (sub) {
    sub.textContent = tela === 'mapa'
      ? `${faseTxt} · ${e.arroba} (${e.faccao.toUpperCase()} · Casa #${casaNumJogador})`
      : `${e.arroba} · ${e.faccao.toUpperCase()} · Nv.${e.nivel} · ${e.ouro} Ouro`;
  }

  atualizarPlacarTopo();

  // Aba Rotina
  const elArr = document.getElementById('eco-arroba');
  const elCla = document.getElementById('eco-cla');
  const elNv = document.getElementById('eco-nivel');
  const elXpTxt = document.getElementById('eco-xp-txt');
  const elXpFill = document.getElementById('eco-xp-fill');
  const elEnergia = document.getElementById('eco-energia');
  const elEnFill = document.getElementById('eco-en-fill');
  const elBonusNv = document.getElementById('eco-bonus-nv');
  const elFocoBadge = document.getElementById('eco-foco-badge');
  const elOuro = document.getElementById('eco-ouro');
  const elCasa = document.getElementById('eco-casa-nome');
  const elEstNv = document.getElementById('eco-est-nv');
  const elOfiNv = document.getElementById('eco-ofi-nv');

  if (elArr) elArr.textContent = e.arroba;
  if (elCla) elCla.textContent = e.faccao.toUpperCase();
  if (elNv) elNv.textContent = `NV. ${e.nivel}`;
  if (elXpTxt) elXpTxt.textContent = e.nivel >= 10 ? '(MAX ELITE)' : `(${e.xp}/${e.xpProx} XP)`;
  if (elXpFill) elXpFill.style.width = `${Math.min(100, Math.round((e.xp / Math.max(1, e.xpProx)) * 100))}%`;
  if (elEnergia) elEnergia.textContent = `⚡ ${e.energia}/${e.energiaMax}`;
  if (elEnFill) elEnFill.style.width = `${Math.min(100, Math.round((e.energia / Math.max(1, e.energiaMax)) * 100))}%`;
  if (elBonusNv) {
    const partes = [];
    if (bonusNv.ouroXp > 1) partes.push(`+${Math.round((bonusNv.ouroXp - 1) * 100)}% Ouro/XP`);
    if (bonusNv.dano > 1) partes.push(`+${Math.round((bonusNv.dano - 1) * 100)}% Dano`);
    elBonusNv.textContent = partes.length ? partes.join(' · ') : 'Nv.2: +10% Ouro/XP';
  }
  if (elFocoBadge) elFocoBadge.textContent = ROTULO_FOCO[e.foco] || 'Auto';
  document.querySelectorAll('#grid-foco [data-foco]').forEach((b) => {
    b.classList.toggle('ativo', b.dataset.foco === (e.foco || 'auto'));
  });
  if (elOuro) elOuro.textContent = String(e.ouro);
  if (elCasa) elCasa.textContent = NOMES_CASAS[Math.min(2, e.nivelCasa - 1)];
  if (elEstNv) elEstNv.textContent = `Nv.${e.nivelEstudo}`;
  if (elOfiNv) elOfiNv.textContent = `Oficina Nv.${e.nivelOficina}`;

  const bUpE = document.getElementById('btn-up-estudo');
  const bUpO = document.getElementById('btn-up-oficina');
  const bUpC = document.getElementById('btn-up-casa');
  const bPin = document.getElementById('btn-pin');

  if (bUpE) bUpE.textContent = `Melhorar Estudo (${morador.custoEstudo()} Ouro)`;
  if (bUpO) bUpO.textContent = `Melhorar Oficina (${morador.custoOficina()} Ouro)`;
  if (bUpC) {
    const reqNv = morador.nivelRequisitoCasa();
    if (e.nivelCasa >= 3) {
      bUpC.textContent = '🏠 Casa no Nível Máximo (Torre!)';
    } else if (e.nivel < reqNv) {
      bUpC.textContent = `🏠 Casa Nv.${e.nivelCasa + 1} (Exige Nv.${reqNv} · ${morador.custoCasa()} Ouro)`;
    } else {
      bUpC.textContent = `🏠 Evoluir Casa (${morador.custoCasa()} Ouro)`;
    }
  }
  if (bPin) bPin.textContent = e.pin ? `🔒 @ Protegido (PIN ${e.pin})` : '🔒 Travar @ com PIN';
  atualizarBotoesAcaoRotina();
  atualizarPilulaRotina();

  const elDemanda = document.getElementById('demanda-banner');
  if (elDemanda) {
    elDemanda.textContent = `📈 Em alta: ${morador.getDestaqueDemanda(e.faccao)}`;
  }

  const lista = document.getElementById('lista-trabalhos');
  if (lista) {
    lista.innerHTML = '';
    const nivelCidadeDaFaccao = e.faccao === 'umbra'
      ? (infoInfra.nvUmbra || infoInfra.nvPrefeitura || 1)
      : (infoInfra.nvSolaris || infoInfra.nvPrefeitura || 1);
    const multObra = morador.temBonusObra() ? 1.15 : 1.0;
    for (const t of EMPREGOS) {
      const reqCidade = Number(t.nivelCidadeMin) || 1;
      const bloqueado = nivelCidadeDaFaccao < reqCidade;
      const mult = morador.getMultiplicadorEmprego(t.id, e.faccao);
      const b = document.createElement('button');
      b.className = 'trab-btn' + (t.id === e.trabalho && !bloqueado ? ' ativo' : '') + (bloqueado ? ' bloqueado' : '');
      b.disabled = bloqueado;
      const g = Math.round(t.ouroBase * (1 + (e.nivelOficina - 1) * 0.5) * bonusNv.ouroXp * multObra * mult);
      let badgeHtml = '';
      if (mult > 1.05) {
        badgeHtml = `<span class="dem-badge alta">+${Math.round((mult - 1) * 100)}%</span>`;
      } else if (mult < 0.95) {
        badgeHtml = `<span class="dem-badge baixa">-${Math.round((1 - mult) * 100)}%</span>`;
      }
      const dirHtml = bloqueado
        ? `<span class="trab-lock">🔒 Nv.${reqCidade}</span>`
        : `<span style="color:#e8c97e;">+${g}</span>`;
      b.innerHTML = `<span>${t.nome}</span><span class="trab-meta">${badgeHtml}${dirHtml}</span>`;
      if (!bloqueado) {
        b.addEventListener('click', () => {
          morador.setTrabalho(t.id);
          toastEco(`Trabalho: ${t.nome}`);
          sincronizarBonecoMapa();
          atualizarHudGeral();
        });
      }
      lista.appendChild(b);
    }
  }

  const forjaNv = Math.max(0, Math.min(10, Math.floor(Number(e.forjaNivel) || 0)));
  const elForjaNv = document.getElementById('forja-nivel-badge');
  const elForjaBonus = document.getElementById('forja-bonus-txt');
  const btnForjar = document.getElementById('btn-forjar-arma');
  if (elForjaNv) elForjaNv.textContent = `Arma +${forjaNv}`;
  if (elForjaBonus) {
    const pctAtual = forjaNv * 12;
    elForjaBonus.textContent = forjaNv >= 10
      ? `+${pctAtual}% Dano na Dungeon · Forja Máxima!`
      : `+${pctAtual}% Dano na Dungeon`;
  }
  if (btnForjar) {
    if (forjaNv >= 10) {
      btnForjar.textContent = '✨ MAX +10';
      btnForjar.disabled = true;
    } else {
      const custoF = morador.custoForja(forjaNv);
      btnForjar.textContent = `⚒ Forjar +${forjaNv + 1} (-${custoF} Ouro · +12% Dano)`;
      btnForjar.disabled = false;
    }
  }
  renderizarChat();
  atualizarBadgeMissoes();
}

// ============================================================
// CARD DE LOTE / VAGUINHA + VOO DE CÂMERA + TRANSIÇÃO QUARTO/MAPA
// ============================================================
function resolverDadosCasaMapa(lote) {
  if (!lote) return null;
  const faccao = lote.faccao === 'umbra' ? 'umbra' : 'solaris';
  const lotIdx = Math.max(0, Math.trunc(Number(lote.lotIdx ?? lote.loteLocal ?? 0) || 0));
  const lotIdxJogador = Math.max(0, Math.trunc(Number(morador.estado.lotIdx ?? morador.estado.loteLocal ?? 0) || 0));
  const ehJog = faccao === morador.estado.faccao && lotIdx === lotIdxJogador;

  if (ehJog) {
    return {
      ...lote,
      faccao,
      lotIdx,
      loteLocal: lotIdx,
      numeroGlobal: lotIdx + 1,
      ocupado: true,
      ehJogador: true,
      dono: morador.estado.arroba,
      nivel: morador.estado.nivel || 1,
      classe: morador.estado.classe || 'mago',
      nivelCasa: morador.estado.nivelCasa || 1,
    };
  }

  if (!lote.ocupado) {
    return {
      ...lote,
      faccao,
      lotIdx,
      loteLocal: lotIdx,
      numeroGlobal: lotIdx + 1,
      ocupado: false,
      ehJogador: false,
      dono: null,
    };
  }

  const realMp = buscarMoradorCacheMultiplayer(faccao, lotIdx);
  if (realMp) {
    return {
      ...lote,
      faccao,
      lotIdx,
      loteLocal: lotIdx,
      numeroGlobal: lotIdx + 1,
      ocupado: true,
      ehJogador: false,
      dono: realMp.arroba,
      nivel: realMp.nivel || 1,
      classe: realMp.classe === 'guerreiro' ? 'guerreiro' : 'mago',
      nivelCasa: realMp.nivelCasa || realMp.casaNivel || lote.nivelCasa || 1,
    };
  }

  const det = dadosMoradorDeterministico(faccao, lotIdx);
  return {
    ...lote,
    faccao,
    lotIdx,
    loteLocal: lotIdx,
    numeroGlobal: lotIdx + 1,
    ocupado: true,
    ehJogador: false,
    dono: lote.dono || det.arroba,
    nivel: lote.nivel || det.nivel,
    classe: lote.classe || det.classe,
    nivelCasa: lote.nivelCasa || det.nivelCasa || 1,
  };
}

function mostrarCardLote(loteBruto) {
  if (!cardLote || !loteBruto) return;
  const lote = resolverDadosCasaMapa(loteBruto);
  const tit = document.getElementById('lote-tit');
  const sub = document.getElementById('lote-sub');
  const btns = document.getElementById('lote-btns');
  const faccaoTag = lote.faccao === 'umbra' ? 'UMBRA' : 'SOLARIS';
  const claNome = lote.faccao === 'umbra' ? 'Cidade Umbra' : 'Cidade Solaris';
  const casaNum = lote.lotIdx + 1;
  btns.innerHTML = '';

  if (lote.ehJogador) {
    const casaNome = NOMES_CASAS[Math.min(2, Math.max(0, (lote.nivelCasa || 1) - 1))];
    const classeNome = lote.classe === 'guerreiro' ? 'Guerreiro' : 'Mago';
    tit.textContent = `${lote.dono} · Casa #${casaNum}`;
    sub.textContent = `${faccaoTag} · Nv.${lote.nivel} ${classeNome} · ${casaNome} (Sua Casa)`;

    const bEntrar = document.createElement('button');
    bEntrar.className = tutorialPasso === 2 ? 'ouro pulsa-ouro' : 'ouro';
    bEntrar.textContent = tutorialPasso === 2 ? '🚪 Entrar na Minha Casa →' : '🚪 Entrar na Minha Casa';
    bEntrar.addEventListener('click', () => abrirTela('quarto'));

    const bCart = document.createElement('button');
    bCart.textContent = '🪪 Carteira';
    bCart.addEventListener('click', abrirModalCarteira);

    const bFechar = document.createElement('button');
    bFechar.textContent = 'Fechar';
    bFechar.addEventListener('click', () => abrirOverlayMapa(null));

    btns.append(bEntrar, bCart, bFechar);
  } else if (!lote.ocupado) {
    tit.textContent = `Vaga Livre #${casaNum}`;
    sub.textContent = `Terreno disponível em ${faccaoTag} (${claNome}) · Pronto pra reivindicar`;

    if (lote.faccao === morador.estado.faccao) {
      const bMover = document.createElement('button');
      bMover.className = tutorialPasso === 2 ? 'acao pulsa-ouro' : 'acao';
      bMover.textContent = tutorialPasso === 2 ? '🔨 Construir Minha Casa aqui' : '🔨 Construir / Mover Minha Casa pra cá';
      bMover.addEventListener('click', () => {
        setSeguirBoneco(false);
        morador.setLoteLocal(lote.lotIdx);
        const res = focarLoteSincronizado(morador.estado.faccao, true);
        sincronizarBonecoMapa();
        atualizarHudGeral();
        if (res) {
          vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 16.0, pitch: 0.46 };
          if (tutorialPasso === 2) {
            tutorialCasaConstruida = true;
            if (tutTextoEl) tutTextoEl.textContent = 'Casa subindo! Clique em "🚪 Entrar na Minha Casa →"';
            mapa.setBeaconTutorial(res.x, res.z, 0xffd258);
            abrirOverlayMapa(null);
            if (tutorialTimerConstrucao) clearTimeout(tutorialTimerConstrucao);
            tutorialTimerConstrucao = setTimeout(() => {
              tutorialTimerConstrucao = null;
              if (tutorialPasso === 2 && tela === 'mapa') mostrarCardLote(res.lote);
            }, 850);
          } else {
            mostrarCardLote(res.lote);
          }
        }
      });
      btns.appendChild(bMover);
    } else {
      const bMinhaCasa = document.createElement('button');
      bMinhaCasa.className = 'ouro';
      bMinhaCasa.textContent = '🏠 Ir pra Minha Casa';
      bMinhaCasa.addEventListener('click', () => {
        setSeguirBoneco(false);
        const res = focarLoteSincronizado(morador.estado.faccao, false);
        if (res) {
          vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 16.0, pitch: 0.46 };
          mostrarCardLote(res.lote);
        }
      });
      btns.appendChild(bMinhaCasa);
    }
    const bFechar = document.createElement('button');
    bFechar.textContent = 'Fechar';
    bFechar.addEventListener('click', () => abrirOverlayMapa(null));
    btns.appendChild(bFechar);
  } else {
    const casaNome = NOMES_CASAS[Math.min(2, Math.max(0, (lote.nivelCasa || 1) - 1))];
    const classeNome = lote.classe === 'guerreiro' ? 'Guerreiro' : 'Mago';
    tit.textContent = `${lote.dono} · Casa #${casaNum}`;
    sub.textContent = `${faccaoTag} · Nv.${lote.nivel || 1} ${classeNome} · ${casaNome}`;
    const bFechar = document.createElement('button');
    bFechar.textContent = 'Fechar';
    bFechar.addEventListener('click', () => abrirOverlayMapa(null));
    btns.appendChild(bFechar);
  }

  abrirOverlayMapa('lote');
}

function executarTreinoEscola() {
  if (cooldownAcao.treinar > 0) return;
  const naHoraCerta = mapa.estado.faseRotina === 'manha';
  const res = morador.treinar({ naHoraCerta });
  if (!res.ok) {
    toastEco(res.msg);
    mostrarPopupFlutuante('⚡ Sem Energia!', '#ff7a7a');
    window.dispatchEvent(new CustomEvent('reinos:rotina', {
      detail: { tipo: 'sem_energia', fase: mapa.estado.faseRotina, res },
    }));
    atualizarHudGeral();
    return;
  }

  cooldownAcao.treinar = COOLDOWN_ROTINA_S;
  ultimoSegCd.treinar = COOLDOWN_ROTINA_S;
  const { xpGanho, subiu, bonusTiming } = res;
  sfx.xp();
  if (tela === 'quarto') {
    acaoAvatar();
  }
  if (subiu && morador.estado.nivel >= 10) {
    sfx.levelUp();
    nivelPreview = null;
    atualizarAvatar3D();
    sincronizarBonecoMapa();
    toastEco('🔥 NÍVEL 10 ELITE DESBLOQUEADO!');
    mostrarPopupFlutuante('⬆ NÍVEL 10 ELITE!', '#ffe9a8');
    vfxAtual().colunaNivel(posEfeito());
    pipeline.flash(0xffd870, 0.7);
    ondaEm({ ...posEfeito(), y: 1.0 }, 1.0);
    tremer(0.5);
  } else {
    if (subiu) sincronizarBonecoMapa();
    const extraTiming = bonusTiming ? ' (+25% Manhã!)' : '';
    toastEco(subiu ? `⬆ Subiu para o Nível ${morador.estado.nivel}!` : `+${xpGanho} XP na Escola${extraTiming}!`);
    mostrarPopupFlutuante(`+${xpGanho} XP${bonusTiming ? ' ★' : ''}`, '#66ffe0');
    vfxAtual().brilhoXP(posEfeito());
    ondaEm({ ...posEfeito(), y: 0.8 }, 0.35);
    pipeline.flash(0x66ffe0, 0.12);
    if (subiu) {
      sfx.levelUp();
      vfxAtual().colunaNivel(posEfeito());
      pipeline.flash(0xffd870, 0.5);
      tremer(0.35);
      setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 180);
    }
  }
  missoes.registrarProgresso('treinar', 1);
  atualizarHudGeral();
  concluirTutorial();
}

function executarTrabalhoFazenda() {
  if (cooldownAcao.trabalhar > 0) return;
  const naHoraCerta = mapa.estado.faseRotina === 'tarde';
  const res = morador.trabalhar({ naHoraCerta });
  if (!res.ok) {
    toastEco(res.msg);
    mostrarPopupFlutuante('⚡ Sem Energia!', '#ff7a7a');
    window.dispatchEvent(new CustomEvent('reinos:rotina', {
      detail: { tipo: 'sem_energia', fase: mapa.estado.faseRotina, res },
    }));
    atualizarHudGeral();
    return;
  }

  cooldownAcao.trabalhar = COOLDOWN_ROTINA_S;
  ultimoSegCd.trabalhar = COOLDOWN_ROTINA_S;
  const { ganho, bonusTiming } = res;
  sfx.moeda();
  const extraTiming = bonusTiming ? ' (+25% Tarde!)' : '';
  toastEco(`+${ganho} Ouro guardado no cofre${extraTiming}!`);
  mostrarPopupFlutuante(`+${ganho} Ouro${bonusTiming ? ' ★' : ''}`, '#f0c456');
  vfxAtual().moedas(posEfeito());
  pipeline.flash(0xffc040, 0.12);
  tremer(0.12);
  if (net.status().estado === 'online') {
    net.enviarTrabalhoFeito({
      faccao: morador.estado.faccao,
      trabalho: res.trabalho,
      recurso: res.recurso,
      ouro: ganho,
    });
  }
  missoes.registrarProgresso('trabalhar', 1);
  atualizarHudGeral();
  concluirTutorial();
}

// ============================================================
// MISSÕES DIÁRIAS (GRIMÓRIO + BADGE + RESGATE)
// ============================================================
function atualizarBadgeMissoes() {
  const prontas = missoes.contarProntas();
  if (badgeMissoesEl) {
    badgeMissoesEl.textContent = String(prontas);
    badgeMissoesEl.style.display = prontas > 0 ? 'inline-flex' : 'none';
  }
  btnMissoesEl?.classList.toggle('pulsa-ouro', prontas > 0);
}

function irParaMissao(id) {
  abrirOverlayMapa(null);
  if (id === 'boss') {
    abrirTela('dungeon');
    return;
  }
  if (tela !== 'quarto') abrirTela('quarto');
  painelAberto = true;
  if (window.innerWidth <= 720 && chatAberto) setChatAberto(false);
  painelLateral?.classList.add('aberto');
  document.getElementById('btn-toggle-painel')?.classList.add('ativo');
  abrirAbaPainel('rotina');
  const alvoId = id === 'treinar' ? 'btn-treinar' : 'btn-trabalhar';
  const alvoBtn = document.getElementById(alvoId);
  if (alvoBtn) {
    alvoBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    alvoBtn.classList.add('pulsa-ouro');
    setTimeout(() => {
      if (!(id === 'treinar' && tutorialPasso === 3)) alvoBtn.classList.remove('pulsa-ouro');
    }, 2400);
  }
}

function renderizarMissoes() {
  atualizarBadgeMissoes();
  if (!missoesListaEl) return;
  const lista = missoes.listar();
  const concluidas = lista.filter((m) => m.resgatada).length;
  if (missoesSubEl) {
    missoesSubEl.textContent = `${missoes.data} · ${concluidas}/${lista.length} resgatadas`;
  }
  missoesListaEl.textContent = '';

  for (const m of lista) {
    const card = document.createElement('div');
    card.className = `missao-card${m.pronta ? ' pronta' : ''}${m.resgatada ? ' concluida' : ''}`;

    const topo = document.createElement('div');
    topo.className = 'missao-topo';
    const nome = document.createElement('span');
    nome.className = 'missao-nome';
    nome.textContent = m.titulo;
    const rec = document.createElement('span');
    rec.className = 'missao-rec';
    rec.textContent = `+${m.ouro} Ouro · +${m.xp} XP`;
    topo.append(nome, rec);

    const rodape = document.createElement('div');
    rodape.className = 'missao-rodape';

    const progWrap = document.createElement('div');
    progWrap.className = 'missao-prog-wrap';
    const progBar = document.createElement('div');
    progBar.className = 'missao-prog-bar';
    const progFill = document.createElement('div');
    progFill.className = 'missao-prog-fill';
    progFill.style.width = `${Math.min(100, Math.round((m.progresso / Math.max(1, m.meta)) * 100))}%`;
    progBar.appendChild(progFill);

    const progTxt = document.createElement('span');
    progTxt.className = 'missao-prog-txt';
    progTxt.textContent = `${m.progresso}/${m.meta}`;
    progWrap.append(progBar, progTxt);
    rodape.appendChild(progWrap);

    if (m.resgatada) {
      const ok = document.createElement('span');
      ok.className = 'missao-ok';
      ok.textContent = '✓ Concluída';
      rodape.appendChild(ok);
    } else if (m.pronta) {
      const btnResgatar = document.createElement('button');
      btnResgatar.className = 'ouro pulsa-ouro missao-acao';
      btnResgatar.textContent = 'Resgatar';
      btnResgatar.addEventListener('click', () => {
        missoes.resgatar(m.id);
        renderizarMissoes();
      });
      rodape.appendChild(btnResgatar);
    } else {
      const btnIr = document.createElement('button');
      btnIr.className = 'acao missao-acao';
      btnIr.textContent = 'Ir';
      btnIr.addEventListener('click', () => irParaMissao(m.id));
      rodape.appendChild(btnIr);
    }

    card.append(topo, rodape);
    missoesListaEl.appendChild(card);
  }
}

const missoes = criarMissoesDiarias({
  onMudanca(_lista, ev) {
    atualizarBadgeMissoes();
    if (painelMissoes?.classList.contains('aberto')) renderizarMissoes();
    if (ev?.completouAgora && ev.cfg) {
      toastEco(`📜 Missão pronta: ${ev.cfg.titulo}!`);
      setTimeout(() => {
        mostrarPopupFlutuante(`📜 Missão pronta: ${ev.cfg.titulo}!`, '#ffe9a8');
      }, 260);
    }
  },
  onResgate({ ouro, xp }) {
    morador.ganharOuro(ouro);
    const { subiu } = morador.ganharXP(xp);
    toastEco(`📜 Recompensa resgatada: +${ouro} Ouro · +${xp} XP!`);
    mostrarPopupFlutuante(`+${ouro} Ouro · +${xp} XP`, '#ffe9a8');
    if (tela !== 'dungeon') {
      vfxAtual().brilhoXP(posEfeito());
      vfxAtual().moedas(posEfeito());
    }
    pipeline.flash(0xffd870, 0.25);
    if (subiu) {
      atualizarAvatar3D();
      sincronizarBonecoMapa();
      setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 240);
    }
    atualizarHudGeral();
  },
});

function mostrarCardEscola(hit) {
  if (!cardLote) return;
  const tit = document.getElementById('lote-tit');
  const sub = document.getElementById('lote-sub');
  const btns = document.getElementById('lote-btns');
  const claNome = hit.faccao === 'solaris' ? 'Cidade Solaris' : 'Cidade Umbra';
  btns.innerHTML = '';

  const bTreinar = document.createElement('button');
  bTreinar.className = 'acao';
  const atualizarTexto = () => {
    tit.textContent = 'ESCOLA · TREINO';
    sub.textContent = `${claNome} · Estudo Nv.${morador.estado.nivelEstudo} (+${morador.ganhoEstudo()} XP)`;
    bTreinar.textContent = `⚔ Treinar Agora (+${morador.ganhoEstudo()} XP)`;
  };
  bTreinar.addEventListener('click', () => {
    executarTreinoEscola();
    atualizarTexto();
  });

  const bFechar = document.createElement('button');
  bFechar.textContent = 'Fechar';
  bFechar.addEventListener('click', () => abrirOverlayMapa(null));

  atualizarTexto();
  btns.append(bTreinar, bFechar);
  abrirOverlayMapa('lote');
}

function mostrarCardFazenda(hit) {
  if (!cardLote) return;
  const tit = document.getElementById('lote-tit');
  const sub = document.getElementById('lote-sub');
  const btns = document.getElementById('lote-btns');
  const claNome = hit.faccao === 'solaris' ? 'Cidade Solaris' : 'Cidade Umbra';
  btns.innerHTML = '';

  const bTrab = document.createElement('button');
  bTrab.className = 'ouro';
  const atualizarTexto = () => {
    tit.textContent = 'FAZENDA · TRABALHO';
    sub.textContent = `${claNome} · Oficina Nv.${morador.estado.nivelOficina} (+${morador.ganhoTrabalho()} Ouro)`;
    bTrab.textContent = `💰 Trabalhar Agora (+${morador.ganhoTrabalho()} Ouro)`;
  };
  bTrab.addEventListener('click', () => {
    executarTrabalhoFazenda();
    atualizarTexto();
  });

  const bFechar = document.createElement('button');
  bFechar.textContent = 'Fechar';
  bFechar.addEventListener('click', () => abrirOverlayMapa(null));

  atualizarTexto();
  btns.append(bTrab, bFechar);
  abrirOverlayMapa('lote');
}

// ============================================================
// DUNGEON · COMBATE (ANDAR 1: LICH · ANDAR 2: RAINHA ARANHA)
// ============================================================
const DUNGEON_TEMPO_MAX = 90;
const ARENA_PLAYER_RAIO = 7.2;
const TELEGRAFO_DUR = 0.85;

const BOSSES_DUNGEON = {
  1: {
    andar: 1,
    id: 'lich',
    nome: '👑 LICH REI DA FENDA',
    nomeCurto: 'Lich Rei',
    hpMax: 2200,
    ouro: 150,
    xp: 80,
    pontos: 50,
    corFlash: 0x9a5cff,
    escalaBase: 1,
    voador: false,
  },
  2: {
    andar: 2,
    id: 'aranha',
    nome: '🕷 RAINHA TECELÃ DO ABISMO',
    nomeCurto: 'Rainha Aranha',
    hpMax: 4800,
    ouro: 320,
    xp: 160,
    pontos: 120,
    corFlash: 0xd855ff,
    escalaBase: 1,
    voador: false,
  },
  3: {
    andar: 3,
    id: 'aurelion',
    nome: '🔥 AURELION · SERAFIM DA BRASA',
    nomeCurto: 'Aurelion',
    hpMax: 3500,
    ouro: 250,
    xp: 120,
    pontos: 100,
    corFlash: 0xffa838,
    escalaBase: 0.82,
    voador: true,
  },
  4: {
    andar: 4,
    id: 'malakor',
    nome: '🌌 MALAKOR · WYRM DO ABISMO',
    nomeCurto: 'Malakor',
    hpMax: 3500,
    ouro: 250,
    xp: 120,
    pontos: 100,
    corFlash: 0x38ffe8,
    escalaBase: 0.82,
    voador: true,
  },
};

const KITS_DUNGEON = {
  guerreiro: [
    { id: 'espada', desk: '⚔ Espada', mob: '⚔ Esp.', cd: 1.0, min: 48, max: 62, crit: 0.20 },
    { id: 'investida', desk: '⚡ Investida', mob: '⚡ Inv.', cd: 3.5, min: 95, max: 115, crit: 0.45 },
    { id: 'escudo', desk: '🛡 Escudo', mob: '🛡 Esc.', cd: 6.0, min: 0, max: 0, crit: 0, buff: true },
    { id: 'terremoto', desk: '💥 Terremoto', mob: '💥 Terr.', cd: 8.0, min: 165, max: 195, crit: 0.30 },
  ],
  mago: [
    { id: 'seta', desk: '✨ Seta', mob: '✨ Seta', cd: 1.1, min: 46, max: 58, crit: 0.20 },
    { id: 'explosao', desk: '🔥 Explosão', mob: '🔥 Expl.', cd: 3.0, min: 100, max: 120, crit: 0.25 },
    { id: 'raio', desk: '⚡ Raio', mob: '⚡ Raio', cd: 4.5, min: 128, max: 152, crit: 0.65 },
    { id: 'meteoro', desk: '☄ Meteoro', mob: '☄ Met.', cd: 8.5, min: 190, max: 220, crit: 0.35 },
  ],
};

function getPlayerHpMax() {
  return 200 + (Number(morador.estado.nivel) || 1) * 40;
}

function getClasseDungeon() {
  return morador.estado.classe === 'guerreiro' ? 'guerreiro' : 'mago';
}

function getKitDungeon() {
  return KITS_DUNGEON[getClasseDungeon()];
}

function getSkillCfg(skillId) {
  return getKitDungeon().find((s) => s.id === skillId) || KITS_DUNGEON.guerreiro.find((s) => s.id === skillId) || KITS_DUNGEON.mago.find((s) => s.id === skillId);
}

const combateDungeon = {
  andar: 1,
  ondaAtual: 1,
  hp: 450,
  hpMax: 450,
  playerHp: getPlayerHpMax(),
  playerHpMax: getPlayerHpMax(),
  playerVivo: true,
  vivo: true,
  tempoRestante: DUNGEON_TEMPO_MAX,
  escudoT: 0,
  lentoT: 0,
  atordoadoT: 0,
  dashT: 0,
  dashDir: new THREE.Vector3(),
  flashDanoT: 0,
  cdContraAtaque: 3.0,
  poisonTickT: 0.45,
  timerRespawn: null,
  timerDerrota: null,
  cooldowns: {},
  telegrafos: [],
  pocasVeneno: [],
};

function getBossCfg() {
  return BOSSES_DUNGEON[combateDungeon.andar] || BOSSES_DUNGEON[1];
}

function getBossAtivoObj() {
  if (combateDungeon.andar === 2) return bossAranha;
  if (combateDungeon.andar === 3) return bossAurelion;
  if (combateDungeon.andar === 4) return bossMalakor;
  return bossLich;
}

function limparMobsOndaDungeon() {
  for (const m of mobsOndaAtivos) {
    grupoOndaMobs.remove(m.obj.root);
  }
  mobsOndaAtivos = [];
}

function getAlvoDungeonPos() {
  if (combateDungeon.ondaAtual < 3 && mobsOndaAtivos.length > 0) {
    return mobsOndaAtivos[Math.floor(mobsOndaAtivos.length / 2)].basePos.clone();
  }
  return getBossAtivoObj().root.position.clone();
}

function esconderTodosBossesDungeon() {
  bossLich.root.visible = false;
  bossAranha.root.visible = false;
  bossAurelion.root.visible = false;
  bossMalakor.root.visible = false;
}

function spawnarOndaDungeon(onda) {
  combateDungeon.ondaAtual = onda;
  limparMobsOndaDungeon();
  limparTelegrafosEPocas();
  esconderTodosBossesDungeon();
  combateDungeon.atordoadoT = 0;
  combateDungeon.flashDanoT = 0;

  if (onda === 1) {
    combateDungeon.hpMax = 450;
    combateDungeon.hp = 450;
    combateDungeon.cdContraAtaque = 2.6;
    const specs = [
      { tipo: 'esqueleto', x: -2.4, z: -3.5 },
      { tipo: 'aranha', x: 0, z: -4.4 },
      { tipo: 'esqueleto', x: 2.4, z: -3.5 },
    ];
    specs.forEach((sp, idx) => {
      const obj = criarMobDungeon(sp.tipo);
      obj.root.position.set(sp.x, 0, sp.z);
      grupoOndaMobs.add(obj.root);
      mobsOndaAtivos.push({
        obj,
        tipo: sp.tipo,
        basePos: new THREE.Vector3(sp.x, 0, sp.z),
        fase: idx * 1.4,
      });
      vfxDungeon.explosaoMagica(new THREE.Vector3(sp.x, 1.0, sp.z), 'umbra', 0.75);
    });
  } else if (onda === 2) {
    combateDungeon.hpMax = 800;
    combateDungeon.hp = 800;
    combateDungeon.cdContraAtaque = 2.2;
    const specs = [
      { tipo: 'golem', x: -2.3, z: -4.1 },
      { tipo: 'golem', x: 2.3, z: -4.1 },
    ];
    specs.forEach((sp, idx) => {
      const obj = criarMobDungeon(sp.tipo);
      obj.root.position.set(sp.x, 0, sp.z);
      grupoOndaMobs.add(obj.root);
      mobsOndaAtivos.push({
        obj,
        tipo: sp.tipo,
        basePos: new THREE.Vector3(sp.x, 0, sp.z),
        fase: idx * 2.1,
      });
      vfxDungeon.explosaoMagica(new THREE.Vector3(sp.x, 1.4, sp.z), 'solaris', 1.15);
    });
  } else {
    const cfg = getBossCfg();
    const bossObj = getBossAtivoObj();
    const yBase = cfg.voador ? 2.4 : 0;
    bossObj.root.visible = true;
    bossObj.root.position.set(arenaDungeon.centroBoss.x, arenaDungeon.centroBoss.y + yBase, arenaDungeon.centroBoss.z);
    bossObj.root.rotation.y = 0;
    bossObj.root.scale.setScalar(cfg.escalaBase || 1);

    const bossSrv = net.status().boss;
    if (combateDungeon.andar === 1 && net.status().estado === 'online' && bossSrv && bossSrv.hp > 0) {
      combateDungeon.hpMax = bossSrv.hpMax || cfg.hpMax;
      combateDungeon.hp = Math.max(1, Math.min(combateDungeon.hpMax, bossSrv.hp));
    } else {
      combateDungeon.hpMax = cfg.hpMax;
      combateDungeon.hp = cfg.hpMax;
    }
    combateDungeon.cdContraAtaque = 2.4;

    const pBoss = bossObj.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
    vfxDungeon.explosaoMagica(pBoss, cfg.andar === 3 ? 'solaris' : 'umbra', 1.7);
    vfxDungeon.ondaArea(arenaDungeon.centroBoss, 4.8, cfg.andar === 3 ? 'solaris' : 'umbra');
    vfxDungeon.flashLuz(pBoss, cfg.corFlash, 6, 0.55, 11);
    if (tela === 'dungeon') {
      if (cfg.id === 'aranha') sfx.bossAranha();
      else if (cfg.id === 'aurelion' || cfg.id === 'malakor') sfx.bossDragao();
      else sfx.bossLich();
      tremer(0.45);
      mostrarDanoFlutuante(pBoss.clone().add(new THREE.Vector3(0, 1.4, 0)), `⚠ ${cfg.nomeCurto.toUpperCase()}!`, 'aviso');
    }
  }

  atualizarBarraDungeon();
  atualizarHudDungeon();
}

function clampArenaPos(x, z, maxR = ARENA_PLAYER_RAIO - 0.1) {
  const d = Math.hypot(x, z);
  if (d <= maxR) return new THREE.Vector3(x, 0, z);
  const s = maxR / (d || 1);
  return new THREE.Vector3(x * s, 0, z * s);
}

function atualizarBarraDungeon() {
  const kit = getKitDungeon();
  document.querySelectorAll('#barra-dungeon .skill-btn').forEach((btn, idx) => {
    const sk = kit[idx];
    if (!sk) return;
    btn.dataset.skill = sk.id;
    const nom = btn.querySelector('.skill-nom');
    const sub = btn.querySelector('.skill-sub');
    if (nom) nom.innerHTML = `<span class="lbl-desk">${sk.desk}</span><span class="lbl-mob">${sk.mob}</span>`;
    if (sub) sub.textContent = `${sk.cd.toFixed(1).replace(/\.0$/, '')}s`;
  });
}

function atualizarHeroiDungeon() {
  const e = morador.estado;
  const av = e.avatar;
  const nv = nivelPreview ?? (e.nivel >= 10 ? 10 : 1);
  if (heroiDungeonObj) {
    grupoDungeon.remove(heroiDungeonObj.root);
    heroiDungeonObj = null;
  }
  const usaSkinEspecial = av.skin && av.skin !== 'normal' && av.skin !== 'prefeito';
  if (usaSkinEspecial) {
    heroiDungeonObj = criarSkin(av.skin, { faccao: e.faccao });
    if (av.skin === 'esqueleto' && heroiDungeonObj?.setChapeu) {
      heroiDungeonObj.setChapeu(e.classe === 'mago' ? 'mago' : 'guerreiro');
    }
  } else {
    heroiDungeonObj = criarPersonagem(e.classe === 'guerreiro' ? 'guerreiro' : 'mago');
    heroiDungeonObj.setNivel(nv);
    heroiDungeonObj.setFaccao(e.faccao);
    heroiDungeonObj.aplicarCustom({
      sexo: av.sexo || 'M',
      pele: av.pele,
      cabeloEstilo: av.cabeloEstilo,
      barbaEstilo: av.barbaEstilo,
      cabeloCor: av.cabeloCor,
      roupaCor: av.roupaCor,
      capa: av.capa,
      aura: av.aura,
      pet: 'nenhum',
    });
  }
  if (heroiDungeonObj) {
    heroiDungeonObj.root.position.set(0, 0, 3.2);
    heroiDungeonObj.root.rotation.y = Math.PI;
    grupoDungeon.add(heroiDungeonObj.root);
  }
  const novoMax = getPlayerHpMax();
  if (novoMax !== combateDungeon.playerHpMax) {
    const ganho = Math.max(0, novoMax - combateDungeon.playerHpMax);
    combateDungeon.playerHpMax = novoMax;
    combateDungeon.playerHp = Math.min(novoMax, combateDungeon.playerHp + ganho);
  }
  atualizarBarraDungeon();
  atualizarHudDungeon();
}

function atualizarHudDungeon() {
  const cfgBoss = getBossCfg();
  if (dungBossNome) dungBossNome.textContent = cfgBoss.nome;
  if (dungOndaBadge) {
    const rotuloOnda = combateDungeon.ondaAtual === 1
      ? 'ONDA 1/3 · MOBS'
      : (combateDungeon.ondaAtual === 2 ? 'ONDA 2/3 · GUARDIÕES' : 'ONDA 3/3 · BOSS');
    dungOndaBadge.textContent = rotuloOnda;
  }
  document.querySelectorAll('#dung-andares .dung-andar-btn').forEach((btn) => {
    btn.classList.toggle('ativo', Number(btn.dataset.andar) === combateDungeon.andar);
  });

  const pct = Math.max(0, Math.min(100, (combateDungeon.hp / Math.max(1, combateDungeon.hpMax)) * 100));
  if (dungHpFill) dungHpFill.style.width = `${pct}%`;
  if (dungHpTxt) dungHpTxt.textContent = `${combateDungeon.hp} / ${combateDungeon.hpMax} HP`;

  const pMax = Math.max(1, combateDungeon.playerHpMax);
  const pPct = Math.max(0, Math.min(100, (combateDungeon.playerHp / pMax) * 100));
  if (dungPlayerHpFill) dungPlayerHpFill.style.width = `${pPct}%`;
  if (dungPlayerHpTxt) dungPlayerHpTxt.textContent = `❤ Herói: ${combateDungeon.playerHp} / ${pMax} HP`;

  if (dungTimerEl) {
    const seg = Math.max(0, Math.ceil(combateDungeon.tempoRestante));
    dungTimerEl.textContent = `⏱ ${seg}s`;
    dungTimerEl.classList.toggle('critico', seg <= 15);
  }
  if (dungEscudoBadge) {
    const ativo = combateDungeon.escudoT > 0;
    dungEscudoBadge.style.display = ativo ? 'inline-block' : 'none';
    if (ativo) dungEscudoBadge.textContent = `🛡 ESCUDO ${combateDungeon.escudoT.toFixed(1)}s`;
  }
  if (dungLentoBadge) {
    const lento = combateDungeon.lentoT > 0;
    dungLentoBadge.style.display = lento ? 'inline-block' : 'none';
    if (lento) dungLentoBadge.textContent = `🕸 LENTO ${combateDungeon.lentoT.toFixed(1)}s`;
  }

  const kit = getKitDungeon();
  document.querySelectorAll('#barra-dungeon .skill-btn').forEach((btn, idx) => {
    const sk = kit[idx];
    const id = sk?.id || btn.dataset.skill;
    const rem = combateDungeon.cooldowns[id] || 0;
    btn.disabled = !combateDungeon.vivo || !combateDungeon.playerVivo || rem > 0;
    const cdBar = btn.querySelector('.skill-cd');
    if (cdBar && sk) {
      cdBar.style.width = rem > 0 ? `${Math.min(100, (rem / sk.cd) * 100)}%` : '0%';
    }
  });
}

function mostrarDanoFlutuante(mundoPos, texto, classeExtra = '') {
  if (!dungeonDanosEl) return;
  const sp = paraTela(mundoPos);
  const el = document.createElement('div');
  el.className = `dano-float ${classeExtra}`.trim();
  el.textContent = texto;
  const px = sp.naFrente ? Math.max(15, Math.min(85, sp.x * 100)) : 50;
  const py = sp.naFrente ? Math.max(20, Math.min(72, (1 - sp.y) * 100)) : 38;
  el.style.left = `calc(${px}% + ${(Math.random() - 0.5) * 32}px)`;
  el.style.top = `${py}%`;
  dungeonDanosEl.appendChild(el);
  setTimeout(() => el.remove(), 920);
}

function limparTelegrafosEPocas() {
  for (const tel of combateDungeon.telegrafos) {
    grupoDungeon.remove(tel.grupo);
    tel.geoAnel.dispose();
    tel.geoDisco.dispose();
    tel.geoProg.dispose();
    tel.matAnel.dispose();
    tel.matDisco.dispose();
    tel.matProg.dispose();
  }
  combateDungeon.telegrafos.length = 0;
  combateDungeon.pocasVeneno.length = 0;
}

function criarTelegrafoChao({ x, z, raio = 2.0, dur = TELEGRAFO_DUR, onImpacto }) {
  const pos = clampArenaPos(x, z, ARENA_PLAYER_RAIO + 0.4);
  const g = new THREE.Group();
  g.position.set(pos.x, 0.035, pos.z);

  const geoAnel = new THREE.RingGeometry(raio * 0.86, raio, 32);
  const matAnel = new THREE.MeshBasicMaterial({
    color: 0xff2a3a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false,
  });
  const anel = new THREE.Mesh(geoAnel, matAnel);
  anel.rotation.x = -Math.PI / 2;

  const geoDisco = new THREE.CircleGeometry(raio * 0.86, 32);
  const matDisco = new THREE.MeshBasicMaterial({
    color: 0xff1828, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false,
  });
  const disco = new THREE.Mesh(geoDisco, matDisco);
  disco.rotation.x = -Math.PI / 2;

  const geoProg = new THREE.RingGeometry(0.05, raio * 0.86, 32);
  const matProg = new THREE.MeshBasicMaterial({
    color: 0xff6b52, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false,
  });
  const prog = new THREE.Mesh(geoProg, matProg);
  prog.rotation.x = -Math.PI / 2;
  prog.scale.setScalar(0.06);

  g.add(disco, prog, anel);
  grupoDungeon.add(g);

  combateDungeon.telegrafos.push({
    grupo: g,
    anel,
    disco,
    prog,
    geoAnel,
    geoDisco,
    geoProg,
    matAnel,
    matDisco,
    matProg,
    x: pos.x,
    z: pos.z,
    raio,
    t: 0,
    dur,
    onImpacto,
  });
}

function atualizarTelegrafos(dt, tempoTotal) {
  for (let i = combateDungeon.telegrafos.length - 1; i >= 0; i--) {
    const tel = combateDungeon.telegrafos[i];
    tel.t += dt;
    const k = Math.min(1, tel.t / tel.dur);
    const pulso = 0.65 + Math.sin(tempoTotal * 20) * 0.25;
    tel.matAnel.opacity = 0.72 + pulso * 0.28;
    tel.matDisco.opacity = 0.16 + k * 0.22;
    tel.prog.scale.setScalar(Math.max(0.05, k));
    if (tel.t >= tel.dur) {
      grupoDungeon.remove(tel.grupo);
      tel.geoAnel.dispose();
      tel.geoDisco.dispose();
      tel.geoProg.dispose();
      tel.matAnel.dispose();
      tel.matDisco.dispose();
      tel.matProg.dispose();
      combateDungeon.telegrafos.splice(i, 1);
      if (tela === 'dungeon' && combateDungeon.vivo && combateDungeon.playerVivo && tel.onImpacto) {
        tel.onImpacto(new THREE.Vector3(tel.x, 0, tel.z));
      }
    }
  }
}

function jogadorDentroRaio(cx, cz, raio) {
  if (!heroiDungeonObj) return false;
  const dx = heroiDungeonObj.root.position.x - cx;
  const dz = heroiDungeonObj.root.position.z - cz;
  return Math.hypot(dx, dz) <= raio;
}

function derrotarJogadorDungeon(mensagem = '💀 Derrotado! Desvie das áreas vermelhas ou use Escudo') {
  if (!combateDungeon.playerVivo) return;
  combateDungeon.playerVivo = false;
  combateDungeon.playerHp = 0;
  combateDungeon.escudoT = 0;
  combateDungeon.lentoT = 0;
  limparTelegrafosEPocas();
  if (combateDungeon.timerRespawn) {
    clearTimeout(combateDungeon.timerRespawn);
    combateDungeon.timerRespawn = null;
  }
  atualizarHudDungeon();
  if (dungVitTitEl) dungVitTitEl.textContent = '💀 DERROTADO NA ARENA!';
  if (dungVitSubEl) dungVitSubEl.textContent = mensagem;
  if (btnDungRenascer) {
    btnDungRenascer.textContent = '⏳ Voltando ao Mapa...';
    btnDungRenascer.disabled = true;
  }
  if (btnCardDungeon) btnCardDungeon.style.display = 'none';
  if (tela === 'dungeon') {
    dungeonVitoria?.classList.add('aberto');
    toastEco(mensagem);
  }
  window.dispatchEvent(new CustomEvent('reinos:dungeon', {
    detail: { tipo: 'derrota', andar: combateDungeon.andar, boss: getBossCfg().id },
  }));
  if (combateDungeon.timerDerrota) clearTimeout(combateDungeon.timerDerrota);
  combateDungeon.timerDerrota = setTimeout(() => {
    combateDungeon.timerDerrota = null;
    if (tela === 'dungeon') abrirTela('mapa');
  }, 2200);
}

function aplicarDanoPlayer(danoBruto, opcoes = {}) {
  if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
  const escudoAtivo = combateDungeon.escudoT > 0;
  const danoFinal = escudoAtivo ? Math.max(1, Math.round(danoBruto * 0.2)) : Math.round(danoBruto);
  combateDungeon.playerHp = Math.max(0, combateDungeon.playerHp - danoFinal);

  const hx = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
  const hz = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;
  const pFloat = new THREE.Vector3(hx, 2.0, hz);

  pipeline.flash(escudoAtivo ? 0xffe066 : 0xff2233, escudoAtivo ? 0.22 : 0.42);
  tremer(escudoAtivo ? 0.16 : 0.42);
  pipeline.chroma(0.008);
  mostrarDanoFlutuante(pFloat, escudoAtivo ? `🛡 -${danoFinal}` : `-${danoFinal}`, escudoAtivo ? 'escudo' : 'player');

  window.dispatchEvent(new CustomEvent('reinos:dungeon', {
    detail: {
      tipo: 'dano_player',
      dano: danoFinal,
      escudo: escudoAtivo,
      causa: opcoes.causa || 'boss',
      andar: combateDungeon.andar,
    },
  }));
  atualizarHudDungeon();

  if (combateDungeon.playerHp <= 0) {
    derrotarJogadorDungeon('💀 Derrotado! Desvie das áreas vermelhas ou use Escudo');
  }
}

function renascerBossDungeon() {
  if (combateDungeon.timerRespawn) {
    clearTimeout(combateDungeon.timerRespawn);
    combateDungeon.timerRespawn = null;
  }
  if (combateDungeon.timerDerrota) {
    clearTimeout(combateDungeon.timerDerrota);
    combateDungeon.timerDerrota = null;
  }
  limparTelegrafosEPocas();

  combateDungeon.playerHpMax = getPlayerHpMax();
  combateDungeon.playerHp = combateDungeon.playerHpMax;
  combateDungeon.playerVivo = true;
  combateDungeon.vivo = true;
  combateDungeon.tempoRestante = DUNGEON_TEMPO_MAX;
  combateDungeon.escudoT = 0;
  combateDungeon.lentoT = 0;
  combateDungeon.atordoadoT = 0;
  combateDungeon.dashT = 0;
  combateDungeon.flashDanoT = 0;
  combateDungeon.cooldowns = {};

  if (heroiDungeonObj) {
    heroiDungeonObj.root.position.set(0, 0, 3.2);
    heroiDungeonObj.root.rotation.y = Math.PI;
  }

  if (btnDungRenascer) {
    btnDungRenascer.textContent = '⚔ Lutar Novamente';
    btnDungRenascer.disabled = false;
  }
  dungeonVitoria?.classList.remove('aberto');

  spawnarOndaDungeon(1);
}

function trocarAndarDungeon(novoAndar) {
  const n = Number(novoAndar);
  const andar = (n >= 1 && n <= 4) ? n : 1;
  if (combateDungeon.andar === andar && combateDungeon.vivo && combateDungeon.playerVivo) return;
  combateDungeon.andar = andar;
  renascerBossDungeon();
  window.dispatchEvent(new CustomEvent('reinos:dungeon', {
    detail: { tipo: 'trocar_boss', andar, boss: getBossCfg().id },
  }));
}

function sincronizarBossRemoto(ev) {
  if (!ev?.boss || combateDungeon.andar !== 1) return;
  const b = ev.boss;
  combateDungeon.hpMax = b.hpMax || BOSSES_DUNGEON[1].hpMax;
  if (b.hp > 0) {
    if (!combateDungeon.vivo) {
      renascerBossDungeon();
    }
    combateDungeon.hp = Math.max(0, Math.min(combateDungeon.hpMax, b.hp));
    if (ev.atacante && ev.atacante !== morador.estado.arroba && tela === 'dungeon' && ev.dano) {
      combateDungeon.flashDanoT = 0.22;
      mostrarDanoFlutuante(
        bossLich.root.position.clone().add(new THREE.Vector3(0, 2.8, 0)),
        `${ev.atacante}: -${ev.dano}`,
        'crit'
      );
    }
    atualizarHudDungeon();
  } else if (combateDungeon.vivo && !ev.respawn) {
    combateDungeon.hp = 0;
    atualizarHudDungeon();
  }
}

function derrotarBossDungeon(skill, dano, opcoes = {}) {
  if (!combateDungeon.vivo) return;
  combateDungeon.vivo = false;
  combateDungeon.hp = 0;
  limparTelegrafosEPocas();
  atualizarHudDungeon();

  const cfg = getBossCfg();
  const bossObj = getBossAtivoObj();
  const pChao = bossObj.root.position.clone();
  const pCentro = pChao.clone().add(new THREE.Vector3(0, 1.8, 0));
  if (tela === 'dungeon') {
    vfxDungeon.explosaoMagica(pCentro, 'umbra', 2.2);
    vfxDungeon.ondaArea(pChao, 6.0, 'solaris');
    vfxDungeon.estrelaImpacto(pCentro, 0xffe9a8, 3.2);
    ondaEm(pCentro, 1.0);
    pipeline.flash(0xffe080, 0.72);
    tremer(0.75);
  }

  const matador = opcoes.matador || null;
  const ehMeuGolpe = !matador || matador === morador.estado.arroba;

  if (dungVitTitEl) dungVitTitEl.textContent = `🏆 ${cfg.nome} DERROTADO!`;
  if (btnDungRenascer) {
    btnDungRenascer.textContent = '⚔ Lutar Novamente';
    btnDungRenascer.disabled = false;
  }
  if (btnCardDungeon) btnCardDungeon.style.display = '';

  if (ehMeuGolpe) {
    morador.ganharOuro(cfg.ouro);
    const { subiu } = morador.ganharXP(cfg.xp);
    concederPontosCla(cfg.pontos, {
      enviarServidor: cfg.andar !== 1 || net.status().estado !== 'online',
    });
    atualizarHudGeral();
    sincronizarBonecoMapa();
    if (subiu) {
      atualizarHeroiDungeon();
      setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 250);
    }
    if (dungVitSubEl) {
      dungVitSubEl.textContent = matador
        ? `🏆 Você (${matador}) derrotou ${cfg.nomeCurto}! +${cfg.ouro} Ouro · +${cfg.xp} XP · +${cfg.pontos} Pontos`
        : `+${cfg.ouro} Ouro · +${cfg.xp} XP · +${cfg.pontos} Pontos pro Clã`;
    }
    if (matador) toastEco(`🏆 Você deu o golpe final em ${cfg.nomeCurto}!`);
  } else {
    const facTxt = opcoes.faccao === 'umbra' ? 'UMBRA' : 'SOLARIS';
    if (dungVitSubEl) {
      dungVitSubEl.textContent = `🏆 Derrotado por ${matador} (${facTxt})! Respawn em 3s...`;
    }
    toastEco(`🏆 ${matador} (${facTxt}) derrotou ${cfg.nomeCurto}!`);
  }

  if (tela === 'dungeon') dungeonVitoria?.classList.add('aberto');
  if (ehMeuGolpe) {
    window.dispatchEvent(new CustomEvent('reinos:dungeon', {
      detail: { tipo: 'vitoria', skill, dano, andar: combateDungeon.andar, boss: cfg.id },
    }));
  }

  if (!opcoes.semRespawnLocal) {
    if (combateDungeon.timerRespawn) clearTimeout(combateDungeon.timerRespawn);
    combateDungeon.timerRespawn = setTimeout(() => {
      if (tela === 'dungeon') renascerBossDungeon();
    }, 3000);
  }
}

function avancarOndaDungeon() {
  const ondaLimpa = combateDungeon.ondaAtual;
  const cfg = getBossCfg();
  const recompensa = ondaLimpa === 1 ? { ouro: 15, xp: 10 } : { ouro: 30, xp: 25 };

  for (const m of mobsOndaAtivos) {
    const p = m.obj.root.position.clone().add(new THREE.Vector3(0, 1.1, 0));
    vfxDungeon.explosaoMagica(p, ondaLimpa === 1 ? 'umbra' : 'solaris', 1.5);
    vfxDungeon.ondaArea(m.basePos, 2.8, ondaLimpa === 1 ? 'umbra' : 'solaris');
  }
  if (tela === 'dungeon') {
    tremer(0.42);
    pipeline.flash(0xffe080, 0.32);
  }

  morador.ganharOuro(recompensa.ouro);
  const { subiu } = morador.ganharXP(recompensa.xp);
  atualizarHudGeral();
  sincronizarBonecoMapa();
  if (subiu) {
    atualizarHeroiDungeon();
    setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 250);
  }

  mostrarDanoFlutuante(
    new THREE.Vector3(0, 2.2, -3.6),
    `+${recompensa.ouro} Ouro · +${recompensa.xp} XP · ONDA ${ondaLimpa} LIMPA!`,
    'escudo'
  );
  window.dispatchEvent(new CustomEvent('reinos:dungeon', {
    detail: { tipo: 'onda_limpa', onda: ondaLimpa, andar: combateDungeon.andar, boss: cfg.id },
  }));

  spawnarOndaDungeon(ondaLimpa + 1);
}

function aplicarDanoBoss(skill, dano, ehCrit, posImpacto) {
  if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
  const naOndaBoss = combateDungeon.ondaAtual === 3;
  const online = naOndaBoss && net.status().estado === 'online' && combateDungeon.andar === 1;
  const pAlvo = getAlvoDungeonPos();
  combateDungeon.hp = Math.max(0, combateDungeon.hp - dano);
  combateDungeon.flashDanoT = 0.22;
  mostrarDanoFlutuante(
    posImpacto || pAlvo.clone().add(new THREE.Vector3(0, 2.6, 0)),
    ehCrit ? `-${dano} CRÍTICO!` : `-${dano}`,
    ehCrit ? 'crit' : ''
  );
  window.dispatchEvent(new CustomEvent('reinos:dungeon', {
    detail: { tipo: 'ataque', skill, dano, andar: combateDungeon.andar, onda: combateDungeon.ondaAtual, boss: getBossCfg().id },
  }));
  atualizarHudDungeon();

  if (!naOndaBoss) {
    if (combateDungeon.hp <= 0) avancarOndaDungeon();
    return;
  }

  if (online) {
    net.enviarAtaqueBoss({
      dano,
      skill,
      arroba: morador.estado.arroba,
      faccao: morador.estado.faccao,
    });
    return;
  }

  if (combateDungeon.hp <= 0) {
    derrotarBossDungeon(skill, dano);
  }
}

function usarSkillSlot(slotIdx) {
  const sk = getKitDungeon()[slotIdx];
  if (sk) usarSkillDungeon(sk.id);
}

function usarSkillDungeon(skillId) {
  if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
  const cfg = getSkillCfg(skillId);
  if (!cfg) return;
  if ((combateDungeon.cooldowns[skillId] || 0) > 0) {
    sfx.bloqueado();
    return;
  }

  combateDungeon.cooldowns[skillId] = cfg.cd;
  atualizarHudDungeon();

  const pChao = getAlvoDungeonPos();
  pChao.y = 0;
  const pBoss = pChao.clone().add(new THREE.Vector3(0, combateDungeon.ondaAtual === 3 && getBossCfg().voador ? 2.6 : 1.8, 0));
  const pDano = pBoss.clone().add(new THREE.Vector3(0, 1.2, 0));

  let hx = 0, hz = 3.2;
  if (heroiDungeonObj) {
    hx = heroiDungeonObj.root.position.x;
    hz = heroiDungeonObj.root.position.z;
    if (!cfg.buff) {
      heroiDungeonObj.root.rotation.y = Math.atan2(pChao.x - hx, pChao.z - hz);
    }
    heroiDungeonObj.dispararAcao?.();
  }
  const pHeroi = new THREE.Vector3(hx, 1.25, hz);
  const ry = heroiDungeonObj ? heroiDungeonObj.root.rotation.y : Math.PI;

  if (skillId === 'escudo') {
    combateDungeon.escudoT = 3.2;
    vfxDungeon.flashLuz(pHeroi, 0xffe066, 5.5, 0.55, 7);
    vfxDungeon.ondaArea(new THREE.Vector3(hx, 0, hz), 2.2, 'neutro');
    mostrarDanoFlutuante(new THREE.Vector3(hx, 2.2, hz), '🛡 ESCUDO 80%', 'escudo');
    window.dispatchEvent(new CustomEvent('reinos:dungeon', {
      detail: { tipo: 'escudo', skill: skillId, andar: combateDungeon.andar },
    }));
    atualizarHudDungeon();
    return;
  }

  const ehCrit = Math.random() < cfg.crit;
  const base = cfg.min + Math.random() * (cfg.max - cfg.min);
  const multNivel = morador.getBonusNivel().dano;
  const multFoco = morador.estado.foco === 'dungeon' ? 1.15 : 1.0;
  const dano = Math.round(base * (ehCrit ? 1.45 : 1) * multNivel * multFoco);

  if (skillId === 'espada') {
    setTimeout(() => {
      if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
      vfxDungeon.corteEspada(pBoss, ry, 0xffd27a, 1.9, 0.45);
      vfxDungeon.estrelaImpacto(pBoss, 0xffe490, 1.95);
      pipeline.chroma(0.005);
      tremer(0.24);
      aplicarDanoBoss(skillId, dano, ehCrit, pDano);
    }, 100);
  } else if (skillId === 'investida') {
    const dir = new THREE.Vector3(pChao.x - hx, 0, pChao.z - hz);
    if (dir.lengthSq() > 0.01) dir.normalize();
    else dir.set(0, 0, -1);
    combateDungeon.dashDir.copy(dir);
    combateDungeon.dashT = 0.18;
    setTimeout(() => {
      if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
      vfxDungeon.corteEspada(pBoss, ry - 0.3, 0xffb848, 2.15, 0.9);
      vfxDungeon.corteEspada(pBoss, ry + 0.3, 0xfff0b0, 2.15, -0.85);
      vfxDungeon.estrelaImpacto(pBoss, 0xffd27a, 2.5);
      ondaEm(pBoss, 0.6);
      pipeline.chroma(0.007);
      tremer(0.45);
      aplicarDanoBoss(skillId, dano, ehCrit, pDano);
    }, 140);
  } else if (skillId === 'terremoto') {
    combateDungeon.atordoadoT = Math.max(combateDungeon.atordoadoT, 1.5);
    combateDungeon.cdContraAtaque = Math.max(combateDungeon.cdContraAtaque, 1.5);
    vfxDungeon.ondaArea(pChao, 5.0, 'solaris');
    vfxDungeon.rachaduras(pChao, 3.8, 'solaris', 2.4);
    vfxDungeon.pedrasVoando(pChao, 14, 1.35);
    ondaEm(pChao, 0.95);
    pipeline.flash(0xffb040, 0.32);
    pipeline.chroma(0.009);
    tremer(0.68);
    mostrarDanoFlutuante(pChao.clone().add(new THREE.Vector3(0, 3.6, 0)), '💫 ATORDOADO 1.5s', 'aviso');
    aplicarDanoBoss(skillId, dano, ehCrit, pDano);
  } else if (skillId === 'seta') {
    vfxDungeon.projetil(pHeroi, pBoss, 'umbra', {
      velocidade: 22,
      tamanho: 0.95,
      arco: 0.25,
      aoAcertar: () => {
        if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
        vfxDungeon.estrelaImpacto(pBoss, 0xb88aff, 1.8);
        pipeline.chroma(0.004);
        tremer(0.2);
        aplicarDanoBoss(skillId, dano, ehCrit, pDano);
      },
    });
  } else if (skillId === 'explosao') {
    vfxDungeon.projetil(pHeroi, pBoss, 'solaris', {
      velocidade: 13.5,
      tamanho: 1.55,
      aoAcertar: () => {
        if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
        vfxDungeon.explosaoMagica(pBoss, 'solaris', 1.6);
        vfxDungeon.estrelaImpacto(pBoss, 0xff9030, 2.3);
        ondaEm(pBoss, 0.6);
        pipeline.chroma(0.006);
        tremer(0.38);
        aplicarDanoBoss(skillId, dano, ehCrit, pDano);
      },
    });
  } else if (skillId === 'raio') {
    vfxDungeon.raioArcano(pHeroi, pBoss, 'umbra', 0.55, 0.24);
    vfxDungeon.estrelaImpacto(pBoss, 0xa878ff, 2.5);
    ondaEm(pBoss, 0.7);
    pipeline.chroma(0.008);
    tremer(0.42);
    aplicarDanoBoss(skillId, dano, ehCrit, pDano);
  } else if (skillId === 'meteoro') {
    const origemMeteoro = pChao.clone().add(new THREE.Vector3(0.6, 8.2, 1.8));
    vfxDungeon.projetil(origemMeteoro, pChao, 'solaris', {
      velocidade: 26,
      tamanho: 1.9,
      arco: 0,
      aoAcertar: () => {
        if (tela !== 'dungeon' || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
        vfxDungeon.explosaoMagica(pBoss, 'solaris', 2.25);
        vfxDungeon.ondaArea(pChao, 5.2, 'solaris');
        vfxDungeon.rachaduras(pChao, 4.2, 'solaris', 2.6);
        vfxDungeon.pedrasVoando(pChao, 12, 1.2);
        ondaEm(pChao, 1.0);
        pipeline.flash(0xff9a30, 0.42);
        pipeline.chroma(0.01);
        tremer(0.75);
        aplicarDanoBoss(skillId, dano, ehCrit, pDano);
      },
    });
  }
}

bossLich.setAoAtaque((ev) => {
  if (tela !== 'dungeon' || combateDungeon.ondaAtual !== 3 || combateDungeon.andar !== 1 || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
  const hx = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
  const hz = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;

  if (ev.tipo === 'area') {
    const alvoChao = clampArenaPos(hx * 0.45, Math.max(-4.5, Math.min(3.5, hz * 0.65)));
    const raio = 3.2;
    criarTelegrafoChao({
      x: alvoChao.x,
      z: alvoChao.z,
      raio,
      dur: TELEGRAFO_DUR,
      onImpacto: (pos) => {
        sfx.pedras();
        vfxDungeon.ondaArea(pos, 3.6, 'umbra');
        vfxDungeon.rachaduras(pos, 2.8, 'umbra', 1.8);
        ondaEm(pos, 0.65);
        tremer(0.36);
        if (jogadorDentroRaio(pos.x, pos.z, raio)) {
          aplicarDanoPlayer(52 + Math.random() * 23, { causa: 'area' });
        }
      },
    });
    return;
  }

  const origem = bossLich.getPontoOrbe(new THREE.Vector3());
  const alvoChao = clampArenaPos(hx, hz);
  const raio = ev.tipo === 'raio' ? 2.0 : 2.2;
  sfx.esferaArcana();
  if (ev.tipo !== 'raio') {
    const alvoProj = alvoChao.clone().setY(0.8);
    vfxDungeon.projetil(origem, alvoProj, 'umbra', {
      velocidade: Math.max(8, origem.distanceTo(alvoProj) / 0.82),
      tamanho: 1.15,
    });
  }
  criarTelegrafoChao({
    x: alvoChao.x,
    z: alvoChao.z,
    raio,
    dur: TELEGRAFO_DUR,
    onImpacto: (pos) => {
      if (ev.tipo === 'raio') {
        vfxDungeon.raioArcano(bossLich.getPontoOrbe(new THREE.Vector3()), pos.clone().setY(0.9), 'umbra', 0.45, 0.22);
      } else {
        sfx.pedras();
      }
      tremer(0.28);
      if (jogadorDentroRaio(pos.x, pos.z, raio)) {
        aplicarDanoPlayer(45 + Math.random() * 25, { causa: ev.tipo });
      }
    },
  });
});

bossAranha.setAoAtaque((ev) => {
  if (tela !== 'dungeon' || combateDungeon.ondaAtual !== 3 || combateDungeon.andar !== 2 || !combateDungeon.vivo || !combateDungeon.playerVivo) return;
  const hx = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
  const hz = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;

  if (ev.tipo === 'area') {
    const alvoChao = clampArenaPos(hx * 0.5, Math.max(-4.0, Math.min(3.2, hz * 0.6)));
    const raio = 3.2;
    criarTelegrafoChao({
      x: alvoChao.x,
      z: alvoChao.z,
      raio,
      dur: TELEGRAFO_DUR,
      onImpacto: (pos) => {
        sfx.pedras();
        vfxDungeon.ondaArea(pos, 3.5, 'umbra');
        vfxDungeon.rachaduras(pos, 3.0, 'umbra', 2.2);
        ondaEm(pos, 0.7);
        tremer(0.42);
        if (jogadorDentroRaio(pos.x, pos.z, raio)) {
          aplicarDanoPlayer(55 + Math.random() * 20, { causa: 'area' });
        }
      },
    });
  } else if (ev.tipo === 'teia') {
    const alvoChao = clampArenaPos(hx, hz);
    const raio = 2.1;
    const origem = ev.origem || bossAranha.getPontoMaos(new THREE.Vector3());
    const alvoProj = alvoChao.clone().setY(0.25);
    vfxDungeon.projetil(origem, alvoProj, 'teia', {
      velocidade: Math.max(8, origem.distanceTo(alvoProj) / 0.82),
      tamanho: 1.15,
    });
    criarTelegrafoChao({
      x: alvoChao.x,
      z: alvoChao.z,
      raio,
      dur: TELEGRAFO_DUR,
      onImpacto: (pos) => {
        vfxDungeon.teiaChao(pos, 2.2);
        window.dispatchEvent(new CustomEvent('reinos:dungeon', {
          detail: { tipo: 'teia', andar: 2 },
        }));
        if (jogadorDentroRaio(pos.x, pos.z, raio)) {
          combateDungeon.lentoT = 2.5;
          mostrarDanoFlutuante(pos.clone().add(new THREE.Vector3(0, 2.4, 0)), '🕸 LENTO -50%!', 'aviso');
          aplicarDanoPlayer(45 + Math.random() * 18, { causa: 'teia' });
        }
      },
    });
  } else if (ev.tipo === 'investida') {
    const alvoChao = clampArenaPos(hx, hz);
    const raio = 2.1;
    criarTelegrafoChao({
      x: alvoChao.x,
      z: alvoChao.z,
      raio,
      dur: TELEGRAFO_DUR,
      onImpacto: (pos) => {
        sfx.pedras();
        vfxDungeon.estrelaImpacto(pos.clone().setY(0.8), 0xd855ff, 2.6);
        vfxDungeon.pedrasVoando(pos, 10, 1.15);
        tremer(0.38);
        if (jogadorDentroRaio(pos.x, pos.z, raio)) {
          aplicarDanoPlayer(52 + Math.random() * 23, { causa: 'investida' });
        }
      },
    });
  } else {
    const listaAlvos = [clampArenaPos(hx, hz)];
    const extras = ev.alvos || [];
    for (let i = 0; i < Math.min(3, extras.length); i++) {
      listaAlvos.push(clampArenaPos(extras[i].x, extras[i].z));
    }
    const raio = 1.4;
    let acertouVeneno = false;
    listaAlvos.forEach((alvoSpot, idx) => {
      criarTelegrafoChao({
        x: alvoSpot.x,
        z: alvoSpot.z,
        raio,
        dur: TELEGRAFO_DUR,
        onImpacto: (pos) => {
          vfxDungeon.pocaVeneno(pos, 1.25, 3.2);
          combateDungeon.pocasVeneno.push({ x: pos.x, z: pos.z, raio: 1.35, restante: 3.2 });
          if (idx === 0) {
            window.dispatchEvent(new CustomEvent('reinos:dungeon', {
              detail: { tipo: 'veneno', andar: 2 },
            }));
          }
          if (!acertouVeneno && jogadorDentroRaio(pos.x, pos.z, raio)) {
            acertouVeneno = true;
            aplicarDanoPlayer(45 + Math.random() * 15, { causa: 'veneno' });
          }
        },
      });
    });
  }
});

function abrirTela(novaTela) {
  const mudou = novaTela !== tela;
  tela = novaTela;
  const ehMob = window.innerWidth <= 720;
  document.body.classList.toggle('na-dungeon', tela === 'dungeon');
  document.body.classList.toggle('na-quarto', tela === 'quarto');
  if (tela !== 'mapa') {
    camera.near = 0.2;
    camera.updateProjectionMatrix();
    document.body.classList.remove('hud-limpo');
    const btnLimpo = document.getElementById('btn-olho-limpo');
    if (btnLimpo) {
      btnLimpo.classList.remove('ativo');
      btnLimpo.setAttribute('aria-pressed', 'false');
    }
  }
  pipeline.cortarBlur(); // troca de cena = corte de câmera (sem motion blur gigante)
  vooAlvo = null;
  cineCamTrava = false;
  abrirOverlayMapa(null);
  if (typeof fecharArenaPvp === 'function') fecharArenaPvp();
  if (mudou) {
    if (tela === 'dungeon') {
      if (combateDungeon.andar >= 3) sfx.bossDragao();
      else if (combateDungeon.andar === 2) sfx.bossAranha();
      else sfx.bossLich();
    } else if (tela === 'quarto') sfx.abrir();
    else sfx.fechar();
  }
  if (tela !== 'dungeon') {
    if (combateDungeon.timerRespawn) {
      clearTimeout(combateDungeon.timerRespawn);
      combateDungeon.timerRespawn = null;
    }
    if (combateDungeon.timerDerrota) {
      clearTimeout(combateDungeon.timerDerrota);
      combateDungeon.timerDerrota = null;
    }
    limparTelegrafosEPocas();
    escudoVisual.visible = false;
  }

  mapa.grupo.visible = tela === 'mapa';
  grupoQuarto.visible = tela === 'quarto';
  grupoDungeon.visible = tela === 'dungeon';

  if (hudTopo) hudTopo.style.display = tela === 'dungeon' ? 'none' : 'flex';
  dungeonHudTopo?.classList.toggle('aberto', tela === 'dungeon');
  if (tela !== 'dungeon') dungeonVitoria?.classList.remove('aberto');

  if (barraMapa) barraMapa.style.display = tela === 'mapa' ? 'flex' : 'none';
  if (barraQuarto) barraQuarto.style.display = tela === 'quarto' ? 'flex' : 'none';
  if (barraDungeon) barraDungeon.style.display = tela === 'dungeon' ? 'flex' : 'none';
  atualizarPilulaRotina();

  const dica = document.getElementById('dica-controle');
  if (tela === 'mapa') {
    luzAmb.intensity = 0.85;
    luzChave.intensity = 0.9;
    skinPreviewTemp = null;
    if (painelLateral) painelLateral.classList.remove('aberto');
    setSeguirBoneco(false);
    mapa.setFaseRotina(mapa.estado.faseRotina, cena, true);
    // Sincroniza casa e boneco atual (caso tenha evoluído ou customizado no Quarto!)
    const res = focarLoteSincronizado(morador.estado.faccao, false);
    sincronizarBonecoMapa();
    sincronizarBotoesDemoFase();
    if (res) {
      camAlvo.set(res.x, 1.2, res.z);
      camDist = 16.0;
      camPitch = 0.46;
      camYaw = 0;
    } else {
      camAlvo.set(0, 1.2, 0);
      camDist = 38.0;
    }
    if (dica) dica.textContent = 'WASD / Setas ou Botão Direito: mover mapa · Botão Esquerdo: girar · Scroll: zoom · Clique em vagas/casas';
    if (tutorialPasso >= 1 && tutorialPasso <= 2) aplicarPassoTutorial(tutorialPasso);
  } else if (tela === 'dungeon') {
    if (painelLateral) painelLateral.classList.remove('aberto');
    setSeguirBoneco(false);
    mapa.setBeaconTutorial(null);
    luzAmb.intensity = 0.25;
    luzChave.intensity = 0.22;
    cena.background.setHex(0x06040e);
    cena.fog.color.setHex(0x090616);
    cena.fog.near = 8.0;
    cena.fog.far = 28.0;
    camAlvo.set(0, ehMob ? 1.55 : 1.9, -1.6);
    camYaw = 0;
    camPitch = 0.30;
    camDist = ehMob ? 10.6 : 13.5;
    arenaDungeon.setRunasAtivas(1);
    atualizarHeroiDungeon();
    if (!combateDungeon.vivo || !combateDungeon.playerVivo || mudou) {
      renascerBossDungeon();
    } else {
      atualizarBarraDungeon();
      atualizarHudDungeon();
    }
    if (dica) dica.textContent = '1-4 ou Clique nos botões: Skills · WASD / Toque na arena: mover e desviar';
  } else {
    luzAmb.intensity = 0.85;
    luzChave.intensity = 0.9;
    setSeguirBoneco(false);
    if (tutorialPasso === 2 || tutorialPasso === 3) {
      painelAberto = true;
      if (window.innerWidth <= 720 && chatAberto) setChatAberto(false);
      abrirAbaPainel('rotina');
    }
    if (painelLateral) painelLateral.classList.toggle('aberto', painelAberto);
    document.getElementById('btn-toggle-painel')?.classList.toggle('ativo', painelAberto);
    cena.background.setHex(0x0c0a16);
    cena.fog.color.setHex(0x100c1e);
    cena.fog.near = 6.5;
    cena.fog.far = 16.0;
    atualizarAvatar3D();
    sincronizarBotoesAvatar();
    const ativoQuarto = skinEspecialObj || (morador.estado.classe === 'guerreiro' ? guerreiro : mago);
    const qOffsetX = (painelAberto && !ehMob) ? 0.34 : 0;
    const qOffsetY = (painelAberto && ehMob) ? -0.34 : 0;
    camAlvo.set(
      ativoQuarto.root.position.x + qOffsetX,
      1.08 + qOffsetY,
      ativoQuarto.root.position.z
    );
    camYaw = 0;
    camPitch = ehMob ? 0.14 : 0.12;
    camDist = ehMob ? 3.65 : 3.05;
    if (dica) dica.textContent = 'WASD / Setas para andar · Arraste para girar · Espaço: ação';
    if (tutorialPasso === 2 || tutorialPasso === 3) {
      aplicarPassoTutorial(3);
      btnTreinarEl?.classList.add('pulsa-ouro');
    } else {
      mapa.setBeaconTutorial(null);
    }
  }
  atualizarHudGeral();
  agendarOcultarDica();
  sincronizarMusicaContexto();
}

function focarLoteSincronizado(faccao = morador.estado.faccao, animar = false) {
  const idxAtual = morador.estado.lotIdx ?? morador.estado.loteLocal;
  const res = mapa.focarJogador(
    morador.estado.arroba,
    faccao,
    idxAtual,
    morador.estado.nivelCasa,
    animar
  );
  if (res?.lote && res.lote.lotIdx !== morador.estado.loteLocal) {
    morador.setLoteLocal(res.lote.lotIdx);
  }
  return res;
}

function verificarGanhoOfflineBoasVindas() {
  const off = morador.calcularGanhoOffline();
  if (off.ciclos <= 0) return;
  toastEco(`🌙 Fora por ${off.ciclos} ciclos: +${off.ouro} Ouro · +${off.xp} XP!`);
  setTimeout(() => {
    mostrarPopupFlutuante(`+${off.ouro} Ouro · +${off.xp} XP (Offline)`, '#ffe9a8');
  }, 350);
  if (off.subiu) {
    sincronizarBonecoMapa();
    if (morador.estado.nivel >= 10) atualizarAvatar3D();
  }
}

function entrarComArroba(arrobaRaw) {
  morador.carregar(arrobaRaw || '@yngxan');
  verificarGanhoOfflineBoasVindas();
  nivelPreview = null;
  skinPreviewTemp = null;
  modalEntrada?.classList.remove('aberto');
  if (tela !== 'mapa') abrirTela('mapa');

  let primeiraVisita = false;
  try {
    primeiraVisita = !localStorage.getItem(TUTORIAL_KEY);
  } catch (_) {}

  if (mapa.garantirMoradorNoMapa) mapa.garantirMoradorNoMapa(morador.estado);
  const res = focarLoteSincronizado(morador.estado.faccao, !primeiraVisita);
  atualizarAvatar3D();
  sincronizarBotoesAvatar();
  atualizarHudGeral();
  net.conectar(snapshotRede());
  const listaOnline = net.status().online || [];
  atualizarCacheMoradoresRede(listaOnline);
  mapa.sincronizarJogadoresOnline(listaOnline, morador.estado.arroba);

  if (primeiraVisita) {
    aplicarPassoTutorial(1, { autoAbrir: true });
  } else if (res) {
    vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 16.0, pitch: 0.46 };
    mostrarCardLote(res.lote);
  }
}

// ============================================================
// EVENTOS DE UI
// ============================================================
btnIrTutorial?.addEventListener('click', () => { sfx.clique(); focarObjetivoTutorial(true); });
btnPularTutorial?.addEventListener('click', () => { sfx.clique(); pularTutorial(); });
btnDlgAutoflow?.addEventListener('click', () => { sfx.clique(); aplicarPassoTutorial(2, { autoAbrir: true }); });
const inpEntrada = document.getElementById('inp-entrada');
document.getElementById('btn-entrar-jogo')?.addEventListener('click', () => { sfx.clique(); entrarComArroba(inpEntrada?.value); });
inpEntrada?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { sfx.clique(); entrarComArroba(inpEntrada.value); } });
document.getElementById('btn-explorar-mapa')?.addEventListener('click', () => {
  sfx.clique();
  modalEntrada?.classList.remove('aberto');
  verificarGanhoOfflineBoasVindas();
  focarLoteSincronizado(morador.estado.faccao, false);
  sincronizarBonecoMapa();
  atualizarHudGeral();
  if (iniciarTutorialSePrimeiraVisita({ autoAbrir: false })) {
    setSeguirBoneco(false);
    vooAlvo = { x: 0, y: 1.5, z: 3.85, dist: 19.0, pitch: 0.46 };
  }
});

document.getElementById('btn-ir-minha-casa')?.addEventListener('click', () => {
  sfx.clique();
  setSeguirBoneco(false);
  const res = focarLoteSincronizado(morador.estado.faccao, false);
  if (res) {
    vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 16.0, pitch: 0.46 };
    mostrarCardLote(res.lote);
  }
});

btnMissoesEl?.addEventListener('click', () => {
  abrirOverlayMapa(painelMissoes?.classList.contains('aberto') ? null : 'missoes');
});
btnFecharMissoes?.addEventListener('click', () => abrirOverlayMapa(null));

btnSeguirBoneco?.addEventListener('click', () => {
  if (tela !== 'mapa') return;
  sfx.clique();
  abrirOverlayMapa(null);
  setSeguirBoneco(!seguindoBoneco);
});

document.getElementById('btn-trocar-arroba')?.addEventListener('click', () => {
  abrirOverlayMapa(null);
  sfx.abrir();
  if (inpEntrada) inpEntrada.value = morador.estado.arroba;
  modalEntrada?.classList.add('aberto');
});

document.getElementById('btn-falar-prefeito')?.addEventListener('click', () => abrirDialogoPrefeito('saudacao'));
document.getElementById('btn-fechar-dlg')?.addEventListener('click', () => abrirOverlayMapa(null));
document.querySelectorAll('[data-dlg]').forEach((b) => {
  b.addEventListener('click', () => {
    sfx.clique();
    const t = b.dataset.dlg;
    if (t === 'quarto') {
      skinPreviewTemp = 'prefeito';
      abrirTela('quarto');
      abrirDialogoPrefeito('saudacao');
    } else {
      abrirDialogoPrefeito(t);
    }
  });
});

document.getElementById('btn-voltar-mapa')?.addEventListener('click', () => abrirTela('mapa'));
document.getElementById('btn-entrar-dungeon')?.addEventListener('click', () => abrirTela('dungeon'));
document.getElementById('btn-voltar-dungeon')?.addEventListener('click', () => abrirTela('mapa'));
document.getElementById('btn-dung-renascer')?.addEventListener('click', () => {
  if (!combateDungeon.playerVivo) return;
  if (combateDungeon.andar === 1 && net.status().estado === 'online' && combateDungeon.hp <= 0) {
    toastEco('⏳ Aguardando respawn global do Boss (3s)...');
    return;
  }
  if (combateDungeon.andar >= 3) sfx.bossDragao();
  else if (combateDungeon.andar === 2) sfx.bossAranha();
  else sfx.bossLich();
  renascerBossDungeon();
});
btnCardDungeon?.addEventListener('click', () => {
  sfx.clique();
  const titulos = {
    1: '👑 DERROTEI O LICH REI',
    2: '🕷 DERROTEI A RAINHA ARANHA',
    3: '🔥 DERROTEI AURELION',
    4: '🌌 DERROTEI MALAKOR',
  };
  baixarCardStories(morador.estado, {
    titulo: titulos[combateDungeon.andar] || titulos[1],
    subtitulo: getBossCfg().nome,
    tema: 'dungeon',
  });
  toastEco('📸 Card 9:16 salvo! Poste nos Stories!');
});
document.querySelectorAll('#dung-andares .dung-andar-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.clique();
    trocarAndarDungeon(Number(btn.dataset.andar));
  });
});
document.querySelectorAll('#barra-dungeon .skill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const slot = Number(btn.dataset.skillSlot);
    if (Number.isFinite(slot)) usarSkillSlot(slot);
    else usarSkillDungeon(btn.dataset.skill);
  });
});

document.getElementById('btn-toggle-painel')?.addEventListener('click', (e) => {
  painelAberto = !painelAberto;
  painelAberto ? sfx.abrir() : sfx.fechar();
  if (painelAberto && window.innerWidth <= 720 && chatAberto) {
    setChatAberto(false);
  }
  painelLateral?.classList.toggle('aberto', tela === 'quarto' && painelAberto);
  e.currentTarget.classList.toggle('ativo', painelAberto);
});

const btnOlhoLimpoEl = document.getElementById('btn-olho-limpo');
btnOlhoLimpoEl?.addEventListener('click', () => {
  sfx.clique();
  const ativo = document.body.classList.toggle('hud-limpo');
  btnOlhoLimpoEl.classList.toggle('ativo', ativo);
  btnOlhoLimpoEl.setAttribute('aria-pressed', ativo ? 'true' : 'false');
});

document.getElementById('btn-acao')?.addEventListener('click', () => {
  acaoAvatar();
});

// Abas do painel lateral (Avatar | Rotina | Loja)
document.querySelectorAll('[data-ptab]').forEach((b) => {
  b.addEventListener('click', () => {
    sfx.clique();
    abrirAbaPainel(b.dataset.ptab);
  });
});

// Classe (Guerreiro / Mago)
document.querySelectorAll('#grid-classe button').forEach((b) => {
  b.addEventListener('click', () => {
    sfx.clique();
    skinPreviewTemp = null;
    morador.estado.classe = b.dataset.classe;
    morador.salvar();
    sincronizarBotoesAvatar();
    atualizarAvatar3D();
    atualizarHudGeral();
  });
});

// Swatches & Grids de Avatar e Loja (salva no localStorage automaticamente!)
function ligarSwatches(id, chave) {
  const el = document.getElementById(id);
  if (!el) return;
  el.querySelectorAll('.sw').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.clique();
      skinPreviewTemp = null;
      morador.setAvatar({ [chave]: Number(btn.dataset.val) });
      sincronizarBotoesAvatar();
      atualizarAvatar3D();
    });
  });
}
ligarSwatches('sw-pele', 'pele');
ligarSwatches('sw-cabelo', 'cabeloCor');
ligarSwatches('sw-roupa', 'roupaCor');

document.querySelectorAll('.c-grid[data-grupo]').forEach((grid) => {
  const chave = grid.dataset.grupo;
  grid.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      skinPreviewTemp = null;
      const patch = { [chave]: btn.dataset.val };
      // Ao escolher Feminino, tira a barba automaticamente pra ficar limpo de primeira
      if (chave === 'sexo' && btn.dataset.val === 'F') patch.barbaEstilo = 'nenhuma';
      if (chave === 'sexo') patch.skin = 'normal';
      morador.setAvatar(patch);
      sincronizarBotoesAvatar();
      atualizarAvatar3D();
    });
  });
});

document.getElementById('btn-aleatorio')?.addEventListener('click', () => {
  skinPreviewTemp = null;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  morador.setAvatar({
    skin: 'normal',
    pele: pick([0xf0c8a8, 0xd2a486, 0xa67454, 0x684532, 0xaec2c8]),
    cabeloCor: pick([0x2d201a, 0x121016, 0xd8d4ca, 0x9c3d22, 0xd4a846]),
    roupaCor: pick([0x9e927c, 0x7c282e, 0x2f3b7c, 0x32583a, 0x26232e, 0xa67c32]),
    cabeloEstilo: pick(['curto', 'longo', 'espetado', 'careca']),
    barbaEstilo: pick(['nenhuma', 'curta', 'mago']),
  });
  sincronizarBotoesAvatar();
  atualizarAvatar3D();
});

// Botões de Rotina (Escola, Trabalho, Evoluir Casa, PIN, Foco, Ciclo Automático)
document.getElementById('btn-treinar')?.addEventListener('click', executarTreinoEscola);

document.getElementById('btn-trabalhar')?.addEventListener('click', executarTrabalhoFazenda);

pilulaRotinaEl?.addEventListener('click', () => {
  sfx.clique();
  abrirTela('quarto');
  painelAberto = true;
  if (window.innerWidth <= 720 && chatAberto) setChatAberto(false);
  painelLateral?.classList.add('aberto');
  document.getElementById('btn-toggle-painel')?.classList.add('ativo');
  abrirAbaPainel('rotina');
});

document.querySelectorAll('#grid-foco [data-foco]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const novo = btn.dataset.foco;
    if (!morador.setFoco(novo)) return;
    sfx.clique();
    toastEco(`Foco: ${ROTULO_FOCO[novo] || novo}`);
    atualizarHudGeral();
  });
});

mapa.setAoConcluirFase((faseConcluida) => {
  const res = morador.processarCicloRotina(faseConcluida);
  atualizarHudGeral();

  if (tela === 'mapa' || tela === 'quarto') {
    if (faseConcluida === 'manha' && res.xpGanho > 0) {
      mostrarPopupFlutuante(`+${res.xpGanho} XP (Auto)`, '#66ffe0');
      if (res.subiu) {
        sfx.levelUp();
        sincronizarBonecoMapa();
        if (morador.estado.nivel >= 10) atualizarAvatar3D();
        setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 220);
      }
    } else if (faseConcluida === 'tarde' && res.ouroGanho > 0) {
      mostrarPopupFlutuante(`+${res.ouroGanho} Ouro (Auto)`, '#f0c456');
    } else if (faseConcluida === 'noite') {
      const msg = res.energiaGanho > 0 ? `+${res.energiaGanho} ⚡ Descanso` : `+${res.pontosClaGanho} Clã (Auto)`;
      mostrarPopupFlutuante(msg, '#9effa8');
      if (res.pontosClaGanho > 0 && net.status().estado === 'online') {
        net.enviarPontosCla({
          arroba: morador.estado.arroba,
          faccao: morador.estado.faccao,
          pontos: res.pontosClaGanho,
        });
      }
    }
  }

  window.dispatchEvent(new CustomEvent('reinos:rotina', {
    detail: { tipo: 'tick', fase: faseConcluida, res },
  }));
  if (redeIniciada) sincronizarRede();
});

document.getElementById('btn-up-estudo')?.addEventListener('click', () => {
  if (morador.melhorarEstudo()) {
    sfx.construir();
    toastEco(`Estudo Nv.${morador.estado.nivelEstudo}!`);
  } else {
    sfx.clique();
    toastEco(`Precisa de ${morador.custoEstudo()} Ouro.`);
  }
  atualizarHudGeral();
});

document.getElementById('btn-up-oficina')?.addEventListener('click', () => {
  if (morador.melhorarOficina()) {
    sfx.construir();
    toastEco(`Oficina Nv.${morador.estado.nivelOficina}!`);
  } else {
    sfx.clique();
    toastEco(`Precisa de ${morador.custoOficina()} Ouro.`);
  }
  atualizarHudGeral();
});

document.getElementById('btn-forjar-arma')?.addEventListener('click', () => {
  const res = morador.forjarArma();
  if (res.ok) {
    const nivel = res.forjaNivel;
    sfx.forjarArma?.(nivel);
    toastEco(`⚒ Arma forjada para +${nivel}! (+${nivel * 12}% Dano na Dungeon)`);
    mostrarPopupFlutuante(`⚒ ARMA FORJADA PARA +${nivel}!`, '#ffae52');
    vfxAtual().colunaNivel?.(posEfeito());
    pipeline.flash(0xffae52, 0.25);
    tremer(0.18);
    window.dispatchEvent(new CustomEvent('reinos:forja', { detail: { nivel } }));
    if (redeIniciada) sincronizarRede({ imediato: true });
  } else if (res.motivo === 'maximo') {
    sfx.bloqueado?.();
    toastEco('✨ Sua arma já está no nível máximo +10!');
  } else {
    sfx.bloqueado?.();
    toastEco(`Precisa de ${res.custo} Ouro para forjar +${res.forjaNivel + 1}.`);
  }
  atualizarHudGeral();
  atualizarHudDungeon();
});

document.getElementById('btn-up-casa')?.addEventListener('click', () => {
  if (morador.evoluirCasa()) {
    sfx.construir();
    const nomeCasa = NOMES_CASAS[morador.estado.nivelCasa - 1];
    toastEco(`🏠 Casa evoluída para ${nomeCasa}! Volte pro Mapa pra ver!`);
    mostrarPopupFlutuante(`🏠 ${nomeCasa.toUpperCase()}!`, '#ffe9a8');
    focarLoteSincronizado(morador.estado.faccao, true);
    sincronizarRede({ imediato: true });
  } else {
    sfx.clique();
    const reqNv = morador.nivelRequisitoCasa();
    if (morador.estado.nivelCasa >= 3) {
      toastEco('Casa já está no nível máximo!');
    } else if (morador.estado.nivel < reqNv) {
      toastEco(`Precisa ser Nível ${reqNv} para evoluir a Casa!`);
    } else {
      toastEco(`Precisa de ${morador.custoCasa()} Ouro.`);
    }
  }
  atualizarHudGeral();
});

document.getElementById('btn-pin')?.addEventListener('click', () => {
  sfx.clique();
  const pin = String(1000 + Math.floor(Math.random() * 9000));
  morador.setPin(pin);
  toastEco(`@ travado! PIN ${pin} protege seu ouro.`);
  atualizarHudGeral();
});

// Modal Carteira
const modalCarteira = document.getElementById('modal-carteira');
const canvasCarteira = document.getElementById('canvas-carteira');

function abrirModalCarteira() {
  sfx.abrir();
  const telaAntes = tela;
  if (tela !== 'quarto') {
    mapa.grupo.visible = false;
    grupoQuarto.visible = true;
    cena.background.setHex(0x0c0a16);
    cena.fog.color.setHex(0x100c1e);
    atualizarAvatar3D();
    camera.position.set(0, 1.2, 3.1);
    camera.lookAt(0, 1.05, 0.25);
  }
  pipeline.render(cena, camera);
  const foto = canvas.toDataURL('image/png');
  desenharCarteiraCanvas(canvasCarteira, morador.estado, foto);
  modalCarteira?.classList.add('aberto');

  if (telaAntes === 'mapa') {
    grupoQuarto.visible = false;
    mapa.grupo.visible = true;
    mapa.setPeriodo(mapa.estado.periodo, cena);
  }
}

document.getElementById('btn-abrir-carteira')?.addEventListener('click', abrirModalCarteira);
document.getElementById('btn-fechar-carteira')?.addEventListener('click', () => {
  sfx.fechar();
  modalCarteira?.classList.remove('aberto');
});
modalCarteira?.addEventListener('click', (e) => {
  if (e.target === modalCarteira) {
    sfx.fechar();
    modalCarteira.classList.remove('aberto');
  }
});
document.getElementById('btn-baixar-carteira')?.addEventListener('click', () => {
  sfx.clique();
  const link = document.createElement('a');
  link.download = `carteira-${morador.estado.arroba.replace('@', '')}.png`;
  link.href = canvasCarteira.toDataURL('image/png');
  link.click();
});
document.getElementById('btn-card-carteira')?.addEventListener('click', () => {
  sfx.clique();
  baixarCardStories(morador.estado, {
    titulo: 'MORADOR DA MURALHA',
    tema: 'morador',
  });
  toastEco('📸 Card 9:16 salvo! Poste nos Stories!');
});

// Gaveta ⚙ Demo (fechada por padrão — só pra testes e gravação de Reels!)
const toggleDemo = () => {
  if (gavetaDemo?.classList.contains('aberto')) abrirOverlayMapa(null);
  else abrirOverlayMapa('demo');
};
document.getElementById('btn-demo-mapa')?.addEventListener('click', toggleDemo);
document.getElementById('btn-demo-quarto')?.addEventListener('click', toggleDemo);
document.getElementById('btn-fechar-demo')?.addEventListener('click', () => abrirOverlayMapa(null));

document.querySelectorAll('[data-fase]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.clique();
    mapa.setFaseRotina(btn.dataset.fase, tela === 'mapa' ? cena : false);
    sincronizarBotoesDemoFase();
    atualizarHudGeral();
    sincronizarMusicaContexto();
  });
});
document.getElementById('demo-imp-menos')?.addEventListener('click', () => {
  sfx.clique();
  mapa.setImposto(mapa.estado.imposto - 5);
  atualizarHudGeral();
});
document.getElementById('demo-imp-mais')?.addEventListener('click', () => {
  sfx.clique();
  mapa.setImposto(mapa.estado.imposto + 5);
  atualizarHudGeral();
});
document.getElementById('demo-guerra')?.addEventListener('click', () => {
  if (tela !== 'mapa') abrirTela('mapa');
  setSeguirBoneco(false);
  abrirOverlayMapa(null);
  vooAlvo = { x: 0, y: 1.4, z: 0, dist: 23.0, pitch: 0.50 };
  sfx.guerra();

  const stRede = net.status();
  const ehOnline = stRede.estado === 'online';
  let forcaSolaris = 45;
  let forcaUmbra = 40;
  if (ehOnline && stRede.placar) {
    forcaSolaris = stRede.placar.solaris || 0;
    forcaUmbra = stRede.placar.umbra || 0;
  } else {
    const e = morador.estado;
    const minhaForca = (e.pontosCla || 0) + (e.nivel || 1) * 10;
    if (e.faccao === 'umbra') forcaUmbra = Math.max(forcaUmbra, minhaForca + 40);
    else forcaSolaris = Math.max(forcaSolaris, minhaForca + 45);
  }

  mapa.iniciarGuerra((me) => {
    atualizarHudGeral();
    sincronizarMusicaContexto();
    if (net.status().estado === 'online') {
      net.enviarResolverGuerra({ imposto: me.imposto });
    } else {
      mostrarResultadoGuerra({
        vencedor: me.vencedorUltimo,
        forcaSolaris: me.forcaSolarisUltimo,
        forcaUmbra: me.forcaUmbraUltimo,
        placar: { solaris: forcaSolaris, umbra: forcaUmbra },
        mvps: gerarMvpsLocais(),
      });
    }
  }, { forcaSolaris, forcaUmbra });
  atualizarHudGeral();
  sincronizarMusicaContexto();
});
document.getElementById('demo-nv1')?.addEventListener('click', () => {
  sfx.clique();
  nivelPreview = 1;
  atualizarAvatar3D();
  renderizarChat();
  atualizarBadgeMissoes();
});
document.getElementById('demo-nv10')?.addEventListener('click', () => {
  sfx.clique();
  nivelPreview = 10;
  atualizarAvatar3D();
  renderizarChat();
  atualizarBadgeMissoes();
});
document.getElementById('demo-sol')?.addEventListener('click', () => {
  sfx.clique();
  morador.estado.faccao = 'solaris';
  morador.salvar();
  atualizarAvatar3D();
  if (tela === 'mapa') {
    const res = focarLoteSincronizado('solaris', true);
    if (res) vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 14.0, pitch: 0.48 };
  }
  if (tutorialPasso === 2) aplicarPassoTutorial(2);
  atualizarHudGeral();
});
document.getElementById('demo-umb')?.addEventListener('click', () => {
  sfx.clique();
  morador.estado.faccao = 'umbra';
  morador.salvar();
  atualizarAvatar3D();
  if (tela === 'mapa') {
    const res = focarLoteSincronizado('umbra', true);
    if (res) vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 14.0, pitch: 0.48 };
  }
  if (tutorialPasso === 2) aplicarPassoTutorial(2);
  atualizarHudGeral();
});
document.getElementById('demo-prefeito')?.addEventListener('click', () => {
  sfx.clique();
  skinPreviewTemp = 'prefeito';
  abrirOverlayMapa(null);
  if (tela !== 'quarto') abrirTela('quarto');
  else {
    sincronizarBotoesAvatar();
    atualizarAvatar3D();
  }
});
document.getElementById('demo-reiniciar-tutorial')?.addEventListener('click', () => { sfx.clique(); reiniciarTutorial(); });

const demoPopInfoEl = document.getElementById('demo-pop-info');
let timerToastEvolucao = null;
window.addEventListener('reinos:evolucao_cidade', (ev) => {
  const d = ev?.detail || {};
  const nv = d.nvPrefeitura || 1;
  sfx.evolucaoPrefeitura(nv);
  const tit = String(d.tituloPrefeitura || 'Vila Fundadora').toUpperCase();
  const msg = `🏛 PREFEITURA EVOLUIU PARA NV.${nv} · ${tit}!`;
  toastEco(msg);
  let el = document.getElementById('toast-evolucao');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-evolucao';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.remove('ativo');
  void el.offsetWidth;
  el.classList.add('ativo');
  if (timerToastEvolucao) clearTimeout(timerToastEvolucao);
  timerToastEvolucao = setTimeout(() => {
    el.classList.remove('ativo');
    timerToastEvolucao = null;
  }, 3400);
  atualizarHudGeral();
});

function aplicarSimulacaoIlhaDemo(qtdPorLado) {
  sfx.clique();
  if (tela !== 'mapa') abrirTela('mapa');
  setSeguirBoneco(false);
  const res = mapa.simularPorLado
    ? mapa.simularPorLado(qtdPorLado)
    : mapa.simularPopulacao(qtdPorLado * 2);
  document.querySelectorAll('[data-pop]').forEach((b) => {
    b.classList.toggle('ativo', Number(b.dataset.pop) === qtdPorLado);
  });
  const infoInfra = mapa.getNivelInfra ? mapa.getNivelInfra() : (res?.infoInfra || { nvPrefeitura: 1 });
  if (demoPopInfoEl) {
    demoPopInfoEl.textContent = `Lv.${infoInfra.nvPrefeitura || 1} · ${qtdPorLado.toLocaleString('pt-BR')}/lado`;
  }
  if (!(vooAlvo && vooAlvo.travaPrefeitura)) {
    if (qtdPorLado <= 0) {
      vooAlvo = { x: 0, y: 1.2, z: 0, dist: 38.0, pitch: 0.50, yaw: 0 };
    } else {
      const raio = mapa.getRaioExpansao ? mapa.getRaioExpansao() : 46;
      const pitch = qtdPorLado >= 50000 ? 1.04 : (qtdPorLado >= 10000 ? 0.90 : (qtdPorLado >= 1000 ? 0.80 : (qtdPorLado >= 500 ? 0.74 : 0.68)));
      const aspect = Math.max(0.5, camera.aspect || 1);
      const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const distX = (raio * 1.08) / (tanHalfV * aspect);
      const distZ = (raio * 1.12) / (tanHalfV * Math.sin(pitch));
      const dist = Math.min(maxCamDistMapa(), Math.max(distX, distZ));
      vooAlvo = { x: 0, y: 1.2, z: 0, dist, pitch, yaw: 0 };
    }
  }
  atualizarPlacarTopo();
  atualizarHudGeral();
}
for (const marco of [0, 100, 500, 1000, 5000, 10000, 50000, 100000]) {
  document.getElementById(`demo-pop-${marco}`)?.addEventListener('click', () => aplicarSimulacaoIlhaDemo(marco));
}
document.getElementById('demo-ver-prefeitura')?.addEventListener('click', () => {
  sfx.clique();
  if (tela !== 'mapa') abrirTela('mapa');
  setSeguirBoneco(false);
  camAlvo.set(0, 6, 0);
  camDist = 34;
  camPitch = 0.42;
  camYaw = 0;
  vooAlvo = { x: 0, y: 6, z: 0, dist: 34, pitch: 0.42, yaw: 0, travaPrefeitura: true };
});

// ============================================================
// CONTROLES DE CÂMERA + MULTI-TOUCH + RAYCASTER DE CLIQUE
// ============================================================
const raycaster = new THREE.Raycaster();
const mouseNDC = new THREE.Vector2();
const ponteirosAtivos = new Map();
let arrastando = false, paneando = false, downX = 0, downY = 0, lastX = 0, lastY = 0;
let pincaDistAnt = null, pincaAngAnt = null, pincaCentroAnt = null, touchTeveMulti = false;

function projetarNoPlanoCamera(mx, mz) {
  const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
  return {
    x: mx * cos + mz * sin,
    z: -mx * sin + mz * cos,
  };
}

function dadosPinca() {
  const [p1, p2] = [...ponteirosAtivos.values()];
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return {
    dist: Math.hypot(dx, dy),
    ang: Math.atan2(dy, dx),
    cx: (p1.x + p2.x) * 0.5,
    cy: (p1.y + p2.y) * 0.5,
  };
}

const _planoCasasClick = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);
const _pontoCasaClick = new THREE.Vector3();

function tratarCliqueMapa(clientX, clientY) {
  if (tela !== 'mapa' || modalEntrada?.classList.contains('aberto')) return;
  const rect = canvas.getBoundingClientRect();
  mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  let hit = mapa.selecionarPorRay(raycaster);
  if (!hit && raycaster.ray.intersectPlane(_planoCasasClick, _pontoCasaClick)) {
    const casa = mapa.buscarCasaEmPonto?.(_pontoCasaClick.x, _pontoCasaClick.z);
    if (casa) hit = { tipoClick: 'lote', lote: casa, ponto: _pontoCasaClick.clone() };
  }
  if (!hit) return;
  sfx.clique();
  if (hit.ponto) {
    const corClique = hit.tipoClick === 'prefeito' ? 0xffe9a8 : (COR_FACCAO[hit.faccao || hit.lote?.faccao || hit.jogador?.faccao] || 0xffe9a8);
    vfxMapa.clique(hit.ponto, corClique);
    ondaEm(hit.ponto, 0.25);
  }
  if (hit.tipoClick === 'prefeito') {
    abrirDialogoPrefeito('saudacao');
  } else if (hit.tipoClick === 'lote') {
    setSeguirBoneco(false);
    const lote = resolverDadosCasaMapa(hit.lote);
    vooAlvo = { x: lote.x, y: 1.0, z: lote.z, dist: 16.0, pitch: 0.46 };
    mostrarCardLote(lote);
  } else if (hit.tipoClick === 'jogador_online') {
    setSeguirBoneco(false);
    const j = hit.jogador || {};
    const faccao = j.faccao === 'umbra' ? 'umbra' : 'solaris';
    const lotIdx = Math.max(0, Math.trunc(Number(j.lotIdx ?? j.loteLocal ?? j.lote ?? 0) || 0));
    const pos = mapa.obterPosicaoLote ? mapa.obterPosicaoLote(faccao, lotIdx) : { x: hit.ponto?.x || 0, z: hit.ponto?.z || 0 };
    const lote = {
      ...pos,
      faccao,
      lotIdx,
      loteLocal: lotIdx,
      numeroGlobal: lotIdx + 1,
      ocupado: true,
      ehJogador: false,
      dono: j.arroba || hit.arroba || '@morador',
      nivel: j.nivel || 1,
      classe: j.classe === 'guerreiro' ? 'guerreiro' : 'mago',
      nivelCasa: j.nivelCasa || j.casaNivel || 1,
    };
    vooAlvo = { x: lote.x, y: 1.0, z: lote.z, dist: 16.0, pitch: 0.46 };
    mostrarCardLote(lote);
  } else if (hit.tipoClick === 'escola') {
    setSeguirBoneco(false);
    vooAlvo = { x: hit.x, y: 1.4, z: hit.z, dist: 14.5, pitch: 0.44 };
    mostrarCardEscola(hit);
  } else if (hit.tipoClick === 'fazenda') {
    setSeguirBoneco(false);
    vooAlvo = { x: hit.x, y: 1.2, z: hit.z, dist: 15.5, pitch: 0.44 };
    mostrarCardFazenda(hit);
  } else if (hit.tipoClick === 'obra') {
    setSeguirBoneco(false);
    vooAlvo = { x: hit.x, y: 1.5, z: hit.z, dist: 14.5, pitch: 0.44 };
    abrirCardObra(hit.faccao);
  } else if (hit.tipoClick === 'meu_boneco') {
    setSeguirBoneco(true);
  } else if (hit.tipoClick === 'dungeon') {
    abrirTela('dungeon');
  } else if (hit.tipoClick === 'boss_mundo') {
    setSeguirBoneco(false);
    combateDungeon.andar = hit.bossId === 'malakor' ? 4 : 3;
    abrirTela('dungeon');
    renascerBossDungeon();
  } else if (hit.tipoClick === 'arena_pvp') {
    setSeguirBoneco(false);
    vooAlvo = { x: 0, y: 1.5, z: 20, dist: 16.0, pitch: 0.45 };
    abrirArenaPvp();
  } else if (hit.tipoClick === 'mob_floresta') {
    const res = mapa.abaterMobFloresta?.(hit.mobId);
    if (res?.ok) {
      tremer(0.18);
      if (hit.ponto) vfxMapa.clique(hit.ponto, COR_FACCAO[morador.estado.faccao] || 0xffe9a8);
      morador.ganharOuro(res.recompensaOuro);
      const { subiu } = morador.ganharXP(res.recompensaXp);
      atualizarHudGeral();
      sincronizarBonecoMapa();
      mostrarPopupFlutuante(
        `⚔ Abateu ${res.nome}! +${res.recompensaOuro} Ouro · +${res.recompensaXp} XP`,
        '#ffe9a8'
      );
      if (subiu) {
        setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#66ffe0'), 260);
      }
      if (net.status().estado === 'online') {
        net.enviarTrabalhoFeito({
          faccao: morador.estado.faccao,
          trabalho: 'cacador',
          recurso: 'comida',
          ouro: res.recompensaOuro,
        });
      }
      window.dispatchEvent(new CustomEvent('reinos:caca', {
        detail: { nome: res.nome, ouro: res.recompensaOuro, xp: res.recompensaXp },
      }));
    }
  }
}

const dungeonTouchMov = { ativo: false, dx: 0, dy: 0, alvo: null };
const _planoChaoDungeon = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _pontoArenaTmp = new THREE.Vector3();

function definirAlvoToqueArena(clientX, clientY) {
  if (tela !== 'dungeon' || !combateDungeon.playerVivo) return;
  const rect = canvas.getBoundingClientRect();
  mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  if (raycaster.ray.intersectPlane(_planoChaoDungeon, _pontoArenaTmp)) {
    const clamped = clampArenaPos(_pontoArenaTmp.x, _pontoArenaTmp.z, ARENA_PLAYER_RAIO);
    dungeonTouchMov.alvo = { x: clamped.x, z: clamped.z };
    vfxDungeon.clique(clamped, 0x66ffe0);
  }
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    ponteirosAtivos.set(e.pointerId, { x: e.clientX, y: e.clientY, downX: e.clientX, downY: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    vooAlvo = null;
    if (ponteirosAtivos.size === 1) {
      touchTeveMulti = false;
      pincaDistAnt = null;
      pincaAngAnt = null;
      pincaCentroAnt = null;
      if (tela === 'dungeon') {
        dungeonTouchMov.ativo = true;
        dungeonTouchMov.dx = 0;
        dungeonTouchMov.dy = 0;
      }
    } else if (ponteirosAtivos.size >= 2) {
      touchTeveMulti = true;
      dungeonTouchMov.ativo = false;
      dungeonTouchMov.dx = 0;
      dungeonTouchMov.dy = 0;
      seguirZoomAlvo = null;
      const g = dadosPinca();
      pincaDistAnt = g.dist;
      pincaAngAnt = g.ang;
      pincaCentroAnt = { x: g.cx, y: g.cy };
    }
    return;
  }

  arrastando = true;
  paneando = tela === 'mapa' && (e.button === 2 || e.button === 1 || e.shiftKey);
  downX = lastX = e.clientX;
  downY = lastY = e.clientY;
  vooAlvo = null;
  if (paneando) setSeguirBoneco(false);
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') {
    const p = ponteirosAtivos.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;

    if (tela === 'mapa') {
      if (ponteirosAtivos.size === 1 && !touchTeveMulti) {
        if (seguindoBoneco) setSeguirBoneco(false);
        vooAlvo = null;
        const escala = camDist * 0.0018;
        const dir = projetarNoPlanoCamera(-dx * escala, -dy * escala);
        const lim = maxCamPanMapa();
        camAlvo.x = THREE.MathUtils.clamp(camAlvo.x + dir.x, -lim.x, lim.x);
        camAlvo.z = THREE.MathUtils.clamp(camAlvo.z + dir.z, lim.zMin, lim.zMax);
      } else if (ponteirosAtivos.size >= 2) {
        const g = dadosPinca();
        if (pincaDistAnt != null && g.dist > 1) {
          camDist = THREE.MathUtils.clamp(camDist * (pincaDistAnt / g.dist), 3.5, maxCamDistMapa());
          let dAng = g.ang - pincaAngAnt;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          const dCx = g.cx - pincaCentroAnt.x;
          const dCy = g.cy - pincaCentroAnt.y;
          camYaw -= dAng + dCx * 0.003;
          camPitch = THREE.MathUtils.clamp(camPitch + dCy * 0.004, 0.08, 1.28);
        }
        pincaDistAnt = g.dist;
        pincaAngAnt = g.ang;
        pincaCentroAnt = { x: g.cx, y: g.cy };
      }
    } else if (tela === 'dungeon') {
      if (ponteirosAtivos.size === 1 && !touchTeveMulti) {
        const ox = e.clientX - p.downX;
        const oy = e.clientY - p.downY;
        if (Math.hypot(ox, oy) > 8) {
          dungeonTouchMov.ativo = true;
          dungeonTouchMov.dx = ox;
          dungeonTouchMov.dy = oy;
          dungeonTouchMov.alvo = null;
        }
      } else if (ponteirosAtivos.size >= 2) {
        const g = dadosPinca();
        if (pincaDistAnt != null && g.dist > 1) {
          camDist = THREE.MathUtils.clamp(camDist * (pincaDistAnt / g.dist), 6.5, 17.5);
          let dAng = g.ang - pincaAngAnt;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          const dCx = g.cx - pincaCentroAnt.x;
          const dCy = g.cy - pincaCentroAnt.y;
          camYaw -= dAng + dCx * 0.003;
          camPitch = THREE.MathUtils.clamp(camPitch + dCy * 0.004, 0.08, 0.72);
        }
        pincaDistAnt = g.dist;
        pincaAngAnt = g.ang;
        pincaCentroAnt = { x: g.cx, y: g.cy };
      }
    } else {
      camYaw -= dx * 0.008;
      camPitch = Math.max(-0.14, Math.min(0.66, camPitch + dy * 0.006));
    }
    return;
  }

  if (!arrastando) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  if (paneando && tela === 'mapa') {
    const escala = camDist * 0.0015;
    const dir = projetarNoPlanoCamera(-dx * escala, -dy * escala);
    const lim = maxCamPanMapa();
    camAlvo.x = THREE.MathUtils.clamp(camAlvo.x + dir.x, -lim.x, lim.x);
    camAlvo.z = THREE.MathUtils.clamp(camAlvo.z + dir.z, lim.zMin, lim.zMax);
    return;
  }
  camYaw -= dx * 0.008;
  const minP = tela === 'mapa' ? 0.08 : (tela === 'dungeon' ? 0.08 : -0.14);
  const maxP = tela === 'mapa' ? 1.28 : (tela === 'dungeon' ? 0.72 : 0.66);
  camPitch = Math.max(minP, Math.min(maxP, camPitch + dy * 0.006));
  if (Math.abs(dy) > 0) seguirZoomAlvo = null;
});

function finalizarToque(e, dispararClique) {
  const p = ponteirosAtivos.get(e.pointerId);
  ponteirosAtivos.delete(e.pointerId);
  pincaDistAnt = null;
  pincaAngAnt = null;
  pincaCentroAnt = null;
  if (ponteirosAtivos.size === 0) {
    dungeonTouchMov.ativo = false;
    dungeonTouchMov.dx = 0;
    dungeonTouchMov.dy = 0;
  }
  if (dispararClique && ponteirosAtivos.size === 0 && !touchTeveMulti && p) {
    const moveDist = Math.hypot(e.clientX - p.downX, e.clientY - p.downY);
    if (moveDist < 10) {
      if (tela === 'dungeon') definirAlvoToqueArena(e.clientX, e.clientY);
      else tratarCliqueMapa(e.clientX, e.clientY);
    }
  }
  if (ponteirosAtivos.size === 0) touchTeveMulti = false;
}

canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') {
    finalizarToque(e, true);
    return;
  }
  if (!arrastando) return;
  const eraPan = paneando;
  arrastando = false;
  paneando = false;
  const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
  // Se foi clique limpo com botão esquerdo (sem arrastar nem panear) no Mapa, dispara Raycaster!
  if (!eraPan && e.button === 0 && moveDist < 7) {
    tratarCliqueMapa(e.clientX, e.clientY);
  }
});
canvas.addEventListener('pointercancel', (e) => {
  if (e.pointerType === 'touch') {
    finalizarToque(e, false);
    return;
  }
  arrastando = false;
  paneando = false;
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  vooAlvo = null;
  seguirZoomAlvo = null;
  const minD = tela === 'mapa' ? 3.5 : (tela === 'dungeon' ? 6.5 : 1.7);
  const maxD = tela === 'mapa' ? maxCamDistMapa() : (tela === 'dungeon' ? 17.5 : 4.8);
  const fator = tela === 'mapa' ? Math.max(0.012, camDist * 0.00075) : (tela === 'dungeon' ? 0.008 : 0.002);
  camDist = Math.max(minD, Math.min(maxD, camDist + e.deltaY * fator));
}, { passive: false });

const teclas = new Set();
window.addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;
  teclas.add(e.code);
  if (e.code === 'KeyV') {
    modoTela = (modoTela + 1) % MODOS_TELA.length;
    aplicarModoTela();
    toastEco(`📺 Modo de tela: ${MODOS_TELA[modoTela].nome}`);
  }
  if (e.code === 'Space' && tela === 'quarto') {
    e.preventDefault();
    acaoAvatar();
  }
  if (tela === 'dungeon') {
    if (e.code === 'Digit1' || e.code === 'Space') { e.preventDefault(); usarSkillSlot(0); }
    else if (e.code === 'Digit2') usarSkillSlot(1);
    else if (e.code === 'Digit3') usarSkillSlot(2);
    else if (e.code === 'Digit4') usarSkillSlot(3);
  }
});
window.addEventListener('keyup', (e) => teclas.delete(e.code));

function getDimensoesViewport() {
  const vw = window.innerWidth, vh = window.innerHeight;
  if (document.body.classList.contains('modo-reels')) {
    const h = Math.max(320, Math.floor(Math.min(vh, (vw * 16) / 9)));
    const w = Math.max(180, Math.floor((h * 9) / 16));
    return { w, h, reels: true };
  }
  return { w: vw, h: vh, reels: false };
}

function onResize() {
  const { w, h, reels } = getDimensoesViewport();
  if (reels) {
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    if (rotulos3dEl) {
      rotulos3dEl.style.width = `${w}px`;
      rotulos3dEl.style.height = `${h}px`;
    }
    if (dungeonDanosEl) {
      dungeonDanosEl.style.width = `${w}px`;
      dungeonDanosEl.style.height = `${h}px`;
    }
  } else {
    canvas.style.width = '';
    canvas.style.height = '';
    if (rotulos3dEl) {
      rotulos3dEl.style.width = '';
      rotulos3dEl.style.height = '';
    }
    if (dungeonDanosEl) {
      dungeonDanosEl.style.width = '';
      dungeonDanosEl.style.height = '';
    }
  }
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  pipeline.resize(w, h);
  vfxMapa.setEscala(pipeline.getAltura());
  vfxQuarto.setEscala(pipeline.getAltura());
  vfxDungeon.setEscala(pipeline.getAltura());
}

function setModoReels(ativo) {
  const ligar = !!ativo;
  if (ligar) {
    abrirOverlayMapa(null);
    if (chatAberto) setChatAberto(false);
    if (painelLateral) painelLateral.classList.remove('aberto');
  }
  document.body.classList.toggle('modo-reels', ligar);
  onResize();
}

document.getElementById('demo-reels')?.addEventListener('click', () => {
  sfx.clique();
  setModoReels(true);
});
document.getElementById('btn-sair-reels')?.addEventListener('click', () => {
  sfx.clique();
  setModoReels(false);
});
document.getElementById('reels-btn-fase')?.addEventListener('click', () => {
  sfx.clique();
  const ordem = ['manha', 'tarde', 'noite'];
  const idx = ordem.indexOf(mapa.estado.faseRotina);
  const prox = ordem[(idx + 1) % ordem.length];
  mapa.setFaseRotina(prox, tela === 'mapa' ? cena : false);
  sincronizarBotoesDemoFase();
  atualizarHudGeral();
  sincronizarMusicaContexto();
});
let reelsCidadeIdx = 0;
document.getElementById('reels-btn-cidade')?.addEventListener('click', () => {
  const marcos = [0, 1000, 100000];
  reelsCidadeIdx = (reelsCidadeIdx + 1) % marcos.length;
  aplicarSimulacaoIlhaDemo(marcos[reelsCidadeIdx]);
});
document.getElementById('reels-btn-cine')?.addEventListener('click', () => {
  sfx.clique();
  if (cine) pararCinematica();
  else iniciarCinematica();
});

// ============================================================
// ARENA PVP 1v1 JOGÁVEL (COLISEU)
// ============================================================
const modalPvp = document.getElementById('modal-pvp');
const pvpCardHeroi = document.getElementById('pvp-card-heroi');
const pvpCardRival = document.getElementById('pvp-card-rival');
const pvpHeroiNome = document.getElementById('pvp-heroi-nome');
const pvpHeroiMeta = document.getElementById('pvp-heroi-meta');
const pvpHeroiHpFill = document.getElementById('pvp-heroi-hp-fill');
const pvpHeroiHpTxt = document.getElementById('pvp-heroi-hp-txt');
const pvpRivalNome = document.getElementById('pvp-rival-nome');
const pvpRivalMeta = document.getElementById('pvp-rival-meta');
const pvpRivalHpFill = document.getElementById('pvp-rival-hp-fill');
const pvpRivalHpTxt = document.getElementById('pvp-rival-hp-txt');
const pvpPoteInfo = document.getElementById('pvp-pote-info');
const btnPvpIniciar = document.getElementById('btn-pvp-iniciar');
const pvpSkillsWrap = document.getElementById('pvp-skills');
const pvpLogEl = document.getElementById('pvp-log');
const pvpResultadoEl = document.getElementById('pvp-resultado');
const pvpResTitEl = document.getElementById('pvp-res-tit');
const pvpResSubEl = document.getElementById('pvp-res-sub');
const btnPvpCard = document.getElementById('btn-pvp-card');

const NOMES_RIVAIS_PVP = [
  'Sir Kaelen', 'Lyra das Cinzas', 'Varek Corvo', 'Nyx Arcana', 'Dorian Lâmina', 'Selene Eclipse',
];

const combatePvp = {
  aposta: 0,
  emDuelo: false,
  playerHp: 240,
  playerHpMax: 240,
  rival: { nome: 'Sir Kaelen', nivel: 1, classe: 'guerreiro', faccao: 'umbra', hp: 260, hpMax: 260 },
  escudoT: 0,
  atordoadoT: 0,
  rivalAtkT: 1.8,
  cooldowns: {},
  timerLoop: null,
};

function gerarRivalPvp() {
  const e = morador.estado;
  const nv = Math.max(1, Number(e.nivel) || 1);
  const facRival = e.faccao === 'umbra' ? 'solaris' : 'umbra';
  const clsRival = e.classe === 'guerreiro' ? 'mago' : 'guerreiro';
  const nome = NOMES_RIVAIS_PVP[Math.floor(Math.random() * NOMES_RIVAIS_PVP.length)];
  const pMax = getPlayerHpMax();
  const rMax = Math.round(pMax * 1.15);
  return { nome, nivel: nv, classe: clsRival, faccao: facRival, hp: rMax, hpMax: rMax };
}

function atualizarPotePvp() {
  const a = combatePvp.aposta;
  if (!pvpPoteInfo) return;
  if (a <= 0) {
    pvpPoteInfo.textContent = 'Treino amistoso · +40 Pontos pro Clã ao vencer';
  } else {
    const bruto = a * 2;
    const liq = Math.round(bruto * 0.92);
    pvpPoteInfo.textContent = `Pote: ${bruto} Ouro (-8% taxa = ${liq} Ouro pro vencedor) · +40 Pts Clã`;
  }
}

function atualizarUiPvp() {
  const e = morador.estado;
  const facHeroi = e.faccao === 'umbra' ? 'umbra' : 'solaris';
  if (pvpCardHeroi) pvpCardHeroi.className = `pvp-lutador ${facHeroi}`;
  if (pvpCardRival) pvpCardRival.className = `pvp-lutador ${combatePvp.rival.faccao}`;

  if (pvpHeroiNome) pvpHeroiNome.textContent = e.arroba;
  if (pvpHeroiMeta) {
    const clsTxt = getClasseDungeon() === 'guerreiro' ? 'Guerreiro' : 'Mago';
    const escTxt = combatePvp.escudoT > 0 ? ` · 🛡 ${combatePvp.escudoT.toFixed(1)}s` : '';
    pvpHeroiMeta.textContent = `Nv.${e.nivel} · ${clsTxt} · ${facHeroi === 'umbra' ? 'Umbra' : 'Solaris'}${escTxt}`;
  }
  const pPct = Math.max(0, Math.min(100, (combatePvp.playerHp / Math.max(1, combatePvp.playerHpMax)) * 100));
  if (pvpHeroiHpFill) pvpHeroiHpFill.style.width = `${pPct}%`;
  if (pvpHeroiHpTxt) pvpHeroiHpTxt.textContent = `${combatePvp.playerHp} / ${combatePvp.playerHpMax}`;

  const rv = combatePvp.rival;
  if (pvpRivalNome) pvpRivalNome.textContent = rv.nome;
  if (pvpRivalMeta) {
    const stunTxt = combatePvp.atordoadoT > 0 ? ` · 💫 ${combatePvp.atordoadoT.toFixed(1)}s` : '';
    pvpRivalMeta.textContent = `Nv.${rv.nivel} · ${rv.classe === 'guerreiro' ? 'Guerreiro' : 'Mago'} · ${rv.faccao === 'umbra' ? 'Umbra' : 'Solaris'}${stunTxt}`;
  }
  const rPct = Math.max(0, Math.min(100, (rv.hp / Math.max(1, rv.hpMax)) * 100));
  if (pvpRivalHpFill) pvpRivalHpFill.style.width = `${rPct}%`;
  if (pvpRivalHpTxt) pvpRivalHpTxt.textContent = `${rv.hp} / ${rv.hpMax}`;

  document.querySelectorAll('#pvp-apostas .pvp-aposta-btn').forEach((btn) => {
    btn.classList.toggle('ativo', Number(btn.dataset.aposta) === combatePvp.aposta);
    btn.disabled = combatePvp.emDuelo;
  });
  atualizarPotePvp();

  const kit = getKitDungeon();
  document.querySelectorAll('#pvp-skills .pvp-skill-btn').forEach((btn, idx) => {
    const sk = kit[idx];
    if (!sk) return;
    const rem = combatePvp.cooldowns[sk.id] || 0;
    const nom = btn.querySelector('.pvp-sk-nom');
    const cdTxt = btn.querySelector('.pvp-sk-cd');
    const cdBar = btn.querySelector('.skill-cd');
    if (nom) nom.textContent = sk.desk;
    if (cdTxt) cdTxt.textContent = rem > 0 ? `${rem.toFixed(1)}s` : `${sk.cd.toFixed(1).replace(/\.0$/, '')}s`;
    if (cdBar) cdBar.style.width = rem > 0 ? `${Math.min(100, (rem / sk.cd) * 100)}%` : '0%';
    btn.disabled = !combatePvp.emDuelo || rem > 0;
  });
}

function pararLoopPvp() {
  if (combatePvp.timerLoop) {
    clearInterval(combatePvp.timerLoop);
    combatePvp.timerLoop = null;
  }
}

function finalizarPvp(venceu) {
  pararLoopPvp();
  combatePvp.emDuelo = false;
  if (pvpSkillsWrap) pvpSkillsWrap.style.display = 'none';
  if (btnPvpIniciar) btnPvpIniciar.style.display = 'none';
  pvpResultadoEl?.classList.add('aberto');

  const aposta = combatePvp.aposta;
  if (venceu) {
    const premio = aposta > 0 ? Math.round(aposta * 2 * 0.92) : 0;
    if (premio > 0) morador.ganharOuro(premio);
    concederPontosCla(40);
    atualizarHudGeral();
    if (pvpResTitEl) pvpResTitEl.textContent = '🏆 CAMPEÃO DA ARENA PVP!';
    if (pvpResSubEl) {
      pvpResSubEl.textContent = premio > 0
        ? `+${premio} Ouro (após 8% taxa) · +40 Pontos pro Clã`
        : 'Treino vencido! +40 Pontos pro Clã';
    }
    if (btnPvpCard) btnPvpCard.style.display = '';
    if (pvpLogEl) pvpLogEl.textContent = `🏆 Você derrotou ${combatePvp.rival.nome}!`;
    window.dispatchEvent(new CustomEvent('reinos:pvp', {
      detail: { tipo: 'vitoria', aposta, premio, pontos: 40, rival: combatePvp.rival.nome },
    }));
  } else {
    if (pvpResTitEl) pvpResTitEl.textContent = '💀 DERROTA NO COLISEU';
    if (pvpResSubEl) {
      pvpResSubEl.textContent = 'Quase lá! Use o 🛡 Escudo na hora certa ou melhore sua arma na Forja!';
    }
    if (btnPvpCard) btnPvpCard.style.display = 'none';
    if (pvpLogEl) pvpLogEl.textContent = `💀 ${combatePvp.rival.nome} venceu este duelo. Tente uma revanche!`;
    window.dispatchEvent(new CustomEvent('reinos:pvp', {
      detail: { tipo: 'derrota', aposta, rival: combatePvp.rival.nome },
    }));
  }
  atualizarUiPvp();
}

function iniciarDueloPvp() {
  if (combatePvp.emDuelo) return;
  const aposta = combatePvp.aposta;
  if (aposta > 0 && (Number(morador.estado.ouro) || 0) < aposta) {
    sfx.bloqueado();
    if (pvpLogEl) pvpLogEl.textContent = `⚠ Ouro insuficiente! Precisa de ${aposta} Ouro para esta aposta.`;
    return;
  }
  if (aposta > 0) {
    morador.gastarOuro(aposta);
    atualizarHudGeral();
  }

  combatePvp.playerHpMax = getPlayerHpMax();
  combatePvp.playerHp = combatePvp.playerHpMax;
  combatePvp.rival = gerarRivalPvp();
  combatePvp.escudoT = 0;
  combatePvp.atordoadoT = 0;
  combatePvp.rivalAtkT = 1.8;
  combatePvp.cooldowns = {};
  combatePvp.emDuelo = true;

  pvpResultadoEl?.classList.remove('aberto');
  if (btnPvpIniciar) btnPvpIniciar.style.display = 'none';
  if (pvpSkillsWrap) pvpSkillsWrap.style.display = 'grid';
  if (pvpLogEl) pvpLogEl.textContent = `⚔ Duelo iniciado contra ${combatePvp.rival.nome}!`;
  atualizarUiPvp();

  window.dispatchEvent(new CustomEvent('reinos:pvp', {
    detail: { tipo: 'inicio', aposta, rival: combatePvp.rival.nome },
  }));

  pararLoopPvp();
  combatePvp.timerLoop = setInterval(() => {
    if (!combatePvp.emDuelo) return;
    const dt = 0.1;
    for (const k of Object.keys(combatePvp.cooldowns)) {
      if (combatePvp.cooldowns[k] > 0) {
        combatePvp.cooldowns[k] = Math.max(0, combatePvp.cooldowns[k] - dt);
      }
    }
    if (combatePvp.escudoT > 0) combatePvp.escudoT = Math.max(0, combatePvp.escudoT - dt);
    if (combatePvp.atordoadoT > 0) {
      combatePvp.atordoadoT = Math.max(0, combatePvp.atordoadoT - dt);
    } else {
      combatePvp.rivalAtkT -= dt;
      if (combatePvp.rivalAtkT <= 0) {
        combatePvp.rivalAtkT = 1.8;
        const bruto = 26 + combatePvp.rival.nivel * 4 + Math.floor(Math.random() * 14);
        const esc = combatePvp.escudoT > 0;
        const dano = esc ? Math.max(1, Math.round(bruto * 0.2)) : bruto;
        combatePvp.playerHp = Math.max(0, combatePvp.playerHp - dano);
        sfx.danoPlayer(esc);
        if (pvpLogEl) {
          pvpLogEl.textContent = esc
            ? `🛡 Escudo reduziu 80% do golpe de ${combatePvp.rival.nome}! (-${dano} HP)`
            : `💥 ${combatePvp.rival.nome} atacou (-${dano} HP)!`;
        }
        if (combatePvp.playerHp <= 0) {
          finalizarPvp(false);
          return;
        }
      }
    }
    atualizarUiPvp();
  }, 100);
}

function usarSkillPvpSlot(slotIdx) {
  if (!combatePvp.emDuelo) return;
  const sk = getKitDungeon()[slotIdx];
  if (!sk) return;
  if ((combatePvp.cooldowns[sk.id] || 0) > 0) {
    sfx.bloqueado();
    return;
  }
  combatePvp.cooldowns[sk.id] = sk.cd;

  if (sk.id === 'escudo') {
    combatePvp.escudoT = 3.2;
    sfx.escudo();
    if (pvpLogEl) pvpLogEl.textContent = '🛡 Escudo ativo! Próximos golpes reduzidos em 80%!';
    atualizarUiPvp();
    return;
  }

  const ehCrit = Math.random() < sk.crit;
  const base = sk.min + Math.random() * (sk.max - sk.min);
  const multNivel = morador.getBonusNivel().dano;
  const dano = Math.round(base * (ehCrit ? 1.45 : 1) * multNivel);
  combatePvp.rival.hp = Math.max(0, combatePvp.rival.hp - dano);

  if (sk.id === 'raio') sfx.raioArcano();
  else if (sk.id === 'explosao' || sk.id === 'meteoro') sfx.bolaFogo();
  else if (sk.id === 'terremoto') sfx.golpeArea();
  else sfx.corte();

  if (sk.id === 'terremoto') {
    combatePvp.atordoadoT = 1.4;
    if (pvpLogEl) pvpLogEl.textContent = `💥 Terremoto! -${dano} HP e ${combatePvp.rival.nome} atordoado!`;
  } else if (pvpLogEl) {
    pvpLogEl.textContent = `${sk.desk}: -${dano} HP${ehCrit ? ' CRÍTICO!' : ''}`;
  }

  if (combatePvp.rival.hp <= 0) {
    finalizarPvp(true);
    return;
  }
  atualizarUiPvp();
}

function prepararArenaPvp() {
  pararLoopPvp();
  combatePvp.emDuelo = false;
  combatePvp.playerHpMax = getPlayerHpMax();
  combatePvp.playerHp = combatePvp.playerHpMax;
  combatePvp.rival = gerarRivalPvp();
  combatePvp.escudoT = 0;
  combatePvp.atordoadoT = 0;
  combatePvp.cooldowns = {};
  pvpResultadoEl?.classList.remove('aberto');
  if (pvpSkillsWrap) pvpSkillsWrap.style.display = 'none';
  if (btnPvpIniciar) btnPvpIniciar.style.display = '';
  if (pvpLogEl) pvpLogEl.textContent = 'Escolha sua aposta e clique em INICIAR DUELO!';
  atualizarUiPvp();
}

function abrirArenaPvp() {
  if (tela !== 'mapa') abrirTela('mapa');
  abrirOverlayMapa(null);
  prepararArenaPvp();
  modalPvp?.classList.add('aberto');
  sfx.abrir();
}

function fecharArenaPvp() {
  pararLoopPvp();
  combatePvp.emDuelo = false;
  modalPvp?.classList.remove('aberto');
}

document.getElementById('btn-abrir-pvp')?.addEventListener('click', () => {
  sfx.clique();
  abrirArenaPvp();
});
document.getElementById('demo-pvp')?.addEventListener('click', () => {
  sfx.clique();
  abrirArenaPvp();
});
document.getElementById('btn-fechar-pvp')?.addEventListener('click', () => {
  sfx.fechar();
  fecharArenaPvp();
});
modalPvp?.addEventListener('click', (e) => {
  if (e.target === modalPvp) {
    sfx.fechar();
    fecharArenaPvp();
  }
});
document.querySelectorAll('#pvp-apostas .pvp-aposta-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (combatePvp.emDuelo) return;
    sfx.clique();
    combatePvp.aposta = Math.max(0, Number(btn.dataset.aposta) || 0);
    atualizarUiPvp();
  });
});
btnPvpIniciar?.addEventListener('click', iniciarDueloPvp);
document.getElementById('btn-pvp-revanche')?.addEventListener('click', () => {
  sfx.clique();
  prepararArenaPvp();
});
btnPvpCard?.addEventListener('click', () => {
  sfx.clique();
  baixarCardStories(morador.estado, {
    titulo: '⚔ CAMPEÃO DA ARENA PVP',
    subtitulo: `${morador.estado.arroba} venceu ${combatePvp.rival.nome}`,
    tema: 'arena',
  });
  toastEco('📸 Card 9:16 salvo! Poste nos Stories!');
});
document.querySelectorAll('#pvp-skills .pvp-skill-btn').forEach((btn) => {
  btn.addEventListener('click', () => usarSkillPvpSlot(Number(btn.dataset.pvpSlot)));
});

window.addEventListener('resize', onResize);
onResize();

// Inicialização no Mapa de Manhã (Escola / Treino)
mapa.setFaseRotina('manha', cena, true);
sincronizarObrasMapa();
focarLoteSincronizado(morador.estado.faccao, false);
atualizarAvatar3D();
sincronizarBotoesAvatar();
sincronizarBotoesDemoFase();
atualizarHudGeral();
agendarOcultarDica();
sincronizarMusicaContexto();

redeIniciada = true;
const arrobaUrl = new URLSearchParams(location.search).get('arroba')?.trim();
if (arrobaUrl) {
  if (inpEntrada) inpEntrada.value = arrobaUrl.startsWith('@') ? arrobaUrl : `@${arrobaUrl}`;
  entrarComArroba(arrobaUrl);
} else {
  net.conectar(snapshotRede());
}

setInterval(() => {
  if (tela === 'mapa' && net.status().estado === 'online') {
    sincronizarRede({ mover: true });
  }
}, 1600);

// =====================================================================
// 🎬 MODO CINEMÁTICA · tour de câmera que dispara todos os VFX em sequência
// Tecla C (ou botão no painel Demo, ou ?cinematica=1) · ESC para sair
// =====================================================================
const cineLegenda = document.createElement('div');
cineLegenda.id = 'cine-legenda';
cineLegenda.innerHTML = '<div class="cine-titulo"></div><div class="cine-sub"></div>';
document.body.appendChild(cineLegenda);
const cinePular = document.createElement('button');
cinePular.id = 'cine-pular';
cinePular.type = 'button';
cinePular.textContent = 'Pular ⏭';
cinePular.addEventListener('click', () => { sfx.clique(); pararCinematica(); });
document.body.appendChild(cinePular);
const cineEstilo = document.createElement('style');
cineEstilo.textContent = `
  body.cinematica > *:not(#cena):not(#cine-legenda):not(#cine-pular):not(.popup-float) { opacity: 0 !important; pointer-events: none !important; transition: opacity .6s; }
  #cine-legenda { position: fixed; left: 0; right: 0; bottom: 13%; text-align: center; z-index: 60; pointer-events: none;
    opacity: 0; transition: opacity .5s; font-family: inherit; text-shadow: 0 2px 0 #07050c, 0 0 14px rgba(0,0,0,.9); }
  #cine-legenda.visivel { opacity: 1; }
  #cine-pular { display: none; position: fixed; right: 18px; bottom: 18px; z-index: 61; cursor: pointer;
    font-family: inherit; font-size: 14px; font-weight: bold; letter-spacing: 1px; color: #ffe9a8;
    background: rgba(12, 9, 22, 0.78); border: 2px solid #c9a24a; padding: 9px 16px; box-shadow: 0 3px 0 #07050c; }
  #cine-pular:hover { background: #c9a24a; color: #120c1c; }
  body.cinematica #cine-pular { display: block; }
  #cine-legenda .cine-titulo { color: #ffe9a8; font-size: clamp(18px, 3.2vw, 34px); font-weight: bold; letter-spacing: 3px; }
  #cine-legenda .cine-sub { color: #cfe8ff; font-size: clamp(11px, 1.5vw, 15px); letter-spacing: 1.5px; margin-top: 6px; opacity: .9; }
`;
document.head.appendChild(cineEstilo);

function cineMostrarLegenda(titulo, sub = '') {
  cineLegenda.querySelector('.cine-titulo').textContent = titulo;
  cineLegenda.querySelector('.cine-sub').textContent = sub;
  cineLegenda.classList.add('visivel');
}

function loteDoJogador() {
  const atual = mapa.getLoteJogador?.();
  if (atual) return atual;
  const e = morador.estado;
  if (mapa.obterPosicaoLote) {
    return mapa.obterPosicaoLote(e.faccao, e.lotIdx ?? e.loteLocal ?? 0);
  }
  return mapa.lotes.find((l) => l.faccao === e.faccao && l.loteLocal === e.loteLocal)
    || mapa.lotes.find((l) => l.faccao === e.faccao)
    || mapa.lotes[0];
}

const posBoneco = () => {
  const p = mapa.getPosBonecoJogador();
  return [p.x, 1.0, p.z];
};

// Cada plano: duração, alvo da câmera, distância/pitch/yaw (início → fim) e ações no tempo
const CINE_ROTEIRO = [
  {
    d: 6, alvo: [0, 3.5, 0], dist: [38, 30], pitch: [0.62, 0.48], yaw: [-0.5, 0.5],
    titulo: 'REINOS DA MURALHA', sub: 'Solaris × Umbra · VFX PS1',
    acoes: [[0, () => mapa.setFaseRotina('manha', cena, true)]],
  },
  {
    d: 6, alvo: [9, 9, -6], dist: [16, 13], pitch: [0.05, 0.1], yaw: [-0.15, 0.12],
    titulo: 'SOL', sub: 'God rays · lens flare · bloom',
  },
  {
    d: 6, alvo: [-10.5, 0.9, 1.4], dist: [5.0, 3.6], pitch: [0.62, 0.42], yaw: [0.35, -0.35],
    titulo: 'FOGO SOLARIS', sub: 'Faíscas · fumaça · distorção de calor',
  },
  {
    d: 5, alvo: [10.5, 0.9, 1.4], dist: [5.0, 3.6], pitch: [0.62, 0.42], yaw: [-0.35, 0.35],
    titulo: 'CRISTAL UMBRA', sub: 'Magia ciano · brilho emissivo',
  },
  {
    d: 6, alvo: [0, 1.5, 4], dist: [30, 24], pitch: [0.32, 0.26], yaw: [-0.9, -0.3],
    titulo: 'TARDE DOURADA', sub: 'Transição suave de luz · sombras longas · color grade',
    acoes: [[0, () => mapa.setFaseRotina('tarde', cena)]],
  },
  {
    d: 5, alvo: [-16, 1, 9], dist: [17, 15], pitch: [0.55, 0.5], yaw: [0.2, 0.0],
    titulo: 'CLIQUES', sub: 'Explosão de partículas · onda de choque',
    acoes: [
      [0.6, () => { const p = { x: -19, y: 0.6, z: 7 }; vfxMapa.clique(p, 0xffa030); ondaEm(p, 0.35); }],
      [1.5, () => { const p = { x: -13, y: 0.6, z: 11 }; vfxMapa.clique(p, 0xffe9a8); ondaEm(p, 0.35); }],
      [2.4, () => { const p = { x: -16, y: 0.6, z: 13 }; vfxMapa.clique(p, 0x66ffe0); ondaEm(p, 0.35); }],
      [3.3, () => { const p = { x: -18, y: 0.6, z: 10 }; vfxMapa.clique(p, 0xffa030); ondaEm(p, 0.5); tremer(0.15); }],
    ],
  },
  {
    d: 6, alvo: posBoneco, dist: [7, 5.5], pitch: [0.35, 0.28], yaw: [0.4, -0.3],
    titulo: 'XP · OURO · LEVEL UP', sub: 'Brilho · moedas com física · flash · tremida',
    acoes: [
      [0.8, () => { sfx.xp(); vfxMapa.brilhoXP(posEfeito()); ondaEm({ ...posEfeito(), y: 0.8 }, 0.35); pipeline.flash(0x66ffe0, 0.12); }],
      [2.2, () => { sfx.moeda(); vfxMapa.moedas(posEfeito()); pipeline.flash(0xffc040, 0.12); tremer(0.12); }],
      [3.8, () => { sfx.levelUp(); vfxMapa.colunaNivel(posEfeito()); pipeline.flash(0xffd870, 0.7); ondaEm({ ...posEfeito(), y: 1.0 }, 1.0); tremer(0.5); }],
    ],
  },
  {
    d: 5, alvo: () => { const l = loteDoJogador(); return [l.x, 1.2, l.z]; }, dist: [13, 10], pitch: [0.42, 0.36], yaw: [-0.3, 0.3],
    titulo: 'CONSTRUÇÃO', sub: 'Poeira · brilho · onda',
    acoes: [[0.8, () => { const l = loteDoJogador(); if (l.casaContainer) l.animSubir = 1.0; else { vfxMapa.construcao(l); eventoVisual('construcao', { x: l.x, y: 1, z: l.z }); } }]],
  },
  {
    d: 7, alvo: [0, 2.5, 6], dist: [28, 20], pitch: [0.22, 0.3], yaw: [0.8, 0.2],
    titulo: 'NOITE', sub: 'Lua · estrelas · vagalumes · brasas das lanternas',
    acoes: [[0, () => mapa.setFaseRotina('noite', cena)]],
  },
  {
    d: 7.5, alvo: [0, 2.5, 0], dist: [26, 19], pitch: [0.5, 0.36], yaw: [-0.4, 0.5],
    titulo: 'QUEDA DA MURALHA', sub: 'Barras de cinema · flash · poeira · estilhaços · shake',
    acoes: [[0.3, () => {
      sfx.guerra();
      mapa.iniciarGuerra(() => {
        atualizarHudGeral();
        sincronizarMusicaContexto();
      });
      sincronizarMusicaContexto();
    }]],
  },
  {
    d: 4.5, alvo: [0, 8, 0], dist: [20, 26], pitch: [0.3, 0.42], yaw: [0.5, 1.0],
    titulo: 'VITÓRIA', sub: 'Fogos da facção na Prefeitura',
  },
  {
    d: 7, alvo: [0, 2, 0], dist: [32, 36], pitch: [0.5, 0.55], yaw: [1.0, 1.6],
    titulo: 'MODOS DE TELA', sub: 'PS1 → CRT → VHS (tecla V)',
    acoes: [
      [0.4, () => { modoTela = 1; aplicarModoTela(); cineMostrarLegenda('MODO CRT', 'Scanlines · grão · aberração'); }],
      [3.4, () => { modoTela = 2; aplicarModoTela(); cineMostrarLegenda('MODO VHS', 'Tracking · fita · cor desbotada'); }],
    ],
  },
];

let cine = null;

function iniciarCinematica() {
  if (cine) return;
  if (tela !== 'mapa') abrirTela('mapa');
  const modalEstavaAberto = !!modalEntrada?.classList.contains('aberto');
  modalEntrada?.classList.remove('aberto');
  abrirOverlayMapa(null);
  setSeguirBoneco(false);
  vooAlvo = null;
  cine = { idx: -1, t: 0, feitas: new Set(), modalEstavaAberto };
  document.body.classList.add('cinematica');
  proximoPlano();
}

function proximoPlano() {
  cine.idx++;
  cine.t = 0;
  cine.feitas = new Set();
  const p = CINE_ROTEIRO[cine.idx];
  if (!p) { pararCinematica(); return; }
  cineMostrarLegenda(p.titulo, p.sub);
  clearTimeout(cine.timerLeg);
  cine.timerLeg = setTimeout(() => cineLegenda.classList.remove('visivel'), Math.max(1800, p.d * 1000 - 900));
}

function pararCinematica() {
  if (!cine) return;
  clearTimeout(cine.timerLeg);
  const reabrirModal = cine.modalEstavaAberto;
  cine = null;
  try { localStorage.setItem('cinematicaVista', '1'); } catch (_) {}
  if (reabrirModal) modalEntrada?.classList.add('aberto');
  cineLegenda.classList.remove('visivel');
  document.body.classList.remove('cinematica');
  modoTela = 0;
  aplicarModoTela();
  mapa.setFaseRotina('manha', cena);
}

const _cineAlvo = new THREE.Vector3();
function atualizarCinematica(dt) {
  if (!cine) return;
  if (tela !== 'mapa') { pararCinematica(); return; }
  const p = CINE_ROTEIRO[cine.idx];
  cine.t += dt;
  for (const [i, [quando, fn]] of (p.acoes || []).entries()) {
    if (!cine.feitas.has(i) && cine.t >= quando) {
      cine.feitas.add(i);
      fn();
    }
  }
  const u = Math.min(1, cine.t / p.d);
  const e = u * u * (3 - 2 * u); // ease in-out
  const a = typeof p.alvo === 'function' ? p.alvo() : p.alvo;
  _cineAlvo.set(a[0], a[1], a[2]);
  // Dolly suave entre os planos (~0.5s) + movimento dentro do plano
  const k = 1 - Math.exp(-dt * 5);
  camAlvo.lerp(_cineAlvo, k);
  camDist += (THREE.MathUtils.lerp(p.dist[0], p.dist[1], e) - camDist) * k;
  camPitch += (THREE.MathUtils.lerp(p.pitch[0], p.pitch[1], e) - camPitch) * k;
  camYaw += (THREE.MathUtils.lerp(p.yaw[0], p.yaw[1], e) - camYaw) * k;
  if (cine.t >= p.d) proximoPlano();
}

window.addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;
  if (e.code === 'KeyC') { if (cine) pararCinematica(); else iniciarCinematica(); }
  if (e.code === 'Escape') {
    if (modalPvp?.classList.contains('aberto')) fecharArenaPvp();
    else if (document.body.classList.contains('modo-reels')) setModoReels(false);
    else if (cine) pararCinematica();
  }
});

// Botão no painel Demo
const btnGuerraDemo = document.getElementById('demo-guerra');
if (btnGuerraDemo?.parentElement) {
  const linha = document.createElement('div');
  linha.className = 'demo-row';
  const b = document.createElement('button');
  b.id = 'demo-cinematica';
  b.textContent = '🎬 Cinemática (todos os VFX)';
  b.addEventListener('click', () => { sfx.clique(); iniciarCinematica(); });
  linha.appendChild(b);
  btnGuerraDemo.parentElement.after(linha);
}
// Entrada limpa: só inicia cinemática no load se ?cinematica estiver na URL (tecla C e botão Demo continuam ativos)
if (new URLSearchParams(location.search).has('cinematica')) setTimeout(iniciarCinematica, 600);

let ultimaFaseRotina = mapa.estado.faseRotina;
let estavaEmGuerra = mapa.estado.emGuerra;
let ultimo = performance.now();
// Suavização independente do FPS: fração a andar em dt pra chegar perto do alvo na "velocidade" k
const suave = (k, dt) => 1 - Math.exp(-k * dt);
// Inércia da câmera no mapa (acelera e desliza ao soltar a tecla)
const velCamMapa = new THREE.Vector2(0, 0);
const _alvoTmp = new THREE.Vector3();
const _vZ = new THREE.Vector3();
// Distância da fogueira no eixo da câmera (pro heat wave não atravessar paredes)
function profundidadeVista(x, y, z) {
  return -_vZ.set(x, y, z).applyMatrix4(camera.matrixWorldInverse).z;
}
function aplicarVooAlvo(dt) {
  if (!vooAlvo) return false;
  camAlvo.lerp(_alvoTmp.set(vooAlvo.x, vooAlvo.y, vooAlvo.z), suave(4.5, dt));
  camDist = THREE.MathUtils.lerp(camDist, vooAlvo.dist, suave(4.0, dt));
  camPitch = THREE.MathUtils.lerp(camPitch, vooAlvo.pitch, suave(4.0, dt));
  if (vooAlvo.yaw !== undefined) {
    const dYaw = Math.atan2(Math.sin(vooAlvo.yaw - camYaw), Math.cos(vooAlvo.yaw - camYaw));
    camYaw += dYaw * suave(4.0, dt);
  }
  return true;
}
function posicionarCameraAtual() {
  camera.position.set(
    camAlvo.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    camAlvo.y + Math.sin(camPitch) * camDist + (tela === 'mapa' ? 0.5 : 0.12),
    camAlvo.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  camera.lookAt(camAlvo);
}
function loop(agora) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  const t = agora * 0.001;

  // Cooldowns de 15s dos botões da rotina
  let cdRotinaMudou = false;
  for (const k of ['treinar', 'trabalhar']) {
    if (cooldownAcao[k] > 0) {
      cooldownAcao[k] = Math.max(0, cooldownAcao[k] - dt);
      const seg = Math.ceil(cooldownAcao[k]);
      if (seg !== ultimoSegCd[k]) {
        ultimoSegCd[k] = seg;
        cdRotinaMudou = true;
      }
    } else if (ultimoSegCd[k] !== -1) {
      ultimoSegCd[k] = -1;
      cdRotinaMudou = true;
    }
  }
  if (cdRotinaMudou) atualizarBotoesAcaoRotina();

  if (tela === 'mapa') {
    const nearDesejado = Math.max(0.25, Math.min(30, camDist * 0.018));
    if (Math.abs(camera.near - nearDesejado) / camera.near > 0.12) {
      camera.near = nearDesejado;
      camera.updateProjectionMatrix();
    }
    mapa.atualizar(dt, t, camAlvo, camera);
    const prog = mapa.getProgressoFase();
    if (prog.restanteS !== ultimoSegPilula) {
      ultimoSegPilula = prog.restanteS;
      atualizarPilulaRotina();
    }
    // Pós-processo segue a hora do dia + grade de cor quente (Solaris) / fria (Umbra)
    const luz = mapa.getLuz();
    pipeline.setBloom(luz.bloom);
    pipeline.setSaturacao(luz.saturacao);
    const lado = THREE.MathUtils.clamp(camAlvo.x / 22, -1, 1) * 0.55;
    if (lado < 0) pipeline.setGrade(1 - lado * 0.06, 1 - lado * 0.01, 1 + lado * 0.07);
    else pipeline.setGrade(1 - lado * 0.05, 1 - lado * 0.02, 1 + lado * 0.07);
    pipeline.setVinheta(luz.vinheta);
    // Guerra: barras de cinema + câmera tremendo sem parar
    const emGuerra = mapa.estado.emGuerra;
    pipeline.setBarras(THREE.MathUtils.lerp(pipeline.getBarras(), emGuerra ? 0.085 : 0, Math.min(1, dt * 3)));
    if (emGuerra) trauma = Math.max(trauma, 0.32);
    if (emGuerra !== estavaEmGuerra) {
      estavaEmGuerra = emGuerra;
      sincronizarMusicaContexto();
    }
    if (mapa.estado.faseRotina !== ultimaFaseRotina) {
      ultimaFaseRotina = mapa.estado.faseRotina;
      sincronizarBotoesDemoFase();
      atualizarHudGeral();
      sincronizarMusicaContexto();
    }

    let mx = 0, mz = 0;
    if (teclas.has('KeyW') || teclas.has('ArrowUp')) mz -= 1;
    if (teclas.has('KeyS') || teclas.has('ArrowDown')) mz += 1;
    if (teclas.has('KeyA') || teclas.has('ArrowLeft')) mx -= 1;
    if (teclas.has('KeyD') || teclas.has('ArrowRight')) mx += 1;

    // Movimento com inércia: acelera suave e desliza um pouco ao soltar (sem tranco)
    let vx = 0, vz = 0;
    if (mx !== 0 || mz !== 0) {
      if (seguindoBoneco) setSeguirBoneco(false);
      vooAlvo = null;
      const len = Math.hypot(mx, mz);
      const dir = projetarNoPlanoCamera(mx / len, mz / len);
      const vel = Math.max(8, camDist * 0.85);
      vx = dir.x * vel;
      vz = dir.z * vel;
    }
    const acel = (mx !== 0 || mz !== 0) ? 7 : 5.5;
    velCamMapa.x += (vx - velCamMapa.x) * suave(acel, dt);
    velCamMapa.y += (vz - velCamMapa.y) * suave(acel, dt);
    if (Math.hypot(velCamMapa.x, velCamMapa.y) > 0.02) {
      const lim = maxCamPanMapa();
      camAlvo.x = THREE.MathUtils.clamp(camAlvo.x + velCamMapa.x * dt, -lim.x, lim.x);
      camAlvo.z = THREE.MathUtils.clamp(camAlvo.z + velCamMapa.y * dt, lim.zMin, lim.zMax);
    }
    if (mx !== 0 || mz !== 0) {
      // (já andou acima)
    } else if (seguindoBoneco) {
      velCamMapa.set(0, 0);
      const posJ = mapa.getPosBonecoJogador();
      if (posJ) {
        camAlvo.lerp(_alvoTmp.set(posJ.x, 1.05, posJ.z), suave(6.0, dt));
      }
      if (seguirZoomAlvo) {
        camDist = THREE.MathUtils.lerp(camDist, seguirZoomAlvo.dist, suave(4.5, dt));
        camPitch = THREE.MathUtils.lerp(camPitch, seguirZoomAlvo.pitch, suave(4.5, dt));
        if (Math.abs(camDist - seguirZoomAlvo.dist) < 0.05 && Math.abs(camPitch - seguirZoomAlvo.pitch) < 0.01) {
          seguirZoomAlvo = null;
        }
      }
    } else if (vooAlvo) {
      velCamMapa.set(0, 0);
      aplicarVooAlvo(dt);
    }
    // Foco (miniatura): nítido onde a câmera olha, desfoca bem de leve o longe e o muito perto
    // (só com a câmera afastada; de perto fica tudo nítido pra ler as placas)
    pipeline.setDof(0.6 * THREE.MathUtils.smoothstep(camDist, 9, 22), camDist);
  } else if (tela === 'dungeon') {
    // Atualiza cooldowns, timer e status do combate
    let hudMudou = false;
    for (const k of Object.keys(combateDungeon.cooldowns)) {
      if (combateDungeon.cooldowns[k] > 0) {
        combateDungeon.cooldowns[k] = Math.max(0, combateDungeon.cooldowns[k] - dt);
        hudMudou = true;
      }
    }
    if (combateDungeon.escudoT > 0) {
      combateDungeon.escudoT = Math.max(0, combateDungeon.escudoT - dt);
      hudMudou = true;
    }
    if (combateDungeon.lentoT > 0) {
      combateDungeon.lentoT = Math.max(0, combateDungeon.lentoT - dt);
      hudMudou = true;
    }
    if (combateDungeon.atordoadoT > 0) {
      combateDungeon.atordoadoT = Math.max(0, combateDungeon.atordoadoT - dt);
    }
    if (combateDungeon.vivo && combateDungeon.playerVivo) {
      const segAntes = Math.ceil(combateDungeon.tempoRestante);
      combateDungeon.tempoRestante = Math.max(0, combateDungeon.tempoRestante - dt);
      if (Math.ceil(combateDungeon.tempoRestante) !== segAntes) hudMudou = true;
      if (combateDungeon.tempoRestante <= 0) {
        derrotarJogadorDungeon('⏱ Tempo esgotado! Desvie e ataque mais rápido');
      }
    }
    if (hudMudou) atualizarHudDungeon();

    atualizarTelegrafos(dt, t);

    // Movimento livre do jogador na arena (WASD/Setas + toque/arrasto mobile + dash Investida)
    let mx = 0, mz = 0;
    if (combateDungeon.playerVivo) {
      if (teclas.has('KeyW') || teclas.has('ArrowUp')) mz -= 1;
      if (teclas.has('KeyS') || teclas.has('ArrowDown')) mz += 1;
      if (teclas.has('KeyA') || teclas.has('ArrowLeft')) mx -= 1;
      if (teclas.has('KeyD') || teclas.has('ArrowRight')) mx += 1;
      if (mx !== 0 || mz !== 0) {
        dungeonTouchMov.alvo = null;
      } else if (dungeonTouchMov.ativo && (Math.abs(dungeonTouchMov.dx) > 8 || Math.abs(dungeonTouchMov.dy) > 8)) {
        mx = dungeonTouchMov.dx;
        mz = dungeonTouchMov.dy;
      }
    }

    let andando = false;
    if (heroiDungeonObj && combateDungeon.playerVivo) {
      const velBase = combateDungeon.lentoT > 0 ? 1.8 : 3.6;
      if (combateDungeon.dashT > 0) {
        combateDungeon.dashT = Math.max(0, combateDungeon.dashT - dt);
        heroiDungeonObj.root.position.x += combateDungeon.dashDir.x * 11.5 * dt;
        heroiDungeonObj.root.position.z += combateDungeon.dashDir.z * 11.5 * dt;
        andando = true;
      } else if (mx !== 0 || mz !== 0) {
        const len = Math.hypot(mx, mz);
        const dir = projetarNoPlanoCamera(mx / len, mz / len);
        heroiDungeonObj.root.position.x += dir.x * velBase * dt;
        heroiDungeonObj.root.position.z += dir.z * velBase * dt;
        heroiDungeonObj.root.rotation.y = Math.atan2(dir.x, dir.z);
        andando = true;
      } else if (dungeonTouchMov.alvo) {
        const dx = dungeonTouchMov.alvo.x - heroiDungeonObj.root.position.x;
        const dz = dungeonTouchMov.alvo.z - heroiDungeonObj.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14) {
          const passo = Math.min(dist, velBase * dt);
          heroiDungeonObj.root.position.x += (dx / dist) * passo;
          heroiDungeonObj.root.position.z += (dz / dist) * passo;
          heroiDungeonObj.root.rotation.y = Math.atan2(dx, dz);
          andando = true;
        } else {
          dungeonTouchMov.alvo = null;
        }
      }
      const distCentro = Math.hypot(heroiDungeonObj.root.position.x, heroiDungeonObj.root.position.z);
      if (distCentro > ARENA_PLAYER_RAIO) {
        const s = ARENA_PLAYER_RAIO / distCentro;
        heroiDungeonObj.root.position.x *= s;
        heroiDungeonObj.root.position.z *= s;
      }
    }
    if (heroiDungeonObj) {
      heroiDungeonObj.atualizar(dt, andando);
      if (combateDungeon.escudoT > 0 && combateDungeon.playerVivo) {
        escudoVisual.visible = true;
        escudoVisual.position.copy(heroiDungeonObj.root.position);
        escudoAnel.rotation.z = t * 3.2;
        const pEsc = 1 + Math.sin(t * 9) * 0.06;
        escudoVisual.scale.setScalar(pEsc);
      } else {
        escudoVisual.visible = false;
      }
    }

    // Poças de veneno ativas (Andar 2: dano periódico se o jogador ficar em cima)
    if (combateDungeon.pocasVeneno.length > 0 && combateDungeon.vivo && combateDungeon.playerVivo) {
      let emPoca = false;
      for (let i = combateDungeon.pocasVeneno.length - 1; i >= 0; i--) {
        const pc = combateDungeon.pocasVeneno[i];
        pc.restante -= dt;
        if (pc.restante <= 0) {
          combateDungeon.pocasVeneno.splice(i, 1);
          continue;
        }
        if (jogadorDentroRaio(pc.x, pc.z, pc.raio)) emPoca = true;
      }
      if (emPoca) {
        combateDungeon.poisonTickT -= dt;
        if (combateDungeon.poisonTickT <= 0) {
          combateDungeon.poisonTickT = 0.55;
          aplicarDanoPlayer(12, { causa: 'veneno' });
        }
      } else {
        combateDungeon.poisonTickT = 0.2;
      }
    }

    // Onda ativa (1: Mobs, 2: Guardiões, 3: Boss Principal)
    const cfgBoss = getBossCfg();
    const bossObj = getBossAtivoObj();
    if (combateDungeon.vivo) {
      const atordoado = combateDungeon.atordoadoT > 0;
      if (combateDungeon.ondaAtual < 3) {
        const dtAnim = atordoado ? dt * 0.15 : dt;
        const shakeK = combateDungeon.flashDanoT > 0 ? (combateDungeon.flashDanoT / 0.22) : 0;
        if (combateDungeon.flashDanoT > 0) {
          combateDungeon.flashDanoT = Math.max(0, combateDungeon.flashDanoT - dt);
        }
        for (const m of mobsOndaAtivos) {
          m.obj.animar(t + m.fase, !atordoado);
          if (heroiDungeonObj && !atordoado) {
            m.obj.root.rotation.y = Math.atan2(
              heroiDungeonObj.root.position.x - m.basePos.x,
              heroiDungeonObj.root.position.z - m.basePos.z
            );
          }
          m.obj.root.position.x = m.basePos.x + (shakeK > 0 ? Math.sin(t * 75 + m.fase) * 0.12 * shakeK : 0);
          m.obj.root.position.z = m.basePos.z - (shakeK > 0 ? 0.15 * shakeK : 0);
        }

        if (!atordoado && combateDungeon.playerVivo && mobsOndaAtivos.length > 0) {
          combateDungeon.cdContraAtaque -= dtAnim;
          if (combateDungeon.cdContraAtaque <= 0) {
            const hxAtq = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
            const hzAtq = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;
            const alvoChao = clampArenaPos(hxAtq, hzAtq);
            if (combateDungeon.ondaAtual === 1) {
              combateDungeon.cdContraAtaque = 3.0 + Math.random() * 1.0;
              const raio = 1.85;
              criarTelegrafoChao({
                x: alvoChao.x,
                z: alvoChao.z,
                raio,
                dur: TELEGRAFO_DUR,
                onImpacto: (pos) => {
                  sfx.pedras();
                  vfxDungeon.ondaArea(pos, 2.2, 'umbra');
                  tremer(0.2);
                  if (jogadorDentroRaio(pos.x, pos.z, raio)) {
                    aplicarDanoPlayer(26 + Math.random() * 12, { causa: 'onda1' });
                  }
                },
              });
            } else {
              combateDungeon.cdContraAtaque = 2.4 + Math.random() * 0.9;
              const raio = 2.35;
              criarTelegrafoChao({
                x: alvoChao.x,
                z: alvoChao.z,
                raio,
                dur: TELEGRAFO_DUR,
                onImpacto: (pos) => {
                  sfx.pedras();
                  vfxDungeon.ondaArea(pos, 3.0, 'solaris');
                  vfxDungeon.rachaduras(pos, 2.4, 'solaris', 1.8);
                  ondaEm(pos, 0.55);
                  tremer(0.36);
                  if (jogadorDentroRaio(pos.x, pos.z, raio)) {
                    aplicarDanoPlayer(38 + Math.random() * 16, { causa: 'guardiao' });
                  }
                },
              });
            }
          }
        }
      } else {
        if (cfgBoss.voador) {
          bossObj.atualizar(atordoado ? dt * 0.15 : dt, t);
          if (heroiDungeonObj && !atordoado) {
            const angAlvo = Math.atan2(
              heroiDungeonObj.root.position.x - bossObj.root.position.x,
              heroiDungeonObj.root.position.z - bossObj.root.position.z
            );
            let dAng = angAlvo - bossObj.root.rotation.y;
            while (dAng > Math.PI) dAng -= Math.PI * 2;
            while (dAng < -Math.PI) dAng += Math.PI * 2;
            bossObj.root.rotation.y += dAng * Math.min(1, dt * 3.5);
          }
          vfxDungeon.auraAlmas(
            bossObj.root.position,
            dt,
            combateDungeon.andar === 3 ? 'solaris' : 'umbra',
            1.35,
            1.45
          );
        } else {
          bossObj.atualizar(atordoado ? dt * 0.15 : dt, false);
          if (combateDungeon.andar === 1) {
            const stLich = bossLich.getEstadoFX();
            vfxDungeon.auraAlmas(bossLich.root.position, dt, 'umbra', 1 + stLich.carga * 2.2, 1.3);
            if (stLich.carga > 0.15) {
              vfxDungeon.sugarEnergia(bossLich.getPontoOrbe(new THREE.Vector3()), dt, 'umbra', stLich.carga, 1.1);
            }
          } else {
            if (heroiDungeonObj && !atordoado) {
              const angAlvo = Math.atan2(
                heroiDungeonObj.root.position.x - bossAranha.root.position.x,
                heroiDungeonObj.root.position.z - bossAranha.root.position.z
              );
              let dAng = angAlvo - bossAranha.root.rotation.y;
              while (dAng > Math.PI) dAng -= Math.PI * 2;
              while (dAng < -Math.PI) dAng += Math.PI * 2;
              bossAranha.root.rotation.y += dAng * Math.min(1, dt * 3.5);
            }
            const stAranha = bossAranha.getEstadoFX();
            vfxDungeon.auraAlmas(bossAranha.root.position, dt, 'umbra', 0.8 + stAranha.carga * 1.8, 1.45);
            const presas = bossAranha.pontosFX?.presas;
            if (presas && presas[0]) {
              presas[0].getWorldPosition(_pontoArenaTmp);
              vfxDungeon.gotejar(_pontoArenaTmp, dt, 0x8aff3a, 2.2, 'presa0');
            }
          }
        }

        const yBaseBoss = arenaDungeon.centroBoss.y + (cfgBoss.voador ? 2.4 + Math.sin(t * 2.0) * 0.3 : 0);
        if (combateDungeon.flashDanoT > 0) {
          combateDungeon.flashDanoT = Math.max(0, combateDungeon.flashDanoT - dt);
          const k = combateDungeon.flashDanoT / 0.22;
          bossObj.root.position.x = arenaDungeon.centroBoss.x + Math.sin(t * 75) * 0.14 * k;
          bossObj.root.position.y = yBaseBoss;
          bossObj.root.position.z = arenaDungeon.centroBoss.z - 0.18 * k;
        } else {
          bossObj.root.position.set(arenaDungeon.centroBoss.x, yBaseBoss, arenaDungeon.centroBoss.z);
        }

        if (!atordoado && combateDungeon.playerVivo) {
          combateDungeon.cdContraAtaque -= dt;
          if (combateDungeon.cdContraAtaque <= 0) {
            if (combateDungeon.andar === 1) {
              combateDungeon.cdContraAtaque = 3.2 + Math.random() * 1.3;
              const golpes = ['raio', 'area', 'leque'];
              bossLich.dispararAtaque(golpes[Math.floor(Math.random() * golpes.length)]);
            } else if (combateDungeon.andar === 2) {
              combateDungeon.cdContraAtaque = 2.8 + Math.random() * 1.2;
              const golpes = ['area', 'teia', 'investida', 'veneno'];
              bossAranha.dispararAtaque(golpes[Math.floor(Math.random() * golpes.length)]);
            } else {
              const ehAurelion = combateDungeon.andar === 3;
              combateDungeon.cdContraAtaque = 2.5 + Math.random() * 1.0;
              const hxAtq = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
              const hzAtq = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;
              const alvoChao = clampArenaPos(hxAtq, hzAtq);
              const origemVoo = bossObj.root.position.clone().add(new THREE.Vector3(0, 0.5, 0.8));
              const raio = 2.5;
              sfx.esferaArcana();
              vfxDungeon.projetil(origemVoo, alvoChao.clone().setY(0.5), ehAurelion ? 'solaris' : 'umbra', {
                velocidade: Math.max(9, origemVoo.distanceTo(alvoChao) / 0.82),
                tamanho: 1.35,
              });
              criarTelegrafoChao({
                x: alvoChao.x,
                z: alvoChao.z,
                raio,
                dur: TELEGRAFO_DUR,
                onImpacto: (pos) => {
                  sfx.pedras();
                  vfxDungeon.ondaArea(pos, 3.4, ehAurelion ? 'solaris' : 'umbra');
                  vfxDungeon.rachaduras(pos, 2.6, ehAurelion ? 'solaris' : 'umbra', 2.0);
                  ondaEm(pos, 0.65);
                  tremer(0.38);
                  if (jogadorDentroRaio(pos.x, pos.z, raio)) {
                    aplicarDanoPlayer(52 + Math.random() * 24, { causa: cfgBoss.id });
                  }
                },
              });
            }
          }
        }
      }
    } else {
      bossObj.root.scale.setScalar(Math.max(0.01, bossObj.root.scale.x - dt * 2.2));
      if (bossObj.root.scale.x <= 0.02) bossObj.root.visible = false;
    }

    arenaDungeon.atualizar(dt, t);
    vfxDungeon.chamas(arenaDungeon.pontosFogo, dt);
    vfxDungeon.ambiente({ x: 0, z: 0 }, dt, 'dungeon', 9);
    vfxDungeon.atualizar(dt);

    if (!cineCamTrava && !aplicarVooAlvo(dt)) {
      const hx = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
      const hz = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;
      const dungeonAlvoY = window.innerWidth <= 720 ? 1.55 : 1.85;
      camAlvo.lerp(_alvoTmp.set(hx * 0.35, dungeonAlvoY, (hz + arenaDungeon.centroBoss.z) * 0.45), suave(5.0, dt));
    }

    pipeline.setBloom(0.95);
    pipeline.setSaturacao(1.05);
    pipeline.setGrade(0.96, 0.94, 1.08);
    pipeline.setVinheta(0.48);
    pipeline.setBarras(0);
    pipeline.setSol(0.5, 0.5, 0);
    pipeline.setCalor(0, 0, 0, 0, 0);
    pipeline.setCalor(1, 0, 0, 0, 0);
    pipeline.setDof(0);
  } else {
    const ehMob = window.innerWidth <= 720;
    const offsetX = (painelAberto && !ehMob) ? 0.34 : 0;
    const offsetY = (painelAberto && ehMob) ? -0.34 : 0;
    const ativoObj = skinEspecialObj || (morador.estado.classe === 'guerreiro' ? guerreiro : mago);
    let andando = false;
    let mx = 0, mz = 0;
    if (teclas.has('KeyW') || teclas.has('ArrowUp')) mz -= 1;
    if (teclas.has('KeyS') || teclas.has('ArrowDown')) mz += 1;
    if (teclas.has('KeyA') || teclas.has('ArrowLeft')) mx -= 1;
    if (teclas.has('KeyD') || teclas.has('ArrowRight')) mx += 1;

    const limitesAtuais = escritorioPrefeito.grupo.visible ? escritorioPrefeito.limites : quarto.limites;

    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      const dir = projetarNoPlanoCamera(mx / len, mz / len);
      const vel = 1.65;
      ativoObj.root.position.x = THREE.MathUtils.clamp(ativoObj.root.position.x + dir.x * vel * dt, limitesAtuais.minX, limitesAtuais.maxX);
      ativoObj.root.position.z = THREE.MathUtils.clamp(ativoObj.root.position.z + dir.z * vel * dt, limitesAtuais.minZ, limitesAtuais.maxZ);
      ativoObj.root.rotation.y = Math.atan2(dir.x, dir.z);
      andando = true;
    }

    if (petExtraObj) {
      const off = petExtraObj.offsetPadrao || { x: -0.62, y: 0, z: 0.1 };
      petExtraObj.root.position.x = THREE.MathUtils.lerp(petExtraObj.root.position.x, ativoObj.root.position.x + off.x, dt * 5);
      petExtraObj.root.position.z = THREE.MathUtils.lerp(petExtraObj.root.position.z, ativoObj.root.position.z + off.z, dt * 5);
      petExtraObj.atualizar(dt, t);
    }

    if (!cineCamTrava && !aplicarVooAlvo(dt)) {
      camAlvo.lerp(_alvoTmp.set(ativoObj.root.position.x + offsetX, 1.08 + offsetY, ativoObj.root.position.z), suave(7.5, dt));
    }
    ativoObj.atualizar(dt, andando);
    if (escritorioPrefeito.grupo.visible) escritorioPrefeito.atualizar(t);
    else quarto.atualizar(t);
    vfxQuarto.atualizar(dt);
    pipeline.setBloom(0.85);
    pipeline.setSaturacao(1.0);
    pipeline.setGrade(1, 1, 1);
    pipeline.setVinheta(0.42);
    pipeline.setBarras(0);
    pipeline.setSol(0.5, 0.5, 0);
    pipeline.setCalor(0, 0, 0, 0, 0);
    pipeline.setCalor(1, 0, 0, 0, 0);
    pipeline.setDof(0);
  }

  atualizarCinematica(dt);

  posicionarCameraAtual();

  // Shake: deslocamento + leve rotação, proporcional a trauma²
  trauma = Math.max(0, trauma - dt * 1.3);
  if (trauma > 0.001) {
    const k = trauma * trauma;
    const amp = (tela === 'mapa' ? 0.45 : (tela === 'dungeon' ? 0.28 : 0.06)) * k;
    camera.position.x += Math.sin(t * 37.1) * amp;
    camera.position.y += Math.sin(t * 43.7 + 1.3) * amp * 0.8;
    camera.position.z += Math.sin(t * 31.3 + 2.1) * amp;
    camera.rotation.z += Math.sin(t * 27.9) * 0.035 * k;
    pipeline.chroma(0.006 * k);
  }

  if (tela === 'mapa') {
    // Sol na tela → god rays e lens flare
    const luz = mapa.getLuz();
    const sp = paraTela(luz.posDiscoSol);
    const dentro = sp.naFrente ? Math.max(0, 1 - Math.max(Math.abs(sp.x - 0.5), Math.abs(sp.y - 0.5)) * 1.6) : 0;
    pipeline.setSol(sp.x, sp.y, luz.discoSol * Math.min(1, dentro * 2.2));
    // Calor acima das chamas: as 2 fogueiras mais perto da câmera, com profundidade
    // (o shader só distorce o que está atrás do fogo → não atravessa parede/casa na frente)
    camera.updateMatrixWorld();
    const fogos = mapa.getFogos()
      .map((f) => ({ f, d: camera.position.distanceTo(_vTela.set(f.x, f.y, f.z)) }))
      .sort((a, b) => a.d - b.d);
    for (let i = 0; i < 2; i++) {
      const it = fogos[i];
      if (!it) { pipeline.setCalor(i, 0, 0, 0, 0); continue; }
      const { f, d: dist } = it;
      const fp = paraTela({ x: f.x, y: f.y + 0.4, z: f.z });
      const prof = profundidadeVista(f.x, f.y + 0.2, f.z);
      pipeline.setCalor(i, fp.x, fp.y, THREE.MathUtils.clamp(2.2 / dist, 0.01, 0.3), fp.naFrente && dist < 45 ? 1 : 0, prof);
    }
  }

  pipeline.tick(dt);
  pipeline.render(cena, camera);
  atualizarRotulosHTML();
}
window.REINOS_DUNGEON = {
  entrar: () => abrirTela('dungeon'),
  sair: () => abrirTela('mapa'),
  trocarAndar: trocarAndarDungeon,
  usarSkill: usarSkillDungeon,
  usarSkillSlot,
  renascer: renascerBossDungeon,
  getEstado: () => ({ ...combateDungeon, cooldowns: { ...combateDungeon.cooldowns } }),
};

if (MODO_HD) {
  pipeline.setCRT(0, 0, 0);
  pipeline.setAberracaoBase(0);

  if (!document.getElementById('cine-v2-hud-style')) {
    const st = document.createElement('style');
    st.id = 'cine-v2-hud-style';
    st.textContent = `
      body.cine-hud-oculta .hud-topo,
      body.cine-hud-oculta .hud-baixo,
      body.cine-hud-oculta #chat-wrap,
      body.cine-hud-oculta #pilula-rotina,
      body.cine-hud-oculta #hud-pilulas,
      body.cine-hud-oculta #btn-olho-limpo,
      body.cine-hud-oculta #rotulos-3d,
      body.cine-hud-oculta #dungeon-hud-topo,
      body.cine-hud-oculta #barra-dungeon,
      body.cine-hud-oculta #banner-tutorial,
      body.cine-hud-oculta #toast-evolucao,
      body.cine-hud-oculta #toast-eco,
      body.cine-hud-oculta #dica-controle,
      body.cine-hud-oculta #painel-lateral,
      body.cine-hud-oculta #dialogo-prefeito,
      body.cine-hud-oculta #card-lote,
      body.cine-hud-oculta #card-obra,
      body.cine-hud-oculta #card-guerra,
      body.cine-hud-oculta #gaveta-demo,
      body.cine-hud-oculta #painel-missoes,
      body.cine-hud-oculta #modal-pvp,
      body.cine-hud-oculta #dungeon-vitoria,
      body.cine-hud-oculta #modal-entrada {
        display: none !important;
      }
    `;
    document.head.appendChild(st);
  }

  const BOSS_POR_ID = { lich: 1, aranha: 2, aurelion: 3, malakor: 4 };

  window.__CINE_V2 = {
    setHudVisivel(ativo) {
      cineHudOculta = !ativo;
      document.body.classList.toggle('cine-hud-oculta', cineHudOculta);
      atualizarRotulosHTML();
    },

    setCam(x, y, z, dist, pitch, yaw, imediato = true) {
      setSeguirBoneco(false);
      const nx = Number.isFinite(Number(x)) ? Number(x) : camAlvo.x;
      const ny = Number.isFinite(Number(y)) ? Number(y) : camAlvo.y;
      const nz = Number.isFinite(Number(z)) ? Number(z) : camAlvo.z;
      const ndist = Number.isFinite(Number(dist)) ? Number(dist) : camDist;
      const npitch = Number.isFinite(Number(pitch)) ? Number(pitch) : camPitch;
      const nyaw = Number.isFinite(Number(yaw)) ? Number(yaw) : camYaw;
      if (imediato) {
        vooAlvo = null;
        cineCamTrava = tela !== 'mapa';
        camAlvo.set(nx, ny, nz);
        camDist = ndist;
        camPitch = npitch;
        camYaw = nyaw;
        if (tela === 'mapa') {
          const nearDesejado = Math.max(0.25, Math.min(30, camDist * 0.018));
          if (Math.abs(camera.near - nearDesejado) / camera.near > 0.12) {
            camera.near = nearDesejado;
            camera.updateProjectionMatrix();
          }
        }
        pipeline.cortarBlur();
        posicionarCameraAtual();
        camera.updateMatrixWorld();
      } else {
        cineCamTrava = false;
        vooAlvo = { x: nx, y: ny, z: nz, dist: ndist, pitch: npitch, yaw: nyaw };
      }
    },

    abrirEscritorioPrefeito() {
      painelAberto = false;
      painelLateral?.classList.remove('aberto');
      skinPreviewTemp = 'prefeito';
      abrirOverlayMapa(null);
      if (tela !== 'quarto') abrirTela('quarto');
      else {
        sincronizarBotoesAvatar();
        atualizarAvatar3D();
      }
      painelAberto = false;
      painelLateral?.classList.remove('aberto');
      if (skinEspecialObj) {
        skinEspecialObj.root.position.set(0, 0, 0.25);
        skinEspecialObj.root.rotation.y = 0;
      }
      window.__CINE_V2.setPrefeitoFalando(true);
      window.__CINE_V2.setCam(0, 1.36, 0.25, 2.15, 0.06, 0.0, true);
    },

    setPrefeitoFalando(ativo) {
      const on = !!ativo;
      mapa.setPrefeitoFalando(on);
      if (skinEspecialObj && skinEspecialObj.setFalando) skinEspecialObj.setFalando(on);
    },

    simularNivel(qtdPorLado) {
      const res = mapa.simularPorLado
        ? mapa.simularPorLado(qtdPorLado)
        : mapa.simularPopulacao((Number(qtdPorLado) || 0) * 2);
      atualizarPlacarTopo();
      atualizarHudGeral();
      return res;
    },

    setPeriodo(p) {
      const periodo = (p === 'tarde' || p === 'noite') ? p : 'manha';
      mapa.setFaseRotina(periodo, cena, true);
      ultimaFaseRotina = mapa.estado.faseRotina;
      sincronizarBotoesDemoFase();
      atualizarHudGeral();
    },

    dispararGuerra() {
      mapa.iniciarGuerra(() => {
        atualizarHudGeral();
        sincronizarMusicaContexto();
      });
      sincronizarMusicaContexto();
    },

    abrirDungeonBoss(bossId, onda = 3) {
      const n = Number(bossId);
      const andar = BOSS_POR_ID[String(bossId || '').toLowerCase()] || (n >= 1 && n <= 4 ? n : 1);
      const ondaAlvo = Math.max(1, Math.min(3, Math.trunc(Number(onda) || 3)));
      combateDungeon.andar = andar;
      if (tela !== 'dungeon') {
        abrirTela('dungeon');
      } else {
        renascerBossDungeon();
      }
      if (combateDungeon.ondaAtual !== ondaAlvo) {
        spawnarOndaDungeon(ondaAlvo);
      }
      atualizarHudDungeon();
    },

    usarSkill(idx) {
      usarSkillSlot(idx);
    },

    voltarMapa() {
      abrirTela('mapa');
    },

    abrirCustomizacao(opts = {}) {
      painelAberto = false;
      painelLateral?.classList.remove('aberto');
      skinPreviewTemp = null;
      abrirOverlayMapa(null);
      if (opts && typeof opts === 'object') {
        if (opts.classe === 'guerreiro' || opts.classe === 'mago') {
          morador.estado.classe = opts.classe;
          morador.salvar();
        }
        const avPatch = {};
        if (opts.skin !== undefined) avPatch.skin = String(opts.skin);
        if (opts.pet !== undefined) avPatch.pet = String(opts.pet);
        if (opts.cabelo !== undefined) {
          if (typeof opts.cabelo === 'number') avPatch.cabeloCor = opts.cabelo;
          else avPatch.cabeloEstilo = String(opts.cabelo);
        }
        if (opts.cabeloEstilo !== undefined) avPatch.cabeloEstilo = String(opts.cabeloEstilo);
        if (opts.cabeloCor !== undefined) avPatch.cabeloCor = Number(opts.cabeloCor);
        if (Object.keys(avPatch).length > 0) morador.setAvatar(avPatch);
        if (opts.nivel !== undefined && Number.isFinite(Number(opts.nivel))) {
          nivelPreview = Math.max(1, Math.trunc(Number(opts.nivel)));
        }
      }
      if (tela !== 'quarto') abrirTela('quarto');
      else {
        sincronizarBotoesAvatar();
        atualizarAvatar3D();
      }
      painelAberto = false;
      painelLateral?.classList.remove('aberto');
      window.__CINE_V2.setHudVisivel(false);
      const ativoQ = skinEspecialObj || (morador.estado.classe === 'guerreiro' ? guerreiro : mago);
      if (ativoQ?.root) {
        ativoQ.root.position.set(0, 0, 0.25);
        ativoQ.root.rotation.y = 0;
      }
      window.__CINE_V2.setCam(0, 1.12, 0.25, 2.75, 0.08, 0.0, true);
    },

    setNivelHeroi(nv) {
      const n = Math.max(1, Math.trunc(Number(nv) || 1));
      nivelPreview = n;
      skinPreviewTemp = null;
      atualizarAvatar3D();
      const ativoQ = skinEspecialObj || (morador.estado.classe === 'guerreiro' ? guerreiro : mago);
      const posQ = ativoQ?.root?.position || { x: 0, y: 0, z: 0.25 };
      vfxQuarto.colunaNivel({ x: posQ.x, y: 0.15, z: posQ.z });
      if (n >= 10) {
        pipeline.flash(0xffd870, 0.5);
        vfxQuarto.emitir(55, {
          x: posQ.x,
          y: 1.0,
          z: posQ.z,
          esfera: [0.8, 2.4],
          vida: [0.6, 1.3],
          tam: [0.08, 0.16],
          tamFim: 0,
          cor: 0xffe066,
          corFim: 0xffffff,
          intensidade: 3.0,
          gravidade: -1.5,
        });
      }
      return n;
    },

    ocultarBeaconCasa(ocultar) {
      if (mapa.setBeaconJogadorOculto) mapa.setBeaconJogadorOculto(!!ocultar);
    },
  };
}

requestAnimationFrame(loop);
