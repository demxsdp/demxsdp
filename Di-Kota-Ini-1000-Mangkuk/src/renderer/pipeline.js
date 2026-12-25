// Render pipeline: WebGLRenderer + EffectComposer
//  MultiViewRenderPass (single / split-screen / strip-grid)
//  → UnrealBloom (halus) → OutputPass (ACES + sRGB) → GradePass (vignette, fade, glitch, flash)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const WIDTH = 1080;
export const HEIGHT = 1920;

class MultiViewRenderPass extends Pass {
  constructor(scene) {
    super();
    this.scene = scene;
    this.views = [];
    this.needsSwap = false;
    this.clearColor = new THREE.Color('#000');
  }
  render(renderer, writeBuffer, readBuffer) {
    const target = this.renderToScreen ? null : readBuffer;
    renderer.setRenderTarget(target);
    renderer.setClearColor(this.clearColor, 1);
    renderer.setScissorTest(false);
    renderer.clear();
    const W = readBuffer.width, H = readBuffer.height;
    for (const v of this.views) {
      const [x, y, w, h] = v.rect || [0, 0, 1, 1];
      const px = Math.round(x * W), py = Math.round(y * H), pw = Math.round(w * W), ph = Math.round(h * H);
      if (pw < 2 || ph < 2) continue;
      readBuffer.viewport.set(px, py, pw, ph);
      readBuffer.scissor.set(px, py, pw, ph);
      readBuffer.scissorTest = true;
      renderer.setRenderTarget(target);
      const cam = v.camera;
      const aspect = pw / ph;
      if (Math.abs(cam.aspect - aspect) > 1e-4) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
      if (v.background !== undefined) this.scene.background = v.background;
      renderer.render(this.scene, cam);
    }
    readBuffer.viewport.set(0, 0, W, H);
    readBuffer.scissor.set(0, 0, W, H);
    readBuffer.scissorTest = false;
  }
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.35 },
    uFade: { value: 0 },
    uFlash: { value: 0 },
    uGlitch: { value: 0 },
    uSat: { value: 1.05 },
    uContrast: { value: 1.03 },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uSeed: { value: 0 },
    uGrain: { value: 0.025 },
    uRes: { value: new THREE.Vector2(WIDTH, HEIGHT) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uVignette, uFade, uFlash, uGlitch, uSat, uContrast, uSeed, uGrain; uniform vec3 uTint; uniform vec2 uRes;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed*13.1) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      if (uGlitch > 0.0) {
        float band = floor(uv.y * 38.0);
        float r = h(vec2(band, floor(uSeed*30.0)));
        if (r < uGlitch * 0.55) uv.x += (h(vec2(band, 3.0)) - 0.5) * 0.12 * uGlitch;
        uv = floor(uv * mix(uRes, uRes/10.0, uGlitch*0.5)) / mix(uRes, uRes/10.0, uGlitch*0.5);
      }
      vec3 c;
      if (uGlitch > 0.0) {
        float o = 0.012 * uGlitch;
        c = vec3(texture2D(tDiffuse, uv + vec2(o,0.)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(o,0.)).b);
      } else c = texture2D(tDiffuse, uv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      c *= uTint;
      vec2 d = vUv - 0.5; d.x *= uRes.x/uRes.y;
      c *= 1.0 - uVignette * smoothstep(0.25, 0.95, length(d) * 1.25);
      c += (h(vUv * uRes) - 0.5) * uGrain;
      c = mix(c, vec3(1.0), uFlash);
      c = mix(c, vec3(0.0), uFade);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

class GradePass extends Pass {
  constructor() {
    super();
    this.uniforms = THREE.UniformsUtils.clone(GradeShader.uniforms);
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: GradeShader.vertexShader, fragmentShader: GradeShader.fragmentShader });
    this.fsQuad = new FullScreenQuad(this.material);
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.render(renderer);
  }
}

export function createPipeline(canvas, scene, { scale = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  const w = Math.round(WIDTH * scale), h = Math.round(HEIGHT * scale);
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;

  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(w, h);
  const mv = new MultiViewRenderPass(scene);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.35, 0.5, 0.85);
  const out = new OutputPass();
  const grade = new GradePass();
  composer.addPass(mv);
  composer.addPass(bloom);
  composer.addPass(out);
  composer.addPass(grade);

  return {
    renderer, composer, mv, bloom, grade, width: w, height: h,
    setScale(s) {
      const W2 = Math.round(WIDTH * s), H2 = Math.round(HEIGHT * s);
      renderer.setSize(W2, H2, false);
      composer.setSize(W2, H2);
      this.width = W2; this.height = H2;
      grade.uniforms.uRes.value.set(W2, H2);
    },
    /** frame = {views, bloom:{strength,radius,threshold}, grade:{...}, exposure} */
    render(frame, seed) {
      mv.views = frame.views;
      const b = frame.bloom || {};
      bloom.enabled = (b.strength ?? 0.3) > 0.01;
      bloom.strength = b.strength ?? 0.3;
      bloom.radius = b.radius ?? 0.45;
      bloom.threshold = b.threshold ?? 0.85;
      renderer.toneMappingExposure = frame.exposure ?? 1.0;
      const g = frame.grade || {};
      const U = grade.uniforms;
      U.uVignette.value = g.vignette ?? 0.32;
      U.uFade.value = g.fade ?? 0;
      U.uFlash.value = g.flash ?? 0;
      U.uGlitch.value = g.glitch ?? 0;
      U.uSat.value = g.sat ?? 1.06;
      U.uContrast.value = g.contrast ?? 1.03;
      U.uTint.value.set(...(g.tint || [1, 1, 1]));
      U.uGrain.value = g.grain ?? 0.02;
      U.uSeed.value = seed;
      composer.render();
    },
  };
}
