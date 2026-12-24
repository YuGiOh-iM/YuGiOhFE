import { expect, test } from 'vitest'
import { PHOTOS, photoSrc } from './photos'

test('모든 축제 사진에 파일과 출처가 있다', () => {
  for (const [name, photo] of Object.entries(PHOTOS)) {
    expect(photoSrc(photo), name).toBeTruthy()
    expect(photo.credit, name).toBeTruthy()
  }
})
