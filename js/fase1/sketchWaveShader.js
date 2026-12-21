import * as THREE from 'three';

/**
 * SketchWaveShader — Onda radial de "contaminação" de croqui a lápis via `onBeforeCompile`.
 * Sai exatamente dos pés do topógrafo (`uSketchOrigin`), transforma TODA a ilha (incluindo
 * terreno texturizado, falésias, árvores, casinhas, prédio alvo e água) em papel bege com
 * hachura diagonal de grafite, anel escuro na frente de onda e revelação progressiva de arestas.
 */

const VERT_INJECT = `
  vSketchWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

const FRAG_COMMON = `
  uniform vec3 uSketchOrigin;
  uniform float uSketchRadius;
  uniform float uSketchActive;
  varying vec3 vSketchWorldPos;
`;

const FRAG_INJECT = `
  if (uSketchActive > 0.001) {
    float sDist = distance(vSketchWorldPos, uSketchOrigin);
    float waveW = (1.0 - smoothstep(uSketchRadius - 2.4, uSketchRadius, sDist)) * uSketchActive;
    if (waveW > 0.001) {
      float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      float grain = fract(sin(dot(floor(vSketchWorldPos.xz * 22.0 + vSketchWorldPos.y * 16.0), vec2(12.9898, 78.233))) * 43758.5453);
      vec3 paperLight = vec3(0.937, 0.906, 0.839);
      vec3 paperShade = vec3(0.820, 0.772, 0.682);
      vec3 paperCol = mix(paperShade, paperLight, smoothstep(0.06, 0.90, luma)) + (grain - 0.5) * 0.032;

      float jitter = sin(vSketchWorldPos.x * 0.7 + vSketchWorldPos.z * 0.6) * 0.55;
      float hatchA = smoothstep(0.60, 0.93, sin((vSketchWorldPos.x + vSketchWorldPos.y * 1.45 + vSketchWorldPos.z) * 4.5 + jitter));
      float hatchB = smoothstep(0.72, 0.96, sin((vSketchWorldPos.x - vSketchWorldPos.y * 1.2 - vSketchWorldPos.z) * 5.2 - jitter));
      float shadeMask = 1.0 - smoothstep(0.18, 0.70, luma);
      float crossMask = 1.0 - smoothstep(0.08, 0.40, luma);
      float pencilInk = clamp(hatchA * shadeMask * 0.44 + hatchB * crossMask * 0.28, 0.0, 0.58);
      vec3 sketchCol = mix(paperCol, vec3(0.20, 0.23, 0.26), pencilInk);

      gl_FragColor.rgb = mix(gl_FragColor.rgb, sketchCol, waveW);
    }
    float ring = (1.0 - smoothstep(0.0, 0.82, abs(sDist - uSketchRadius))) * uSketchActive * smoothstep(0.15, 2.0, uSketchRadius);
    if (ring > 0.001) {
      vec3 ringCol = mix(vec3(0.184, 0.231, 0.251), vec3(0.95, 0.88, 0.72), 0.16);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, ringCol, ring * 0.90);
    }
  }
`;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function isDescendantOfAny(obj, roots) {
  let cur = obj;
  while (cur) {
    if (roots.includes(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

export function createSketchWave(scene) {
  const uniforms = {
    uSketchOrigin: { value: new THREE.Vector3() },
    uSketchRadius: { value: 0 },
    uSketchActive: { value: 0 },
  };

  let edgesGroup = null;
  let edgeItems = [];
  const tmpBox = new THREE.Box3();
  const tmpCenter = new THREE.Vector3();

  function patchMaterial(mat) {
    if (!mat || mat.isLineBasicMaterial || mat.isLineDashedMaterial || mat.isShaderMaterial) return;
    if (mat.userData._sketchWaveUniforms === uniforms) return;

    const prevCompile = mat.onBeforeCompile;
    mat.userData._sketchWaveUniforms = uniforms;
    mat.customProgramCacheKey = () => 'topolab_sketch_wave_v1';
    mat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile(shader, renderer);
      shader.uniforms.uSketchOrigin = uniforms.uSketchOrigin;
      shader.uniforms.uSketchRadius = uniforms.uSketchRadius;
      shader.uniforms.uSketchActive = uniforms.uSketchActive;

      if (shader.vertexShader.includes('#include <begin_vertex>') && !shader.vertexShader.includes('vSketchWorldPos')) {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vSketchWorldPos;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_INJECT}`);
      }
      if (shader.fragmentShader.includes('#include <dithering_fragment>') && !shader.fragmentShader.includes('uSketchRadius')) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${FRAG_COMMON}`)
          .replace('#include <dithering_fragment>', `${FRAG_INJECT}\n#include <dithering_fragment>`);
      }
    };
    mat.needsUpdate = true;
  }

  function prepare(originVec, { excludeRoots = [], edgeRoots = [], softEdgeRoots = [] } = {}) {
    uniforms.uSketchOrigin.value.copy(originVec);
    uniforms.uSketchRadius.value = 0;
    uniforms.uSketchActive.value = 1;

    disposeEdges();
    edgesGroup = new THREE.Group();
    edgesGroup.name = 'sketch-wave-edges';
    edgeItems = [];

    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.visible) return;
      if (obj.geometry?.type === 'RingGeometry') return;
      if (isDescendantOfAny(obj, excludeRoots)) return;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(patchMaterial);

      const isSoft = obj.geometry && isDescendantOfAny(obj, softEdgeRoots);
      const isHard = !isSoft && obj.geometry && isDescendantOfAny(obj, edgeRoots);
      if (isHard || isSoft) {
        if (obj.geometry.type === 'PlaneGeometry' && (obj.geometry.parameters?.width || 0) > 120) return;
        obj.updateWorldMatrix(true, false);
        tmpBox.setFromObject(obj);
        if (isSoft) {
          const sz = tmpBox.getSize(new THREE.Vector3());
          // Evita poluir olhos, bochechas e pequenos detalhes esféricos do rosto
          if (Math.max(sz.x, sz.y, sz.z) < 0.16) return;
          if (obj.geometry.type === 'SphereGeometry' && (obj.geometry.parameters?.radius || 0) < 0.22) return;
        }
        tmpBox.getCenter(tmpCenter);
        const dist = tmpCenter.distanceTo(originVec);

        const eGeo = new THREE.EdgesGeometry(obj.geometry, isSoft ? 32 : 24);
        const eMat = new THREE.LineBasicMaterial({ color: 0x3b4852, transparent: true, opacity: 0 });
        const lines = new THREE.LineSegments(eGeo, eMat);
        lines.matrixAutoUpdate = false;
        lines.matrix.copy(obj.matrixWorld);
        edgesGroup.add(lines);
        edgeItems.push({ mat: eMat, dist, maxOp: isSoft ? 0.42 : 0.56, soft: isSoft });
      }
    });

    scene.add(edgesGroup);
  }

  function update(radius, active = 1) {
    uniforms.uSketchRadius.value = radius;
    uniforms.uSketchActive.value = active;
    for (const item of edgeItems) {
      const w = item.soft
        ? smoothstep(item.dist - 0.8, item.dist + 1.8, radius)
        : smoothstep(item.dist - 2.2, item.dist + 2.8, radius);
      item.mat.opacity = w * item.maxOp * active;
    }
  }

  function disposeEdges() {
    if (edgesGroup) {
      edgesGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      scene.remove(edgesGroup);
      edgesGroup = null;
    }
    edgeItems = [];
  }

  function reset() {
    uniforms.uSketchRadius.value = 0;
    uniforms.uSketchActive.value = 0;
    disposeEdges();
  }

  return { prepare, update, reset };
}
