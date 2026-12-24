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
  varying vec2 at;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    // 보드 테두리까지의 거리. 안쪽은 음수
    vec2 q = abs(at) - board;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

    // 천천히 일렁이는 물결로 자리를 비틀어 커튼처럼 늘어뜨린다
    float wave = noise(at * 0.45 + vec2(seconds * 0.16, -seconds * 0.07));
    float fold = noise(vec2(at.x * 1.5 + wave * 3.4 - seconds * 0.22, at.y * 0.28 + seconds * 0.05));
    float curtain = smoothstep(0.32, 0.92, fold);

    float outside = exp(-max(edge, 0.0) * 1.15) * smoothstep(${SPREAD.toFixed(1)}, 0.3, edge);
    float inside = exp(min(edge, 0.0) * 1.9);
    float rim = edge > 0.0 ? outside * (0.6 + 1.05 * curtain) : inside * (0.3 + 0.8 * curtain);

    // 테두리를 따라 한 바퀴 도는 밝은 빛
    float angle = atan(at.y / board.y, at.x / board.x);
    float runner = pow(0.5 + 0.5 * cos(angle + seconds * 1.15), 9.0) * exp(-abs(edge) * 2.6);

    vec3 green = vec3(0.02, 0.95, 0.42);
    vec3 blue = vec3(0.02, 0.5, 1.0);
    vec3 pink = vec3(0.85, 0.12, 0.9);
    float hue = noise(at * 0.24 + vec2(-seconds * 0.1, seconds * 0.06) + wave * 0.5);
    vec3 color = mix(mix(green, blue, smoothstep(0.25, 0.55, hue)), pink, smoothstep(0.55, 0.85, hue));

    float light = (rim * (0.72 + 0.6 * near) + runner * (0.9 + 0.5 * near)) * strength;
    vec3 shine = color * light * 1.15 + vec3(0.8, 1.0, 0.9) * pow(runner, 2.0) * strength * 0.9;
    // 밝은 벽에서도 색이 바래지 않게 뒤를 조금 가린다
    gl_FragColor = vec4(shine, min(0.88, light * 0.95));
  }
`

/** 누를 수 있는 보드 둘레에 흐르는 오로라. 진하기는 material.opacity를 따른다. */
export function boardAurora(width: number, height: number) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      board: { value: new THREE.Vector2(width / 2, height / 2) },
      seconds: { value: 0 },
      near: { value: 0 },
      strength: { value: 1 },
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
