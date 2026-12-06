// Motor PS1 Look 2 · Dark Fantasy / Wizardcore (Morrowind / PS1 retro)
import * as THREE from './vendor/three.module.min.js';

export const MODO_HD = typeof location !== 'undefined'
  && new URLSearchParams(location.search).get('hd') === '1';

let semente = 42;
function rnd() {
  semente = (semente * 16807) % 2147483647;
  return semente / 2147483647;
}

// Ruído suave 2D (value noise) para texturas marmorizadas / orgânicas de PS1
function criarGrade(size) {
  const g = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  return (x, y) => {
    const xi = ((Math.floor(x) % size) + size) % size;
    const yi = ((Math.floor(y) % size) + size) % size;
    const x1 = (xi + 1) % size;
    const y1 = (yi + 1) % size;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const a = g[yi * size + xi], b = g[yi * size + x1];
    const c = g[y1 * size + xi], d = g[y1 * size + x1];
    const ab = a + (b - a) * fx;
    const cd = c + (d - c) * fx;
    return ab + (cd - ab) * fy;
  };
}

function fbm(x, y, g1, g2) {
  return g1(x, y) * 0.65 + g2(x * 2.1, y * 2.1) * 0.35;
}

function texCanvas(n, pinta) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  pinta(g, n);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pxRGB(g, x, y, r, gr, b) {
  g.fillStyle = `rgb(${Math.max(0, Math.min(255, Math.round(r)))},${Math.max(0, Math.min(255, Math.round(gr)))},${Math.max(0, Math.min(255, Math.round(b)))})`;
  g.fillRect(x, y, 1, 1);
}

function px(g, x, y, v) {
  const k = Math.max(0, Math.min(255, Math.round(255 * v)));
  g.fillStyle = `rgb(${k},${k},${k})`;
  g.fillRect(x, y, 1, 1);
}

const TEX_CACHE = {};

export function getTextura(tipo) {
  if (TEX_CACHE[tipo]) return TEX_CACHE[tipo];
  let t;

  if (tipo === 'pedra') {
    // Pedra gótica rugosa com juntas irregulares e textura orgânica PS1
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(64, (g, n) => {
      for (let y = 0; y < n; y++) {
        const linha = Math.floor(y / 12);
        const offset = (linha % 2) * 14 + ((linha * 7) % 5);
        for (let x = 0; x < n; x++) {
          const jH = y % 12 === 0 || (y % 12 === 1 && rnd() > 0.65);
          const jV = (x + offset) % 24 === 0;
          const nVal = fbm(x / 6, y / 6, g1, g2);
          if (jH || jV) {
            px(g, x, y, 0.24 + nVal * 0.14);
          } else {
            const bloco = ((linha * 19 + Math.floor((x + offset) / 24) * 37) % 9) * 0.025;
            px(g, x, y, 0.56 + bloco + nVal * 0.34 - rnd() * 0.06);
          }
        }
      }
    });
  } else if (tipo === 'chao_pedra') {
    // Lajes irregulares de pedra no chão (igual ref 1)
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(64, (g, n) => {
      for (let y = 0; y < n; y++) {
        const row = Math.floor(y / 16);
        const off = (row % 2) * 10;
        for (let x = 0; x < n; x++) {
          const nVal = fbm(x / 5, y / 5, g1, g2);
          const junta = y % 16 < 2 || (x + off) % 20 < 2;
          px(g, x, y, junta ? 0.28 + nVal * 0.1 : 0.60 + nVal * 0.35 - rnd() * 0.05);
        }
      }
    });
  } else if (tipo === 'cristal_armadura') {
    // Textura marmorizada brilhante estilo armadura roxa da ref 1
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(64, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const n1 = fbm(x / 5.5, y / 5.5, g1, g2);
          const veia = Math.abs(Math.sin((x * 0.18 + y * 0.14) + n1 * 5.2));
          const brilho = veia > 0.82 ? 1.0 : 0.48 + n1 * 0.45;
          px(g, x, y, brilho - rnd() * 0.05);
        }
      }
    });
  } else if (tipo === 'manto_arcano') {
    // Tecido profundo com dobras/manchas escuras (igual manto azul da ref 2)
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(64, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const n1 = fbm(x / 7, y / 9, g1, g2);
          const dobra = 0.72 + Math.sin(x * 0.35 + n1 * 3.0) * 0.18;
          px(g, x, y, dobra * (0.7 + n1 * 0.35) - rnd() * 0.04);
        }
      }
    });
  } else if (tipo === 'madeira') {
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(32, (g, n) => {
      for (let y = 0; y < n; y++) {
        const linha = Math.floor(y / 8);
        for (let x = 0; x < n; x++) {
          const junta = y % 8 === 0;
          const n1 = fbm(x / 3, y / 8, g1, g2);
          px(g, x, y, junta ? 0.32 : 0.62 + n1 * 0.32 - rnd() * 0.05);
        }
      }
    });
  } else if (tipo === 'tecido') {
    // Linho medieval gasto (Nível 1)
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(32, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const trama = ((x + y) % 2 === 0 ? 0.94 : 0.80);
          const mancha = 0.78 + fbm(x / 6, y / 6, g1, g2) * 0.25;
          px(g, x, y, trama * mancha - rnd() * 0.05);
        }
      }
    });
  } else if (tipo === 'metal') {
    // Ferro/aço martelado dark fantasy
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(32, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const n1 = fbm(x / 4.5, y / 4.5, g1, g2);
          const risco = (x + y * 2) % 9 === 0 ? 0.14 : 0;
          px(g, x, y, 0.54 + n1 * 0.42 + risco - rnd() * 0.07);
        }
      }
    });
  } else if (tipo === 'couro') {
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(32, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const n1 = fbm(x / 5, y / 5, g1, g2);
          px(g, x, y, 0.56 + n1 * 0.38 - rnd() * 0.07);
        }
      }
    });
  } else if (tipo === 'tapete') {
    t = texCanvas(32, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const borda = x < 2 || x >= n - 2 || y < 2 || y >= n - 2;
          const runa = Math.abs((x % 16) - 8) + Math.abs((y % 16) - 8) === 5;
          px(g, x, y, (borda ? 0.48 : runa ? 1.0 : 0.72) - rnd() * 0.06);
        }
      }
    });
  } else if (tipo === 'portal_cosmico') {
    // Céu cósmico turquesa + vórtice roxo-violeta (igual ref 2!)
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(96, (g, n) => {
      const cx = n * 0.54, cy = n * 0.50;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const dx = (x - cx) / (n * 0.42);
          const dy = (y - cy) / (n * 0.42);
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const swirl = fbm(x / 10 + Math.cos(ang + dist * 4) * 0.8, y / 10 + Math.sin(ang + dist * 4) * 0.8, g1, g2);
          let r, gr, b;
          if (dist < 0.24) {
            // Centro negro do vórtice
            const k = dist / 0.24;
            r = 18 * k; gr = 4 * k; b = 36 * k;
          } else if (dist < 0.85) {
            // Anéis roxo/magenta vibrantes
            const anel = Math.sin(dist * 16 - swirl * 4) * 0.5 + 0.5;
            const fade = 1 - (dist - 0.24) / 0.61;
            r = (95 + anel * 125) * fade + 12;
            gr = (15 + anel * 45) * fade + 24 * (1 - fade);
            b = (165 + anel * 90) * fade + 36;
          } else {
            // Nebulosa turquesa / esmeralda escura no fundo
            const neb = Math.max(0, swirl - 0.25) * 1.4;
            r = 8 + neb * 28;
            gr = 22 + neb * 115;
            b = 34 + neb * 125;
          }
          // Estrelinhas pontuais
          if (rnd() > 0.992 && dist > 0.26) { r = 230; gr = 200; b = 255; }
          pxRGB(g, x, y, r, gr, b);
        }
      }
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  } else if (tipo === 'pele') {
    const g1 = criarGrade(8), g2 = criarGrade(16);
    t = texCanvas(16, (g, n) => {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          px(g, x, y, 0.84 + fbm(x / 5, y / 5, g1, g2) * 0.16);
        }
      }
    });
  } else {
    t = texCanvas(16, (g, n) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px(g, x, y, 0.82 + rnd() * 0.18);
    });
  }

  TEX_CACHE[tipo] = t;
  return t;
}

export function uvCaixa(geo, metro = 0.45) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.computeVertexNormals();
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3();
  const ab = new THREE.Vector3(), cb = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    cb.subVectors(c, b);
    ab.subVectors(a, b);
    nrm.crossVectors(cb, ab).normalize();
    const ax = Math.abs(nrm.x), ay = Math.abs(nrm.y), az = Math.abs(nrm.z);
    for (let k = 0; k < 3; k++) {
      const v = k === 0 ? a : k === 1 ? b : c;
      let u, w;
      if (ax >= ay && ax >= az) { u = v.z; w = v.y; }
      else if (ay >= az) { u = v.x; w = v.z; }
      else { u = v.x; w = v.y; }
      uv[(i + k) * 2] = u / metro;
      uv[(i + k) * 2 + 1] = w / metro;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

export const snapUniform = { value: new THREE.Vector2(180, 140) };

export function matPS1(corHex, tipoTex = 'ruido', opts = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: corHex,
    map: opts.semTextura ? null : getTextura(tipoTex),
    flatShading: true,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (opts.emissive) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1.2;
  }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = snapUniform;
    sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       if (uSnap.x > 0.0) {
         vec4 q = gl_Position;
         q.xy /= q.w;
         q.xy = floor(q.xy * uSnap + 0.5) / uSnap;
         q.xy *= q.w;
         gl_Position = q;
       }`
    );
  };
  return m;
}

export function meshPS1(geo, mat, metro = 0.45, opts = {}) {
  const g = uvCaixa(geo, metro);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = opts.castShadow !== false;
  m.receiveShadow = opts.receiveShadow !== false;
  return m;
}

// Pipeline PS1 HD (texturas pixeladas nítidas + iluminação rica + quantização suave)
export function criarPipelinePS1(renderer, opcoes = {}) {
  const posCena = new THREE.Scene();
  const posCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  posCena.add(quad);

  const VERT_QUAD = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const bloomFator = MODO_HD ? 0.6 : 1.0;

  // 1) Bright pass: pega só o que brilha forte (fogo, cristais, janelas, partículas HDR)
  const matBrilho = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uLimiar: { value: MODO_HD ? 1.0 : 0.85 },
    },
    vertexShader: VERT_QUAD,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uLimiar;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = max(c.r, max(c.g, c.b));
        float joelho = 0.35;
        float sk = clamp(l - uLimiar + joelho, 0.0, 2.0 * joelho);
        sk = sk * sk / (4.0 * joelho + 1e-4);
        float k = max(sk, l - uLimiar) / max(l, 1e-4);
        gl_FragColor = vec4(min(c * k, vec3(8.0)), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // 2) Blur gaussiano separável (9 taps)
  const matBlur = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uDir: { value: new THREE.Vector2(1, 0) },
    },
    vertexShader: VERT_QUAD,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uDir;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
        c += texture2D(tDiffuse, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
        c += texture2D(tDiffuse, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
        c += texture2D(tDiffuse, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
        c += texture2D(tDiffuse, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // 3) Composição final PS1: bloom + tone mapping + grade + vinheta + dithering
  const posMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      tBloom: { value: null },
      uRes: { value: new THREE.Vector2(960, 540) },
      uNiveis: { value: 64.0 },
      uDither: { value: 0.10 },
      uBloom: { value: (opcoes.bloom ?? 0.6) * bloomFator },
      uVinheta: { value: opcoes.vinheta ?? 0.35 },
      uGrade: { value: new THREE.Vector3(1, 1, 1) },
      uSaturacao: { value: 1.0 },
      // ---- FX de tela (estilo presets chavebaixa: shake/chroma, flash, onda, flare, calor, CRT/VHS) ----
      uTempo: { value: 0 },
      uAberracao: { value: MODO_HD ? 0 : 0.0012 },
      uFlash: { value: 0 },
      uFlashCor: { value: new THREE.Color(1, 1, 1) },
      uOnda: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
      uSol: { value: new THREE.Vector3(0.5, 0.5, 0) },
      uCalor: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] },
      uScan: { value: MODO_HD ? 0 : (opcoes.scan ?? 0.06) },
      uGrao: { value: MODO_HD ? 0 : (opcoes.grao ?? 0.035) },
      uVhs: { value: 0 },
      uBarras: { value: 0 },
      // ---- Profundidade: heat wave que respeita paredes, motion blur de câmera e foco (DOF) ----
      tDepth: { value: null },
      tCena: { value: null }, // cena borrada em 1/4 da resolução (pro desfoque de profundidade)
      uPerto: { value: 0.1 },
      uLonge: { value: 160 },
      uCalorZ: { value: new THREE.Vector2(0, 0) },
      uInvVP: { value: new THREE.Matrix4() },
      uPrevVP: { value: new THREE.Matrix4() },
      uBlur: { value: opcoes.motionBlur ?? 0.55 },
      uBlurMax: { value: 22 },
      uDof: { value: 0 },
      uFoco: { value: 10 },
    },
    vertexShader: VERT_QUAD,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBloom;
      uniform vec2 uRes;
      uniform float uNiveis;
      uniform float uDither;
      uniform float uBloom;
      uniform float uVinheta;
      uniform vec3 uGrade;
      uniform float uSaturacao;
      uniform float uTempo;
      uniform float uAberracao;
      uniform float uFlash;
      uniform vec3 uFlashCor;
      uniform vec4 uOnda;
      uniform vec3 uSol;
      uniform vec4 uCalor[2];
      uniform float uScan;
      uniform float uGrao;
      uniform float uVhs;
      uniform float uBarras;
      uniform sampler2D tDepth;
      uniform sampler2D tCena;
      uniform float uPerto;
      uniform float uLonge;
      uniform vec2 uCalorZ;
      uniform mat4 uInvVP;
      uniform mat4 uPrevVP;
      uniform float uBlur;
      uniform float uBlurMax;
      uniform float uDof;
      uniform float uFoco;
      varying vec2 vUv;

      // Profundidade do buffer (0..1) → distância real até a câmera no eixo de visão
      float zLinear(vec2 p) {
        float d = texture2D(tDepth, p).x;
        return uPerto * uLonge / (uLonge - d * (uLonge - uPerto));
      }

      float bayer(vec2 p) {
        int x = int(mod(p.x, 4.0));
        int y = int(mod(p.y, 4.0));
        int i = x + y * 4;
        int m[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
        return float(m[i]) / 16.0 - 0.5;
      }

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        float aspecto = uRes.x / uRes.y;
        vec2 uv = vUv;

        // LIQUID: onda de choque (level up, guerra, cliques)
        if (uOnda.w > 0.001) {
          vec2 d = uv - uOnda.xy;
          d.x *= aspecto;
          float r = length(d);
          float banda = smoothstep(0.09, 0.0, abs(r - uOnda.z));
          uv -= normalize(d + 1e-5) * banda * uOnda.w * 0.035 * vec2(1.0 / aspecto, 1.0);
        }

        // LIQUID: distorção de calor acima das chamas.
        // Só distorce o que está ATRÁS da fogueira (ou na mesma distância): parede/casa na frente fica intacta.
        float zAqui = zLinear(uv);
        for (int i = 0; i < 2; i++) {
          vec4 q = uCalor[i];
          if (q.w > 0.001) {
            vec2 d = uv - q.xy;
            d.x *= aspecto;
            float m = smoothstep(q.z, q.z * 0.15, length(d * vec2(1.0, 0.55))) * smoothstep(-0.02, 0.05, d.y);
            float zf = i == 0 ? uCalorZ.x : uCalorZ.y;
            if (zf > 0.0) m *= smoothstep(zf - 1.2, zf - 0.3, zAqui);
            uv.x += sin(uv.y * 160.0 + uTempo * 9.0) * 0.0022 * m * q.w;
            uv.y += cos(uv.x * 120.0 + uTempo * 7.0) * 0.0012 * m * q.w;
          }
        }

        // VHS: tracking ondulando + linha de "tape" passando
        if (uVhs > 0.001) {
          float linha = smoothstep(0.985, 1.0, fract(uv.y * 0.6 - uTempo * 0.11));
          uv.x += (sin(uv.y * 28.0 + uTempo * 2.3) * 0.0012 + linha * 0.012 * (hash(vec2(uTempo, uv.y)) - 0.3)) * uVhs;
        }

        vec2 px = floor(uv * uRes);
        vec2 uvp = (px + 0.5) / uRes;

        // SHAKE / CHROMA: aberração cromática radial (pulsa com tremidas e impactos)
        vec2 dir = uvp - 0.5;
        float ab = uAberracao + uVhs * 0.0045;

        // MOTION BLUR de câmera: reprojeta o pixel pro frame anterior e borra ao longo do movimento
        vec2 vel = vec2(0.0);
        if (uBlur > 0.001) {
          float dz = texture2D(tDepth, uvp).x;
          vec4 w = uInvVP * vec4(uvp * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0);
          w /= w.w;
          vec4 pc = uPrevVP * w;
          vec2 ant = (pc.xy / pc.w) * 0.5 + 0.5;
          vel = (uvp - ant) * uBlur;
          float lpx = length(vel * uRes);
          if (lpx > uBlurMax) vel *= uBlurMax / lpx;
        }
        vec3 c;
        if (length(vel * uRes) > 0.75) {
          c = vec3(0.0);
          float j = hash(px + fract(uTempo) * 31.0);
          for (int i = 0; i < 8; i++) {
            vec2 st = uvp - vel * ((float(i) + j) / 8.0 - 0.5);
            c.r += texture2D(tDiffuse, st + dir * ab * 2.0).r;
            c.g += texture2D(tDiffuse, st).g;
            c.b += texture2D(tDiffuse, st - dir * ab * 2.0).b;
          }
          c /= 8.0;
        } else {
          c.r = texture2D(tDiffuse, uvp + dir * ab * 2.0).r;
          c.g = texture2D(tDiffuse, uvp).g;
          c.b = texture2D(tDiffuse, uvp - dir * ab * 2.0).b;
        }

        // DOF (visão/miniatura): fora do foco mistura com a cena borrada
        if (uDof > 0.001) {
          float z = zLinear(uvp);
          float faixa = max(uFoco * 0.3, 3.0);
          float coc = clamp((abs(z - uFoco) - faixa) / max(uFoco * 1.4, 10.0), 0.0, 1.0);
          c = mix(c, texture2D(tCena, uv).rgb, coc * uDof);
        }

        // Bloom suave por cima do pixelado (brilho das chamas e cristais)
        c += texture2D(tBloom, uv).rgb * uBloom;

        // MIX: god rays + lens flare do sol (some sozinho se o sol estiver tapado)
        if (uSol.z > 0.001) {
          vec2 passo = (uv - uSol.xy) / 24.0;
          vec2 st = uv;
          float dec = 1.0;
          vec3 raios = vec3(0.0);
          for (int i = 0; i < 24; i++) {
            st -= passo;
            raios += texture2D(tBloom, st).rgb * dec;
            dec *= 0.94;
          }
          c += raios / 24.0 * uSol.z * 1.8 * vec3(1.0, 0.92, 0.78);

          float vis = clamp(dot(texture2D(tBloom, uSol.xy).rgb, vec3(0.333)) * 1.5, 0.0, 1.0) * uSol.z;
          vec2 eixo = vec2(0.5) - uSol.xy;
          for (int i = 1; i <= 4; i++) {
            float fi = float(i);
            vec2 gp = uSol.xy + eixo * fi * 0.5;
            float dist = length((uv - gp) * vec2(aspecto, 1.0));
            float g = smoothstep(0.035 + 0.025 * fi, 0.0, dist);
            vec3 tom = mix(vec3(1.0, 0.7, 0.35), vec3(0.45, 0.7, 1.0), fi / 4.0);
            c += g * tom * (0.22 / fi) * vis;
          }
          float halo = length((uv - uSol.xy) * vec2(aspecto, 1.0));
          c += smoothstep(0.03, 0.0, abs(halo - 0.22)) * vec3(0.9, 0.75, 1.0) * 0.08 * vis;
        }

        // MIX: flash ("bang") colorido
        c += uFlashCor * uFlash;

        // COLOR: grade + tone mapping ACES + saturação
        c *= uGrade;
        c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
        float lum = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(lum), c, uSaturacao);
        // VHS: desbota e puxa pro ciano/magenta
        c = mix(c, vec3(lum) * vec3(0.95, 1.0, 1.08) + vec3(0.03, 0.0, 0.04), uVhs * 0.35);

        // Vinheta
        vec2 dv = vUv - 0.5;
        float vin = smoothstep(0.85, 0.25, length(dv * vec2(1.0, 0.85)));
        c *= mix(1.0, vin, uVinheta);
        c = pow(max(c, 0.0), vec3(1.0 / 2.2));

        // CRT: scanlines na resolução PS1 + grão de filme animado
        c *= 1.0 - uScan * mod(px.y, 2.0);
        c += (hash(px + fract(uTempo * 7.13) * 100.0) - 0.5) * uGrao;

        c += bayer(px) * uDither / uNiveis;
        c = floor(c * (uNiveis - 1.0) + 0.5) / (uNiveis - 1.0);

        // Barras de cinema (guerra)
        if (abs(vUv.y - 0.5) > 0.5 - uBarras) c = vec3(0.0);
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // 4) Cópia final: a composição pesada roda na resolução PS1 (540p) e só é ampliada pra tela,
  // em vez de rodar o shader inteiro (blur, god rays, chroma...) pra cada pixel da tela.
  const matCopia = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: VERT_QUAD,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      varying vec2 vUv;
      void main() { gl_FragColor = texture2D(tDiffuse, vUv); }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const U = posMat.uniforms;
  let rtFinal = null;
  let rt = null;
  let rtA = null;
  let rtB = null;
  let rtC = null;
  let rtD = null;
  let baixaW = 960;
  let baixaH = 540;

  function criarRT(w, h, linear, depth = !linear) {
    return new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      magFilter: linear ? THREE.LinearFilter : THREE.NearestFilter,
      minFilter: linear ? THREE.LinearFilter : THREE.NearestFilter,
      depthBuffer: depth,
    });
  }

  function resize(viewW, viewH) {
    renderer.setSize(viewW, viewH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MODO_HD ? 2 : 1.5));
    if (MODO_HD) {
      // Modo ?hd=1: resolução nativa do viewport com filtragem linear sem downscale borrado
      baixaW = Math.max(1, Math.round(viewW));
      baixaH = Math.max(1, Math.round(viewH));
    } else {
      const aspect = viewW / Math.max(1, viewH);
      // Nitidez PS1 HD (~540p): mantém o pixelado estiloso nas texturas mas lê texto e detalhes de longe!
      if (aspect < 1) {
        baixaW = 460;
        baixaH = Math.max(460, Math.round(baixaW / aspect));
      } else {
        baixaH = 540;
        baixaW = Math.max(640, Math.round(baixaH * aspect));
      }
    }
    if (rt) rt.dispose();
    if (rtA) rtA.dispose();
    if (rtB) rtB.dispose();
    if (rtC) rtC.dispose();
    if (rtFinal) rtFinal.dispose();
    if (rtD) rtD.dispose();
    if (rt && rt.depthTexture) rt.depthTexture.dispose();
    rt = criarRT(baixaW, baixaH, MODO_HD, true);
    rt.depthTexture = new THREE.DepthTexture(baixaW, baixaH);
    rt.depthTexture.type = THREE.UnsignedIntType;
    const bw = Math.max(32, Math.round(baixaW / 4));
    const bh = Math.max(32, Math.round(baixaH / 4));
    rtA = criarRT(bw, bh, true);
    rtB = criarRT(bw, bh, true);
    rtC = criarRT(bw, bh, true);
    const filtroFinal = MODO_HD ? THREE.LinearFilter : THREE.NearestFilter;
    rtFinal = new THREE.WebGLRenderTarget(baixaW, baixaH, {
      magFilter: filtroFinal, minFilter: filtroFinal, depthBuffer: false,
    });
    matCopia.uniforms.tDiffuse.value = rtFinal.texture;
    rtD = criarRT(bw, bh, true);
    posMat.uniforms.tDepth.value = rt.depthTexture;
    posMat.uniforms.tCena.value = rtC.texture;
    temAnterior = false;
    posMat.uniforms.tDiffuse.value = rt.texture;
    posMat.uniforms.tBloom.value = rtA.texture;
    posMat.uniforms.uRes.value.set(baixaW, baixaH);
    // Vertex snap bem sutil no PS1; desligado em ?hd=1 pra zero tremedeira de vértice
    if (MODO_HD) {
      snapUniform.value.set(0, 0);
    } else {
      snapUniform.value.set(baixaW * 1.4, baixaH * 1.4);
    }
  }

  function passe(mat, alvo) {
    quad.material = mat;
    renderer.setRenderTarget(alvo);
    renderer.render(posCena, posCam);
  }

  // Matrizes do frame anterior pro motion blur
  const _vp = new THREE.Matrix4();
  const _posAnt = new THREE.Vector3();
  let temAnterior = false;
  let cortar = false;
  function cortarBlur() { cortar = true; } // chamar em cortes de câmera (troca de cena, teleporte)

  function render(cena, camera) {
    if (!rt) return;
    renderer.setRenderTarget(rt);
    renderer.render(cena, camera);

    if (camera.isPerspectiveCamera) {
      U.uPerto.value = camera.near;
      U.uLonge.value = camera.far;
      _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      U.uInvVP.value.copy(_vp).invert();
      // Salto grande de câmera = corte: não borra a tela inteira
      if (!temAnterior || cortar || camera.position.distanceTo(_posAnt) > 6) U.uPrevVP.value.copy(_vp);
      _posAnt.copy(camera.position);
      temAnterior = true;
      cortar = false;
    }

    if (U.uDof.value > 0.001) {
      const bw = rtC.width, bh = rtC.height;
      matBlur.uniforms.tDiffuse.value = rt.texture;
      matBlur.uniforms.uDir.value.set(1 / bw, 0);
      passe(matBlur, rtD);
      matBlur.uniforms.tDiffuse.value = rtD.texture;
      matBlur.uniforms.uDir.value.set(0, 1 / bh);
      passe(matBlur, rtC);
      matBlur.uniforms.tDiffuse.value = rtC.texture;
      matBlur.uniforms.uDir.value.set(2 / bw, 0);
      passe(matBlur, rtD);
      matBlur.uniforms.tDiffuse.value = rtD.texture;
      matBlur.uniforms.uDir.value.set(0, 2 / bh);
      passe(matBlur, rtC);
    }

    if (posMat.uniforms.uBloom.value > 0.001) {
      matBrilho.uniforms.tDiffuse.value = rt.texture;
      passe(matBrilho, rtA);
      const bw = rtA.width, bh = rtA.height;
      for (let i = 0; i < 2; i++) {
        const esp = 1.0 + i * 1.5;
        matBlur.uniforms.tDiffuse.value = rtA.texture;
        matBlur.uniforms.uDir.value.set(esp / bw, 0);
        passe(matBlur, rtB);
        matBlur.uniforms.tDiffuse.value = rtB.texture;
        matBlur.uniforms.uDir.value.set(0, esp / bh);
        passe(matBlur, rtA);
      }
    }

    passe(posMat, rtFinal);
    passe(matCopia, null);
    if (camera.isPerspectiveCamera) U.uPrevVP.value.copy(_vp);
  }

  // ---------- Controles de pós-processo ----------
  function setBloom(intensidade, limiar) {
    posMat.uniforms.uBloom.value = intensidade * bloomFator;
    if (limiar !== undefined) {
      matBrilho.uniforms.uLimiar.value = MODO_HD ? Math.max(1.0, limiar) : limiar;
    }
  }
  function setVinheta(v) { posMat.uniforms.uVinheta.value = v; }
  function setGrade(r, g, b) { posMat.uniforms.uGrade.value.set(r, g, b); }
  function setSaturacao(s) { posMat.uniforms.uSaturacao.value = s; }
  function getAltura() { return baixaH; }

  // ---------- FX de tela com decaimento automático ----------
  let aberracaoBase = MODO_HD ? 0 : 0.0012;
  let pulsoAberracao = 0;
  function tick(dt) {
    U.uTempo.value += dt;
    U.uFlash.value *= Math.exp(-dt * 5.5);
    if (U.uOnda.value.w > 0.001) {
      U.uOnda.value.z += dt * 0.95;
      U.uOnda.value.w *= Math.exp(-dt * 2.6);
    }
    pulsoAberracao *= Math.exp(-dt * 6.0);
    U.uAberracao.value = aberracaoBase + pulsoAberracao;
  }
  function flash(cor = 0xffffff, forca = 0.6) {
    U.uFlashCor.value.set(cor);
    U.uFlash.value = Math.max(U.uFlash.value, forca);
  }
  function onda(x, y, forca = 1) {
    U.uOnda.value.set(x, y, 0.0, forca);
  }
  function chroma(v) { pulsoAberracao = Math.max(pulsoAberracao, v); }
  function setAberracaoBase(v) { aberracaoBase = MODO_HD ? 0 : v; }
  function setSol(x, y, intensidade) { U.uSol.value.set(x, y, intensidade); }
  // prof = distância da fogueira no eixo da câmera (0 = ignora profundidade, comportamento antigo)
  function setCalor(i, x, y, raio, forca, prof = 0) {
    U.uCalor.value[i].set(x, y, raio, forca);
    if (i === 0) U.uCalorZ.value.x = prof; else U.uCalorZ.value.y = prof;
  }
  function setMotionBlur(v) { U.uBlur.value = v; }
  function setDof(intensidade, foco) {
    U.uDof.value = intensidade;
    if (foco !== undefined) U.uFoco.value = Math.max(0.5, foco);
  }
  function setBarras(v) { U.uBarras.value = v; }
  function getBarras() { return U.uBarras.value; }
  function setCRT(scan, grao, vhs) {
    if (MODO_HD) {
      U.uScan.value = 0;
      U.uGrao.value = 0;
      U.uVhs.value = 0;
      return;
    }
    U.uScan.value = scan;
    U.uGrao.value = grao;
    U.uVhs.value = vhs;
  }

  return {
    resize, render, setBloom, setVinheta, setGrade, setSaturacao, getAltura,
    tick, flash, onda, chroma, setAberracaoBase, setSol, setCalor, setBarras, getBarras, setCRT,
    setMotionBlur, setDof, cortarBlur,
  };
}
