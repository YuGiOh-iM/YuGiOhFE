# YuGiOhFE — 축제가 남긴 진짜 선물 (FE)

경기도 지역축제의 실제 카드 매출을 "축제가 없었다면 나왔을 매출"과 비교해 순증을 추정하는 서비스입니다.
iM Digital Banker Academy 유희왕 팀 프로젝트이며 기간은 2026-12-21 ~ 2027-01-04입니다. 전체 소개는 [조직 첫 화면](https://github.com/YuGiOh-iM)에 있습니다.

이 저장소는 **시 예산 담당자와 축제 기획자가 보는 웹 화면**을 맡습니다.

**배포 주소**: https://yugiohfe.vercel.app · API는 https://yugiohbe.vercel.app/docs (Swagger)

> 상태 (2026-12-30): 화면 9개(S-01~S-09)가 실제 분석 결과를 담은 API와 연결되어 있습니다. 처음 들어오면 선물 상자가 열리며 3D 방이 나타나고, 축제 사진 35장을 건 트리와 목록으로 축제를 찾습니다. 예산 검토와 축제 기획은 같은 방의 벽 보드로 카메라가 옮겨 가 보여 줍니다. 예산 비교표, 예산 검토서, 예상 질문, 기획 메모는 화면과 따로 만든 A4 보고서(`src/report`)로 인쇄하거나 PDF로 저장합니다. 3D 방을 만드는 방법은 [art/blender](art/blender/README.md)에 있습니다.

## 실행

React, TypeScript, Vite를 쓰고, 차트는 Recharts, 3D 방은 Three.js로 그립니다. Node 22.22 이상이 필요합니다. 먼저 [YuGiOhBE](https://github.com/YuGiOh-iM/YuGiOhBE)를 8000번에 켜 둡니다.

```bash
npm install
npm run dev        # http://localhost:5173
```

- 테스트: `npm test` · 빌드와 타입 검사: `npm run build`
- API가 바뀌면 BE를 켠 채로 `npm run gen:api`를 실행합니다. Swagger에서 `src/api/schema.d.ts`를 다시 만듭니다. 이 파일은 손으로 고치지 않습니다.
- BE 주소가 다르면 `.env`에 `VITE_API_URL`을 적습니다.

## 화면

| ID | 주소 | 화면 | 파일 |
|---|---|---|---|
| S-01 | `/` | 첫 화면 (메뉴 이름은 홈) | `src/pages/Home.tsx` |
| S-02 | `/budget` | 예산 검토: 시별 축제 비교, 업종(전체 · 음식) 고르기 | `src/pages/Budget.tsx` |
| S-03 | `/festivals/:eventId` | 예산 검토서 | `src/pages/BudgetSheet.tsx` |
| S-08 | `/festivals/:eventId/questions` | 시의회 예상 질문: 검토서 오른쪽에서 열리는 창 | `src/pages/Council.tsx` |
| S-07 | `/plan` | 축제 기획 1단계: 축제 고르기 | `src/pages/PlanStart.tsx` |
| S-04 | `/festivals/:eventId/review` | 축제 기획 1단계: 고른 축제 돌아보기, 다녀온 후기 | `src/pages/Review.tsx` |
| S-05 | `/plan/similar` | 축제 기획 2단계: 비슷한 축제 찾기, 참고할 축제 고르기 | `src/pages/Plan.tsx` |
| S-05 | `/plan/compare` | 축제 기획 2단계: 고른 축제 나란히 비교하기 | `src/pages/PlanCompare.tsx` |
| S-06 | `/plan/memo` | 축제 기획 3단계: 기획 메모 한 장 | `src/pages/Memo.tsx` |
| S-09 | `/models` | 모델 비교: 우리 예측은 얼마나 맞을까요? | `src/pages/Models.tsx` |

메뉴는 하는 일에 따라 둘입니다. **예산 검토**는 S-02에서 S-03, S-08로, **축제 기획**은 S-07, S-04, S-05, S-06 순서로 이어집니다. S-09는 화면 아래 "정확한 값인가요?"의 링크로 들어갑니다. 기획하다가 연 검토서는 메뉴가 축제 기획에 머뭅니다(`src/room/view.ts`). 옛 주소 `/festivals`는 `/budget`으로, 조건이 담긴 옛 `/plan?…`은 `/plan/similar`로 보냅니다.

화면마다 보여 줄 것은 노션 [화면 명세](https://app.notion.com/p/43d248efae2081c8b583f3fa1ece45a4)에 있습니다. 숫자 표시는 `src/format.ts`에 모아 둡니다.

사이트가 로그인 없이 열리므로 카드 매출액은 보여 주지 않습니다. 날짜별 매출은 예측 평균을 100%로 둔 비율이고, 순증액과 예산 1억 원당 순증액도 매출액을 거꾸로 계산할 수 있어 뺐습니다.

## 표시 규칙

- `공개` 상태인 축제만 순위에 넣습니다. `효과 불분명`(화면 이름은 "판단 보류")은 상세 화면에서 수치와 구간을 보여 주고, `검증 부족`은 사유를 표시합니다. `장기`(11일 이상)는 목록에만 표시합니다.
- 화면에는 판정을 처음 보는 사람도 아는 말로 씁니다. `공개`는 매출 증가나 매출 감소, `효과 불분명`은 판단 보류, `검증 부족`은 자료 부족, `장기`는 11일 이상입니다(`src/options.ts`).
- 순증률은 항상 불확실성 구간과 함께 보여 줍니다.
- "지역 내 카드 매출 순증 추정"이라고 씁니다. "효과 증명"이나 "외지인 소비"라고 쓰지 않습니다.
- 시간대 · 연령 · 성별 변화는 축제 전 같은 요일과 비교한 구성비 차이(`%p`)입니다. 축제 효과 추정치와 구분해 표기합니다.
- 금액은 공시된 결산만 억 원으로 표시합니다. API가 주는 비율은 소수입니다(`0.05` = 5%).
- 예산이나 지도 데이터가 없어도 매출 지표는 볼 수 있어야 합니다.

데이터는 [YuGiOhBE](https://github.com/YuGiOh-iM/YuGiOhBE)의 API에서 받습니다.

## 작업 방식

1. `main`에서 브랜치를 딴다: `feat/기능`, `fix/버그`, `docs/문서`
2. PR 제목은 말머리로 시작한다: `feat: 무엇을 했는지` (feat · fix · docs · refactor · test · chore). 없으면 병합이 막힌다.
3. PR을 올리고 제목 검사와 `fe-test`(테스트, 타입 검사, 빌드)를 통과하면 병합한다. `main`에 직접 push하지 않는다.
4. 병합하면 작업 브랜치는 자동으로 지워진다.
5. PR마다 Vercel 미리보기가 생기고, `main`에 병합하면 자동으로 배포된다: https://yugiohfe.vercel.app

자세한 규칙: [팀 컨벤션](https://github.com/YuGiOh-iM/.github/blob/main/CONTRIBUTING.md)

## 주의

- 원본 카드 데이터와 집계 파일은 **절대 커밋하지 않는다.** `.gitignore`가 막지만 `git status`로 한 번 더 본다.
- API 키 · 비밀번호는 `.env`에만 둔다. `.env.example`에 이름만 적는다.
