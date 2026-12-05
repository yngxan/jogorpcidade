// Lotes 3D · Reinos da Muralha
// Junta milhares de malhas estáticas do mapa em poucos BatchedMesh (uma chamada de desenho por lote),
// sem mudar NADA no código que cria o mapa:
//  - as malhas originais continuam na cena (cliques, lógica, animações), só saem da camada 0 (não desenham);
//  - todo frame o lote copia posição, visibilidade e cor de cada original;
//  - se algo mudar de um jeito que o lote não acompanha (troca de material/geometria, brilho próprio),
//    aquela malha volta a ser desenhada normalmente;
//  - malhas criadas depois (casa nova, boneco novo) entram nos lotes numa varredura periódica.
//
// Uso:
//   import { criarLotes3D } from './lotes3d.js';
//   const lotes = criarLotes3D(mapa.grupo);
//   loop (antes do render): lotes.sincronizar(dt);
import * as THREE from './vendor/three.module.min.js';

const CAMADA_OCULTA = 30;
const FOLGA = 1.5; // espaço extra em cada lote pra casas/bonecos criados depois
const MIN_POR_LOTE = 6; // grupos menores que isso não compensam

const _onBeforeRenderPadrao = THREE.Object3D.prototype.onBeforeRender;

function chaveGeometria(g) {
  // (grupos da geometria não importam: com material único o three desenha tudo de uma vez)
  if (!g.attributes.position || g.morphAttributes.position) return null;
  const nomes = Object.keys(g.attributes).sort();
  return (g.index ? 'i' : 'n') + nomes.map((n) => {
    const a = g.attributes[n];
    return `${n}${a.itemSize}${a.array.constructor.name}${a.normalized ? 'N' : ''}${a.isInterleavedBufferAttribute ? 'X' : ''}`;
  }).join(',');
}

function chaveMaterial(m) {
  // A cor NÃO entra (vai por instância). Emissivo entra (é do material inteiro).
  return [
    m.type, m.map ? m.map.uuid : '-', m.side, m.flatShading ? 1 : 0, m.vertexColors ? 1 : 0, m.alphaTest,
    m.fog ? 1 : 0, m.depthTest ? 1 : 0, m.depthWrite ? 1 : 0, m.polygonOffset ? `${m.polygonOffsetFactor}/${m.polygonOffsetUnits}` : 0,
    m.emissive ? m.emissive.getHexString() : '-', m.emissiveIntensity ?? '-', m.emissiveMap ? m.emissiveMap.uuid : '-',
    m.normalMap ? m.normalMap.uuid : '-', m.roughness ?? '-', m.metalness ?? '-', m.wireframe ? 1 : 0,
    m.onBeforeCompile ? m.onBeforeCompile.toString().length + ':' + m.onBeforeCompile.toString().slice(40, 120) : '-',
  ].join('|');
}

function podeAgrupar(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.userData.ehLote || o.userData.naoAgrupar) return false;
  const m = o.material;
  if (!m || Array.isArray(m) || m.visible === false || m.transparent || m.isShaderMaterial) return false;
  if (!(m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial)) return false;
  if (o.onBeforeRender !== _onBeforeRenderPadrao || o.customDepthMaterial || o.renderOrder !== 0) return false;
  if (!o.layers.isEnabled(0)) return false;
  return chaveGeometria(o.geometry) !== null;
}

export function criarLotes3D(raiz, opcoes = {}) {
  const lotes = new Map(); // chave → lote
  const registros = new Map(); // mesh original → registro
  const _invRaiz = new THREE.Matrix4();
  const _m = new THREE.Matrix4();
  const _c = new THREE.Color();
  let quadro = 0;
  let tVarredura = 0;

  function chaveDe(o) {
    return `${chaveMaterial(o.material)}#${chaveGeometria(o.geometry)}#${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
  }

  function novoLote(chave, exemplo, membros) {
    let vert = 0, ind = 0;
    for (const o of membros) {
      const g = o.geometry;
      vert += g.attributes.position.count;
      ind += g.index ? g.index.count : 0;
    }
    const maxInst = Math.ceil(membros.length * FOLGA) + 8;
    const mat = exemplo.material.clone();
    // clone() não copia o patch do shader (vertex snap PS1)
    mat.onBeforeCompile = exemplo.material.onBeforeCompile;
    if (exemplo.material.customProgramCacheKey) mat.customProgramCacheKey = exemplo.material.customProgramCacheKey;
    if (mat.color) mat.color.setRGB(1, 1, 1); // cor vem por instância
    const lote = new THREE.BatchedMesh(
      maxInst,
      Math.ceil(vert * FOLGA) + 64,
      exemplo.geometry.index ? Math.ceil(ind * FOLGA) + 64 : undefined,
      mat
    );
    lote.userData.ehLote = true;
    lote.castShadow = exemplo.castShadow;
    lote.receiveShadow = exemplo.receiveShadow;
    lote.frustumCulled = false; // instâncias se mexem: o corte é feito por instância
    lote.perObjectFrustumCulled = true;
    lote.sortObjects = false;
    lote.name = 'lote3d';
    raiz.add(lote);
    const L = { chave, lote, mat, membros: new Set(), fonte: exemplo.material, fonteUnica: true, geoIds: new Map() };
    lotes.set(chave, L);
    return L;
  }

  function adicionar(L, o) {
    const g = o.geometry;
    let gid = L.geoIds.get(g);
    try {
      if (gid === undefined) {
        gid = L.lote.addGeometry(g);
        L.geoIds.set(g, gid);
      }
      const id = L.lote.addInstance(gid);
      const r = {
        obj: o, L, id, geo: g, mat: o.material,
        em: o.material.emissive ? o.material.emissive.getHex() : 0, ei: o.material.emissiveIntensity ?? 0,
        cr: -1, cg: -1, cb: -1, vis: null, mw: new Float32Array(16).fill(NaN), sombra: o.castShadow,
      };
      if (o.material !== L.fonte) L.fonteUnica = false;
      L.membros.add(r);
      registros.set(o, r);
      o.layers.set(CAMADA_OCULTA); // some do render normal (e das sombras); raycast dos alvos não é afetado
      return true;
    } catch (e) {
      return false; // lote cheio: fica desenhando do jeito normal
    }
  }

  function remover(r, voltarAoNormal) {
    r.L.lote.deleteInstance(r.id);
    r.L.membros.delete(r);
    registros.delete(r.obj);
    if (voltarAoNormal) r.obj.layers.set(0);
  }

  function varrer(criarLotes) {
    const grupos = new Map();
    raiz.traverse((o) => {
      if (registros.has(o) || !podeAgrupar(o)) return;
      const k = chaveDe(o);
      const L = lotes.get(k);
      if (L) { adicionar(L, o); return; }
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(o);
    });
    if (!criarLotes) return;
    for (const [k, membros] of grupos) {
      if (membros.length < MIN_POR_LOTE) continue;
      const L = novoLote(k, membros[0], membros);
      for (const o of membros) adicionar(L, o);
    }
  }

  // Visível de verdade = ele e todos os pais visíveis, e ainda pendurado na raiz
  function visivelEfetivo(o) {
    if (o.__qv === quadro) return o.__v;
    let v;
    if (o === raiz) v = true;
    else if (!o.parent || !o.visible) v = false;
    else v = visivelEfetivo(o.parent);
    o.__qv = quadro;
    o.__v = v;
    return v;
  }

  function ligado(o) {
    if (o.__ql === quadro) return o.__l;
    const l = o === raiz ? true : (o.parent ? ligado(o.parent) : false);
    o.__ql = quadro;
    o.__l = l;
    return l;
  }

  // atualizarMatrizes=false quando chamado de dentro do render (cena.onBeforeRender),
  // que roda logo depois do three já ter atualizado as matrizes — evita fazer 2x.
  let ultimoT = performance.now();
  function sincronizar(dt, atualizarMatrizes = true) {
    const agora = performance.now();
    if (dt === undefined) dt = Math.min(0.1, (agora - ultimoT) / 1000);
    ultimoT = agora;
    quadro++;
    if (atualizarMatrizes) raiz.updateMatrixWorld();
    _invRaiz.copy(raiz.matrixWorld).invert();
    const raizIdentidade = raiz.matrixWorld.equals(_m.identity());

    for (const L of lotes.values()) {
      // Materiais compartilhados (ex: janelas acendendo à noite) seguem a fonte
      if (L.fonteUnica && L.fonte.emissive) {
        L.mat.emissive.copy(L.fonte.emissive);
        L.mat.emissiveIntensity = L.fonte.emissiveIntensity;
      }
      for (const r of L.membros) {
        const o = r.obj;
        const m = o.material;
        // Mudou de um jeito que o lote não acompanha → volta a desenhar normal
        if (m !== r.mat || o.geometry !== r.geo || o.castShadow !== r.sombra || m.transparent || m.visible === false ||
            (!L.fonteUnica && m.emissive && (m.emissive.getHex() !== r.em || m.emissiveIntensity !== r.ei))) {
          remover(r, true);
          continue;
        }
        const vis = visivelEfetivo(o);
        if (!vis && !ligado(o)) {
          // Saiu da cena (ex: casa reconstruída): libera a vaga no lote
          remover(r, true);
          continue;
        }
        if (vis !== r.vis) {
          L.lote.setVisibleAt(r.id, vis);
          r.vis = vis;
        }
        if (!vis) continue;
        const e = o.matrixWorld.elements;
        const w = r.mw;
        if (e[12] !== w[12] || e[13] !== w[13] || e[14] !== w[14] || e[0] !== w[0] || e[1] !== w[1] || e[2] !== w[2] ||
            e[4] !== w[4] || e[5] !== w[5] || e[6] !== w[6] || e[8] !== w[8] || e[9] !== w[9] || e[10] !== w[10]) {
          w.set(e);
          if (raizIdentidade) L.lote.setMatrixAt(r.id, o.matrixWorld);
          else L.lote.setMatrixAt(r.id, _m.multiplyMatrices(_invRaiz, o.matrixWorld));
        }
        const c = m.color;
        if (c && (c.r !== r.cr || c.g !== r.cg || c.b !== r.cb)) {
          L.lote.setColorAt(r.id, c);
          r.cr = c.r; r.cg = c.g; r.cb = c.b;
        }
      }
    }

    // Malhas novas (casa construída, boneco que nasceu) entram nos lotes de tempos em tempos
    tVarredura += dt;
    if (tVarredura > (opcoes.intervaloVarredura ?? 1.5)) {
      tVarredura = 0;
      varrer(false);
    }
  }

  varrer(true);

  return {
    sincronizar,
    estatisticas() {
      let inst = 0;
      for (const L of lotes.values()) inst += L.membros.size;
      return { lotes: lotes.size, instancias: inst };
    },
    // Desfaz tudo (debug): devolve as malhas pro render normal
    desfazer() {
      for (const r of [...registros.values()]) remover(r, true);
      for (const L of lotes.values()) { raiz.remove(L.lote); L.lote.dispose(); L.mat.dispose(); }
      lotes.clear();
    },
  };
}
