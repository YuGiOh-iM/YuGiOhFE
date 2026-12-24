/** 축제 이름으로 찾는 사진. 이용이 허락된 것(공공누리, CC, 저작권 만료)만 넣고 출처를 함께 적는다. */
export type Photo = { file: string; alt: string; credit: string; link?: string }

export const PHOTOS: Record<string, Photo> = {
  '광명동굴 대한민국 와인페스티벌': { file: 'gwangmyeong-wine', alt: '광명동굴 안의 와인동굴', credit: '한국관광공사 이범수' },
  '페스티벌 광명': { file: 'festival-gwangmyeong', alt: '페스티벌 광명 공연장을 채운 관객', credit: '한국관광공사' },
  '부천국제만화축제': { file: 'bucheon-comics', alt: '부천국제만화축제 작가 사인회', credit: '한국관광공사' },
  '원미산 진달래축제': { file: 'wonmisan-azalea', alt: '진달래가 핀 원미산', credit: '한국관광공사 김지호' },
  '수원 문화재 야행': { file: 'suwon-night', alt: '화성행궁의 밤', credit: '한국관광공사 라이브스튜디오' },
  '수원연극축제': { file: 'suwon-theatre', alt: '2026년 수원연극축제 포스터', credit: '한국관광공사' },
  '수원화성 미디어아트': { file: 'suwon-media-art', alt: '성벽에 비춘 수원화성 미디어아트', credit: '한국관광공사' },
  '수원화성문화제': { file: 'suwon-hwaseong', alt: '수원화성문화제 수상 공연', credit: '한국관광공사' },
  '시흥갯골축제': { file: 'siheung-gaetgol', alt: '시흥갯골축제 염전 체험', credit: '한국관광공사' },
  '시흥월곶포구축제': { file: 'siheung-wolgot', alt: '월곶포구에 모인 어선', credit: '한국관광공사' },
  '연성문화제': { file: 'yeonseong', alt: '연성문화제의 뿌리인 관곡지 연못', credit: '한국관광공사' },
  '전국해양스포츠제전': { file: 'marine-sports', alt: '시흥 거북섬의 인공 서핑장', credit: '한국관광공사' },
  '대부포도축제': { file: 'daebu-grape', alt: '대부포도축제 포도밟기', credit: '한국관광공사' },
  '안산국제거리극축제': { file: 'ansan-street', alt: '안산국제거리극축제 거리 공연', credit: '한국관광공사' },
  '안양춤축제': { file: 'anyang-dance', alt: '안양춤축제에서 춤추는 사람들', credit: '한국관광공사' },
  '용인사이버과학축제': { file: 'yongin-science', alt: '용인사이버과학축제 로봇', credit: '한국관광공사' },
  '처인성 문화제': { file: 'cheoinseong', alt: '처인성문화제 취타대 행렬', credit: '한국관광공사' },
  '백운계곡 동장군축제': { file: 'baegun-winter', alt: '동장군축제 얼음 기둥', credit: '한국관광공사' },
  '산정호수 명성산 억새꽃축제': { file: 'myeongseongsan', alt: '억새가 핀 명성산', credit: '한국관광공사 라이브스튜디오' },
  '한탄강 가든페스타': { file: 'hantan-garden', alt: '한탄강 가든페스타 해바라기밭', credit: '한국관광공사' },
  '한탄강 세계드론제전': { file: 'hantan-drone', alt: '한탄강 하늘다리', credit: '한국관광공사 이범수' },
  '이성산성문화제': { file: 'iseongsanseong', alt: '이성산성문화제 한복 무대', credit: '한국관광공사' },
  '정조효문화제': { file: 'jeongjo', alt: '정조가 잠든 화성 융건릉', credit: '한국관광공사 송재근' },
  '화성 뱃놀이축제': { file: 'hwaseong-boat', alt: '화성 뱃놀이 축제 요트 체험', credit: '한국관광공사' },
  '부천 세계비보이대회': { file: 'bucheon-bboy', alt: '비보이 배틀 (자료 사진, 네덜란드)', credit: 'Sebastiaan ter Burg, CC BY 2.0', link: 'https://commons.wikimedia.org/wiki/File:Streetfighters_dance_competition,_TivoliVredenburg_Utrecht_(18864855198).jpg' },
  '부천국제애니메이션페스티벌': { file: 'bucheon-animation', alt: '부천 한국만화박물관', credit: 'hyolee2, CC BY-SA 3.0', link: 'https://commons.wikimedia.org/wiki/File:Korea_Manhwa_Museum.JPG' },
  '부천국제판타스틱영화제': { file: 'bucheon-film', alt: '2014년 부천국제판타스틱영화제', credit: '코리아넷, CC BY-SA 2.0', link: 'https://commons.wikimedia.org/wiki/File:Korea_Pifan_2014_15_(14726071963).jpg' },
  '복사골예술제': { file: 'boksagol', alt: '부천의 옛 이름 복사골의 복사꽃 (자료 사진)', credit: 'Hyunjung Kim, CC0', link: 'https://commons.wikimedia.org/wiki/File:Peach_blossom_2.jpg' },
  '김홍도축제': { file: 'kim-hongdo', alt: '김홍도가 그린 <무동>', credit: '위키미디어 공용, 저작권 만료', link: 'https://commons.wikimedia.org/wiki/File:Danwon-Mudong.jpg' },
  '포천 축산 그랜드 페스티벌': { file: 'pocheon-livestock', alt: '한우 (자료 사진)', credit: 'Park Jong-jin, CC BY 2.0 KR', link: 'https://commons.wikimedia.org/wiki/File:Hanu_4.jpg' },
  '경기정원문화박람회': { file: 'gyeonggi-garden', alt: '가을 정원 (자료 사진, 순천)', credit: '한국문화관광연구원, 공공누리 1유형', link: 'https://commons.wikimedia.org/wiki/File:Suncheon_Bay_National_Garden_in_South_Jeolla,_South_Korea_02.jpg' },
  '경기인디뮤직페스티벌': { file: 'gyeonggi-indie', alt: '인디밴드 공연 (자료 사진)', credit: '올해의수상자, CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:Ureuk_and_the_Gypsies_in_2026,_Block_Party_Music_and_Art_Festival.jpg' },
  '화성송산포도축제': { file: 'songsan-grape', alt: '캠벨 포도 (자료 사진)', credit: 'Tae Hun Kim, CC0', link: 'https://commons.wikimedia.org/wiki/File:Campbell_Early.jpg' },
  '안양충훈벚꽃축제': { file: 'anyang-cherry', alt: '벚꽃 나들이 (자료 사진, 서울)', credit: '코리아넷, CC BY-SA 2.0', link: 'https://commons.wikimedia.org/wiki/File:Hangang_Yeouido_Spring_Flower_Festival_(4402810361).jpg' },
  '하남뮤직페스티벌': { file: 'hanam-music', alt: '야외 음악 축제 (자료 사진, 인천)', credit: 'HEEYON KIM, CC BY 2.0', link: 'https://commons.wikimedia.org/wiki/File:펜타포트_서태지_-_20430476701_(2015_Pentaport_Rock_Festival).jpg' },
}

const files = import.meta.glob<string>('./img/*.webp', { eager: true, query: '?url', import: 'default' })

export const photoSrc = (photo: Photo) => files[`./img/${photo.file}.webp`]

const thumbs = import.meta.glob<string>('./thumb/*.webp', { eager: true, query: '?url', import: 'default' })

/** 트리와 목록에 거는 작은 사진. 원본의 비율은 그대로 두고 크기만 줄였다. */
export const thumbSrc = (photo: Photo) => thumbs[`./thumb/${photo.file}.webp`]
