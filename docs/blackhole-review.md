# 기존 블랙홀 프로젝트 분석

분석일: 2026-12-03. 원본은 `C:\Users\user\Desktop\blackhole game`에서 읽기 전용으로 확인했다. 운영 서버나 DB 상태는 조회하지 않았다.

## 확인한 구성

- Git 원격: https://github.com/herbonoya-boop/blackhole.git
- 프런트엔드: HTML/CSS/JavaScript가 index.html에 함께 있고 이미지와 폰트 일부를 data URL로 포함한다. 빌드 스크립트가 자산을 분리해 public으로 출력한다.
- 서버: Vercel Node 함수 api/game.js → lib/supabase.cjs → Supabase REST RPC.
- 배포: public 정적 출력, 서울 icn1 함수 지역, 함수 제한 15초. 배포 설정 파일은 있으나 실제 Vercel 프로젝트 연결은 확인되지 않았다.
- 인증: HttpOnly bh_device 쿠키의 무작위 토큰을 해시로 DB와 대조한다. 사번으로 최고기록을 묶는다. Supabase Auth 기반이 아니다.
- 닉네임: TOP 100 사용자가 서버에서 그룹 키워드 닉네임을 추첨·확정한다. 직접 입력 방식이 아니다.
- DB: blackhole 스키마의 events, employees, coins, stages, best_scores, nicknames. RLS와 테이블 권한 회수, service_role 전용 public.bh_* RPC를 사용한다.
- 기록: 8개 단계의 서버 계산 결과를 모아 사번별 최고점수를 원자적으로 갱신한다. 동점은 정확도·완료 시각 등의 기준을 사용한다.
- 화면/운영: 시작, 도움말, 연습, 결과, 재도전, 공개·개인 랭킹이 있다. 이벤트 기간과 접수 여부는 서버가 확인한다. 행사 운영은 SQL 파일 중심이다.
- 기존 README의 공식 행사 일정은 2026-12-03 06:30~2026-12-18 23:59 한국시간이다. 이는 로컬 문서에 기록된 일정이며 실제 운영 여부를 검증한 결과가 아니다.

## 새 게임 적용 방침

1. 게임 ID는 idea-catch, DB 전용 스키마는 idea_catch, 신규 RPC는 ic_* 접두사로 분리한다. 기존 bh_* 함수와 blackhole 스키마를 수정하지 않는다.
2. 별도 GitHub 저장소·Vercel 프로젝트·Supabase 개발 프로젝트를 사용한다. 기존 키와 이벤트 슬러그를 복사하지 않는다.
3. 60초 고정 시간 시뮬레이션과 입력 로그의 서버 재검증을 설계한다. 기존 8스테이지 타이밍 판정 SQL은 그대로 재사용할 수 없다.
4. Supabase Anonymous Auth의 사용자 UUID로 식별하고 닉네임을 별도로 저장한다. 기존 사번이나 추첨 닉네임을 새 사용자 계정으로 가져오지 않는다.
5. 서버 전용 키, 요청 제한, 제출 중복 방지, 트랜잭션 최고점수 갱신, 서버 기준 행사 기간 검증의 패턴을 참고한다. 새 게임 전용 검증이 필요하다.
6. HTML/CSS UI와 Canvas 시뮬레이션을 모듈로 분리한다. 기존 폰트는 DNFBitBitv2 참조가 있어 기획의 KERIS 귀염체와 다르다. 폰트와 무궁이 자산은 별도 확인한다.
7. develop의 Vercel Preview와 Supabase 개발 프로젝트로 먼저 검증한다. 운영 프로젝트와 main 배포는 이후 단계다.

## 아직 필요한 사항

- 새 GitHub/Vercel/Supabase 계정 연결과 프로젝트 선택
- 실제 무궁이 캐릭터, 사옥 배경 및 KERIS 폰트 자산 확인
- 서버 검증 구현, DB 마이그레이션, 인증·랭킹 구현과 개발 배포

기존 프로젝트의 공식 오픈·테스트 데이터 정리 SQL은 새 프로젝트에 실행하지 않는다.
