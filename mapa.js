// Mapa 3D PS1 HD Dark Fantasy · Ilha Contínua Única + Muralha Divisória (x = 0) + Engine de Chunks
// - Ilha única centrada em (0, 0) com Prefeitura Lv.1->Lv.8 no centro, Dungeon (0, -24) e Coliseu PvP (0, +24)
// - Muralha Divisória no eixo x = 0 (norte e sul, destrutível na Guerra) separando Solaris (Oeste) e Umbra (Leste)
// - Chunks 32×32m + Super-Chunks 128×128m (100K casas) + Água GPU + Sombra móvel snap 2m
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1 } from './ps1.js';
import { criarPersonagem } from './personagens.js';
import { criarPrefeito, criarSkin } from './skins3d.js';
import { criarEntradaDungeon } from './dungeon3d.js';
import {
  obterLayoutArquipelago,
  VAGAS_PADRAO,
} from './layoutIlha.js';
import { criarChunksCidade } from './chunksCidade.js';
import { criarInfraestruturaReinos, calcularNivelPorPop } from './infraestrutura.js';
import { criarSistemaCombateMundo } from './combateMundo.js';

function criarTelhadoDuasAguas(largura, profundidade, altura, matTelhado, matFrontao, matMadeira) {
  const g = new THREE.Group();
  const meiaLarg = largura / 2;
  const compAgua = Math.hypot(meiaLarg + 0.22, altura);
  const ang = Math.atan2(altura, meiaLarg);

  const aguaE = meshPS1(new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.45), matTelhado, 0.85);
  aguaE.position.set(-meiaLarg / 2 - 0.05, altura / 2, 0);
  aguaE.rotation.z = ang;
  g.add(aguaE);

  const aguaD = meshPS1(new THREE.BoxGeometry(compAgua, 0.14, profundidade + 0.45), matTelhado, 0.85);
  aguaD.position.set(meiaLarg / 2 + 0.05, altura / 2, 0);
  aguaD.rotation.z = -ang;
  g.add(aguaD);

  const cum = meshPS1(new THREE.BoxGeometry(0.22, 0.20, profundidade + 0.56), matMadeira, 0.55);
  cum.position.y = altura + 0.04;
  g.add(cum);

  const shape = new THREE.Shape();
  shape.moveTo(-meiaLarg, 0);
  shape.lineTo(meiaLarg, 0);
  shape.lineTo(0, altura);
  shape.closePath();
  const frontaoGeo = new THREE.ExtrudeGeometry(shape, { depth: profundidade, bevelEnabled: false });
  frontaoGeo.translate(0, 0, -profundidade / 2);
  const frontao = meshPS1(frontaoGeo, matFrontao, 0.82);
  g.add(frontao);

  return g;
}

function pushTri(arr, a, b, c) {
  arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
}

export function criarMapaMuralha(opcoes = {}) {
  const grupo = new THREE.Group();
  const vfx = opcoes.vfx || null;
  const aoEvento = typeof opcoes.aoEvento === 'function' ? opcoes.aoEvento : () => {};
  if (vfx) grupo.add(vfx.grupo);

  const layout = obterLayoutArquipelago();

  const posLanternas = [];
  const fogosEscola = [];
  const forjas = {};
  const minas = {};
  const arvoresLenhador = { solaris: [], umbra: [] };
  const alvosClick = [];

  // Materiais PS1 HD
  const matGramaUnica = matPS1(0xffffff, 'chao_pedra');
  matGramaUnica.vertexColors = true;
  const matTerra = matPS1(0x755c43, 'chao_pedra');
  const matCalcada = matPS1(0x887f82, 'chao_pedra');
  const matPedra = matPS1(0x7d7580, 'pedra');
  const matPedraClara = matPS1(0x9a929e, 'pedra');
  const matPedraEscura = matPS1(0x4b4554, 'pedra');
  const matReboco = matPS1(0xd2c4aa, 'tecido');
  const matMadeira = matPS1(0x744e30, 'madeira');
  const matMadeiraEscura = matPS1(0x442b1a, 'madeira');
  const matFerro = matPS1(0x525866, 'metal');
  const matTelhadoSol = matPS1(0xa82a32, 'tecido');
  const matTelhadoUmb = matPS1(0x3a2a8c, 'manto_arcano');
  const matTelhadoEscola = matPS1(0x8a683c, 'madeira');
  const matTrigo = matPS1(0xe0b848, 'tecido');
  const matFolha1 = matPS1(0x254c29, 'tecido');
  const matFolha2 = matPS1(0x326236, 'tecido');
  const matArbusto = matPS1(0x3b6e3c, 'tecido');
  const matPalha = matPS1(0xd4ae6a, 'tecido');
  const matJanela = matPS1(0xffe088, 'ruido', { semTextura: true, emissive: 0xffbe48, emissiveIntensity: 0.48 });
  const matVitral = matPS1(0x66e8ff, 'ruido', { semTextura: true, emissive: 0x38c4ff, emissiveIntensity: 1.2 });
  const matLanterna = matPS1(0xffc858, 'ruido', { semTextura: true, emissive: 0xff9a28, emissiveIntensity: 1.9 });
  const matFogo = matPS1(0xff8e24, 'ruido', { semTextura: true, emissive: 0xff6a10, emissiveIntensity: 2.2 });
  const matCristal = matPS1(0x55ffe0, 'ruido', { semTextura: true, emissive: 0x22e0be, emissiveIntensity: 1.7 });
  const matOuro = matPS1(0xf0c456, 'metal');
  const matAgua = matPS1(0x3a82c4, 'ruido', { semTextura: true, emissive: 0x164470, emissiveIntensity: 0.4 });
  const matPrefBandeira = matPS1(0xa62834, 'manto_arcano', { doubleSide: true });
  const matPrefDetalhe = matPS1(0xf0c456, 'metal');

  const matEspuma = new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const marcadores = [];
  function registrarMarcador(id, texto, pos, estilo = 'padrao') {
    const m = { id, texto, pos: pos.clone(), estilo, ativo: true };
    marcadores.push(m);
    return m;
  }

  function registrarAlvoClick(alvo) {
    if (alvo) alvosClick.push(alvo);
    return alvo;
  }

  // =======================================================
  // 1. OCEANO 4200×4200 NO SHADER GPU (ZERO LOOP CPU!)
  // =======================================================
  const uTempoAgua = { value: 0 };
  const matAguaMar = matPS1(0x1f82ad, 'ruido', { emissive: 0x0b3c58, emissiveIntensity: 0.48 });
  const origAguaOnBefore = matAguaMar.onBeforeCompile;
  matAguaMar.onBeforeCompile = (sh, renderer) => {
    if (origAguaOnBefore) origAguaOnBefore(sh, renderer);
    sh.uniforms.uTempo = uTempoAgua;
    sh.vertexShader = 'uniform float uTempo;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.y += sin(transformed.x * 0.085 + uTempo * 1.35) * 0.14 + cos(transformed.z * 0.095 - uTempo * 1.05) * 0.11;`
    );
  };
  matAguaMar.customProgramCacheKey = () => 'agua_ps1_gpu_v1';

  const geoAgua = new THREE.PlaneGeometry(14000, 14000, 96, 96);
  geoAgua.rotateX(-Math.PI / 2);
  const uvAgua = geoAgua.attributes.uv;
  for (let i = 0; i < uvAgua.count; i++) {
    uvAgua.setXY(i, uvAgua.getX(i) * 1800, uvAgua.getY(i) * 1800);
  }
  const planoAgua = new THREE.Mesh(geoAgua, matAguaMar);
  planoAgua.position.y = -1.2;
  planoAgua.receiveShadow = true;
  planoAgua.userData.naoAgrupar = true;
  grupo.add(planoAgua);

  // =======================================================
  // 2. ILHA CONTÍNUA ÚNICA CENTRADA EM (0, 0) + PENHASCO + ESPUMA
  //    Vertex colors suaves: Solaris (Oeste) <-> Centro <-> Umbra (Leste)
  // =======================================================
  function criarIlhaContinuaUnica(matTopo) {
    const N_ANG = 80;
    const trisTopo = N_ANG * 5; // 3 anéis: centro->r1 (1), r1->r2 (2), r2->borda (2)
    const trisPen = N_ANG * 4;
    const trisEsp = N_ANG * 2;

    const arrTopo = new Float32Array(trisTopo * 9);
    const arrColTopo = new Float32Array(trisTopo * 9);
    const arrPen = new Float32Array(trisPen * 9);
    const arrEsp = new Float32Array(trisEsp * 9);

    const geoTopo = new THREE.BufferGeometry();
    const attrTopo = new THREE.BufferAttribute(arrTopo, 3);
    const attrColTopo = new THREE.BufferAttribute(arrColTopo, 3);
    geoTopo.setAttribute('position', attrTopo);
    geoTopo.setAttribute('color', attrColTopo);

    const geoPen = new THREE.BufferGeometry();
    const attrPen = new THREE.BufferAttribute(arrPen, 3);
    geoPen.setAttribute('position', attrPen);

    const geoEsp = new THREE.BufferGeometry();
    const attrEsp = new THREE.BufferAttribute(arrEsp, 3);
    geoEsp.setAttribute('position', attrEsp);

    const uvT = new Float32Array(trisTopo * 3 * 2);
    const uvP = new Float32Array(trisPen * 3 * 2);
    geoTopo.setAttribute('uv', new THREE.BufferAttribute(uvT, 2));
    geoPen.setAttribute('uv', new THREE.BufferAttribute(uvP, 2));

    const meshTopo = new THREE.Mesh(geoTopo, matTopo);
    meshTopo.receiveShadow = true;
    meshTopo.castShadow = false;
    meshTopo.userData.naoAgrupar = true;

    const meshPen = new THREE.Mesh(geoPen, matPedraEscura);
    meshPen.receiveShadow = true;
    meshPen.castShadow = false;
    meshPen.userData.naoAgrupar = true;

    const meshEsp = new THREE.Mesh(geoEsp, matEspuma);
    meshEsp.position.y = -1.14;
    meshEsp.userData.naoAgrupar = true;

    grupo.add(meshTopo, meshPen, meshEsp);

    const bx = new Float32Array(N_ANG);
    const bz = new Float32Array(N_ANG);
    const dirX = new Float32Array(N_ANG);
    const dirZ = new Float32Array(N_ANG);

    const corSol = [0x4b / 255, 0x5c / 255, 0x34 / 255];
    const corCen = [0x44 / 255, 0x56 / 255, 0x3a / 255];
    const corUmb = [0x2a / 255, 0x45 / 255, 0x42 / 255];

    let raioAplicado = -1;

    function escreverTri(arr, off, ax, ay, az, bxv, byv, bzv, cxv, cyv, czv) {
      arr[off] = ax; arr[off + 1] = ay; arr[off + 2] = az;
      arr[off + 3] = bxv; arr[off + 4] = byv; arr[off + 5] = bzv;
      arr[off + 6] = cxv; arr[off + 7] = cyv; arr[off + 8] = czv;
      return off + 9;
    }

    function corPorX(x) {
      if (x <= -22) return corSol;
      if (x >= 22) return corUmb;
      if (x < 0) {
        const s = (x + 22) / 22;
        const k = s * s * (3 - 2 * s);
        return [
          corSol[0] + (corCen[0] - corSol[0]) * k,
          corSol[1] + (corCen[1] - corSol[1]) * k,
          corSol[2] + (corCen[2] - corSol[2]) * k,
        ];
      }
      const s = x / 22;
      const k = s * s * (3 - 2 * s);
      return [
        corCen[0] + (corUmb[0] - corCen[0]) * k,
        corCen[1] + (corUmb[1] - corCen[1]) * k,
        corCen[2] + (corUmb[2] - corCen[2]) * k,
      ];
    }

    function escreverCorTri(arr, off, x0, x1, x2) {
      const c0 = corPorX(x0);
      const c1 = corPorX(x1);
      const c2 = corPorX(x2);
      arr[off] = c0[0]; arr[off + 1] = c0[1]; arr[off + 2] = c0[2];
      arr[off + 3] = c1[0]; arr[off + 4] = c1[1]; arr[off + 5] = c1[2];
      arr[off + 6] = c2[0]; arr[off + 7] = c2[1]; arr[off + 8] = c2[2];
      return off + 9;
    }

    function atualizar(raio) {
      if (Math.abs(raio - raioAplicado) < 0.15) return;
      raioAplicado = raio;

      for (let i = 0; i < N_ANG; i++) {
        const ang = (i / N_ANG) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const wob = 1 + Math.sin(ang * 5 + 0.4) * 0.02 + Math.cos(ang * 9 - 0.6) * 0.012;
        const r = raio * wob;
        bx[i] = ca * r;
        bz[i] = sa * r;
        dirX[i] = ca;
        dirZ[i] = sa;
      }

      const f1 = Math.min(0.32, 24 / Math.max(46, raio));
      const f2 = 0.64;

      let oT = 0, oC = 0, oP = 0, oE = 0;
      for (let i = 0; i < N_ANG; i++) {
        const j = (i + 1) % N_ANG;
        const bx0 = bx[i], bz0 = bz[i];
        const bx1 = bx[j], bz1 = bz[j];

        const i0x = bx0 * f1, i0z = bz0 * f1;
        const i1x = bx1 * f1, i1z = bz1 * f1;
        const m0x = bx0 * f2, m0z = bz0 * f2;
        const m1x = bx1 * f2, m1z = bz1 * f2;

        // Anel 0: centro -> f1
        oT = escreverTri(arrTopo, oT, 0, 0, 0, i1x, 0, i1z, i0x, 0, i0z);
        oC = escreverCorTri(arrColTopo, oC, 0, i1x, i0x);
        // Anel 1: f1 -> f2
        oT = escreverTri(arrTopo, oT, i0x, 0, i0z, i1x, 0, i1z, m1x, 0, m1z);
        oC = escreverCorTri(arrColTopo, oC, i0x, i1x, m1x);
        oT = escreverTri(arrTopo, oT, i0x, 0, i0z, m1x, 0, m1z, m0x, 0, m0z);
        oC = escreverCorTri(arrColTopo, oC, i0x, m1x, m0x);
        // Anel 2: f2 -> borda
        oT = escreverTri(arrTopo, oT, m0x, 0, m0z, m1x, 0, m1z, bx1, 0, bz1);
        oC = escreverCorTri(arrColTopo, oC, m0x, m1x, bx1);
        oT = escreverTri(arrTopo, oT, m0x, 0, m0z, bx1, 0, bz1, bx0, 0, bz0);
        oC = escreverCorTri(arrColTopo, oC, m0x, bx1, bx0);

        const j0 = Math.sin(i * 2.7) * 0.18;
        const j1 = Math.sin(j * 2.7) * 0.18;
        const px0m = bx0 + dirX[i] * 2.4, pz0m = bz0 + dirZ[i] * 2.4;
        const px1m = bx1 + dirX[j] * 2.4, pz1m = bz1 + dirZ[j] * 2.4;
        const px0f = bx0 + dirX[i] * 6.0, pz0f = bz0 + dirZ[i] * 6.0;
        const px1f = bx1 + dirX[j] * 6.0, pz1f = bz1 + dirZ[j] * 6.0;

        oP = escreverTri(arrPen, oP, bx0, 0, bz0, bx1, 0, bz1, px1m, -0.82 + j1, pz1m);
        oP = escreverTri(arrPen, oP, bx0, 0, bz0, px1m, -0.82 + j1, pz1m, px0m, -0.82 + j0, pz0m);
        oP = escreverTri(arrPen, oP, px0m, -0.82 + j0, pz0m, px1m, -0.82 + j1, pz1m, px1f, -2.8, pz1f);
        oP = escreverTri(arrPen, oP, px0m, -0.82 + j0, pz0m, px1f, -2.8, pz1f, px0f, -2.8, pz0f);

        const eIn0x = bx0 + dirX[i] * 2.8, eIn0z = bz0 + dirZ[i] * 2.8;
        const eIn1x = bx1 + dirX[j] * 2.8, eIn1z = bz1 + dirZ[j] * 2.8;
        const eOut0x = bx0 + dirX[i] * 6.4, eOut0z = bz0 + dirZ[i] * 6.4;
        const eOut1x = bx1 + dirX[j] * 6.4, eOut1z = bz1 + dirZ[j] * 6.4;

        oE = escreverTri(arrEsp, oE, eIn0x, 0, eIn0z, eIn1x, 0, eIn1z, eOut1x, 0, eOut1z);
        oE = escreverTri(arrEsp, oE, eIn0x, 0, eIn0z, eOut1x, 0, eOut1z, eOut0x, 0, eOut0z);
      }

      for (let i = 0; i < trisTopo * 3; i++) {
        uvT[i * 2] = arrTopo[i * 3] / 2.6;
        uvT[i * 2 + 1] = arrTopo[i * 3 + 2] / 2.6;
      }
      for (let i = 0; i < trisPen * 3; i++) {
        uvP[i * 2] = (arrPen[i * 3] + arrPen[i * 3 + 2]) / 1.8;
        uvP[i * 2 + 1] = arrPen[i * 3 + 1] / 1.8;
      }

      geoTopo.computeVertexNormals();
      geoPen.computeVertexNormals();
      attrTopo.needsUpdate = true;
      attrColTopo.needsUpdate = true;
      attrPen.needsUpdate = true;
      attrEsp.needsUpdate = true;
      geoTopo.attributes.uv.needsUpdate = true;
      geoPen.attributes.uv.needsUpdate = true;
      geoTopo.computeBoundingSphere();
      geoPen.computeBoundingSphere();
      geoEsp.computeBoundingSphere();
    }

    return { meshTopo, meshPen, meshEsp, atualizar, getRaio: () => raioAplicado };
  }

  const ilhaUnicaMesh = criarIlhaContinuaUnica(matGramaUnica);
  const espumaCentral = ilhaUnicaMesh.meshEsp;

  // Calçadas da faixa cívica central (Prefeitura (0,0), Dungeon (0,-24), Coliseu (0,+24) e saída pros bairros)
  const calcadaCentralEW = meshPS1(new THREE.BoxGeometry(46, 0.06, 4.4), matCalcada, 1.5, { castShadow: false });
  calcadaCentralEW.position.set(0, 0.03, 0);
  const calcadaCentralNS = meshPS1(new THREE.BoxGeometry(4.2, 0.06, 56), matCalcada, 1.5, { castShadow: false });
  calcadaCentralNS.position.set(0, 0.03, 0);
  const pracaArenaSul = meshPS1(new THREE.CylinderGeometry(7.2, 7.6, 0.08, 12), matCalcada, 1.4, { castShadow: false });
  pracaArenaSul.position.set(0, 0.04, 24);
  grupo.add(calcadaCentralEW, calcadaCentralNS, pracaArenaSul);

  // =======================================================
  // 3. MURALHA DIVISÓRIA NO EIXO x = 0 (DESTRUTÍVEL NA GUERRA)
  //    Contorna Prefeitura (0,0), Dungeon (0,-24) e Coliseu PvP (0,+24)
  // =======================================================
  const blocosMuralha = [];
  const extensoesMuralha = [];

  function adicionarBlocoMuralha(x, z, w, h, d, rotY = 0, mat = matPedra, zAbsLimite = 0) {
    const m = meshPS1(new THREE.BoxGeometry(w, h, d), mat, 1.05);
    m.position.set(x, h / 2, z);
    m.rotation.y = rotY;
    grupo.add(m);
    const rec = {
      mesh: m,
      baseY: h / 2,
      zAbs: zAbsLimite,
      quedaRotX: (Math.random() - 0.5) * 1.4,
      quedaRotZ: (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.8),
      atraso: Math.random() * 0.45,
    };
    blocosMuralha.push(rec);
    return rec;
  }

  function criarMuralhaDivisoria() {
    // Portões de passagem cívica entre Prefeitura e Dungeon / Coliseu (x = 0, z = ±15)
    for (const sz of [-15, 15]) {
      adicionarBlocoMuralha(0, sz - 1.2, 1.1, 3.6, 1.8, 0, matPedra);
      adicionarBlocoMuralha(0, sz + 1.2, 1.1, 3.6, 1.8, 0, matPedra);
      adicionarBlocoMuralha(0, sz, 0.72, 3.0, 1.4, 0, matFerro);
      adicionarBlocoMuralha(0, sz, 1.35, 1.4, 5.2, 0, matPedraEscura);
    }

    // Muros contínuos Norte (z = -31..-180) e Sul (z = +32..+180) ao longo de x = 0
    for (const dir of [-1, 1]) {
      const zInicio = dir < 0 ? -31 : 32;
      for (let i = 0; i < 24; i++) {
        const zSeg = zInicio + dir * (i * 6.2 + 3.0);
        const zAbs = Math.abs(zSeg) + 3.0;
        adicionarBlocoMuralha(0, zSeg, 1.35, 3.9, 5.8, 0, matPedra, zAbs);
        adicionarBlocoMuralha(0, zSeg + dir * 2.2, 1.65, 1.1, 1.3, 0, matPedraClara, zAbs);
        if (i % 3 === 0) {
          // Pilares reforçados com lanternas da muralha
          const pilar = meshPS1(new THREE.BoxGeometry(2.1, 5.1, 2.1), matPedraEscura, 1.0);
          pilar.position.set(0, 2.55, zSeg);
          grupo.add(pilar);
          blocosMuralha.push({
            mesh: pilar,
            baseY: 2.55,
            zAbs,
            quedaRotX: (Math.random() - 0.5) * 1.1,
            quedaRotZ: (Math.random() > 0.5 ? 1 : -1) * 0.9,
            atraso: Math.random() * 0.35,
          });
        }
      }

      // Extensão longa para quando a ilha crescer além de 180m (até 100K)
      const extMesh = meshPS1(new THREE.BoxGeometry(1.6, 4.0, 1.0), matPedraEscura, 1.2);
      extMesh.position.set(0, 2.0, dir * 200);
      extMesh.visible = false;
      grupo.add(extMesh);
      const extRec = {
        mesh: extMesh,
        baseY: 2.0,
        zAbs: 0,
        quedaRotX: 0.3,
        quedaRotZ: dir * 0.8,
        atraso: 0.25,
      };
      blocosMuralha.push(extRec);
      extensoesMuralha.push({ dir, rec: extRec, zBase: 180 });
    }

    // Lanternas flanqueando os portões da Muralha em x = ±2.6, z = ±15
    for (const lx of [-2.6, 2.6]) {
      const matLuz = lx < 0 ? matLanterna : matCristal;
      for (const lz of [-15, 15]) {
        const poste = meshPS1(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 5), matFerro, 0.5);
        poste.position.set(lx, 1.25, lz);
        const lant = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.24), matLuz);
        lant.position.set(lx, 2.6, lz);
        grupo.add(poste, lant);
        posLanternas.push({ x: lx, y: 2.6, z: lz });
      }
    }
  }
  criarMuralhaDivisoria();

  function atualizarVisibilidadeMuralha(raioIlha) {
    const lim = Math.max(40, raioIlha - 2.5);
    for (const b of blocosMuralha) {
      if (b.zAbs > 0) b.mesh.visible = b.zAbs <= lim;
    }
    for (const ext of extensoesMuralha) {
      if (lim > ext.zBase + 4) {
        const comp = lim - ext.zBase;
        ext.rec.mesh.visible = true;
        ext.rec.mesh.scale.z = comp;
        ext.rec.mesh.position.z = ext.dir * (ext.zBase + comp * 0.5);
      } else {
        ext.rec.mesh.visible = false;
      }
    }
  }

  // =======================================================
  // 5. PALÁCIO / PREFEITURA MONUMENTAL (0, 0) + ENTRADA DUNGEON (0, -22)
  // =======================================================
  const pisoPref = meshPS1(new THREE.CylinderGeometry(5.6, 5.9, 0.22, 12), matCalcada, 1.2, { castShadow: false });
  pisoPref.position.y = 0.11;
  grupo.add(pisoPref);

  const pref = new THREE.Group();
  grupo.add(pref);

  const salao = meshPS1(new THREE.CylinderGeometry(3.1, 3.35, 3.4, 8), matPedraClara, 1.1);
  salao.position.y = 1.9;
  pref.add(salao);

  const cornija1 = meshPS1(new THREE.CylinderGeometry(3.45, 3.3, 0.35, 8), matPedraEscura, 0.9);
  cornija1.position.y = 3.7;
  pref.add(cornija1);

  for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const tx = Math.cos(ang) * 2.85;
    const tz = Math.sin(ang) * 2.85;
    const tCorpo = meshPS1(new THREE.CylinderGeometry(0.68, 0.78, 5.2, 6), matPedra, 0.85);
    tCorpo.position.set(tx, 2.7, tz);
    const tCone = meshPS1(new THREE.ConeGeometry(0.88, 1.65, 6), matPrefBandeira, 0.8);
    tCone.position.set(tx, 6.1, tz);
    pref.add(tCorpo, tCone);
  }

  const torreRelogio = meshPS1(new THREE.CylinderGeometry(1.75, 2.05, 4.4, 8), matPedra, 1.0);
  torreRelogio.position.y = 5.8;
  pref.add(torreRelogio);

  const relogioAro = meshPS1(new THREE.CylinderGeometry(0.85, 0.85, 0.18, 10), matPrefDetalhe, 0.5);
  relogioAro.rotation.x = Math.PI / 2;
  relogioAro.position.set(0, 6.1, 1.88);
  const relogioFundo = new THREE.Mesh(new THREE.CircleGeometry(0.68, 10), new THREE.MeshBasicMaterial({ color: 0x161224 }));
  relogioFundo.position.set(0, 6.1, 1.98);
  const ponteiro1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.04), matPrefDetalhe);
  ponteiro1.position.set(0, 6.26, 2.01);
  const ponteiro2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.04), matPrefDetalhe);
  ponteiro2.position.set(0.14, 6.1, 2.01);
  pref.add(relogioAro, relogioFundo, ponteiro1, ponteiro2);

  const prefTelhado = meshPS1(new THREE.ConeGeometry(2.35, 3.4, 8), matPrefBandeira, 1.0);
  prefTelhado.position.y = 9.7;
  pref.add(prefTelhado);

  const orbePref = meshPS1(new THREE.OctahedronGeometry(0.52, 0), matPrefDetalhe, 0.45);
  orbePref.position.y = 11.75;
  pref.add(orbePref);

  const escada1 = meshPS1(new THREE.BoxGeometry(2.6, 0.28, 1.4), matPedraClara, 0.8);
  escada1.position.set(0, 0.34, 3.4);
  const tapeteReal = meshPS1(new THREE.BoxGeometry(1.4, 0.08, 2.1), matPrefBandeira, 0.6);
  tapeteReal.position.set(0, 0.50, 3.55);
  const portalPref = meshPS1(new THREE.BoxGeometry(1.5, 2.3, 0.25), matMadeiraEscura, 0.6);
  portalPref.position.set(0, 1.65, 3.15);
  const vitral = new THREE.Mesh(new THREE.CircleGeometry(0.55, 8), matVitral);
  vitral.position.set(0, 3.05, 3.25);
  pref.add(escada1, tapeteReal, portalPref, vitral);

  registrarMarcador('prefeitura', 'PREFEITURA', new THREE.Vector3(0, 12.6, 0), 'prefeitura');

  const prefeitoNpc = criarPrefeito({ faccao: 'neutro' });
  prefeitoNpc.root.scale.setScalar(1.0);
  prefeitoNpc.root.position.set(0, 0.52, 3.85);
  pref.add(prefeitoNpc.root);

  const hitPrefeito = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 3.0, 2.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitPrefeito.position.set(0, 1.6, 3.85);
  hitPrefeito.userData = { tipoClick: 'prefeito' };
  pref.add(hitPrefeito);
  alvosClick.push(hitPrefeito);

  registrarMarcador('npc_prefeito', '@prefeito', new THREE.Vector3(0, 3.15, 3.85), 'prefeito');

  const posDungeon = { x: 0, y: 0, z: -24 };
  const entradaDungeon = criarEntradaDungeon();
  entradaDungeon.grupo.position.set(posDungeon.x, posDungeon.y, posDungeon.z);
  entradaDungeon.abrirPortao();
  grupo.add(entradaDungeon.grupo);
  alvosClick.push(entradaDungeon.hit);
  registrarMarcador('dungeon_lich', '⚔ DUNGEON · LICH', new THREE.Vector3(posDungeon.x, 6.4, posDungeon.z), 'dungeon');

  // =======================================================
  // 6. MARCOS DE CADA ILHA (PRAÇA/FOGUEIRA/FORJA, ESCOLA, FAZENDA, PORTO/FAROL, MINA)
  // =======================================================
  const chamas = [];
  const luzesFogo = [];
  const pasMoinho = [];
  const obrasColetivas = {};

  function criarPrazaEForjaIlha(faccao) {
    const isSol = faccao === 'solaris';
    const lado = isSol ? -1 : 1;
    const cx = lado * 13;
    const czPraca = -3.5;
    const matTelh = isSol ? matTelhadoSol : matTelhadoUmb;
    const matLuz = isSol ? matFogo : matCristal;

    // Praça Local na faixa cívica (±13, -3.5)
    const praca = meshPS1(new THREE.CylinderGeometry(3.6, 3.8, 0.08, 10), matCalcada, 1.3, { castShadow: false });
    praca.position.set(cx, 0.04, czPraca);
    grupo.add(praca);

    // Fogueira na Praça (±13, -3.5)
    const fogPedra = meshPS1(new THREE.CylinderGeometry(0.78, 0.92, 0.26, 8), matPedraEscura, 0.5);
    fogPedra.position.set(cx, 0.13, czPraca);
    const fogChama = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 6), matLuz);
    fogChama.position.set(cx, 0.76, czPraca);
    grupo.add(fogPedra, fogChama);
    chamas.push(fogChama);
    fogosEscola.push({ x: cx, y: 0.9, z: czPraca, sol: isSol });

    const luzPraca = new THREE.PointLight(isSol ? 0xff8828 : 0x44ffd8, 2.2, 18, 1.4);
    luzPraca.position.set(cx, 2.4, czPraca);
    grupo.add(luzPraca);
    luzesFogo.push(luzPraca);

    // Poço medieval ao lado da Praça
    const poco = new THREE.Group();
    poco.position.set(cx - lado * 2.2, 0, czPraca - 2.2);
    const pBase = meshPS1(new THREE.CylinderGeometry(0.62, 0.7, 0.68, 8), matPedra, 0.5);
    pBase.position.y = 0.34;
    const pAgua = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.05, 8), matAgua);
    pAgua.position.y = 0.52;
    const pE = meshPS1(new THREE.BoxGeometry(0.10, 1.35, 0.10), matMadeiraEscura, 0.4);
    pE.position.set(-0.52, 1.0, 0);
    const pD = pE.clone(); pD.position.x = 0.52;
    const pTel = criarTelhadoDuasAguas(1.30, 1.0, 0.55, matTelh, matMadeira, matMadeiraEscura);
    pTel.position.y = 1.65;
    poco.add(pBase, pAgua, pE, pD, pTel);
    grupo.add(poco);

    // Forja + Bigorna ao sul da avenida cívica (±13, +3.8)
    const fxForja = cx;
    const fzForja = 3.8;
    const forjaG = new THREE.Group();
    forjaG.position.set(fxForja, 0, fzForja);
    const fBase = meshPS1(new THREE.BoxGeometry(1.15, 0.72, 0.95), matPedraEscura, 0.55);
    fBase.position.y = 0.36;
    const fCapuz = meshPS1(new THREE.BoxGeometry(0.86, 0.82, 0.72), matPedra, 0.55);
    fCapuz.position.set(0, 1.13, 0.08);
    const fChamine = meshPS1(new THREE.CylinderGeometry(0.22, 0.32, 0.65, 5), matPedraEscura, 0.5);
    fChamine.position.set(0, 1.85, 0.12);
    const fBrasa = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.34), matFogo);
    fBrasa.position.set(0, 0.64, -0.34);
    const balde = meshPS1(new THREE.CylinderGeometry(0.22, 0.19, 0.42, 6), matMadeira, 0.4);
    balde.position.set(lado * 0.78, 0.21, -0.18);
    const baldeAgua = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 6), matAgua);
    baldeAgua.position.set(lado * 0.78, 0.41, -0.18);
    forjaG.add(fBase, fCapuz, fChamine, fBrasa, balde, baldeAgua);
    grupo.add(forjaG);

    const bxBigorna = fxForja - lado * 1.15;
    const bzBigorna = fzForja - 0.55;
    const bigornaG = new THREE.Group();
    bigornaG.position.set(bxBigorna, 0, bzBigorna);
    const bToco = meshPS1(new THREE.CylinderGeometry(0.25, 0.30, 0.50, 6), matMadeiraEscura, 0.45);
    bToco.position.y = 0.25;
    const bPe = meshPS1(new THREE.BoxGeometry(0.42, 0.14, 0.28), matFerro, 0.4);
    bPe.position.y = 0.57;
    const bTopo = meshPS1(new THREE.BoxGeometry(0.62, 0.18, 0.28), matFerro, 0.4);
    bTopo.position.y = 0.73;
    const bChifre = meshPS1(new THREE.ConeGeometry(0.10, 0.26, 4), matFerro, 0.35);
    bChifre.rotation.z = lado < 0 ? Math.PI / 2 : -Math.PI / 2;
    bChifre.position.set(lado < 0 ? -0.40 : 0.40, 0.74, 0);
    bigornaG.add(bToco, bPe, bTopo, bChifre);
    grupo.add(bigornaG);

    forjas[faccao] = {
      x: fxForja,
      z: fzForja,
      bigornaX: bxBigorna,
      bigornaY: 0.84,
      bigornaZ: bzBigorna,
    };

    // Postes ao longo da avenida cívica central
    for (const px of [9.5, 17.5]) {
      const poste = new THREE.Group();
      poste.position.set(lado * px, 0, 2.3);
      const haste = meshPS1(new THREE.CylinderGeometry(0.06, 0.09, 2.5, 5), matFerro, 0.5);
      haste.position.y = 1.25;
      const braco = meshPS1(new THREE.BoxGeometry(0.45, 0.07, 0.07), matFerro, 0.4);
      braco.position.set(0, 2.42, -0.18);
      const lant = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.28, 0.20), isSol ? matLanterna : matCristal);
      lant.position.set(0, 2.24, -0.34);
      poste.add(haste, braco, lant);
      posLanternas.push({ x: lado * px, y: 2.24, z: 2.3 - 0.34 });
      grupo.add(poste);
    }

    // Mina de Cristal/Ouro na faixa cívica norte (±13, -15)
    const mx = cx;
    const mz = -15.0;
    const minaG = new THREE.Group();
    minaG.position.set(mx, 0, mz);
    const r1 = meshPS1(new THREE.DodecahedronGeometry(0.95, 0), matPedraEscura, 0.7);
    r1.position.set(0, 0.42, 0);
    r1.scale.set(1.25, 0.75, 1.1);
    const r2 = meshPS1(new THREE.DodecahedronGeometry(0.65, 0), matPedra, 0.55);
    r2.position.set(lado * 0.65, 0.28, -0.45);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 5), matCristal);
    c1.position.set(-lado * 0.15, 0.92, 0.10);
    c1.rotation.set(0.18, 0.4, -lado * 0.22);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 5), matCristal);
    c2.position.set(lado * 0.35, 0.74, -0.22);
    c2.rotation.set(-0.24, 0.1, lado * 0.28);
    const o1 = meshPS1(new THREE.OctahedronGeometry(0.28, 0), matOuro, 0.35);
    o1.position.set(-lado * 0.48, 0.52, -0.28);
    minaG.add(r1, r2, c1, c2, o1);
    grupo.add(minaG);
    minas[faccao] = { x: mx, y: 0, z: mz };
  }

  criarPrazaEForjaIlha('solaris');
  criarPrazaEForjaIlha('umbra');

  // Escolas (±76, -15)
  function criarEscolaETreino(cx, cz, isSol) {
    const esc = new THREE.Group();
    esc.position.set(cx, 0, cz);
    grupo.add(esc);

    const patio = meshPS1(new THREE.CylinderGeometry(5.6, 5.9, 0.06, 10), matTerra, 1.3, { castShadow: false });
    patio.position.set(0, 0.03, 0);
    esc.add(patio);

    const base = meshPS1(new THREE.BoxGeometry(4.4, 2.4, 3.2), matPedraClara, 0.95);
    base.position.set(0, 1.2, -2.0);
    esc.add(base);

    const telh = criarTelhadoDuasAguas(4.4, 3.2, 1.65, isSol ? matTelhadoSol : matTelhadoUmb, matReboco, matMadeiraEscura);
    telh.position.set(0, 2.4, -2.0);
    esc.add(telh);

    const porta = meshPS1(new THREE.BoxGeometry(0.95, 1.55, 0.14), matMadeiraEscura, 0.55);
    porta.position.set(0, 0.78, -0.36);
    esc.add(porta);

    for (const jx of [-1.35, 1.35]) {
      const mold = meshPS1(new THREE.BoxGeometry(0.68, 0.72, 0.12), matMadeiraEscura, 0.45);
      mold.position.set(jx, 1.5, -0.37);
      const jan = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.14), matJanela);
      jan.position.set(jx, 1.5, -0.36);
      esc.add(mold, jan);
    }

    registrarMarcador(
      isSol ? 'escola_sol' : 'escola_umb',
      isSol ? 'ESCOLA SOLARIS' : 'ESCOLA UMBRA',
      new THREE.Vector3(cx, 4.7, cz - 2.0),
      isSol ? 'solaris' : 'umbra'
    );

    for (const bx of [-1.55, 1.55]) {
      const b = new THREE.Group();
      b.position.set(bx, 0, 1.35);
      const est = meshPS1(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 5), matMadeira, 0.35);
      est.position.y = 0.68;
      const br = meshPS1(new THREE.BoxGeometry(0.88, 0.09, 0.09), matMadeira, 0.35);
      br.position.y = 1.02;
      const sc = meshPS1(new THREE.CylinderGeometry(0.18, 0.16, 0.58, 6), matPalha, 0.35);
      sc.position.y = 0.96;
      b.add(est, br, sc);
      esc.add(b);
    }

    const pedraF = meshPS1(new THREE.CylinderGeometry(0.62, 0.72, 0.22, 7), matPedraEscura, 0.45);
    pedraF.position.set(0, 0.11, 1.4);
    esc.add(pedraF);
    const ch = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 5), isSol ? matFogo : matCristal);
    ch.position.set(0, 0.56, 1.4);
    esc.add(ch);
    chamas.push(ch);
    fogosEscola.push({ x: cx, y: 0.78, z: cz + 1.4, sol: isSol });

    const luz = new THREE.PointLight(isSol ? 0xff8828 : 0x44ffd8, 2.0, 16, 1.4);
    luz.position.set(cx, 2.0, cz + 1.4);
    grupo.add(luz);
    luzesFogo.push(luz);

    const hitEsc = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 4.4, 4.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitEsc.position.set(0, 2.0, -1.6);
    hitEsc.userData = { tipoClick: 'escola', faccao: isSol ? 'solaris' : 'umbra', x: cx, z: cz - 1.6 };
    esc.add(hitEsc);
    alvosClick.push(hitEsc);
  }
  criarEscolaETreino(-24, -10, true);
  criarEscolaETreino(24, -10, false);

  // Fazendas + Moinhos (±86, +16)
  function criarFazenda(fx, fz, lado) {
    const fzG = new THREE.Group();
    fzG.position.set(fx, 0, fz);
    grupo.add(fzG);

    const solo = meshPS1(new THREE.BoxGeometry(6.2, 0.1, 5.2), matMadeiraEscura, 0.9, { castShadow: false });
    solo.position.y = 0.05;
    fzG.add(solo);

    for (let rz = -1.9; rz <= 1.9; rz += 0.72) {
      const trigo = meshPS1(new THREE.BoxGeometry(5.4, 0.52, 0.38), matTrigo, 0.6);
      trigo.position.set(0, 0.31, rz);
      fzG.add(trigo);
    }

    const moinho = new THREE.Group();
    moinho.position.set(lado * 4.2, 0, -1.6);
    const mTorre = meshPS1(new THREE.CylinderGeometry(0.8, 1.25, 4.0, 6), matReboco, 0.9);
    mTorre.position.y = 2.0;
    const mTopo = meshPS1(new THREE.ConeGeometry(1.05, 1.05, 6), matTelhadoEscola, 0.8);
    mTopo.position.y = 4.5;
    const eixo = new THREE.Group();
    eixo.position.set(0, 3.5, 0.88);
    for (let i = 0; i < 4; i++) {
      const pa = meshPS1(new THREE.BoxGeometry(0.28, 1.8, 0.06), matPalha, 0.45);
      pa.position.y = 0.9;
      const br = new THREE.Group();
      br.rotation.z = (i * Math.PI) / 2;
      br.add(pa);
      eixo.add(br);
    }
    moinho.add(mTorre, mTopo, eixo);
    fzG.add(moinho);
    pasMoinho.push(eixo);

    registrarMarcador(lado < 0 ? 'faz_sol' : 'faz_umb', 'FAZENDA', new THREE.Vector3(fx, 3.8, fz), 'fazenda');

    const hitFaz = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 3.6, 6.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitFaz.position.set(0, 1.5, 0);
    hitFaz.userData = { tipoClick: 'fazenda', faccao: lado < 0 ? 'solaris' : 'umbra', x: fx, z: fz };
    fzG.add(hitFaz);
    alvosClick.push(hitFaz);
  }
  criarFazenda(-28, 12, -1);
  criarFazenda(28, 12, 1);

  // Píer/Porto + Farol (Obra Coletiva) em (±28, +32)
  function criarPortoEFarol(faccao) {
    const isSol = faccao === 'solaris';
    const lado = isSol ? -1 : 1;
    const pxPorto = lado * 28;
    const pzPorto = 32;
    const farolX = pxPorto - lado * 5.2;
    const farolZ = pzPorto - 3.5;

    // Cais de pedra + bacia do porto + píer de madeira dentro da reserva
    const pier = new THREE.Group();
    pier.position.set(pxPorto, 0, pzPorto);
    grupo.add(pier);

    const cais = meshPS1(new THREE.BoxGeometry(9.6, 0.24, 5.8), matCalcada, 1.3, { castShadow: false });
    cais.position.set(0, 0.12, -1.8);
    pier.add(cais);

    const espelhoAgua = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 6.4), matAgua);
    espelhoAgua.position.set(lado * 0.4, 0.04, 3.2);
    pier.add(espelhoAgua);

    // Muretas laterais do cais (mantendo canal sul aberto para os navios em z = +38..+72)
    for (const sx of [-3.9, 3.9]) {
      const bordaLat = meshPS1(new THREE.BoxGeometry(0.6, 0.36, 6.4), matPedraEscura, 0.9);
      bordaLat.position.set(lado * 0.4 + sx, 0.18, 3.2);
      pier.add(bordaLat);
    }

    for (let i = 0; i < 6; i++) {
      const pz = 0.6 + i * 0.95;
      const prancha = meshPS1(new THREE.BoxGeometry(2.6, 0.14, 0.82), i % 2 === 0 ? matMadeira : matMadeiraEscura, 0.5);
      prancha.position.set(lado * 1.4, 0.22, pz);
      pier.add(prancha);
    }

    for (const pz of [1.0, 3.2, 5.2]) {
      for (const sx of [-1.2, 1.2]) {
        const estaca = meshPS1(new THREE.CylinderGeometry(0.11, 0.14, 0.95, 6), matMadeiraEscura, 0.45);
        estaca.position.set(lado * 1.4 + sx, 0.28, pz);
        pier.add(estaca);
      }
    }

    const caixote = meshPS1(new THREE.BoxGeometry(0.68, 0.62, 0.68), matMadeira, 0.4);
    caixote.position.set(lado * 0.7, 0.56, 4.6);
    caixote.rotation.y = 0.35;
    const posteP = meshPS1(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 5), matMadeiraEscura, 0.45);
    posteP.position.set(lado * 2.4, 1.15, 5.2);
    const lantP = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), isSol ? matLanterna : matCristal);
    lantP.position.set(lado * 2.4, 2.1, 5.2);
    pier.add(caixote, posteP, lantP);
    posLanternas.push({ x: pxPorto + lado * 2.4, y: 2.1, z: pzPorto + 5.2 });

    // Monumento do Farol (Obra Coletiva)
    const root = new THREE.Group();
    root.position.set(farolX, 0, farolZ);
    grupo.add(root);

    const visual = new THREE.Group();
    root.add(visual);

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 6.8, 3.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 3.2;
    hitbox.userData = {
      tipoClick: 'obra',
      faccao,
      x: farolX,
      z: farolZ,
      nome: isSol ? 'Farol Solar do Porto' : 'Farol Umbral do Porto',
    };
    root.add(hitbox);
    alvosClick.push(hitbox);

    const marcador = registrarMarcador(
      `obra_${faccao}`,
      '🏗 FAROL · 20/100',
      new THREE.Vector3(farolX, 4.4, farolZ),
      isSol ? 'obra_sol' : 'obra_umb'
    );

    const obra = {
      faccao,
      x: farolX,
      z: farolZ,
      nome: hitbox.userData.nome,
      root,
      visual,
      marcador,
      estagio: -1,
      progresso: isSol ? 20 : 15,
      meta: 100,
      farolTopo: null,
      auraTopo: null,
      animPop: 0,
    };

    function reconstruirEstagio(estagio) {
      while (visual.children.length > 0) visual.remove(visual.children[0]);
      obra.farolTopo = null;
      obra.auraTopo = null;
      obra.estagio = estagio;

      const matTelh = isSol ? matTelhadoSol : matTelhadoUmb;
      const matLuz = isSol ? matLanterna : matCristal;

      const basePedra = meshPS1(new THREE.CylinderGeometry(1.95, 2.2, 0.45, 8), matPedraEscura, 0.9);
      basePedra.position.y = 0.22;
      visual.add(basePedra);

      if (estagio === 0) {
        const fund = meshPS1(new THREE.CylinderGeometry(1.35, 1.5, 0.75, 8), matPedra, 0.8);
        fund.position.y = 0.82;
        visual.add(fund);
        for (const ang of [0.4, 2.0, 3.6, 5.2]) {
          const px = Math.cos(ang) * 1.65;
          const pz = Math.sin(ang) * 1.65;
          const poste = meshPS1(new THREE.CylinderGeometry(0.08, 0.09, 2.5, 5), matMadeiraEscura, 0.45);
          poste.position.set(px, 1.45, pz);
          visual.add(poste);
        }
        const tabua1 = meshPS1(new THREE.BoxGeometry(2.7, 0.12, 0.35), matMadeira, 0.5);
        tabua1.position.set(0, 1.85, 1.42);
        const tabua2 = tabua1.clone();
        tabua2.position.set(0, 1.85, -1.42);
        const caix1 = meshPS1(new THREE.BoxGeometry(0.72, 0.66, 0.72), matMadeira, 0.4);
        caix1.position.set(-1.35, 0.76, 1.15);
        caix1.rotation.y = 0.35;
        visual.add(tabua1, tabua2, caix1);
      } else if (estagio === 1) {
        const corpo = meshPS1(new THREE.CylinderGeometry(1.15, 1.45, 3.1, 8), matPedraClara, 0.9);
        corpo.position.y = 1.98;
        const faixa = meshPS1(new THREE.CylinderGeometry(1.22, 1.28, 0.4, 8), matTelh, 0.6);
        faixa.position.y = 2.6;
        visual.add(corpo, faixa);
        for (const ang of [0.3, 1.9, 3.5, 5.1]) {
          const px = Math.cos(ang) * 1.55;
          const pz = Math.sin(ang) * 1.55;
          const poste = meshPS1(new THREE.CylinderGeometry(0.08, 0.09, 4.1, 5), matMadeiraEscura, 0.45);
          poste.position.set(px, 2.25, pz);
          visual.add(poste);
        }
      } else {
        const corpo = meshPS1(new THREE.CylinderGeometry(1.05, 1.5, 4.4, 8), matPedraClara, 0.9);
        corpo.position.y = 2.62;
        const cinta = meshPS1(new THREE.CylinderGeometry(1.24, 1.32, 0.42, 8), matTelh, 0.6);
        cinta.position.y = 3.2;
        const sacada = meshPS1(new THREE.CylinderGeometry(1.42, 1.18, 0.36, 8), matPedraEscura, 0.65);
        sacada.position.y = 4.92;
        const cupula = meshPS1(new THREE.ConeGeometry(1.35, 1.35, 8), matTelh, 0.75);
        cupula.position.y = 6.75;
        const pinaculo = meshPS1(new THREE.OctahedronGeometry(0.28, 0), matOuro, 0.35);
        pinaculo.position.y = 7.55;
        const porta = meshPS1(new THREE.BoxGeometry(0.68, 1.25, 0.2), matMadeiraEscura, 0.5);
        porta.position.set(0, 1.05, 1.38);

        const farolTopo = new THREE.Group();
        farolTopo.position.y = 5.62;
        const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), matLuz);
        const anel = meshPS1(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 8), matOuro, 0.4);
        anel.position.y = -0.35;
        farolTopo.add(cristal, anel);

        const auraTopo = new THREE.Mesh(
          new THREE.SphereGeometry(1.05, 8, 6),
          new THREE.MeshBasicMaterial({
            color: isSol ? 0xffbe48 : 0x55ffe0,
            transparent: true,
            opacity: 0.24,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        auraTopo.position.y = 5.62;

        visual.add(corpo, cinta, sacada, cupula, pinaculo, porta, farolTopo, auraTopo);
        obra.farolTopo = farolTopo;
        obra.auraTopo = auraTopo;
      }
    }

    obra.reconstruirEstagio = reconstruirEstagio;
    reconstruirEstagio(0);
    obrasColetivas[faccao] = obra;
  }

  criarPortoEFarol('solaris');
  criarPortoEFarol('umbra');

  function atualizarObra(faccao, progresso, meta = 100) {
    const obra = obrasColetivas[faccao === 'umbra' ? 'umbra' : 'solaris'];
    if (!obra) return;
    const m = Math.max(1, Number(meta) || 100);
    const p = Math.max(0, Number(progresso) || 0);
    obra.progresso = p;
    obra.meta = m;
    const pct = p / m;
    const novoEstagio = pct >= 1 ? 2 : (pct >= 0.5 ? 1 : 0);
    if (novoEstagio !== obra.estagio) {
      obra.reconstruirEstagio(novoEstagio);
      obra.animPop = 1.0;
    }
    const pronto = p >= m;
    obra.marcador.texto = pronto ? '✨ FAROL PRONTO' : `🏗 FAROL · ${Math.min(m, Math.round(p))}/${m}`;
    obra.marcador.pos.set(obra.x, novoEstagio === 2 ? 8.2 : (novoEstagio === 1 ? 5.2 : 3.4), obra.z);
  }

  function animarContribuicaoObra(faccao) {
    const obra = obrasColetivas[faccao === 'umbra' ? 'umbra' : 'solaris'];
    if (!obra) return;
    obra.animPop = 1.0;
    const isSol = obra.faccao === 'solaris';
    if (vfx) {
      vfx.construcao({ x: obra.x, z: obra.z });
      vfx.emitir(38, {
        x: obra.x,
        y: obra.estagio === 2 ? 5.2 : 2.1,
        z: obra.z,
        esfera: [0.6, 1.8],
        velY: [2.2, 5.2],
        vida: [0.55, 1.15],
        tam: [0.1, 0.2],
        tamFim: 0.0,
        cor: isSol ? 0xffd258 : 0x55ffe0,
        corFim: 0xffffff,
        intensidade: 2.6,
        gravidade: 5.5,
      });
    }
  }

  // Decoração leve na faixa cívica livre (pedras e arbustos)
  let seed = 77;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  for (let i = 0; i < 20; i++) {
    const lado = i % 2 === 0 ? -1 : 1;
    const x = lado * (8 + r() * 8);
    const z = (r() > 0.5 ? 1 : -1) * (8 + r() * 14);
    if (Math.abs(x) > 10 && Math.abs(z) < 7) continue;
    const ehPedra = i % 2 === 0;
    const deco = meshPS1(
      new THREE.DodecahedronGeometry(0.42 + r() * 0.28, 0),
      ehPedra ? matPedra : matArbusto,
      0.5
    );
    deco.position.set(x, 0.22, z);
    deco.scale.y = 0.65;
    grupo.add(deco);
  }

  function criarArvorePinheiro(x, z, esc) {
    const a = new THREE.Group();
    a.position.set(x, 0, z);
    a.scale.setScalar(esc);
    const tr = meshPS1(new THREE.CylinderGeometry(0.18, 0.28, 1.5, 5), matMadeiraEscura, 0.55);
    tr.position.y = 0.75;
    const matF = r() > 0.5 ? matFolha1 : matFolha2;
    const c1 = meshPS1(new THREE.ConeGeometry(1.35, 2.2, 6), matF, 0.9);
    c1.position.y = 2.25;
    const c2 = meshPS1(new THREE.ConeGeometry(1.0, 1.85, 6), matF, 0.9);
    c2.position.y = 3.5;
    a.add(tr, c1, c2);
    grupo.add(a);
    return { group: a, x, y: 0, z, sway: 0, swayDirX: 0, swayDirZ: 0 };
  }

  // Árvores dedicadas para lenhadores na faixa cívica de cada facção
  for (const faccao of ['solaris', 'umbra']) {
    const lado = faccao === 'solaris' ? -1 : 1;
    const extras = [
      [lado * 13.0, 12.0],
      [lado * 15.2, 13.8],
      [lado * 12.2, 15.5],
    ];
    for (const [ex, ez] of extras) {
      arvoresLenhador[faccao].push(criarArvorePinheiro(ex, ez, 1.15));
    }
  }

  // =======================================================
  // 7. ENGINE DE CHUNKS 32×32m + VAGUINHAS + COMPATIBILIDADE DE LOTES
  // =======================================================
  const chunksCidade = criarChunksCidade(grupo);
  const infra = criarInfraestruturaReinos(grupo, null);
  let infoInfraAtual = infra.atualizarNiveis(0, 0);

  let popSolaris = 0;
  let popUmbra = 0;
  let raioAlvoSol = layout.raioIlhaParaPop('solaris', 0, VAGAS_PADRAO);
  let raioAlvoUmb = layout.raioIlhaParaPop('umbra', 0, VAGAS_PADRAO);
  let raioAtualSol = raioAlvoSol;
  let raioAtualUmb = raioAlvoUmb;
  let raioIlhaAtual = Math.max(raioAtualSol, raioAtualUmb);

  ilhaUnicaMesh.atualizar(raioIlhaAtual);
  atualizarVisibilidadeMuralha(raioIlhaAtual);

  const combateMundo = criarSistemaCombateMundo(grupo, null, registrarMarcador, registrarAlvoClick);
  combateMundo.setRaiosIlha(raioIlhaAtual, raioIlhaAtual);

  const beaconGrupo = new THREE.Group();
  beaconGrupo.visible = false;
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  const beaconFeixe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 10.5, 8, 1, true), beaconMat);
  beaconFeixe.position.y = 5.25;
  beaconGrupo.add(beaconFeixe);
  grupo.add(beaconGrupo);

  const tutorialBeacon = new THREE.Group();
  tutorialBeacon.visible = false;
  const tutFeixeMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tutFeixe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.72, 14.0, 10, 1, true), tutFeixeMat);
  tutFeixe.position.y = 7.0;
  const tutAnelMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tutAnel = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.45, 24), tutAnelMat);
  tutAnel.rotation.x = -Math.PI / 2;
  tutAnel.position.y = 0.09;
  tutorialBeacon.add(tutFeixe, tutAnel);
  grupo.add(tutorialBeacon);

  function setBeaconTutorial(x, z, corHex = 0xffd258) {
    if (x === null || x === undefined || x === false) {
      tutorialBeacon.visible = false;
      return;
    }
    tutorialBeacon.visible = true;
    tutorialBeacon.position.set(x, 0, z);
    tutFeixeMat.color.setHex(corHex);
    tutAnelMat.color.setHex(corHex);
  }

  // Marcadores HTML dinâmicos para as 12 vaguinhas da fronteira de cada facção
  const marcadoresVagasPool = { solaris: [], umbra: [] };
  for (const faccao of ['solaris', 'umbra']) {
    for (let i = 0; i < VAGAS_PADRAO; i++) {
      const m = registrarMarcador(`vaga_${faccao}_${i}`, '', new THREE.Vector3(0, 1.35, 0), 'vaga');
      m.ativo = false;
      marcadoresVagasPool[faccao].push(m);
    }
  }

  function atualizarMarcadoresVagas() {
    for (const faccao of ['solaris', 'umbra']) {
      const vagas = chunksCidade.obterVagas(faccao);
      const pool = marcadoresVagasPool[faccao];
      for (let i = 0; i < pool.length; i++) {
        const m = pool[i];
        const v = vagas[i];
        if (v) {
          m.ativo = true;
          m.texto = `VAGA #${v.lotIdx + 1}`;
          m.pos.set(v.x, 1.35, v.z);
        } else {
          m.ativo = false;
        }
      }
    }
  }
  atualizarMarcadoresVagas();

  const marcadorJogador = registrarMarcador('jogador', '@yngxan', new THREE.Vector3(0, 5, 0), 'jogador');
  marcadorJogador.ativo = false;

  let bairroAtual = 1;
  let jogadorInfo = null; // { arroba, faccao, loteLocal, lotIdx, nivelCasa }
  let loteJogadorAtual = null;

  // Lista de compatibilidade (primeiros 24 lotes por lado) para o Passo 3 migrar o main.js
  const lotes = [];
  for (const faccao of ['solaris', 'umbra']) {
    const ladoObj = faccao === 'umbra' ? layout.umbra : layout.solaris;
    for (let i = 0; i < 24; i++) {
      lotes.push({
        id: `${faccao}_${i}`,
        faccao,
        loteLocal: i,
        lotIdx: i,
        bairro: 1,
        numeroGlobal: i + 1,
        x: ladoObj.posX[i],
        z: ladoObj.posZ[i],
        rotY: ladoObj.rotY[i],
        ocupado: false,
        dono: null,
        ehJogador: false,
        nivelCasa: 0,
      });
    }
  }

  function obterPosicaoLote(faccao, lotIdx) {
    const f = faccao === 'umbra' ? 'umbra' : 'solaris';
    const ladoObj = f === 'umbra' ? layout.umbra : layout.solaris;
    const idx = Math.max(0, Math.min(ladoObj.totalSlots - 1, Math.trunc(Number(lotIdx) || 0)));
    const x = ladoObj.posX[idx];
    const z = ladoObj.posZ[idx];
    const rotY = ladoObj.rotY[idx];
    const portaZ = z + (Math.cos(rotY) >= 0 ? 1.8 : -1.8);
    return {
      faccao: f,
      lotIdx: idx,
      x,
      z,
      rotY,
      nivelVisual: ladoObj.nivelVisual[idx],
      portaZ,
    };
  }

  function sincronizarLotesCompatibilidade() {
    for (const l of lotes) {
      const pop = l.faccao === 'umbra' ? popUmbra : popSolaris;
      const ehJog = !!(jogadorInfo && jogadorInfo.faccao === l.faccao && jogadorInfo.lotIdx === l.lotIdx);
      l.ehJogador = ehJog;
      if (ehJog) {
        l.ocupado = true;
        l.dono = jogadorInfo.arroba;
        l.nivelCasa = jogadorInfo.nivelCasa || 1;
      } else if (l.lotIdx < pop) {
        const d = layout.dadosMoradorDeterministico(l.faccao, l.lotIdx);
        l.ocupado = true;
        l.dono = d.arroba;
        l.nivelCasa = d.nivelCasa;
      } else {
        l.ocupado = false;
        l.dono = null;
        l.nivelCasa = 0;
      }
    }
  }

  function buscarCasaEmPonto(x, z) {
    const res = layout.buscarLoteEmXZ(x, z, popSolaris, popUmbra, VAGAS_PADRAO);
    if (res) {
      const ehJog = !!(jogadorInfo && jogadorInfo.faccao === res.faccao && jogadorInfo.lotIdx === res.lotIdx);
      const ocupado = res.ocupado || ehJog;
      const det = layout.dadosMoradorDeterministico(res.faccao, res.lotIdx);
      return {
        ...res,
        ocupado,
        ehJogador: ehJog,
        dono: ehJog ? jogadorInfo.arroba : (ocupado ? det.arroba : null),
        nivel: ehJog ? (jogadorInfo.nivel || 1) : (ocupado ? det.nivel : 0),
        classe: ehJog ? (jogadorInfo.classe || 'mago') : (ocupado ? det.classe : null),
        nivelCasa: ehJog ? (jogadorInfo.nivelCasa || 1) : (ocupado ? res.nivelVisual : 0),
        loteLocal: res.lotIdx,
        numeroGlobal: res.lotIdx + 1,
        bairro: 1,
      };
    }

    if (jogadorInfo) {
      const pJog = obterPosicaoLote(jogadorInfo.faccao, jogadorInfo.lotIdx);
      if (Math.abs(x - pJog.x) <= 1.85 && Math.abs(z - pJog.z) <= 1.75) {
        return {
          faccao: pJog.faccao,
          lotIdx: pJog.lotIdx,
          ocupado: true,
          ehJogador: true,
          x: pJog.x,
          z: pJog.z,
          rotY: pJog.rotY,
          nivelVisual: pJog.nivelVisual,
          dono: jogadorInfo.arroba,
          nivel: jogadorInfo.nivel || 1,
          classe: jogadorInfo.classe || 'mago',
          nivelCasa: jogadorInfo.nivelCasa || 1,
          loteLocal: pJog.lotIdx,
          numeroGlobal: pJog.lotIdx + 1,
          bairro: 1,
        };
      }
    }
    return null;
  }

  let beaconJogadorOculto = false;

  function atualizarBeaconJogador() {
    if (loteJogadorAtual && jogadorInfo) {
      beaconGrupo.visible = !beaconJogadorOculto;
      beaconGrupo.position.set(loteJogadorAtual.x, 0, loteJogadorAtual.z);
      beaconMat.color.setHex(jogadorInfo.faccao === 'solaris' ? 0xffc844 : 0x55ffe0);

      marcadorJogador.ativo = true;
      marcadorJogador.texto = `${jogadorInfo.arroba} · CASA #${loteJogadorAtual.lotIdx + 1}`;
      marcadorJogador.estilo = jogadorInfo.faccao === 'solaris' ? 'jogador_sol' : 'jogador_umb';
      const nv = loteJogadorAtual.nivelCasa || 1;
      marcadorJogador.pos.set(loteJogadorAtual.x, nv === 3 ? 7.4 : (nv === 2 ? 5.2 : 4.2), loteJogadorAtual.z);
    } else {
      beaconGrupo.visible = false;
      marcadorJogador.ativo = false;
    }
  }

  function setBeaconJogadorOculto(ocultar) {
    beaconJogadorOculto = !!ocultar;
    atualizarBeaconJogador();
  }

  function garantirMoradorNoMapa(moradorEstado) {
    if (!moradorEstado) return null;
    const faccao = moradorEstado.faccao === 'umbra' ? 'umbra' : 'solaris';
    const total = layout.MAX_LOTES_LADO;
    const idxBruto = Number(moradorEstado.lotIdx ?? moradorEstado.loteLocal ?? 0) || 0;
    const lotIdx = ((Math.trunc(idxBruto) % total) + total) % total;
    const nv = Math.max(1, Math.min(3, Math.trunc(Number(moradorEstado.nivelCasa) || 1)));

    jogadorInfo = {
      arroba: moradorEstado.arroba || '@morador',
      faccao,
      loteLocal: lotIdx,
      lotIdx,
      nivelCasa: nv,
      nivel: Math.max(1, Math.trunc(Number(moradorEstado.nivel) || 1)),
      classe: moradorEstado.classe === 'guerreiro' ? 'guerreiro' : 'mago',
    };

    chunksCidade.definirJogador(faccao, lotIdx, nv);
    const pos = obterPosicaoLote(faccao, lotIdx);
    loteJogadorAtual = {
      id: `${faccao}_${lotIdx}`,
      faccao,
      loteLocal: lotIdx,
      lotIdx,
      bairro: 1,
      numeroGlobal: lotIdx + 1,
      x: pos.x,
      z: pos.z,
      rotY: pos.rotY,
      ocupado: true,
      dono: jogadorInfo.arroba,
      ehJogador: true,
      nivelCasa: nv,
    };

    atualizarBeaconJogador();
    atualizarMarcadoresVagas();
    sincronizarLotesCompatibilidade();
    return loteJogadorAtual;
  }

  function setBairroAtual(numBairro) {
    const n = Math.trunc(Number(numBairro));
    bairroAtual = Number.isFinite(n) && n >= 1 ? n : 1;
    return bairroAtual;
  }

  function getBairroAtual() {
    return bairroAtual;
  }

  function focarJogador(arroba, faccao, loteLocal, nivelCasa = 1, animar = true) {
    const lote = garantirMoradorNoMapa({
      arroba,
      faccao,
      loteLocal,
      nivelCasa,
    });

    if (animar && vfx && lote) {
      vfx.construcao({ x: lote.x, z: lote.z });
      aoEvento('construcao', { x: lote.x, y: 1.0, z: lote.z });
    }
    return { x: lote.x, z: lote.z, lote };
  }

  const _rayPlanoTmp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const _rayPtTmp = new THREE.Vector3();

  function selecionarPorRay(raycaster) {
    // 1. Marcos especiais primeiro (Prefeito, Dungeon, Escola, Fazenda, Farol/Obra, boneco/online)
    const hits = raycaster.intersectObjects(alvosClick, false);
    if (hits.length > 0) {
      const hitStatic = hits[0];
      return { ...hitStatic.object.userData, ponto: hitStatic.point.clone() };
    }

    // 2. Busca O(1) em qualquer uma das 100.000 casas (plano das casas y=1.1 + chão y=0.0 pra vagas)
    for (const hY of [1.1, 0.0]) {
      _rayPlanoTmp.constant = -hY;
      if (!raycaster.ray.intersectPlane(_rayPlanoTmp, _rayPtTmp)) continue;

      const casa = buscarCasaEmPonto(_rayPtTmp.x, _rayPtTmp.z);
      if (!casa) continue;
      if (hY > 0 && !casa.ocupado) continue;

      return {
        tipoClick: 'lote',
        lote: casa,
        ponto: _rayPtTmp.clone(),
      };
    }

    return null;
  }

  // =======================================================
  // 8. CÉU 3D REAL (~1400m) & LUZ/SOMBRA MÓVEL (SNAP 2m)
  // =======================================================
  const solGrupo = new THREE.Group();
  const solCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe896, transparent: true, fog: false });
  const solCore = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 1), solCoreMat);
  const solHaloInMat = new THREE.MeshBasicMaterial({
    color: 0xffd260,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const solHaloIn = new THREE.Mesh(new THREE.SphereGeometry(6.6, 10, 8), solHaloInMat);
  const solHaloOutMat = new THREE.MeshBasicMaterial({
    color: 0xffa838,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const solHaloOut = new THREE.Mesh(new THREE.SphereGeometry(9.6, 10, 8), solHaloOutMat);
  solGrupo.add(solCore, solHaloIn, solHaloOut);
  solGrupo.scale.setScalar(10.6);
  grupo.add(solGrupo);

  const luaGrupo = new THREE.Group();
  const luaCoreMat = new THREE.MeshBasicMaterial({ color: 0xdceaff, transparent: true, fog: false });
  const luaCore = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), luaCoreMat);
  const luaAuraInMat = new THREE.MeshBasicMaterial({
    color: 0x82b2ff,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const luaAuraIn = new THREE.Mesh(new THREE.SphereGeometry(5.2, 10, 8), luaAuraInMat);
  const luaAuraOutMat = new THREE.MeshBasicMaterial({
    color: 0x5c8eff,
    transparent: true,
    opacity: 0.10,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const luaAuraOut = new THREE.Mesh(new THREE.SphereGeometry(7.6, 10, 8), luaAuraOutMat);
  luaGrupo.add(luaCore, luaAuraIn, luaAuraOut);
  luaGrupo.scale.setScalar(10.6);
  luaGrupo.visible = false;
  grupo.add(luaGrupo);

  function criarTexEstrelaPixel() {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 1, 2, 6);
    ctx.fillRect(1, 3, 6, 2);
    ctx.fillRect(2, 2, 4, 4);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }
  const texEstrelaPixel = criarTexEstrelaPixel();
  const estrelasGrupo = new THREE.Group();
  const camadasEstrelas = [];
  let starSeed = 1337;
  const sr = () => ((starSeed = (starSeed * 16807) % 2147483647) / 2147483647);
  const coresEstrelas = [
    new THREE.Color(0xdce6ff),
    new THREE.Color(0xaee8ff),
    new THREE.Color(0xffe8b5),
  ];
  for (let camada = 0; camada < 2; camada++) {
    const qtd = 150;
    const posE = new Float32Array(qtd * 3);
    const corE = new Float32Array(qtd * 3);
    for (let i = 0; i < qtd; i++) {
      const theta = sr() * Math.PI * 2;
      const phi = Math.acos(0.08 + sr() * 0.90);
      const rad = 1320 + sr() * 180;
      posE[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      posE[i * 3 + 1] = Math.cos(phi) * rad;
      posE[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
      const col = coresEstrelas[(i + camada) % coresEstrelas.length];
      corE[i * 3] = col.r;
      corE[i * 3 + 1] = col.g;
      corE[i * 3 + 2] = col.b;
    }
    const geoE = new THREE.BufferGeometry();
    geoE.setAttribute('position', new THREE.BufferAttribute(posE, 3));
    geoE.setAttribute('color', new THREE.BufferAttribute(corE, 3));
    const matE = new THREE.PointsMaterial({
      size: camada === 0 ? 9.5 : 6.8,
      sizeAttenuation: true,
      map: texEstrelaPixel,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      depthWrite: false,
      fog: false,
      alphaTest: 0.05,
    });
    const pts = new THREE.Points(geoE, matE);
    estrelasGrupo.add(pts);
    camadasEstrelas.push({ mat: matE, fase: camada * 1.9, vel: 2.1 + camada * 0.9 });
  }
  estrelasGrupo.visible = false;
  grupo.add(estrelasGrupo);

  const luzSolDia = new THREE.DirectionalLight(0xfff2d8, 2.55);
  luzSolDia.position.set(22, 34, 18);
  luzSolDia.castShadow = true;
  luzSolDia.shadow.mapSize.set(2048, 2048);
  luzSolDia.shadow.camera.near = 2;
  luzSolDia.shadow.camera.far = 110;
  const sCam = 40;
  luzSolDia.shadow.camera.left = -sCam;
  luzSolDia.shadow.camera.right = sCam;
  luzSolDia.shadow.camera.top = sCam;
  luzSolDia.shadow.camera.bottom = -sCam;
  luzSolDia.shadow.bias = -0.0007;
  grupo.add(luzSolDia, luzSolDia.target);

  const luzBounce = new THREE.DirectionalLight(0x88bcff, 0.78);
  luzBounce.position.set(-20, 14, -18);
  grupo.add(luzBounce);

  const luzLuaNoite = new THREE.DirectionalLight(0x88a8ff, 0.0);
  luzLuaNoite.position.set(-16, 26, -16);
  luzLuaNoite.castShadow = true;
  luzLuaNoite.shadow.mapSize.set(1024, 1024);
  luzLuaNoite.shadow.camera.near = 2;
  luzLuaNoite.shadow.camera.far = 110;
  luzLuaNoite.shadow.camera.left = -sCam;
  luzLuaNoite.shadow.camera.right = sCam;
  luzLuaNoite.shadow.camera.top = sCam;
  luzLuaNoite.shadow.camera.bottom = -sCam;
  luzLuaNoite.shadow.bias = -0.001;
  grupo.add(luzLuaNoite, luzLuaNoite.target);

  // =======================================================
  // 9. PERSONAGENS (20 NPCs + JOGADOR + ONLINE) & ROTINA NAS 3 ILHAS
  // =======================================================
  const FASES_ROTINA = ['manha', 'tarde', 'noite'];
  const DURACAO_FASE_S = 18;
  const TRABALHOS_NPC = ['lenhador', 'ferreiro', 'mineiro', 'fazendeiro', 'construtor'];
  const ICONES_TRABALHO = {
    lenhador: '🪓',
    ferreiro: '⚒',
    mineiro: '⛏',
    fazendeiro: '🌾',
    construtor: '🔨',
    guarda: '🛡',
  };
  const unidades = [];
  const pelesDemo = [0xf0c8a8, 0xd2a486, 0xa67454, 0x684532];
  const cabelosDemo = [0x2d201a, 0x121016, 0xd8d4ca, 0x9c3d22, 0xd4a846];
  const estilosDemo = ['curto', 'longo', 'espetado'];
  const roupasDemo = [0x9e927c, 0x7c282e, 0x2f3b7c, 0x32583a, 0xa67c32];

  function portaCasaZ(lote) {
    if (!lote) return 1.8;
    const rot = lote.rotY ?? (lote.z > 0 ? Math.PI : 0);
    return lote.z + (Math.cos(rot) >= 0 ? 1.8 : -1.8);
  }

  function criarMoradorMapa(faccao, idx) {
    const isSol = faccao === 'solaris';
    const classe = idx % 2 === 0 ? 'guerreiro' : 'mago';
    const pers = criarPersonagem(classe);
    pers.setFaccao(faccao);
    pers.setNivel(idx === 0 ? 10 : 1);
    pers.aplicarCustom({
      sexo: idx % 3 === 1 ? 'F' : 'M',
      pele: pelesDemo[idx % pelesDemo.length],
      cabeloCor: cabelosDemo[idx % cabelosDemo.length],
      cabeloEstilo: estilosDemo[idx % estilosDemo.length],
      roupaCor: roupasDemo[(idx + (isSol ? 1 : 2)) % roupasDemo.length],
      pet: 'nenhum',
    });

    pers.root.scale.setScalar(0.68);
    grupo.add(pers.root);

    const lado = isSol ? -1 : 1;
    const loteCasa = obterPosicaoLote(faccao, idx);
    const trabalho = idx === 0 ? 'guarda' : TRABALHOS_NPC[(idx - 1) % TRABALHOS_NPC.length];

    const zInicial = idx === 0 ? (-14.0 + (isSol ? 0 : 1.5)) : loteCasa.portaZ;
    const xInicial = idx === 0 ? (lado * 4.5) : loteCasa.x;
    pers.root.position.set(xInicial, 0, zInicial);
    const marcador = registrarMarcador(
      `npc_${faccao}_${idx}`,
      idx === 0 ? '🛡' : '📚',
      new THREE.Vector3(xInicial, 1.95, zInicial),
      'bolha_npc'
    );
    const ativoInicial = idx === 0;
    pers.root.visible = ativoInicial;
    marcador.ativo = ativoInicial;
    unidades.push({
      pers,
      faccao,
      trabalho,
      loteCasa,
      marcador,
      idx,
      ativo: ativoInicial,
      fase: idx * 1.3,
      acaoCd: 0.6 + (idx % 4) * 0.45,
      vfxPendente: null,
      alvoGuerraZ: -2.4 + (idx % 5) * 1.2,
    });
  }

  for (let i = 0; i < 10; i++) criarMoradorMapa('solaris', i);
  for (let i = 0; i < 10; i++) criarMoradorMapa('umbra', i);

  function atualizarVisibilidadeNPCs() {
    const popMax = Math.max(popSolaris, popUmbra);
    const ativosPorLado = popMax <= 0
      ? 1
      : Math.min(10, Math.max(2, Math.round(2 + (Math.min(200, popMax) / 50) * 3)));
    for (const u of unidades) {
      const ativo = u.idx < ativosPorLado;
      u.ativo = ativo;
      const popLado = u.faccao === 'umbra' ? popUmbra : popSolaris;
      const idxCasa = popLado > 0 ? (u.idx % popLado) : u.idx;
      u.loteCasa = obterPosicaoLote(u.faccao, idxCasa);
      if (!ativo) {
        u.pers.root.visible = false;
        u.marcador.ativo = false;
      }
    }
  }

  const marcadorBonecoJogador = registrarMarcador('boneco_jogador', '@yngxan · 📚 Escola', new THREE.Vector3(0, 2.0, 0), 'boneco_sol');
  marcadorBonecoJogador.ativo = false;
  let bonecoJogador = null;
  let cenaVinculada = null;
  let aoConcluirFaseCb = null;

  function setAoConcluirFase(fn) {
    aoConcluirFaseCb = typeof fn === 'function' ? fn : null;
  }

  function getProgressoFase() {
    const restanteS = Math.max(0, Math.ceil(DURACAO_FASE_S - estado.faseTimer));
    const pct = Math.min(100, Math.max(0, Math.round((estado.faseTimer / DURACAO_FASE_S) * 100)));
    return { fase: estado.faseRotina, restanteS, pct };
  }

  const poeiras = [];
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x9c8f82 : 0xffaa44 })
    );
    p.visible = false;
    grupo.add(p);
    poeiras.push({ mesh: p, fase: i * 0.65 });
  }

  const estado = {
    prefeito: 'neutro',
    imposto: 10,
    revolta: 15,
    emGuerra: false,
    muralhaCaida: 0,
    guerraT: 0,
    periodo: 'dia',
    faseRotina: 'manha',
    faseTimer: 0,
    ultimoResultado: 'Prefeitura Neutra (sem dono) · 1ª Guerra no Domingo!',
  };

  function textoRotuloBonecoJogador() {
    if (!bonecoJogador) return '';
    const st = bonecoJogador.estadoSnapshot;
    if (estado.emGuerra) return `${st.arroba} · ⚔ Ponte Central`;
    if (estado.faseRotina === 'manha') return `${st.arroba} · 📚 Escola`;
    if (estado.faseRotina === 'noite') return `${st.arroba} · 🏠 Casa`;
    const mapTrab = {
      fazendeiro: '🌾 Fazenda',
      lenhador: '🪓 Mata',
      mineiro: '⛏ Mina',
      ferreiro: '⚒ Forja',
      construtor: '🔨 Obra',
      guarda: '🛡 Ponte',
    };
    return `${st.arroba} · ${mapTrab[st.trabalho] || '⚒ Trabalho'}`;
  }

  function atualizarMarcadorBonecoJogador() {
    if (!bonecoJogador) {
      marcadorBonecoJogador.ativo = false;
      return;
    }
    const st = bonecoJogador.estadoSnapshot;
    const p = bonecoJogador.pers.root.position;
    marcadorBonecoJogador.ativo = true;
    marcadorBonecoJogador.texto = textoRotuloBonecoJogador();
    marcadorBonecoJogador.estilo = st.faccao === 'solaris' ? 'boneco_sol' : 'boneco_umb';
    marcadorBonecoJogador.pos.set(p.x, 1.95, p.z);
  }

  function criarMeshPersonagemSnap(snap) {
    const av = snap.avatar || {};
    const skin = av.skin || snap.skin || 'normal';
    const usaSkinEspecial = skin && skin !== 'normal';
    let pers;
    if (usaSkinEspecial) {
      pers = criarSkin(skin, { faccao: snap.faccao });
      if (skin === 'esqueleto' && pers?.setChapeu) {
        pers.setChapeu(snap.classe === 'mago' ? 'mago' : 'guerreiro');
      }
    } else {
      pers = criarPersonagem(snap.classe === 'guerreiro' ? 'guerreiro' : 'mago');
      pers.setNivel((snap.nivel || 1) >= 10 ? 10 : 1);
      pers.setFaccao(snap.faccao === 'umbra' ? 'umbra' : 'solaris');
      pers.aplicarCustom({
        sexo: av.sexo || 'M',
        pele: av.pele ?? 0xd2a486,
        cabeloEstilo: av.cabeloEstilo || 'curto',
        barbaEstilo: av.barbaEstilo || 'nenhuma',
        cabeloCor: av.cabeloCor ?? 0x2d201a,
        roupaCor: av.roupaCor ?? 0x9e927c,
        capa: av.capa || 'nenhuma',
        aura: av.aura || 'nenhuma',
        pet: 'nenhum',
      });
    }
    pers.root.scale.setScalar(0.68);
    return pers;
  }

  function sincronizarBonecoJogador(moradorEstado) {
    if (!moradorEstado) return;
    const snap = {
      ...moradorEstado,
      avatar: { ...(moradorEstado.avatar || {}) },
    };
    const posCasa = obterPosicaoLote(snap.faccao, snap.lotIdx ?? snap.loteLocal ?? 0);

    let posAnterior = null;
    let rotAnterior = 0;
    if (bonecoJogador) {
      if (bonecoJogador.hitbox) {
        const idxHit = alvosClick.indexOf(bonecoJogador.hitbox);
        if (idxHit >= 0) alvosClick.splice(idxHit, 1);
      }
      const mesmoDono = bonecoJogador.estadoSnapshot.arroba === snap.arroba
        && bonecoJogador.estadoSnapshot.faccao === snap.faccao;
      if (mesmoDono) {
        posAnterior = bonecoJogador.pers.root.position.clone();
        rotAnterior = bonecoJogador.pers.root.rotation.y;
      }
      grupo.remove(bonecoJogador.pers.root);
    }

    const pers = criarMeshPersonagemSnap(snap);
    if (posAnterior) {
      pers.root.position.copy(posAnterior);
      pers.root.rotation.y = rotAnterior;
    } else {
      pers.root.position.set(posCasa.x, 0, posCasa.portaZ);
    }
    grupo.add(pers.root);

    const hitBoneco = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.4, 1.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBoneco.position.set(0, 1.2, 0);
    hitBoneco.userData = { tipoClick: 'meu_boneco' };
    pers.root.add(hitBoneco);
    alvosClick.push(hitBoneco);

    bonecoJogador = {
      pers,
      hitbox: hitBoneco,
      estadoSnapshot: snap,
      acaoCd: 0.9,
      alvoGuerraZ: -1.0,
    };
    atualizarMarcadorBonecoJogador();
  }

  const jogadoresOnline = new Map();

  function assinaturaOnline(j) {
    const av = j.avatar || {};
    return [
      j.faccao,
      j.classe,
      (j.nivel || 1) >= 10 ? 10 : 1,
      j.skin || av.skin || 'normal',
      av.sexo || 'M',
      av.pele ?? '',
      av.cabeloEstilo || '',
      av.barbaEstilo || '',
      av.cabeloCor ?? '',
      av.roupaCor ?? '',
      av.capa || '',
      av.aura || '',
    ].join('|');
  }

  function removerJogadorOnline(arroba) {
    const ent = jogadoresOnline.get(arroba);
    if (!ent) return;
    if (ent.hitbox) {
      const idxHit = alvosClick.indexOf(ent.hitbox);
      if (idxHit >= 0) alvosClick.splice(idxHit, 1);
    }
    grupo.remove(ent.pers.root);
    const idxMarc = marcadores.indexOf(ent.marcador);
    if (idxMarc >= 0) marcadores.splice(idxMarc, 1);
    jogadoresOnline.delete(arroba);
  }

  function sincronizarJogadoresOnline(lista, meuArroba) {
    const eu = String(meuArroba || '').toLowerCase();
    const validos = (Array.isArray(lista) ? lista : [])
      .filter((j) => j?.arroba && j.arroba.toLowerCase() !== eu)
      .slice(0, 24);

    const ativos = new Set(validos.map((j) => j.arroba));
    for (const arroba of Array.from(jogadoresOnline.keys())) {
      if (!ativos.has(arroba)) removerJogadorOnline(arroba);
    }

    validos.forEach((j, i) => {
      const faccao = j.faccao === 'umbra' ? 'umbra' : 'solaris';
      const loteIdx = Math.trunc(Number(j.lotIdx ?? j.lote ?? j.loteLocal ?? 0) || 0);
      const loteCasa = obterPosicaoLote(faccao, loteIdx);
      const posAlvo = (j.pos && Number.isFinite(j.pos.x) && Number.isFinite(j.pos.z))
        ? { x: j.pos.x, z: j.pos.z }
        : { x: loteCasa.x, z: loteCasa.portaZ };

      const sig = assinaturaOnline(j);
      let ent = jogadoresOnline.get(j.arroba);

      if (!ent || ent.assinatura !== sig) {
        const posAnt = ent ? ent.pers.root.position.clone() : null;
        const rotAnt = ent ? ent.pers.root.rotation.y : 0;
        if (ent) {
          if (ent.hitbox) {
            const idxHit = alvosClick.indexOf(ent.hitbox);
            if (idxHit >= 0) alvosClick.splice(idxHit, 1);
          }
          grupo.remove(ent.pers.root);
        }

        const pers = criarMeshPersonagemSnap(j);
        if (posAnt) {
          pers.root.position.copy(posAnt);
          pers.root.rotation.y = rotAnt;
        } else {
          pers.root.position.set(posAlvo.x, 0, posAlvo.z);
        }
        grupo.add(pers.root);

        const hitOnline = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 2.4, 1.6),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitOnline.position.set(0, 1.2, 0);
        hitOnline.userData = { tipoClick: 'jogador_online', arroba: j.arroba, jogador: j };
        pers.root.add(hitOnline);
        alvosClick.push(hitOnline);

        const marcador = ent?.marcador || registrarMarcador(
          `online_${j.arroba}`,
          `${j.arroba} · Nv.${j.nivel || 1}`,
          new THREE.Vector3(posAlvo.x, 1.95, posAlvo.z),
          faccao === 'umbra' ? 'boneco_umb' : 'boneco_sol'
        );

        ent = {
          arroba: j.arroba,
          pers,
          hitbox: hitOnline,
          assinatura: sig,
          marcador,
          snapshot: j,
          loteCasa,
          slotIdx: i + 2,
          acaoCd: 1.2,
          alvoPos: j.pos ? posAlvo : null,
          alvoGuerraZ: -2.5 + (i % 5) * 1.2,
        };
        jogadoresOnline.set(j.arroba, ent);
      } else {
        ent.snapshot = j;
        ent.loteCasa = loteCasa;
        ent.alvoPos = j.pos ? posAlvo : null;
        if (ent.hitbox) ent.hitbox.userData.jogador = j;
      }

      ent.marcador.ativo = true;
      ent.marcador.texto = `${j.arroba} · Nv.${j.nivel || 1}`;
      ent.marcador.estilo = faccao === 'umbra' ? 'boneco_umb' : 'boneco_sol';
    });
  }

  function getPosBonecoJogador() {
    if (bonecoJogador) {
      const p = bonecoJogador.pers.root.position;
      return { x: p.x, y: p.y, z: p.z };
    }
    if (loteJogadorAtual) {
      return { x: loteJogadorAtual.x, y: 0, z: portaCasaZ(loteJogadorAtual) };
    }
    return { x: 0, y: 0, z: 0 };
  }

  function getAlvoRotina(faccao, trabalho, fase, slotIdx, loteCasa, t, noiteNaPraca = false) {
    const lado = faccao === 'solaris' ? -1 : 1;
    const cx = lado * 13;
    const czPraca = -3.5;
    const escX = lado * 24;
    const escZ = -10;
    const fazX = lado * 28;
    const fazZ = 12;

    if (fase === 'manha') {
      const col = (slotIdx % 5) - 2;
      const row = Math.floor(slotIdx / 5) % 2;
      const bonecoAlvoX = escX + (col < 0 ? -1.55 : 1.55);
      return {
        x: escX + col * 0.95,
        z: escZ + (row === 0 ? 0.45 : 2.35),
        miraX: bonecoAlvoX,
        miraZ: escZ + 1.35,
        ageNoLocal: true,
        tipoAcao: 'treino',
      };
    }

    if (fase === 'tarde') {
      if (trabalho === 'fazendeiro') {
        const passo = Math.floor(t / 3.2) + slotIdx * 3;
        const colF = ((passo * 37) % 5) - 2;
        const rowF = ((passo * 19) % 5) - 2;
        const fx = fazX + colF * 1.05;
        const fz = fazZ + rowF * 0.72;
        return {
          x: fx,
          z: fz,
          miraX: fazX,
          miraZ: fazZ,
          ageNoLocal: true,
          tipoAcao: 'fazendeiro',
          alvoVfx: { x: fx, y: 0.55, z: fz },
        };
      }
      if (trabalho === 'lenhador') {
        const listaArv = arvoresLenhador[faccao] || [];
        const arv = listaArv[slotIdx % Math.max(1, listaArv.length)];
        if (arv) {
          const vx = cx - arv.x;
          const vz = -arv.z;
          const vLen = Math.hypot(vx, vz) || 1;
          return {
            x: arv.x + (vx / vLen) * 1.35,
            z: arv.z + (vz / vLen) * 1.35,
            miraX: arv.x,
            miraZ: arv.z,
            ageNoLocal: true,
            tipoAcao: 'lenhador',
            arvore: arv,
          };
        }
      }
      if (trabalho === 'mineiro') {
        const m = minas[faccao];
        if (m) {
          const baseAng = Math.atan2(-m.z, cx - m.x);
          const ang = baseAng + (slotIdx % 2 === 0 ? -0.45 : 0.45);
          return {
            x: m.x + Math.cos(ang) * 1.45,
            z: m.z + Math.sin(ang) * 1.45,
            miraX: m.x,
            miraZ: m.z,
            ageNoLocal: true,
            tipoAcao: 'mineiro',
            alvoVfx: { x: m.x, y: m.y + 0.65, z: m.z },
          };
        }
      }
      if (trabalho === 'ferreiro') {
        const f = forjas[faccao];
        if (f) {
          const offAng = slotIdx % 2 === 0 ? -0.35 : 0.75;
          return {
            x: f.bigornaX - lado * Math.sin(offAng) * 0.95,
            z: f.bigornaZ - Math.cos(offAng) * 0.95,
            miraX: f.bigornaX,
            miraZ: f.bigornaZ,
            ageNoLocal: true,
            tipoAcao: 'ferreiro',
            alvoVfx: { x: f.bigornaX, y: f.bigornaY, z: f.bigornaZ },
          };
        }
      }
      if (trabalho === 'construtor') {
        const vagas = chunksCidade.obterVagas(faccao);
        const obra = vagas[slotIdx % Math.max(1, vagas.length)] || loteCasa;
        const ox = obra ? obra.x + (slotIdx % 2 === 0 ? -1.35 : 1.35) : cx;
        const oz = obra ? portaCasaZ(obra) : 1.8;
        return {
          x: ox,
          z: oz,
          miraX: obra ? obra.x : ox,
          miraZ: obra ? obra.z : oz,
          ageNoLocal: true,
          tipoAcao: 'construtor',
          alvoVfx: { x: obra ? obra.x : ox, y: 0.55, z: obra ? obra.z : oz },
        };
      }
      if (trabalho === 'guarda') {
        const zPat = -15.0 + Math.sin(t * 0.52 + slotIdx * 1.9) * 3.2;
        return { x: lado * 4.5, z: zPat, miraX: 0, miraZ: zPat, ageNoLocal: false };
      }
      const offX = ((slotIdx % 2) - 0.5) * 1.2;
      const offZ = Math.sin(t * 0.5 + slotIdx) * 0.8;
      return { x: cx + offX, z: czPraca + offZ, ageNoLocal: true };
    }

    if (noiteNaPraca && slotIdx % 2 === 1) {
      const idxPraca = Math.floor(slotIdx / 2) % 5;
      const angsPraca = [-0.35, 0.45, 1.25, 2.05, 2.60];
      const ang = angsPraca[idxPraca];
      const rPraca = 2.15;
      return {
        x: cx - lado * Math.cos(ang) * rPraca,
        z: czPraca + Math.sin(ang) * rPraca,
        miraX: cx,
        miraZ: czPraca,
        ageNoLocal: false,
        gestoFogo: true,
      };
    }

    const casa = loteCasa || obterPosicaoLote(faccao, slotIdx);
    const frenteZ = portaCasaZ(casa);
    return {
      x: casa.x,
      z: frenteZ,
      miraX: casa.x,
      miraZ: casa.z + (frenteZ > casa.z ? 3.5 : -3.5),
      ageNoLocal: false,
    };
  }

  function aplicarCorPrefeitura(dono) {
    estado.prefeito = dono;
    prefeitoNpc.setFaccao(dono);
    if (dono === 'neutro') {
      matPrefBandeira.color.setHex(0xe8e4dc);
      matPrefDetalhe.color.setHex(0xf0c456);
    } else if (dono === 'solaris') {
      matPrefBandeira.color.setHex(0xa62834);
      matPrefDetalhe.color.setHex(0xf0c456);
    } else {
      matPrefBandeira.color.setHex(0x482692);
      matPrefDetalhe.color.setHex(0x66ffe0);
    }
  }
  aplicarCorPrefeitura('neutro');

  // ===== CICLO DIA / TARDE / NOITE =====
  const C = (h) => new THREE.Color(h);
  function posAstro(ang, alvo) {
    return alvo.set(
      Math.cos(ang) * 1120,
      Math.sin(ang) * 620,
      -960 - Math.abs(Math.sin(ang)) * 180
    );
  }
  const PRESETS_LUZ = {
    manha: {
      ceu: C(0x6ea6dc), nevoa: C(0x8ec0e8), perto: 75, longe: 240,
      sol: 2.55, corSol: C(0xfff2d8), posSol: new THREE.Vector3(22, 34, 18),
      bounce: 0.78, corBounce: C(0x88bcff), lua: 0.0,
      janela: 0.35, fogo: 2.0, discoSol: 1, discoLua: 0, estrelas: 0.0,
      angSol: 0.48, angLua: 4.35,
      corDiscoSol: C(0xffe896), posDiscoSol: posAstro(0.48, new THREE.Vector3()),
      bloom: 0.45, saturacao: 1.0, vinheta: 0.22,
    },
    tarde: {
      ceu: C(0xd98c62), nevoa: C(0xe6a77a), perto: 62, longe: 215,
      sol: 2.1, corSol: C(0xffb06a), posSol: new THREE.Vector3(34, 13, 6),
      bounce: 0.55, corBounce: C(0x9a7cff), lua: 0.0,
      janela: 0.95, fogo: 3.2, discoSol: 1, discoLua: 0.35, estrelas: 0.2,
      angSol: 2.68, angLua: 0.18,
      corDiscoSol: C(0xff9a4a), posDiscoSol: posAstro(2.68, new THREE.Vector3()),
      bloom: 0.7, saturacao: 1.12, vinheta: 0.32,
    },
    noite: {
      ceu: C(0x100d22), nevoa: C(0x15112c), perto: 46, longe: 155,
      sol: 0.0, corSol: C(0xff8a50), posSol: new THREE.Vector3(36, 4, 0),
      bounce: 0.25, corBounce: C(0x5a6cff), lua: 1.15,
      janela: 1.7, fogo: 5.8, discoSol: 0, discoLua: 1, estrelas: 1.0,
      angSol: 3.92, angLua: 1.92,
      corDiscoSol: C(0xff6a30), posDiscoSol: posAstro(3.92, new THREE.Vector3()),
      bloom: 1.05, saturacao: 0.92, vinheta: 0.48,
    },
  };

  const luzAtual = {};
  for (const [k, v] of Object.entries(PRESETS_LUZ.manha)) luzAtual[k] = v && v.clone ? v.clone() : v;
  let luzAlvo = PRESETS_LUZ.manha;

  let tempoCeu = 0;
  let camAlvoSnapX = 0;
  let camAlvoSnapZ = 0;
  let distCameraAtual = 45;

  function aplicarLuz() {
    const L = luzAtual;
    posAstro(L.angSol, solGrupo.position);
    solGrupo.position.x += camAlvoSnapX;
    solGrupo.position.z += camAlvoSnapZ;
    L.posDiscoSol.copy(solGrupo.position);
    solGrupo.visible = L.discoSol > 0.01 && solGrupo.position.y > -60;
    solCoreMat.opacity = L.discoSol;
    solCoreMat.color.copy(L.corDiscoSol).multiplyScalar(2.4);
    solHaloInMat.color.copy(L.corDiscoSol);
    solHaloInMat.opacity = 0.30 * L.discoSol;
    solHaloOutMat.opacity = 0.13 * L.discoSol;

    posAstro(L.angLua, luaGrupo.position);
    luaGrupo.position.x += camAlvoSnapX;
    luaGrupo.position.z += camAlvoSnapZ;
    luaGrupo.visible = L.discoLua > 0.01 && luaGrupo.position.y > -60;
    luaCoreMat.opacity = L.discoLua;
    luaCoreMat.color.setRGB(1.4, 1.55, 1.85);
    luaAuraInMat.opacity = 0.24 * L.discoLua;
    luaAuraOutMat.opacity = 0.10 * L.discoLua;

    estrelasGrupo.position.set(camAlvoSnapX, 0, camAlvoSnapZ);
    estrelasGrupo.visible = L.estrelas > 0.01;
    for (const c of camadasEstrelas) {
      c.mat.opacity = L.estrelas * (0.82 + 0.18 * Math.sin(tempoCeu * c.vel + c.fase));
    }

    luzSolDia.intensity = L.sol;
    luzSolDia.color.copy(L.corSol);
    luzSolDia.target.position.set(camAlvoSnapX, 0, camAlvoSnapZ);
    luzSolDia.position.set(camAlvoSnapX + L.posSol.x, L.posSol.y, camAlvoSnapZ + L.posSol.z);

    luzBounce.intensity = L.bounce;
    luzBounce.color.copy(L.corBounce);

    luzLuaNoite.intensity = L.lua;
    luzLuaNoite.target.position.set(camAlvoSnapX, 0, camAlvoSnapZ);
    luzLuaNoite.position.set(camAlvoSnapX - 16, 26, camAlvoSnapZ - 16);

    luzSolDia.shadow.autoUpdate = L.sol > 0.05;
    luzLuaNoite.shadow.autoUpdate = L.lua > 0.02;
    matJanela.emissiveIntensity = L.janela;
    for (const l of luzesFogo) l.intensity = L.fogo;

    const kZoom = Math.max(1, distCameraAtual / 55);
    const alvoCena = cenaVinculada;
    if (alvoCena && grupo.visible) {
      alvoCena.background.copy(L.ceu);
      if (alvoCena.fog) {
        alvoCena.fog.color.copy(L.nevoa);
        alvoCena.fog.near = L.perto * kZoom;
        alvoCena.fog.far = L.longe * kZoom;
      }
    }
    if (vfx) vfx.setNevoa(L.perto * 0.6 * kZoom, L.longe * kZoom);
  }

  function interpolarLuz(k) {
    for (const [chave, alvo] of Object.entries(luzAlvo)) {
      if (chave === 'posDiscoSol') continue;
      const atual = luzAtual[chave];
      if (chave === 'angSol' || chave === 'angLua') {
        const delta = Math.atan2(Math.sin(alvo - atual), Math.cos(alvo - atual));
        luzAtual[chave] = atual + delta * k;
      } else if (typeof alvo === 'number') {
        luzAtual[chave] = atual + (alvo - atual) * k;
      } else if (alvo.isColor) {
        atual.lerp(alvo, k);
      } else if (alvo.isVector3) {
        atual.lerp(alvo, k);
      }
    }
  }

  function presetDaFase(fase) {
    return PRESETS_LUZ[fase] || PRESETS_LUZ.manha;
  }

  function setPeriodo(periodo, cenaRef) {
    if (cenaRef && cenaRef !== false) cenaVinculada = cenaRef;
    estado.periodo = periodo;
    if (periodo === 'noite') luzAlvo = PRESETS_LUZ.noite;
    else luzAlvo = estado.faseRotina === 'noite' ? PRESETS_LUZ.manha : presetDaFase(estado.faseRotina);
    interpolarLuz(1);
    if (cenaRef === false) {
      const salva = cenaVinculada;
      cenaVinculada = null;
      aplicarLuz();
      cenaVinculada = salva;
    } else {
      aplicarLuz();
    }
  }

  function getLuz() {
    return luzAtual;
  }

  function getFogos() {
    return fogosEscola;
  }

  function setFaseRotina(fase, cenaRef, imediato = false) {
    if (cenaRef && cenaRef !== false) cenaVinculada = cenaRef;
    const f = FASES_ROTINA.includes(fase) ? fase : 'manha';
    estado.faseRotina = f;
    estado.faseTimer = 0;
    estado.periodo = f === 'noite' ? 'noite' : 'dia';
    luzAlvo = presetDaFase(f);
    if (imediato || cenaRef === false) setPeriodo(estado.periodo, cenaRef);
    atualizarMarcadorBonecoJogador();
  }

  function setImposto(valor) {
    estado.imposto = Math.max(5, Math.min(20, valor));
    estado.revolta = Math.round(((estado.imposto - 5) / 15) * 30);
  }

  function iniciarGuerra(onFim, opts = {}) {
    if (estado.emGuerra) return;
    estado.emGuerra = true;
    estado.guerraT = 6.2;
    estado.onFim = onFim;
    estado.opcoesGuerra = opts || {};
    aoEvento('guerra', { x: 0, y: 3.0, z: 0 });
    atualizarMarcadorBonecoJogador();
  }

  function aplicarResultadoGuerra({ vencedor, imposto, revolta } = {}) {
    const v = vencedor === 'umbra' ? 'umbra' : (vencedor === 'solaris' ? 'solaris' : 'neutro');
    if (Number.isFinite(Number(imposto))) setImposto(Number(imposto));
    if (Number.isFinite(Number(revolta))) estado.revolta = Math.max(0, Math.min(30, Math.round(Number(revolta))));
    if (v === 'solaris' || v === 'umbra') {
      aplicarCorPrefeitura(v);
      estado.ultimoResultado = `${v === 'solaris' ? 'CIDADE SOLARIS' : 'CIDADE UMBRA'} tomou a Prefeitura!`;
      estado.vencedorUltimo = v;
    }
  }

  function setPrefeitoFalando(ativo) {
    if (prefeitoNpc.setFalando) prefeitoNpc.setFalando(ativo);
  }

  function dispararVfxAcaoRotina(ent, alvo) {
    if (!vfx) return;
    const pos = ent.pers.root.position;
    const ry = ent.pers.root.rotation.y;
    const tipo = alvo?.tipoAcao;

    if (tipo === 'lenhador' && alvo.arvore) {
      const arv = alvo.arvore;
      arv.sway = 1.0;
      arv.swayDirX = Math.sin(ry);
      arv.swayDirZ = Math.cos(ry);
      vfx.emitir(12, {
        x: arv.x, y: arv.y + 2.2, z: arv.z, raio: 0.68,
        vel: [0, [-0.4, 0.5], 0], espalha: 1.4,
        vida: [0.5, 0.95], tam: [0.07, 0.12], tamFim: 0.02,
        cor: 0x7be058, corFim: 0x2f6b2c, intensidade: 1.8, gravidade: 2.8, arrasto: 1.2,
      });
      vfx.poeiraQueda({ x: arv.x, y: arv.y + 0.3, z: arv.z }, 0x5c7a44);
      return;
    }
    if (tipo === 'ferreiro' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(16, {
        x: pt.x, y: pt.y + 0.08, z: pt.z,
        esfera: [1.3, 2.9], esferaCima: true,
        vida: [0.32, 0.62], tam: [0.05, 0.09], tamFim: 0.0,
        cor: 0xffe280, corFim: 0xff6a10, intensidade: 3.4, intensidadeFim: 1.6,
        gravidade: 6.5, arrasto: 1.4,
      });
      return;
    }
    if (tipo === 'mineiro' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(10, {
        x: pt.x, y: pt.y, z: pt.z,
        esfera: [1.2, 2.7], esferaCima: true,
        vida: [0.35, 0.68], tam: [0.06, 0.10], tamFim: 0.0,
        cor: 0x7affff, corFim: 0x22c8ff, intensidade: 3.2,
        gravidade: 5.0, arrasto: 1.4,
      });
      return;
    }
    if (tipo === 'fazendeiro' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(12, {
        x: pt.x, y: pt.y, z: pt.z, raio: 0.45,
        vel: [0, [0.8, 1.8], 0], espalha: 0.5,
        vida: [0.6, 1.1], tam: [0.06, 0.10], tamFim: 0.0,
        cor: 0xfff090, corFim: 0xffb828, intensidade: 2.8, arrasto: 1.0, osc: [0.06, 0.18],
      });
      return;
    }
    if (tipo === 'construtor' && alvo.alvoVfx) {
      const pt = alvo.alvoVfx;
      vfx.emitir(10, {
        aditivo: false,
        x: pt.x, y: pt.y, z: pt.z, raio: 0.5,
        vel: [0, [0.45, 1.05], 0], espalha: 0.85,
        vida: [0.8, 1.4], tam: [0.22, 0.36], tamFim: [0.55, 0.85],
        cor: 0xb09e84, corFim: 0xd0c4b2, alfa: [0.32, 0.48], arrasto: 1.4,
      });
      return;
    }

    const cor = (ent.faccao || ent.estadoSnapshot?.faccao) === 'umbra' ? 0x66ffe0 : 0xffa030;
    vfx.impacto(pos, Math.sin(ry), Math.cos(ry), cor);
  }

  function moverPersonagemRotina(ent, alvo, dt, vel, intervaloAcao, t = 0, visivelParaAnimar = true) {
    const pos = ent.pers.root.position;
    const dx = alvo.x - pos.x;
    const dz = alvo.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const andando = dist > 0.16;

    if (andando) {
      const passo = Math.min(dist, vel * dt);
      pos.x += (dx / dist) * passo;
      pos.z += (dz / dist) * passo;
      pos.y = 0;
      ent.pers.root.rotation.y = Math.atan2(dx, dz);
    } else if (alvo.miraX !== undefined && alvo.miraZ !== undefined) {
      const mdx = alvo.miraX - pos.x;
      const mdz = alvo.miraZ - pos.z;
      let yawBase = ent.pers.root.rotation.y;
      if (Math.hypot(mdx, mdz) > 0.05) {
        yawBase = Math.atan2(mdx, mdz);
      }
      if (alvo.gestoFogo && visivelParaAnimar) {
        const f = ent.fase || 0;
        ent.pers.root.rotation.y = yawBase + Math.sin(t * 2.1 + f) * 0.22;
        pos.y = Math.max(0, Math.sin(t * 4.4 + f) * 0.028);
      } else {
        ent.pers.root.rotation.y = yawBase;
        pos.y = 0;
      }
    } else {
      pos.y = 0;
    }

    if (!visivelParaAnimar) return;

    if (ent.vfxPendente) {
      ent.vfxPendente.t -= dt;
      if (ent.vfxPendente.t <= 0) {
        const pend = ent.vfxPendente;
        ent.vfxPendente = null;
        dispararVfxAcaoRotina(ent, pend.alvo);
      }
    }

    if (!andando && alvo.ageNoLocal) {
      ent.acaoCd -= dt;
      if (ent.acaoCd <= 0) {
        ent.acaoCd = intervaloAcao;
        if (ent.pers.dispararAcao) ent.pers.dispararAcao();
        if (vfx) ent.vfxPendente = { t: 0.18, alvo };
      }
    }
    ent.pers.atualizar(dt, andando);
  }

  function atualizarVFX(dt, foco) {
    if (!vfx) return;
    const L = luzAtual;
    const fx = foco ? foco.x : 0;
    const fz = foco ? foco.z : 0;
    const noite = Math.min(1, L.fogo / 5.8);
    for (const f of fogosEscola) {
      if (Math.hypot(f.x - fx, f.z - fz) > 95) continue;
      if (f.sol) vfx.faiscasFogo(f, dt, 0.7 + noite * 0.8);
      else vfx.chamaCristal(f, dt, 0.7 + noite * 0.8);
    }
    const escuro = THREE.MathUtils.clamp((L.janela - 0.35) / 1.35, 0, 1);
    if (escuro > 0.05) {
      for (const p of posLanternas) {
        if (Math.hypot(p.x - fx, p.z - fz) <= 85) vfx.brasaLanterna(p, dt, escuro * 1.5);
      }
    }
    if (Math.hypot(posDungeon.x - fx, posDungeon.z - fz) <= 85) {
      for (const p of entradaDungeon.pontosFogo) {
        vfx.faiscasFogo({ x: p.x + posDungeon.x, y: p.y + posDungeon.y, z: p.z + posDungeon.z }, dt, 0.9);
      }
    }
    if (foco) {
      if (L.estrelas > 0.2) {
        const ladoCor = foco.x < 0 ? 0xffe070 : 0x66ffe0;
        vfx.vagalumes(foco, dt, ladoCor, L.estrelas);
      } else {
        vfx.poeiraAr(foco, dt, 1 - escuro * 0.6);
      }
    }
    if (Math.hypot(fx, fz) <= 90) {
      vfx.orbeDourado({ x: 0, y: 11.75, z: 0 }, dt);
    }
  }

  function definirPopulacaoReinos(popSol, popUmb) {
    const popSolReal = Math.max(0, Math.trunc(Number(popSol) || 0));
    const popUmbReal = Math.max(0, Math.trunc(Number(popUmb) || 0));
    popSolaris = popSolReal;
    popUmbra = popUmbReal;
    const chunksSol = Math.min(layout.MAX_LOTES_LADO, popSolReal);
    const chunksUmb = Math.min(layout.MAX_LOTES_LADO, popUmbReal);
    chunksCidade.definirPopulacao(chunksSol, chunksUmb);

    const nivelAnterior = infoInfraAtual ? infoInfraAtual.nvPrefeitura : 1;
    const infoInfra = infra.atualizarNiveis(popSolReal, popUmbReal);
    infoInfraAtual = infoInfra;
    if (infoInfra.mudouPrefeitura && infoInfra.nvPrefeitura > nivelAnterior && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('reinos:evolucao_cidade', { detail: infoInfra }));
    }

    raioAlvoSol = layout.raioIlhaParaPop('solaris', chunksSol, VAGAS_PADRAO);
    raioAlvoUmb = layout.raioIlhaParaPop('umbra', chunksUmb, VAGAS_PADRAO);
    atualizarMarcadoresVagas();
    sincronizarLotesCompatibilidade();
    atualizarVisibilidadeNPCs();
    return {
      popSolaris: popSolReal,
      popUmbra: popUmbReal,
      raioSolaris: raioAlvoSol,
      raioUmbra: raioAlvoUmb,
      infoInfra,
    };
  }

  function simularPopulacao(qtd) {
    const total = Math.max(0, Math.min(layout.MAX_LOTES_TOTAL, Math.round(Number(qtd) || 0)));
    const popSol = Math.ceil(total / 2);
    const popUmb = Math.floor(total / 2);
    const res = definirPopulacaoReinos(popSol, popUmb);
    return {
      populacao: total,
      popSolaris: res.popSolaris,
      popUmbra: res.popUmbra,
      fator: Math.max(raioAlvoSol, raioAlvoUmb) / 46,
      raio: getRaioExpansao(),
      infoInfra: res.infoInfra,
    };
  }

  function simularPorLado(qtdPorLado) {
    const porLado = Math.max(0, Math.trunc(Number(qtdPorLado) || 0));
    const res = definirPopulacaoReinos(porLado, porLado);
    return {
      porLado,
      populacao: popSolaris + popUmbra,
      popSolaris: res.popSolaris,
      popUmbra: res.popUmbra,
      fator: Math.max(raioAlvoSol, raioAlvoUmb) / 46,
      raio: getRaioExpansao(),
      infoInfra: res.infoInfra,
    };
  }

  function getNivelInfra() {
    const info = infoInfraAtual || calcularNivelPorPop(Math.min(popSolaris, popUmbra));
    return {
      nvPrefeitura: info.nvPrefeitura ?? info.nivel ?? 1,
      nvSolaris: info.nvSolaris ?? calcularNivelPorPop(popSolaris).nivel,
      nvUmbra: info.nvUmbra ?? calcularNivelPorPop(popUmbra).nivel,
      tituloPrefeitura: info.tituloPrefeitura ?? info.titulo ?? 'Vila Fundadora',
    };
  }

  function getPopulacaoReinos() {
    return { popSolaris, popUmbra };
  }

  function getPopulacaoSimulada() {
    return popSolaris + popUmbra;
  }

  function getFatorExpansao() {
    return Math.max(raioAtualSol, raioAtualUmb, raioAlvoSol, raioAlvoUmb) / 46;
  }

  function getRaioExpansao() {
    return Math.max(raioAtualSol, raioAtualUmb, raioAlvoSol, raioAlvoUmb);
  }

  const _focoFallback = new THREE.Vector3(0, 0, 0);

  function atualizarCamera(camera, camAlvo, ehNoiteParam) {
    const ehNoite = ehNoiteParam !== undefined
      ? !!ehNoiteParam
      : (estado.periodo === 'noite' || luzAtual.estrelas > 0.45);
    const alvo = camAlvo || _focoFallback;
    if (camera) {
      distCameraAtual = camera.position.distanceTo(alvo);
    }
    chunksCidade.atualizarCamera(camera || null, alvo, ehNoite);
  }

  function atualizar(dt, t, foco, cameraOpt) {
    tempoCeu = t;
    uTempoAgua.value = t;

    const alvoFoco = foco || _focoFallback;
    camAlvoSnapX = Math.round(alvoFoco.x / 2) * 2;
    camAlvoSnapZ = Math.round(alvoFoco.z / 2) * 2;
    if (cameraOpt) {
      distCameraAtual = cameraOpt.position.distanceTo(alvoFoco);
    }

    // Interpolação suave do raio da ilha única conforme população
    const kRaio = 1 - Math.exp(-dt / 0.55);
    if (Math.abs(raioAtualSol - raioAlvoSol) > 0.05) {
      raioAtualSol = THREE.MathUtils.lerp(raioAtualSol, raioAlvoSol, kRaio);
    } else {
      raioAtualSol = raioAlvoSol;
    }

    if (Math.abs(raioAtualUmb - raioAlvoUmb) > 0.05) {
      raioAtualUmb = THREE.MathUtils.lerp(raioAtualUmb, raioAlvoUmb, kRaio);
    } else {
      raioAtualUmb = raioAlvoUmb;
    }

    const novoRaioIlha = Math.max(raioAtualSol, raioAtualUmb);
    if (Math.abs(novoRaioIlha - raioIlhaAtual) > 0.05 || Math.abs(ilhaUnicaMesh.getRaio() - novoRaioIlha) > 0.15) {
      raioIlhaAtual = novoRaioIlha;
      ilhaUnicaMesh.atualizar(raioIlhaAtual);
      atualizarVisibilidadeMuralha(raioIlhaAtual);
    }

    interpolarLuz(1 - Math.exp(-dt / 0.9));
    aplicarLuz();
    atualizarVFX(dt, alvoFoco);
    if (vfx) vfx.atualizar(dt);

    const ehNoite = estado.periodo === 'noite' || luzAtual.estrelas > 0.45;
    chunksCidade.atualizarCamera(cameraOpt || null, alvoFoco, ehNoite);
    infra.atualizarAnimacao(dt, t, ehNoite);
    combateMundo.setRaiosIlha(raioIlhaAtual, raioIlhaAtual);
    combateMundo.atualizar(dt, t, cameraOpt ? cameraOpt.position : alvoFoco, ehNoite);

    const pulsoEspuma = Math.sin(t * 2.1);
    espumaCentral.scale.set(1 + pulsoEspuma * 0.012, 1, 1 + pulsoEspuma * 0.012);
    matEspuma.opacity = 0.44 + pulsoEspuma * 0.13;

    orbePref.rotation.y = t * 1.4;
    prefeitoNpc.atualizar(dt, false);
    entradaDungeon.atualizar(dt, t);
    for (const p of pasMoinho) p.rotation.z -= dt * 0.9;
    for (const arr of [arvoresLenhador.solaris, arvoresLenhador.umbra]) {
      for (const arv of arr) {
        if (arv.sway > 0) {
          arv.sway = Math.max(0, arv.sway - dt * 2.8);
          const osc = Math.sin(arv.sway * Math.PI * 3.5) * arv.sway * 0.14;
          arv.group.rotation.z = -arv.swayDirX * osc;
          arv.group.rotation.x = arv.swayDirZ * osc;
        } else if (arv.group.rotation.x !== 0 || arv.group.rotation.z !== 0) {
          arv.group.rotation.x = 0;
          arv.group.rotation.z = 0;
        }
      }
    }
    chamas.forEach((c, i) => {
      c.scale.set(1, 0.85 + Math.sin(t * (12 + i * 3)) * 0.25, 1);
      c.rotation.y = t * 2.4;
    });

    for (const obra of Object.values(obrasColetivas)) {
      if (obra.animPop > 0) {
        obra.animPop = Math.max(0, obra.animPop - dt * 2.6);
        const s = 1 + Math.sin(obra.animPop * Math.PI) * 0.12;
        obra.visual.scale.set(s, s, s);
      } else if (obra.visual.scale.x !== 1) {
        obra.visual.scale.set(1, 1, 1);
      }
      if (obra.farolTopo) {
        obra.farolTopo.rotation.y = t * 1.8;
        if (obra.auraTopo) {
          const pulso = 1 + Math.sin(t * 3.4) * 0.16;
          obra.auraTopo.scale.setScalar(pulso);
        }
        if (vfx && Math.hypot(obra.x - alvoFoco.x, obra.z - alvoFoco.z) < 85 && Math.random() < dt * 7) {
          const pLuz = { x: obra.x, y: 5.6, z: obra.z };
          if (obra.faccao === 'solaris') vfx.faiscasFogo(pLuz, dt, 0.9);
          else vfx.chamaCristal(pLuz, dt, 0.9);
        }
      }
    }

    if (beaconGrupo.visible) {
      beaconFeixe.rotation.y = t * 0.9;
      beaconMat.opacity = 0.22 + Math.sin(t * 3.5) * 0.08;
    }

    if (tutorialBeacon.visible) {
      tutFeixe.rotation.y = -t * 1.6;
      tutFeixeMat.opacity = 0.30 + Math.sin(t * 5.0) * 0.12;
      const pulse = 1.0 + Math.sin(t * 5.0) * 0.18;
      tutAnel.scale.set(pulse, pulse, 1);
      tutAnelMat.opacity = 0.56 + Math.sin(t * 5.0) * 0.24;
    }

    // Colapso da Muralha Divisória no eixo x = 0 durante a Guerra
    const alvoQueda = estado.emGuerra ? 1 : 0;
    estado.muralhaCaida = THREE.MathUtils.lerp(estado.muralhaCaida, alvoQueda, dt * (estado.emGuerra ? 1.8 : 1.2));
    for (const b of blocosMuralha) {
      const k = THREE.MathUtils.clamp((estado.muralhaCaida - b.atraso * 0.35) / 0.65, 0, 1);
      b.mesh.position.y = THREE.MathUtils.lerp(b.baseY, 0.22, k);
      b.mesh.rotation.x = b.quedaRotX * k;
      b.mesh.rotation.z = b.quedaRotZ * k;
      b.mesh.scale.y = THREE.MathUtils.lerp(1.0, 0.35, k);
      if (vfx && b.mesh.visible) {
        if (k > 0.45 && !b.vfxCaiu) {
          b.vfxCaiu = true;
          if (Math.abs(b.mesh.position.z) <= 85) {
            vfx.poeiraQueda({ x: b.mesh.position.x, y: 0.8, z: b.mesh.position.z });
            aoEvento('queda', { x: b.mesh.position.x, y: 0.8, z: b.mesh.position.z });
          }
        } else if (k < 0.05) {
          b.vfxCaiu = false;
        }
      }
    }

    const refCamX = cameraOpt ? cameraOpt.position.x : alvoFoco.x;
    const refCamZ = cameraOpt ? cameraOpt.position.z : alvoFoco.z;

    if (estado.emGuerra) {
      estado.guerraT -= dt;
      for (const u of unidades) {
        if (!u.ativo) continue;
        const p = u.pers.root.position;
        const alvoX = u.faccao === 'solaris' ? -3.2 : 3.2;
        const alvoZ = u.alvoGuerraZ + (u.idx % 2 === 0 ? -15 : 15);
        const dCam = Math.hypot(p.x - refCamX, p.z - refCamZ);
        const vis = dCam <= 75;
        u.pers.root.visible = vis;
        u.marcador.ativo = vis;
        moverPersonagemRotina(u, {
          x: alvoX,
          z: alvoZ,
          miraX: 0,
          miraZ: alvoZ,
          ageNoLocal: true,
        }, dt, 9.5, 1.05, t, vis);
        u.marcador.texto = '⚔';
        u.marcador.pos.set(p.x, 1.95, p.z);
      }
      if (bonecoJogador) {
        const st = bonecoJogador.estadoSnapshot;
        const alvoX = st.faccao === 'solaris' ? -2.8 : 2.8;
        const alvoZ = bonecoJogador.alvoGuerraZ + 15;
        moverPersonagemRotina(bonecoJogador, {
          x: alvoX,
          z: alvoZ,
          miraX: 0,
          miraZ: alvoZ,
          ageNoLocal: true,
        }, dt, 10.0, 0.95, t, true);
        atualizarMarcadorBonecoJogador();
      }
      for (const ent of jogadoresOnline.values()) {
        const alvoX = ent.snapshot.faccao === 'umbra' ? 2.8 : -2.8;
        const alvoZ = ent.alvoGuerraZ - 15;
        moverPersonagemRotina(ent, {
          x: alvoX,
          z: alvoZ,
          miraX: 0,
          miraZ: alvoZ,
          ageNoLocal: true,
        }, dt, 9.5, 1.0, t, true);
        const p = ent.pers.root.position;
        ent.marcador.pos.set(p.x, 1.95, p.z);
      }
      for (const p of poeiras) {
        p.mesh.visible = true;
        const ladoZ = (p.fase % 2 > 1) ? -1 : 1;
        const zMuro = ladoZ * (15 + ((p.fase * 13) % 28));
        const a = t * 2.5 + p.fase;
        const rad = 1.8 + Math.sin(t * 4 + p.fase) * 1.4;
        p.mesh.position.set(Math.cos(a) * rad, 0.8 + Math.abs(Math.sin(t * 7 + p.fase)) * 2.2, zMuro + Math.sin(a) * rad);
        p.mesh.scale.setScalar(0.5 + Math.sin(t * 12 + p.fase) * 0.45);
      }
      if (estado.guerraT <= 0) {
        estado.emGuerra = false;
        for (const p of poeiras) p.mesh.visible = false;
        const opts = estado.opcoesGuerra || {};
        const fSol = Math.max(0, Number(opts.forcaSolaris ?? 50));
        const fUmb = Math.max(0, Number(opts.forcaUmbra ?? 50));
        const effSol = fSol * (estado.prefeito === 'solaris' ? (1 - estado.revolta / 100) : 1);
        const effUmb = fUmb * (estado.prefeito === 'umbra' ? (1 - estado.revolta / 100) : 1);
        let vencedor;
        if (opts.vencedorForcado === 'solaris' || opts.vencedorForcado === 'umbra') {
          vencedor = opts.vencedorForcado;
        } else if (Math.abs(effSol - effUmb) > 0.001) {
          vencedor = effSol > effUmb ? 'solaris' : 'umbra';
        } else {
          vencedor = estado.prefeito === 'solaris' ? 'umbra' : 'solaris';
        }
        estado.vencedorUltimo = vencedor;
        estado.forcaSolarisUltimo = Math.round(effSol);
        estado.forcaUmbraUltimo = Math.round(effUmb);
        aplicarCorPrefeitura(vencedor);
        aoEvento('vitoria', { x: 0, y: 6.0, z: 0, vencedor });
        if (vfx) {
          vfx.colunaNivel({ x: 0, y: 0.3, z: 0 });
          vfx.emitir(120, {
            x: 0, y: 11.0, z: 0, esfera: [3, 8],
            vida: [1.2, 2.2], tam: [0.1, 0.18], tamFim: 0.0,
            cor: vencedor === 'solaris' ? 0xffc04a : 0x66ffe0, corFim: 0xffffff,
            intensidade: 3.4, gravidade: 4.0, arrasto: 0.8,
          });
        }
        estado.ultimoResultado = `${vencedor === 'solaris' ? 'CIDADE SOLARIS' : 'CIDADE UMBRA'} tomou a Prefeitura!`;
        atualizarMarcadorBonecoJogador();
        if (estado.onFim) estado.onFim(estado);
      }
    } else {
      estado.faseTimer += dt;
      if (estado.faseTimer >= DURACAO_FASE_S) {
        const faseConcluida = estado.faseRotina;
        const prox = FASES_ROTINA[(FASES_ROTINA.indexOf(faseConcluida) + 1) % FASES_ROTINA.length];
        setFaseRotina(prox, cenaVinculada);
        if (aoConcluirFaseCb) aoConcluirFaseCb(faseConcluida, prox);
      }

      for (const u of unidades) {
        if (!u.ativo) continue;
        const p = u.pers.root.position;
        const dCam = Math.hypot(p.x - refCamX, p.z - refCamZ);
        const vis = dCam <= 65;
        u.pers.root.visible = vis;
        u.marcador.ativo = vis;

        const alvo = getAlvoRotina(u.faccao, u.trabalho, estado.faseRotina, u.idx, u.loteCasa, t, true);
        moverPersonagemRotina(u, alvo, dt, 4.2, 2.0 + (u.idx % 3) * 0.4, t, vis);
        if (vis) {
          if (estado.faseRotina === 'manha') u.marcador.texto = '📚';
          else if (estado.faseRotina === 'tarde') u.marcador.texto = ICONES_TRABALHO[u.trabalho] || '⚒';
          else u.marcador.texto = u.idx % 2 === 1 ? '🔥' : '💤';
          u.marcador.pos.set(p.x, 1.95, p.z);
        }
      }

      if (bonecoJogador) {
        const st = bonecoJogador.estadoSnapshot;
        const lote = loteJogadorAtual || obterPosicaoLote(st.faccao, st.lotIdx ?? st.loteLocal ?? 0);
        const alvoJ = getAlvoRotina(st.faccao, st.trabalho, estado.faseRotina, 0, lote, t, false);
        moverPersonagemRotina(bonecoJogador, alvoJ, dt, 4.5, 1.8, t, true);
        atualizarMarcadorBonecoJogador();
      }

      for (const ent of jogadoresOnline.values()) {
        const st = ent.snapshot;
        const alvoO = ent.alvoPos
          ? { x: ent.alvoPos.x, z: ent.alvoPos.z, ageNoLocal: false }
          : getAlvoRotina(st.faccao, st.trabalho || 'fazendeiro', estado.faseRotina, ent.slotIdx, ent.loteCasa, t, false);
        const p = ent.pers.root.position;
        const vis = Math.hypot(p.x - refCamX, p.z - refCamZ) <= 95;
        ent.pers.root.visible = vis;
        ent.marcador.ativo = vis;
        moverPersonagemRotina(ent, alvoO, dt, 4.5, 2.0, t, vis);
        if (vis) ent.marcador.pos.set(p.x, 1.95, p.z);
      }
    }
  }

  return {
    grupo,
    estado,
    lotes,
    marcadores,
    focarJogador,
    focarLoteJogador: focarJogador,
    setBairroAtual,
    getBairroAtual,
    selecionarPorRay,
    setBeaconTutorial,
    setBeaconJogadorOculto,
    setImposto,
    setPeriodo,
    setFaseRotina,
    setAoConcluirFase,
    getProgressoFase,
    getLuz,
    getFogos,
    sincronizarBonecoJogador,
    sincronizarJogadoresOnline,
    atualizarObra,
    animarContribuicaoObra,
    getPosBonecoJogador,
    setPrefeitoFalando,
    iniciarGuerra,
    aplicarResultadoGuerra,
    simularPopulacao,
    simularPorLado,
    definirPopulacaoReinos,
    getPopulacaoSimulada,
    getPopulacaoReinos,
    getNivelInfra,
    getFatorExpansao,
    getRaioExpansao,
    buscarCasaEmPonto,
    obterPosicaoLote,
    garantirMoradorNoMapa,
    obterVagas: chunksCidade.obterVagas,
    getLoteJogador: () => loteJogadorAtual,
    obterEstatisticasChunks: chunksCidade.obterEstatisticas,
    atualizarCamera,
    entradaDungeon,
    posDungeon,
    abaterMobFloresta: (mobId) => combateMundo.abaterMob(mobId),
    posArenaPvp: new THREE.Vector3(0, 0, 24),
    combateMundo,
    atualizar,
  };
}
