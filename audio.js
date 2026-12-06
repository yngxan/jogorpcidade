// ============================================================================
// REINOS DA MURALHA · Motor de Áudio Procedural 16-bit / PS1 JRPG (Web Audio)
// Zero dependências externas · 100% offline · Autoplay-safe
// ============================================================================

const STORAGE_MUDO = 'reinos_som_mudo';
const STORAGE_VOL = 'reinos_som_volume';

let ctx = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let delayNode = null;
let delaySend = null;
let noiseBuffer = null;

let mudo = false;
let volume = 0.65;
let temaAtual = null;
let seqTimer = null;
let seqStep = 0;
let nextNoteTime = 0;
let desbloqueioInstalado = false;

try {
  mudo = localStorage.getItem(STORAGE_MUDO) === '1';
  const vSalvo = parseFloat(localStorage.getItem(STORAGE_VOL));
  if (!Number.isNaN(vSalvo)) volume = Math.max(0, Math.min(1, vSalvo));
} catch (_) {}

// ============================================================================
// TABELA MUSICAL & COMPILADOR DE PARTITURAS
// ============================================================================
const NOTAS_SEMI = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
  F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9,
  'A#': 10, Bb: 10, B: 11,
};

function notaFreq(nome) {
  if (!nome || nome === '.' || nome === '-') return 0;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(nome);
  if (!m) return 0;
  const semi = NOTAS_SEMI[m[1]];
  if (semi === undefined) return 0;
  const midi = (Number(m[2]) + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Converte 8 barras de texto (16 passos cada) em lista indexada { freq, dur }
function compilarMelodia(barras) {
  const tokens = barras.join(' ').trim().split(/\s+/);
  const steps = new Array(tokens.length).fill(null);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === '.' || t === '-') continue;
    let dur = 1;
    while (i + dur < tokens.length && tokens[i + dur] === '-') dur++;
    const freq = notaFreq(t);
    if (freq > 0) steps[i] = { freq, dur };
  }
  return steps;
}

// Gera padrão de baixo (128 passos) a partir de 8 acordes { bass, fifth }
function gerarBaixo(acordes, modo = 'bounce') {
  const steps = new Array(128).fill(null);
  for (let b = 0; b < 8; b++) {
    const { bass, fifth } = acordes[b];
    const r = notaFreq(bass);
    const f = notaFreq(fifth);
    const oct = r * 2;
    const base = b * 16;
    if (modo === 'bounce') {
      steps[base + 0] = { freq: r, dur: 2 };
      steps[base + 4] = { freq: oct, dur: 1 };
      steps[base + 6] = { freq: f, dur: 2 };
      steps[base + 8] = { freq: r, dur: 2 };
      steps[base + 12] = { freq: oct, dur: 1 };
      steps[base + 14] = { freq: f, dur: 2 };
    } else if (modo === 'drive') {
      for (let s = 0; s < 16; s += 2) {
        const fq = s % 8 === 6 ? f : (s % 4 === 2 ? oct : r);
        steps[base + s] = { freq: fq, dur: 1 };
      }
    } else if (modo === 'gallop') {
      const pat = [r, r, oct, r, f, r, oct, r, r, r, oct, r, f, oct, f, r];
      for (let s = 0; s < 16; s++) {
        steps[base + s] = { freq: pat[s], dur: 1 };
      }
    } else if (modo === 'calm') {
      steps[base + 0] = { freq: r, dur: 7 };
      steps[base + 8] = { freq: f, dur: 7 };
    } else {
      steps[base + 0] = { freq: r, dur: 4 };
      steps[base + 4] = { freq: f, dur: 4 };
      steps[base + 8] = { freq: oct, dur: 4 };
      steps[base + 12] = { freq: f, dur: 4 };
    }
  }
  return steps;
}

// Gera arpejo de acompanhamento (128 passos) a partir das tríades/tétrades das 8 barras
function gerarArp(acordes, modo = 'lute') {
  const steps = new Array(128).fill(null);
  for (let b = 0; b < 8; b++) {
    const notas = acordes[b].arp.map(notaFreq);
    const base = b * 16;
    if (modo === 'lute') {
      const idx = [0, 1, 2, 3, 2, 1, 2, 3];
      for (let i = 0; i < 8; i++) {
        steps[base + i * 2] = { freq: notas[idx[i] % notas.length], dur: 1 };
      }
    } else if (modo === 'harp') {
      const idx = [0, 1, 2, 3, 2, 1, 0, 2];
      for (let i = 0; i < 8; i++) {
        steps[base + i * 2] = { freq: notas[idx[i] % notas.length], dur: 2 };
      }
    } else if (modo === 'power') {
      for (let i = 0; i < 16; i += 2) {
        steps[base + i] = { freq: notas[(i / 2) % notas.length], dur: 1 };
      }
    }
  }
  return steps;
}

function expandirBateria(padraoBar) {
  const tokens = padraoBar.trim().split(/\s+/);
  const out = new Array(128).fill('.');
  for (let i = 0; i < 128; i++) {
    out[i] = tokens[i % tokens.length] || '.';
  }
  return out;
}

// ============================================================================
// DEFINIÇÃO DAS 6 TRILHAS (16-BIT SNES + PS1 DARK FANTASY)
// ============================================================================
const ACORDES_MANHA = [
  { bass: 'D2', fifth: 'A2', arp: ['D4', 'F#4', 'A4', 'D5'] },
  { bass: 'A2', fifth: 'E3', arp: ['A3', 'C#4', 'E4', 'A4'] },
  { bass: 'B2', fifth: 'F#3', arp: ['B3', 'D4', 'F#4', 'B4'] },
  { bass: 'F#2', fifth: 'C#3', arp: ['F#3', 'A3', 'C#4', 'F#4'] },
  { bass: 'G2', fifth: 'D3', arp: ['G3', 'B3', 'D4', 'G4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D4', 'F#4', 'A4', 'D5'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'A2', fifth: 'E3', arp: ['A3', 'C#4', 'E4', 'G4'] },
];

const ACORDES_TARDE = [
  { bass: 'G2', fifth: 'D3', arp: ['G3', 'B3', 'D4', 'G4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D4', 'F#4', 'A4', 'D5'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'C2', fifth: 'G2', arp: ['C4', 'E4', 'G4', 'C5'] },
  { bass: 'G2', fifth: 'D3', arp: ['G3', 'B3', 'D4', 'G4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D4', 'F#4', 'A4', 'D5'] },
  { bass: 'A2', fifth: 'E3', arp: ['A3', 'C4', 'E4', 'A4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D4', 'F#4', 'A4', 'C5'] },
];

const ACORDES_NOITE = [
  { bass: 'F#2', fifth: 'C#3', arp: ['F#3', 'A3', 'C#4', 'E4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D3', 'F#3', 'A3', 'C#4'] },
  { bass: 'B2', fifth: 'F#3', arp: ['B3', 'D4', 'F#4', 'A4'] },
  { bass: 'C#2', fifth: 'G#2', arp: ['C#3', 'F3', 'G#3', 'B3'] },
  { bass: 'F#2', fifth: 'C#3', arp: ['F#3', 'A3', 'C#4', 'E4'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G#3', 'B3', 'E4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D3', 'F#3', 'A3', 'C#4'] },
  { bass: 'C#2', fifth: 'G#2', arp: ['C#3', 'E3', 'G#3', 'B3'] },
];

const ACORDES_GUERRA = [
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'C2', fifth: 'G2', arp: ['C3', 'E3', 'G3', 'C4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D3', 'F#3', 'A3', 'D4'] },
  { bass: 'B2', fifth: 'F#3', arp: ['B2', 'D4', 'F#4', 'B4'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'A2', fifth: 'E3', arp: ['A3', 'C4', 'E4', 'A4'] },
  { bass: 'C2', fifth: 'G2', arp: ['C3', 'E3', 'G3', 'C4'] },
  { bass: 'B2', fifth: 'F#3', arp: ['B3', 'D#4', 'F#4', 'A4'] },
];

const ACORDES_BOSS = [
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'F2', fifth: 'C3', arp: ['F3', 'A3', 'C4', 'F4'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'B2', fifth: 'F#3', arp: ['B3', 'D#4', 'F#4', 'A4'] },
  { bass: 'A2', fifth: 'E3', arp: ['A3', 'C4', 'E4', 'A4'] },
  { bass: 'F2', fifth: 'C3', arp: ['F3', 'A3', 'C4', 'F4'] },
  { bass: 'B2', fifth: 'F#3', arp: ['B3', 'D#4', 'F#4', 'B4'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
];

const ACORDES_INTERIOR = [
  { bass: 'C2', fifth: 'G2', arp: ['C3', 'E3', 'G3', 'B3'] },
  { bass: 'G2', fifth: 'D3', arp: ['G3', 'B3', 'D4', 'G4'] },
  { bass: 'A2', fifth: 'E3', arp: ['A3', 'C4', 'E4', 'G4'] },
  { bass: 'E2', fifth: 'B2', arp: ['E3', 'G3', 'B3', 'E4'] },
  { bass: 'F2', fifth: 'C3', arp: ['F3', 'A3', 'C4', 'E4'] },
  { bass: 'C2', fifth: 'G2', arp: ['C3', 'E3', 'G3', 'C4'] },
  { bass: 'D2', fifth: 'A2', arp: ['D3', 'F3', 'A3', 'C4'] },
  { bass: 'G2', fifth: 'D3', arp: ['G3', 'B3', 'D4', 'F4'] },
];

const TEMAS = {
  manha: {
    bpm: 116,
    leadWave: 'square',
    leadVol: 0.085,
    arpVol: 0.055,
    bassVol: 0.14,
    drumVol: 0.06,
    lead: compilarMelodia([
      'A4 - B4 - D5 - - . F#5 - E5 - D5 - A4 -',
      'E5 - - . C#5 - A4 - B4 - C#5 - E5 - C#5 -',
      'D5 - - . B4 - F#4 - B4 - C#5 - D5 - F#5 -',
      'C#5 - - . A4 - F#4 - A4 - B4 - C#5 - A4 -',
      'B4 - D5 - G5 - - . F#5 - E5 - D5 - B4 -',
      'A4 - D5 - F#5 - - . E5 - D5 - A4 - F#4 -',
      'G4 - B4 - E5 - D5 - C#5 - E5 - A5 - G5 -',
      'F#5 - - . D5 - - . A4 - - . . . . .',
    ]),
    arp: gerarArp(ACORDES_MANHA, 'lute'),
    bass: gerarBaixo(ACORDES_MANHA, 'bounce'),
    drums: expandirBateria('k . h . s . h . k . h . s . h .'),
  },

  tarde: {
    bpm: 126,
    leadWave: 'sawtooth',
    leadVol: 0.08,
    arpVol: 0.055,
    bassVol: 0.14,
    drumVol: 0.075,
    lead: compilarMelodia([
      'D5 - G5 - B5 - A5 - G5 - - . D5 - - .',
      'F#5 - A5 - D6 - C6 - A5 - - . F#5 - - .',
      'G5 - - . E5 - B4 - E5 - F#5 - G5 - B5 -',
      'G5 - - . E5 - C5 - G4 - C5 - E5 - G5 -',
      'B5 - - . G5 - D5 - G5 - A5 - B5 - G5 -',
      'A5 - - . F#5 - D5 - A4 - D5 - F#5 - A5 -',
      'C6 - B5 - A5 - E5 - A5 - G5 - F#5 - E5 -',
      'D5 - - . F#5 - - . A5 - - . C6 - B5 A5',
    ]),
    arp: gerarArp(ACORDES_TARDE, 'lute'),
    bass: gerarBaixo(ACORDES_TARDE, 'drive'),
    drums: expandirBateria('k . h . s . h k . k h . s . h .'),
  },

  noite: {
    bpm: 84,
    leadWave: 'triangle',
    leadVol: 0.11,
    arpVol: 0.055,
    bassVol: 0.13,
    drumVol: 0.03,
    lead: compilarMelodia([
      'C#5 - - . A4 - - . F#4 - A4 - C#5 - - .',
      'F#5 - - . E5 - - . C#5 - - . A4 - - .',
      'D5 - - . B4 - - . F#4 - B4 - D5 - - .',
      'C#5 - - . G#4 - - . F4 - - . . . . .',
      'A5 - - . F#5 - - . C#5 - - . A4 - - .',
      'G#5 - - . E5 - - . B4 - - . G#4 - - .',
      'F#5 - - . E5 - D5 - C#5 - - . A4 - - .',
      'B4 - - . G#4 - - . C#5 - - . . . . .',
    ]),
    arp: gerarArp(ACORDES_NOITE, 'harp'),
    bass: gerarBaixo(ACORDES_NOITE, 'calm'),
    drums: expandirBateria('. . . . h . . . . . . . h . . .'),
  },

  guerra: {
    bpm: 148,
    leadWave: 'sawtooth',
    leadVol: 0.095,
    arpVol: 0.06,
    bassVol: 0.15,
    drumVol: 0.095,
    lead: compilarMelodia([
      'E5 - - . B4 - E5 - G5 - - . F#5 - E5 -',
      'G5 - - . E5 - C5 - E5 - G5 - C6 - B5 -',
      'A5 - - . F#5 - D5 - F#5 - A5 - D6 - C6 -',
      'B5 - - . F#5 - - . D5 - F#5 - B5 - A5 -',
      'G5 - - . E5 - B4 - E5 - G5 - B5 - G5 -',
      'A5 - - . E5 - C5 - A4 - C5 - E5 - A5 -',
      'G5 - F#5 - E5 - G5 - C6 - B5 - A5 - G5 -',
      'F#5 - - . D#5 - - . B4 - - . D#5 - F#5 -',
    ]),
    arp: gerarArp(ACORDES_GUERRA, 'power'),
    bass: gerarBaixo(ACORDES_GUERRA, 'gallop'),
    drums: expandirBateria('k . h . s . h k k . h . s . h s'),
  },

  boss: {
    bpm: 152,
    leadWave: 'square',
    leadVol: 0.095,
    arpVol: 0.065,
    bassVol: 0.16,
    drumVol: 0.10,
    lead: compilarMelodia([
      'E5 . G5 . B5 - E5 . F#5 . G5 . B5 - - .',
      'F5 . A5 . C6 - F5 . E5 . D5 . C5 - A4 -',
      'E5 . G5 . B5 - E6 - D#6 - B5 - G5 - E5 -',
      'D#5 - F#5 - B5 - - . A5 - F#5 - D#5 - B4 -',
      'C5 - E5 - A5 - - . C6 - B5 - A5 - E5 -',
      'F5 - A5 - C6 - - . A5 - F5 - C5 - A4 -',
      'B5 - A5 - G5 - F#5 - D#5 - F#5 - B5 - D#6 -',
      'E6 - - . B5 - - . G5 - - . E5 - - .',
    ]),
    arp: gerarArp(ACORDES_BOSS, 'power'),
    bass: gerarBaixo(ACORDES_BOSS, 'gallop'),
    drums: expandirBateria('k k h . s . k h k k h . s . s h'),
  },

  interior: {
    bpm: 96,
    leadWave: 'triangle',
    leadVol: 0.105,
    arpVol: 0.055,
    bassVol: 0.12,
    drumVol: 0.025,
    lead: compilarMelodia([
      'E5 - - . G5 - - . B5 - A5 - G5 - E5 -',
      'D5 - - . B4 - - . G4 - B4 - D5 - G5 -',
      'E5 - - . C5 - - . A4 - C5 - E5 - G5 -',
      'B4 - - . E5 - - . G5 - F#5 - E5 - B4 -',
      'A4 - C5 - F5 - E5 - C5 - - . A4 - - .',
      'G4 - C5 - E5 - G5 - E5 - - . C5 - - .',
      'D5 - F5 - A5 - G5 - F5 - - . D5 - - .',
      'B4 - D5 - G5 - F5 - D5 - - . B4 - - .',
    ]),
    arp: gerarArp(ACORDES_INTERIOR, 'harp'),
    bass: gerarBaixo(ACORDES_INTERIOR, 'interior'),
    drums: expandirBateria('. . . . h . . . . . . . h . . .'),
  },
};

// ============================================================================
// INICIALIZAÇÃO & AUTOPLAY-SAFE AUDIO CONTEXT
// ============================================================================
function criarGrafoAudio() {
  if (ctx) return true;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  try {
    ctx = new AudioCtx();
  } catch (_) {
    return false;
  }

  // Compressor suave no master garante zero clipping quando vários SFX tocam juntos
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 18;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.16;

  masterGain = ctx.createGain();
  masterGain.gain.value = mudo ? 0 : volume;
  comp.connect(masterGain);
  masterGain.connect(ctx.destination);

  // Filtro passa-baixa dá calor SNES/PS1 DAC às ondas square/sawtooth
  const musicLP = ctx.createBiquadFilter();
  musicLP.type = 'lowpass';
  musicLP.frequency.value = 5800;
  musicLP.Q.value = 0.7;

  musicGain = ctx.createGain();
  musicGain.gain.value = 0.58;
  musicGain.connect(musicLP);
  musicLP.connect(comp);

  sfxGain = ctx.createGain();
  sfxGain.gain.value = 0.88;
  sfxGain.connect(comp);

  // Eco / Delay JRPG leve
  delayNode = ctx.createDelay(1.0);
  delayNode.delayTime.value = 0.19;
  const fb = ctx.createGain();
  fb.gain.value = 0.24;
  const delayLP = ctx.createBiquadFilter();
  delayLP.type = 'lowpass';
  delayLP.frequency.value = 2400;
  delaySend = ctx.createGain();
  delaySend.gain.value = 0.22;

  delayNode.connect(delayLP);
  delayLP.connect(fb);
  fb.connect(delayNode);
  delayLP.connect(delaySend);
  delaySend.connect(comp);

  // Buffer de ruído branco 1s reutilizado em bateria e SFX
  const len = ctx.sampleRate;
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  return true;
}

export function desbloquearAudio() {
  if (!criarGrafoAudio()) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (temaAtual && !mudo && !seqTimer) iniciarSequenciador();
    }).catch(() => {});
  } else if (temaAtual && !mudo && !seqTimer) {
    iniciarSequenciador();
  }
  return ctx.state === 'running';
}

function instalarDesbloqueioAuto() {
  if (desbloqueioInstalado || typeof window === 'undefined') return;
  desbloqueioInstalado = true;
  const aoGesto = () => {
    desbloquearAudio();
    if (ctx && ctx.state === 'running') {
      window.removeEventListener('pointerdown', aoGesto, true);
      window.removeEventListener('keydown', aoGesto, true);
      window.removeEventListener('touchstart', aoGesto, true);
    }
  };
  window.addEventListener('pointerdown', aoGesto, { capture: true, passive: true });
  window.addEventListener('keydown', aoGesto, { capture: true, passive: true });
  window.addEventListener('touchstart', aoGesto, { capture: true, passive: true });
}
instalarDesbloqueioAuto();

function podeTocar() {
  return !mudo && ctx && ctx.state === 'running';
}

// ============================================================================
// SÍNTESE DE INSTRUMENTOS MUSICAIS (SEQUENCIADOR)
// ============================================================================
function tocarNotaMusica(freq, durSec, { wave = 'square', vol = 0.08, cutoff = 3800, eco = false, detune = 0 } = {}) {
  if (!ctx || freq <= 0) return;
  const t0 = nextNoteTime;
  const osc = ctx.createOscillator();
  const filt = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t0);
  if (detune) osc.detune.setValueAtTime(detune, t0);

  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(cutoff, t0);

  const atk = 0.008;
  const rel = Math.min(0.09, durSec * 0.35);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + atk);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.65), t0 + Math.max(atk + 0.01, durSec - rel));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec + 0.02);

  osc.connect(filt);
  filt.connect(gain);
  gain.connect(musicGain);
  if (eco && delayNode) gain.connect(delayNode);

  osc.start(t0);
  osc.stop(t0 + durSec + 0.03);
}

function tocarBateria(tipo, vol) {
  if (!ctx || tipo === '.') return;
  const t0 = nextNoteTime;
  if (tipo === 'k') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, t0);
    osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.085);
    g.gain.setValueAtTime(vol * 1.45, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(g);
    g.connect(musicGain);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  } else if (tipo === 's') {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, t0);
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.95, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);
    src.connect(bp);
    bp.connect(g);
    g.connect(musicGain);
    src.start(t0);
    src.stop(t0 + 0.105);
  } else if (tipo === 'h') {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.38, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
    src.connect(hp);
    hp.connect(g);
    g.connect(musicGain);
    src.start(t0);
    src.stop(t0 + 0.045);
  }
}

function agendarPasso(tema, step, stepSec) {
  const nLead = tema.lead[step];
  if (nLead) {
    const dur = Math.max(stepSec * 0.75, nLead.dur * stepSec * 0.9);
    tocarNotaMusica(nLead.freq, dur, {
      wave: tema.leadWave,
      vol: tema.leadVol,
      cutoff: tema.leadWave === 'triangle' ? 5200 : 2800,
      eco: true,
    });
    if (temaAtual === 'noite') {
      tocarNotaMusica(nLead.freq * 2, dur * 0.55, {
        wave: 'sine',
        vol: tema.leadVol * 0.28,
        cutoff: 6000,
        eco: true,
      });
    } else if (temaAtual === 'guerra' || temaAtual === 'boss') {
      tocarNotaMusica(nLead.freq * 0.5, dur * 0.8, {
        wave: 'square',
        vol: tema.leadVol * 0.32,
        cutoff: 1600,
      });
    }
  }

  const nArp = tema.arp[step];
  if (nArp) {
    tocarNotaMusica(nArp.freq, Math.max(0.08, nArp.dur * stepSec * 0.85), {
      wave: 'triangle',
      vol: tema.arpVol,
      cutoff: 3200,
      eco: temaAtual === 'noite' || temaAtual === 'interior',
    });
  }

  const nBass = tema.bass[step];
  if (nBass) {
    tocarNotaMusica(nBass.freq, Math.max(0.07, nBass.dur * stepSec * 0.88), {
      wave: 'triangle',
      vol: tema.bassVol,
      cutoff: 1200,
    });
  }

  tocarBateria(tema.drums[step], tema.drumVol);
}

function tickSequenciador() {
  if (!podeTocar() || !temaAtual) return;
  const tema = TEMAS[temaAtual];
  if (!tema) return;
  const stepSec = 60 / tema.bpm / 4;
  while (nextNoteTime < ctx.currentTime + 0.14) {
    agendarPasso(tema, seqStep, stepSec);
    nextNoteTime += stepSec;
    seqStep = (seqStep + 1) % 128;
  }
}

function iniciarSequenciador() {
  pararSequenciador();
  if (!podeTocar() || !temaAtual) return;
  seqStep = 0;
  nextNoteTime = ctx.currentTime + 0.04;
  seqTimer = setInterval(tickSequenciador, 28);
}

function pararSequenciador() {
  if (seqTimer) {
    clearInterval(seqTimer);
    seqTimer = null;
  }
}

// ============================================================================
// CONTROLES PÚBLICOS DE TRILHA E VOLUME
// ============================================================================
export function tocarMusica(tema = 'manha') {
  const chave = TEMAS[tema] ? tema : 'manha';
  if (temaAtual === chave && seqTimer) return;
  temaAtual = chave;
  if (podeTocar()) {
    iniciarSequenciador();
  }
}

export function pararMusica() {
  temaAtual = null;
  pararSequenciador();
}

export function estaMudo() {
  return mudo;
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, Number(v) || 0));
  try { localStorage.setItem(STORAGE_VOL, String(volume)); } catch (_) {}
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(mudo ? 0 : volume, ctx.currentTime, 0.02);
  }
}

export function alternarMudo() {
  mudo = !mudo;
  try { localStorage.setItem(STORAGE_MUDO, mudo ? '1' : '0'); } catch (_) {}
  if (!mudo) desbloquearAudio();
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(mudo ? 0 : volume, ctx.currentTime, 0.02);
  }
  if (mudo) pararSequenciador();
  else if (temaAtual && podeTocar()) iniciarSequenciador();
  return mudo;
}

// ============================================================================
// HELPERS DE SÍNTESE PARA SFX TÁTEIS
// ============================================================================
function pitchVar(pct = 0.05) {
  return 1 + (Math.random() * 2 - 1) * pct;
}

function oscEnv(freqIni, freqFim, dur, { wave = 'triangle', vol = 0.2, delay = 0, cutoff = 5000, eco = false } = {}) {
  if (!podeTocar()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const filt = ctx.createBiquadFilter();
  const g = ctx.createGain();

  osc.type = wave;
  osc.frequency.setValueAtTime(Math.max(20, freqIni), t0);
  if (freqFim && freqFim !== freqIni) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqFim), t0 + dur);
  }

  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(cutoff, t0);

  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  osc.connect(filt);
  filt.connect(g);
  g.connect(sfxGain);
  if (eco && delayNode) g.connect(delayNode);

  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseEnv(dur, { tipo = 'bandpass', freqIni = 1600, freqFim = 600, q = 1.0, vol = 0.2, delay = 0, eco = false } = {}) {
  if (!podeTocar() || !noiseBuffer) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filt = ctx.createBiquadFilter();
  filt.type = tipo;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(Math.max(40, freqIni), t0);
  if (freqFim && freqFim !== freqIni) {
    filt.frequency.exponentialRampToValueAtTime(Math.max(40, freqFim), t0 + dur);
  }

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  src.connect(filt);
  filt.connect(g);
  g.connect(sfxGain);
  if (eco && delayNode) g.connect(delayNode);

  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

// ============================================================================
// EFEITOS SONOROS ("GAME JUICE" COM MICRO-VARIAÇÃO DE PITCH)
// ============================================================================
export const sfx = {
  clique() {
    const p = pitchVar(0.06);
    oscEnv(680 * p, 940 * p, 0.045, { wave: 'triangle', vol: 0.16, cutoff: 4200 });
  },

  abrir() {
    const p = pitchVar(0.04);
    oscEnv(420 * p, 480 * p, 0.06, { wave: 'triangle', vol: 0.15 });
    oscEnv(640 * p, 720 * p, 0.08, { wave: 'triangle', vol: 0.15, delay: 0.045, eco: true });
  },

  fechar() {
    const p = pitchVar(0.04);
    oscEnv(540 * p, 460 * p, 0.055, { wave: 'triangle', vol: 0.14 });
    oscEnv(360 * p, 290 * p, 0.08, { wave: 'triangle', vol: 0.14, delay: 0.04 });
  },

  moeda() {
    const p = pitchVar(0.03);
    oscEnv(988 * p, 988 * p, 0.065, { wave: 'square', vol: 0.13, cutoff: 4400 });
    oscEnv(1319 * p, 1319 * p, 0.24, { wave: 'square', vol: 0.14, delay: 0.06, cutoff: 4800, eco: true });
    oscEnv(2637 * p, 2637 * p, 0.14, { wave: 'triangle', vol: 0.07, delay: 0.065 });
  },

  xp() {
    const p = pitchVar(0.04);
    oscEnv(523.25 * p, 523.25 * p, 0.07, { wave: 'triangle', vol: 0.16, eco: true });
    oscEnv(659.25 * p, 659.25 * p, 0.07, { wave: 'triangle', vol: 0.16, delay: 0.055, eco: true });
    oscEnv(783.99 * p, 1046.5 * p, 0.14, { wave: 'square', vol: 0.11, delay: 0.11, cutoff: 4000, eco: true });
  },

  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      oscEnv(f, f, 0.11, { wave: 'square', vol: 0.14, delay: idx * 0.065, cutoff: 3800, eco: true });
    });
    oscEnv(523.25, 523.25, 0.45, { wave: 'triangle', vol: 0.15, delay: 0.26, eco: true });
    oscEnv(659.25, 659.25, 0.45, { wave: 'triangle', vol: 0.13, delay: 0.26, eco: true });
    oscEnv(1046.5, 1046.5, 0.5, { wave: 'square', vol: 0.11, delay: 0.26, cutoff: 3600, eco: true });
  },

  construir() {
    const p = pitchVar(0.05);
    oscEnv(180 * p, 70 * p, 0.08, { wave: 'triangle', vol: 0.24 });
    noiseEnv(0.06, { tipo: 'bandpass', freqIni: 1200, freqFim: 500, vol: 0.18 });
    oscEnv(200 * p, 75 * p, 0.08, { wave: 'triangle', vol: 0.24, delay: 0.12 });
    noiseEnv(0.06, { tipo: 'bandpass', freqIni: 1400, freqFim: 550, vol: 0.18, delay: 0.12 });
    [293.66, 369.99, 440, 587.33].forEach((f) => {
      oscEnv(f, f, 0.34, { wave: 'triangle', vol: 0.11, delay: 0.24, eco: true });
    });
  },

  vozPrefeito() {
    const f = 175 + Math.random() * 70;
    oscEnv(f, f * 0.94, 0.04, { wave: 'square', vol: 0.085, cutoff: 1400 });
  },

  chat() {
    const p = pitchVar(0.06);
    oscEnv(360 * p, 610 * p, 0.055, { wave: 'sine', vol: 0.15 });
  },

  guerra() {
    oscEnv(146.83, 149.0, 0.85, { wave: 'sawtooth', vol: 0.17, cutoff: 1350, eco: true });
    oscEnv(220.0, 222.5, 0.85, { wave: 'sawtooth', vol: 0.14, cutoff: 1550, eco: true });
    oscEnv(110.0, 40.0, 0.75, { wave: 'triangle', vol: 0.28, delay: 0.1 });
    noiseEnv(0.95, { tipo: 'lowpass', freqIni: 850, freqFim: 140, q: 0.8, vol: 0.3, delay: 0.08, eco: true });
  },

  // --- SFX PROS VFX 3D (vfx3d.js / dungeon3d.js / Boss Lich) ---
  corte() {
    const p = pitchVar(0.08);
    noiseEnv(0.14, { tipo: 'bandpass', freqIni: 2600 * p, freqFim: 480 * p, q: 1.6, vol: 0.26 });
    oscEnv(1050 * p, 420 * p, 0.09, { wave: 'triangle', vol: 0.14, cutoff: 4200 });
  },

  bolaFogo() {
    const p = pitchVar(0.07);
    noiseEnv(0.28, { tipo: 'lowpass', freqIni: 1200 * p, freqFim: 160 * p, q: 1.2, vol: 0.28, eco: true });
    oscEnv(150 * p, 42 * p, 0.24, { wave: 'sawtooth', vol: 0.2, cutoff: 700 });
    noiseEnv(0.32, { tipo: 'lowpass', freqIni: 700 * p, freqFim: 110, vol: 0.24, delay: 0.12, eco: true });
  },

  esferaArcana() {
    const p = pitchVar(0.05);
    oscEnv(560 * p, 980 * p, 0.15, { wave: 'sine', vol: 0.18, eco: true });
    oscEnv(840 * p, 620 * p, 0.22, { wave: 'triangle', vol: 0.14, delay: 0.06, eco: true });
    oscEnv(1320 * p, 1760 * p, 0.12, { wave: 'sine', vol: 0.09, delay: 0.09, eco: true });
  },

  raioArcano() {
    const p = pitchVar(0.08);
    noiseEnv(0.22, { tipo: 'highpass', freqIni: 2200 * p, freqFim: 900 * p, vol: 0.22, eco: true });
    [1180, 740, 1480, 620, 960].forEach((f, i) => {
      oscEnv(f * p, f * p * 0.72, 0.045, { wave: 'square', vol: 0.14, delay: i * 0.032, cutoff: 3800 });
    });
  },

  golpeArea() {
    const p = pitchVar(0.05);
    oscEnv(165 * p, 32 * p, 0.42, { wave: 'triangle', vol: 0.34, cutoff: 900 });
    oscEnv(240 * p, 58 * p, 0.28, { wave: 'sawtooth', vol: 0.18, cutoff: 650 });
    noiseEnv(0.45, { tipo: 'lowpass', freqIni: 920 * p, freqFim: 120, vol: 0.28, eco: true });
  },

  pedras() {
    [0, 0.055, 0.11, 0.17].forEach((d) => {
      const p = pitchVar(0.18);
      oscEnv(220 * p, 85 * p, 0.08, { wave: 'triangle', vol: 0.18, delay: d });
      noiseEnv(0.09, { tipo: 'bandpass', freqIni: 980 * p, freqFim: 320 * p, q: 1.4, vol: 0.2, delay: d });
    });
  },

  bossLich() {
    oscEnv(110, 108, 0.9, { wave: 'triangle', vol: 0.24, eco: true });
    oscEnv(277.18, 273, 0.75, { wave: 'sine', vol: 0.13, eco: true });
    [0.08, 0.22, 0.36, 0.5].forEach((d, idx) => {
      const f = 420 - idx * 45;
      oscEnv(f, f * 0.7, 0.11, { wave: 'sawtooth', vol: 0.13, delay: d, cutoff: 1400, eco: true });
    });
  },

  // --- ETAPA 3: VITÓRIA DO BOSS & RESGATE DE MISSÃO DIÁRIA ---
  vitoriaBoss() {
    // Fanfarra curta gloriosa estilo SNES/PS1 (Sol Maior) + chuva de moedas
    const fanfarra = [
      [392.0, 0.0, 0.09],   // G4
      [493.88, 0.075, 0.09], // B4
      [587.33, 0.15, 0.09],  // D5
      [783.99, 0.23, 0.42],  // G5 (sustentado)
    ];
    fanfarra.forEach(([f, d, dur]) => {
      oscEnv(f, f, dur, { wave: 'square', vol: 0.14, delay: d, cutoff: 4000, eco: true });
      oscEnv(f * 0.5, f * 0.5, dur, { wave: 'triangle', vol: 0.11, delay: d });
    });
    // Acorde final brilhante
    [392.0, 493.88, 587.33].forEach((f) => {
      oscEnv(f, f, 0.44, { wave: 'triangle', vol: 0.11, delay: 0.23, eco: true });
    });
    // Chuva de moedas cintilante após a fanfarra
    [0.42, 0.51, 0.60, 0.69].forEach((d, i) => {
      const p = 1 + i * 0.06;
      oscEnv(988 * p, 988 * p, 0.055, { wave: 'square', vol: 0.1, delay: d, cutoff: 4600 });
      oscEnv(1319 * p, 1319 * p, 0.18, { wave: 'triangle', vol: 0.12, delay: d + 0.045, eco: true });
    });
  },

  resgateMissao() {
    // Acorde brilhante de recompensa + plim metálico duplo
    const acorde = [523.25, 659.25, 783.99, 987.77, 1174.66]; // Cmaj9
    acorde.forEach((f, idx) => {
      oscEnv(f, f, 0.28, { wave: 'triangle', vol: 0.13, delay: idx * 0.032, eco: true });
    });
    // Plim metálico duplo
    [0.18, 0.30].forEach((d, idx) => {
      const base = idx === 0 ? 1318.5 : 1760.0;
      oscEnv(base, base * 1.01, 0.18, { wave: 'square', vol: 0.11, delay: d, cutoff: 5200, eco: true });
      oscEnv(base * 2, base * 2, 0.16, { wave: 'sine', vol: 0.08, delay: d + 0.01, eco: true });
    });
  },

  // --- PASSO 4 (SPRINT 1): RAINHA ARANHA, SKILLS NOVAS & ROTINA ---
  bossAranha() {
    // Grave ameaçador + guincho sinistro + cliques rápidos de quelíceras
    oscEnv(88, 54, 0.78, { wave: 'sawtooth', vol: 0.2, cutoff: 520, eco: true });
    oscEnv(132, 92, 0.65, { wave: 'triangle', vol: 0.22, delay: 0.04 });
    oscEnv(1380, 520, 0.24, { wave: 'sawtooth', vol: 0.13, delay: 0.05, cutoff: 2600, eco: true });
    [0.02, 0.09, 0.16, 0.24, 0.33].forEach((d, i) => {
      const p = pitchVar(0.12);
      noiseEnv(0.045, { tipo: 'bandpass', freqIni: (2400 - i * 180) * p, freqFim: 1100 * p, q: 3.2, vol: 0.18, delay: d });
      oscEnv((920 - i * 65) * p, 420 * p, 0.04, { wave: 'square', vol: 0.09, delay: d, cutoff: 2800 });
    });
  },

  teia() {
    const p = pitchVar(0.07);
    noiseEnv(0.13, { tipo: 'bandpass', freqIni: 2100 * p, freqFim: 850 * p, q: 3.8, vol: 0.2 });
    oscEnv(310 * p, 690 * p, 0.05, { wave: 'triangle', vol: 0.14 });
    oscEnv(690 * p, 240 * p, 0.07, { wave: 'triangle', vol: 0.12, delay: 0.045, eco: true });
  },

  veneno() {
    // Borbulho ácido chiptune + chiado sutil
    noiseEnv(0.26, { tipo: 'highpass', freqIni: 2600, freqFim: 1400, vol: 0.12, eco: true });
    [0, 0.055, 0.115, 0.18].forEach((d, i) => {
      const p = pitchVar(0.12);
      const base = 240 + i * 55;
      oscEnv(base * p, base * 2.05 * p, 0.075, { wave: 'sine', vol: 0.15, delay: d, eco: true });
    });
  },

  escudo() {
    const p = pitchVar(0.03);
    [587.33, 880.0, 1174.66, 1760.0].forEach((f, idx) => {
      oscEnv(f * p, f * p, 0.24, { wave: 'triangle', vol: 0.12, delay: idx * 0.028, eco: true });
    });
    oscEnv(2349 * p, 1760 * p, 0.16, { wave: 'sine', vol: 0.09, delay: 0.04, eco: true });
  },

  danoPlayer(bloqueado = false) {
    const p = pitchVar(0.06);
    if (bloqueado) {
      oscEnv(520 * p, 290 * p, 0.08, { wave: 'triangle', vol: 0.14, eco: true });
      oscEnv(130 * p, 72 * p, 0.09, { wave: 'triangle', vol: 0.15 });
      return;
    }
    oscEnv(140 * p, 38 * p, 0.18, { wave: 'triangle', vol: 0.3 });
    oscEnv(195 * p, 56 * p, 0.14, { wave: 'sawtooth', vol: 0.18, cutoff: 750 });
    noiseEnv(0.11, { tipo: 'lowpass', freqIni: 820 * p, freqFim: 160, vol: 0.2 });
  },

  derrota() {
    // Frase descendente curta de Game Over retrô (Mi menor)
    const frase = [
      [329.63, 0.0, 0.18],   // E4
      [311.13, 0.17, 0.18],  // D#4
      [293.66, 0.34, 0.18],  // D4
      [246.94, 0.51, 0.52],  // B3
    ];
    frase.forEach(([f, d, dur]) => {
      oscEnv(f, f * 0.985, dur, { wave: 'square', vol: 0.12, delay: d, cutoff: 2200, eco: true });
      oscEnv(f * 0.5, f * 0.49, dur, { wave: 'triangle', vol: 0.14, delay: d });
    });
  },

  tickRotina() {
    // Sininho/plim bem suave e gostoso para ciclos automáticos
    const p = pitchVar(0.03);
    oscEnv(880 * p, 880 * p, 0.16, { wave: 'sine', vol: 0.075, eco: true });
    oscEnv(1318.5 * p, 1318.5 * p, 0.2, { wave: 'triangle', vol: 0.055, delay: 0.055, eco: true });
  },

  bloqueado() {
    const p = pitchVar(0.04);
    oscEnv(185 * p, 145 * p, 0.06, { wave: 'square', vol: 0.12, cutoff: 1100 });
    oscEnv(145 * p, 110 * p, 0.08, { wave: 'square', vol: 0.12, delay: 0.055, cutoff: 950 });
  },

  // --- PASSO 4 (SPRINT 2): OBRAS COLETIVAS (FAROL DO PORTO) ---
  contribuirObra() {
    const p = pitchVar(0.04);
    // Plim de moeda inicial
    oscEnv(988 * p, 988 * p, 0.055, { wave: 'square', vol: 0.12, cutoff: 4400 });
    oscEnv(1319 * p, 1319 * p, 0.16, { wave: 'triangle', vol: 0.14, delay: 0.045, eco: true });
    // 2 marteladas rítmicas táteis de obra
    [0.11, 0.22].forEach((d, idx) => {
      const f = (idx === 0 ? 195 : 225) * p;
      oscEnv(f, f * 0.36, 0.075, { wave: 'triangle', vol: 0.24, delay: d });
      noiseEnv(0.055, { tipo: 'bandpass', freqIni: 1350 * p, freqFim: 480 * p, q: 1.3, vol: 0.18, delay: d });
    });
    // Tom positivo de progresso
    oscEnv(587.33 * p, 880 * p, 0.15, { wave: 'triangle', vol: 0.11, delay: 0.26, eco: true });
  },

  monumentoPronto() {
    // Fanfarra épica de monumento inaugurado (Ré Maior)
    const fanfarra = [
      [293.66, 0.0, 0.09],   // D4
      [369.99, 0.075, 0.09], // F#4
      [440.0, 0.15, 0.09],   // A4
      [587.33, 0.23, 0.12],  // D5
      [739.99, 0.33, 0.12],  // F#5
      [880.0, 0.43, 0.55],   // A5 (clímax)
    ];
    fanfarra.forEach(([f, d, dur]) => {
      oscEnv(f, f, dur, { wave: 'square', vol: 0.13, delay: d, cutoff: 3900, eco: true });
      oscEnv(f * 0.5, f * 0.5, dur, { wave: 'triangle', vol: 0.12, delay: d });
    });
    // Acorde majestoso + sinos brilhantes do Farol
    [293.66, 440.0, 587.33, 739.99].forEach((f) => {
      oscEnv(f, f, 0.62, { wave: 'triangle', vol: 0.1, delay: 0.43, eco: true });
    });
    [
      [1174.66, 0.45],
      [1760.0, 0.56],
      [1479.98, 0.68],
      [2349.32, 0.80],
    ].forEach(([f, d]) => {
      oscEnv(f, f, 0.38, { wave: 'sine', vol: 0.11, delay: d, eco: true });
      oscEnv(f * 0.5, f * 0.5, 0.32, { wave: 'triangle', vol: 0.06, delay: d, eco: true });
    });
  },

  // --- PASSO 3 (SPRINT 3): VITÓRIA DA GUERRA & CARD STORIES 9:16 ---
  vitoriaGuerra() {
    // Fanfarra épica de trombeta chiptune conquistando a Prefeitura (Si bemol Maior)
    const trombeta = [
      [349.23, 0.00, 0.09],  // F4
      [349.23, 0.095, 0.09], // F4
      [349.23, 0.19, 0.09],  // F4
      [466.16, 0.29, 0.24],  // Bb4
      [440.00, 0.54, 0.11],  // A4
      [466.16, 0.66, 0.11],  // Bb4
      [587.33, 0.78, 0.14],  // D5
      [698.46, 0.93, 0.62],  // F5 (triunfo)
    ];
    trombeta.forEach(([f, d, dur]) => {
      oscEnv(f, f, dur, { wave: 'sawtooth', vol: 0.13, delay: d, cutoff: 2600, eco: true });
      oscEnv(f, f, dur, { wave: 'square', vol: 0.08, delay: d, cutoff: 3200 });
    });
    // Timpano grave nos acentos + acorde real de vitória
    [0.0, 0.29, 0.93].forEach((d) => {
      oscEnv(116.54, 52, 0.16, { wave: 'triangle', vol: 0.22, delay: d });
    });
    [233.08, 349.23, 466.16, 587.33].forEach((f) => {
      oscEnv(f, f, 0.68, { wave: 'triangle', vol: 0.11, delay: 0.93, eco: true });
    });
  },

  fotoCard() {
    const p = pitchVar(0.03);
    // Obturador duplo pixelado nítido
    noiseEnv(0.028, { tipo: 'highpass', freqIni: 3600 * p, freqFim: 2200 * p, vol: 0.22 });
    oscEnv(1600 * p, 900 * p, 0.025, { wave: 'triangle', vol: 0.12 });
    noiseEnv(0.034, { tipo: 'bandpass', freqIni: 2900 * p, freqFim: 1400 * p, q: 1.5, vol: 0.22, delay: 0.045 });
    // Brilho curto ao salvar o Card 9:16
    oscEnv(1318.5 * p, 1318.5 * p, 0.14, { wave: 'sine', vol: 0.12, delay: 0.08, eco: true });
    oscEnv(1975.5 * p, 1975.5 * p, 0.22, { wave: 'triangle', vol: 0.11, delay: 0.13, eco: true });
  },

  // --- PASSO 3 (FASE B): EVOLUÇÃO DE 8 NÍVEIS DA PREFEITURA ---
  evolucaoPrefeitura(nivel = 2) {
    const nv = Math.max(1, Math.min(8, Number(nivel) || 2));
    const p = pitchVar(0.02);

    // Sino imperial grave (fundamental + parciais metálicas)
    const sinoBase = 130.81 * p; // C3
    oscEnv(sinoBase, sinoBase * 0.995, 0.95, { wave: 'triangle', vol: 0.24, eco: true });
    oscEnv(sinoBase * 2.0, sinoBase * 1.99, 0.72, { wave: 'sine', vol: 0.13, eco: true });
    oscEnv(sinoBase * 2.76, sinoBase * 2.75, 0.45, { wave: 'sine', vol: 0.07, eco: true });

    // Arpejo ascendente chiptune/PS1 (cresce com o nível da Prefeitura: 1..8)
    const escala = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51];
    const qtdNotas = Math.min(escala.length, 3 + Math.ceil(nv * 0.65));
    for (let i = 0; i < qtdNotas; i++) {
      const f = escala[i] * p;
      const d = 0.09 + i * 0.055;
      oscEnv(f, f, 0.22, { wave: 'square', vol: 0.085 + nv * 0.005, delay: d, cutoff: 3400 + nv * 220, eco: true });
      oscEnv(f * 0.5, f * 0.5, 0.2, { wave: 'triangle', vol: 0.075, delay: d });
    }

    // Acorde triunfante final (mais encorpado nos níveis altos)
    const dAcorde = 0.09 + qtdNotas * 0.055;
    const durAcorde = 0.45 + nv * 0.05;
    const vozes = [261.63, 392.0, 523.25];
    if (nv >= 3) vozes.push(659.25);
    if (nv >= 5) vozes.push(783.99);
    if (nv >= 7) vozes.push(1046.5, 1318.51);
    vozes.forEach((f) => {
      oscEnv(f * p, f * p, durAcorde, { wave: 'triangle', vol: 0.1, delay: dAcorde, eco: true });
    });
    if (nv >= 6) {
      // Segundo badalar agudo imperial para Bastilha / Fortaleza
      oscEnv(1046.5 * p, 1046.5 * p, 0.42, { wave: 'sine', vol: 0.1, delay: dAcorde + 0.06, eco: true });
    }
  },

  forjarArma(nivel = 1) {
    const nv = Math.max(1, Math.min(10, Number(nivel) || 1));
    const p = pitchVar(0.03);
    const brilhoEscala = 1 + (nv - 1) * 0.045; // sobe suavemente do +1 até o +10

    // Martelada clara na bigorna
    oscEnv(205 * p, 72 * p, 0.09, { wave: 'triangle', vol: 0.25 });
    noiseEnv(0.065, { tipo: 'bandpass', freqIni: 3400 * p, freqFim: 1100 * p, q: 2.2, vol: 0.24 });

    // Ressonância metálica aguda de bigorna (parciais inarmônicas)
    oscEnv(1480 * p * brilhoEscala, 1465 * p * brilhoEscala, 0.36, { wave: 'sine', vol: 0.14, eco: true });
    oscEnv(2290 * p * brilhoEscala, 2265 * p * brilhoEscala, 0.28, { wave: 'triangle', vol: 0.09, eco: true });
    oscEnv(3240 * p, 3200 * p, 0.18, { wave: 'sine', vol: 0.055, eco: true });

    // Brilho chiptune ascendente proporcional ao nível (+1..+10)
    const notas = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    const qtd = Math.min(notas.length, 2 + Math.floor((nv - 1) / 2.5));
    for (let i = 0; i < qtd; i++) {
      const f = notas[i] * p * (nv >= 8 ? 1.122 : 1);
      oscEnv(f, f, 0.16, {
        wave: 'square',
        vol: 0.08 + nv * 0.004,
        delay: 0.12 + i * 0.048,
        cutoff: 4200 + nv * 160,
        eco: true,
      });
    }
  },

  // --- PASSO 3 (FASE D): CAÇA NA FLORESTA, ONDA LIMPA, DRAGÃO & ARENA PVP ---
  cacaMob() {
    const p = pitchVar(0.06);
    // Golpe rápido de caça
    noiseEnv(0.08, { tipo: 'bandpass', freqIni: 2400 * p, freqFim: 520 * p, q: 1.5, vol: 0.22 });
    oscEnv(240 * p, 82 * p, 0.065, { wave: 'triangle', vol: 0.2 });
    // Drop / moeda selvagem gostosa logo após o abate
    oscEnv(880 * p, 880 * p, 0.065, { wave: 'square', vol: 0.11, delay: 0.08, cutoff: 4200 });
    oscEnv(1174.66 * p, 1174.66 * p, 0.2, { wave: 'triangle', vol: 0.14, delay: 0.135, eco: true });
    oscEnv(2349.32 * p, 2349.32 * p, 0.12, { wave: 'sine', vol: 0.07, delay: 0.14, eco: true });
  },

  ondaLimpa() {
    const p = pitchVar(0.025);
    // Deslizar rúnico do portão abrindo
    noiseEnv(0.24, { tipo: 'lowpass', freqIni: 360 * p, freqFim: 110, q: 1.1, vol: 0.18 });
    // Acorde ascendente cristalino de portão rúnico
    const notas = [293.66, 369.99, 440.0, 554.37, 659.25, 739.99];
    notas.forEach((f, idx) => {
      oscEnv(f * p, f * p, 0.28, { wave: 'triangle', vol: 0.12, delay: idx * 0.042, eco: true });
      if (idx >= 3) {
        oscEnv(f * 2 * p, f * 2 * p, 0.22, { wave: 'sine', vol: 0.06, delay: idx * 0.042, eco: true });
      }
    });
  },

  bossDragao() {
    const p = pitchVar(0.03);
    // Rugido grave/épico de dragão/grifo (Aurelion & Malakor)
    oscEnv(132 * p, 58 * p, 0.82, { wave: 'sawtooth', vol: 0.2, cutoff: 1400, eco: true });
    oscEnv(138 * p, 61 * p, 0.82, { wave: 'sawtooth', vol: 0.17, delay: 0.02, cutoff: 1100, eco: true });
    oscEnv(68 * p, 34 * p, 0.78, { wave: 'triangle', vol: 0.28 });
    noiseEnv(0.76, { tipo: 'bandpass', freqIni: 1050 * p, freqFim: 240 * p, q: 1.3, vol: 0.26, delay: 0.04, eco: true });
    // Grito agudo final de asa/chama
    oscEnv(420 * p, 195 * p, 0.34, { wave: 'square', vol: 0.09, delay: 0.12, cutoff: 2100, eco: true });
  },

  gongoPvp() {
    const p = pitchVar(0.02);
    // Batida inicial da baqueta no bronze
    noiseEnv(0.055, { tipo: 'bandpass', freqIni: 1900 * p, freqFim: 620 * p, q: 1.6, vol: 0.24 });
    // Gongo metálico épico ressonante
    oscEnv(98.0 * p, 96.8 * p, 1.15, { wave: 'triangle', vol: 0.28, eco: true });
    oscEnv(196.0 * p, 194.5 * p, 0.98, { wave: 'sine', vol: 0.16, eco: true });
    oscEnv(293.66 * p, 291.5 * p, 0.85, { wave: 'triangle', vol: 0.12, eco: true });
    oscEnv(415.3 * p, 412.0 * p, 0.72, { wave: 'sine', vol: 0.1, eco: true });
    oscEnv(562.0 * p, 558.0 * p, 0.55, { wave: 'sine', vol: 0.075, eco: true });
  },
};
