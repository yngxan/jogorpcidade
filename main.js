import * as THREE from './vendor/three.module.min.js';
import { criarPipelinePS1 } from './ps1.js';
import { criarPersonagem } from './personagens.js';
import { criarQuartoDarkFantasy, criarEscritorioPrefeito } from './quarto.js';
import { criarMapaMuralha } from './mapa.js';
import { criarSkin, criarPet, criarBossLich } from './skins3d.js';
import { criarArenaDungeon } from './dungeon3d.js';
import { criarVFX3D } from './vfx3d.js';
import { TRABALHOS, NOMES_CASAS, criarMoradorEstado, desenharCarteiraCanvas } from './economia.js';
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

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 160);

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
let camDist = 26.0;
const camAlvo = new THREE.Vector3(0, 1.2, 0);
let vooAlvo = null; // { x, y, z, dist, pitch }
let seguindoBoneco = false;
let seguirZoomAlvo = null;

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
const dungHpFill = document.getElementById('dung-hp-fill');
const dungHpTxt = document.getElementById('dung-hp-txt');
const dungeonVitoria = document.getElementById('dungeon-vitoria');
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
  const { tipo, skill } = e.detail || {};
  if (tipo === 'ataque') {
    if (skill === 'corte') sfx.corte();
    else if (skill === 'fogo') sfx.bolaFogo();
    else if (skill === 'raio') sfx.raioArcano();
    else if (skill === 'area') sfx.golpeArea();
  } else if (tipo === 'vitoria') {
    sfx.vitoriaBoss();
  }
});

window.addEventListener('reinos:missao', (e) => {
  if (e.detail?.tipo === 'resgate') {
    sfx.resgateMissao();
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

  if (placarSolEl && placarUmbEl) {
    if (st.estado === 'online' && st.placar) {
      const lista = st.online || [];
      const solOn = lista.filter((j) => j.faccao !== 'umbra').length;
      const umbOn = lista.filter((j) => j.faccao === 'umbra').length;
      placarSolEl.textContent = `SOLARIS · ${st.placar.solaris} (${solOn} on)`;
      placarUmbEl.textContent = `UMBRA · ${st.placar.umbra} (${umbOn} on)`;
    } else {
      placarSolEl.textContent = 'SOLARIS · 62.427';
      placarUmbEl.textContent = 'UMBRA · 58.106';
    }
  }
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
    mapa.sincronizarJogadoresOnline(ev.status?.online || [], morador.estado.arroba);
    atualizarPresencaHUD(ev.status);
    return;
  }
  if (ev.tipo === 'placar' || ev.tipo === 'status') {
    if (ev.status?.estado === 'offline') {
      mapa.sincronizarJogadoresOnline([], morador.estado.arroba);
    }
    atualizarPresencaHUD(ev.status);
    return;
  }
  if (ev.tipo === 'boss_estado' && ev.boss) {
    sincronizarBossRemoto(ev);
    return;
  }
  if (ev.tipo === 'boss_derrotado' && ev.boss) {
    derrotarBossDungeon(ev.skill || 'corte', ev.dano || 0, {
      matador: ev.matador,
      faccao: ev.faccao,
      semRespawnLocal: true,
    });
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

function atualizarRotulosHTML() {
  if (!rotulos3dEl) return;
  if (tela !== 'mapa') {
    rotulos3dEl.style.display = 'none';
    return;
  }
  rotulos3dEl.style.display = 'block';
  const rect = rotulos3dEl.getBoundingClientRect();
  const w = rect.width || window.innerWidth;
  const h = rect.height || window.innerHeight;
  const emReels = document.body.classList.contains('modo-reels');
  const marTop = emReels ? 10 : 52;
  const marBase = emReels ? 10 : 55;

  const ativosIds = new Set();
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
      }
      rotulos3dEl.appendChild(el);
      domRotulos.set(m.id, el);
    }
    const limiteVagaDist = w <= 720 ? 18 : 26;
    if (!m.ativo || (m.estilo === 'vaga' && camDist > limiteVagaDist)) {
      el.style.display = 'none';
      continue;
    }
    el.textContent = m.texto;
    el.className = `rotulo-3d ${m.estilo}`;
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
    el.style.display = 'block';
    el.style.left = `${Math.round(sx)}px`;
    el.style.top = `${Math.round(sy)}px`;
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

function abrirOverlayMapa(qual) {
  const tinhaAberto = cardLote?.classList.contains('aberto')
    || dialogoPrefeito?.classList.contains('aberto')
    || gavetaDemo?.classList.contains('aberto')
    || painelMissoes?.classList.contains('aberto');
  if (qual && window.innerWidth <= 720 && chatAberto) {
    setChatAberto(false);
  }
  if (qual !== 'lote') cardLote?.classList.remove('aberto');
  if (qual !== 'prefeito') fecharDialogoPrefeito();
  if (qual !== 'demo') gavetaDemo?.classList.remove('aberto');
  if (qual !== 'missoes') painelMissoes?.classList.remove('aberto');

  if (qual === 'lote') cardLote?.classList.add('aberto');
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
  if (tabAv) tabAv.style.display = tab === 'avatar' ? 'block' : 'none';
  if (tabRot) tabRot.style.display = tab === 'rotina' ? 'block' : 'none';
  if (tabLoj) tabLoj.style.display = tab === 'loja' ? 'block' : 'none';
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
  return mapa.lotes.find((l) => l.faccao === morador.estado.faccao && !l.ocupado)
    || mapa.lotes.find((l) => !l.ocupado)
    || mapa.lotes.find((l) => l.ehJogador);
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
      const casa = mapa.lotes.find((l) => l.ehJogador);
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
        ? mapa.lotes.find((l) => l.ehJogador)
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

function atualizarHudGeral() {
  const e = morador.estado;
  const me = mapa.estado;
  const st = document.getElementById('topo-status');
  const sub = document.getElementById('topo-sub');
  const prefNome = me.prefeito === 'neutro'
    ? 'NEUTRA (SEM DONO)'
    : (me.prefeito === 'solaris' ? 'SOLARIS' : 'UMBRA');
  if (st) {
    st.textContent = me.emGuerra
      ? '⚔ A MURALHA CAIU! GUERRA PELA PREFEITURA!'
      : `PREFEITURA: ${prefNome} · IMPOSTO ${me.imposto}% · REVOLTA +${me.revolta}%`;
  }
  const ROTULO_FASE = {
    manha: '☀ MANHÃ · ESCOLA',
    tarde: '🌤 TARDE · TRABALHO',
    noite: '🌙 NOITE · EM CASA',
  };
  const faseTxt = ROTULO_FASE[me.faseRotina] || ROTULO_FASE.manha;
  if (sub) {
    sub.textContent = tela === 'mapa'
      ? `${faseTxt} · ${e.arroba} (${e.faccao.toUpperCase()} · Lote #${e.loteLocal + 1})`
      : `${e.arroba} · ${e.faccao.toUpperCase()} · Nv.${e.nivel} · ${e.ouro} Ouro`;
  }

  const ptsCla = e.pontosCla || 0;
  const placarSol = document.querySelector('.placar-lado.sol');
  const placarUmb = document.querySelector('.placar-lado.umb');
  if (placarSol) placarSol.textContent = `SOLARIS · ${(62427 + (e.faccao === 'solaris' ? ptsCla : 0)).toLocaleString('pt-BR')}`;
  if (placarUmb) placarUmb.textContent = `UMBRA · ${(58106 + (e.faccao === 'umbra' ? ptsCla : 0)).toLocaleString('pt-BR')}`;

  // Aba Rotina
  const elArr = document.getElementById('eco-arroba');
  const elCla = document.getElementById('eco-cla');
  const elNv = document.getElementById('eco-nivel');
  const elXpTxt = document.getElementById('eco-xp-txt');
  const elXpFill = document.getElementById('eco-xp-fill');
  const elOuro = document.getElementById('eco-ouro');
  const elCasa = document.getElementById('eco-casa-nome');
  const elEstNv = document.getElementById('eco-est-nv');
  const elOfiNv = document.getElementById('eco-ofi-nv');

  if (elArr) elArr.textContent = e.arroba;
  if (elCla) elCla.textContent = e.faccao.toUpperCase();
  if (elNv) elNv.textContent = `NV. ${e.nivel}`;
  if (elXpTxt) elXpTxt.textContent = e.nivel >= 10 ? '(MAX ELITE)' : `(${e.xp}/${e.xpProx} XP)`;
  if (elXpFill) elXpFill.style.width = `${Math.min(100, Math.round((e.xp / Math.max(1, e.xpProx)) * 100))}%`;
  if (elOuro) elOuro.textContent = String(e.ouro);
  if (elCasa) elCasa.textContent = NOMES_CASAS[Math.min(2, e.nivelCasa - 1)];
  if (elEstNv) elEstNv.textContent = `Nv.${e.nivelEstudo}`;
  if (elOfiNv) elOfiNv.textContent = `Oficina Nv.${e.nivelOficina}`;

  const bTr = document.getElementById('btn-treinar');
  const bUpE = document.getElementById('btn-up-estudo');
  const bTrab = document.getElementById('btn-trabalhar');
  const bUpO = document.getElementById('btn-up-oficina');
  const bUpC = document.getElementById('btn-up-casa');
  const bPin = document.getElementById('btn-pin');

  if (bTr) bTr.textContent = `Treinar na Escola (+${morador.ganhoEstudo()} XP)`;
  if (bUpE) bUpE.textContent = `Melhorar Estudo (${morador.custoEstudo()} Ouro)`;
  if (bTrab) bTrab.textContent = `Trabalhar Agora (+${morador.ganhoTrabalho()} Ouro)`;
  if (bUpO) bUpO.textContent = `Melhorar Oficina (${morador.custoOficina()} Ouro)`;
  if (bUpC) {
    bUpC.textContent = e.nivelCasa >= 3
      ? '🏠 Casa no Nível Máximo (Torre!)'
      : `🏠 Evoluir Casa (${morador.custoCasa()} Ouro)`;
  }
  if (bPin) bPin.textContent = e.pin ? `🔒 @ Protegido (PIN ${e.pin})` : '🔒 Travar @ com PIN';

  const lista = document.getElementById('lista-trabalhos');
  if (lista) {
    lista.innerHTML = '';
    for (const t of TRABALHOS) {
      const b = document.createElement('button');
      b.className = 'trab-btn' + (t.id === e.trabalho ? ' ativo' : '');
      const g = Math.round(t.ouroBase * (1 + (e.nivelOficina - 1) * 0.5));
      b.innerHTML = `<span>${t.nome}</span><span style="color:#e8c97e;">+${g}</span>`;
      b.addEventListener('click', () => {
        morador.setTrabalho(t.id);
        toastEco(`Trabalho: ${t.nome}`);
        sincronizarBonecoMapa();
        atualizarHudGeral();
      });
      lista.appendChild(b);
    }
  }
  renderizarChat();
  atualizarBadgeMissoes();
}

// ============================================================
// CARD DE LOTE / VAGUINHA + VOO DE CÂMERA + TRANSIÇÃO QUARTO/MAPA
// ============================================================
function mostrarCardLote(lote) {
  if (!cardLote || !lote) return;
  const tit = document.getElementById('lote-tit');
  const sub = document.getElementById('lote-sub');
  const btns = document.getElementById('lote-btns');
  const claNome = lote.faccao === 'solaris' ? 'Cidade Solaris' : 'Cidade Umbra';
  btns.innerHTML = '';

  if (lote.ehJogador) {
    const casaNome = NOMES_CASAS[Math.min(2, (lote.nivelCasa || 1) - 1)];
    tit.textContent = `${lote.dono} · SUA CASA (Lote #${lote.loteLocal + 1})`;
    sub.textContent = `${claNome} · Bairro #${morador.estado.bairro} · ${casaNome}`;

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
    tit.textContent = `VAGUINHA LIVRE #${lote.loteLocal + 1}`;
    sub.textContent = `Terreno disponível em ${claNome}`;

    if (lote.faccao === morador.estado.faccao) {
      const bMover = document.createElement('button');
      bMover.className = tutorialPasso === 2 ? 'acao pulsa-ouro' : 'acao';
      bMover.textContent = tutorialPasso === 2 ? '🔨 Construir Minha Casa aqui' : '🔨 Construir / Mover Minha Casa pra cá';
      bMover.addEventListener('click', () => {
        setSeguirBoneco(false);
        morador.setLoteLocal(lote.loteLocal);
        const res = focarLoteSincronizado(morador.estado.faccao, true);
        sincronizarBonecoMapa();
        atualizarHudGeral();
        if (res) {
          vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 12.5, pitch: 0.48 };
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
    }
    const bFechar = document.createElement('button');
    bFechar.textContent = 'Fechar';
    bFechar.addEventListener('click', () => abrirOverlayMapa(null));
    btns.appendChild(bFechar);
  } else {
    tit.textContent = `${lote.dono} · Lote #${lote.loteLocal + 1}`;
    sub.textContent = `Vizinho em ${claNome} · ${NOMES_CASAS[Math.min(2, (lote.nivelCasa || 1) - 1)]}`;
    const bFechar = document.createElement('button');
    bFechar.textContent = 'Fechar';
    bFechar.addEventListener('click', () => abrirOverlayMapa(null));
    btns.appendChild(bFechar);
  }

  abrirOverlayMapa('lote');
}

function executarTreinoEscola() {
  const { xpGanho, subiu } = morador.treinar();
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
    toastEco(subiu ? `⬆ Subiu para o Nível ${morador.estado.nivel}!` : `+${xpGanho} XP na Escola!`);
    mostrarPopupFlutuante(`+${xpGanho} XP`, '#66ffe0');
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
  const { ganho } = morador.trabalhar();
  sfx.moeda();
  toastEco(`+${ganho} Ouro guardado no cofre!`);
  mostrarPopupFlutuante(`+${ganho} Ouro`, '#f0c456');
  vfxAtual().moedas(posEfeito());
  pipeline.flash(0xffc040, 0.12);
  tremer(0.12);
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
// DUNGEON · COMBATE CONTRA LICH REI DA FENDA
// ============================================================
const BOSS_HP_MAX = 1000;
const SKILLS_DUNGEON = {
  corte: { nome: 'Corte', cd: 1.0, min: 80, max: 105, crit: 0.15 },
  fogo: { nome: 'Bola de Fogo', cd: 2.0, min: 130, max: 165, crit: 0.20 },
  raio: { nome: 'Raio Arcano', cd: 2.5, min: 165, max: 215, crit: 0.65 },
  area: { nome: 'Golpe de Área', cd: 3.5, min: 220, max: 280, crit: 0.30 },
};

const combateDungeon = {
  hp: BOSS_HP_MAX,
  hpMax: BOSS_HP_MAX,
  vivo: true,
  flashDanoT: 0,
  cdContraAtaque: 3.2,
  timerRespawn: null,
  cooldowns: { corte: 0, fogo: 0, raio: 0, area: 0 },
};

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
}

function atualizarHudDungeon() {
  const pct = Math.max(0, Math.min(100, (combateDungeon.hp / combateDungeon.hpMax) * 100));
  if (dungHpFill) dungHpFill.style.width = `${pct}%`;
  if (dungHpTxt) dungHpTxt.textContent = `${combateDungeon.hp} / ${combateDungeon.hpMax} HP`;

  document.querySelectorAll('#barra-dungeon .skill-btn').forEach((btn) => {
    const id = btn.dataset.skill;
    const cfg = SKILLS_DUNGEON[id];
    const rem = combateDungeon.cooldowns[id] || 0;
    btn.disabled = !combateDungeon.vivo || rem > 0;
    const cdBar = btn.querySelector('.skill-cd');
    if (cdBar && cfg) {
      cdBar.style.width = rem > 0 ? `${Math.min(100, (rem / cfg.cd) * 100)}%` : '0%';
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

function renascerBossDungeon() {
  if (combateDungeon.timerRespawn) {
    clearTimeout(combateDungeon.timerRespawn);
    combateDungeon.timerRespawn = null;
  }
  combateDungeon.hp = combateDungeon.hpMax;
  combateDungeon.vivo = true;
  combateDungeon.flashDanoT = 0;
  combateDungeon.cdContraAtaque = 3.0;
  bossLich.root.visible = true;
  bossLich.root.position.copy(arenaDungeon.centroBoss);
  bossLich.root.scale.setScalar(1);
  dungeonVitoria?.classList.remove('aberto');
  const pBoss = bossLich.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
  vfxDungeon.explosaoMagica(pBoss, 'umbra', 1.4);
  vfxDungeon.flashLuz(pBoss, 0x9a5cff, 5, 0.45, 9);
  atualizarHudDungeon();
}

const dungVitSubEl = document.getElementById('dung-vit-sub');

function sincronizarBossRemoto(ev) {
  if (!ev?.boss) return;
  const b = ev.boss;
  combateDungeon.hpMax = b.hpMax || BOSS_HP_MAX;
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
  atualizarHudDungeon();

  const pChao = bossLich.root.position.clone();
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

  if (ehMeuGolpe) {
    morador.ganharOuro(150);
    const { subiu } = morador.ganharXP(80);
    morador.ganharPontosCla(50);
    atualizarHudGeral();
    sincronizarBonecoMapa();
    if (subiu) {
      atualizarHeroiDungeon();
      setTimeout(() => mostrarPopupFlutuante(`⬆ NÍVEL ${morador.estado.nivel}!`, '#ffe9a8'), 250);
    }
    if (dungVitSubEl) {
      dungVitSubEl.textContent = matador
        ? `🏆 Você (${matador}) derrotou o Lich! +150 Ouro · +80 XP · +50 Pontos`
        : '+150 Ouro · +80 XP · +50 Pontos pro Clã';
    }
    if (matador) toastEco('🏆 Você deu o golpe final no Lich Rei!');
  } else {
    const facTxt = opcoes.faccao === 'umbra' ? 'UMBRA' : 'SOLARIS';
    if (dungVitSubEl) {
      dungVitSubEl.textContent = `🏆 Derrotado por ${matador} (${facTxt})! Respawn em 3s...`;
    }
    toastEco(`🏆 ${matador} (${facTxt}) derrotou o Lich Rei!`);
  }

  if (tela === 'dungeon') dungeonVitoria?.classList.add('aberto');
  if (ehMeuGolpe) {
    window.dispatchEvent(new CustomEvent('reinos:dungeon', {
      detail: { tipo: 'vitoria', skill, dano },
    }));
  }

  if (!opcoes.semRespawnLocal) {
    if (combateDungeon.timerRespawn) clearTimeout(combateDungeon.timerRespawn);
    combateDungeon.timerRespawn = setTimeout(() => {
      if (tela === 'dungeon') renascerBossDungeon();
    }, 3000);
  }
}

function aplicarDanoBoss(skill, dano, ehCrit, posImpacto) {
  if (tela !== 'dungeon' || !combateDungeon.vivo) return;
  const online = net.status().estado === 'online';
  combateDungeon.hp = Math.max(0, combateDungeon.hp - dano);
  combateDungeon.flashDanoT = 0.22;
  mostrarDanoFlutuante(
    posImpacto || bossLich.root.position.clone().add(new THREE.Vector3(0, 2.8, 0)),
    ehCrit ? `-${dano} CRÍTICO!` : `-${dano}`,
    ehCrit ? 'crit' : ''
  );
  window.dispatchEvent(new CustomEvent('reinos:dungeon', {
    detail: { tipo: 'ataque', skill, dano },
  }));
  atualizarHudDungeon();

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

function usarSkillDungeon(skillId) {
  if (tela !== 'dungeon' || !combateDungeon.vivo) return;
  const cfg = SKILLS_DUNGEON[skillId];
  if (!cfg || (combateDungeon.cooldowns[skillId] || 0) > 0) return;

  combateDungeon.cooldowns[skillId] = cfg.cd;
  atualizarHudDungeon();

  const pChao = bossLich.root.position.clone();
  const pBoss = pChao.clone().add(new THREE.Vector3(0, 1.8, 0));
  const pDano = pChao.clone().add(new THREE.Vector3(0, 3.0, 0));

  let hx = 0, hz = 3.2;
  if (heroiDungeonObj) {
    hx = heroiDungeonObj.root.position.x;
    hz = heroiDungeonObj.root.position.z;
    heroiDungeonObj.root.rotation.y = Math.atan2(pChao.x - hx, pChao.z - hz);
    heroiDungeonObj.dispararAcao?.();
  }
  const pHeroi = new THREE.Vector3(hx, 1.25, hz);
  const ry = heroiDungeonObj ? heroiDungeonObj.root.rotation.y : Math.PI;

  const ehCrit = Math.random() < cfg.crit;
  const base = cfg.min + Math.random() * (cfg.max - cfg.min);
  const dano = Math.round(base * (ehCrit ? 1.45 : 1));

  if (skillId === 'corte') {
    setTimeout(() => {
      if (tela !== 'dungeon' || !combateDungeon.vivo) return;
      vfxDungeon.corteEspada(pBoss, ry, 0xffd27a, 1.85, 0.45);
      vfxDungeon.estrelaImpacto(pBoss, 0xffe490, 1.9);
      pipeline.chroma(0.005);
      tremer(0.24);
      aplicarDanoBoss(skillId, dano, ehCrit, pDano);
    }, 110);
  } else if (skillId === 'fogo') {
    vfxDungeon.projetil(pHeroi, pBoss, 'solaris', {
      velocidade: 14,
      tamanho: 1.35,
      aoAcertar: () => {
        if (tela !== 'dungeon' || !combateDungeon.vivo) return;
        vfxDungeon.estrelaImpacto(pBoss, 0xff9030, 2.2);
        ondaEm(pBoss, 0.55);
        pipeline.chroma(0.006);
        tremer(0.34);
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
  } else if (skillId === 'area') {
    vfxDungeon.ondaArea(pChao, 4.8, 'solaris');
    vfxDungeon.explosaoMagica(pBoss, 'solaris', 1.5);
    vfxDungeon.rachaduras(pChao, 3.6, 'solaris', 2.2);
    ondaEm(pChao, 0.95);
    pipeline.flash(0xffb040, 0.32);
    pipeline.chroma(0.009);
    tremer(0.65);
    aplicarDanoBoss(skillId, dano, ehCrit, pDano);
  }
}

bossLich.setAoAtaque((ev) => {
  if (tela !== 'dungeon' || !combateDungeon.vivo) return;
  const hx = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
  const hz = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;
  const alvo = new THREE.Vector3(hx, 1.1, hz);
  if (ev.tipo === 'area') {
    sfx.pedras();
    vfxDungeon.ondaArea(bossLich.root.position, 5.2, 'umbra');
    ondaEm(bossLich.root.position, 0.65);
    tremer(0.38);
    pipeline.chroma(0.006);
    mostrarDanoFlutuante(alvo, '-Lich!', 'boss');
  } else {
    const origem = bossLich.getPontoOrbe(new THREE.Vector3());
    sfx.esferaArcana();
    if (ev.tipo === 'raio') {
      vfxDungeon.raioArcano(origem, alvo, 'umbra', 0.45, 0.2);
      tremer(0.32);
      pipeline.chroma(0.005);
      mostrarDanoFlutuante(alvo, '-Lich!', 'boss');
    } else {
      vfxDungeon.projetil(origem, alvo, 'umbra', {
        velocidade: 13,
        tamanho: 1.15,
        aoAcertar: () => {
          if (tela !== 'dungeon') return;
          sfx.pedras();
          tremer(0.28);
          pipeline.chroma(0.005);
          mostrarDanoFlutuante(alvo, '-Lich!', 'boss');
        },
      });
    }
  }
});

function abrirTela(novaTela) {
  const mudou = novaTela !== tela;
  tela = novaTela;
  pipeline.cortarBlur(); // troca de cena = corte de câmera (sem motion blur gigante)
  vooAlvo = null;
  abrirOverlayMapa(null);
  if (mudou) {
    if (tela === 'dungeon') sfx.bossLich();
    else if (tela === 'quarto') sfx.abrir();
    else sfx.fechar();
  }
  if (tela !== 'dungeon' && combateDungeon.timerRespawn) {
    clearTimeout(combateDungeon.timerRespawn);
    combateDungeon.timerRespawn = null;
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
      camDist = 18.0;
      camPitch = 0.46;
      camYaw = 0;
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
    camAlvo.set(0, 1.9, -1.6);
    camYaw = 0.26;
    camPitch = 0.30;
    camDist = 13.5;
    arenaDungeon.setRunasAtivas(1);
    atualizarHeroiDungeon();
    const bossSrv = net.status().boss;
    if (net.status().estado === 'online' && bossSrv) {
      combateDungeon.hpMax = bossSrv.hpMax || BOSS_HP_MAX;
      combateDungeon.hp = Math.max(0, Math.min(combateDungeon.hpMax, bossSrv.hp));
      combateDungeon.vivo = combateDungeon.hp > 0;
      bossLich.root.visible = combateDungeon.vivo;
      if (combateDungeon.vivo) {
        bossLich.root.position.copy(arenaDungeon.centroBoss);
        bossLich.root.scale.setScalar(1);
        dungeonVitoria?.classList.remove('aberto');
      }
      atualizarHudDungeon();
    } else if (!combateDungeon.vivo) {
      renascerBossDungeon();
    } else {
      atualizarHudDungeon();
    }
    if (dica) dica.textContent = '1-4 ou Clique nos botões: usar Skills · WASD: mover · Arraste: girar câmera';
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
    camYaw = 0.0;
    camPitch = 0.12;
    camDist = 3.05;
    atualizarAvatar3D();
    sincronizarBotoesAvatar();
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
  const res = mapa.focarJogador(
    morador.estado.arroba,
    faccao,
    morador.estado.loteLocal,
    morador.estado.nivelCasa,
    animar
  );
  if (res?.lote && res.lote.loteLocal !== morador.estado.loteLocal) {
    morador.setLoteLocal(res.lote.loteLocal);
  }
  return res;
}

function entrarComArroba(arrobaRaw) {
  morador.carregar(arrobaRaw || '@yngxan');
  nivelPreview = null;
  skinPreviewTemp = null;
  modalEntrada?.classList.remove('aberto');
  if (tela !== 'mapa') abrirTela('mapa');

  let primeiraVisita = false;
  try {
    primeiraVisita = !localStorage.getItem(TUTORIAL_KEY);
  } catch (_) {}

  const res = focarLoteSincronizado(morador.estado.faccao, !primeiraVisita);
  atualizarAvatar3D();
  sincronizarBotoesAvatar();
  atualizarHudGeral();
  net.conectar(snapshotRede());
  mapa.sincronizarJogadoresOnline(net.status().online, morador.estado.arroba);

  if (primeiraVisita) {
    aplicarPassoTutorial(1, { autoAbrir: true });
  } else if (res) {
    vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 12.5, pitch: 0.46 };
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
    vooAlvo = { x: res.x, y: 1.0, z: res.z, dist: 12.0, pitch: 0.45 };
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
  if (net.status().estado === 'online' && combateDungeon.hp <= 0) {
    toastEco('⏳ Aguardando respawn global do Boss (3s)...');
    return;
  }
  sfx.bossLich();
  renascerBossDungeon();
});
document.querySelectorAll('#barra-dungeon .skill-btn').forEach((btn) => {
  btn.addEventListener('click', () => usarSkillDungeon(btn.dataset.skill));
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

// Botões de Rotina (Escola, Trabalho, Evoluir Casa, PIN)
document.getElementById('btn-treinar')?.addEventListener('click', executarTreinoEscola);

document.getElementById('btn-trabalhar')?.addEventListener('click', executarTrabalhoFazenda);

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
    toastEco(morador.estado.nivelCasa >= 3 ? 'Casa já está no nível máximo!' : `Precisa de ${morador.custoCasa()} Ouro.`);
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
  mapa.iniciarGuerra(() => {
    atualizarHudGeral();
    sincronizarMusicaContexto();
  });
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

function tratarCliqueMapa(clientX, clientY) {
  if (tela !== 'mapa' || modalEntrada?.classList.contains('aberto')) return;
  const rect = canvas.getBoundingClientRect();
  mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  const hit = mapa.selecionarPorRay(raycaster);
  if (!hit) return;
  sfx.clique();
  if (hit.ponto) {
    const corClique = hit.tipoClick === 'prefeito' ? 0xffe9a8 : (COR_FACCAO[hit.faccao || hit.lote?.faccao] || 0xffe9a8);
    vfxMapa.clique(hit.ponto, corClique);
    ondaEm(hit.ponto, 0.25);
  }
  if (hit.tipoClick === 'prefeito') {
    abrirDialogoPrefeito('saudacao');
  } else if (hit.tipoClick === 'lote') {
    setSeguirBoneco(false);
    vooAlvo = { x: hit.lote.x, y: 1.0, z: hit.lote.z, dist: 14.5, pitch: 0.44 };
    mostrarCardLote(hit.lote);
  } else if (hit.tipoClick === 'escola') {
    setSeguirBoneco(false);
    vooAlvo = { x: hit.x, y: 1.4, z: hit.z, dist: 14.5, pitch: 0.44 };
    mostrarCardEscola(hit);
  } else if (hit.tipoClick === 'fazenda') {
    setSeguirBoneco(false);
    vooAlvo = { x: hit.x, y: 1.2, z: hit.z, dist: 15.5, pitch: 0.44 };
    mostrarCardFazenda(hit);
  } else if (hit.tipoClick === 'meu_boneco') {
    setSeguirBoneco(true);
  } else if (hit.tipoClick === 'dungeon') {
    abrirTela('dungeon');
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
    } else if (ponteirosAtivos.size >= 2) {
      touchTeveMulti = true;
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
        camAlvo.x = THREE.MathUtils.clamp(camAlvo.x + dir.x, -42, 42);
        camAlvo.z = THREE.MathUtils.clamp(camAlvo.z + dir.z, -36, 36);
      } else if (ponteirosAtivos.size >= 2) {
        const g = dadosPinca();
        if (pincaDistAnt != null && g.dist > 1) {
          camDist = THREE.MathUtils.clamp(camDist * (pincaDistAnt / g.dist), 3.5, 58.0);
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
    } else {
      camYaw -= dx * 0.008;
      const maxP = tela === 'dungeon' ? 0.72 : 0.66;
      const minP = tela === 'dungeon' ? 0.08 : -0.14;
      camPitch = Math.max(minP, Math.min(maxP, camPitch + dy * 0.006));
    }
    return;
  }

  if (!arrastando) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  if (paneando && tela === 'mapa') {
    const escala = camDist * 0.0015;
    const dir = projetarNoPlanoCamera(-dx * escala, -dy * escala);
    camAlvo.x = THREE.MathUtils.clamp(camAlvo.x + dir.x, -42, 42);
    camAlvo.z = THREE.MathUtils.clamp(camAlvo.z + dir.z, -36, 36);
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
  if (dispararClique && ponteirosAtivos.size === 0 && !touchTeveMulti && p) {
    const moveDist = Math.hypot(e.clientX - p.downX, e.clientY - p.downY);
    if (moveDist < 10) tratarCliqueMapa(e.clientX, e.clientY);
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
  const maxD = tela === 'mapa' ? 58.0 : (tela === 'dungeon' ? 17.5 : 4.8);
  const fator = tela === 'mapa' ? 0.012 : (tela === 'dungeon' ? 0.008 : 0.002);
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
    if (e.code === 'Digit1' || e.code === 'Space') { e.preventDefault(); usarSkillDungeon('corte'); }
    else if (e.code === 'Digit2') usarSkillDungeon('fogo');
    else if (e.code === 'Digit3') usarSkillDungeon('raio');
    else if (e.code === 'Digit4') usarSkillDungeon('area');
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

window.addEventListener('resize', onResize);
onResize();

// Inicialização no Mapa de Manhã (Escola / Treino)
mapa.setFaseRotina('manha', cena, true);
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
  const e = morador.estado;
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
    if (document.body.classList.contains('modo-reels')) setModoReels(false);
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
// Toca sozinha na 1ª visita de cada jogador (dá pra pular). ?cinematica força de novo.
let cinematicaJaVista = false;
try { cinematicaJaVista = localStorage.getItem('cinematicaVista') === '1'; } catch (_) {}
if (new URLSearchParams(location.search).has('cinematica') || !cinematicaJaVista) setTimeout(iniciarCinematica, 600);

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
function loop(agora) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  const t = agora * 0.001;

  if (tela === 'mapa') {
    mapa.atualizar(dt, t, camAlvo);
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
      camAlvo.x = THREE.MathUtils.clamp(camAlvo.x + velCamMapa.x * dt, -42, 42);
      camAlvo.z = THREE.MathUtils.clamp(camAlvo.z + velCamMapa.y * dt, -36, 36);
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
      camAlvo.lerp(_alvoTmp.set(vooAlvo.x, vooAlvo.y, vooAlvo.z), suave(4.5, dt));
      camDist = THREE.MathUtils.lerp(camDist, vooAlvo.dist, suave(4.0, dt));
      camPitch = THREE.MathUtils.lerp(camPitch, vooAlvo.pitch, suave(4.0, dt));
    }
    // Foco (miniatura): nítido onde a câmera olha, desfoca bem de leve o longe e o muito perto
    // (só com a câmera afastada; de perto fica tudo nítido pra ler as placas)
    pipeline.setDof(0.6 * THREE.MathUtils.smoothstep(camDist, 9, 22), camDist);
  } else if (tela === 'dungeon') {
    // Atualiza cooldowns das skills
    let cdMudou = false;
    for (const k of Object.keys(combateDungeon.cooldowns)) {
      if (combateDungeon.cooldowns[k] > 0) {
        combateDungeon.cooldowns[k] = Math.max(0, combateDungeon.cooldowns[k] - dt);
        cdMudou = true;
      }
    }
    if (cdMudou) atualizarHudDungeon();

    // Movimento livre do jogador na arena
    let mx = 0, mz = 0;
    if (teclas.has('KeyW') || teclas.has('ArrowUp')) mz -= 1;
    if (teclas.has('KeyS') || teclas.has('ArrowDown')) mz += 1;
    if (teclas.has('KeyA') || teclas.has('ArrowLeft')) mx -= 1;
    if (teclas.has('KeyD') || teclas.has('ArrowRight')) mx += 1;
    let andando = false;
    if (heroiDungeonObj && (mx !== 0 || mz !== 0)) {
      const len = Math.hypot(mx, mz);
      const dir = projetarNoPlanoCamera(mx / len, mz / len);
      const vel = 3.2;
      heroiDungeonObj.root.position.x += dir.x * vel * dt;
      heroiDungeonObj.root.position.z += dir.z * vel * dt;
      const distCentro = Math.hypot(heroiDungeonObj.root.position.x, heroiDungeonObj.root.position.z);
      if (distCentro > arenaDungeon.limites.raio) {
        const s = arenaDungeon.limites.raio / distCentro;
        heroiDungeonObj.root.position.x *= s;
        heroiDungeonObj.root.position.z *= s;
      }
      heroiDungeonObj.root.rotation.y = Math.atan2(dir.x, dir.z);
      andando = true;
    }
    if (heroiDungeonObj) heroiDungeonObj.atualizar(dt, andando);

    // Boss Lich: aura, tremor de dano e contra-ataques periódicos
    if (combateDungeon.vivo) {
      bossLich.atualizar(dt, false);
      const stLich = bossLich.getEstadoFX();
      vfxDungeon.auraAlmas(bossLich.root.position, dt, 'umbra', 1 + stLich.carga * 2.2, 1.3);
      if (stLich.carga > 0.15) {
        vfxDungeon.sugarEnergia(bossLich.getPontoOrbe(new THREE.Vector3()), dt, 'umbra', stLich.carga, 1.1);
      }
      if (combateDungeon.flashDanoT > 0) {
        combateDungeon.flashDanoT = Math.max(0, combateDungeon.flashDanoT - dt);
        const k = combateDungeon.flashDanoT / 0.22;
        bossLich.root.position.x = arenaDungeon.centroBoss.x + Math.sin(t * 75) * 0.14 * k;
        bossLich.root.position.z = arenaDungeon.centroBoss.z - 0.18 * k;
      } else {
        bossLich.root.position.copy(arenaDungeon.centroBoss);
      }
      combateDungeon.cdContraAtaque -= dt;
      if (combateDungeon.cdContraAtaque <= 0) {
        combateDungeon.cdContraAtaque = 3.4 + Math.random() * 1.4;
        const golpes = ['raio', 'area', 'leque'];
        bossLich.dispararAtaque(golpes[Math.floor(Math.random() * golpes.length)]);
      }
    } else {
      bossLich.root.scale.setScalar(Math.max(0.01, bossLich.root.scale.x - dt * 2.2));
      if (bossLich.root.scale.x <= 0.02) bossLich.root.visible = false;
    }

    arenaDungeon.atualizar(dt, t);
    vfxDungeon.chamas(arenaDungeon.pontosFogo, dt);
    vfxDungeon.ambiente({ x: 0, z: 0 }, dt, 'dungeon', 9);
    vfxDungeon.atualizar(dt);

    const hx = heroiDungeonObj ? heroiDungeonObj.root.position.x : 0;
    const hz = heroiDungeonObj ? heroiDungeonObj.root.position.z : 3.2;
    camAlvo.lerp(_alvoTmp.set(hx * 0.35, 1.85, (hz + arenaDungeon.centroBoss.z) * 0.45), suave(5.0, dt));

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
    const offsetX = (painelAberto && window.innerWidth > 720) ? 0.34 : 0;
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

    camAlvo.lerp(_alvoTmp.set(ativoObj.root.position.x + offsetX, 1.08, ativoObj.root.position.z), suave(7.5, dt));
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

  camera.position.set(
    camAlvo.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    camAlvo.y + Math.sin(camPitch) * camDist + (tela === 'mapa' ? 0.5 : 0.12),
    camAlvo.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  camera.lookAt(camAlvo);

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
  usarSkill: usarSkillDungeon,
  renascer: renascerBossDungeon,
  getEstado: () => ({ ...combateDungeon, cooldowns: { ...combateDungeon.cooldowns } }),
};

requestAnimationFrame(loop);
