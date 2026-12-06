// Combate no Mundo Aberto PS1 · Reinos da Muralha (Fase D - Passo 1)
// - criarBossVoador(tipo): Aurelion (Serafim da Brasa) & Malakor (Wyrm do Abismo)
// - criarSistemaCombateMundo(grupoMapa, texPS1, registrarMarcador, registrarAlvoClick)
//   * 2 Bosses voando no céu das ilhas (y = 16..21m)
//   * Coliseu / Arena PvP na Ilha Central (0, 0, +20)
//   * 16 Mobs Selvagens na borda da floresta (8 Solaris + 8 Umbra) com culling > 75m e respawn 12s
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1, uvCaixa } from './ps1.js';

const NOOP_RAYCAST = () => {};

function criarHitbox(w, h, d, userData) {
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.y = h * 0.5;
  mesh.userData = userData;
  return mesh;
}

// ============================================================================
// 1. BOSSES VOADORES PS1 (REUTILIZÁVEIS NO MUNDO E NA DUNGEON)
// ============================================================================
export function criarBossVoador(tipo = 'aurelion') {
  const ehMalakor = tipo === 'malakor';
  const grupo = new THREE.Group();
  const corpo = new THREE.Group();
  grupo.add(corpo);

  if (!ehMalakor) {
    // ------------------------------------------------------------------------
    // AURELION (Solaris · Serafim da Brasa) — Grifo/Anjo Solar Dourado/Carmesim
    // ------------------------------------------------------------------------
    const matOuro = matPS1(0xf0be42, 'metal');
    const matCarmesim = matPS1(0xa61e2a, 'tecido');
    const matBronze = matPS1(0x8e5c24, 'armadura');
    const matBranco = matPS1(0xfff0cc, 'tecido');
    const matAura = matPS1(0xffc83c, 'ruido', {
      semTextura: true,
      emissive: 0xff9d18,
      emissiveIntensity: 2.2,
      doubleSide: true,
    });
    const matBrasa = matPS1(0xff6b1c, 'ruido', {
      semTextura: true,
      emissive: 0xff4800,
      emissiveIntensity: 2.5,
    });

    // Corpo de grifo/serafim
    const torax = meshPS1(new THREE.BoxGeometry(1.65, 1.35, 2.2), matOuro, 0.5);
    torax.position.set(0, 0.2, 0.25);
    const peito = meshPS1(new THREE.BoxGeometry(1.85, 1.15, 1.15), matCarmesim, 0.5);
    peito.position.set(0, 0.35, 0.9);
    const nucleoSolar = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), matAura);
    nucleoSolar.position.set(0, 0.42, 1.52);

    // Ancas + cauda de penas flamejantes
    const anca = meshPS1(new THREE.BoxGeometry(1.25, 1.0, 1.4), matBronze, 0.5);
    anca.position.set(0, 0.0, -1.1);
    const caudaGrupo = new THREE.Group();
    caudaGrupo.position.set(0, 0.25, -1.75);
    for (let i = -2; i <= 2; i++) {
      const pena = meshPS1(new THREE.BoxGeometry(0.28, 0.1, 1.75 - Math.abs(i) * 0.2), i % 2 === 0 ? matBrasa : matOuro, 0.45);
      pena.position.set(i * 0.22, Math.abs(i) * 0.06, -0.75);
      pena.rotation.y = i * 0.16;
      pena.rotation.x = 0.22;
      caudaGrupo.add(pena);
    }

    // Pescoço e cabeça aquilina com coroa flamejante
    const pescoco = meshPS1(new THREE.CylinderGeometry(0.45, 0.62, 1.1, 6), matOuro, 0.45);
    pescoco.position.set(0, 1.15, 1.15);
    pescoco.rotation.x = 0.25;

    const cabeca = new THREE.Group();
    cabeca.position.set(0, 1.78, 1.48);
    const cranio = meshPS1(new THREE.BoxGeometry(0.88, 0.82, 1.0), matOuro, 0.4);
    const bico = meshPS1(new THREE.ConeGeometry(0.26, 0.72, 4), matBronze, 0.35);
    bico.rotation.x = Math.PI / 2;
    bico.position.set(0, -0.06, 0.78);
    const juba = meshPS1(new THREE.BoxGeometry(1.12, 0.96, 0.75), matCarmesim, 0.45);
    juba.position.set(0, 0.02, -0.22);

    // Olhos incandescentes
    for (const sx of [-0.26, 0.26]) {
      const olho = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), matAura);
      olho.position.set(sx, 0.14, 0.48);
      cabeca.add(olho);
    }

    // Coroa flamejante
    const coroaGrupo = new THREE.Group();
    coroaGrupo.position.set(0, 0.48, 0.0);
    const aroCoroa = meshPS1(new THREE.CylinderGeometry(0.46, 0.42, 0.14, 8), matOuro, 0.35);
    coroaGrupo.add(aroCoroa);
    const chamasCoroa = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 4), i % 2 === 0 ? matAura : matBrasa);
      ponta.position.set(Math.cos(ang) * 0.36, 0.34, Math.sin(ang) * 0.36);
      ponta.rotation.z = -Math.cos(ang) * 0.22;
      ponta.rotation.x = Math.sin(ang) * 0.22;
      coroaGrupo.add(ponta);
      chamasCoroa.push(ponta);
    }
    cabeca.add(cranio, bico, juba, coroaGrupo);

    // Garras frontais e patas traseiras
    for (const sx of [-0.62, 0.62]) {
      const pataF = meshPS1(new THREE.BoxGeometry(0.32, 0.9, 0.36), matOuro, 0.4);
      pataF.position.set(sx, -0.55, 0.95);
      pataF.rotation.x = -0.35;
      const garraF = meshPS1(new THREE.ConeGeometry(0.22, 0.45, 4), matBronze, 0.35);
      garraF.position.set(sx, -0.95, 1.15);
      garraF.rotation.x = Math.PI * 0.65;
      const pataT = meshPS1(new THREE.BoxGeometry(0.36, 0.85, 0.46), matBronze, 0.4);
      pataT.position.set(sx * 0.9, -0.55, -1.05);
      pataT.rotation.x = 0.45;
      corpo.add(pataF, garraF, pataT);
    }

    // Aura emissiva dourada (halo dorsal + runas orbitando)
    const haloGrupo = new THREE.Group();
    haloGrupo.position.set(0, 1.35, -0.15);
    const anelAura = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.085, 5, 12), matAura);
    haloGrupo.add(anelAura);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const raioSp = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matBrasa);
      raioSp.position.set(Math.cos(a) * 1.98, Math.sin(a) * 1.98, 0);
      haloGrupo.add(raioSp);
    }
    const luzAura = new THREE.PointLight(0xffb838, 2.2, 22, 1.5);
    luzAura.position.set(0, 1.0, 0.5);
    corpo.add(haloGrupo, luzAura);

    // 2 Asas articuladas (ombro + ponta)
    const asas = [];
    for (const lado of [-1, 1]) {
      const pivoOmbro = new THREE.Group();
      pivoOmbro.position.set(lado * 0.85, 0.92, 0.35);

      const bracoAsa = meshPS1(new THREE.BoxGeometry(1.9, 0.24, 0.42), matOuro, 0.45);
      bracoAsa.position.set(lado * 0.95, 0.06, 0);

      for (let i = 0; i < 4; i++) {
        const penaInt = meshPS1(
          new THREE.BoxGeometry(0.42, 0.08, 1.55 - i * 0.12),
          i % 2 === 0 ? matCarmesim : matBranco,
          0.45
        );
        penaInt.position.set(lado * (0.42 + i * 0.4), -0.02, -0.78);
        pivoOmbro.add(penaInt);
      }

      const pivoPonta = new THREE.Group();
      pivoPonta.position.set(lado * 1.88, 0.08, 0);
      const antebraco = meshPS1(new THREE.BoxGeometry(2.1, 0.18, 0.34), matOuro, 0.45);
      antebraco.position.set(lado * 1.02, 0, -0.06);
      pivoPonta.add(antebraco);

      for (let i = 0; i < 5; i++) {
        const penaExt = meshPS1(
          new THREE.BoxGeometry(0.4, 0.07, 1.95 - i * 0.24),
          i < 2 ? matBrasa : (i % 2 === 0 ? matOuro : matCarmesim),
          0.45
        );
        penaExt.position.set(lado * (0.35 + i * 0.42), -0.02, -0.95 + i * 0.08);
        penaExt.rotation.y = lado * -0.14;
        pivoPonta.add(penaExt);
      }

      pivoOmbro.add(bracoAsa, pivoPonta);
      corpo.add(pivoOmbro);
      asas.push({ lado, pivoOmbro, pivoPonta });
    }

    corpo.add(torax, peito, nucleoSolar, anca, caudaGrupo, pescoco, cabeca);

    function atualizar(dt, t) {
      const batida = Math.sin(t * 4.4);
      const batidaPonta = Math.sin(t * 4.4 - 0.55);
      for (const a of asas) {
        a.pivoOmbro.rotation.z = a.lado * (0.18 + batida * 0.48);
        a.pivoPonta.rotation.z = a.lado * (batidaPonta * 0.42 - 0.1);
      }
      corpo.position.y = Math.sin(t * 2.6) * 0.24;
      corpo.rotation.x = Math.sin(t * 2.2) * 0.07;
      caudaGrupo.rotation.x = Math.sin(t * 3.8) * 0.14;
      haloGrupo.rotation.z = t * 1.1;
      const pulso = 1 + Math.sin(t * 6.0) * 0.12;
      nucleoSolar.scale.setScalar(pulso);
      for (let i = 0; i < chamasCoroa.length; i++) {
        chamasCoroa[i].scale.y = 0.85 + Math.sin(t * 10 + i * 1.3) * 0.24;
      }
    }

    return { grupo, root: grupo, tipo: 'aurelion', atualizar };
  }

  // --------------------------------------------------------------------------
  // MALAKOR (Umbra · Wyrm do Abismo) — Dragão Espectral Roxo-Escuro/Ciano
  // --------------------------------------------------------------------------
  const matEscama = matPS1(0x28183e, 'pedra');
  const matObsidiana = matPS1(0x161024, 'pedra');
  const matVentre = matPS1(0x3a2a64, 'manto_arcano');
  const matMembrana = matPS1(0x321c5e, 'manto_arcano', {
    doubleSide: true,
    emissive: 0x163c58,
    emissiveIntensity: 0.55,
  });
  const matCiano = matPS1(0x46ffe8, 'ruido', {
    semTextura: true,
    emissive: 0x20e2c8,
    emissiveIntensity: 2.3,
  });

  // Tronco dracônico
  const tronco = meshPS1(new THREE.BoxGeometry(1.45, 1.15, 2.6), matEscama, 0.5);
  tronco.position.set(0, 0.15, 0.1);
  const peitoral = meshPS1(new THREE.BoxGeometry(1.55, 0.85, 1.6), matVentre, 0.5);
  peitoral.position.set(0, -0.15, 0.45);

  // Cristais ciano emissivos no dorso
  const cristaisDorsais = [];
  for (let i = 0; i < 4; i++) {
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72 - i * 0.08, 4), matCiano);
    cr.position.set(0, 0.92, 0.9 - i * 0.65);
    cr.rotation.x = -0.35;
    corpo.add(cr);
    cristaisDorsais.push(cr);
  }

  // Pescoço sinuoso e cabeça de wyrm
  const pescocoG = new THREE.Group();
  pescocoG.position.set(0, 0.45, 1.35);
  const pescoco1 = meshPS1(new THREE.BoxGeometry(0.86, 0.82, 1.15), matEscama, 0.45);
  pescoco1.position.set(0, 0.35, 0.45);
  pescoco1.rotation.x = -0.38;
  const pescoco2 = meshPS1(new THREE.BoxGeometry(0.76, 0.72, 1.0), matObsidiana, 0.45);
  pescoco2.position.set(0, 0.82, 1.05);
  pescoco2.rotation.x = -0.15;

  const cabecaG = new THREE.Group();
  cabecaG.position.set(0, 1.05, 1.65);
  const cranioW = meshPS1(new THREE.BoxGeometry(0.95, 0.72, 1.15), matEscama, 0.4);
  const focinho = meshPS1(new THREE.BoxGeometry(0.62, 0.44, 0.95), matObsidiana, 0.4);
  focinho.position.set(0, -0.06, 0.82);
  const mandibula = meshPS1(new THREE.BoxGeometry(0.54, 0.22, 0.82), matVentre, 0.4);
  mandibula.position.set(0, -0.32, 0.74);
  mandibula.rotation.x = 0.16;

  // Chifres e olhos/cristal frontal ciano emissivos
  for (const sx of [-1, 1]) {
    const olhoW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.16), matCiano);
    olhoW.position.set(sx * 0.34, 0.12, 0.56);
    const chifre = meshPS1(new THREE.ConeGeometry(0.16, 1.25, 4), matObsidiana, 0.35);
    chifre.position.set(sx * 0.38, 0.45, -0.45);
    chifre.rotation.x = -0.95;
    chifre.rotation.z = sx * -0.25;
    cabecaG.add(olhoW, chifre);
  }
  const cristalTesta = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), matCiano);
  cristalTesta.position.set(0, 0.36, 0.45);
  cabecaG.add(cranioW, focinho, mandibula, cristalTesta);
  pescocoG.add(pescoco1, pescoco2, cabecaG);

  // Patas dracônicas dobradas em voo
  for (const sx of [-0.68, 0.68]) {
    const garraD = meshPS1(new THREE.BoxGeometry(0.32, 0.85, 0.38), matObsidiana, 0.4);
    garraD.position.set(sx, -0.58, 0.75);
    garraD.rotation.x = 0.52;
    const garraT = meshPS1(new THREE.BoxGeometry(0.34, 0.8, 0.42), matObsidiana, 0.4);
    garraT.position.set(sx * 0.9, -0.55, -0.95);
    garraT.rotation.x = 0.65;
    corpo.add(garraD, garraT);
  }

  // Cauda longa segmentada ondulando (6 segmentos hierárquicos)
  const segmentosCauda = [];
  let paiCauda = corpo;
  for (let i = 0; i < 6; i++) {
    const segG = new THREE.Group();
    segG.position.set(0, i === 0 ? 0.08 : 0, i === 0 ? -1.25 : -0.92);
    const raioSeg = 0.52 - i * 0.065;
    const malhaSeg = meshPS1(
      new THREE.BoxGeometry(raioSeg * 1.45, raioSeg * 1.25, 0.98),
      i % 2 === 0 ? matEscama : matObsidiana,
      0.4
    );
    malhaSeg.position.z = -0.46;
    segG.add(malhaSeg);
    if (i < 5) {
      const esp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38 - i * 0.04, 4), matCiano);
      esp.position.set(0, raioSeg * 0.82, -0.45);
      esp.rotation.x = -0.35;
      segG.add(esp);
    } else {
      const aguilhao = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 4), matCiano);
      aguilhao.rotation.x = -Math.PI / 2;
      aguilhao.position.set(0, 0, -1.25);
      segG.add(aguilhao);
    }
    paiCauda.add(segG);
    segmentosCauda.push(segG);
    paiCauda = segG;
  }

  // 2 Asas membranosas articuladas
  const asasWyrm = [];
  for (const lado of [-1, 1]) {
    const pivoOmbro = new THREE.Group();
    pivoOmbro.position.set(lado * 0.72, 0.62, 0.48);

    const osso1 = meshPS1(new THREE.BoxGeometry(1.95, 0.2, 0.24), matObsidiana, 0.4);
    osso1.position.set(lado * 0.96, 0, 0.05);
    const memb1 = meshPS1(new THREE.BoxGeometry(1.9, 0.06, 1.65), matMembrana, 0.6);
    memb1.position.set(lado * 0.95, -0.04, -0.82);

    const pivoPonta = new THREE.Group();
    pivoPonta.position.set(lado * 1.92, 0, 0.04);
    const osso2 = meshPS1(new THREE.BoxGeometry(2.25, 0.16, 0.2), matObsidiana, 0.4);
    osso2.position.set(lado * 1.12, 0, -0.14);
    osso2.rotation.y = lado * -0.18;
    const memb2 = meshPS1(new THREE.BoxGeometry(2.15, 0.06, 1.35), matMembrana, 0.6);
    memb2.position.set(lado * 1.05, -0.04, -0.85);
    memb2.rotation.y = lado * -0.18;
    const garraAsa = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 4), matCiano);
    garraAsa.position.set(0, 0.06, 0.24);
    garraAsa.rotation.x = Math.PI * 0.42;

    pivoPonta.add(osso2, memb2, garraAsa);
    pivoOmbro.add(osso1, memb1, pivoPonta);
    corpo.add(pivoOmbro);
    asasWyrm.push({ lado, pivoOmbro, pivoPonta });
  }

  const luzWyrm = new THREE.PointLight(0x38ffe8, 2.0, 22, 1.5);
  luzWyrm.position.set(0, 0.8, 1.2);
  corpo.add(tronco, peitoral, pescocoG, luzWyrm);

  function atualizar(dt, t) {
    const batida = Math.sin(t * 3.8);
    const dobra = Math.sin(t * 3.8 - 0.65);
    for (const a of asasWyrm) {
      a.pivoOmbro.rotation.z = a.lado * (0.14 + batida * 0.46);
      a.pivoPonta.rotation.z = a.lado * (dobra * 0.45 - 0.12);
    }
    corpo.position.y = Math.sin(t * 2.2) * 0.28;
    corpo.rotation.x = Math.sin(t * 2.0) * 0.08;
    pescocoG.rotation.y = Math.sin(t * 2.5) * 0.1;
    mandibula.rotation.x = 0.14 + Math.max(0, Math.sin(t * 3.1)) * 0.14;

    for (let i = 0; i < segmentosCauda.length; i++) {
      segmentosCauda[i].rotation.y = Math.sin(t * 4.2 - i * 0.75) * (0.2 + i * 0.03);
      segmentosCauda[i].rotation.x = Math.cos(t * 3.1 - i * 0.6) * 0.08;
    }
    const pulso = 1 + Math.sin(t * 5.2) * 0.14;
    cristalTesta.scale.setScalar(pulso);
    for (let i = 0; i < cristaisDorsais.length; i++) {
      cristaisDorsais[i].scale.y = 0.9 + Math.sin(t * 5.2 + i) * 0.14;
    }
  }

  return { grupo, root: grupo, tipo: 'malakor', atualizar };
}

// ============================================================================
// 2. ARENA PVP / COLISEU DA ILHA ÚNICA (0, 0, +24)
// ============================================================================
function criarColiseuPvP(grupoMapa, registrarMarcador, registrarAlvoClick) {
  const arena = new THREE.Group();
  arena.position.set(0, 0, 24);

  const matPedra = matPS1(0x7c7482, 'pedra');
  const matPedraEsc = matPS1(0x4b4454, 'pedra');
  const matPedraClara = matPS1(0x9b92a0, 'pedra');
  const matAreia = matPS1(0xb89660, 'chao_pedra');
  const matFerro = matPS1(0x3b3e48, 'metal');
  const matMadeira = matPS1(0x634024, 'madeira');
  const matOuro = matPS1(0xf0c456, 'metal');
  const matCiano = matPS1(0x4ee8ff, 'metal');
  const matSolaris = matPS1(0xb8242e, 'tecido', { doubleSide: true });
  const matUmbra = matPS1(0x2848b8, 'manto_arcano', { doubleSide: true });
  const matChama = matPS1(0xff8e24, 'ruido', {
    semTextura: true,
    emissive: 0xff6210,
    emissiveIntensity: 2.3,
  });

  // Base e piso de areia central
  const basePedra = meshPS1(new THREE.CylinderGeometry(6.7, 7.0, 0.22, 16), matPedraEsc, 1.2, { castShadow: false });
  basePedra.position.y = 0.11;
  const pisoAreia = meshPS1(new THREE.CylinderGeometry(4.45, 4.45, 0.1, 14), matAreia, 1.1, { castShadow: false });
  pisoAreia.position.y = 0.24;
  const anelCentro = meshPS1(new THREE.CylinderGeometry(1.35, 1.35, 0.12, 8), matPedraClara, 0.8, { castShadow: false });
  anelCentro.position.y = 0.25;
  const meiaSol = meshPS1(new THREE.BoxGeometry(0.55, 0.04, 2.2), matSolaris, 0.5, { castShadow: false });
  meiaSol.position.set(-0.4, 0.31, 0);
  const meiaUmb = meshPS1(new THREE.BoxGeometry(0.55, 0.04, 2.2), matUmbra, 0.5, { castShadow: false });
  meiaUmb.position.set(0.4, 0.31, 0);
  arena.add(basePedra, pisoAreia, anelCentro, meiaSol, meiaUmb);

  // Arquibancadas em 12 setores (deixando entradas abertas no Norte -Z e Sul +Z)
  const SETORES = 12;
  for (let i = 0; i < SETORES; i++) {
    const ang = (i / SETORES) * Math.PI * 2;
    const sn = Math.sin(ang);
    const cs = Math.cos(ang);
    // Pula portões Norte (cs ≈ -1, sn ≈ 0) e Sul (cs ≈ +1, sn ≈ 0)
    if (Math.abs(sn) < 0.35) continue;

    const bloco = new THREE.Group();
    bloco.rotation.y = -ang + Math.PI / 2;

    const degrau1 = meshPS1(new THREE.BoxGeometry(2.9, 0.65, 1.1), matPedra, 0.85);
    degrau1.position.set(0, 0.44, 5.15);
    const degrau2 = meshPS1(new THREE.BoxGeometry(3.2, 1.25, 1.15), matPedraEsc, 0.85);
    degrau2.position.set(0, 0.74, 6.15);
    const mureta = meshPS1(new THREE.BoxGeometry(3.25, 0.45, 0.32), matPedraClara, 0.7);
    mureta.position.set(0, 1.56, 6.58);

    bloco.add(degrau1, degrau2, mureta);
    arena.add(bloco);
  }

  // 8 Colunas + 4 Tochas Acesas nos pilares das entradas
  const chamas = [];
  const tochasAngs = [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rx = Math.cos(a) * 6.35;
    const rz = Math.sin(a) * 6.35;

    const col = meshPS1(new THREE.CylinderGeometry(0.28, 0.34, 3.1, 6), matPedraClara, 0.7);
    col.position.set(rx, 1.75, rz);
    const cap = meshPS1(new THREE.BoxGeometry(0.82, 0.32, 0.82), matPedraEsc, 0.6);
    cap.position.set(rx, 3.4, rz);
    arena.add(col, cap);

    if (i % 2 === 0) {
      // Tocha acesa no topo de 4 colunas principais (diagonais perto dos acessos)
      const suporte = meshPS1(new THREE.CylinderGeometry(0.26, 0.14, 0.32, 6), matFerro, 0.4);
      suporte.position.set(rx, 3.72, rz);
      const chama = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 5), matChama);
      chama.position.set(rx, 4.18, rz);
      arena.add(suporte, chama);
      chamas.push({ chama, fase: tochasAngs[i >> 1] });
    }
  }

  // Luz quente compartilhada no centro da arena para iluminar as tochas à noite
  const luzArena = new THREE.PointLight(0xff8e2e, 1.6, 18, 1.6);
  luzArena.position.set(0, 4.2, 0);
  arena.add(luzArena);

  // Estandartes Solaris (Oeste -X) e Umbra (Leste +X)
  const panosBandeira = [];
  for (const lado of [-1, 1]) {
    const ehSol = lado < 0;
    const matPano = ehSol ? matSolaris : matUmbra;
    const matPonta = ehSol ? matOuro : matCiano;
    for (const zOff of [-2.2, 2.2]) {
      const mastro = meshPS1(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 5), matMadeira, 0.5);
      mastro.position.set(lado * 6.45, 2.2, zOff);
      const travessa = meshPS1(new THREE.BoxGeometry(0.12, 0.1, 1.15), matFerro, 0.4);
      travessa.position.set(lado * 6.1, 4.1, zOff);
      travessa.rotation.y = Math.PI / 2;
      const ponta = meshPS1(new THREE.OctahedronGeometry(0.18, 0), matPonta, 0.3);
      ponta.position.set(lado * 6.45, 4.5, zOff);
      const pano = meshPS1(new THREE.BoxGeometry(0.06, 1.65, 0.92), matPano, 0.5);
      pano.position.set(lado * 5.9, 3.22, zOff);
      arena.add(mastro, travessa, ponta, pano);
      panosBandeira.push({ pano, lado, fase: zOff });
    }
  }

  const hitbox = criarHitbox(13.2, 4.0, 13.2, {
    tipoClick: 'arena_pvp',
    nome: '⚔ Arena PvP',
  });
  arena.add(hitbox);

  grupoMapa.add(arena);
  if (registrarAlvoClick) registrarAlvoClick(hitbox);
  if (registrarMarcador) {
    registrarMarcador('arena_pvp', '⚔ ARENA PVP', new THREE.Vector3(0, 5.2, 24), 'dungeon');
  }

  function atualizar(t, ehNoite) {
    for (let i = 0; i < chamas.length; i++) {
      const c = chamas[i];
      c.chama.scale.set(1, 0.85 + Math.sin(t * 11 + c.fase * 3) * 0.25, 1);
      c.chama.rotation.y = t * 2.4;
    }
    luzArena.intensity = (ehNoite ? 2.4 : 1.1) + Math.sin(t * 9.5) * 0.22;
    for (const b of panosBandeira) {
      b.pano.rotation.z = b.lado * 0.06 + Math.sin(t * 2.8 + b.fase) * 0.08;
    }
  }

  return { grupo: arena, hitbox, atualizar };
}

// ============================================================================
// 3. MOBS SELVAGENS PS1 DA FLORESTA (8 POR ILHA = 16 TOTAL)
// ============================================================================
const CATALOGO_MOBS = [
  { tipoMob: 'javali', nome: '🐗 Javali', recompensaOuro: 18, recompensaXp: 25, vel: 2.3, hit: [1.5, 1.3, 1.8] },
  { tipoMob: 'lobo', nome: '🐺 Lobo Cinzento', recompensaOuro: 24, recompensaXp: 35, vel: 3.1, hit: [1.5, 1.4, 1.9] },
  { tipoMob: 'slime', nome: '🟢 Slime de Musgo', recompensaOuro: 14, recompensaXp: 20, vel: 1.5, hit: [1.4, 1.3, 1.4] },
  { tipoMob: 'ente', nome: '🌳 Ente Ancião', recompensaOuro: 36, recompensaXp: 55, vel: 1.2, hit: [1.9, 2.8, 1.9] },
];

function criarFabricaMobs() {
  const mat = {
    javaliPele: matPS1(0x523424, 'tecido'),
    javaliCrina: matPS1(0x2c1b12, 'tecido'),
    javaliFocinho: matPS1(0x9a6258, 'pele'),
    marfim: matPS1(0xe8dec2, 'ruido'),
    loboPele: matPS1(0x767c86, 'tecido'),
    loboBarriga: matPS1(0xb8bec6, 'tecido'),
    olhoAmbar: matPS1(0xffb830, 'ruido', { semTextura: true, emissive: 0xff9210, emissiveIntensity: 1.8 }),
    slimeExt: new THREE.MeshLambertMaterial({
      color: 0x4ca838,
      transparent: true,
      opacity: 0.82,
      flatShading: true,
    }),
    slimeNucleo: matPS1(0x204d1e, 'ruido'),
    slimeCogumelo: matPS1(0xc43c2c, 'tecido'),
    enteTronco: matPS1(0x4b3320, 'madeira'),
    enteCopa: matPS1(0x2f5f2e, 'tecido'),
    enteOlho: matPS1(0x5effb8, 'ruido', { semTextura: true, emissive: 0x26e896, emissiveIntensity: 2.0 }),
    olhoPreto: matPS1(0x141016, 'ruido', { semTextura: true }),
  };

  // Geometrias compartilhadas por espécie (economia de draw/memória)
  const geo = {
    javCorpo: uvCaixa(new THREE.BoxGeometry(0.68, 0.56, 0.96), 0.4),
    javCab: uvCaixa(new THREE.BoxGeometry(0.54, 0.46, 0.46), 0.35),
    javFoc: uvCaixa(new THREE.BoxGeometry(0.32, 0.24, 0.22), 0.3),
    javPresa: uvCaixa(new THREE.ConeGeometry(0.055, 0.26, 4), 0.25),
    javCrina: uvCaixa(new THREE.BoxGeometry(0.16, 0.22, 0.72), 0.3),
    pata: uvCaixa(new THREE.BoxGeometry(0.16, 0.34, 0.16), 0.3),

    loboCorpo: uvCaixa(new THREE.BoxGeometry(0.52, 0.48, 0.96), 0.4),
    loboCab: uvCaixa(new THREE.BoxGeometry(0.42, 0.38, 0.46), 0.35),
    loboFoc: uvCaixa(new THREE.BoxGeometry(0.24, 0.2, 0.34), 0.3),
    loboOrelha: uvCaixa(new THREE.ConeGeometry(0.1, 0.24, 4), 0.25),
    loboCauda: uvCaixa(new THREE.BoxGeometry(0.16, 0.16, 0.54), 0.3),
    loboOlho: new THREE.BoxGeometry(0.08, 0.06, 0.06),

    slimeCorpo: new THREE.BoxGeometry(0.9, 0.72, 0.9),
    slimeNuc: uvCaixa(new THREE.BoxGeometry(0.44, 0.36, 0.44), 0.3),
    slimeOlho: new THREE.BoxGeometry(0.12, 0.14, 0.08),
    slimeCogu: uvCaixa(new THREE.ConeGeometry(0.18, 0.16, 5), 0.25),

    enteTronco: uvCaixa(new THREE.CylinderGeometry(0.34, 0.48, 1.55, 6), 0.5),
    enteCopa: uvCaixa(new THREE.DodecahedronGeometry(0.85, 0), 0.7),
    enteBraco: uvCaixa(new THREE.BoxGeometry(0.22, 0.95, 0.22), 0.4),
    entePerna: uvCaixa(new THREE.BoxGeometry(0.26, 0.62, 0.32), 0.4),
    enteOlho: new THREE.BoxGeometry(0.14, 0.1, 0.08),
  };

  function criarMesh(g, m) {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  return function instanciarMob(tipoMob) {
    const root = new THREE.Group();
    const anim = new THREE.Group();
    root.add(anim);

    if (tipoMob === 'javali') {
      const corpo = criarMesh(geo.javCorpo, mat.javaliPele);
      corpo.position.y = 0.5;
      const crina = criarMesh(geo.javCrina, mat.javaliCrina);
      crina.position.set(0, 0.85, -0.04);
      const cab = criarMesh(geo.javCab, mat.javaliPele);
      cab.position.set(0, 0.54, 0.58);
      const foc = criarMesh(geo.javFoc, mat.javaliFocinho);
      foc.position.set(0, 0.46, 0.86);
      for (const sx of [-0.14, 0.14]) {
        const presa = criarMesh(geo.javPresa, mat.marfim);
        presa.position.set(sx, 0.52, 0.92);
        presa.rotation.x = 0.65;
        presa.rotation.z = sx > 0 ? -0.35 : 0.35;
        anim.add(presa);
      }
      const patas = [];
      for (const [px, pz] of [[-0.22, 0.32], [0.22, 0.32], [-0.22, -0.32], [0.22, -0.32]]) {
        const p = criarMesh(geo.pata, mat.javaliCrina);
        p.position.set(px, 0.17, pz);
        anim.add(p);
        patas.push(p);
      }
      anim.add(corpo, crina, cab, foc);
      return {
        root,
        animar: (t, andando) => {
          const amp = andando ? 0.38 : 0.04;
          for (let i = 0; i < patas.length; i++) {
            patas[i].rotation.x = Math.sin(t * 9 + (i % 2 === 0 ? 0 : Math.PI)) * amp;
          }
          anim.position.y = andando ? Math.abs(Math.sin(t * 9)) * 0.07 : 0;
        },
      };
    }

    if (tipoMob === 'lobo') {
      const corpo = criarMesh(geo.loboCorpo, mat.loboPele);
      corpo.position.y = 0.54;
      const cab = criarMesh(geo.loboCab, mat.loboPele);
      cab.position.set(0, 0.72, 0.56);
      const foc = criarMesh(geo.loboFoc, mat.loboBarriga);
      foc.position.set(0, 0.64, 0.86);
      for (const sx of [-0.14, 0.14]) {
        const or = criarMesh(geo.loboOrelha, mat.loboPele);
        or.position.set(sx, 0.98, 0.48);
        const ol = new THREE.Mesh(geo.loboOlho, mat.olhoAmbar);
        ol.position.set(sx * 0.9, 0.76, 0.78);
        anim.add(or, ol);
      }
      const cauda = criarMesh(geo.loboCauda, mat.loboBarriga);
      cauda.position.set(0, 0.66, -0.66);
      cauda.rotation.x = 0.52;
      const patas = [];
      for (const [px, pz] of [[-0.18, 0.34], [0.18, 0.34], [-0.18, -0.34], [0.18, -0.34]]) {
        const p = criarMesh(geo.pata, mat.loboPele);
        p.position.set(px, 0.22, pz);
        anim.add(p);
        patas.push(p);
      }
      anim.add(corpo, cab, foc, cauda);
      return {
        root,
        animar: (t, andando) => {
          const amp = andando ? 0.48 : 0.05;
          for (let i = 0; i < patas.length; i++) {
            patas[i].rotation.x = Math.sin(t * 11 + (i < 2 ? 0 : Math.PI)) * amp;
          }
          cauda.rotation.y = Math.sin(t * 6) * 0.25;
          anim.position.y = andando ? Math.abs(Math.sin(t * 11)) * 0.08 : 0;
        },
      };
    }

    if (tipoMob === 'slime') {
      const ext = new THREE.Mesh(geo.slimeCorpo, mat.slimeExt);
      ext.position.y = 0.38;
      ext.castShadow = true;
      const nuc = criarMesh(geo.slimeNuc, mat.slimeNucleo);
      nuc.position.y = 0.34;
      const cogu = criarMesh(geo.slimeCogu, mat.slimeCogumelo);
      cogu.position.set(0.18, 0.8, -0.1);
      for (const sx of [-0.18, 0.18]) {
        const ol = new THREE.Mesh(geo.slimeOlho, mat.olhoPreto);
        ol.position.set(sx, 0.42, 0.44);
        anim.add(ol);
      }
      anim.add(ext, nuc, cogu);
      return {
        root,
        animar: (t, andando) => {
          const v = andando ? 6.5 : 3.2;
          const q = Math.abs(Math.sin(t * v));
          anim.position.y = andando ? q * 0.34 : q * 0.06;
          anim.scale.set(1 + (1 - q) * 0.12, 0.86 + q * 0.22, 1 + (1 - q) * 0.12);
        },
      };
    }

    // Ente Ancião
    const tronco = criarMesh(geo.enteTronco, mat.enteTronco);
    tronco.position.y = 1.25;
    const copa = criarMesh(geo.enteCopa, mat.enteCopa);
    copa.position.set(0, 2.3, 0);
    copa.scale.set(1.15, 0.85, 1.05);
    const bracoE = criarMesh(geo.enteBraco, mat.enteTronco);
    bracoE.position.set(-0.56, 1.38, 0);
    bracoE.rotation.z = 0.22;
    const bracoD = criarMesh(geo.enteBraco, mat.enteTronco);
    bracoD.position.set(0.56, 1.38, 0);
    bracoD.rotation.z = -0.22;
    const pernaE = criarMesh(geo.entePerna, mat.enteTronco);
    pernaE.position.set(-0.22, 0.31, 0);
    const pernaD = criarMesh(geo.entePerna, mat.enteTronco);
    pernaD.position.set(0.22, 0.31, 0);
    for (const sx of [-0.15, 0.15]) {
      const ol = new THREE.Mesh(geo.enteOlho, mat.enteOlho);
      ol.position.set(sx, 1.56, 0.38);
      anim.add(ol);
    }
    anim.add(tronco, copa, bracoE, bracoD, pernaE, pernaD);
    return {
      root,
      animar: (t, andando) => {
        const amp = andando ? 0.32 : 0.06;
        pernaE.rotation.x = Math.sin(t * 4.5) * amp;
        pernaD.rotation.x = -Math.sin(t * 4.5) * amp;
        bracoE.rotation.x = -Math.sin(t * 4.5) * amp * 0.8;
        bracoD.rotation.x = Math.sin(t * 4.5) * amp * 0.8;
        copa.rotation.z = Math.sin(t * 2.1) * 0.05;
      },
    };
  };
}

// ============================================================================
// 3B. MOBS LOW-POLY LEVES DAS ONDAS DA DUNGEON (ESQUELETO · ARANHA · GOLEM)
// ============================================================================
export function criarMobDungeon(tipo = 'esqueleto') {
  const root = new THREE.Group();
  const anim = new THREE.Group();
  root.add(anim);

  if (tipo === 'aranha') {
    const matCorpo = matPS1(0x281938, 'pedra');
    const matPata = matPS1(0x1b1126, 'pedra');
    const matOlho = matPS1(0x8cff40, 'ruido', { semTextura: true, emissive: 0x5ce020, emissiveIntensity: 2.2 });

    const abd = meshPS1(new THREE.DodecahedronGeometry(0.55, 0), matCorpo, 0.5);
    abd.position.set(0, 0.56, -0.42);
    abd.scale.set(1.0, 0.85, 1.25);
    const cef = meshPS1(new THREE.BoxGeometry(0.52, 0.36, 0.48), matPata, 0.4);
    cef.position.set(0, 0.45, 0.25);
    for (const sx of [-0.14, 0.14]) {
      const olho = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.08), matOlho);
      olho.position.set(sx, 0.5, 0.5);
      anim.add(olho);
    }
    const patas = [];
    for (let i = 0; i < 6; i++) {
      const lado = i % 2 === 0 ? -1 : 1;
      const fila = Math.floor(i / 2) - 1;
      const pivo = new THREE.Group();
      pivo.position.set(lado * 0.28, 0.42, 0.1 + fila * 0.24);
      const seg = meshPS1(new THREE.BoxGeometry(0.68, 0.1, 0.1), matPata, 0.35);
      seg.position.set(lado * 0.34, -0.14, 0);
      seg.rotation.z = lado * -0.45;
      pivo.add(seg);
      anim.add(pivo);
      patas.push({ pivo, lado, fase: i * 1.1 });
    }
    anim.add(abd, cef);
    return {
      root,
      animar: (t, andando = true) => {
        const amp = andando ? 0.28 : 0.08;
        for (const p of patas) {
          p.pivo.rotation.y = Math.sin(t * 9 + p.fase) * amp;
        }
        anim.position.y = Math.abs(Math.sin(t * 5)) * 0.06;
      },
    };
  }

  if (tipo === 'golem') {
    const matPedra = matPS1(0x4b4656, 'pedra');
    const matEscura = matPS1(0x282430, 'pedra');
    const matNucleo = matPS1(0xff4c28, 'ruido', { semTextura: true, emissive: 0xff3014, emissiveIntensity: 2.3 });

    const tronco = meshPS1(new THREE.BoxGeometry(1.38, 1.32, 0.92), matPedra, 0.6);
    tronco.position.y = 1.65;
    const peitoNucleo = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), matNucleo);
    peitoNucleo.position.set(0, 1.66, 0.46);
    const cab = meshPS1(new THREE.BoxGeometry(0.68, 0.56, 0.62), matEscura, 0.45);
    cab.position.set(0, 2.52, 0.12);
    for (const sx of [-0.15, 0.15]) {
      const olho = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), matNucleo);
      olho.position.set(sx, 2.54, 0.45);
      anim.add(olho);
    }
    const ombroE = meshPS1(new THREE.BoxGeometry(0.56, 0.56, 0.58), matEscura, 0.45);
    ombroE.position.set(-0.96, 2.08, 0);
    const ombroD = meshPS1(new THREE.BoxGeometry(0.56, 0.56, 0.58), matEscura, 0.45);
    ombroD.position.set(0.96, 2.08, 0);
    const bracoE = meshPS1(new THREE.BoxGeometry(0.44, 1.15, 0.46), matPedra, 0.5);
    bracoE.position.set(-0.98, 1.25, 0.1);
    const bracoD = meshPS1(new THREE.BoxGeometry(0.44, 1.15, 0.46), matPedra, 0.5);
    bracoD.position.set(0.98, 1.25, 0.1);
    const pernaE = meshPS1(new THREE.BoxGeometry(0.48, 0.92, 0.52), matEscura, 0.5);
    pernaE.position.set(-0.36, 0.48, 0);
    const pernaD = meshPS1(new THREE.BoxGeometry(0.48, 0.92, 0.52), matEscura, 0.5);
    pernaD.position.set(0.36, 0.48, 0);
    anim.add(tronco, peitoNucleo, cab, ombroE, ombroD, bracoE, bracoD, pernaE, pernaD);
    return {
      root,
      animar: (t) => {
        const bal = Math.sin(t * 2.8);
        bracoE.rotation.x = bal * 0.24 - 0.15;
        bracoD.rotation.x = -bal * 0.24 - 0.15;
        peitoNucleo.scale.setScalar(1 + Math.sin(t * 5.5) * 0.16);
        anim.position.y = Math.abs(Math.sin(t * 2.8)) * 0.05;
      },
    };
  }

  // Padrão: Esqueleto low-poly
  const matOsso = matPS1(0xd8d2c0, 'ruido');
  const matManto = matPS1(0x3a244e, 'manto_arcano');
  const matFerro = matPS1(0x6e7688, 'metal');
  const matOlhoEsq = matPS1(0x55ffe0, 'ruido', { semTextura: true, emissive: 0x30e0ff, emissiveIntensity: 2.0 });

  const torax = meshPS1(new THREE.BoxGeometry(0.56, 0.72, 0.34), matOsso, 0.4);
  torax.position.y = 1.18;
  const capa = meshPS1(new THREE.BoxGeometry(0.68, 0.78, 0.14), matManto, 0.45);
  capa.position.set(0, 1.15, -0.22);
  const cranio = meshPS1(new THREE.BoxGeometry(0.46, 0.46, 0.46), matOsso, 0.35);
  cranio.position.set(0, 1.82, 0.02);
  for (const sx of [-0.11, 0.11]) {
    const ol = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), matOlhoEsq);
    ol.position.set(sx, 1.84, 0.26);
    anim.add(ol);
  }
  const bracoE = meshPS1(new THREE.BoxGeometry(0.16, 0.62, 0.16), matOsso, 0.35);
  bracoE.position.set(-0.4, 1.18, 0.05);
  const bracoD = new THREE.Group();
  bracoD.position.set(0.4, 1.4, 0.05);
  const ossoBrD = meshPS1(new THREE.BoxGeometry(0.16, 0.62, 0.16), matOsso, 0.35);
  ossoBrD.position.y = -0.24;
  const espada = meshPS1(new THREE.BoxGeometry(0.08, 0.76, 0.12), matFerro, 0.3);
  espada.position.set(0, -0.45, 0.36);
  espada.rotation.x = Math.PI * 0.42;
  bracoD.add(ossoBrD, espada);

  const pernaE = meshPS1(new THREE.BoxGeometry(0.18, 0.74, 0.18), matOsso, 0.35);
  pernaE.position.set(-0.16, 0.4, 0);
  const pernaD = meshPS1(new THREE.BoxGeometry(0.18, 0.74, 0.18), matOsso, 0.35);
  pernaD.position.set(0.16, 0.4, 0);
  anim.add(torax, capa, cranio, bracoE, bracoD, pernaE, pernaD);
  return {
    root,
    animar: (t) => {
      bracoD.rotation.x = Math.sin(t * 4.2) * 0.32 - 0.3;
      bracoE.rotation.x = -Math.sin(t * 4.2) * 0.22;
      cranio.rotation.y = Math.sin(t * 2.1) * 0.12;
      anim.position.y = Math.abs(Math.sin(t * 4.2)) * 0.04;
    },
  };
}

// ============================================================================
// 4. SISTEMA COMPLETO DE COMBATE NO MUNDO
// ============================================================================
export function criarSistemaCombateMundo(grupoMapa, texPS1, registrarMarcador, registrarAlvoClick) {
  // 1) 2 Bosses Voadores orbitando o céu de cada ilha (y = 16..21m)
  const aurelion = criarBossVoador('aurelion');
  const hitAurelion = criarHitbox(5.6, 4.4, 5.6, {
    tipoClick: 'boss_mundo',
    bossId: 'aurelion',
    nome: '🔥 Aurelion · Serafim da Brasa',
    faccao: 'solaris',
  });
  hitAurelion.position.y = 0.2;
  aurelion.grupo.add(hitAurelion);
  grupoMapa.add(aurelion.grupo);
  if (registrarAlvoClick) registrarAlvoClick(hitAurelion);
  const marcAurelion = registrarMarcador
    ? registrarMarcador('boss_aurelion', '🔥 AURELION · BOSS SOLARIS', new THREE.Vector3(-32, 21.5, 16), 'obra_sol')
    : null;

  const malakor = criarBossVoador('malakor');
  const hitMalakor = criarHitbox(5.8, 4.2, 6.4, {
    tipoClick: 'boss_mundo',
    bossId: 'malakor',
    nome: '🌌 Malakor · Wyrm do Abismo',
    faccao: 'umbra',
  });
  hitMalakor.position.y = 0.1;
  malakor.grupo.add(hitMalakor);
  grupoMapa.add(malakor.grupo);
  if (registrarAlvoClick) registrarAlvoClick(hitMalakor);
  const marcMalakor = registrarMarcador
    ? registrarMarcador('boss_malakor', '🌌 MALAKOR · BOSS UMBRA', new THREE.Vector3(32, 21.5, -16), 'obra_umb')
    : null;

  const bosses = [
    {
      id: 'aurelion',
      obj: aurelion,
      cx: -32,
      cz: 0,
      raio: 16,
      velAng: 0.28,
      fase: 0.4,
      yBase: 18.5,
      yAmp: 2.3,
      marcador: marcAurelion,
    },
    {
      id: 'malakor',
      obj: malakor,
      cx: 32,
      cz: 0,
      raio: 16,
      velAng: -0.26,
      fase: 2.4,
      yBase: 18.5,
      yAmp: 2.3,
      marcador: marcMalakor,
    },
  ];

  // 2) Coliseu / Arena PvP na Ilha Central (0, 0, +20)
  const arenaPvp = criarColiseuPvP(grupoMapa, registrarMarcador, registrarAlvoClick);

  // 3) Pool leve de partículas de abate PS1 (sem alocações por morte)
  const geoPart = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  const matPartSol = matPS1(0xffc048, 'ruido', { semTextura: true, emissive: 0xff8822, emissiveIntensity: 1.8 });
  const matPartUmb = matPS1(0x55ffe0, 'ruido', { semTextura: true, emissive: 0x22d8c0, emissiveIntensity: 1.8 });
  const particulas = [];
  for (let i = 0; i < 48; i++) {
    const m = new THREE.Mesh(geoPart, i % 2 === 0 ? matPartSol : matPartUmb);
    m.visible = false;
    grupoMapa.add(m);
    particulas.push({ mesh: m, vida: 0, vidaMax: 0.7, vx: 0, vy: 0, vz: 0 });
  }
  let cursorPart = 0;

  function emitirAbate(x, y, z, faccao) {
    const matUse = faccao === 'umbra' ? matPartUmb : matPartSol;
    for (let i = 0; i < 10; i++) {
      const p = particulas[cursorPart];
      cursorPart = (cursorPart + 1) % particulas.length;
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 1.6 + Math.random() * 2.6;
      p.mesh.material = matUse;
      p.mesh.position.set(x, y + 0.5, z);
      p.mesh.scale.setScalar(1.0);
      p.mesh.visible = true;
      p.vx = Math.cos(a) * sp;
      p.vy = 2.4 + Math.random() * 2.8;
      p.vz = Math.sin(a) * sp;
      p.vidaMax = 0.55 + Math.random() * 0.25;
      p.vida = p.vidaMax;
    }
  }

  // 4) 16 Mobs Selvagens na borda da floresta externa da ilha única (8 Solaris + 8 Umbra)
  const instanciarMob = criarFabricaMobs();
  const raiosIlha = { solaris: 46, umbra: 46 };

  function sortearPontoFloresta(faccao) {
    const ehUmb = faccao === 'umbra';
    const lado = ehUmb ? 1 : -1;
    const raioMax = Math.max(raiosIlha.solaris, raiosIlha.umbra);
    const rMin = Math.max(36, raioMax - 30);
    const rMax = Math.max(43, raioMax - 6);

    for (let tent = 0; tent < 36; tent++) {
      // Setores da floresta externa centrada em (0, 0), longe da Muralha (x = 0)
      const angBase = ehUmb
        ? (Math.random() - 0.5) * Math.PI * 0.84
        : Math.PI + (Math.random() - 0.5) * Math.PI * 0.84;
      const dist = rMin + Math.random() * (rMax - rMin);
      const x = Math.cos(angBase) * dist;
      const z = Math.sin(angBase) * dist;
      const ax = Math.abs(x);
      if (ax < 14) continue;
      // Longe da Fazenda (±28, 12) e Porto/Baía Sul (±28, 32..72)
      if (ax >= 20 && ax <= 54 && z >= 4 && z <= 25) continue;
      if (ax >= 16 && ax <= 42 && z >= 26 && z <= 74) continue;
      return { x, z };
    }
    return { x: lado * (rMin + 4), z: (Math.random() > 0.5 ? 1 : -1) * (20 + Math.random() * 14) };
  }

  const mobs = [];
  const mobsPorId = new Map();

  for (const faccao of ['solaris', 'umbra']) {
    for (let i = 0; i < 8; i++) {
      const spec = CATALOGO_MOBS[i % CATALOGO_MOBS.length];
      const mobId = `mob_${faccao === 'solaris' ? 'sol' : 'umb'}_${i}`;
      const visual = instanciarMob(spec.tipoMob);
      const hitbox = criarHitbox(spec.hit[0], spec.hit[1], spec.hit[2], {
        tipoClick: 'mob_floresta',
        mobId,
        tipoMob: spec.tipoMob,
        nome: spec.nome,
        faccao,
        recompensaOuro: spec.recompensaOuro,
        recompensaXp: spec.recompensaXp,
      });
      visual.root.add(hitbox);

      const p0 = sortearPontoFloresta(faccao);
      const pAlvo = sortearPontoFloresta(faccao);
      visual.root.position.set(p0.x, 0, p0.z);
      grupoMapa.add(visual.root);
      if (registrarAlvoClick) registrarAlvoClick(hitbox);

      const mobObj = {
        mobId,
        faccao,
        spec,
        visual,
        hitbox,
        x: p0.x,
        z: p0.z,
        alvoX: pAlvo.x,
        alvoZ: pAlvo.z,
        espera: Math.random() * 2.0,
        vivo: true,
        morrendoT: 0,
        respawnT: 0,
        spawnPopT: 0,
        fase: Math.random() * 10,
      };
      mobs.push(mobObj);
      mobsPorId.set(mobId, mobObj);
    }
  }

  function abaterMob(mobId) {
    const mob = mobsPorId.get(mobId);
    if (!mob || !mob.vivo) return { ok: false, motivo: 'indisponivel' };
    mob.vivo = false;
    mob.morrendoT = 0.34;
    mob.respawnT = 12.0;
    mob.hitbox.raycast = NOOP_RAYCAST;
    emitirAbate(mob.x, 0.3, mob.z, mob.faccao);
    return {
      ok: true,
      mobId: mob.mobId,
      nome: mob.spec.nome,
      faccao: mob.faccao,
      recompensaOuro: mob.spec.recompensaOuro,
      recompensaXp: mob.spec.recompensaXp,
    };
  }

  function setRaiosIlha(raioSol, raioUmb) {
    if (Number.isFinite(raioSol) && raioSol > 40) raiosIlha.solaris = raioSol;
    if (Number.isFinite(raioUmb) && raioUmb > 40) raiosIlha.umbra = raioUmb;
  }

  function atualizar(dt, t, camAlvo, ehNoite = false) {
    const camX = camAlvo ? camAlvo.x : 0;
    const camZ = camAlvo ? camAlvo.z : 0;

    // 1. Órbita dos 2 Bosses Voadores (y = 16..21m)
    for (const b of bosses) {
      const ang = b.fase + t * b.velAng;
      const x = b.cx + Math.cos(ang) * b.raio;
      const z = b.cz + Math.sin(ang) * b.raio;
      const y = b.yBase + Math.sin(t * 1.45 + b.fase) * b.yAmp;
      const vx = -Math.sin(ang) * b.velAng;
      const vz = Math.cos(ang) * b.velAng;

      b.obj.grupo.position.set(x, y, z);
      b.obj.grupo.rotation.y = Math.atan2(vx, vz);
      b.obj.atualizar(dt, t);

      if (b.marcador) {
        b.marcador.pos.set(x, y + 3.2, z);
      }
    }

    // 2. Arena PvP (chamas e estandartes)
    arenaPvp.atualizar(t, ehNoite);

    // 3. Partículas de abate
    for (const p of particulas) {
      if (p.vida <= 0) continue;
      p.vida -= dt;
      if (p.vida <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 9.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      p.mesh.scale.setScalar(Math.max(0.05, p.vida / p.vidaMax));
    }

    // 4. Mobs da Floresta (patrulha, culling > 75m e respawn em 12s)
    for (const mob of mobs) {
      if (!mob.vivo) {
        if (mob.morrendoT > 0) {
          mob.morrendoT = Math.max(0, mob.morrendoT - dt);
          const k = mob.morrendoT / 0.34;
          mob.visual.root.scale.set(1 + (1 - k) * 0.3, Math.max(0.05, k), 1 + (1 - k) * 0.3);
          if (mob.morrendoT === 0) {
            mob.visual.root.visible = false;
          }
        }
        mob.respawnT -= dt;
        if (mob.respawnT <= 0) {
          const novo = sortearPontoFloresta(mob.faccao);
          const novoAlvo = sortearPontoFloresta(mob.faccao);
          mob.x = novo.x;
          mob.z = novo.z;
          mob.alvoX = novoAlvo.x;
          mob.alvoZ = novoAlvo.z;
          mob.vivo = true;
          mob.spawnPopT = 0.35;
          mob.visual.root.position.set(mob.x, 0, mob.z);
          delete mob.hitbox.raycast;
        }
        continue;
      }

      if (mob.spawnPopT > 0) {
        mob.spawnPopT = Math.max(0, mob.spawnPopT - dt);
        const s = 1 - (mob.spawnPopT / 0.35) * 0.75;
        mob.visual.root.scale.setScalar(s);
      } else if (mob.visual.root.scale.x !== 1) {
        mob.visual.root.scale.setScalar(1);
      }

      // Patrulha na borda da floresta
      let andando = false;
      if (mob.espera > 0) {
        mob.espera -= dt;
      } else {
        const dx = mob.alvoX - mob.x;
        const dz = mob.alvoZ - mob.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.8) {
          mob.espera = 1.4 + Math.random() * 2.4;
          const prox = sortearPontoFloresta(mob.faccao);
          // Mantém o próximo waypoint próximo (até ~18m) pra patrulha natural
          const vx = prox.x - mob.x;
          const vz = prox.z - mob.z;
          const vd = Math.hypot(vx, vz);
          if (vd > 18) {
            mob.alvoX = mob.x + (vx / vd) * 16;
            mob.alvoZ = mob.z + (vz / vd) * 16;
          } else {
            mob.alvoX = prox.x;
            mob.alvoZ = prox.z;
          }
        } else {
          andando = true;
          const passo = Math.min(d, mob.spec.vel * dt);
          mob.x += (dx / d) * passo;
          mob.z += (dz / d) * passo;
          mob.visual.root.position.set(mob.x, 0, mob.z);
          mob.visual.root.rotation.y = Math.atan2(dx, dz);
        }
      }

      // Culling de distância > 75m da câmera pra manter 60 FPS
      const dCam = Math.hypot(mob.x - camX, mob.z - camZ);
      const vis = dCam <= 75;
      if (mob.visual.root.visible !== vis) {
        mob.visual.root.visible = vis;
        if (vis) delete mob.hitbox.raycast;
        else mob.hitbox.raycast = NOOP_RAYCAST;
      }
      if (vis) {
        mob.visual.animar(t + mob.fase, andando);
      }
    }
  }

  return {
    bosses,
    arenaPvp,
    mobs,
    abaterMob,
    setRaiosIlha,
    atualizar,
  };
}
