import boards from './assets/boards.webp'
import boardsSmall from './assets/boards-small.webp'
import floor from './assets/floor.webp'
import floorSmall from './assets/floor-small.webp'
import night from './assets/night.webp'
import room from './assets/room.glb?url'
import rug from './assets/rug.webp'
import shell from './assets/shell.webp'
import shellSmall from './assets/shell-small.webp'
import things from './assets/things.webp'
import thingsSmall from './assets/things-small.webp'
import tree from './assets/tree.glb?url'

/** 휴대폰에서는 가로세로가 절반인 그림을 쓴다. 받는 양과 그래픽 메모리가 크게 준다. */
const small = matchMedia('(max-width: 820px)').matches

export const MODELS = { room, tree }
export const PICTURES = {
  night,
  rug,
  floor: small ? floorSmall : floor,
  shell: small ? shellSmall : shell,
  boards: small ? boardsSmall : boards,
  things: small ? thingsSmall : things,
}

const download = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return response.blob()
}
const early = new Map<string, Promise<Blob>>()

/** 축제 목록을 기다리는 동안 방의 코드와 파일을 미리 받는다. 받지 못한 것은 방을 만들 때 다시 받고, 그때 오류를 알린다. */
export function preloadRoom() {
  for (const url of [...Object.values(MODELS), ...Object.values(PICTURES)]) {
    const file = download(url)
    file.catch(() => {})
    early.set(url, file)
  }
  void import('./scene').catch(() => {})
  void import('./gyeonggi.json').catch(() => {})
}

/** 미리 받아 둔 파일을 꺼낸다. 한 번 꺼낸 것은 메모리에 남기지 않는다. */
export function takeFile(url: string) {
  const file = early.get(url)
  early.delete(url)
  return file ? file.catch(() => download(url)) : download(url)
}
