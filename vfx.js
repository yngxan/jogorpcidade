// VFX PS1 · Sistema de partículas leve (THREE.Points + simulação na CPU)
// - Partículas quadradas "pixeladas" que combinam com o pipeline PS1
// - Duas camadas: ADITIVA (fogo, faíscas, magia, brilho) e NORMAL (fumaça, poeira, estilhaços)
// - Valores de cor acima de 1.0 alimentam o bloom do pipeline (render target HalfFloat)
import * as THREE from './vendor/three.module.min.js';

const VERT = `
  attribute float aTam;
  attribute vec4 aCor;
  uniform float uEscala;
  uniform float uTamMult;
  uniform vec2 uNevoa;
  varying vec4 vCor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float prof = max(0.1, -mv.z);
    gl_PointSize = clamp(aTam * uTamMult * uEscala * projectionMatrix[1][1] / prof, 1.0, 96.0);
    float nev = 1.0 - smoothstep(uNevoa.x, uNevoa.y, prof);
    vCor = vec4(aCor.rgb, aCor.a * nev);
  }
`;

const FRAG = `
  uniform float uRedondo;
  varying vec4 vCor;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    // Quadrado duro (pixel PS1) ou disco suave (fumaça), conforme a camada
    float r = length(d) * 2.0;
    float a = mix(1.0, 1.0 - smoothstep(0.55, 1.0, r), uRedondo);
    if (a <= 0.01 || vCor.a <= 0.003) discard;
    gl_FragColor = vec4(vCor.rgb, vCor.a * a);
  }
`;

function criarCamada(max, aditiva, escala) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(max * 3);
  const tam = new Float32Array(max);
  const cor = new Float32Array(max * 4);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aTam', new THREE.BufferAttribute(tam, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCor', new THREE.BufferAttribute(cor, 4).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  // Evita culling errado (as partículas andam pelo mapa inteiro)
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uEscala: { value: 270 },
      uTamMult: { value: escala },
      uNevoa: { value: new THREE.Vector2(60, 180) },
      uRedondo: { value: aditiva ? 0.0 : 1.0 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: aditiva ? THREE.AdditiveBlending : THREE.NormalBlending,
  });

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = aditiva ? 12 : 11;

  // Estado de simulação (struct-of-arrays)
  const s = {
    n: 0,
    max,
    px: new Float32Array(max), py: new Float32Array(max), pz: new Float32Array(max),
    vx: new Float32Array(max), vy: new Float32Array(max), vz: new Float32Array(max),
    vida: new Float32Array(max), vidaMax: new Float32Array(max),
    t0: new Float32Array(max), t1: new Float32Array(max),
    r0: new Float32Array(max), g0: new Float32Array(max), b0: new Float32Array(max),
    r1: new Float32Array(max), g1: new Float32Array(max), b1: new Float32Array(max),
    a: new Float32Array(max),
    grav: new Float32Array(max), arr: new Float32Array(max),
    osc: new Float32Array(max), fase: new Float32Array(max),
    chao: new Uint8Array(max),
  };

  function copiar(de, para) {
    for (const k of ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'vida', 'vidaMax', 't0', 't1', 'r0', 'g0', 'b0', 'r1', 'g1', 'b1', 'a', 'grav', 'arr', 'osc', 'fase', 'chao']) {
      s[k][para] = s[k][de];
    }
  }

  function atualizar(dt, t) {
    let i = 0;
    while (i < s.n) {
      s.vida[i] += dt;
      if (s.vida[i] >= s.vidaMax[i]) {
        s.n--;
        if (i !== s.n) copiar(s.n, i);
        continue;
      }
      const amort = Math.max(0, 1 - s.arr[i] * dt);
      s.vx[i] *= amort; s.vy[i] *= amort; s.vz[i] *= amort;
      s.vy[i] -= s.grav[i] * dt;
      s.px[i] += s.vx[i] * dt;
      s.py[i] += s.vy[i] * dt;
      s.pz[i] += s.vz[i] * dt;
      if (s.chao[i] && s.py[i] < 0.06) {
        s.py[i] = 0.06;
        s.vy[i] = -s.vy[i] * 0.35;
        s.vx[i] *= 0.6; s.vz[i] *= 0.6;
      }
      i++;
    }

    for (let k = 0; k < s.n; k++) {
      const u = s.vida[k] / s.vidaMax[k];
      // Entra rápido, some suave
      const alfa = Math.min(1, u * 8) * (1 - u) * (1 - u) * 1.35 * s.a[k];
      const o = s.osc[k];
      const ox = o ? Math.sin(t * 2.1 + s.fase[k]) * o : 0;
      const oz = o ? Math.cos(t * 1.7 + s.fase[k] * 1.3) * o : 0;
      const oy = o ? Math.sin(t * 2.9 + s.fase[k] * 0.7) * o * 0.5 : 0;
      pos[k * 3] = s.px[k] + ox;
      pos[k * 3 + 1] = s.py[k] + oy;
      pos[k * 3 + 2] = s.pz[k] + oz;
      tam[k] = s.t0[k] + (s.t1[k] - s.t0[k]) * u;
      cor[k * 4] = s.r0[k] + (s.r1[k] - s.r0[k]) * u;
      cor[k * 4 + 1] = s.g0[k] + (s.g1[k] - s.g0[k]) * u;
      cor[k * 4 + 2] = s.b0[k] + (s.b1[k] - s.b0[k]) * u;
      cor[k * 4 + 3] = alfa;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.aTam.needsUpdate = true;
    geo.attributes.aCor.needsUpdate = true;
    geo.setDrawRange(0, s.n);
  }

  return { pts, mat, s, atualizar };
}

const _c0 = new THREE.Color();
const _c1 = new THREE.Color();

function aleat(v) {
  // número fixo ou intervalo [min, max]
  return Array.isArray(v) ? v[0] + Math.random() * (v[1] - v[0]) : v;
}

// escala: encolhe o efeito inteiro (tamanho, espalhamento, velocidade) — ex. 0.3 no quarto,
// onde a câmera fica a ~3m. As posições passadas em emitir() continuam em coordenadas do pai.
export function criarVFX({ max = 1800, escala = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'vfx';
  grupo.scale.setScalar(escala);
  const aditiva = criarCamada(max, true, escala);
  const normal = criarCamada(Math.round(max * 0.5), false, escala);
  grupo.add(normal.pts, aditiva.pts);
  let tempo = 0;

  /**
   * Emite N partículas.
   * cfg: { x,y,z, raio, vel:[vx,vy,vz], espalha, esfera, vida, tam, tamFim, cor, corFim,
   *        intensidade, alfa, gravidade, arrasto, osc, chao, aditivo }
   * Campos numéricos aceitam [min,max] para aleatoriedade.
   */
  function emitir(n, cfg) {
    const camada = cfg.aditivo === false ? normal : aditiva;
    const s = camada.s;
    _c0.set(cfg.cor ?? 0xffffff);
    _c1.set(cfg.corFim ?? cfg.cor ?? 0xffffff);
    const k = cfg.intensidade ?? 1;
    const raio = cfg.raio ?? 0;
    const v = cfg.vel ?? [0, 0, 0];
    const esp = cfg.espalha ?? 0;
    for (let q = 0; q < n; q++) {
      if (s.n >= s.max) return;
      const i = s.n++;
      let ox = 0, oy = 0, oz = 0;
      if (raio) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * raio;
        ox = Math.cos(a) * r;
        oz = Math.sin(a) * r;
        oy = (cfg.raioY ?? 0) * (Math.random() - 0.5) * 2;
      }
      s.px[i] = cfg.x / escala + ox; s.py[i] = cfg.y / escala + oy; s.pz[i] = cfg.z / escala + oz;
      if (cfg.esfera) {
        // Explosão esférica uniforme
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(1 - u * u);
        const vel = aleat(cfg.esfera);
        s.vx[i] = rr * Math.cos(th) * vel + aleat(v[0]);
        s.vy[i] = Math.abs(u) * vel * (cfg.esferaCima ? 1 : Math.sign(u)) + aleat(v[1]);
        s.vz[i] = rr * Math.sin(th) * vel + aleat(v[2]);
      } else if (cfg.anel) {
        // Anel horizontal (onda de choque)
        const th = (q / n) * Math.PI * 2 + Math.random() * 0.2;
        const vel = aleat(cfg.anel);
        s.vx[i] = Math.cos(th) * vel;
        s.vy[i] = aleat(v[1]);
        s.vz[i] = Math.sin(th) * vel;
      } else {
        s.vx[i] = aleat(v[0]) + (Math.random() - 0.5) * esp;
        s.vy[i] = aleat(v[1]) + (Math.random() - 0.5) * esp;
        s.vz[i] = aleat(v[2]) + (Math.random() - 0.5) * esp;
      }
      s.vida[i] = 0;
      s.vidaMax[i] = Math.max(0.05, aleat(cfg.vida ?? 1));
      const t0 = aleat(cfg.tam ?? 0.12);
      s.t0[i] = t0;
      s.t1[i] = cfg.tamFim !== undefined ? aleat(cfg.tamFim) : t0;
      s.r0[i] = _c0.r * k; s.g0[i] = _c0.g * k; s.b0[i] = _c0.b * k;
      const kf = cfg.intensidadeFim ?? k;
      s.r1[i] = _c1.r * kf; s.g1[i] = _c1.g * kf; s.b1[i] = _c1.b * kf;
      s.a[i] = aleat(cfg.alfa ?? 1);
      s.grav[i] = cfg.gravidade ?? 0;
      s.arr[i] = cfg.arrasto ?? 0;
      s.osc[i] = aleat(cfg.osc ?? 0);
      s.fase[i] = Math.random() * 100;
      s.chao[i] = cfg.chao ? 1 : 0;
    }
  }

  // Acumuladores para emissão contínua estável (independe do FPS)
  const acum = new Map();
  function taxa(chave, porSegundo, dt) {
    const v = (acum.get(chave) || 0) + porSegundo * dt;
    const n = Math.floor(v);
    acum.set(chave, v - n);
    return n;
  }

  // ===================== PRESETS =====================
  const presets = {
    faiscasFogo(p, dt, mult = 1) {
      const n = taxa(`fa${p.x},${p.z}`, 26 * mult, dt);
      if (n) emitir(n, {
        x: p.x, y: p.y, z: p.z, raio: 0.22,
        vel: [0, [1.4, 3.2], 0], espalha: 0.9,
        vida: [0.5, 1.2], tam: [0.06, 0.12], tamFim: 0.02,
        cor: 0xffd27a, corFim: 0xff3a08, intensidade: 3.2, intensidadeFim: 1.6,
        arrasto: 0.8, gravidade: -0.6, osc: [0.02, 0.12],
      });
      const c = taxa(`ch${p.x},${p.z}`, 18 * mult, dt);
      if (c) emitir(c, {
        x: p.x, y: p.y - 0.15, z: p.z, raio: 0.16,
        vel: [0, [0.8, 1.5], 0], espalha: 0.25,
        vida: [0.25, 0.5], tam: [0.22, 0.32], tamFim: 0.05,
        cor: 0xffb040, corFim: 0xff2a00, intensidade: 2.4, intensidadeFim: 1.0,
      });
      const f = taxa(`fu${p.x},${p.z}`, 5 * mult, dt);
      if (f) emitir(f, {
        aditivo: false,
        x: p.x, y: p.y + 0.4, z: p.z, raio: 0.14,
        vel: [[0.1, 0.35], [0.7, 1.2], [-0.1, 0.1]], espalha: 0.25,
        vida: [2.2, 3.6], tam: [0.25, 0.4], tamFim: [1.1, 1.7],
        cor: 0x3a3238, corFim: 0x6a6670, alfa: [0.28, 0.42], arrasto: 0.25,
      });
    },
    chamaCristal(p, dt, mult = 1) {
      const n = taxa(`cr${p.x},${p.z}`, 20 * mult, dt);
      if (n) emitir(n, {
        x: p.x, y: p.y, z: p.z, raio: 0.3,
        vel: [0, [0.6, 1.6], 0], espalha: 0.3,
        vida: [1.0, 2.0], tam: [0.06, 0.13], tamFim: 0.0,
        cor: 0x9affff, corFim: 0x7a3cff, intensidade: 2.8, intensidadeFim: 1.4,
        arrasto: 0.4, osc: [0.08, 0.25],
      });
      const r = taxa(`cr2${p.x},${p.z}`, 10 * mult, dt);
      if (r) emitir(r, {
        x: p.x, y: p.y - 0.1, z: p.z, raio: 0.12,
        vel: [0, [0.4, 0.9], 0],
        vida: [0.35, 0.6], tam: [0.2, 0.3], tamFim: 0.04,
        cor: 0x44ffe0, corFim: 0x2244ff, intensidade: 2.0, intensidadeFim: 0.8,
      });
    },
    brasaLanterna(p, dt, mult = 1) {
      const n = taxa(`la${p.x},${p.z}`, 2.2 * mult, dt);
      if (n) emitir(n, {
        x: p.x, y: p.y, z: p.z, raio: 0.12,
        vel: [0, [0.15, 0.5], 0], espalha: 0.3,
        vida: [1.4, 2.6], tam: [0.04, 0.07], tamFim: 0.01,
        cor: 0xffd890, corFim: 0xff6a10, intensidade: 3.0, intensidadeFim: 1.2,
        osc: [0.1, 0.3],
      });
    },
    orbeDourado(p, dt) {
      const n = taxa('orbe', 8, dt);
      if (n) emitir(n, {
        x: p.x, y: p.y, z: p.z, raio: 0.9, raioY: 0.5,
        vel: [0, [-0.3, 0.3], 0], espalha: 0.4,
        vida: [1.2, 2.2], tam: [0.06, 0.1], tamFim: 0.0,
        cor: 0xfff0b0, corFim: 0xffa020, intensidade: 3.0, osc: [0.1, 0.3],
      });
    },
    vagalumes(foco, dt, cor, mult = 1) {
      const n = taxa(`vg${cor}`, 9 * mult, dt);
      if (n) emitir(n, {
        x: foco.x, y: 0.4, z: foco.z, raio: 16, raioY: 0.4,
        vel: [0, [0.05, 0.35], 0], espalha: 0.5,
        vida: [3.5, 6.0], tam: [0.06, 0.09],
        cor, intensidade: 3.4, osc: [0.3, 0.8],
      });
    },
    poeiraAr(foco, dt, mult = 1) {
      const n = taxa('pa', 6 * mult, dt);
      if (n) emitir(n, {
        x: foco.x, y: 1.6, z: foco.z, raio: 15, raioY: 1.4,
        vel: [[0.15, 0.4], [-0.05, 0.08], [0.0, 0.15]], espalha: 0.1,
        vida: [4, 7], tam: [0.04, 0.07],
        cor: 0xfff2c8, intensidade: 1.2, alfa: [0.35, 0.6], osc: [0.15, 0.4],
      });
    },
    // ---------- Explosões / ações ----------
    clique(p, cor = 0xffe9a8) {
      emitir(24, {
        x: p.x, y: p.y + 0.1, z: p.z, anel: [3.2, 4.4], vel: [0, [0.2, 0.6], 0],
        vida: [0.35, 0.55], tam: 0.1, tamFim: 0.02, cor, intensidade: 2.6, arrasto: 4.0,
      });
      emitir(18, {
        x: p.x, y: p.y + 0.2, z: p.z, esfera: [1.0, 3.2], esferaCima: true,
        vida: [0.5, 0.9], tam: [0.07, 0.12], tamFim: 0.0, cor, corFim: 0xffffff,
        intensidade: 3.0, gravidade: 3.5, arrasto: 1.2,
      });
    },
    brilhoXP(p) {
      emitir(46, {
        x: p.x, y: p.y + 0.3, z: p.z, raio: 0.55,
        vel: [0, [1.4, 3.4], 0], espalha: 0.5,
        vida: [0.8, 1.5], tam: [0.06, 0.12], tamFim: 0.0,
        cor: 0x9affff, corFim: 0x3a7aff, intensidade: 3.2, arrasto: 1.1, osc: [0.05, 0.2],
      });
      emitir(26, {
        x: p.x, y: p.y + 0.15, z: p.z, anel: [2.0, 2.8], vel: [0, 0.1, 0],
        vida: 0.45, tam: 0.09, tamFim: 0.02, cor: 0x66ffe0, intensidade: 2.6, arrasto: 4.5,
      });
    },
    moedas(p) {
      emitir(30, {
        x: p.x, y: p.y + 1.0, z: p.z, esfera: [1.6, 3.4], esferaCima: true,
        vida: [1.0, 1.6], tam: [0.1, 0.15], cor: 0xffd24a, corFim: 0xffa018,
        intensidade: 2.2, gravidade: 9.0, chao: true,
      });
      emitir(16, {
        x: p.x, y: p.y + 1.0, z: p.z, esfera: [0.6, 1.6],
        vida: [0.5, 0.9], tam: 0.07, tamFim: 0, cor: 0xffffff, intensidade: 3.5,
      });
    },
    colunaNivel(p) {
      emitir(110, {
        x: p.x, y: p.y, z: p.z, raio: 0.7,
        vel: [0, [3.0, 7.5], 0], espalha: 0.2,
        vida: [0.9, 1.6], tam: [0.08, 0.15], tamFim: 0.0,
        cor: 0xfff2b0, corFim: 0xffa020, intensidade: 3.6, intensidadeFim: 1.8, arrasto: 0.9,
      });
      emitir(40, {
        x: p.x, y: p.y + 0.1, z: p.z, anel: [4.5, 6.0], vel: [0, 0.2, 0],
        vida: 0.6, tam: 0.12, tamFim: 0.02, cor: 0xffe9a8, intensidade: 3.0, arrasto: 3.5,
      });
    },
    impacto(p, dirX, dirZ, cor) {
      emitir(22, {
        x: p.x + dirX * 0.55, y: p.y + 0.9, z: p.z + dirZ * 0.55,
        vel: [dirX * 2.6, [0.6, 2.0], dirZ * 2.6], espalha: 2.6,
        vida: [0.25, 0.5], tam: [0.05, 0.1], tamFim: 0.0,
        cor: 0xffffff, corFim: cor, intensidade: 3.4, intensidadeFim: 1.8, gravidade: 5.0, arrasto: 2.0,
      });
      emitir(10, {
        x: p.x + dirX * 0.6, y: p.y + 0.9, z: p.z + dirZ * 0.6, raio: 0.15,
        vel: [dirX * 0.6, 0.3, dirZ * 0.6],
        vida: 0.22, tam: [0.25, 0.35], tamFim: 0.05, cor, intensidade: 2.4,
      });
    },
    poeiraQueda(p, cor = 0x8a7f74) {
      emitir(26, {
        aditivo: false,
        x: p.x, y: p.y, z: p.z, raio: 1.0, raioY: 0.6,
        vel: [0, [0.3, 1.1], 0], espalha: 2.2,
        vida: [1.4, 2.4], tam: [0.4, 0.6], tamFim: [1.4, 2.0],
        cor, corFim: 0xb0a89e, alfa: [0.35, 0.55], arrasto: 1.6,
      });
      emitir(18, {
        aditivo: false,
        x: p.x, y: p.y + 0.5, z: p.z, esfera: [2.5, 5.0], esferaCima: true,
        vida: [0.8, 1.4], tam: [0.12, 0.2], cor: 0x5a5048, gravidade: 12.0, chao: true,
      });
    },
    construcao(p) {
      presets.poeiraQueda({ x: p.x, y: 0.4, z: p.z }, 0x9c8a70);
      emitir(50, {
        x: p.x, y: 0.2, z: p.z, raio: 1.4,
        vel: [0, [1.5, 4.5], 0], espalha: 0.6,
        vida: [0.9, 1.6], tam: [0.07, 0.12], tamFim: 0.0,
        cor: 0xfff0b0, corFim: 0xffa020, intensidade: 3.0, arrasto: 1.0,
      });
    },
  };

  function atualizar(dt) {
    tempo += dt;
    aditiva.atualizar(dt, tempo);
    normal.atualizar(dt, tempo);
  }

  // Tamanho em pixels do render target (para escalar gl_PointSize corretamente)
  function setEscala(alturaPx) {
    aditiva.mat.uniforms.uEscala.value = alturaPx * 0.5;
    normal.mat.uniforms.uEscala.value = alturaPx * 0.5;
  }

  function setNevoa(perto, longe) {
    aditiva.mat.uniforms.uNevoa.value.set(perto, longe);
    normal.mat.uniforms.uNevoa.value.set(perto, longe);
  }

  function limpar() {
    aditiva.s.n = 0;
    normal.s.n = 0;
  }

  return { grupo, emitir, taxa, atualizar, setEscala, setNevoa, limpar, ...presets };
}
