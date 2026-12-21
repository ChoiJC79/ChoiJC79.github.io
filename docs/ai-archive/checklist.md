# 나의 AI 기록 아카이브 (`ai-archive.html`) 체크리스트

## 1. 조사 및 분류
- [x] 맥 전체 폴더(`Desktop/projects`, 홈 디렉터리 `*-auto`·`Scripts`·`dev`·`orca`, 외장 SSD, `LaunchAgents`) 전수 조사
- [x] AGY(Antigravity Desktop · CLI 대화 요약 DB 및 브레인 산출물) 역할·작업 내역 추출
- [x] 클로드 데스크탑(MCP 4종, 확장 3종, Cowork 로컬 세션 120회, 설치형 Artifact 앱 2종) 내역 추출
- [x] 공개 홈페이지 기준 민감 표현 일반화(특정 상호·업체명·실계좌·개인 식별 경로 제거)

## 2. 설계 및 구현
- [x] 작업 계획·맥락 노트(`docs/ai-archive/context-notes.md`) 작성
- [x] 스타일시트(`css/ai-archive.css`) 작성 — 1979 라운지 밤의 방·낮의 방 토큰 호환, 반응형·접근성·모션 절제 준수
- [x] 데이터·인터랙션 스크립트(`js/ai-archive.js`) 작성 — `[완성·운영 중 / 하다가 멈춘 실험 / 써 온 AI·환경 / 전체]` 탭 전환, 해시(`#done`·`#paused`·`#stack`·`#all`) 딥링크, 분야 필터 및 실시간 검색
- [x] 본문 페이지(`ai-archive.html`) 작성 — 현재 역할 분담표 + 탭별 편집형 대장, 공통 헤더·모션·전체 목차 서랍 연결

## 3. 연결·검증 및 배포
- [x] `index.html`(상단 주 메뉴 · A면 목차), `js/site-drawer.js`(전체 목차 서랍), `sitemap.xml` 연결
- [x] `node --check js/ai-archive.js`·`node --check js/site-drawer.js` 문법 검사 및 로컬 브라우저 렌더링·탭 전환·다크/라이트 모드 검증
- [x] 기존 미커밋 작업물(`.home-routes` 등)과 섞이지 않도록 이번 작업 파일만 분리 커밋 및 `origin/main` 푸시
