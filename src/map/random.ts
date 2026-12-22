/** 새로고침해도 트리 모양이 같도록 씨앗을 고정한 난수 */
export function createRandom(seed = 7) {
  let state = seed
  return (min = 0, max = 1) => {
    state = (state * 16807) % 2147483647
    return min + ((max - min) * state) / 2147483647
  }
}

export type Random = ReturnType<typeof createRandom>
