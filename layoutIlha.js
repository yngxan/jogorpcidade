// Gerador Determinístico do Arquipélago de 3 Ilhas · Reinos da Muralha
// - Ilha Central Cívica (raio 36) + 2 Pontes Colossais (x = ±36..±60)
// - Ilha Solaris (x <= -60, centro Praça do Portão (-80, 0)) e Ilha Umbra (x >= +60, centro (+80, 0))
// - 50.000 slots reais por facção (100.000 total) em quarteirões 2×4 (lotes 4.0×3.8m)
// - Ruas secundárias (2.8m), Avenidas principais (4.6m) a cada 3 quarteirões, 1/7 Praças de Bairro
// - Cinturão de Floresta Viva nas margens (38m) e Spatial Grid Hash O(1) (células 8×8m)

export const MAX_LOTES_LADO = 50000;
export const MAX_LOTES_TOTAL = MAX_LOTES_LADO * 2;
export const R_CENTRAL = 36;
export const PONTE_LARGURA = 7;
export const PONTE_SOLARIS_X = [-60, -36];
export const PONTE_UMBRA_X = [36, 60];
export const PORTAO_SOLARIS_X = -48;
export const PORTAO_UMBRA_X = 48;

export const LOTE_DX = 4.0;
export const LOTE_DZ = 3.8;
export const LOTES_BLOCO_X = 4;
export const LOTES_BLOCO_Z = 2;
export const BLOCO_W = LOTES_BLOCO_X * LOTE_DX; // 16.0m
export const BLOCO_D = LOTES_BLOCO_Z * LOTE_DZ; // 7.6m
export const RUA_SEC_LARG = 2.8;
export const AVENIDA_LARG = 4.6;
export const CELL_SIZE = 8;
export const CINTURAO_FLORESTA_M = 38;
export const VAGAS_PADRAO = 12;

const CENTRO_ILHA_ABS_X = 80;
const MEIA_AV = AVENIDA_LARG * 0.5; // 2.3m
const PITCH_3_X = 3 * BLOCO_W + 2 * RUA_SEC_LARG + AVENIDA_LARG; // 58.2m
const PITCH_3_Z = 3 * BLOCO_D + 2 * RUA_SEC_LARG + AVENIDA_LARG; // 33.0m

// Limites da grade de quarteirões (cobre ~53.000 lotes dentro do raio de 1115m)
const QX_MIN = -2;
const QX_MAX = 66;
const QZ_MIN = -108;
const QZ_MAX = 108;
const QZ_SPAN = QZ_MAX - QZ_MIN + 1;
const QX_SPAN = QX_MAX - QX_MIN + 1;

export const ARQUIPELAGO_CONFIG = Object.freeze({
  MAX_LOTES_LADO,
  MAX_LOTES_TOTAL,
  R_CENTRAL,
  PONTE_LARGURA,
  PONTE_SOLARIS_X,
  PONTE_UMBRA_X,
  PORTAO_SOLARIS_X,
  PORTAO_UMBRA_X,
  LOTE_DX,
  LOTE_DZ,
  BLOCO_W,
  BLOCO_D,
  RUA_SEC_LARG,
  AVENIDA_LARG,
  CELL_SIZE,
  CINTURAO_FLORESTA_M,
  VAGAS_PADRAO,
  centros: Object.freeze({
    central: Object.freeze({ x: 0, z: 0, raio: R_CENTRAL }),
    solaris: Object.freeze({ x: -CENTRO_ILHA_ABS_X, z: 0 }),
    umbra: Object.freeze({ x: CENTRO_ILHA_ABS_X, z: 0 }),
  }),
  marcosCentrais: Object.freeze({
    prefeitura: Object.freeze({ x: 0, z: 0, raio: 9 }),
    dungeon: Object.freeze({ x: 0, z: -22, raio: 7 }),
    arenaPvP: Object.freeze({ x: 0, z: 20, raio: 9 }),
  }),
  marcosFaccao: Object.freeze({
    solaris: Object.freeze({
      pracaForja: Object.freeze({ x: -80, z: 0, raio: 12 }),
      escola: Object.freeze({ x: -76, z: -15, raio: 9.5 }),
      fazenda: Object.freeze({ x: -86, z: 16, raio: 11.5 }),
      portoFarol: Object.freeze({ x: -84, z: 28, raio: 13.5 }),
    }),
    umbra: Object.freeze({
      pracaForja: Object.freeze({ x: 80, z: 0, raio: 12 }),
      escola: Object.freeze({ x: 76, z: -15, raio: 9.5 }),
      fazenda: Object.freeze({ x: 86, z: 16, raio: 11.5 }),
      portoFarol: Object.freeze({ x: 84, z: 28, raio: 13.5 }),
    }),
  }),
});

const PREFIXOS_SIM = [
  'lucas', 'bia', 'pedro', 'rafa', 'gabi', 'diego', 'matheus', 'ana', 'kaua', 'thiago',
  'bruna', 'vitor', 'caio', 'lari', 'joao', 'igor', 'nina', 'leo', 'kauan', 'shiru',
  'luan', 'sofia', 'enzo', 'yuri', 'clara', 'renan', 'bela', 'davi', 'leticia', 'heitor',
  'caue', 'maya', 'arthur', 'luna', 'breno', 'alice', 'gael', 'mel', 'theo', 'sarah',
];

const TRABALHOS_IDS = ['fazendeiro', 'lenhador', 'mineiro', 'ferreiro', 'guarda'];

function hashDet(a, b, c) {
  let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) | 0;
  h = Math.imul((h >>> 16) ^ h, 0x45d9f3b);
  h = Math.imul((h >>> 16) ^ h, 0x45d9f3b);
  return ((h >>> 16) ^ h) >>> 0;
}

function ehGapAvenida(q) {
  return ((q + 1) % 3 + 3) % 3 === 0;
}

function blockStart(q, L, P3) {
  const k = Math.floor(q / 3);
  const m = q - 3 * k;
  const off = m === 0 ? 0 : (m === 1 ? L + RUA_SEC_LARG : 2 * L + 2 * RUA_SEC_LARG);
  return MEIA_AV + k * P3 + off;
}

const BX0_ARR = new Float32Array(QX_SPAN);
const GAP_X_ARR = new Float32Array(QX_SPAN);
const AV_X_ARR = new Uint8Array(QX_SPAN);
for (let qx = QX_MIN; qx <= QX_MAX; qx++) {
  const idx = qx - QX_MIN;
  BX0_ARR[idx] = blockStart(qx, BLOCO_W, PITCH_3_X);
  const av = ehGapAvenida(qx);
  AV_X_ARR[idx] = av ? 1 : 0;
  GAP_X_ARR[idx] = av ? AVENIDA_LARG : RUA_SEC_LARG;
}

const BZ0_ARR = new Float32Array(QZ_SPAN);
const GAP_Z_ARR = new Float32Array(QZ_SPAN);
const AV_Z_ARR = new Uint8Array(QZ_SPAN);
for (let qz = QZ_MIN; qz <= QZ_MAX; qz++) {
  const idx = qz - QZ_MIN;
  BZ0_ARR[idx] = blockStart(qz, BLOCO_D, PITCH_3_Z);
  const av = ehGapAvenida(qz);
  AV_Z_ARR[idx] = av ? 1 : 0;
  GAP_Z_ARR[idx] = av ? AVENIDA_LARG : RUA_SEC_LARG;
}

/** Calcula o |x| mínimo da linha costeira do leque para um dado Z. */
export function minAbsXLeque(z) {
  const az = Math.abs(z);
  return az <= 55 ? 60 : 60 + (az - 55) * 0.22;
}

/** Verifica se a coordenada (x, z) pertence ao território em leque da facção. */
export function estaDentroLeque(faccao, x, z, margem = 0) {
  if (faccao === 'solaris' && x > 0) return false;
  if (faccao === 'umbra' && x < 0) return false;
  return Math.abs(x) >= minAbsXLeque(z) + margem;
}

// tipoReserva: 0 = lote, 1 = rua, 2 = árvore
function foraDaReservaLocal(lx, lz, tipoReserva, margemLeque) {
  const absX = CENTRO_ILHA_ABS_X + lx;
  const az = lz < 0 ? -lz : lz;
  const minX = az <= 55 ? 60 : 60 + (az - 55) * 0.22;
  if (absX < minX + margemLeque) return false;

  // Só checa os 4 marcos centrais da ilha quando próximo ao centro (dist < ~50m)
  if (lx < 32 && lx > -32 && az < 45) {
    if (absX < 68 && az < 5.5) return false;

    const r0 = tipoReserva === 0 ? 196.0 : (tipoReserva === 1 ? 125.44 : 182.25);
    if (lx * lx + lz * lz < r0) return false;

    const dx1 = lx + 4, dz1 = lz + 15;
    const r1 = tipoReserva === 0 ? 90.25 : (tipoReserva === 1 ? 56.25 : 81.0);
    if (dx1 * dx1 + dz1 * dz1 < r1) return false;

    const dx2 = lx - 6, dz2 = lz - 16;
    const r2 = tipoReserva === 0 ? 132.25 : (tipoReserva === 1 ? 84.64 : 121.0);
    if (dx2 * dx2 + dz2 * dz2 < r2) return false;

    const dx3 = lx - 4, dz3 = lz - 28;
    const r3 = tipoReserva === 0 ? 182.25 : (tipoReserva === 1 ? 121.0 : 169.0);
    if (dx3 * dx3 + dz3 * dz3 < r3) return false;
  }

  return true;
}

function ehPracaBairro(qx, qz) {
  return (Math.abs(qx * 7 + qz * 13) % 7) === 2;
}

function lxBloqueiaCentro(bcx, bcz) {
  return bcx < 40 && bcx > -40 && bcz < 50 && bcz > -50;
}

function coletarCandidatos(blocoTipo) {
  const MAX_CAND = 62000;
  const candLX = new Float32Array(MAX_CAND);
  const candLZ = new Float32Array(MAX_CAND);
  const candRotY = new Float32Array(MAX_CAND);
  const candDist = new Float32Array(MAX_CAND);
  const candQX = new Int16Array(MAX_CAND);
  const candQZ = new Int16Array(MAX_CAND);
  const sortKeys = new Float64Array(MAX_CAND);

  const R_MAX_CAND = 1120;
  const R_MAX_CAND_SQ = R_MAX_CAND * R_MAX_CAND;
  const STRIDE = 65536; // 2^16 > MAX_CAND
  let numCand = 0;

  for (let qx = QX_MIN; qx <= QX_MAX; qx++) {
    const qxi = qx - QX_MIN;
    const bx0 = BX0_ARR[qxi];
    const bcx = bx0 + BLOCO_W * 0.5;
    if (bcx < -28 || bcx > R_MAX_CAND) continue;
    const rowOff = qxi * QZ_SPAN;
    const maxBczSq = R_MAX_CAND_SQ - bcx * bcx;
    const absXBlocoMin = CENTRO_ILHA_ABS_X + bx0;

    for (let qz = QZ_MIN; qz <= QZ_MAX; qz++) {
      const qzi = qz - QZ_MIN;
      const bz0 = BZ0_ARR[qzi];
      const bcz = bz0 + BLOCO_D * 0.5;
      const bcz2 = bcz * bcz;
      if (bcz2 > maxBczSq) continue;

      const bIdx = rowOff + qzi;
      if (ehPracaBairro(qx, qz)) {
        if (foraDaReservaLocal(bcx, bcz, 0, 6.0)) {
          blocoTipo[bIdx] = 2;
        }
        continue;
      }

      // Rejeição rápida de bloco totalmente fora do leque; só testa reservas perto do centro
      const pertoCentro = lxBloqueiaCentro(bcx, bcz);
      const azMax = (bcz < 0 ? -bcz : bcz) + BLOCO_D * 0.5;
      const minXBloco = azMax <= 55 ? 60 : 60 + (azMax - 55) * 0.22;
      if (absXBlocoMin + BLOCO_W < minXBloco + 3.2) continue;
      const blocoSeguroBorda = !pertoCentro && (absXBlocoMin >= minXBloco + 3.2);

      // Modulação orgânica suave calculada por quarteirão
      const dBloco = Math.sqrt(bcx * bcx + bcz2);
      const invDB = dBloco > 0.001 ? 1 / dBloco : 0;
      const ca = bcx * invDB;
      const sa = bcz * invDB;
      const modOrg = 1.0 + 0.032 * (3 * sa - 4 * sa * sa * sa) + 0.018 * (4 * ca * ca * ca - 3 * ca);

      let blocoTemLote = false;
      for (let row = 0; row < LOTES_BLOCO_Z; row++) {
        const lz = bz0 + (row + 0.5) * LOTE_DZ;
        const rot = row === 0 ? Math.PI : 0;
        const lz2 = lz * lz;
        for (let col = 0; col < LOTES_BLOCO_X; col++) {
          const lx = bx0 + (col + 0.5) * LOTE_DX;
          if (!blocoSeguroBorda && !foraDaReservaLocal(lx, lz, 0, 3.2)) continue;
          if (numCand >= MAX_CAND) break;

          const distEucl = Math.sqrt(lx * lx + lz2);
          let h = (Math.imul(qx, 73856093) ^ Math.imul(qz, 19349663) ^ Math.imul(row * 4 + col, 83492791)) | 0;
          h = Math.imul((h >>> 16) ^ h, 0x45d9f3b);
          const jitter = (((h >>> 16) ^ h) >>> 0) % 100 * 0.018;
          const distOrg = distEucl * modOrg + jitter;

          candLX[numCand] = lx;
          candLZ[numCand] = lz;
          candRotY[numCand] = rot;
          candDist[numCand] = distEucl;
          candQX[numCand] = qx;
          candQZ[numCand] = qz;
          sortKeys[numCand] = Math.round(distOrg * 100) * STRIDE + numCand;
          numCand++;
          blocoTemLote = true;
        }
      }

      if (blocoTemLote) {
        blocoTipo[bIdx] = 1;
      }
    }
  }

  sortKeys.subarray(0, numCand).sort();
  return { candLX, candLZ, candRotY, candDist, candQX, candQZ, sortKeys, numCand, STRIDE };
}

function construirRuas(blocoAtivoMin, totalSlots) {
  const MAX_RUAS = 24000;
  const tmpRuaLX = new Float32Array(MAX_RUAS);
  const tmpRuaZ = new Float32Array(MAX_RUAS);
  const tmpRuaW = new Float32Array(MAX_RUAS);
  const tmpRuaD = new Float32Array(MAX_RUAS);
  const tmpRuaAv = new Uint8Array(MAX_RUAS);
  const tmpRuaMinLot = new Int32Array(MAX_RUAS);
  const counts = new Int32Array(totalSlots + 2);
  let numRuas = 0;

  function pushRua(lx, z, w, d, ehAv, minLotIdx) {
    if (numRuas >= MAX_RUAS) return;
    tmpRuaLX[numRuas] = lx;
    tmpRuaZ[numRuas] = z;
    tmpRuaW[numRuas] = w;
    tmpRuaD[numRuas] = d;
    tmpRuaAv[numRuas] = ehAv ? 1 : 0;
    tmpRuaMinLot[numRuas] = minLotIdx;
    counts[minLotIdx + 1]++;
    numRuas++;
  }

  // Avenida inicial da ponte (|x|=60, z=0) até a Praça Principal (|x|=69)
  pushRua(-15.5, 0, 9.0, AVENIDA_LARG, 1, -1);

  for (let qxi = 0; qxi < QX_SPAN - 1; qxi++) {
    const bx0 = BX0_ARR[qxi];
    const wX = GAP_X_ARR[qxi];
    const ehAvX = AV_X_ARR[qxi];
    const row0 = qxi * QZ_SPAN;
    const row1 = row0 + QZ_SPAN;

    for (let qzi = 0; qzi < QZ_SPAN - 1; qzi++) {
      const m00 = blocoAtivoMin[row0 + qzi];
      const m10 = blocoAtivoMin[row1 + qzi];
      const m01 = blocoAtivoMin[row0 + qzi + 1];
      const m11 = blocoAtivoMin[row1 + qzi + 1];
      if (m00 < 0 && m10 < 0 && m01 < 0 && m11 < 0) continue;

      const bz0 = BZ0_ARR[qzi];
      const wZ = GAP_Z_ARR[qzi];
      const ehAvZ = AV_Z_ARR[qzi];

      if (m00 >= 0 || m10 >= 0) {
        const minNS = m00 >= 0 && m10 >= 0 ? (m00 < m10 ? m00 : m10) : (m00 >= 0 ? m00 : m10);
        const cx = bx0 + BLOCO_W + wX * 0.5;
        const cz = ehAvX ? bz0 + (BLOCO_D + wZ) * 0.5 : bz0 + BLOCO_D * 0.5;
        const dSeg = ehAvX ? BLOCO_D + wZ : BLOCO_D;
        if (foraDaReservaLocal(cx, cz, 1, 1.6)) {
          pushRua(cx, cz, wX, dSeg, ehAvX, minNS);
        }
      }

      if (m00 >= 0 || m01 >= 0) {
        const minEW = m00 >= 0 && m01 >= 0 ? (m00 < m01 ? m00 : m01) : (m00 >= 0 ? m00 : m01);
        const cz = bz0 + BLOCO_D + wZ * 0.5;
        const estende = !ehAvX;
        const cx = estende ? bx0 + (BLOCO_W + wX) * 0.5 : bx0 + BLOCO_W * 0.5;
        const wSeg = estende ? BLOCO_W + wX : BLOCO_W;
        if (foraDaReservaLocal(cx, cz, 1, 1.6)) {
          pushRua(cx, cz, wSeg, wZ, ehAvZ, minEW);
        }
      }
    }
  }

  // Counting sort O(N) por minLotIdx
  let acc = 0;
  for (let b = 0; b < counts.length; b++) {
    const c = counts[b];
    counts[b] = acc;
    acc += c;
  }

  const ruaSolX = new Float32Array(numRuas);
  const ruaUmbX = new Float32Array(numRuas);
  const ruaZ = new Float32Array(numRuas);
  const ruaW = new Float32Array(numRuas);
  const ruaD = new Float32Array(numRuas);
  const ruaAv = new Uint8Array(numRuas);
  const ruaMinLot = new Int32Array(numRuas);

  for (let src = 0; src < numRuas; src++) {
    const ml = tmpRuaMinLot[src];
    const dst = counts[ml + 1]++;
    const lx = tmpRuaLX[src];
    ruaSolX[dst] = -(CENTRO_ILHA_ABS_X + lx);
    ruaUmbX[dst] = CENTRO_ILHA_ABS_X + lx;
    ruaZ[dst] = tmpRuaZ[src];
    ruaW[dst] = tmpRuaW[src];
    ruaD[dst] = tmpRuaD[src];
    ruaAv[dst] = tmpRuaAv[src];
    ruaMinLot[dst] = ml;
  }

  return {
    ruasSol: { count: numRuas, x: ruaSolX, z: ruaZ, w: ruaW, d: ruaD, ehAvenida: ruaAv, minLotIdx: ruaMinLot },
    ruasUmb: { count: numRuas, x: ruaUmbX, z: ruaZ, w: ruaW, d: ruaD, ehAvenida: ruaAv, minLotIdx: ruaMinLot },
  };
}

function construirArvoresMargem(blocoAtivoMin, maxDistAcum, totalSlots) {
  const R_FLORESTA_MAX = Math.ceil(maxDistAcum + CINTURAO_FLORESTA_M + 12);
  const R_FLORESTA_MAX_SQ = R_FLORESTA_MAX * R_FLORESTA_MAX;
  const STEP_ARVORE = 11.0;
  const MAX_ARV = 22000;

  const arvSolX = new Float32Array(MAX_ARV);
  const arvUmbX = new Float32Array(MAX_ARV);
  const arvZ = new Float32Array(MAX_ARV);
  const arvDist = new Float32Array(MAX_ARV);
  const arvDesmate = new Int32Array(MAX_ARV);
  const arvEscala = new Float32Array(MAX_ARV);
  const arvRotY = new Float32Array(MAX_ARV);

  const invP3X = 1 / PITCH_3_X;
  const invP3Z = 1 / PITCH_3_Z;
  const limX1 = BLOCO_W + RUA_SEC_LARG;
  const limX2 = 2 * limX1;
  const limZ1 = BLOCO_D + RUA_SEC_LARG;
  const limZ2 = 2 * limZ1;

  let numArv = 0;

  for (let gx = -22; gx <= R_FLORESTA_MAX; gx += STEP_ARVORE) {
    const gx2 = gx * gx;
    for (let gz = -R_FLORESTA_MAX; gz <= R_FLORESTA_MAX; gz += STEP_ARVORE) {
      if (gx2 + gz * gz > (R_FLORESTA_MAX + 8) * (R_FLORESTA_MAX + 8)) continue;
      const h = hashDet(gx | 0, gz | 0, 41);
      const lx = gx + ((h & 0xff) / 255 - 0.5) * 6.8;
      const lz = gz + (((h >>> 8) & 0xff) / 255 - 0.5) * 6.8;
      const d2 = lx * lx + lz * lz;
      if (d2 > R_FLORESTA_MAX_SQ) continue;
      if (!foraDaReservaLocal(lx, lz, 2, 3.5)) continue;
      if (numArv >= MAX_ARV) break;

      const kX = Math.floor((lx - MEIA_AV) * invP3X);
      const remX = lx - MEIA_AV - kX * PITCH_3_X;
      const qx = 3 * kX + (remX >= limX2 ? 2 : (remX >= limX1 ? 1 : 0));

      const kZ = Math.floor((lz - MEIA_AV) * invP3Z);
      const remZ = lz - MEIA_AV - kZ * PITCH_3_Z;
      const qz = 3 * kZ + (remZ >= limZ2 ? 2 : (remZ >= limZ1 ? 1 : 0));

      const qxi = qx - QX_MIN;
      const qzi = qz - QZ_MIN;
      let ml = -1;
      if (qxi >= 0 && qxi < QX_SPAN && qzi >= 0 && qzi < QZ_SPAN) {
        ml = blocoAtivoMin[qxi * QZ_SPAN + qzi];
      }

      // Desmata o bloco assim que a cidade/vaguinhas chegam nele (ml === 0 => nunca nasce árvore em cima)
      const lotIdxDesmate = ml >= 0 ? Math.max(-1, ml - 1) : totalSlots;

      arvSolX[numArv] = -(CENTRO_ILHA_ABS_X + lx);
      arvUmbX[numArv] = CENTRO_ILHA_ABS_X + lx;
      arvZ[numArv] = lz;
      arvDist[numArv] = Math.sqrt(d2);
      arvDesmate[numArv] = lotIdxDesmate;
      arvEscala[numArv] = 0.78 + (((h >>> 16) & 0xff) / 255) * 0.58;
      arvRotY[numArv] = (((h >>> 24) & 0xff) / 255) * Math.PI * 2;
      numArv++;
    }
  }

  return {
    arvoresSol: {
      count: numArv,
      x: arvSolX.subarray(0, numArv),
      z: arvZ.subarray(0, numArv),
      distCentroIlha: arvDist.subarray(0, numArv),
      lotIdxDesmate: arvDesmate.subarray(0, numArv),
      escala: arvEscala.subarray(0, numArv),
      rotY: arvRotY.subarray(0, numArv),
    },
    arvoresUmb: {
      count: numArv,
      x: arvUmbX.subarray(0, numArv),
      z: arvZ.subarray(0, numArv),
      distCentroIlha: arvDist.subarray(0, numArv),
      lotIdxDesmate: arvDesmate.subarray(0, numArv),
      escala: arvEscala.subarray(0, numArv),
      rotY: arvRotY.subarray(0, numArv),
    },
  };
}

function criarSpatialGridLocal(posXUmb, posZUmb, total) {
  let minLX = Infinity;
  let maxLX = -Infinity;
  let minLZ = Infinity;
  let maxLZ = -Infinity;

  for (let i = 0; i < total; i++) {
    const lx = posXUmb[i] - CENTRO_ILHA_ABS_X;
    const lz = posZUmb[i];
    if (lx < minLX) minLX = lx;
    if (lx > maxLX) maxLX = lx;
    if (lz < minLZ) minLZ = lz;
    if (lz > maxLZ) maxLZ = lz;
  }

  const origLX = Math.floor(minLX / CELL_SIZE) * CELL_SIZE - CELL_SIZE;
  const origLZ = Math.floor(minLZ / CELL_SIZE) * CELL_SIZE - CELL_SIZE;
  const gridW = Math.ceil((maxLX - origLX) / CELL_SIZE) + 2;
  const gridH = Math.ceil((maxLZ - origLZ) / CELL_SIZE) + 2;

  const head = new Int32Array(gridW * gridH);
  head.fill(-1);
  const next = new Int32Array(total);
  next.fill(-1);

  for (let i = total - 1; i >= 0; i--) {
    const lx = posXUmb[i] - CENTRO_ILHA_ABS_X;
    const lz = posZUmb[i];
    const gx = Math.floor((lx - origLX) / CELL_SIZE);
    const gz = Math.floor((lz - origLZ) / CELL_SIZE);
    const cell = gx * gridH + gz;
    next[i] = head[cell];
    head[cell] = i;
  }

  return { cellSize: CELL_SIZE, origLX, origLZ, gridW, gridH, head, next };
}

let _layoutCache = null;

/** Gera o layout determinístico completo do arquipélago (100.000 lotes, ruas, praças, floresta e spatial grid O(1)). */
export function gerarLayoutArquipelago() {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const totalBlocosGrade = QX_SPAN * QZ_SPAN;
  const blocoTipo = new Uint8Array(totalBlocosGrade);
  const blocoMinLot = new Int32Array(totalBlocosGrade);
  blocoMinLot.fill(-1);

  const { candLX, candLZ, candRotY, candDist, candQX, candQZ, sortKeys, numCand, STRIDE } = coletarCandidatos(blocoTipo);
  const totalSlots = Math.min(MAX_LOTES_LADO, numCand);

  const posXSol = new Float32Array(totalSlots);
  const posZSol = new Float32Array(totalSlots);
  const rotYSol = new Float32Array(totalSlots);
  const nivelSol = new Uint8Array(totalSlots);

  const posXUmb = new Float32Array(totalSlots);
  const posZUmb = new Float32Array(totalSlots);
  const rotYUmb = new Float32Array(totalSlots);
  const nivelUmb = new Uint8Array(totalSlots);

  const distCentro = new Float32Array(totalSlots);
  const maxDistAteSlot = new Float32Array(totalSlots);
  const slotQX = new Int16Array(totalSlots);
  const slotQZ = new Int16Array(totalSlots);

  let maxDistAcum = 0;

  for (let i = 0; i < totalSlots; i++) {
    const key = sortKeys[i];
    const cIdx = key - Math.floor(key / STRIDE) * STRIDE;

    const lx = candLX[cIdx];
    const lz = candLZ[cIdx];
    const rot = candRotY[cIdx];
    const d = candDist[cIdx];
    const qx = candQX[cIdx];
    const qz = candQZ[cIdx];

    posXSol[i] = -(CENTRO_ILHA_ABS_X + lx);
    posZSol[i] = lz;
    rotYSol[i] = rot;

    posXUmb[i] = CENTRO_ILHA_ABS_X + lx;
    posZUmb[i] = lz;
    rotYUmb[i] = rot;

    distCentro[i] = d;
    if (d > maxDistAcum) maxDistAcum = d;
    maxDistAteSlot[i] = maxDistAcum;

    slotQX[i] = qx;
    slotQZ[i] = qz;

    const bIdx = (qx - QX_MIN) * QZ_SPAN + (qz - QZ_MIN);
    if (blocoMinLot[bIdx] === -1) {
      blocoMinLot[bIdx] = i;
    }

    const chanceN3 = d < 65 ? 14 : (d < 180 ? 9 : 5);
    const chanceN2 = d < 85 ? 34 : (d < 220 ? 27 : 21);

    const hS = hashDet(i, 1, 79) % 100;
    nivelSol[i] = hS < chanceN3 ? 3 : (hS < chanceN3 + chanceN2 ? 2 : 1);

    const hU = hashDet(i, 2, 97) % 100;
    nivelUmb[i] = hU < chanceN3 ? 3 : (hU < chanceN3 + chanceN2 ? 2 : 1);
  }

  // Praças de bairro indexadas por minLotIdx
  const pracasSol = [];
  const pracasUmb = [];
  const blocoAtivoMin = new Int32Array(blocoMinLot);

  for (let qx = QX_MIN + 1; qx < QX_MAX; qx++) {
    const qxi = qx - QX_MIN;
    const bcx = BX0_ARR[qxi] + BLOCO_W * 0.5;
    const rowOff = qxi * QZ_SPAN;
    for (let qz = QZ_MIN + 1; qz < QZ_MAX; qz++) {
      const qzi = qz - QZ_MIN;
      const bIdx = rowOff + qzi;
      if (blocoTipo[bIdx] !== 2) continue;

      let minViz = 0x7fffffff;
      for (let dx = -1; dx <= 1; dx++) {
        const vRow = (qxi + dx) * QZ_SPAN;
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dz === 0) continue;
          const ml = blocoMinLot[vRow + qzi + dz];
          if (ml >= 0 && ml < minViz) minViz = ml;
        }
      }
      if (minViz === 0x7fffffff) continue;

      blocoAtivoMin[bIdx] = minViz;
      const bcz = BZ0_ARR[qzi] + BLOCO_D * 0.5;
      pracasSol.push({ x: -(CENTRO_ILHA_ABS_X + bcx), z: bcz, minLotIdx: minViz, qx, qz });
      pracasUmb.push({ x: CENTRO_ILHA_ABS_X + bcx, z: bcz, minLotIdx: minViz, qx, qz });
    }
  }

  pracasSol.sort((a, b) => a.minLotIdx - b.minLotIdx);
  pracasUmb.sort((a, b) => a.minLotIdx - b.minLotIdx);

  const { ruasSol, ruasUmb } = construirRuas(blocoAtivoMin, totalSlots);
  const { arvoresSol, arvoresUmb } = construirArvoresMargem(blocoAtivoMin, maxDistAcum, totalSlots);

  // Spatial grid local é simétrico entre Solaris (-lx) e Umbra (+lx)
  const spatialGrid = criarSpatialGridLocal(posXUmb, posZUmb, totalSlots);

  const solaris = {
    faccao: 'solaris',
    lado: -1,
    centro: { x: -CENTRO_ILHA_ABS_X, z: 0 },
    totalSlots,
    posX: posXSol,
    posZ: posZSol,
    rotY: rotYSol,
    nivelVisual: nivelSol,
    distCentro,
    maxDistAteSlot,
    blocoQX: slotQX,
    blocoQZ: slotQZ,
    pracasBairro: pracasSol,
    ruas: ruasSol,
    arvoresMargem: arvoresSol,
    spatialGrid,
  };

  const umbra = {
    faccao: 'umbra',
    lado: 1,
    centro: { x: CENTRO_ILHA_ABS_X, z: 0 },
    totalSlots,
    posX: posXUmb,
    posZ: posZUmb,
    rotY: rotYUmb,
    nivelVisual: nivelUmb,
    distCentro,
    maxDistAteSlot,
    blocoQX: slotQX,
    blocoQZ: slotQZ,
    pracasBairro: pracasUmb,
    ruas: ruasUmb,
    arvoresMargem: arvoresUmb,
    spatialGrid,
  };

  function raioIlhaParaPop(faccao, popLado, numVagas = VAGAS_PADRAO) {
    const ladoObj = faccao === 'umbra' ? umbra : solaris;
    const pop = Math.max(0, Math.min(ladoObj.totalSlots, Math.trunc(Number(popLado) || 0)));
    const vagas = Math.max(0, Math.trunc(Number(numVagas) || 0));
    const maxSlot = Math.min(ladoObj.totalSlots - 1, Math.max(0, pop + vagas - 1));
    const raioUrbano = Math.max(42, ladoObj.maxDistAteSlot[maxSlot] + 2.5);
    return raioUrbano + CINTURAO_FLORESTA_M;
  }

  function buscarLoteEmXZ(x, z, popSolaris = 0, popUmbra = 0, numVagas = VAGAS_PADRAO) {
    if (Math.abs(x) < 58) return null;
    const ehSolaris = x < 0;
    const ladoObj = ehSolaris ? solaris : umbra;
    const popLado = Math.max(0, Math.trunc(Number(ehSolaris ? popSolaris : popUmbra) || 0));
    const vagas = Math.max(0, Math.trunc(Number(numVagas) || 0));
    const maxAtivo = Math.min(ladoObj.totalSlots, popLado + vagas);
    if (maxAtivo <= 0) return null;

    const g = ladoObj.spatialGrid;
    const lx = ladoObj.lado * x - CENTRO_ILHA_ABS_X;
    const gx0 = Math.floor((lx - g.origLX) / g.cellSize);
    const gz0 = Math.floor((z - g.origLZ) / g.cellSize);
    if (gx0 < -1 || gx0 > g.gridW || gz0 < -1 || gz0 > g.gridH) return null;

    const xMin = Math.max(0, gx0 - 1);
    const xMax = Math.min(g.gridW - 1, gx0 + 1);
    const zMin = Math.max(0, gz0 - 1);
    const zMax = Math.min(g.gridH - 1, gz0 + 1);

    const { head, next, gridH } = g;
    const { posX, posZ, rotY, nivelVisual } = ladoObj;

    let bestIdx = -1;
    let bestD2 = 4.0;

    for (let gx = xMin; gx <= xMax; gx++) {
      const colOff = gx * gridH;
      for (let gz = zMin; gz <= zMax; gz++) {
        let idx = head[colOff + gz];
        while (idx !== -1) {
          if (idx < maxAtivo) {
            const dx = x - posX[idx];
            const dz = z - posZ[idx];
            if (Math.abs(dx) <= 1.85 && Math.abs(dz) <= 1.75) {
              const d2 = dx * dx + dz * dz;
              if (d2 < bestD2) {
                bestD2 = d2;
                bestIdx = idx;
              }
            }
          }
          idx = next[idx];
        }
      }
    }

    if (bestIdx === -1) return null;

    return {
      faccao: ladoObj.faccao,
      lotIdx: bestIdx,
      ocupado: bestIdx < popLado,
      x: posX[bestIdx],
      z: posZ[bestIdx],
      rotY: rotY[bestIdx],
      nivelVisual: nivelVisual[bestIdx],
    };
  }

  function dadosMoradorDeterministico(faccao, lotIdx) {
    const f = faccao === 'umbra' ? 'umbra' : 'solaris';
    const idx = Math.max(0, Math.min(totalSlots - 1, Math.trunc(Number(lotIdx) || 0)));
    const fId = f === 'umbra' ? 2 : 1;
    const h = hashDet(idx + 1, fId, 2026);

    const prefixo = PREFIXOS_SIM[h % PREFIXOS_SIM.length];
    const tagFaccao = f === 'umbra' ? 'u' : 's';
    const numero = idx + 1;
    const arroba = `@${prefixo}_${tagFaccao}${numero}`;

    const classe = ((h >>> 6) & 1) === 0 ? 'mago' : 'guerreiro';
    const rNv = (h >>> 8) % 100;
    const nivel = rNv < 42 ? 1 : (rNv < 68 ? 2 : (rNv < 84 ? 3 : (rNv < 93 ? 4 : 5 + ((h >>> 16) % 6))));
    const ladoObj = f === 'umbra' ? umbra : solaris;
    const nivelCasa = ladoObj.nivelVisual[idx];
    const trabalho = TRABALHOS_IDS[(h >>> 20) % TRABALHOS_IDS.length];

    return {
      arroba,
      faccao: f,
      lotIdx: idx,
      numero,
      classe,
      nivel,
      nivelCasa,
      trabalho,
      simulado: true,
    };
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const layout = {
    MAX_LOTES_LADO,
    MAX_LOTES_TOTAL,
    tempoGeracaoMs: Number((t1 - t0).toFixed(2)),
    config: ARQUIPELAGO_CONFIG,
    solaris,
    umbra,
    raioIlhaParaPop,
    buscarLoteEmXZ,
    dadosMoradorDeterministico,
    estaDentroLeque,
    minAbsXLeque,
  };

  _layoutCache = layout;
  return layout;
}

/** Retorna o layout em cache ou gera na primeira chamada. */
export function obterLayoutArquipelago() {
  return _layoutCache || gerarLayoutArquipelago();
}

/** Retorna o raio necessário da ilha a partir de (±80, 0) para popLado + vagas + 38m de floresta. */
export function raioIlhaParaPop(faccao, popLado, numVagas = VAGAS_PADRAO) {
  return obterLayoutArquipelago().raioIlhaParaPop(faccao, popLado, numVagas);
}

/** Busca O(1) via Spatial Grid Hash (8×8m) o lote/vaguinha sob a coordenada (x, z). */
export function buscarLoteEmXZ(x, z, popSolaris = 0, popUmbra = 0, numVagas = VAGAS_PADRAO) {
  return obterLayoutArquipelago().buscarLoteEmXZ(x, z, popSolaris, popUmbra, numVagas);
}

/** Gera dados determinísticos (@arroba, classe, nível) para slots simulados sem registro no cacheMoradores. */
export function dadosMoradorDeterministico(faccao, lotIdx) {
  return obterLayoutArquipelago().dadosMoradorDeterministico(faccao, lotIdx);
}
