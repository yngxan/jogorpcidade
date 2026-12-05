// Quartinho / Forja Dark Fantasy PS1 (inspirado nas 2 referências: pedra gótica + braseiro/bigorna + portal cósmico roxo/turquesa)
import * as THREE from './vendor/three.module.min.js';
import { matPS1, meshPS1, getTextura } from './ps1.js';

export const FACCOES = {
  solaris: {
    nome: 'Cidade Solaris',
    corTapete: 0x7c1f28,
    corBandeira: 0x9c2632,
    corDetalhe: 0xe0b24c,
  },
  umbra: {
    nome: 'Cidade Umbra',
    corTapete: 0x361e6e,
    corBandeira: 0x482692,
    corDetalhe: 0x70e8d4,
  },
};

export function criarQuartoDarkFantasy() {
  const grupo = new THREE.Group();
  const W = 5.8;
  const D = 5.2;
  const H = 3.5;

  const matPedra = matPS1(0x746458, 'pedra');
  const matPedraEscura = matPS1(0x4a424c, 'pedra');
  const matChao = matPS1(0x6e5e54, 'chao_pedra');
  const matMadeira = matPS1(0x5c3c24, 'madeira');
  const matFerro = matPS1(0x4a4e58, 'metal');
  const matFogo = matPS1(0xff8c24, 'ruido', { semTextura: true, emissive: 0xff6e10, emissiveIntensity: 2.2 });
  const matBrasa = matPS1(0xffc844, 'ruido', { semTextura: true, emissive: 0xffaa22, emissiveIntensity: 2.0 });

  const matTapete = matPS1(FACCOES.umbra.corTapete, 'tapete');
  const matBandeira = matPS1(FACCOES.umbra.corBandeira, 'manto_arcano', { doubleSide: true });
  const matDetalhe = matPS1(FACCOES.umbra.corDetalhe, 'metal');

  // Chão de lajes de pedra irregulares (igual Foto 1)
  const chao = meshPS1(new THREE.BoxGeometry(W, 0.14, D), matChao, 0.85);
  chao.position.y = -0.07;
  grupo.add(chao);

  // Parede do fundo com arco aberto pro Portal Cósmico (Foto 1 + Foto 2)
  const pFundoEsq = meshPS1(new THREE.BoxGeometry(1.9, H, 0.35), matPedra, 0.85);
  pFundoEsq.position.set(-1.95, H / 2, -D / 2);
  grupo.add(pFundoEsq);

  const pFundoDir = meshPS1(new THREE.BoxGeometry(1.9, H, 0.35), matPedra, 0.85);
  pFundoDir.position.set(1.95, H / 2, -D / 2);
  grupo.add(pFundoDir);

  const pFundoTopo = meshPS1(new THREE.BoxGeometry(2.1, 0.72, 0.35), matPedra, 0.85);
  pFundoTopo.position.set(0, H - 0.36, -D / 2);
  grupo.add(pFundoTopo);

  // Moldura gótica do arco central
  for (const x of [-1.02, 1.02]) {
    const coluna = meshPS1(new THREE.CylinderGeometry(0.18, 0.20, 2.85, 6), matPedraEscura, 0.65);
    coluna.position.set(x, 1.42, -D / 2 + 0.12);
    grupo.add(coluna);
  }
  const arcoTopo = meshPS1(new THREE.BoxGeometry(2.35, 0.24, 0.42), matPedraEscura, 0.65);
  arcoTopo.position.set(0, 2.82, -D / 2 + 0.08);
  grupo.add(arcoTopo);

  // Céu Cósmico com Vórtice Roxo + Nebulosa Turquesa atrás do arco (Foto 2!)
  const matPortal = new THREE.MeshBasicMaterial({ map: getTextura('portal_cosmico') });
  const ceuPortal = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), matPortal);
  ceuPortal.position.set(0, 1.65, -D / 2 - 0.85);
  grupo.add(ceuPortal);

  // Paredes laterais de pedra gótica
  const paredeEsq = meshPS1(new THREE.BoxGeometry(0.32, H, D), matPedra, 0.85);
  paredeEsq.position.set(-W / 2, H / 2, 0);
  grupo.add(paredeEsq);

  const paredeDir = meshPS1(new THREE.BoxGeometry(0.32, H, D), matPedra, 0.85);
  paredeDir.position.set(W / 2, H / 2, 0);
  grupo.add(paredeDir);

  // Tapete rúnico da Facção no centro
  const tapete = meshPS1(new THREE.CylinderGeometry(1.42, 1.42, 0.02, 8), matTapete, 0.65);
  tapete.position.set(0, 0.01, 0.22);
  grupo.add(tapete);

  // Estandarte da Facção na parede esquerda
  const estG = new THREE.Group();
  estG.position.set(-2.0, 1.98, -D / 2 + 0.22);
  grupo.add(estG);
  const barra = meshPS1(new THREE.BoxGeometry(0.86, 0.06, 0.06), matFerro, 0.35);
  barra.position.y = 0.58;
  estG.add(barra);
  const pano = meshPS1(new THREE.BoxGeometry(0.70, 1.12, 0.03), matBandeira, 0.48);
  estG.add(pano);
  const brasao = meshPS1(new THREE.OctahedronGeometry(0.16, 0), matDetalhe, 0.3);
  brasao.scale.set(1, 1.3, 0.22);
  brasao.position.set(0, 0.08, 0.03);
  estG.add(brasao);

  // Barril de madeira + velinha em cima de mesinha (canto esquerdo, igual Foto 1!)
  const barrilG = new THREE.Group();
  barrilG.position.set(-2.05, 0, -1.05);
  grupo.add(barrilG);
  const mesinha = meshPS1(new THREE.BoxGeometry(0.85, 0.34, 0.72), matMadeira, 0.42);
  mesinha.position.y = 0.17;
  barrilG.add(mesinha);
  const barril = meshPS1(new THREE.CylinderGeometry(0.24, 0.22, 0.52, 8), matMadeira, 0.38);
  barril.position.set(0.08, 0.60, 0);
  barrilG.add(barril);
  const aroBarril = meshPS1(new THREE.CylinderGeometry(0.248, 0.248, 0.05, 8), matFerro, 0.3);
  aroBarril.position.set(0.08, 0.60, 0);
  barrilG.add(aroBarril);
  const vela = meshPS1(new THREE.CylinderGeometry(0.028, 0.032, 0.12, 6), matPS1(0xd8ceb8, 'tecido'), 0.3);
  vela.position.set(-0.26, 0.40, 0.15);
  barrilG.add(vela);
  const chamaVela = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), matBrasa);
  chamaVela.position.set(-0.26, 0.49, 0.15);
  barrilG.add(chamaVela);

  // Braseiro de Forja + Bigorna de Ferro no canto direito (homenagem direta à Foto 1!)
  const forjaG = new THREE.Group();
  forjaG.position.set(1.92, 0, -0.85);
  grupo.add(forjaG);

  const bacia = meshPS1(new THREE.CylinderGeometry(0.42, 0.22, 0.34, 8), matFerro, 0.4);
  bacia.position.y = 0.68;
  forjaG.add(bacia);
  const pedestal = meshPS1(new THREE.CylinderGeometry(0.14, 0.24, 0.56, 6), matPedraEscura, 0.4);
  pedestal.position.y = 0.28;
  forjaG.add(pedestal);
  const brasa = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.06, 8), matBrasa);
  brasa.position.y = 0.85;
  forjaG.add(brasa);

  const chamas = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.14 - i * 0.02, 0.42 + i * 0.1, 5), matFogo);
    c.position.set((i - 1) * 0.09, 1.04 + i * 0.04, (i % 2) * 0.06);
    forjaG.add(c);
    chamas.push(c);
  }

  // Bigorna de ferro na frente do braseiro
  const bigornaG = new THREE.Group();
  bigornaG.position.set(1.88, 0, 0.35);
  bigornaG.rotation.y = -0.45;
  grupo.add(bigornaG);
  const bigBase = meshPS1(new THREE.BoxGeometry(0.54, 0.38, 0.36), matPedraEscura, 0.4);
  bigBase.position.y = 0.19;
  bigornaG.add(bigBase);
  const bigCorpo = meshPS1(new THREE.BoxGeometry(0.68, 0.22, 0.30), matFerro, 0.35);
  bigCorpo.position.y = 0.48;
  bigornaG.add(bigCorpo);
  const bigBico = meshPS1(new THREE.ConeGeometry(0.14, 0.34, 4), matFerro, 0.35);
  bigBico.rotation.z = Math.PI / 2;
  bigBico.position.set(-0.48, 0.50, 0);
  bigornaG.add(bigBico);

  // Luzes dramáticas estilo Foto 1 & 2:
  // 1) Fogo quente laranja vindo do braseiro na direita
  const luzBraseiro = new THREE.PointLight(0xff7e24, 5.2, 7.5, 1.35);
  luzBraseiro.position.set(1.85, 1.35, -0.75);
  grupo.add(luzBraseiro);

  // 2) Luz mística verde-turquesa vazando do arco/portal atrás
  const luzTurquesa = new THREE.PointLight(0x28e6c8, 3.4, 7.5, 1.4);
  luzTurquesa.position.set(-0.6, 2.2, -2.1);
  grupo.add(luzTurquesa);

  // 3) Luz arcana roxo-violeta do vórtice atrás
  const luzRoxa = new THREE.PointLight(0x9b3eff, 3.6, 8.0, 1.35);
  luzRoxa.position.set(0.7, 2.0, -2.2);
  grupo.add(luzRoxa);

  function setFaccao(id) {
    const f = FACCOES[id] || FACCOES.umbra;
    matTapete.color.setHex(f.corTapete);
    matBandeira.color.setHex(f.corBandeira);
    matDetalhe.color.setHex(f.corDetalhe);
  }

  function atualizar(t) {
    const f = 1 + Math.sin(t * 11.7) * 0.10 + Math.sin(t * 23.1) * 0.06;
    luzBraseiro.intensity = 5.2 * f;
    chamas.forEach((c, i) => {
      c.scale.set(1, 0.85 + Math.sin(t * (12 + i * 3)) * 0.25, 1);
      c.rotation.y = t * (2.5 + i);
    });
    // Pulso místico lento do portal cósmico atrás
    luzRoxa.intensity = 3.4 + Math.sin(t * 2.1) * 0.6;
    luzTurquesa.intensity = 3.2 + Math.cos(t * 1.7) * 0.5;
    ceuPortal.rotation.z = Math.sin(t * 0.35) * 0.04;
  }

  return {
    grupo,
    setFaccao,
    atualizar,
    limites: { minX: -1.15, maxX: 1.15, minZ: -0.75, maxZ: 1.55 },
  };
}

// Escritório Medieval do Prefeito da Muralha (biblioteca, vitral gótico, bandeiras Solaris & Umbra, escrivaninha e velas)
export function criarEscritorioPrefeito() {
  const grupo = new THREE.Group();
  const W = 6.2;
  const D = 5.4;
  const H = 3.7;

  // Materiais PS1 dark fantasy
  const matTabuas = matPS1(0x3a2416, 'madeira');
  const matCarvalho = matPS1(0x4b2f1c, 'madeira');
  const matCarvalhoEscuro = matPS1(0x321e12, 'madeira');
  const matPedraEscura = matPS1(0x38323e, 'pedra');
  const matPedraMoldura = matPS1(0x52495a, 'pedra');
  const matFerro = matPS1(0x3c404a, 'metal');
  const matOuro = matPS1(0xe8bc52, 'metal');
  const matVeludo = matPS1(0x781826, 'tecido');
  const matTapete = matPS1(0x6b1624, 'tapete');
  const matPergaminho = matPS1(0xe8dcc0, 'tecido');
  const matCera = matPS1(0xa61c28, 'couro');
  const matPena = matPS1(0xf2efe6, 'tecido');
  const matVela = matPS1(0xe2d8c2, 'tecido');
  const matChama = matPS1(0xffb838, 'ruido', {
    semTextura: true,
    emissive: 0xff7b18,
    emissiveIntensity: 2.3,
  });
  const matBrasa = matPS1(0xff9628, 'ruido', {
    semTextura: true,
    emissive: 0xff6210,
    emissiveIntensity: 2.1,
  });

  // 1. Chão de tábuas nobres escuras + rodapé + tapete real no centro
  const chao = meshPS1(new THREE.BoxGeometry(W, 0.14, D), matTabuas, 0.7);
  chao.position.y = -0.07;
  grupo.add(chao);

  // Tapete real no centro (retangular + borda dourada)
  const tapeteBorda = meshPS1(new THREE.BoxGeometry(2.55, 0.016, 3.05), matOuro, 0.5);
  tapeteBorda.position.set(0, 0.008, 0.22);
  grupo.add(tapeteBorda);

  const tapeteCentro = meshPS1(new THREE.BoxGeometry(2.34, 0.022, 2.84), matTapete, 0.6);
  tapeteCentro.position.set(0, 0.011, 0.22);
  grupo.add(tapeteCentro);

  const medalhaoTapete = meshPS1(new THREE.CylinderGeometry(0.56, 0.56, 0.026, 8), matOuro, 0.4);
  medalhaoTapete.position.set(0, 0.013, 0.22);
  grupo.add(medalhaoTapete);

  const mioloTapete = meshPS1(new THREE.CylinderGeometry(0.46, 0.46, 0.028, 8), matVeludo, 0.4);
  mioloTapete.position.set(0, 0.014, 0.22);
  grupo.add(mioloTapete);

  // 2. Paredes de pedra medieval escura + vigas de carvalho
  const pFundoEsq = meshPS1(new THREE.BoxGeometry(2.45, H, 0.34), matPedraEscura, 0.85);
  pFundoEsq.position.set(-1.88, H / 2, -D / 2);
  grupo.add(pFundoEsq);

  const pFundoDir = meshPS1(new THREE.BoxGeometry(2.45, H, 0.34), matPedraEscura, 0.85);
  pFundoDir.position.set(1.88, H / 2, -D / 2);
  grupo.add(pFundoDir);

  const pFundoBaixo = meshPS1(new THREE.BoxGeometry(1.4, 1.15, 0.34), matPedraEscura, 0.85);
  pFundoBaixo.position.set(0, 0.575, -D / 2);
  grupo.add(pFundoBaixo);

  const pFundoTopo = meshPS1(new THREE.BoxGeometry(1.4, 0.62, 0.34), matPedraEscura, 0.85);
  pFundoTopo.position.set(0, H - 0.31, -D / 2);
  grupo.add(pFundoTopo);

  const pEsq = meshPS1(new THREE.BoxGeometry(0.34, H, D), matPedraEscura, 0.85);
  pEsq.position.set(-W / 2, H / 2, 0);
  grupo.add(pEsq);

  const pDir = meshPS1(new THREE.BoxGeometry(0.34, H, D), matPedraEscura, 0.85);
  pDir.position.set(W / 2, H / 2, 0);
  grupo.add(pDir);

  // Vigas de carvalho (pilares verticais + travessa superior + caibros no teto + lambris)
  for (const x of [-2.88, -0.82, 0.82, 2.88]) {
    const vigaV = meshPS1(new THREE.BoxGeometry(0.22, H, 0.24), matCarvalho, 0.5);
    vigaV.position.set(x, H / 2, -D / 2 + 0.14);
    grupo.add(vigaV);
  }
  for (const z of [-2.4, -0.8, 0.8, 2.3]) {
    for (const lado of [-1, 1]) {
      const pilastra = meshPS1(new THREE.BoxGeometry(0.22, H, 0.22), matCarvalho, 0.5);
      pilastra.position.set(lado * (W / 2 - 0.14), H / 2, z);
      grupo.add(pilastra);
    }
    const caibro = meshPS1(new THREE.BoxGeometry(W - 0.2, 0.18, 0.20), matCarvalhoEscuro, 0.55);
    caibro.position.set(0, H - 0.08, z);
    grupo.add(caibro);
  }
  const vigaFundoTopo = meshPS1(new THREE.BoxGeometry(W, 0.22, 0.28), matCarvalho, 0.55);
  vigaFundoTopo.position.set(0, H - 0.11, -D / 2 + 0.15);
  grupo.add(vigaFundoTopo);

  const rodapeFundo = meshPS1(new THREE.BoxGeometry(W - 0.2, 0.24, 0.14), matCarvalhoEscuro, 0.5);
  rodapeFundo.position.set(0, 0.12, -D / 2 + 0.16);
  grupo.add(rodapeFundo);

  // 3. Centro da parede do fundo: Janela Gótica / Vitral em Arco iluminado + Brasão Dourado da Muralha
  const vitralG = new THREE.Group();
  vitralG.position.set(0, 2.12, -D / 2 + 0.04);
  grupo.add(vitralG);

  // Vidro iluminado pela lua/céu noturno
  const matVitralCeu = matPS1(0x3a64b8, 'ruido', {
    semTextura: true,
    emissive: 0x2a54a8,
    emissiveIntensity: 1.45,
  });
  const matVitralOuro = matPS1(0xd8a838, 'ruido', {
    semTextura: true,
    emissive: 0xb88022,
    emissiveIntensity: 1.15,
  });
  const matVitralCiano = matPS1(0x46c8d8, 'ruido', {
    semTextura: true,
    emissive: 0x2a9cb8,
    emissiveIntensity: 1.25,
  });
  const matLua = matPS1(0xebf4ff, 'ruido', {
    semTextura: true,
    emissive: 0xd8ecff,
    emissiveIntensity: 2.0,
  });

  const painelVitral = meshPS1(new THREE.BoxGeometry(1.26, 1.88, 0.04), matVitralCeu, 0.5, { castShadow: false });
  painelVitral.position.z = -0.05;
  vitralG.add(painelVitral);

  // Detalhes coloridos do vitral (faixas Solaris & Umbra + lua no topo)
  const faixaEsqV = meshPS1(new THREE.BoxGeometry(0.18, 1.55, 0.045), matVitralOuro, 0.4, { castShadow: false });
  faixaEsqV.position.set(-0.44, -0.08, -0.03);
  vitralG.add(faixaEsqV);
  const faixaDirV = meshPS1(new THREE.BoxGeometry(0.18, 1.55, 0.045), matVitralCiano, 0.4, { castShadow: false });
  faixaDirV.position.set(0.44, -0.08, -0.03);
  vitralG.add(faixaDirV);

  const luaVitral = meshPS1(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 10), matLua, 0.3, { castShadow: false });
  luaVitral.rotation.x = Math.PI / 2;
  luaVitral.position.set(0, 0.54, -0.02);
  vitralG.add(luaVitral);

  // Moldura gótica de pedra + mainéis de ferro
  for (const x of [-0.66, 0.66]) {
    const colV = meshPS1(new THREE.CylinderGeometry(0.10, 0.12, 1.98, 6), matPedraMoldura, 0.5);
    colV.position.set(x, -0.02, 0.08);
    vitralG.add(colV);
  }
  const peitoril = meshPS1(new THREE.BoxGeometry(1.56, 0.14, 0.32), matPedraMoldura, 0.5);
  peitoril.position.set(0, -0.96, 0.08);
  vitralG.add(peitoril);

  // Arco pontudo no topo da janela
  const arcoEsq = meshPS1(new THREE.BoxGeometry(0.84, 0.16, 0.24), matPedraMoldura, 0.5);
  arcoEsq.rotation.z = 0.44;
  arcoEsq.position.set(-0.34, 0.96, 0.08);
  vitralG.add(arcoEsq);
  const arcoDir = meshPS1(new THREE.BoxGeometry(0.84, 0.16, 0.24), matPedraMoldura, 0.5);
  arcoDir.rotation.z = -0.44;
  arcoDir.position.set(0.34, 0.96, 0.08);
  vitralG.add(arcoDir);

  // Mainéis (grade do vitral)
  for (const x of [-0.28, 0.28]) {
    const mV = meshPS1(new THREE.BoxGeometry(0.045, 1.85, 0.06), matFerro, 0.3);
    mV.position.set(x, 0, 0.02);
    vitralG.add(mV);
  }
  for (const y of [-0.46, 0.08, 0.54]) {
    const mH = meshPS1(new THREE.BoxGeometry(1.26, 0.045, 0.06), matFerro, 0.3);
    mH.position.set(0, y, 0.02);
    vitralG.add(mH);
  }

  // Brasão dourado da Muralha no centro/topo do vitral
  const brasaoMuralha = new THREE.Group();
  brasaoMuralha.position.set(0, 0.88, 0.14);
  vitralG.add(brasaoMuralha);
  const escudoBase = meshPS1(new THREE.BoxGeometry(0.34, 0.38, 0.06), matOuro, 0.3);
  brasaoMuralha.add(escudoBase);
  const escudoPonta = meshPS1(new THREE.OctahedronGeometry(0.20, 0), matOuro, 0.3);
  escudoPonta.scale.set(1.0, 1.25, 0.26);
  escudoPonta.position.y = -0.16;
  brasaoMuralha.add(escudoPonta);
  const coroaTorre = meshPS1(new THREE.BoxGeometry(0.26, 0.10, 0.07), matCarvalhoEscuro, 0.3);
  coroaTorre.position.set(0, 0.02, 0.02);
  brasaoMuralha.add(coroaTorre);

  // 4. AS DUAS BANDEIRAS GRANDES NA PAREDE DO FUNDO (simétricas: Solaris esquerda, Umbra direita)
  function criarBandeiraParede(x, corPano, corDetalhe, tipoEmblema) {
    const bG = new THREE.Group();
    bG.position.set(x, 2.08, -D / 2 + 0.22);
    grupo.add(bG);

    const matPano = matPS1(corPano, 'manto_arcano', { doubleSide: true });
    const matDet = matPS1(corDetalhe, 'metal');

    // Haste superior + pontas metálicas
    const haste = meshPS1(new THREE.CylinderGeometry(0.032, 0.032, 1.08, 6), matFerro, 0.35);
    haste.rotation.z = Math.PI / 2;
    haste.position.y = 0.84;
    bG.add(haste);

    for (const s of [-1, 1]) {
      const ponta = meshPS1(new THREE.OctahedronGeometry(0.065, 0), matDet, 0.3);
      ponta.position.set(s * 0.56, 0.84, 0);
      bG.add(ponta);
    }

    // Pano principal + ponta inferior
    const pano = meshPS1(new THREE.BoxGeometry(0.84, 1.48, 0.035), matPano, 0.5);
    pano.position.y = 0.08;
    bG.add(pano);

    const cauda = meshPS1(new THREE.ConeGeometry(0.42, 0.36, 4), matPano, 0.5);
    cauda.rotation.x = Math.PI;
    cauda.rotation.y = Math.PI / 4;
    cauda.scale.set(1.41, 1.0, 0.08);
    cauda.position.y = -0.82;
    bG.add(cauda);

    // Barras horizontais e borda do brasão
    const barraTopo = meshPS1(new THREE.BoxGeometry(0.86, 0.08, 0.045), matDet, 0.35);
    barraTopo.position.y = 0.72;
    bG.add(barraTopo);

    const barraBaixo = meshPS1(new THREE.BoxGeometry(0.86, 0.07, 0.045), matDet, 0.35);
    barraBaixo.position.y = -0.58;
    bG.add(barraBaixo);

    // Brasão central
    if (tipoEmblema === 'solaris') {
      const solCentro = meshPS1(new THREE.CylinderGeometry(0.18, 0.18, 0.045, 8), matDet, 0.3);
      solCentro.rotation.x = Math.PI / 2;
      solCentro.position.set(0, 0.14, 0.03);
      bG.add(solCentro);
      for (let i = 0; i < 4; i++) {
        const raio = meshPS1(new THREE.BoxGeometry(0.055, 0.48, 0.035), matDet, 0.3);
        raio.rotation.z = (i * Math.PI) / 4;
        raio.position.set(0, 0.14, 0.025);
        bG.add(raio);
      }
    } else {
      const cristal = meshPS1(new THREE.OctahedronGeometry(0.21, 0), matDet, 0.3);
      cristal.scale.set(0.92, 1.38, 0.24);
      cristal.position.set(0, 0.14, 0.03);
      bG.add(cristal);
      const anel = meshPS1(new THREE.BoxGeometry(0.42, 0.055, 0.035), matDet, 0.3);
      anel.position.set(0, 0.14, 0.025);
      bG.add(anel);
    }
  }

  criarBandeiraParede(-1.72, 0x9c2632, 0xe8bc52, 'solaris');
  criarBandeiraParede(1.72, 0x3a2480, 0x66ffe0, 'umbra');

  // 5. ESTANTES ALTAS MEDIEVAIS CHEIAS DE LIVROS (esquerda e direita, 4 prateleiras cada)
  const coresLivros = [
    0x9e242c, // vermelho carmesim
    0x24468c, // azul real
    0x1f5c36, // verde escuro
    0x6b3e22, // couro marrom
    0x5c2a78, // roxo arcano
    0xc89a2e, // dourado
  ];
  const matsLivros = coresLivros.map((c, idx) =>
    matPS1(c, idx % 2 === 0 ? 'couro' : 'tecido')
  );

  let sementeLivro = 137;
  function randLivro() {
    sementeLivro = (sementeLivro * 16807) % 2147483647;
    return sementeLivro / 2147483647;
  }

  function criarEstanteMedieval(x, z, rotY) {
    const estG = new THREE.Group();
    estG.position.set(x, 0, z);
    estG.rotation.y = rotY;
    grupo.add(estG);

    const larg = 2.24;
    const alt = 2.62;
    const prof = 0.46;

    // Fundo + laterais + base + cornija superior
    const fundo = meshPS1(new THREE.BoxGeometry(larg, alt, 0.06), matCarvalhoEscuro, 0.55);
    fundo.position.set(0, alt / 2, -prof / 2 + 0.03);
    estG.add(fundo);

    for (const s of [-1, 1]) {
      const lat = meshPS1(new THREE.BoxGeometry(0.10, alt, prof), matCarvalho, 0.5);
      lat.position.set(s * (larg / 2 - 0.05), alt / 2, 0);
      estG.add(lat);
    }
    const base = meshPS1(new THREE.BoxGeometry(larg + 0.08, 0.14, prof + 0.06), matCarvalhoEscuro, 0.5);
    base.position.set(0, 0.07, 0.02);
    estG.add(base);

    const topo = meshPS1(new THREE.BoxGeometry(larg + 0.14, 0.14, prof + 0.10), matCarvalho, 0.5);
    topo.position.set(0, alt - 0.07, 0.03);
    estG.add(topo);

    // 4 prateleiras abarrotadas de dezenas de livros 3D coloridos
    const alturasPrat = [0.46, 1.00, 1.54, 2.08];
    for (let pIdx = 0; pIdx < alturasPrat.length; pIdx++) {
      const py = alturasPrat[pIdx];
      const tabua = meshPS1(new THREE.BoxGeometry(larg - 0.12, 0.06, prof - 0.04), matCarvalho, 0.45);
      tabua.position.set(0, py, 0.01);
      estG.add(tabua);

      let cursorX = -larg / 2 + 0.15;
      const limiteX = larg / 2 - 0.16;
      while (cursorX < limiteX - 0.07) {
        // Ocasionalmente uma pequena pilha deitada de 2 livros para variar a silhueta
        if (randLivro() > 0.86 && cursorX < limiteX - 0.24) {
          for (let k = 0; k < 2; k++) {
            const matL = matsLivros[Math.floor(randLivro() * matsLivros.length)];
            const liv = meshPS1(new THREE.BoxGeometry(0.20, 0.055, 0.22), matL, 0.25);
            liv.position.set(cursorX + 0.11, py + 0.058 + k * 0.056, 0.02);
            liv.rotation.y = (randLivro() - 0.5) * 0.18;
            estG.add(liv);
          }
          cursorX += 0.24;
          continue;
        }

        const esp = 0.05 + randLivro() * 0.04;
        const altL = 0.24 + randLivro() * 0.15;
        const profL = 0.20 + randLivro() * 0.07;
        const incl = (randLivro() - 0.5) * 0.18;
        const matL = matsLivros[Math.floor(randLivro() * matsLivros.length)];

        const livro = meshPS1(new THREE.BoxGeometry(esp, altL, profL), matL, 0.25);
        livro.position.set(cursorX + esp / 2, py + 0.03 + altL / 2, 0.03 + (randLivro() - 0.5) * 0.04);
        livro.rotation.z = incl;
        estG.add(livro);

        // Detalhe dourado na lombada de alguns tomos
        if (randLivro() > 0.58) {
          const faixa = meshPS1(new THREE.BoxGeometry(esp + 0.006, 0.028, 0.015), matOuro, 0.2);
          faixa.position.set(livro.position.x, livro.position.y + altL * 0.22, livro.position.z + profL / 2 + 0.002);
          faixa.rotation.z = incl;
          estG.add(faixa);
        }

        cursorX += esp + 0.006 + randLivro() * 0.012;
      }
    }
  }

  criarEstanteMedieval(-2.68, -0.35, Math.PI / 2);
  criarEstanteMedieval(2.68, -0.35, -Math.PI / 2);

  // Helper para pilhas extras de livros no chão e na mesa
  function criarPilhaLivros(x, y, z, qtd = 3, escala = 1.0) {
    const pG = new THREE.Group();
    pG.position.set(x, y, z);
    grupo.add(pG);
    let cy = 0;
    for (let i = 0; i < qtd; i++) {
      const esp = (0.065 + randLivro() * 0.03) * escala;
      const wL = (0.28 - i * 0.015 + randLivro() * 0.04) * escala;
      const dL = (0.22 + randLivro() * 0.04) * escala;
      const matL = matsLivros[Math.floor(randLivro() * matsLivros.length)];
      const liv = meshPS1(new THREE.BoxGeometry(wL, esp, dL), matL, 0.25);
      liv.position.set((randLivro() - 0.5) * 0.03, cy + esp / 2, (randLivro() - 0.5) * 0.03);
      liv.rotation.y = (randLivro() - 0.5) * 0.55;
      pG.add(liv);
      cy += esp;
    }
    return pG;
  }

  // Pilhas extras de livros no chão (perto das estantes e escrivaninha)
  criarPilhaLivros(-2.22, 0, -1.72, 4, 1.15);
  criarPilhaLivros(-2.25, 0, 1.05, 5, 1.1);
  criarPilhaLivros(2.22, 0, -1.68, 4, 1.15);
  criarPilhaLivros(2.15, 0, 0.92, 3, 1.1);
  criarPilhaLivros(1.75, 0, -1.95, 3, 1.0);

  // 6. MESA / ESCRIVANINHA MEDIEVAL DO PREFEITO (frente-esquerda, sem tampar o Prefeito no centro!)
  const mesaG = new THREE.Group();
  mesaG.position.set(-1.38, 0, 0.44);
  mesaG.rotation.y = 0.46;
  grupo.add(mesaG);

  const mesaY = 0.76;
  const tampo = meshPS1(new THREE.BoxGeometry(1.36, 0.08, 0.74), matCarvalho, 0.45);
  tampo.position.y = mesaY;
  mesaG.add(tampo);

  const molduraMesa = meshPS1(new THREE.BoxGeometry(1.24, 0.12, 0.62), matCarvalhoEscuro, 0.45);
  molduraMesa.position.y = mesaY - 0.09;
  mesaG.add(molduraMesa);

  // Pés robustos + travessa inferior
  for (const sx of [-0.56, 0.56]) {
    for (const sz of [-0.26, 0.26]) {
      const pe = meshPS1(new THREE.BoxGeometry(0.11, mesaY - 0.04, 0.11), matCarvalhoEscuro, 0.4);
      pe.position.set(sx, (mesaY - 0.04) / 2, sz);
      mesaG.add(pe);
    }
  }
  const travessaMesa = meshPS1(new THREE.BoxGeometry(1.12, 0.07, 0.10), matCarvalhoEscuro, 0.4);
  travessaMesa.position.set(0, 0.22, 0);
  mesaG.add(travessaMesa);

  // Puxadores dourados das gavetas
  for (const gx of [-0.30, 0.30]) {
    const pux = meshPS1(new THREE.BoxGeometry(0.08, 0.03, 0.03), matOuro, 0.2);
    pux.position.set(gx, mesaY - 0.09, 0.32);
    mesaG.add(pux);
  }

  // Pergaminho aberto das leis com selo de cera
  const pergG = new THREE.Group();
  pergG.position.set(0.02, mesaY + 0.045, 0.05);
  pergG.rotation.y = -0.08;
  mesaG.add(pergG);

  const folhaPerg = meshPS1(new THREE.BoxGeometry(0.46, 0.014, 0.34), matPergaminho, 0.3);
  pergG.add(folhaPerg);
  for (const sz of [-0.17, 0.17]) {
    const rolo = meshPS1(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 8), matPergaminho, 0.25);
    rolo.rotation.z = Math.PI / 2;
    rolo.position.set(0, 0.015, sz);
    pergG.add(rolo);
  }
  // Linhas de escrita + selo de cera vermelho com emblema dourado
  const matTinta = matPS1(0x2a1c14, 'tecido');
  for (let i = 0; i < 4; i++) {
    const linha = meshPS1(new THREE.BoxGeometry(0.28 - (i % 2) * 0.06, 0.004, 0.016), matTinta, 0.2, { castShadow: false });
    linha.position.set(-0.04, 0.009, -0.09 + i * 0.048);
    pergG.add(linha);
  }
  const seloCera = meshPS1(new THREE.CylinderGeometry(0.042, 0.046, 0.016, 8), matCera, 0.2);
  seloCera.position.set(0.14, 0.012, 0.08);
  pergG.add(seloCera);
  const fitaCera = meshPS1(new THREE.BoxGeometry(0.026, 0.008, 0.08), matCera, 0.2);
  fitaCera.position.set(0.14, 0.009, 0.12);
  pergG.add(fitaCera);

  // Tinteiro com pena branca
  const tintG = new THREE.Group();
  tintG.position.set(0.36, mesaY + 0.04, -0.14);
  mesaG.add(tintG);
  const tinteiro = meshPS1(new THREE.CylinderGeometry(0.036, 0.044, 0.065, 8), matFerro, 0.2);
  tinteiro.position.y = 0.032;
  tintG.add(tinteiro);
  const hastePena = meshPS1(new THREE.CylinderGeometry(0.005, 0.007, 0.24, 5), matPena, 0.2);
  hastePena.position.set(0.02, 0.14, 0);
  hastePena.rotation.z = -0.34;
  hastePena.rotation.x = 0.14;
  tintG.add(hastePena);
  const plumaPena = meshPS1(new THREE.BoxGeometry(0.032, 0.15, 0.008), matPena, 0.2);
  plumaPena.position.set(0.048, 0.20, -0.01);
  plumaPena.rotation.z = -0.34;
  plumaPena.rotation.x = 0.14;
  tintG.add(plumaPena);

  // Pilha de 3 livros em cima da mesa
  const pilhaMesa = criarPilhaLivros(0, 0, 0, 3, 0.92);
  grupo.remove(pilhaMesa);
  pilhaMesa.position.set(-0.46, mesaY + 0.04, -0.12);
  mesaG.add(pilhaMesa);

  // Castiçal dourado com 3 velas acesas em cima da mesa
  const castG = new THREE.Group();
  castG.position.set(0.46, mesaY + 0.04, 0.14);
  mesaG.add(castG);
  const castBase = meshPS1(new THREE.CylinderGeometry(0.045, 0.075, 0.04, 8), matOuro, 0.25);
  castBase.position.y = 0.02;
  castG.add(castBase);
  const castHaste = meshPS1(new THREE.CylinderGeometry(0.018, 0.026, 0.16, 6), matOuro, 0.25);
  castHaste.position.y = 0.10;
  castG.add(castHaste);
  const castBraco = meshPS1(new THREE.BoxGeometry(0.20, 0.018, 0.022), matOuro, 0.25);
  castBraco.position.y = 0.17;
  castG.add(castBraco);

  const chamasVelas = [];
  for (const vx of [-0.085, 0, 0.085]) {
    const vy = vx === 0 ? 0.24 : 0.22;
    const altV = vx === 0 ? 0.11 : 0.09;
    const vela = meshPS1(new THREE.CylinderGeometry(0.018, 0.020, altV, 6), matVela, 0.2);
    vela.position.set(vx, vy, 0);
    castG.add(vela);

    const chama = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), matChama);
    chama.scale.set(0.75, 1.45, 0.75);
    chama.position.set(vx, vy + altV / 2 + 0.028, 0);
    castG.add(chama);
    chamasVelas.push(chama);
  }

  // Luz quente das velas do castiçal da mesa
  const luzCastical = new THREE.PointLight(0xff9a38, 3.8, 5.8, 1.4);
  luzCastical.position.set(0.46, mesaY + 0.42, 0.14);
  mesaG.add(luzCastical);

  // 7. CADEIRA / TRONO DE MADEIRA E VELUDO (atrás da escrivaninha, sem tampar o Prefeito)
  const tronoG = new THREE.Group();
  tronoG.position.set(-1.72, 0, -0.34);
  tronoG.rotation.y = 0.46;
  grupo.add(tronoG);

  const assentoMadeira = meshPS1(new THREE.BoxGeometry(0.58, 0.07, 0.54), matCarvalhoEscuro, 0.4);
  assentoMadeira.position.y = 0.46;
  tronoG.add(assentoMadeira);
  const almofada = meshPS1(new THREE.BoxGeometry(0.50, 0.06, 0.48), matVeludo, 0.35);
  almofada.position.y = 0.51;
  tronoG.add(almofada);

  for (const sx of [-0.24, 0.24]) {
    for (const sz of [-0.22, 0.22]) {
      const peT = meshPS1(new THREE.BoxGeometry(0.07, 0.46, 0.07), matCarvalhoEscuro, 0.35);
      peT.position.set(sx, 0.23, sz);
      tronoG.add(peT);
    }
    const bracoT = meshPS1(new THREE.BoxGeometry(0.07, 0.06, 0.48), matCarvalho, 0.35);
    bracoT.position.set(sx, 0.70, 0);
    tronoG.add(bracoT);
    const colunaBraco = meshPS1(new THREE.BoxGeometry(0.06, 0.22, 0.06), matCarvalhoEscuro, 0.35);
    colunaBraco.position.set(sx, 0.58, 0.20);
    tronoG.add(colunaBraco);
  }

  const encostoMold = meshPS1(new THREE.BoxGeometry(0.58, 0.92, 0.08), matCarvalho, 0.4);
  encostoMold.position.set(0, 0.94, -0.23);
  tronoG.add(encostoMold);
  const encostoVeludo = meshPS1(new THREE.BoxGeometry(0.44, 0.76, 0.04), matVeludo, 0.35);
  encostoVeludo.position.set(0, 0.94, -0.18);
  tronoG.add(encostoVeludo);
  for (const sx of [-0.26, 0.26]) {
    const pinaculo = meshPS1(new THREE.OctahedronGeometry(0.055, 0), matOuro, 0.25);
    pinaculo.position.set(sx, 1.45, -0.23);
    tronoG.add(pinaculo);
  }

  // 8. TOCHAS DE PAREDE & CANDELABRO DE PÉ QUENTES (clima aconchegante)
  const chamasTochas = [];
  function criarTochaParede(x, y, z, rotY) {
    const tG = new THREE.Group();
    tG.position.set(x, y, z);
    tG.rotation.y = rotY;
    grupo.add(tG);

    const suporte = meshPS1(new THREE.BoxGeometry(0.07, 0.22, 0.10), matFerro, 0.3);
    tG.add(suporte);
    const cabo = meshPS1(new THREE.CylinderGeometry(0.032, 0.022, 0.34, 6), matCarvalhoEscuro, 0.3);
    cabo.rotation.x = 0.38;
    cabo.position.set(0, 0.12, 0.10);
    tG.add(cabo);
    const baciaT = meshPS1(new THREE.CylinderGeometry(0.068, 0.038, 0.07, 6), matFerro, 0.25);
    baciaT.position.set(0, 0.26, 0.16);
    tG.add(baciaT);
    const fogoT = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), matBrasa);
    fogoT.position.set(0, 0.38, 0.16);
    tG.add(fogoT);
    chamasTochas.push(fogoT);
  }

  criarTochaParede(-0.82, 2.08, -D / 2 + 0.24, 0);
  criarTochaParede(0.82, 2.08, -D / 2 + 0.24, 0);

  // Candelabro alto de ferro e ouro no canto direito
  const candPeG = new THREE.Group();
  candPeG.position.set(1.75, 0, -1.55);
  grupo.add(candPeG);
  const peBase = meshPS1(new THREE.CylinderGeometry(0.14, 0.22, 0.10, 6), matFerro, 0.35);
  peBase.position.y = 0.05;
  candPeG.add(peBase);
  const peHaste = meshPS1(new THREE.CylinderGeometry(0.035, 0.05, 1.48, 6), matFerro, 0.35);
  peHaste.position.y = 0.78;
  candPeG.add(peHaste);
  const peCoroa = meshPS1(new THREE.CylinderGeometry(0.18, 0.12, 0.06, 8), matOuro, 0.3);
  peCoroa.position.y = 1.52;
  candPeG.add(peCoroa);
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const vx = Math.cos(ang) * 0.12;
    const vz = Math.sin(ang) * 0.12;
    const velaP = meshPS1(new THREE.CylinderGeometry(0.02, 0.022, 0.12, 6), matVela, 0.2);
    velaP.position.set(vx, 1.61, vz);
    candPeG.add(velaP);
    const chP = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), matChama);
    chP.scale.set(0.75, 1.45, 0.75);
    chP.position.set(vx, 1.70, vz);
    candPeG.add(chP);
    chamasVelas.push(chP);
  }

  // Luzes do Escritório Medieval
  const luzTochas = new THREE.PointLight(0xff842c, 4.2, 8.5, 1.3);
  luzTochas.position.set(0, 2.55, -1.75);
  grupo.add(luzTochas);

  const luzCandelabro = new THREE.PointLight(0xff9b3d, 3.6, 7.0, 1.35);
  luzCandelabro.position.set(1.75, 1.85, -1.55);
  grupo.add(luzCandelabro);

  const luzVitral = new THREE.PointLight(0x74a4ff, 2.5, 7.5, 1.35);
  luzVitral.position.set(0, 2.35, -1.95);
  grupo.add(luzVitral);

  function atualizar(t) {
    const f1 = 1 + Math.sin(t * 9.8) * 0.09 + Math.sin(t * 19.3) * 0.05;
    const f2 = 1 + Math.cos(t * 11.4) * 0.08 + Math.sin(t * 21.7) * 0.04;
    luzCastical.intensity = 3.8 * f1;
    luzTochas.intensity = 4.2 * f2;
    luzCandelabro.intensity = 3.6 * f1;
    luzVitral.intensity = 2.5 + Math.sin(t * 1.4) * 0.25;

    chamasVelas.forEach((c, i) => {
      const s = 0.88 + Math.sin(t * (11 + i * 2.3) + i) * 0.18;
      c.scale.set(0.75, 1.45 * s, 0.75);
      c.rotation.y = t * (1.8 + i * 0.4);
    });
    chamasTochas.forEach((c, i) => {
      const s = 0.85 + Math.sin(t * (13 + i * 3.1) + i) * 0.24;
      c.scale.set(1, s, 1);
      c.rotation.y = t * (2.6 + i);
    });
  }

  return {
    grupo,
    atualizar,
    limites: { minX: -0.58, maxX: 1.55, minZ: -0.75, maxZ: 1.55 },
  };
}
