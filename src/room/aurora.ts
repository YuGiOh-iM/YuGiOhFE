import * as THREE from 'three'

/** 빛이 보드 밖으로 번지는 폭 */
const SPREAD = 2

const vertexShader = /* glsl */ `
  varying vec2 at;
  void main() {
    at = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec2 board;
  uniform float seconds;
  uniform float near;
  uniform float strength;
  uniform float dusk;
  varying vec2 at;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  /** 물결치는 밑단에서 위로 길게 뻗는 빛 커튼 한 겹. rgb는 빛, a는 진하기 */
  vec4 curtain(float seed, float base, float tall, float speed) {
    float t = seconds * speed;
    // 밑단은 크게 굽이치고, 군데군데 접힌다
    float bend = noise(vec2(at.x * 0.3 + seed + t * 0.5, t * 0.35)) - 0.5;
    float fold = noise(vec2(at.x * 0.85 - t * 0.7, seed + t * 0.25)) - 0.5;
    float up = at.y - base - bend * 2.6 - fold * 0.7;
    // 세로 빛줄기는 위로 갈수록 조금씩 기울고 흐려진다
    float x = at.x + bend * 2.2 + fold * 0.9 + up * 0.08;
    float rays = 0.5 * noise(vec2(x * 2.2 + t, seed)) + 0.32 * noise(vec2(x * 6.5 - t * 1.4, seed + 3.0))
               + 0.18 * noise(vec2(x * 17.0 + t * 2.0, seed + 7.0));
    rays = mix(0.55, smoothstep(0.2, 0.8, rays) * 1.35, smoothstep(-0.2, 0.7, up));
    float height = tall * (0.55 + 0.9 * noise(vec2(x * 1.1 + t * 0.6, seed + 11.0)));
    float body = smoothstep(-0.28, 0.06, up) * exp(-max(up, 0.0) / height);
    // 어떤 곳은 밝고 어떤 곳은 거의 꺼진다
    float patches = smoothstep(0.16, 0.72, noise(vec2(at.x * 0.22 - t * 0.45, seed * 1.7 + t * 0.3)));
    float light = body * rays * (0.18 + 0.95 * patches);
    float rise = clamp(up / (height * 2.1), 0.0, 1.0);
    vec3 color = mix(vec3(0.1, 1.0, 0.45), vec3(0.04, 0.72, 0.75), smoothstep(0.0, 0.45, rise));
    color = mix(color, vec3(0.42, 0.2, 0.85), smoothstep(0.4, 1.0, rise));
    return vec4(color * light, light);
  }

  void main() {
    // 보드 테두리까지의 거리. 안쪽은 음수
    vec2 q = abs(at) - board;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

    vec4 sky = curtain(1.3, -1.0, 1.25, 0.11) + curtain(5.1, 0.35, 0.9, 0.08) * 0.75 + curtain(9.7, -1.8, 0.6, 0.14) * 0.45;
    // 보드 밖 벽에는 새어 나온 빛만 옅게 번진다
    float spill = edge > 0.0 ? 0.42 * exp(-edge * 1.3) * smoothstep(${SPREAD.toFixed(1)}, 0.4, edge) : 1.0;
    float power = spill * strength * (0.85 + 0.95 * near);
    // 뒤를 밤하늘처럼 조금 어둡게 해야 빛이 뜬 것처럼 보인다
    float night = (edge > 0.0 ? 0.0 : dusk * (0.55 + 0.45 * smoothstep(-board.y, board.y, at.y))) * strength;
    vec3 shine = sky.rgb * power * 1.25 + vec3(0.012, 0.03, 0.07) * night;
    gl_FragColor = vec4(shine, clamp(1.0 - (1.0 - night) * (1.0 - min(sky.a * power, 0.92)), 0.0, 0.94));
  }
`

/** 누를 수 있는 보드 위에 하늘거리는 오로라. 진하기는 material.opacity를 따른다.
 * dusk는 보드를 밤하늘처럼 어둡게 하는 정도. 붉은 보드는 초록빛과 섞이면 탁해져서 더 어둡게 한다. */
export function boardAurora(width: number, height: number, dusk: number) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      board: { value: new THREE.Vector2(width / 2, height / 2) },
      seconds: { value: 0 },
      near: { value: 0 },
      strength: { value: 1 },
      dusk: { value: dusk },
    },
    transparent: true,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width + SPREAD * 2, height + SPREAD * 2), material)
  mesh.renderOrder = -1
  mesh.onBeforeRender = () => {
    material.uniforms.strength!.value = material.opacity
    material.uniformsNeedUpdate = true
  }
  return {
    mesh,
    flow: (seconds: number) => void (material.uniforms.seconds!.value = seconds),
    /** 마우스를 올린 정도 (0~1) */
    light: (near: number) => void (material.uniforms.near!.value = near),
  }
}
