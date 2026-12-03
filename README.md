# 무궁이의 아이디어 캐치!

원본 기획: [docs/game-spec.txt](docs/game-spec.txt)

기존 게임 분석: [docs/blackhole-review.md](docs/blackhole-review.md)

현재는 독립 프로젝트와 개발 환경 확인 화면만 준비되어 있습니다. 게임, 인증, 점수 검증, 랭킹 및 외부 배포는 아직 구현하거나 연결하지 않았습니다.

## 로컬 실행

이 폴더에서 `npm install` 후 `.env.example`을 `.env.local`로 복사하고 개발 프로젝트의 공개 URL/키를 입력합니다. `npm run dev`로 http://127.0.0.1:5174 에서 실행하고 `npm run build`로 검증합니다.

`VITE_` 변수는 브라우저에 공개됩니다. Supabase secret/service_role 키, DB 비밀번호, 배포 토큰을 넣지 않습니다.

## 연결 순서

1. 기존 블랙홀 프로젝트의 코드·인증·스키마를 읽기 전용으로 분석합니다.
2. 이 폴더를 별도 GitHub 저장소 `https://github.com/herbonoya-boop/ideacatch`에 연결합니다. 개발 브랜치는 `develop`입니다. 부모 hrd-app 저장소에는 게임을 push하지 않습니다.
3. `develop`을 개발 브랜치로 사용합니다. Vercel Production Branch는 `main`으로 지정하고 현재는 `develop`의 Preview만 배포합니다. 자동 운영 배포가 시작되지 않도록 초기 연결 설정을 확인합니다.
4. Supabase 개발 전용 프로젝트를 연결합니다. 익명 인증과 RLS, 서버 측 점수 검증을 개발 DB에서 먼저 구현합니다. 기존 게임 DB에 마이그레이션하지 않습니다.
5. Vercel Development/Preview 변수에는 개발 Supabase URL과 공개 키를 설정하고 `VITE_APP_ENV=development`를 사용합니다.
6. 개발 검증 완료 후 별도 Supabase 운영 프로젝트를 준비하고 검증된 마이그레이션만 적용합니다. 운영 데이터나 익명 인증 사용자는 복사하지 않습니다. 운영 환경 변수 설정 후 `main` 반영과 운영 배포를 진행합니다.

## 미확정 연결 정보

- GitHub 저장소 확정: `herbonoya-boop/ideacatch`
- Vercel 프로젝트/팀
- Supabase 개발 프로젝트
- 기존 블랙홀 소스는 `C:\Users\user\Desktop\blackhole game`에서 확인 완료

인증·프로젝트 식별 정보가 확인되기 전에는 외부 리소스를 생성하거나 운영 환경에 배포하지 않습니다.

## 공식 참고 문서

- https://vercel.com/docs/deployments/environments
- https://vercel.com/docs/environment-variables
- https://supabase.com/docs/guides/deployment/managing-environments
