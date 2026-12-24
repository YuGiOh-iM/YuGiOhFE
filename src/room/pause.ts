/** 방을 만드는 일을 잘게 나눠, 그 사이에 글자 입력과 스크롤을 처리하게 한다. */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve))
