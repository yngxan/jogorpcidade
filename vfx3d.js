// Pacote de Efeitos & Gráficos VFX PS1 HD · Reinos da Muralha
// Usa o motor de partículas do vfx.js e adiciona efeitos com malhas 3D leves:
//  - corteEspada(): arco brilhante + faíscas (impacto de golpe)
//  - projetil(): bola de fogo Solaris / esfera arcana Umbra com rastro e explosão
//  - explosaoMagica(), raioArcano(), ondaArea(): magias e golpes de área (Boss)
//  - pedrasVoando(): pedras com física + poeira (construção de casa, Muralha desabando)
//  - ambiente(): folhas caindo de dia / vagalumes à noite / brasas e chamas de braseiros
//  - estrelaImpacto(), rachaduras(), rastro(): "bang" de impacto, chão rachando em brasa, rastro de arma
//  - auraAlmas(), gotejar(), sugarEnergia(): auras de Boss (almas subindo, veneno pingando, carga de magia)
//
// Uso:
//   import { criarVFX3D } from './vfx3d.js';
//   const fx = criarVFX3D();           // { grupo, ... } — adicione fx.grupo na cena
//   fx.setEscala(pipeline.getAltura()); // depois de cada resize do pipeline PS1
//   loop: fx.atualizar(dt);
import * as THREE from './vendor/three.module.min.js';
import { matPS1 } from './ps1.js';
import { criarVFX } from './vfx.js';

const CORES = {
  solaris: { nucleo: 0xfff0b0, cor: 0xff8a20, fim: 0xff2a00, luz: 0xff7a20 },
  umbra: { nucleo: 0xe8d8ff, cor: 0x9a5cff, fim: 0x2a8cff, luz: 0x8a4cff },
  neutro: { nucleo: 0xffffff, cor: 0xf0c456, fim: 0xffa020, luz: 0xf0c456 },
  teia: { nucleo: 0xffffff, cor: 0xd8d0ff, fim: 0x8a7cff, luz: 0xc8c0ff },
  veneno: { nucleo: 0xe8ffb0, cor: 0x8aff3a, fim: 0x1a8a2a, luz: 0x8aff3a },
};
const corDe = (f) => CORES[f] || CORES.umbra;

function matAditivo(cor) {
  return new THREE.MeshBasicMaterial({
    color: cor, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
}

export function criarVFX3D(opcoes = {}) {
  const base = criarVFX({ max: opcoes.max ?? 2600, escala: opcoes.escala ?? 1 });
  const grupo = base.grupo;
  const chaoY = opcoes.chaoY ?? 0;
  const efeitos = []; // { atualizar(dt) → false quando acabou, descartar() }

  function adicionar(ef) {
    efeitos.push(ef);
    return ef;
  }

  // Luzes pontuais pré-criadas e reaproveitadas. Nunca adicionamos/removemos luzes da cena
  // durante o jogo: no three.js isso muda a contagem de luzes e recompila TODOS os shaders (trava).
  const MAX_LUZES = opcoes.maxLuzes ?? 4;
  const luzesLivres = [];
  for (let i = 0; i < MAX_LUZES; i++) {
    const l = new THREE.PointLight(0xffffff, 0, 8, 1.6);
    grupo.add(l);
    luzesLivres.push(l);
  }
  function pegarLuz(cor, alcance) {
    const l = luzesLivres.pop();
    if (!l) return null;
    l.color.set(cor);
    l.distance = alcance;
    return l;
  }
  function soltarLuz(l) {
    if (!l) return;
    l.intensity = 0;
    luzesLivres.push(l);
  }

  function flashLuz(pos, cor, intensidade = 4, duracao = 0.35, alcance = 8) {
    const luz = pegarLuz(cor, alcance);
    if (!luz) return;
    luz.position.copy(pos);
    let t = 0;
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = Math.max(0, 1 - t / duracao);
        luz.intensity = intensidade * k * k;
        return t < duracao;
      },
      descartar() {
        soltarLuz(luz);
      },
    });
  }

  // ===================================================================
  // 1) IMPACTO DE GOLPE / CORTE DE ESPADA
  // ===================================================================
  const geoArco = new THREE.RingGeometry(0.62, 1.0, 20, 1, -Math.PI * 0.42, Math.PI * 0.84);
  /**
   * Arco brilhante de corte + faíscas.
   * @param pos  centro do golpe (mundo)
   * @param yaw  direção pra onde o golpe vai (rotação Y do personagem)
   * @param cor  cor do brilho (facção)
   * @param tam  raio do arco (~0.9 boneco normal)
   * @param inclinacao rotação do arco no próprio eixo (0 = horizontal, ~1.2 = diagonal)
   */
  function corteEspada(pos, yaw = 0, cor = 0xffd27a, tam = 0.9, inclinacao = 0.5) {
    const pivo = new THREE.Group();
    pivo.position.copy(pos);
    pivo.rotation.y = yaw;
    const plano = new THREE.Group();
    plano.rotation.set(-Math.PI / 2, 0, 0);
    plano.rotation.y = inclinacao;
    pivo.add(plano);
    const matFora = matAditivo(cor);
    const matDentro = matAditivo(0xffffff);
    const arcoFora = new THREE.Mesh(geoArco, matFora);
    const arcoDentro = new THREE.Mesh(geoArco, matDentro);
    arcoDentro.scale.setScalar(0.94);
    arcoFora.rotation.z = Math.PI / 2;
    arcoDentro.rotation.z = Math.PI / 2;
    plano.add(arcoFora, arcoDentro);
    pivo.scale.setScalar(tam);
    grupo.add(pivo);

    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    base.impacto({ x: pos.x - dx * 0.5, y: pos.y - 0.9, z: pos.z - dz * 0.5 }, dx, dz, cor);
    flashLuz(pos, cor, 3, 0.2, 5);

    let t = 0;
    const DUR = 0.28;
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = t / DUR;
        // Varre o arco e some
        plano.rotation.z = -0.9 + k * 1.8;
        pivo.scale.setScalar(tam * (0.85 + k * 0.35));
        matFora.opacity = Math.max(0, 1 - k) * 1.0;
        matDentro.opacity = Math.max(0, 1 - k * 1.6) * 0.9;
        matFora.color.set(cor).multiplyScalar(2.2);
        return t < DUR;
      },
      descartar() {
        grupo.remove(pivo);
        matFora.dispose();
        matDentro.dispose();
      },
    });
  }

  // ===================================================================
  // 2) EXPLOSÃO MÁGICA / PROJÉTIL DO MAGO
  // ===================================================================
  const geoEsfera = new THREE.IcosahedronGeometry(1, 1);
  const geoAnel = new THREE.RingGeometry(0.86, 1.0, 28);

  function explosaoMagica(pos, faccao = 'solaris', tam = 1) {
    const c = corDe(faccao);
    // Bola de luz que expande
    const matBola = matAditivo(c.nucleo);
    const bola = new THREE.Mesh(geoEsfera, matBola);
    bola.position.copy(pos);
    grupo.add(bola);
    // Anel de choque no chão
    const matAnel = matAditivo(c.cor);
    const anel = new THREE.Mesh(geoAnel, matAnel);
    anel.rotation.x = -Math.PI / 2;
    anel.position.set(pos.x, chaoY + 0.05, pos.z);
    grupo.add(anel);

    base.emitir(Math.round(70 * tam), {
      x: pos.x, y: pos.y, z: pos.z, esfera: [2.5 * tam, 6.5 * tam],
      vida: [0.4, 0.9], tam: [0.08, 0.16].map((v) => v * Math.sqrt(tam)), tamFim: 0,
      cor: c.nucleo, corFim: c.fim, intensidade: 3.4, intensidadeFim: 1.4, arrasto: 2.2, gravidade: 2,
    });
    base.emitir(Math.round(14 * tam), {
      aditivo: false, x: pos.x, y: pos.y, z: pos.z, raio: 0.4 * tam, raioY: 0.3 * tam,
      vel: [0, [0.5, 1.4], 0], espalha: 1.4 * tam,
      vida: [1.2, 2.0], tam: 0.5 * tam, tamFim: 1.6 * tam,
      cor: faccao === 'solaris' ? 0x3a2a26 : 0x241e36, corFim: 0x55505e, alfa: [0.35, 0.5], arrasto: 1.4,
    });
    flashLuz(pos, c.luz, 6 * tam, 0.45, 9 * tam);

    let t = 0;
    const DUR = 0.55;
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = Math.min(1, t / DUR);
        const r = (0.25 + Math.pow(k, 0.5) * 1.2) * tam;
        bola.scale.setScalar(r);
        matBola.opacity = (1 - k) * 0.85;
        matBola.color.set(c.nucleo).lerp(new THREE.Color(c.cor), k).multiplyScalar(2.4);
        const ra = (0.3 + k * 2.6) * tam;
        anel.scale.setScalar(ra);
        matAnel.opacity = (1 - k) * 0.9;
        matAnel.color.set(c.cor).multiplyScalar(2.0);
        return t < DUR;
      },
      descartar() {
        grupo.remove(bola, anel);
        matBola.dispose();
        matAnel.dispose();
      },
    });
  }

  /**
   * Projétil mágico do Mago: bola de fogo (solaris) ou esfera arcana (umbra).
   * Viaja de 'de' até 'para' com rastro e explode ao chegar.
   */
  function projetil(de, para, faccao = 'solaris', opts = {}) {
    const c = corDe(faccao);
    const vel = opts.velocidade ?? 11;
    const tam = opts.tamanho ?? 1;
    const inicio = de.clone();
    const fim = para.clone();
    const dist = inicio.distanceTo(fim);
    const dur = Math.max(0.15, dist / vel);
    const altura = opts.arco ?? Math.min(1.2, dist * 0.12);

    const corpo = new THREE.Group();
    const matNucleo = matAditivo(c.nucleo);
    const matAura = matAditivo(c.cor);
    const nucleo = new THREE.Mesh(geoEsfera, matNucleo);
    nucleo.scale.setScalar(0.13 * tam);
    const aura = new THREE.Mesh(geoEsfera, matAura);
    aura.scale.setScalar(0.24 * tam);
    corpo.add(nucleo, aura);
    if (faccao !== 'solaris') {
      // Esfera arcana ganha um anel girando
      const anel = new THREE.Mesh(new THREE.TorusGeometry(0.3 * tam, 0.02 * tam, 3, 12), matAura);
      corpo.add(anel);
      corpo.userData.anel = anel;
    }
    const luz = pegarLuz(c.luz, 6);
    corpo.position.copy(inicio);
    grupo.add(corpo);

    let t = 0;
    const _p = new THREE.Vector3();
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = Math.min(1, t / dur);
        _p.lerpVectors(inicio, fim, k);
        _p.y += Math.sin(k * Math.PI) * altura;
        corpo.position.copy(_p);
        if (luz) {
          luz.position.copy(_p);
          luz.intensity = 2.2 * tam;
        }
        const pulso = 1 + Math.sin(t * 40) * 0.12;
        aura.scale.setScalar(0.24 * tam * pulso);
        matNucleo.color.set(c.nucleo).multiplyScalar(2.6);
        matAura.color.set(c.cor).multiplyScalar(1.8);
        matAura.opacity = 0.75;
        if (corpo.userData.anel) {
          corpo.userData.anel.rotation.x = t * 9;
          corpo.userData.anel.rotation.y = t * 6;
        }
        // Rastro
        const n = base.taxa(corpo.uuid, 90 * tam, dt);
        if (n) base.emitir(n, {
          x: _p.x, y: _p.y, z: _p.z, raio: 0.08 * tam, raioY: 0.08 * tam,
          vel: [0, faccao === 'solaris' ? [0.3, 1.0] : [-0.2, 0.2], 0], espalha: 0.5,
          vida: [0.25, 0.55], tam: [0.08, 0.16].map((v) => v * tam), tamFim: 0,
          cor: c.nucleo, corFim: c.fim, intensidade: 3.0, intensidadeFim: 1.0, arrasto: 1.5,
          osc: faccao === 'solaris' ? 0 : [0.03, 0.08],
        });
        if (faccao === 'solaris') {
          const f = base.taxa(corpo.uuid + 'f', 14 * tam, dt);
          if (f) base.emitir(f, {
            aditivo: false, x: _p.x, y: _p.y, z: _p.z, vel: [0, [0.4, 0.9], 0], espalha: 0.3,
            vida: [0.6, 1.0], tam: 0.18 * tam, tamFim: 0.55 * tam, cor: 0x2a2220, corFim: 0x5a5458, alfa: 0.35,
          });
        }
        if (k >= 1) {
          explosaoMagica(fim, faccao, tam);
          if (opts.aoAcertar) opts.aoAcertar(fim.clone());
          return false;
        }
        return true;
      },
      descartar() {
        soltarLuz(luz);
        grupo.remove(corpo);
        matNucleo.dispose();
        matAura.dispose();
      },
    });
  }

  /**
   * Raio arcano contínuo (Boss / Mago Umbra): feixe tremendo entre dois pontos.
   */
  function raioArcano(de, para, faccao = 'umbra', duracao = 0.6, largura = 0.18) {
    const c = corDe(faccao);
    const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    const matFora = matAditivo(c.cor);
    const matDentro = matAditivo(0xffffff);
    const fora = new THREE.Mesh(geo, matFora);
    const dentro = new THREE.Mesh(geo, matDentro);
    fora.position.copy(de);
    fora.lookAt(para);
    fora.add(dentro);
    dentro.scale.set(0.38, 0.38, 1);
    const len = de.distanceTo(para);
    grupo.add(fora);
    const dir = para.clone().sub(de);
    flashLuz(para, c.luz, 6, duracao, 10);

    let t = 0;
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = Math.min(1, t / duracao);
        const abre = Math.min(1, t / 0.06);
        const larg = largura * abre * (1 - k * k) * (1 + Math.sin(t * 70) * 0.2);
        fora.scale.set(larg, larg, len);
        matFora.color.set(c.cor).multiplyScalar(2.4);
        matFora.opacity = 1;
        matDentro.opacity = 1 - k;
        // Faíscas ao longo do feixe + no ponto de impacto
        const n = base.taxa(fora.uuid, 140, dt);
        for (let i = 0; i < n; i++) {
          const u = Math.random();
          base.emitir(1, {
            x: de.x + dir.x * u, y: de.y + dir.y * u, z: de.z + dir.z * u,
            espalha: 1.6, vida: [0.2, 0.45], tam: [0.05, 0.1], tamFim: 0,
            cor: c.nucleo, corFim: c.cor, intensidade: 3.2, arrasto: 2,
          });
        }
        const m = base.taxa(fora.uuid + 'i', 60, dt);
        if (m) base.emitir(m, {
          x: para.x, y: para.y + 0.1, z: para.z, esfera: [1.5, 4.0], esferaCima: true,
          vida: [0.3, 0.6], tam: [0.06, 0.12], tamFim: 0, cor: c.nucleo, corFim: c.fim,
          intensidade: 3.2, gravidade: 6, arrasto: 1.2,
        });
        return t < duracao;
      },
      descartar() {
        grupo.remove(fora);
        geo.dispose();
        matFora.dispose();
        matDentro.dispose();
      },
    });
  }

  /**
   * Golpe de área: onda no chão + pedras + poeira (Boss batendo o cajado).
   */
  function ondaArea(pos, raio = 4, faccao = 'umbra') {
    const c = corDe(faccao);
    const mats = [];
    const aneis = [];
    for (let i = 0; i < 2; i++) {
      const m = matAditivo(i ? 0xffffff : c.cor);
      const a = new THREE.Mesh(geoAnel, m);
      a.rotation.x = -Math.PI / 2;
      a.position.set(pos.x, chaoY + 0.06 + i * 0.01, pos.z);
      grupo.add(a);
      mats.push(m);
      aneis.push(a);
    }
    base.emitir(36, {
      x: pos.x, y: chaoY + 0.15, z: pos.z, anel: [raio * 1.6, raio * 2.1], vel: [0, [0.4, 1.4], 0],
      vida: [0.5, 0.8], tam: 0.14, tamFim: 0.02, cor: c.nucleo, corFim: c.cor, intensidade: 3, arrasto: 2.2,
    });
    pedrasVoando(pos, 10, raio * 0.35);
    flashLuz(new THREE.Vector3(pos.x, chaoY + 1, pos.z), c.luz, 7, 0.5, raio * 2.5);

    let t = 0;
    const DUR = 0.75;
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = Math.min(1, t / DUR);
        aneis[0].scale.setScalar(0.2 + Math.pow(k, 0.6) * raio);
        aneis[1].scale.setScalar((0.2 + Math.pow(k, 0.6) * raio) * 0.93);
        mats[0].opacity = (1 - k);
        mats[0].color.set(c.cor).multiplyScalar(2.2);
        mats[1].opacity = (1 - k) * 0.7;
        return t < DUR;
      },
      descartar() {
        for (const a of aneis) grupo.remove(a);
        for (const m of mats) m.dispose();
      },
    });
  }

  /**
   * Teia grudada no chão: raios + anéis em espiral que aparecem rápido e somem devagar.
   */
  function teiaChao(pos, raio = 2) {
    const pts = [];
    const nRaios = 12;
    for (let i = 0; i < nRaios; i++) {
      const a = (i / nRaios) * Math.PI * 2;
      pts.push(0, 0, 0, Math.cos(a), 0, Math.sin(a));
    }
    for (let anel = 1; anel <= 5; anel++) {
      const r = anel / 5.4;
      for (let i = 0; i < nRaios; i++) {
        const a0 = (i / nRaios) * Math.PI * 2;
        const a1 = ((i + 1) / nRaios) * Math.PI * 2;
        const s = 0.92; // fio "cede" entre os raios
        pts.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos((a0 + a1) / 2) * r * s, 0, Math.sin((a0 + a1) / 2) * r * s);
        pts.push(Math.cos((a0 + a1) / 2) * r * s, 0, Math.sin((a0 + a1) / 2) * r * s, Math.cos(a1) * r, 0, Math.sin(a1) * r);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xe8e0ff, transparent: true, opacity: 0, depthWrite: false });
    const teia = new THREE.LineSegments(geo, mat);
    teia.position.set(pos.x, chaoY + 0.04, pos.z);
    teia.rotation.y = Math.random() * Math.PI;
    grupo.add(teia);
    base.emitir(40, {
      x: pos.x, y: chaoY + 0.3, z: pos.z, esfera: [1.5, 3.5], esferaCima: true,
      vida: [0.5, 1.0], tam: [0.05, 0.09], tamFim: 0, cor: 0xffffff, corFim: 0xb8a8ff,
      intensidade: 2.2, gravidade: 5, arrasto: 1.5,
    });
    let t = 0;
    const DUR = 3.2;
    adicionar({
      atualizar(dt) {
        t += dt;
        const abre = Math.min(1, t / 0.18);
        teia.scale.setScalar(raio * (0.3 + abre * 0.7));
        mat.opacity = t < DUR - 1 ? 0.85 * abre : 0.85 * Math.max(0, (DUR - t));
        return t < DUR;
      },
      descartar() {
        grupo.remove(teia);
        geo.dispose();
        mat.dispose();
      },
    });
  }

  /**
   * Poça de veneno: bolhas verdes subindo e estourando por ~2.5s.
   */
  function pocaVeneno(pos, raio = 0.8, dur = 2.5) {
    const c = CORES.veneno;
    let t = 0;
    const chave = 'poca' + Math.random();
    base.emitir(14, {
      x: pos.x, y: chaoY + 0.08, z: pos.z, anel: [1.2, 2.4], vel: [0, [0.3, 0.9], 0],
      vida: [0.3, 0.6], tam: [0.08, 0.14], tamFim: 0, cor: c.nucleo, corFim: c.fim, intensidade: 2.2, arrasto: 3,
    });
    adicionar({
      atualizar(dt) {
        t += dt;
        const fim = Math.max(0, 1 - t / dur);
        const n = base.taxa(chave, 28 * fim, dt);
        if (n) base.emitir(n, {
          x: pos.x, y: chaoY + 0.04, z: pos.z, raio: raio,
          vel: [0, [0.25, 0.8], 0], espalha: 0.15, vida: [0.4, 0.9], tam: [0.05, 0.12], tamFim: [0.12, 0.2],
          cor: c.cor, corFim: c.fim, intensidade: 1.8, intensidadeFim: 0.3, osc: [0.02, 0.05],
        });
        return t < dur;
      },
      descartar() {},
    });
  }

  // ===================================================================
  // 2b) IMPACTO PESADO: estrela "bang", rachaduras em brasa, rastro de arma
  // ===================================================================
  let texEstrela = null;
  function texturaEstrela() {
    if (texEstrela) return texEstrela;
    const N = 64;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d');
    const rad = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    rad.addColorStop(0, 'rgba(255,255,255,1)');
    rad.addColorStop(0.15, 'rgba(255,255,255,0.85)');
    rad.addColorStop(0.4, 'rgba(255,255,255,0.18)');
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, N, N);
    // Espetos em cruz + diagonais menores (flare de 8 pontas)
    g.globalCompositeOperation = 'lighter';
    g.translate(N / 2, N / 2);
    for (let i = 0; i < 4; i++) {
      const longo = i % 2 === 0 ? N / 2 : N * 0.3;
      const lg = g.createLinearGradient(-longo, 0, longo, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,1)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.fillRect(-longo, i % 2 === 0 ? -1.5 : -1, longo * 2, i % 2 === 0 ? 3 : 2);
      g.rotate(Math.PI / 4);
    }
    texEstrela = new THREE.CanvasTexture(cv);
    return texEstrela;
  }

  /** Estrela de impacto (bang): flare de 8 pontas que explode e some em ~0.25s, sempre virada pra câmera. */
  function estrelaImpacto(pos, cor = 0xffffff, tam = 1.5) {
    const mat = new THREE.SpriteMaterial({
      map: texturaEstrela(), color: new THREE.Color(cor).multiplyScalar(2.4), blending: THREE.AdditiveBlending,
      transparent: true, depthWrite: false, depthTest: false,
    });
    mat.rotation = Math.random() * Math.PI;
    const sp = new THREE.Sprite(mat);
    sp.position.copy(pos);
    sp.renderOrder = 999;
    grupo.add(sp);
    // núcleo branco menor, girando ao contrário
    const mat2 = mat.clone();
    mat2.color.setRGB(2.6, 2.6, 2.6);
    const sp2 = new THREE.Sprite(mat2);
    sp2.position.copy(pos);
    sp2.renderOrder = 1000;
    grupo.add(sp2);
    let t = 0;
    const DUR = 0.26;
    adicionar({
      atualizar(dt) {
        t += dt;
        const k = Math.min(1, t / DUR);
        const ease = 1 - Math.pow(1 - k, 3);
        sp.scale.setScalar(tam * (0.35 + ease * 1.25));
        sp2.scale.setScalar(tam * (0.2 + ease * 0.5) * (1 - k * 0.6));
        mat.rotation += dt * 2.5;
        mat2.rotation -= dt * 4;
        mat.opacity = 1 - k * k;
        mat2.opacity = 1 - k;
        return t < DUR;
      },
      descartar() {
        grupo.remove(sp, sp2);
        mat.dispose();
        mat2.dispose();
      },
    });
  }

  /**
   * Rachaduras no chão em brasa: galhos que crescem do centro, brilham branco→cor→escuro e esfriam.
   * Solta faíscas no impacto e brasas subindo enquanto esfriam.
   */
  function rachaduras(pos, raio = 2.5, faccao = 'umbra', dur = 2.6) {
    const c = corDe(faccao);
    const segs = []; // [ax, az, bx, bz, largura, distInicio]
    const nRamos = 6 + Math.floor(Math.random() * 3);
    function ramo(x, z, ang, comp, larg, prof) {
      const passo = raio / 6;
      let d = Math.hypot(x, z);
      for (let s = 0; s < comp; s++) {
        ang += (Math.random() - 0.5) * 0.7;
        const nx = x + Math.cos(ang) * passo;
        const nz = z + Math.sin(ang) * passo;
        const w = larg * (1 - s / (comp + 1));
        segs.push([x, z, nx, nz, w, d]);
        x = nx; z = nz; d = Math.hypot(x, z);
        if (prof < 2 && Math.random() < 0.28) ramo(x, z, ang + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5), Math.max(2, comp - s - 2), w * 0.7, prof + 1);
      }
    }
    for (let i = 0; i < nRamos; i++) {
      const a = (i / nRamos) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      ramo(Math.cos(a) * 0.15, Math.sin(a) * 0.15, a, 4 + Math.floor(Math.random() * 3), 0.07 + raio * 0.02, 0);
    }
    segs.sort((a, b) => a[5] - b[5]); // ordem de crescimento: do centro pra fora
    const pts = new Float32Array(segs.length * 18);
    let o = 0;
    for (const [ax, az, bx, bz, w] of segs) {
      const dx = bx - ax, dz = bz - az;
      const l = Math.hypot(dx, dz) || 1;
      const px = (-dz / l) * w, pz = (dx / l) * w;
      const q = [ax + px, az + pz, ax - px, az - pz, bx + px * 0.6, bz + pz * 0.6, bx - px * 0.6, bz - pz * 0.6];
      for (const [i0, i1] of [[0, 1], [2, 3], [4, 5], [2, 3], [6, 7], [4, 5]]) {
        pts[o++] = q[i0]; pts[o++] = 0; pts[o++] = q[i1];
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = matAditivo(c.nucleo);
    const malha = new THREE.Mesh(geo, mat);
    malha.position.set(pos.x, chaoY + 0.03, pos.z);
    malha.rotation.y = Math.random() * Math.PI * 2;
    malha.frustumCulled = false;
    grupo.add(malha);
    // Faíscas saindo das fendas
    base.emitir(30, {
      x: pos.x, y: chaoY + 0.1, z: pos.z, raio: raio * 0.6, vel: [0, [2.5, 5.5], 0], espalha: 2.5,
      vida: [0.4, 0.9], tam: [0.05, 0.09], tamFim: 0, cor: c.nucleo, corFim: c.cor, intensidade: 3.2, gravidade: 9, chao: true,
    });
    const total = segs.length * 6;
    const _c = new THREE.Color();
    const cN = new THREE.Color(c.nucleo), cC = new THREE.Color(c.cor), cF = new THREE.Color(c.fim);
    const chave = 'rach' + Math.random();
    let t = 0;
    adicionar({
      atualizar(dt) {
        t += dt;
        const cresce = Math.min(1, t / 0.16);
        geo.setDrawRange(0, Math.ceil((total / 6) * cresce) * 6);
        const k = Math.min(1, t / dur);
        // Esfria: branco-quente → cor → fim → apaga
        if (k < 0.2) _c.copy(cN).lerp(cC, k / 0.2);
        else _c.copy(cC).lerp(cF, (k - 0.2) / 0.8);
        const pulso = 1 + Math.sin(t * 18) * 0.08 * (1 - k);
        mat.color.copy(_c).multiplyScalar(2.6 * (1 - k * 0.6) * pulso);
        mat.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        const n = base.taxa(chave, 20 * (1 - k), dt);
        if (n) base.emitir(n, {
          x: pos.x, y: chaoY + 0.05, z: pos.z, raio: raio * 0.85, vel: [0, [0.4, 1.2], 0], espalha: 0.3,
          vida: [0.6, 1.2], tam: [0.03, 0.06], tamFim: 0, cor: c.cor, corFim: c.fim, intensidade: 2, osc: [0.02, 0.06],
        });
        return t < dur;
      },
      descartar() {
        grupo.remove(malha);
        geo.dispose();
        mat.dispose();
      },
    });
  }

  /**
   * Rastro de arma (fita entre dois pontos que se movem: ex. ponta e base do cajado).
   * getA/getB(v) escrevem a posição no mundo em v. Só aparece com movimento (parado = fita colapsa).
   */
  function rastro(getA, getB, cor = 0xffffff, dur = 0.6, segs = 16) {
    const pos = new Float32Array(segs * 6);
    const col = new Float32Array(segs * 6);
    const idx = [];
    for (let i = 0; i < segs - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    const atrPos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    const atrCol = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', atrPos);
    geo.setAttribute('color', atrCol);
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const malha = new THREE.Mesh(geo, mat);
    malha.frustumCulled = false;
    grupo.add(malha);
    const va = new THREE.Vector3(), vb = new THREE.Vector3();
    getA(va); getB(vb);
    for (let i = 0; i < segs; i++) {
      pos.set([va.x, va.y, va.z, vb.x, vb.y, vb.z], i * 6);
    }
    const cb = new THREE.Color(cor);
    let t = 0;
    const SOME = 0.25;
    adicionar({
      atualizar(dt) {
        t += dt;
        pos.copyWithin(6, 0, (segs - 1) * 6);
        if (t < dur) { getA(va); getB(vb); pos.set([va.x, va.y, va.z, vb.x, vb.y, vb.z], 0); }
        const fade = t < dur ? 1 : Math.max(0, 1 - (t - dur) / SOME);
        for (let i = 0; i < segs; i++) {
          const k = Math.pow(1 - i / (segs - 1), 2.2) * fade * 1.3;
          col[i * 6] = cb.r * k; col[i * 6 + 1] = cb.g * k; col[i * 6 + 2] = cb.b * k;
          col[i * 6 + 3] = cb.r * k * 0.08; col[i * 6 + 4] = cb.g * k * 0.08; col[i * 6 + 5] = cb.b * k * 0.08;
        }
        atrPos.needsUpdate = true;
        atrCol.needsUpdate = true;
        return t < dur + SOME;
      },
      descartar() {
        grupo.remove(malha);
        geo.dispose();
        mat.dispose();
      },
    });
  }

  // ===================================================================
  // 2c) AURAS DE BOSS (chamar todo frame)
  // ===================================================================
  /** Almas subindo em espiral em volta de um ponto do chão (Lich). */
  function auraAlmas(pos, dt, faccao = 'umbra', forca = 1, raio = 0.9) {
    const c = corDe(faccao);
    const n = base.taxa('almas' + faccao, 14 * forca, dt);
    if (n) base.emitir(n, {
      x: pos.x, y: chaoY + 0.1, z: pos.z, raio, vel: [0, [0.5, 1.3], 0], espalha: 0.25,
      vida: [1.2, 2.2], tam: [0.06, 0.13], tamFim: 0, cor: c.nucleo, corFim: c.fim, intensidade: 1.7, intensidadeFim: 0.4,
      osc: [0.05, 0.12],
    });
  }

  /** Gotas pingando de um ponto (veneno das presas, magma, sangue arcano...). */
  function gotejar(pos, dt, cor = CORES.veneno.cor, porSeg = 2, chave = 'gota') {
    const n = base.taxa(chave, porSeg, dt);
    if (n) base.emitir(n, {
      x: pos.x, y: pos.y, z: pos.z, vel: [0, [-0.3, 0], 0], espalha: 0.1,
      vida: [0.8, 1.2], tam: [0.035, 0.055], tamFim: 0.03, cor, corFim: cor, intensidade: 2.2, gravidade: 7, chao: true,
    });
  }

  /** Energia sendo sugada pra um ponto (carregando magia): faíscas vindo de uma casca até o centro. */
  function sugarEnergia(pos, dt, faccao = 'umbra', forca = 1, raio = 0.8) {
    const c = corDe(faccao);
    const n = base.taxa('suga' + faccao, 45 * forca, dt);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(1 - u * u);
      const dx = rr * Math.cos(th), dy = u, dz = rr * Math.sin(th);
      const vida = 0.28;
      base.emitir(1, {
        x: pos.x + dx * raio, y: pos.y + dy * raio, z: pos.z + dz * raio,
        vel: [(-dx * raio) / vida, (-dy * raio) / vida, (-dz * raio) / vida],
        vida, tam: 0.03, tamFim: 0.08, cor: c.fim, corFim: c.nucleo, intensidade: 1.5, intensidadeFim: 3.2,
      });
    }
  }

  // ===================================================================
  // 3) POEIRA & PEDRAS VOANDO (construção / Muralha desabando)
  // ===================================================================
  const geoPedra = new THREE.DodecahedronGeometry(1, 0);
  const matPedra = matPS1(0x6a6272, 'pedra');
  const matPedraEsc = matPS1(0x403a48, 'pedra');
  const MAX_PEDRAS = 60;
  const pedras = [];
  function pedrasVoando(pos, quantidade = 12, forca = 1, cor) {
    for (let i = 0; i < quantidade; i++) {
      if (pedras.length >= MAX_PEDRAS) {
        const velha = pedras.shift();
        grupo.remove(velha.mesh);
      }
      const r = 0.06 + Math.random() * 0.14;
      const m = new THREE.Mesh(geoPedra, i % 3 ? matPedra : matPedraEsc);
      m.scale.set(r, r * (0.6 + Math.random() * 0.5), r);
      m.castShadow = true;
      const a = Math.random() * Math.PI * 2;
      const sp = (1.5 + Math.random() * 3.5) * forca;
      m.position.set(pos.x + Math.cos(a) * 0.3, (pos.y ?? chaoY) + 0.3, pos.z + Math.sin(a) * 0.3);
      grupo.add(m);
      pedras.push({
        mesh: m,
        v: new THREE.Vector3(Math.cos(a) * sp, (3 + Math.random() * 5) * Math.sqrt(forca), Math.sin(a) * sp),
        rot: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        vida: 2.4 + Math.random(),
        r,
      });
    }
    base.poeiraQueda({ x: pos.x, y: (pos.y ?? chaoY) + 0.5, z: pos.z }, cor);
  }

  function atualizarPedras(dt) {
    for (let i = pedras.length - 1; i >= 0; i--) {
      const p = pedras[i];
      p.vida -= dt;
      p.v.y -= 16 * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      const piso = chaoY + p.r * 0.6;
      if (p.mesh.position.y < piso) {
        p.mesh.position.y = piso;
        if (Math.abs(p.v.y) > 1.2) {
          p.v.y = -p.v.y * 0.32;
          p.v.x *= 0.55; p.v.z *= 0.55;
          p.rot.multiplyScalar(0.5);
        } else {
          p.v.set(p.v.x * 0.85, 0, p.v.z * 0.85);
          p.rot.multiplyScalar(0.8);
        }
      }
      p.mesh.rotation.x += p.rot.x * dt;
      p.mesh.rotation.y += p.rot.y * dt;
      p.mesh.rotation.z += p.rot.z * dt;
      // Afunda no chão no fim da vida
      if (p.vida < 0.5) p.mesh.position.y -= dt * 0.4;
      if (p.vida <= 0) {
        grupo.remove(p.mesh);
        pedras.splice(i, 1);
      }
    }
  }

  // ===================================================================
  // 4) AMBIENTE: folhas caindo de dia / vagalumes à noite
  // ===================================================================
  const MAX_FOLHAS = 70;
  const geoFolha = new THREE.PlaneGeometry(0.16, 0.1);
  const matFolha = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const folhasMesh = new THREE.InstancedMesh(geoFolha, matFolha, MAX_FOLHAS);
  folhasMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  folhasMesh.frustumCulled = false;
  folhasMesh.count = 0;
  grupo.add(folhasMesh);
  const CORES_FOLHA = [0x6a8a2a, 0x8a9a30, 0xc88a28, 0xb85a1c, 0x9a3a1a].map((h) => new THREE.Color(h));
  const folhas = [];
  const _m4 = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3(1, 1, 1);
  const _pp = new THREE.Vector3();

  function soltarFolha(foco, raio) {
    if (folhas.length >= MAX_FOLHAS) return;
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * raio;
    folhas.push({
      p: new THREE.Vector3(foco.x + Math.cos(a) * r, chaoY + 5 + Math.random() * 3, foco.z + Math.sin(a) * r),
      queda: 0.5 + Math.random() * 0.5,
      fase: Math.random() * 10,
      giro: new THREE.Vector3(Math.random() * 3, Math.random() * 3, Math.random() * 3),
      vida: 0,
      noChao: 0,
      cor: CORES_FOLHA[Math.floor(Math.random() * CORES_FOLHA.length)],
    });
  }

  function atualizarFolhas(dt) {
    let n = 0;
    for (let i = folhas.length - 1; i >= 0; i--) {
      const f = folhas[i];
      f.vida += dt;
      if (f.p.y > chaoY + 0.03) {
        // Balanço de folha caindo (zigue-zague + vento)
        f.p.y -= f.queda * dt * (0.7 + Math.abs(Math.sin(f.vida * 2.2 + f.fase)) * 0.6);
        f.p.x += (Math.sin(f.vida * 1.8 + f.fase) * 0.9 + 0.35) * dt;
        f.p.z += Math.cos(f.vida * 1.3 + f.fase) * 0.5 * dt;
        _e.set(f.vida * f.giro.x, f.vida * f.giro.y, Math.sin(f.vida * 2 + f.fase) * 0.9);
      } else {
        f.p.y = chaoY + 0.03;
        f.noChao += dt;
        _e.set(-Math.PI / 2, f.fase, 0);
      }
      if (f.noChao > 4) { folhas.splice(i, 1); continue; }
      const enc = f.noChao > 3 ? 1 - (f.noChao - 3) : 1;
      _q.setFromEuler(_e);
      _s.setScalar(enc);
      _m4.compose(f.p, _q, _s);
      folhasMesh.setMatrixAt(n, _m4);
      folhasMesh.setColorAt(n, f.cor);
      n++;
    }
    folhasMesh.count = n;
    folhasMesh.instanceMatrix.needsUpdate = true;
    if (folhasMesh.instanceColor) folhasMesh.instanceColor.needsUpdate = true;
  }

  /**
   * Chame todo frame. modo: 'dia' (folhas + poeira) | 'noite' (vagalumes) | 'dungeon' (cinzas e poeira fria)
   */
  function ambiente(foco, dt, modo = 'dia', raio = 14) {
    _pp.set(foco.x, chaoY, foco.z);
    if (modo === 'dia') {
      const n = base.taxa('folhas', 7, dt);
      for (let i = 0; i < n; i++) soltarFolha(_pp, raio);
      base.poeiraAr(_pp, dt, 0.6);
    } else if (modo === 'noite') {
      base.vagalumes(_pp, dt, 0xffe070, 0.6);
      base.vagalumes(_pp, dt, 0x9cff6a, 0.4);
    } else {
      const n = base.taxa('cinzas', 10, dt);
      if (n) base.emitir(n, {
        x: _pp.x, y: chaoY + 4.5, z: _pp.z, raio, raioY: 1.5,
        vel: [[-0.1, 0.1], [-0.35, -0.1], [-0.1, 0.1]], espalha: 0.1,
        vida: [5, 8], tam: [0.035, 0.06], cor: 0xb8a8d8, intensidade: 1.1, alfa: [0.4, 0.7], osc: [0.2, 0.5],
      });
    }
  }

  /** Fogo contínuo de braseiros/tochas: tipo 'fogo' | 'azul' | 'roxo' */
  function chamas(pontos, dt, origem = null) {
    for (const p of pontos) {
      const x = p.x + (origem ? origem.x : 0);
      const y = p.y + (origem ? origem.y : 0);
      const z = p.z + (origem ? origem.z : 0);
      if (p.tipo === 'azul' || p.tipo === 'roxo') {
        const corA = p.tipo === 'azul' ? 0x8ad8ff : 0xd8a0ff;
        const corB = p.tipo === 'azul' ? 0x1a4cff : 0x6a10ff;
        const n = base.taxa(`ch${x},${z}`, 24, dt);
        if (n) base.emitir(n, {
          x, y, z, raio: 0.28, vel: [0, [1.2, 2.6], 0], espalha: 0.6,
          vida: [0.5, 1.1], tam: [0.06, 0.12], tamFim: 0, cor: corA, corFim: corB,
          intensidade: 3.0, intensidadeFim: 1.4, arrasto: 0.8, osc: [0.03, 0.12],
        });
      } else {
        base.faiscasFogo({ x, y, z }, dt, 0.8);
      }
    }
  }

  function atualizar(dt) {
    for (let i = efeitos.length - 1; i >= 0; i--) {
      const ef = efeitos[i];
      if (!ef.atualizar(dt)) {
        if (ef.descartar) ef.descartar(); // efeitos só de partículas não têm o que descartar
        efeitos.splice(i, 1);
      }
    }
    atualizarPedras(dt);
    atualizarFolhas(dt);
    base.atualizar(dt);
  }

  return {
    ...base,
    grupo,
    atualizar,
    corteEspada,
    projetil,
    explosaoMagica,
    raioArcano,
    ondaArea,
    teiaChao,
    pocaVeneno,
    estrelaImpacto,
    rachaduras,
    rastro,
    auraAlmas,
    gotejar,
    sugarEnergia,
    pedrasVoando,
    ambiente,
    chamas,
    flashLuz,
  };
}
