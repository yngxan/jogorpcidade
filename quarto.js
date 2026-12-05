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
