# AGENTS.md (YuGiOhFE)

답변 · 보고는 한국어로.

- 역할: FE. 팀 전체 맥락은 프로젝트 폴더의 AGENTS.md를 본다.
- `main` 직접 push 금지. 브랜치 → PR → 병합.
- PR 제목은 `feat|fix|docs|refactor|test|chore` 말머리로 시작한다 (예: `feat: 상권 지도 추가`). 규칙: https://github.com/YuGiOh-iM/.github/blob/main/CONTRIBUTING.md
- 데이터 파일(csv · xlsx · parquet 등)과 `.env`는 커밋하지 않는다.
- 스택: React, TypeScript, Vite, React Router, TanStack Query. 차트는 Recharts, 지도는 Leaflet(react-leaflet)을 쓴다. 모든 화면이 놓이는 3D 방만 Three.js를 쓴다(`src/room`). 방과 장식은 Blender로 만들어 빛까지 구워 둔 것이다(`art/blender/README.md`).
- 실행: BE를 8000번에 켜고 `npm install` → `npm run dev`.
- 고친 뒤 `npm test`와 `npm run build`를 통과시킨다.
- `src/api/schema.d.ts`는 `npm run gen:api`로만 바꾼다. TypeScript는 이 도구 때문에 5.x를 쓴다.
- 숫자는 `src/format.ts`의 함수로 표시한다.
