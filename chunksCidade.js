// Engine de Chunks 32×32m + Super-Chunks 128×128m + LOD 0/1/2 + Frustum Culling + Floresta Viva
// Consome obterLayoutArquipelago() de layoutIlha.js para renderizar até 100.000 casas sem lag.
import * as THREE from './vendor/three.module.min.js';
import { matPS1, uvCaixa } from './ps1.js';
import {
  obterLayoutArquipelago,
  VAGAS_PADRAO,
  CINTURAO_FLORESTA_M,
} from './layoutIlha.js';

export const CHUNK_SIZE = 32;
export const SUPER_CHUNK_SIZE = 128;
export const TREE_CHUNK_SIZE = 128;
export const LOD0_DIST = 65;
export const LOD0_SOMBRA_DIST = 44;
export const LOD1_DIST = 210;
export const CULL_DIST = 220;

const HASH_OFF = 256;
const HASH_SPAN = 512;

function packGrid(gx, gz) {
  return (gx + HASH_OFF) * HASH_SPAN + (gz + HASH_OFF);
}

function escreverMatrizY(arr, idx, x, y, z, rotY, sx = 1, sy = 1, sz = 1) {
  const o = idx * 16;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  arr[o] = c * sx;
  arr[o + 1] = 0;
  arr[o + 2] = -s * sx;
  arr[o + 3] = 0;
  arr[o + 4] = 0;
  arr[o + 5] = sy;
  arr[o + 6] = 0;
  arr[o + 7] = 0;
  arr[o + 8] = s * sz;
  arr[o + 9] = 0;
  arr[o + 10] = c * sz;
  arr[o + 11] = 0;
  arr[o + 12] = x;
  arr[o + 13] = y;
  arr[o + 14] = z;
  arr[o + 15] = 1;
}

function escreverCor(arr, idx, r, g, b) {
  const o = idx * 3;
  arr[o] = r;
  arr[o + 1] = g;
  arr[o + 2] = b;
}

function mesclarPartesColoridas(partes, metroPadrao = 0.85) {
  const blocos = [];
  let totalVerts = 0;
  const m4 = new THREE.Matrix4();
  const m3 = new THREE.Matrix3();
  const posTmp = new THREE.Vector3();
  const nrmTmp = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3();
  const tr = new THREE.Vector3();
  const corObj = new THREE.Color();

  for (const p of partes) {
    const g = uvCaixa(p.geo.clone(), p.metro ?? metroPadrao);
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    const uv = g.attributes.uv;
    euler.set(p.rx || 0, p.ry || 0, p.rz || 0);
    q.setFromEuler(euler);
    tr.set(p.x || 0, p.y || 0, p.z || 0);
    esc.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    m4.compose(tr, q, esc);
    m3.getNormalMatrix(m4);
    corObj.setHex(p.cor);

    blocos.push({ pos, nrm, uv, m4: m4.clone(), m3: m3.clone(), r: corObj.r, g: corObj.g, b: corObj.b });
    totalVerts += pos.count;
  }

  const outPos = new Float32Array(totalVerts * 3);
  const outNrm = new Float32Array(totalVerts * 3);
  const outUv = new Float32Array(totalVerts * 2);
  const outCol = new Float32Array(totalVerts * 3);

  let vOff = 0;
  for (const b of blocos) {
    const cnt = b.pos.count;
    for (let i = 0; i < cnt; i++) {
      const i3 = (vOff + i) * 3;
      const i2 = (vOff + i) * 2;
      posTmp.fromBufferAttribute(b.pos, i).applyMatrix4(b.m4);
      nrmTmp.fromBufferAttribute(b.nrm, i).applyMatrix3(b.m3).normalize();
      outPos[i3] = posTmp.x;
      outPos[i3 + 1] = posTmp.y;
      outPos[i3 + 2] = posTmp.z;
      outNrm[i3] = nrmTmp.x;
      outNrm[i3 + 1] = nrmTmp.y;
      outNrm[i3 + 2] = nrmTmp.z;
      outUv[i2] = b.uv.getX(i);
      outUv[i2 + 1] = b.uv.getY(i);
      outCol[i3] = b.r;
      outCol[i3 + 1] = b.g;
      outCol[i3 + 2] = b.b;
    }
    vOff += cnt;
  }

  const res = new THREE.BufferGeometry();
  res.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  res.setAttribute('normal', new THREE.BufferAttribute(outNrm, 3));
  res.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  res.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
  res.computeBoundingSphere();
  return res;
}

function criarGeometriaTelhado2Aguas() {
  const largura = 2.58;
  const profundidade = 2.26;
  const altura = 1.28;
  const meiaLarg = largura / 2;
  const compAgua = Math.hypot(meiaLarg + 0.22, altura);
  const ang = Math.atan2(altura, meiaLarg);

  return mesclarPartesColoridas([
    { geo: new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.44), cor: 0xffffff, x: -meiaLarg / 2 - 0.05, y: altura / 2, rz: ang, metro: 0.85 },
    { geo: new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.44), cor: 0xffffff, x: meiaLarg / 2 + 0.05, y: altura / 2, rz: -ang, metro: 0.85 },
    { geo: new THREE.BoxGeometry(0.22, 0.20, profundidade + 0.54), cor: 0x6b4728, y: altura + 0.04, metro: 0.55 },
  ]);
}

function criarFrontaoGeo(largura, profundidade, altura) {
  const meiaLarg = largura / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-meiaLarg, 0);
  shape.lineTo(meiaLarg, 0);
  shape.lineTo(0, altura);
  shape.closePath();
  const frontaoGeo = new THREE.ExtrudeGeometry(shape, { depth: profundidade, bevelEnabled: false });
  frontaoGeo.translate(0, 0, -profundidade / 2);
  return frontaoGeo;
}

function criarBibliotecaGeometrias() {
  const geoNv1Corpo = mesclarPartesColoridas([
    { geo: new THREE.BoxGeometry(2.65, 0.46, 2.35), cor: 0x4b4554, y: 0.23, metro: 0.8 },
    { geo: new THREE.BoxGeometry(2.48, 1.56, 2.16), cor: 0xd2c4aa, y: 1.24, metro: 0.85 },
    { geo: criarFrontaoGeo(2.48, 2.16, 1.24), cor: 0xd2c4aa, y: 2.02, metro: 0.82 },
    { geo: new THREE.BoxGeometry(0.15, 1.60, 0.15), cor: 0x442b1a, x: -1.22, y: 1.24, z: 1.06, metro: 0.55 },
    { geo: new THREE.BoxGeometry(0.15, 1.60, 0.15), cor: 0x442b1a, x: 1.22, y: 1.24, z: 1.06, metro: 0.55 },
    { geo: new THREE.BoxGeometry(0.15, 1.60, 0.15), cor: 0x442b1a, x: -1.22, y: 1.24, z: -1.06, metro: 0.55 },
    { geo: new THREE.BoxGeometry(0.15, 1.60, 0.15), cor: 0x442b1a, x: 1.22, y: 1.24, z: -1.06, metro: 0.55 },
    { geo: new THREE.BoxGeometry(2.54, 0.13, 0.13), cor: 0x442b1a, y: 1.98, z: 1.06, metro: 0.55 },
    { geo: new THREE.BoxGeometry(0.42, 1.25, 0.42), cor: 0x7d7580, x: 0.75, y: 2.95, z: -0.45, metro: 0.6 },
    { geo: new THREE.BoxGeometry(1.15, 0.22, 0.65), cor: 0x7d7580, x: -0.34, y: 0.11, z: 1.38, metro: 0.6 },
    { geo: new THREE.BoxGeometry(0.76, 1.48, 0.14), cor: 0x744e30, x: -0.34, y: 0.96, z: 1.09, metro: 0.5 },
    { geo: new THREE.BoxGeometry(1.18, 0.10, 0.68), cor: 0x442b1a, x: -0.34, y: 1.78, z: 1.36, rx: 0.22, metro: 0.5 },
    { geo: new THREE.BoxGeometry(0.10, 1.55, 0.10), cor: 0x442b1a, x: -0.84, y: 0.98, z: 1.62, metro: 0.45 },
    { geo: new THREE.BoxGeometry(0.10, 1.55, 0.10), cor: 0x442b1a, x: 0.16, y: 0.98, z: 1.62, metro: 0.45 },
    { geo: new THREE.CylinderGeometry(0.22, 0.20, 0.48, 7), cor: 0x744e30, x: 0.95, y: 0.46, z: 1.35, metro: 0.4 },
  ]);

  const geoNv2Corpo = mesclarPartesColoridas([
    { geo: new THREE.BoxGeometry(2.68, 1.65, 2.38), cor: 0x7d7580, y: 0.82, metro: 0.85 },
    { geo: new THREE.BoxGeometry(2.96, 1.42, 2.62), cor: 0xd2c4aa, y: 2.35, metro: 0.85 },
    { geo: criarFrontaoGeo(2.96, 2.62, 1.42), cor: 0xd2c4aa, y: 3.06, metro: 0.82 },
    { geo: new THREE.BoxGeometry(3.04, 0.14, 2.70), cor: 0x442b1a, y: 1.66, metro: 0.55 },
    { geo: new THREE.BoxGeometry(0.48, 1.60, 0.48), cor: 0x4b4554, x: 0.95, y: 3.9, z: -0.45, metro: 0.6 },
    { geo: new THREE.BoxGeometry(0.76, 1.48, 0.14), cor: 0x442b1a, y: 0.74, z: 1.20, metro: 0.5 },
  ]);

  const geoNv3Corpo = mesclarPartesColoridas([
    { geo: new THREE.BoxGeometry(2.8, 1.85, 2.6), cor: 0x4b4554, y: 0.92, metro: 0.9 },
    { geo: new THREE.CylinderGeometry(1.14, 1.35, 2.8, 7), cor: 0x9a929e, y: 3.1, metro: 0.85 },
    { geo: new THREE.BoxGeometry(0.78, 1.50, 0.14), cor: 0x525866, y: 0.75, z: 1.31, metro: 0.5 },
    { geo: new THREE.OctahedronGeometry(0.36, 0), cor: 0xf0c456, y: 6.65, metro: 0.4 },
  ]);

  const geoTelhado2Aguas = criarGeometriaTelhado2Aguas();
  const geoTelhadoCone = uvCaixa(new THREE.ConeGeometry(1.52, 1.95, 7), 0.85);
  geoTelhadoCone.translate(0, 5.42, 0);

  const geoJanela = uvCaixa(new THREE.BoxGeometry(0.48, 0.48, 0.12), 0.5);

  const geoLOD1Casa = mesclarPartesColoridas([
    { geo: new THREE.BoxGeometry(2.58, 1.85, 2.26), cor: 0xd8cdb8, y: 0.925, metro: 1.1 },
    { geo: new THREE.ConeGeometry(1.92, 1.35, 4), cor: 0xffffff, y: 2.52, ry: Math.PI / 4, metro: 1.1 },
  ]);

  const geoOrbitalCasa = uvCaixa(new THREE.BoxGeometry(2.75, 2.4, 2.45), 1.4);
  geoOrbitalCasa.translate(0, 1.2, 0);

  const geoRua = uvCaixa(new THREE.BoxGeometry(1, 0.06, 1), 1.5);
  geoRua.translate(0, 0.03, 0);

  const geoPraca = mesclarPartesColoridas([
    { geo: new THREE.CylinderGeometry(4.4, 4.7, 0.09, 10), cor: 0x887f82, y: 0.045, metro: 1.5 },
    { geo: new THREE.CylinderGeometry(0.75, 0.88, 0.72, 8), cor: 0x7d7580, y: 0.40, metro: 0.7 },
    { geo: new THREE.CylinderGeometry(0.55, 0.55, 0.08, 8), cor: 0x3a82c4, y: 0.74, metro: 0.6 },
    { geo: new THREE.ConeGeometry(0.95, 1.75, 6), cor: 0x2f6234, x: -2.6, y: 1.35, z: -2.1, metro: 0.9 },
    { geo: new THREE.ConeGeometry(0.95, 1.75, 6), cor: 0x2f6234, x: 2.6, y: 1.35, z: 2.1, metro: 0.9 },
    { geo: new THREE.CylinderGeometry(0.16, 0.22, 0.65, 5), cor: 0x442b1a, x: -2.6, y: 0.32, z: -2.1, metro: 0.5 },
    { geo: new THREE.CylinderGeometry(0.16, 0.22, 0.65, 5), cor: 0x442b1a, x: 2.6, y: 0.32, z: 2.1, metro: 0.5 },
  ]);

  const geoVagaSolo = uvCaixa(new THREE.BoxGeometry(2.95, 0.08, 2.65), 0.85);
  geoVagaSolo.translate(0, 0.04, 0);

  const geoVagaEstacas = mesclarPartesColoridas([
    { geo: new THREE.BoxGeometry(0.32, 0.24, 0.32), cor: 0x7d7580, x: -1.36, y: 0.12, z: -1.22, metro: 0.45 },
    { geo: new THREE.BoxGeometry(0.32, 0.24, 0.32), cor: 0x7d7580, x: 1.36, y: 0.12, z: -1.22, metro: 0.45 },
    { geo: new THREE.BoxGeometry(0.32, 0.24, 0.32), cor: 0x7d7580, x: -1.36, y: 0.12, z: 1.22, metro: 0.45 },
    { geo: new THREE.BoxGeometry(0.32, 0.24, 0.32), cor: 0x7d7580, x: 1.36, y: 0.12, z: 1.22, metro: 0.45 },
    { geo: new THREE.CylinderGeometry(0.06, 0.07, 0.72, 5), cor: 0x442b1a, x: -1.36, y: 0.44, z: -1.22, metro: 0.4 },
    { geo: new THREE.CylinderGeometry(0.06, 0.07, 0.72, 5), cor: 0x442b1a, x: 1.36, y: 0.44, z: -1.22, metro: 0.4 },
    { geo: new THREE.CylinderGeometry(0.06, 0.07, 0.72, 5), cor: 0x442b1a, x: -1.36, y: 0.44, z: 1.22, metro: 0.4 },
    { geo: new THREE.CylinderGeometry(0.06, 0.07, 0.72, 5), cor: 0x442b1a, x: 1.36, y: 0.44, z: 1.22, metro: 0.4 },
    { geo: new THREE.BoxGeometry(2.74, 0.08, 0.06), cor: 0x744e30, y: 0.52, z: 1.22, metro: 0.45 },
    { geo: new THREE.BoxGeometry(2.74, 0.08, 0.06), cor: 0x744e30, y: 0.52, z: -1.22, metro: 0.45 },
    { geo: new THREE.BoxGeometry(0.06, 0.08, 2.46), cor: 0x744e30, x: -1.36, y: 0.52, metro: 0.45 },
    { geo: new THREE.BoxGeometry(0.06, 0.08, 2.46), cor: 0x744e30, x: 1.36, y: 0.52, metro: 0.45 },
  ]);

  const geoTronco = uvCaixa(new THREE.CylinderGeometry(0.18, 0.28, 1.5, 5), 0.55);
  geoTronco.translate(0, 0.75, 0);

  const geoCopa = mesclarPartesColoridas([
    { geo: new THREE.ConeGeometry(1.35, 2.2, 6), cor: 0xffffff, y: 2.25, metro: 0.9 },
    { geo: new THREE.ConeGeometry(1.0, 1.85, 6), cor: 0xffffff, y: 3.5, metro: 0.9 },
  ]);

  return {
    geoNv1Corpo,
    geoNv2Corpo,
    geoNv3Corpo,
    geoTelhado2Aguas,
    geoTelhadoCone,
    geoJanela,
    geoLOD1Casa,
    geoOrbitalCasa,
    geoRua,
    geoPraca,
    geoVagaSolo,
    geoVagaEstacas,
    geoTronco,
    geoCopa,
  };
}

function criarBibliotecaMateriais() {
  const matCorpoVertex = matPS1(0xffffff, 'tecido');
  matCorpoVertex.vertexColors = true;

  const matTelhado = matPS1(0xffffff, 'tecido');
  const matJanela = matPS1(0xffe088, 'ruido', { semTextura: true, emissive: 0xffbe48, emissiveIntensity: 0.48 });

  const matLOD1 = matPS1(0xffffff, 'tecido');
  matLOD1.vertexColors = true;

  const matOrbital = matPS1(0xffffff, 'tecido', { emissive: 0x261d14, emissiveIntensity: 0.1 });

  const matRua = matPS1(0xffffff, 'chao_pedra');
  const matPraca = matPS1(0xffffff, 'chao_pedra');
  matPraca.vertexColors = true;

  const matVagaSolo = matPS1(0x866d50, 'chao_pedra');
  const matVagaEstacas = matPS1(0xffffff, 'madeira');
  matVagaEstacas.vertexColors = true;

  const matTronco = matPS1(0x442b1a, 'madeira');
  const matCopa = matPS1(0xffffff, 'tecido');
  matCopa.vertexColors = true;

  return {
    matCorpoVertex,
    matTelhado,
    matJanela,
    matLOD1,
    matOrbital,
    matRua,
    matPraca,
    matVagaSolo,
    matVagaEstacas,
    matTronco,
    matCopa,
  };
}

function corTelhadoSlot(faccao, lotIdx) {
  if (faccao === 'solaris') {
    const pal = [0xa82a32, 0xb8382c, 0x96242c, 0xc24830];
    return pal[lotIdx % pal.length];
  }
  const pal = [0x3a2a8c, 0x2f3b96, 0x482d9c, 0x2b508a];
  return pal[lotIdx % pal.length];
}

function corOrbitalSlot(faccao, nivel, lotIdx) {
  if (faccao === 'solaris') {
    if (nivel === 3) return 0xf2b84b;
    if (nivel === 2) return 0xd85a38;
    return lotIdx % 2 === 0 ? 0xb83834 : 0xc86e42;
  }
  if (nivel === 3) return 0x48d8c8;
  if (nivel === 2) return 0x5c44b8;
  return lotIdx % 2 === 0 ? 0x3b358f : 0x2e5c8a;
}

/** Cria a Engine de Chunks 32×32m + Super-Chunks 128×128m + Floresta Viva para o Arquipélago. */
export function criarChunksCidade(grupoPai) {
  const layout = obterLayoutArquipelago();
  const geos = criarBibliotecaGeometrias();
  const mats = criarBibliotecaMateriais();

  const root = new THREE.Group();
  root.name = 'chunksCidade';
  grupoPai.add(root);

  let popSolaris = 0;
  let popUmbra = 0;
  let numVagas = VAGAS_PADRAO;
  const jogadorSlot = {
    solaris: { lotIdx: -1, nivelCasa: 1, chunkKey: '', superKey: '' },
    umbra: { lotIdx: -1, nivelCasa: 1, chunkKey: '', superKey: '' },
  };
  let ultimoModoNoite = false;

  const chunksMap = new Map();
  const chunksLista = [];
  const superMap = new Map();
  const superLista = [];
  const treeChunksMap = new Map();
  const treeChunksLista = [];

  function obterOuCriarChunk(faccao, cx, cz) {
    const key = `${faccao}_${cx}_${cz}`;
    let c = chunksMap.get(key);
    if (c) return c;
    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;
    c = {
      key,
      faccao,
      cx,
      cz,
      centerX: x0 + CHUNK_SIZE * 0.5,
      centerZ: z0 + CHUNK_SIZE * 0.5,
      box: new THREE.Box3(
        new THREE.Vector3(x0 - 2, -1, z0 - 2),
        new THREE.Vector3(x0 + CHUNK_SIZE + 2, 9, z0 + CHUNK_SIZE + 2)
      ),
      minLotIdx: 0x7fffffff,
      maxLotIdx: -1,
      minRuaLotIdx: 0x7fffffff,
      slotsTmp: [],
      ruasTmp: [],
      pracas: [],
      slots: null,
      ruas: null,
      alocado: false,
      dirty: true,
      grupoChunk: null,
      grupoLOD0: null,
      grupoLOD1: null,
      meshesLOD0: null,
      meshesLOD1: null,
      meshRuas: null,
      meshPracas: null,
      lastPop: -1,
      lastForced: -1,
      lastForcedNv: -1,
    };
    chunksMap.set(key, c);
    chunksLista.push(c);
    return c;
  }

  function obterOuCriarSuper(faccao, sx, sz) {
    const key = `${faccao}_${sx}_${sz}`;
    let sc = superMap.get(key);
    if (sc) return sc;
    const x0 = sx * SUPER_CHUNK_SIZE;
    const z0 = sz * SUPER_CHUNK_SIZE;
    sc = {
      key,
      faccao,
      sx,
      sz,
      centerX: x0 + SUPER_CHUNK_SIZE * 0.5,
      centerZ: z0 + SUPER_CHUNK_SIZE * 0.5,
      box: new THREE.Box3(
        new THREE.Vector3(x0 - 4, -1, z0 - 4),
        new THREE.Vector3(x0 + SUPER_CHUNK_SIZE + 4, 12, z0 + SUPER_CHUNK_SIZE + 4)
      ),
      minLotIdx: 0x7fffffff,
      slotsTmp: [],
      avenidasTmp: [],
      slots: null,
      avenidas: null,
      alocado: false,
      dirty: true,
      grupoSuper: null,
      meshCasas: null,
      meshAvenidas: null,
      lastPop: -1,
      lastForced: -1,
      lastForcedNv: -1,
    };
    superMap.set(key, sc);
    superLista.push(sc);
    return sc;
  }

  function obterOuCriarTreeChunk(faccao, tx, tz) {
    const key = `${faccao}_${tx}_${tz}`;
    let tc = treeChunksMap.get(key);
    if (tc) return tc;
    const x0 = tx * TREE_CHUNK_SIZE;
    const z0 = tz * TREE_CHUNK_SIZE;
    tc = {
      key,
      faccao,
      tx,
      tz,
      centerX: x0 + TREE_CHUNK_SIZE * 0.5,
      centerZ: z0 + TREE_CHUNK_SIZE * 0.5,
      box: new THREE.Box3(
        new THREE.Vector3(x0 - 4, -1, z0 - 4),
        new THREE.Vector3(x0 + TREE_CHUNK_SIZE + 4, 8, z0 + TREE_CHUNK_SIZE + 4)
      ),
      indicesTmp: [],
      indices: null,
      minDistCentro: Infinity,
      maxDesmate: -1,
      alocado: false,
      dirty: true,
      grupoTrees: null,
      meshTroncos: null,
      meshCopas: null,
      lastPop: -1,
      lastRaio: -1,
    };
    treeChunksMap.set(key, tc);
    treeChunksLista.push(tc);
    return tc;
  }

  // Indexação inicial O(N) dos lotes, ruas, praças e árvores em Chunks 32×32m e Super-Chunks 128×128m
  for (const ladoObj of [layout.solaris, layout.umbra]) {
    const { faccao, totalSlots, posX, posZ, ruas, pracasBairro, arvoresMargem } = ladoObj;
    const localChunkGrid = new Map();
    const localSuperGrid = new Map();
    const localTreeGrid = new Map();

    for (let i = 0; i < totalSlots; i++) {
      const x = posX[i];
      const z = posZ[i];
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const pKey = packGrid(cx, cz);
      let c = localChunkGrid.get(pKey);
      if (!c) {
        c = obterOuCriarChunk(faccao, cx, cz);
        localChunkGrid.set(pKey, c);
      }
      c.slotsTmp.push(i);
      if (i < c.minLotIdx) c.minLotIdx = i;
      if (i > c.maxLotIdx) c.maxLotIdx = i;

      const sx = Math.floor(x / SUPER_CHUNK_SIZE);
      const sz = Math.floor(z / SUPER_CHUNK_SIZE);
      const sKey = packGrid(sx, sz);
      let sc = localSuperGrid.get(sKey);
      if (!sc) {
        sc = obterOuCriarSuper(faccao, sx, sz);
        localSuperGrid.set(sKey, sc);
      }
      sc.slotsTmp.push(i);
      if (i < sc.minLotIdx) sc.minLotIdx = i;
    }

    for (let r = 0; r < ruas.count; r++) {
      const rx = ruas.x[r];
      const rz = ruas.z[r];
      const ml = ruas.minLotIdx[r];
      const cx = Math.floor(rx / CHUNK_SIZE);
      const cz = Math.floor(rz / CHUNK_SIZE);
      const c = localChunkGrid.get(packGrid(cx, cz)) || obterOuCriarChunk(faccao, cx, cz);
      c.ruasTmp.push(r);
      if (ml < c.minRuaLotIdx) c.minRuaLotIdx = ml;

      if (ruas.ehAvenida[r]) {
        const sx = Math.floor(rx / SUPER_CHUNK_SIZE);
        const sz = Math.floor(rz / SUPER_CHUNK_SIZE);
        const sc = localSuperGrid.get(packGrid(sx, sz)) || obterOuCriarSuper(faccao, sx, sz);
        sc.avenidasTmp.push(r);
      }
    }

    for (const p of pracasBairro) {
      const cx = Math.floor(p.x / CHUNK_SIZE);
      const cz = Math.floor(p.z / CHUNK_SIZE);
      const c = localChunkGrid.get(packGrid(cx, cz)) || obterOuCriarChunk(faccao, cx, cz);
      c.pracas.push(p);
      if (p.minLotIdx < c.minRuaLotIdx) c.minRuaLotIdx = p.minLotIdx;
    }

    for (let a = 0; a < arvoresMargem.count; a++) {
      const ax = arvoresMargem.x[a];
      const az = arvoresMargem.z[a];
      const tx = Math.floor(ax / TREE_CHUNK_SIZE);
      const tz = Math.floor(az / TREE_CHUNK_SIZE);
      const tKey = packGrid(tx, tz);
      let tc = localTreeGrid.get(tKey);
      if (!tc) {
        tc = obterOuCriarTreeChunk(faccao, tx, tz);
        localTreeGrid.set(tKey, tc);
      }
      tc.indicesTmp.push(a);
      const d = arvoresMargem.distCentroIlha[a];
      if (d < tc.minDistCentro) tc.minDistCentro = d;
      const dm = arvoresMargem.lotIdxDesmate[a];
      if (dm > tc.maxDesmate) tc.maxDesmate = dm;
    }
  }

  for (const c of chunksLista) {
    c.slots = Int32Array.from(c.slotsTmp);
    c.ruas = Int32Array.from(c.ruasTmp);
    c.slotsTmp = null;
    c.ruasTmp = null;
  }
  for (const sc of superLista) {
    sc.slots = Int32Array.from(sc.slotsTmp);
    sc.avenidas = Int32Array.from(sc.avenidasTmp);
    sc.slotsTmp = null;
    sc.avenidasTmp = null;
  }
  for (const tc of treeChunksLista) {
    tc.indices = Int32Array.from(tc.indicesTmp);
    tc.indicesTmp = null;
  }

  // =======================================================
  // VAGUINHAS GLOBAIS (até 12 por facção = 24 total)
  // =======================================================
  const MAX_VAGAS_TOTAL = 32;
  const meshVagasSolo = new THREE.InstancedMesh(geos.geoVagaSolo, mats.matVagaSolo, MAX_VAGAS_TOTAL);
  const meshVagasEstacas = new THREE.InstancedMesh(geos.geoVagaEstacas, mats.matVagaEstacas, MAX_VAGAS_TOTAL);
  meshVagasSolo.frustumCulled = false;
  meshVagasEstacas.frustumCulled = false;
  meshVagasSolo.receiveShadow = true;
  meshVagasEstacas.castShadow = true;
  meshVagasSolo.count = 0;
  meshVagasEstacas.count = 0;
  root.add(meshVagasSolo, meshVagasEstacas);

  const vagasAtivasCache = [];
  let vagasDirty = true;

  function reconstruirVagas() {
    vagasDirty = false;
    vagasAtivasCache.length = 0;
    const matSoloArr = meshVagasSolo.instanceMatrix.array;
    const matEstArr = meshVagasEstacas.instanceMatrix.array;
    let total = 0;

    for (const faccao of ['solaris', 'umbra']) {
      const ladoObj = faccao === 'umbra' ? layout.umbra : layout.solaris;
      const pop = faccao === 'umbra' ? popUmbra : popSolaris;
      const forcedIdx = jogadorSlot[faccao].lotIdx;
      const { posX, posZ, rotY, totalSlots } = ladoObj;

      let adicionadas = 0;
      for (let idx = pop; idx < totalSlots && adicionadas < numVagas && total < MAX_VAGAS_TOTAL; idx++) {
        if (idx === forcedIdx) continue;
        const x = posX[idx];
        const z = posZ[idx];
        const r = rotY[idx];
        escreverMatrizY(matSoloArr, total, x, 0, z, r);
        escreverMatrizY(matEstArr, total, x, 0, z, r);
        vagasAtivasCache.push({ faccao, lotIdx: idx, x, z, rotY: r });
        total++;
        adicionadas++;
      }
    }

    meshVagasSolo.count = total;
    meshVagasEstacas.count = total;
    meshVagasSolo.visible = total > 0;
    meshVagasEstacas.visible = total > 0;
    meshVagasSolo.instanceMatrix.needsUpdate = true;
    meshVagasEstacas.instanceMatrix.needsUpdate = true;
  }

  // =======================================================
  // LAZY ALLOCATION E PREENCHIMENTO DE CHUNK 32×32m (LOD 0 / LOD 1)
  // =======================================================
  function alocarEAtualizarChunk(c) {
    const ladoObj = c.faccao === 'umbra' ? layout.umbra : layout.solaris;
    const pop = c.faccao === 'umbra' ? popUmbra : popSolaris;
    const forced = jogadorSlot[c.faccao];
    const maxSlots = c.slots.length;

    if (!c.alocado) {
      c.alocado = true;
      c.grupoChunk = new THREE.Group();
      c.grupoLOD0 = new THREE.Group();
      c.grupoLOD1 = new THREE.Group();
      c.grupoChunk.add(c.grupoLOD0, c.grupoLOD1);
      root.add(c.grupoChunk);

      if (maxSlots > 0) {
        const cap = maxSlots;
        const mNv1 = new THREE.InstancedMesh(geos.geoNv1Corpo, mats.matCorpoVertex, cap);
        const mNv2 = new THREE.InstancedMesh(geos.geoNv2Corpo, mats.matCorpoVertex, cap);
        const mNv3 = new THREE.InstancedMesh(geos.geoNv3Corpo, mats.matCorpoVertex, cap);
        const mTelh2 = new THREE.InstancedMesh(geos.geoTelhado2Aguas, mats.matTelhado, cap);
        const mTelh3 = new THREE.InstancedMesh(geos.geoTelhadoCone, mats.matTelhado, cap);
        const mJan = new THREE.InstancedMesh(geos.geoJanela, mats.matJanela, cap * 3);
        const mLOD1 = new THREE.InstancedMesh(geos.geoLOD1Casa, mats.matLOD1, cap);
        const mJanLOD1 = new THREE.InstancedMesh(geos.geoJanela, mats.matJanela, cap);

        for (const im of [mNv1, mNv2, mNv3, mTelh2, mTelh3, mJan, mLOD1, mJanLOD1]) {
          im.frustumCulled = false;
          im.count = 0;
        }
        mNv1.receiveShadow = true;
        mNv2.receiveShadow = true;
        mNv3.receiveShadow = true;

        c.grupoLOD0.add(mNv1, mNv2, mNv3, mTelh2, mTelh3, mJan);
        c.grupoLOD1.add(mLOD1, mJanLOD1);
        c.meshesLOD0 = { mNv1, mNv2, mNv3, mTelh2, mTelh3, mJan };
        c.meshesLOD1 = { mLOD1, mJanLOD1 };
      }

      if (c.ruas.length > 0) {
        const mRuas = new THREE.InstancedMesh(geos.geoRua, mats.matRua, c.ruas.length);
        mRuas.frustumCulled = false;
        mRuas.receiveShadow = true;
        mRuas.count = 0;
        c.grupoChunk.add(mRuas);
        c.meshRuas = mRuas;
      }

      if (c.pracas.length > 0) {
        const mPracas = new THREE.InstancedMesh(geos.geoPraca, mats.matPraca, c.pracas.length);
        mPracas.frustumCulled = false;
        mPracas.receiveShadow = true;
        mPracas.count = 0;
        c.grupoLOD0.add(mPracas);
        c.meshPracas = mPracas;
      }
    }

    if (!c.dirty && c.lastPop === pop && c.lastForced === forced.lotIdx && c.lastForcedNv === forced.nivelCasa) {
      return;
    }

    c.dirty = false;
    c.lastPop = pop;
    c.lastForced = forced.lotIdx;
    c.lastForcedNv = forced.nivelCasa;

    if (c.meshesLOD0) {
      const { posX, posZ, rotY, nivelVisual } = ladoObj;
      const { mNv1, mNv2, mNv3, mTelh2, mTelh3, mJan } = c.meshesLOD0;
      const { mLOD1, mJanLOD1 } = c.meshesLOD1;

      const arrNv1 = mNv1.instanceMatrix.array;
      const arrNv2 = mNv2.instanceMatrix.array;
      const arrNv3 = mNv3.instanceMatrix.array;
      const arrT2 = mTelh2.instanceMatrix.array;
      const arrT3 = mTelh3.instanceMatrix.array;
      const arrJan = mJan.instanceMatrix.array;
      const arrL1 = mLOD1.instanceMatrix.array;
      const arrJanL1 = mJanLOD1.instanceMatrix.array;

      if (!mTelh2.instanceColor) mTelh2.setColorAt(0, new THREE.Color(0xffffff));
      if (!mTelh3.instanceColor) mTelh3.setColorAt(0, new THREE.Color(0xffffff));
      if (!mLOD1.instanceColor) mLOD1.setColorAt(0, new THREE.Color(0xffffff));
      const colT2 = mTelh2.instanceColor.array;
      const colT3 = mTelh3.instanceColor.array;
      const colL1 = mLOD1.instanceColor.array;

      let c1 = 0, c2 = 0, c3 = 0, ct2 = 0, ct3 = 0, cj = 0, cl1 = 0, cjl1 = 0;
      const tmpCor = new THREE.Color();

      for (let k = 0; k < maxSlots; k++) {
        const lotIdx = c.slots[k];
        const ocupado = lotIdx < pop || lotIdx === forced.lotIdx;
        if (!ocupado) continue;

        const x = posX[lotIdx];
        const z = posZ[lotIdx];
        const r = rotY[lotIdx];
        const nv = lotIdx === forced.lotIdx ? (forced.nivelCasa || 1) : nivelVisual[lotIdx];
        const cosR = Math.cos(r);
        const sinR = Math.sin(r);

        tmpCor.setHex(corTelhadoSlot(c.faccao, lotIdx));

        if (nv === 1) {
          escreverMatrizY(arrNv1, c1++, x, 0, z, r);
          escreverMatrizY(arrT2, ct2, x, 2.02, z, r, 1, 1, 1);
          escreverCor(colT2, ct2++, tmpCor.r, tmpCor.g, tmpCor.b);
          const wx = x + 0.66 * cosR + 1.09 * sinR;
          const wz = z - 0.66 * sinR + 1.09 * cosR;
          escreverMatrizY(arrJan, cj++, wx, 1.36, wz, r);
        } else if (nv === 2) {
          escreverMatrizY(arrNv2, c2++, x, 0, z, r);
          escreverMatrizY(arrT2, ct2, x, 3.06, z, r, 1.18, 1.13, 1.19);
          escreverCor(colT2, ct2++, tmpCor.r, tmpCor.g, tmpCor.b);
          for (const jx of [-0.78, 0, 0.78]) {
            const wx = x + jx * cosR + 1.32 * sinR;
            const wz = z - jx * sinR + 1.32 * cosR;
            escreverMatrizY(arrJan, cj++, wx, 2.35, wz, r);
          }
        } else {
          escreverMatrizY(arrNv3, c3++, x, 0, z, r);
          escreverMatrizY(arrT3, ct3, x, 0, z, r);
          escreverCor(colT3, ct3++, tmpCor.r, tmpCor.g, tmpCor.b);
          const wx = x + 1.18 * sinR;
          const wz = z + 1.18 * cosR;
          escreverMatrizY(arrJan, cj++, wx, 3.25, wz, r, 0.92, 1.2, 1);
        }

        const escY = nv === 3 ? 1.55 : (nv === 2 ? 1.24 : 1.0);
        const escXZ = nv === 3 ? 1.08 : (nv === 2 ? 1.10 : 1.0);
        escreverMatrizY(arrL1, cl1, x, 0, z, r, escXZ, escY, escXZ);
        tmpCor.setHex(corOrbitalSlot(c.faccao, nv, lotIdx));
        escreverCor(colL1, cl1++, tmpCor.r, tmpCor.g, tmpCor.b);

        const jwx = x + 1.32 * sinR;
        const jwz = z + 1.32 * cosR;
        escreverMatrizY(arrJanL1, cjl1++, jwx, 1.3 * escY, jwz, r, 1.4, 1.1, 1);
      }

      mNv1.count = c1;
      mNv2.count = c2;
      mNv3.count = c3;
      mTelh2.count = ct2;
      mTelh3.count = ct3;
      mJan.count = cj;
      mLOD1.count = cl1;
      mJanLOD1.count = cjl1;

      mNv1.visible = c1 > 0;
      mNv2.visible = c2 > 0;
      mNv3.visible = c3 > 0;
      mTelh2.visible = ct2 > 0;
      mTelh3.visible = ct3 > 0;
      mJan.visible = cj > 0;
      mLOD1.visible = cl1 > 0;
      mJanLOD1.visible = cjl1 > 0;

      mNv1.instanceMatrix.needsUpdate = true;
      mNv2.instanceMatrix.needsUpdate = true;
      mNv3.instanceMatrix.needsUpdate = true;
      mTelh2.instanceMatrix.needsUpdate = true;
      mTelh3.instanceMatrix.needsUpdate = true;
      mJan.instanceMatrix.needsUpdate = true;
      mLOD1.instanceMatrix.needsUpdate = true;
      mJanLOD1.instanceMatrix.needsUpdate = true;
      mTelh2.instanceColor.needsUpdate = true;
      mTelh3.instanceColor.needsUpdate = true;
      mLOD1.instanceColor.needsUpdate = true;
    }

    if (c.meshRuas) {
      const ruas = ladoObj.ruas;
      const arrR = c.meshRuas.instanceMatrix.array;
      if (!c.meshRuas.instanceColor) c.meshRuas.setColorAt(0, new THREE.Color(0xffffff));
      const colR = c.meshRuas.instanceColor.array;
      const corSec = new THREE.Color(0x755c43);
      const corAv = new THREE.Color(0x887f82);
      const limiteLot = pop + numVagas;
      let cr = 0;

      for (let i = 0; i < c.ruas.length; i++) {
        const rIdx = c.ruas[i];
        if (ruas.minLotIdx[rIdx] >= limiteLot) continue;
        escreverMatrizY(arrR, cr, ruas.x[rIdx], 0, ruas.z[rIdx], 0, ruas.w[rIdx], 1, ruas.d[rIdx]);
        const cc = ruas.ehAvenida[rIdx] ? corAv : corSec;
        escreverCor(colR, cr++, cc.r, cc.g, cc.b);
      }
      c.meshRuas.count = cr;
      c.meshRuas.visible = cr > 0;
      c.meshRuas.instanceMatrix.needsUpdate = true;
      c.meshRuas.instanceColor.needsUpdate = true;
    }

    if (c.meshPracas) {
      const arrP = c.meshPracas.instanceMatrix.array;
      const limiteLot = pop + numVagas;
      let cp = 0;
      for (const p of c.pracas) {
        if (p.minLotIdx >= limiteLot) continue;
        escreverMatrizY(arrP, cp++, p.x, 0, p.z, 0);
      }
      c.meshPracas.count = cp;
      c.meshPracas.visible = cp > 0;
      c.meshPracas.instanceMatrix.needsUpdate = true;
    }
  }

  // =======================================================
  // SUPER-CHUNKS 128×128m (LOD 2 · VISTA ORBITAL > 210m)
  // =======================================================
  function alocarEAtualizarSuper(sc) {
    const ladoObj = sc.faccao === 'umbra' ? layout.umbra : layout.solaris;
    const pop = sc.faccao === 'umbra' ? popUmbra : popSolaris;
    const forced = jogadorSlot[sc.faccao];

    if (!sc.alocado) {
      sc.alocado = true;
      sc.grupoSuper = new THREE.Group();
      root.add(sc.grupoSuper);

      if (sc.slots.length > 0) {
        const mCasas = new THREE.InstancedMesh(geos.geoOrbitalCasa, mats.matOrbital, sc.slots.length);
        mCasas.frustumCulled = false;
        mCasas.count = 0;
        sc.grupoSuper.add(mCasas);
        sc.meshCasas = mCasas;
      }
      if (sc.avenidas.length > 0) {
        const mAv = new THREE.InstancedMesh(geos.geoRua, mats.matRua, sc.avenidas.length);
        mAv.frustumCulled = false;
        mAv.count = 0;
        sc.grupoSuper.add(mAv);
        sc.meshAvenidas = mAv;
      }
    }

    if (!sc.dirty && sc.lastPop === pop && sc.lastForced === forced.lotIdx && sc.lastForcedNv === forced.nivelCasa) {
      return;
    }
    sc.dirty = false;
    sc.lastPop = pop;
    sc.lastForced = forced.lotIdx;
    sc.lastForcedNv = forced.nivelCasa;

    if (sc.meshCasas) {
      const { posX, posZ, rotY, nivelVisual } = ladoObj;
      const arr = sc.meshCasas.instanceMatrix.array;
      if (!sc.meshCasas.instanceColor) sc.meshCasas.setColorAt(0, new THREE.Color(0xffffff));
      const col = sc.meshCasas.instanceColor.array;
      const tmpCor = new THREE.Color();
      let count = 0;

      for (let i = 0; i < sc.slots.length; i++) {
        const lotIdx = sc.slots[i];
        if (lotIdx >= pop && lotIdx !== forced.lotIdx) continue;
        const nv = lotIdx === forced.lotIdx ? (forced.nivelCasa || 1) : nivelVisual[lotIdx];
        const sy = nv === 3 ? 1.85 : (nv === 2 ? 1.32 : 1.0);
        const sxz = nv === 3 ? 1.15 : (nv === 2 ? 1.08 : 1.0);
        escreverMatrizY(arr, count, posX[lotIdx], 0, posZ[lotIdx], rotY[lotIdx], sxz, sy, sxz);
        tmpCor.setHex(corOrbitalSlot(sc.faccao, nv, lotIdx));
        escreverCor(col, count++, tmpCor.r, tmpCor.g, tmpCor.b);
      }

      sc.meshCasas.count = count;
      sc.meshCasas.visible = count > 0;
      sc.meshCasas.instanceMatrix.needsUpdate = true;
      sc.meshCasas.instanceColor.needsUpdate = true;
    }

    if (sc.meshAvenidas) {
      const ruas = ladoObj.ruas;
      const arrA = sc.meshAvenidas.instanceMatrix.array;
      if (!sc.meshAvenidas.instanceColor) sc.meshAvenidas.setColorAt(0, new THREE.Color(0xffffff));
      const colA = sc.meshAvenidas.instanceColor.array;
      const corAv = new THREE.Color(0x887f82);
      const limite = pop + numVagas;
      let count = 0;

      for (let i = 0; i < sc.avenidas.length; i++) {
        const rIdx = sc.avenidas[i];
        if (ruas.minLotIdx[rIdx] >= limite) continue;
        escreverMatrizY(arrA, count, ruas.x[rIdx], 0, ruas.z[rIdx], 0, ruas.w[rIdx], 1, ruas.d[rIdx]);
        escreverCor(colA, count++, corAv.r, corAv.g, corAv.b);
      }
      sc.meshAvenidas.count = count;
      sc.meshAvenidas.visible = count > 0;
      sc.meshAvenidas.instanceMatrix.needsUpdate = true;
      sc.meshAvenidas.instanceColor.needsUpdate = true;
    }
  }

  // =======================================================
  // CINTURÃO DE FLORESTA VIVA NAS MARGENS
  // =======================================================
  function alocarEAtualizarTrees(tc, raioAtualIlha) {
    const ladoObj = tc.faccao === 'umbra' ? layout.umbra : layout.solaris;
    const pop = tc.faccao === 'umbra' ? popUmbra : popSolaris;
    const arv = ladoObj.arvoresMargem;
    const maxRaio = raioAtualIlha - 2.5;

    if (!tc.alocado) {
      tc.alocado = true;
      tc.grupoTrees = new THREE.Group();
      root.add(tc.grupoTrees);
      const cap = tc.indices.length;
      const mTr = new THREE.InstancedMesh(geos.geoTronco, mats.matTronco, cap);
      const mCp = new THREE.InstancedMesh(geos.geoCopa, mats.matCopa, cap);
      mTr.frustumCulled = false;
      mCp.frustumCulled = false;
      mTr.count = 0;
      mCp.count = 0;
      tc.grupoTrees.add(mTr, mCp);
      tc.meshTroncos = mTr;
      tc.meshCopas = mCp;
    }

    if (!tc.dirty && tc.lastPop === pop && Math.abs(tc.lastRaio - maxRaio) < 0.25) {
      return;
    }
    tc.dirty = false;
    tc.lastPop = pop;
    tc.lastRaio = maxRaio;

    const arrT = tc.meshTroncos.instanceMatrix.array;
    const arrC = tc.meshCopas.instanceMatrix.array;
    if (!tc.meshCopas.instanceColor) tc.meshCopas.setColorAt(0, new THREE.Color(0xffffff));
    const colC = tc.meshCopas.instanceColor.array;
    const corF1 = new THREE.Color(0x254c29);
    const corF2 = new THREE.Color(0x326236);
    const corUmb = new THREE.Color(0x1f493b);

    let count = 0;
    for (let i = 0; i < tc.indices.length; i++) {
      const aIdx = tc.indices[i];
      if (pop > arv.lotIdxDesmate[aIdx]) continue;
      if (arv.distCentroIlha[aIdx] > maxRaio) continue;
      const x = arv.x[aIdx];
      const z = arv.z[aIdx];
      const esc = arv.escala[aIdx];
      const ry = arv.rotY[aIdx];
      escreverMatrizY(arrT, count, x, 0, z, ry, esc, esc, esc);
      escreverMatrizY(arrC, count, x, 0, z, ry, esc, esc, esc);
      const corF = tc.faccao === 'umbra' && (aIdx % 3 === 0) ? corUmb : (aIdx % 2 === 0 ? corF1 : corF2);
      escreverCor(colC, count++, corF.r, corF.g, corF.b);
    }
    tc.meshTroncos.count = count;
    tc.meshCopas.count = count;
    tc.meshTroncos.instanceMatrix.needsUpdate = true;
    tc.meshCopas.instanceMatrix.needsUpdate = true;
    tc.meshCopas.instanceColor.needsUpdate = true;
  }

  // =======================================================
  // API PÚBLICA
  // =======================================================
  function marcarDirtyFaccao(faccao) {
    for (const c of chunksLista) {
      if (c.faccao === faccao) c.dirty = true;
    }
    for (const sc of superLista) {
      if (sc.faccao === faccao) sc.dirty = true;
    }
    for (const tc of treeChunksLista) {
      if (tc.faccao === faccao) tc.dirty = true;
    }
  }

  function definirPopulacao(popSol, popUmb) {
    const nSol = Math.max(0, Math.min(layout.MAX_LOTES_LADO, Math.trunc(Number(popSol) || 0)));
    const nUmb = Math.max(0, Math.min(layout.MAX_LOTES_LADO, Math.trunc(Number(popUmb) || 0)));
    if (nSol !== popSolaris) {
      popSolaris = nSol;
      marcarDirtyFaccao('solaris');
      vagasDirty = true;
    }
    if (nUmb !== popUmbra) {
      popUmbra = nUmb;
      marcarDirtyFaccao('umbra');
      vagasDirty = true;
    }
  }

  function definirJogador(faccao, lotIdx, nivelCasa = 1) {
    const f = faccao === 'umbra' ? 'umbra' : 'solaris';
    const outro = f === 'umbra' ? 'solaris' : 'umbra';
    const idx = Math.max(0, Math.min(layout.MAX_LOTES_LADO - 1, Math.trunc(Number(lotIdx) || 0)));
    const nv = Math.max(1, Math.min(3, Math.trunc(Number(nivelCasa) || 1)));
    const ladoObj = f === 'umbra' ? layout.umbra : layout.solaris;
    const x = ladoObj.posX[idx];
    const z = ladoObj.posZ[idx];
    const chunkKey = `${f}_${Math.floor(x / CHUNK_SIZE)}_${Math.floor(z / CHUNK_SIZE)}`;
    const superKey = `${f}_${Math.floor(x / SUPER_CHUNK_SIZE)}_${Math.floor(z / SUPER_CHUNK_SIZE)}`;

    if (jogadorSlot[outro].lotIdx !== -1) {
      jogadorSlot[outro].lotIdx = -1;
      jogadorSlot[outro].chunkKey = '';
      jogadorSlot[outro].superKey = '';
      marcarDirtyFaccao(outro);
      vagasDirty = true;
    }
    if (jogadorSlot[f].lotIdx !== idx || jogadorSlot[f].nivelCasa !== nv) {
      jogadorSlot[f].lotIdx = idx;
      jogadorSlot[f].nivelCasa = nv;
      jogadorSlot[f].chunkKey = chunkKey;
      jogadorSlot[f].superKey = superKey;
      marcarDirtyFaccao(f);
      vagasDirty = true;
    }
  }

  const _frustum = new THREE.Frustum();
  const _projMat = new THREE.Matrix4();
  const _camPosFallback = new THREE.Vector3();

  let chunksVisiveisLOD0 = 0;
  let chunksVisiveisLOD1 = 0;
  let superVisiveisLOD2 = 0;
  let treeChunksVisiveis = 0;

  function atualizarCamera(camera, camAlvo, ehNoite = false) {
    if (vagasDirty) reconstruirVagas();

    ultimoModoNoite = !!ehNoite;
    mats.matJanela.emissiveIntensity = ultimoModoNoite ? 1.7 : 0.38;
    mats.matOrbital.emissive.setHex(ultimoModoNoite ? 0xffb848 : 0x261d14);
    mats.matOrbital.emissiveIntensity = ultimoModoNoite ? 0.55 : 0.08;

    const alvoX = camAlvo ? camAlvo.x : 0;
    const alvoZ = camAlvo ? camAlvo.z : 0;
    let camPos = _camPosFallback.set(alvoX, 28, alvoZ + 32);
    let usarFrustum = false;

    if (camera && camera.matrixWorldInverse && camera.projectionMatrix) {
      camera.updateMatrixWorld();
      _projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _frustum.setFromProjectionMatrix(_projMat);
      camPos = camera.position;
      usarFrustum = true;
    }

    const camDist = camAlvo ? camPos.distanceTo(camAlvo) : Math.hypot(camPos.x - alvoX, camPos.y, camPos.z - alvoZ);
    const modoOrbital = camDist > LOD1_DIST;

    const raioSol = layout.raioIlhaParaPop('solaris', popSolaris, numVagas);
    const raioUmb = layout.raioIlhaParaPop('umbra', popUmbra, numVagas);

    chunksVisiveisLOD0 = 0;
    chunksVisiveisLOD1 = 0;
    superVisiveisLOD2 = 0;
    treeChunksVisiveis = 0;

    if (modoOrbital) {
      for (const c of chunksLista) {
        if (c.alocado && c.grupoChunk) c.grupoChunk.visible = false;
      }

      for (const sc of superLista) {
        const pop = sc.faccao === 'umbra' ? popUmbra : popSolaris;
        const forced = jogadorSlot[sc.faccao];
        const temConteudo = sc.minLotIdx < pop + numVagas || (forced.lotIdx >= 0 && sc.key === forced.superKey);
        if (!temConteudo) {
          if (sc.alocado && sc.grupoSuper) sc.grupoSuper.visible = false;
          continue;
        }
        const visivel = !usarFrustum || _frustum.intersectsBox(sc.box);
        if (!visivel) {
          if (sc.alocado && sc.grupoSuper) sc.grupoSuper.visible = false;
          continue;
        }
        alocarEAtualizarSuper(sc);
        sc.grupoSuper.visible = true;
        superVisiveisLOD2++;
      }
    } else {
      for (const sc of superLista) {
        if (sc.alocado && sc.grupoSuper) sc.grupoSuper.visible = false;
      }

      for (const c of chunksLista) {
        const pop = c.faccao === 'umbra' ? popUmbra : popSolaris;
        const forced = jogadorSlot[c.faccao];
        const limite = pop + numVagas;
        const temCasaOuRua = c.minLotIdx < limite || c.minRuaLotIdx < limite || (forced.lotIdx >= 0 && c.key === forced.chunkKey);
        if (!temCasaOuRua) {
          if (c.alocado && c.grupoChunk) c.grupoChunk.visible = false;
          continue;
        }

        const dx = c.centerX - camPos.x;
        const dz = c.centerZ - camPos.z;
        const dist = Math.hypot(dx, camPos.y, dz);
        if (dist > CULL_DIST) {
          if (c.alocado && c.grupoChunk) c.grupoChunk.visible = false;
          continue;
        }
        if (usarFrustum && !_frustum.intersectsBox(c.box)) {
          if (c.alocado && c.grupoChunk) c.grupoChunk.visible = false;
          continue;
        }

        alocarEAtualizarChunk(c);
        c.grupoChunk.visible = true;

        const ehLOD0 = dist <= LOD0_DIST;
        c.grupoLOD0.visible = ehLOD0;
        c.grupoLOD1.visible = !ehLOD0;

        if (ehLOD0) {
          chunksVisiveisLOD0++;
          if (c.meshesLOD0) {
            const comSombra = dist <= LOD0_SOMBRA_DIST;
            c.meshesLOD0.mNv1.castShadow = comSombra;
            c.meshesLOD0.mNv2.castShadow = comSombra;
            c.meshesLOD0.mNv3.castShadow = comSombra;
            c.meshesLOD0.mTelh2.castShadow = comSombra;
            c.meshesLOD0.mTelh3.castShadow = comSombra;
          }
        } else {
          chunksVisiveisLOD1++;
          if (c.meshesLOD1) {
            c.meshesLOD1.mJanLOD1.visible = ultimoModoNoite;
          }
        }
      }
    }

    // Cinturão de floresta nas margens
    const distMaxArv = modoOrbital ? 1400 : 340;
    for (const tc of treeChunksLista) {
      const pop = tc.faccao === 'umbra' ? popUmbra : popSolaris;
      const raioIlha = tc.faccao === 'umbra' ? raioUmb : raioSol;
      const podeTer = tc.minDistCentro <= raioIlha - 2.5 && pop <= tc.maxDesmate;
      if (!podeTer) {
        if (tc.alocado && tc.grupoTrees) tc.grupoTrees.visible = false;
        continue;
      }
      const dist = Math.hypot(tc.centerX - camPos.x, camPos.y, tc.centerZ - camPos.z);
      if (dist > distMaxArv || (usarFrustum && !_frustum.intersectsBox(tc.box))) {
        if (tc.alocado && tc.grupoTrees) tc.grupoTrees.visible = false;
        continue;
      }
      alocarEAtualizarTrees(tc, raioIlha);
      tc.grupoTrees.visible = tc.meshTroncos.count > 0;
      if (tc.grupoTrees.visible) treeChunksVisiveis++;
    }
  }

  function obterVagas(faccao) {
    if (vagasDirty) reconstruirVagas();
    if (!faccao) return vagasAtivasCache.slice();
    return vagasAtivasCache.filter((v) => v.faccao === faccao);
  }

  function obterArvoreProxima(faccao, refX, refZ) {
    const ladoObj = faccao === 'umbra' ? layout.umbra : layout.solaris;
    const pop = faccao === 'umbra' ? popUmbra : popSolaris;
    const raioIlha = layout.raioIlhaParaPop(faccao, pop, numVagas);
    const maxR = raioIlha - 2.5;
    const arv = ladoObj.arvoresMargem;
    let best = null;
    let bestD2 = Infinity;
    for (let i = 0; i < arv.count; i += 3) {
      if (pop > arv.lotIdxDesmate[i]) continue;
      if (arv.distCentroIlha[i] > maxR) continue;
      const dx = arv.x[i] - refX;
      const dz = arv.z[i] - refZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = { x: arv.x[i], z: arv.z[i], idx: i };
      }
    }
    return best;
  }

  function obterEstatisticas() {
    let chunksAlocados = 0;
    let superAlocados = 0;
    let treeAlocados = 0;
    for (const c of chunksLista) if (c.alocado) chunksAlocados++;
    for (const sc of superLista) if (sc.alocado) superAlocados++;
    for (const tc of treeChunksLista) if (tc.alocado) treeAlocados++;
    return {
      popSolaris,
      popUmbra,
      chunksTotal: chunksLista.length,
      chunksAlocados,
      chunksVisiveisLOD0,
      chunksVisiveisLOD1,
      superTotal: superLista.length,
      superAlocados,
      superVisiveisLOD2,
      treeChunksAlocados: treeAlocados,
      treeChunksVisiveis,
      vagasAtivas: vagasAtivasCache.length,
      cinturaoM: CINTURAO_FLORESTA_M,
    };
  }

  reconstruirVagas();

  return {
    root,
    layout,
    definirPopulacao,
    definirJogador,
    atualizarCamera,
    obterVagas,
    obterArvoreProxima,
    obterEstatisticas,
    getPopulacaoSolaris: () => popSolaris,
    getPopulacaoUmbra: () => popUmbra,
  };
}
