import {
  Color, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PerspectiveCamera, PlaneGeometry, Scene,
  ShaderMaterial, TextureLoader, Vector3, WebGLRenderer, type Texture,
} from "three";

// The map covers 121.2 to 123.88 E and 0.28 to 1.5 N. One unit is about 30 km.
const mapWidth = 10;
const mapDepth = mapWidth * (1777 / 3903);
// 2,500 m of relief, exaggerated so the hills read from this height.
const peak = 0.3;

const vertexShader = /* glsl */ `
  uniform sampler2D field;
  uniform float rise;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float land = max(texture2D(field, uv).r * 2.0 - 1.0, 0.0);
    vec3 p = position;
    p.y += land * land * ${peak.toFixed(2)} * rise;
    // The southern edge is already white. Stretch it past the bottom of the canvas.
    if (uv.y < 0.001) p.z += 8.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D field;
  uniform sampler2D shade;
  uniform float time;
  uniform float rise;
  uniform vec3 deep;
  uniform float bottom;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  vec3 sea(float depth, float coast, vec2 p) {
    vec3 c = mix(vec3(0.56, 0.87, 0.82), vec3(0.22, 0.68, 0.75), smoothstep(0.0, 0.10, depth));
    c = mix(c, vec3(0.06, 0.45, 0.65), smoothstep(0.07, 0.27, depth));
    c = mix(c, vec3(0.03, 0.29, 0.52), smoothstep(0.24, 0.52, depth));
    c = mix(c, deep, smoothstep(0.48, 0.86, depth));
    // Crossing ripples, then swell lines that run toward the beaches.
    float r = noise(p * 46.0 + time * vec2(0.5, 0.32)) * noise(p * 71.0 - time * vec2(0.36, 0.5));
    c += (r - 0.25) * 0.075;
    c += smoothstep(0.62, 0.86, r) * 0.13;
    float away = (1.0 - coast) * 60.0;
    float swell = sin(away * 2.6 + time * 1.5 + noise(p * 18.0) * 5.0);
    c = mix(c, vec3(0.93, 0.99, 0.98), smoothstep(0.55, 1.0, swell) * smoothstep(4.2, 0.6, away) * 0.5);
    return c;
  }

  void main() {
    vec4 f = texture2D(field, vUv);
    vec2 p = vUv * vec2(${mapWidth.toFixed(1)}, ${mapDepth.toFixed(3)});
    float level = f.r * 2.0 - 1.0;
    float height = max(level, 0.0);
    float light = texture2D(shade, vUv).r;

    // Dawn from the north-west sweeps over the relief as it rises.
    light = mix(0.5, light, rise);
    vec3 forest = mix(vec3(0.62, 0.77, 0.42), vec3(0.25, 0.58, 0.34), smoothstep(0.06, 0.32, height));
    forest = mix(forest, vec3(0.12, 0.42, 0.31), smoothstep(0.3, 0.62, height));
    forest = mix(forest, vec3(0.38, 0.52, 0.42), smoothstep(0.7, 1.0, height));
    forest *= 0.42 + light * 1.22;
    vec3 paper = vec3(0.925, 0.945, 0.95) * (0.72 + light * 0.56);
    vec3 land = mix(paper, forest, smoothstep(0.42, 0.58, f.g));

    // The inland boundary of the regency, in the gold of its emblem.
    float edge = smoothstep(0.22, 0.48, f.g) * smoothstep(0.78, 0.52, f.g) * smoothstep(0.985, 1.0, f.b);
    land = mix(land, vec3(0.96, 0.72, 0.13), edge * 0.95 * rise);

    float isLand = smoothstep(-0.03, 0.03, level);
    vec3 c = mix(sea(clamp(-level, 0.0, 1.0), f.b, p), land, isLand);

    float cloud = smoothstep(0.52, 0.78, noise(p * 1.1 + time * vec2(0.035, 0.012)) * 0.65 + noise(p * 2.7 + time * vec2(0.05, 0.02)) * 0.35);
    c *= 1.0 - cloud * mix(0.15, 0.04, isLand * (1.0 - f.g));

    // Dissolve into the page: open sea above and beside, white below.
    float side = smoothstep(0.06, 0.0, min(vUv.x, 1.0 - vUv.x));
    c = mix(c, mix(deep, vec3(1.0), isLand), side);
    float north = smoothstep(0.80, 0.97, vUv.y);
    float south = max(smoothstep(0.36, 0.19, vUv.y), smoothstep(bottom, 0.0, gl_FragCoord.y));
    c = mix(c, deep, north);
    c = mix(c, vec3(1.0), south);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export type View = {
  /** Point the camera looks at, in map fractions from the north-west corner. */
  x: number; y: number;
  /** Map units visible across the canvas at that point. */
  across: number;
  /** Degrees above the ground. 90 looks straight down. */
  tilt: number;
  turn: number;
};

export type ReliefScene = Awaited<ReturnType<typeof createRelief>>;

function world(x: number, y: number, target = new Vector3()) {
  return target.set((x - 0.5) * mapWidth, 0, (y - 0.5) * mapDepth);
}

// Three.js cannot read oklch or lab, so the browser converts the colour.
function cssColor(value: string) {
  const context = document.createElement("canvas").getContext("2d")!;
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return new Color(r / 255, g / 255, b / 255);
}

export async function createRelief(canvas: HTMLCanvasElement, detail: number, signal: AbortSignal) {
  const loader = new TextureLoader();
  const [field, shade] = await Promise.all(
    ["field.png", "shade.webp"].map((name) => loader.loadAsync("/sites/gorut-spider/" + name)),
  );
  // A canvas has one WebGL context, so a component that is already gone must not touch it.
  signal.throwIfAborted();
  for (const texture of [field, shade] as Texture[]) texture.colorSpace = NoColorSpace;
  field.generateMipmaps = false;
  field.minFilter = LinearFilter;
  shade.minFilter = LinearMipmapLinearFilter;

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  shade.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const deep = cssColor(getComputedStyle(canvas).backgroundColor);
  renderer.setClearColor(deep.clone().convertSRGBToLinear());

  const geometry = new PlaneGeometry(mapWidth, mapDepth, detail, Math.round(detail * (mapDepth / mapWidth)));
  geometry.rotateX(-Math.PI / 2);
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      field: { value: field }, shade: { value: shade }, deep: { value: deep }, time: { value: 0 }, rise: { value: 1 }, bottom: { value: 1 },
    },
  });
  const scene = new Scene();
  scene.add(new Mesh(geometry, material));
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const target = new Vector3();
  const point = new Vector3();

  return {
    resize(width: number, height: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      material.uniforms.bottom.value = height * ratio * 0.24;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    render(view: View, time: number, rise: number) {
      world(view.x, view.y, target);
      const tilt = (view.tilt * Math.PI) / 180;
      const turn = (view.turn * Math.PI) / 180;
      // Very wide screens stop zooming in, so the coast keeps its place.
      const distance = view.across / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.min(camera.aspect, 2.2));
      camera.position.set(
        target.x + Math.sin(turn) * Math.cos(tilt) * distance,
        Math.sin(tilt) * distance,
        target.z + Math.cos(turn) * Math.cos(tilt) * distance,
      );
      camera.lookAt(target);
      material.uniforms.time.value = time;
      material.uniforms.rise.value = rise;
      renderer.render(scene, camera);
    },
    /** Position on the canvas, from 0 to 1. */
    project(x: number, y: number) {
      world(x, y, point).setY(0.02).project(camera);
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      field.dispose();
      shade.dispose();
      renderer.dispose();
    },
  };
}
