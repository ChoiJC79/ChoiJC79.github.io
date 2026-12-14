# 안티-AI 편집형 홈페이지(`index.html`) 및 핵심 목록 탭(`about` · `research` · `column` · `guides`) 정리 (2026-12-14)

범위: `index.html`, `css/home.css`(신규), `publish.py`, `about.html`, `research.html`, `column.html`, `css/theme.css`, `css/guides.css`, `build_guides.py` (`guides.html`·`guides/*.html` 재생성).

- [x] 안티-AI 웹 디자인 추천 스킬(`anthropics/skills@frontend-design`, `vercel-labs/agent-skills@web-design-guidelines`) 전역 설치 및 설계 기준 반영
- [x] `index.html`의 11겹 중복 CSS(`synthwave`~`jcard`~`bento`)와 5중 폰트 요청을 걷어내고 단일 `css/home.css` + `css/theme.css`(밤의 방 `#231c17` · 낮의 방 `#f4ecd8`) 체계로 통합
- [x] 홈 구성 개편 — ① 상단 고정 편집형 헤더(핵심 탭 + 전체 목차 서랍 + 라이트/다크 토글 복원) ② 1979 라운지 조감도 프레임 및 터치 빠른 이동 링크 ③ 소개 문구·최신 글 티커·1979 재즈 턴테이블 BGM 바 복원 ④ 최근 글(`#recent`) 매거진 리스트 ⑤ A면(행정·연구)·B면(삶·도구)·연원우 편집형 2단 목차 ⑥ 외부 즐겨찾기 접이식 푸터 정리
- [x] 핵심 4개 탭(`about.html`, `research.html`, `column.html`, `guides.html`/`build_guides.py`)에서 AI 클리셰(불필요한 영문 대문자 라벨, 무지개 그라데이션 띠, 라이트 모드 흰 글씨 하드코딩, 중복 수치 카드, 사진 위 거대 워터마크 숫자, 모바일 탭바 이모지, 미사용 SF 폰트 및 `transition: all`) 제거 및 상단·하단 내비 통일
- [x] `build_guides.py` 실행, `publish.py`에 `css/home.css` 등록, 데스크톱·모바일 및 다크·라이트 렌더링 검증 후 커밋·푸시

# 지식 탭 전체(`jisikinside` · `badq` · `ted` · `bigthink` · `knowledge-map` · `uk_korea`) 카드 격자·요약 창 통일 개편 (2026-12-04)

범위: `jisikinside.html`, `badq.html`, `ted.html`, `bigthink.html`, `knowledge-map.html`, `uk_korea.html`, `js/knowledge-graph.js`, `js/read-progress.js`.

- [x] `jisikinside.html`·`badq.html`·`ted.html`·`bigthink.html` 영상 목록(`#list`)을 `moneyinside.html`과 동일한 반응형 3열 카드 격자(모바일 1열 · 데스크톱 최대 3열) 및 클릭 시 전체 요약 창(`<dialog id="vd">`)으로 개편
- [x] `knowledge-map.html`(연결 지도 8대 주제)과 `uk_korea.html`(영국 최초 × 한국사 30개 항목)도 동일한 반응형 카드 격자와 상세 비교 창(`<dialog id="vd">`)으로 통일하고, `uk_korea.html` 상단 지식 탭에 누락되어 있던 `연결 지도` 링크 추가
- [x] 3D 옵시디언 성운 인스펙터(`js/knowledge-graph.js`), 조회수 상위 10 목록(`#top`), `#v-` 해시 딥링크가 모두 요약 모달 창으로 바로 열리도록 연동하고, 모달 내 열람 진도도 `js/read-progress.js`에 반영되도록 보완
- [x] 각 자동화 스크립트(`jisik-auto`, `badq-auto`, `talks-auto`) 정규식 호환성 및 화면 렌더링 검증 후 `origin/main` 푸시·자동화 저장소 동기화

# 제천시의회 의정분석 (`council.html`) 줄간격·단락 여백 가독성 개편 및 모바일 표시 보완 (2026-12-03)

범위: `council.html`, `css/knowledge-graph.css`, `js/council-obsidian.js` (클로드코드 3D 성운·태그·데이터 구조 100% 보존).

- [x] 본문 기본 타이포그래피(`15px`, `line-height: 1.85`, `letter-spacing: -0.014em`, `word-break: keep-all`) 및 산문 문장 폭(`max-width: 74ch~78ch`) 적용으로 1,100px 전폭 줄 늘어짐 해소
- [x] 심층 회의록 카드(`.mn-card`)·한줄 핵심 요약(`line-height: 1.92`)·화자 분리 대화록(`.mn-turn` `1.92`, 대화 간격 `1.25rem`, 턴 내부 간격 `0.85rem`)·분석 포인트(`1.82`) 줄간격 및 패딩 여유 확보
- [x] 공통 3단 브리핑(`.v-brief-v` `1.85`) 및 부서·장별 심층 요약 리스트(`.v-sec .pts li` `14.6px`, `line-height: 1.95`, 항목 간격 `14px`, 부서 간격 `1.85rem`, `max-width: 74ch`) 가독성 개선 (`jisikinside.html`·`badq.html` 동시 적용)
- [x] 부서별 질의응답(`.qa-card`, `.qa-sum-box`, `.qa-turn-line` `1.86`)·요구자료(`.req-row` `1.8`)·5단계 발언 해부도·인과 흐름도·의원 14명 프로파일 전 탭 줄간격 및 행간 통일
- [x] 모바일·노트북 뷰포트에서 `js/motion.js`가 초장문 `<section>`/`<article>` 컨테이너를 `opacity: 0`으로 가리는 현상을 `<div role="region">` 전환으로 해결하고, 640px 이하 모바일 카드 헤더·화자 배지 세로 정렬 보완
- [x] 다크(`밤의 방`)·라이트(`낮의 방`)·질의응답 탭·모바일 화면 렌더링 검증 후 커밋 및 `origin/main`·`~/council-auto/site` 동기화 푸시

# 제천시 예산과 시정 7개년 분석 (`jecheon_budget_promise.html`) 등록·라운지 컨셉 개편 배포 (2026-12-01)

범위: `jecheon_budget_promise.html`, `research.html`, `minseon9.html`, `c-side.html`, `sitemap.xml`, `publish.py`.

- [x] `jecheon_budget_promise.html`에 OG 메타태그, 파비콘, 공통 모션 스크립트(`js/motion.js`) 적용 및 사이트 공통 헤더(`.site-header`)·모바일 탭바(`#mqb`) 연결
- [x] 외부 남색·파란색 팔레트와 이모지 아이콘을 걷어내고 사이트 고유의 1979 라운지 컨셉(`css/theme.css` 밤의 방 · 낮의 방 토큰, Noto Serif KR 제목, IBM Plex Mono 고정폭 숫자, `01`~`08` 인덱스 배지, 라운지 톤 8개 Chart.js 차트)으로 전면 개편
- [x] `research.html`(데이터·대시보드), `minseon9.html`(상단 바로가기), `c-side.html`(제천 분석·대시보드), `sitemap.xml`, `publish.py` 연결
- [x] 다크·라이트·모바일 화면 렌더링 및 차트·문법 검증 후 커밋 및 `origin/main` 푸시 배포

# 지식 탭(`jisikinside.html` · `badq.html`) 자동 갱신 복구 · 심층 요약 고도화 · 3D 옵시디언 맥락 그래프 (2026-11-30)

범위: `~/jisik-auto/update.py`, `~/badq-auto/update.py`, `jisikinside.html`, `badq.html` (데스크탑 저장소 및 자동화 clone 동기화).

- [x] 자동 갱신 중단 원인 4가지 수정 (`claude` CLI Orca 활성 프로필 `CLAUDE_CONFIG_DIR` 자동 주입, 실패 시 `last_check.txt` 스탬프 보류, 날짜 단위 주기 비교, 미커밋 상세 템플릿 동기화)
- [x] 심층·일목요연 요약 스키마(`brief` 3단 핵심 요약 · `metrics` 주요 수치 · `sections` 장별 심층 정리 · `admin` 행정 시사점)로 프롬프트 및 카드 UI 고도화
- [x] 최근 누락된 신규 영상 전량 수집·자막 추출·심층 요약 반영 (지식인사이드 7편, 나쁜질문 2편) + 전체 흐름 5대 인사이트 재산출
- [x] 지식 탭 상단에 3D 옵시디언 맥락 성운 그래프(반짝이는 별·광섬유 연결선·신규 노트 파동·드래그 3D 회전·연사/주제 맥락 백링크 인스펙터) 구현
- [x] 데스크톱·모바일, 다크·라이트 테마, 콘솔 오류 및 `update.py` 빌드 호환성 검증
- [x] 데스크탑 저장소 및 `~/jisik-auto/site` · `~/badq-auto/site` 동기화 커밋·푸시

# 매운맛 AI 사주 프롬프트 도구 (`saju-roast.html`) 추가 (2026-11-29)

범위: 신규 `saju-roast.html`, `c-side.html`, `sitemap.xml`, `publish.py` (홈 메뉴·다른 기존 페이지 건드리지 않음).

- [x] 양·음력(윤달), 24절기 태양 황경, 한국 표준시·서머타임·도시별 경도 진태양시 보정을 반영한 만세력 원국(4주 8글자·오행·십성) 계산 로직 작성 및 교차검증
- [x] 인스타그램 11장 원본 프롬프트 전문 탑재 + 매운맛 강도(순한 조언 / 냉정한 분석 / 원본 10/10 HARD ROAST) 선택 + 출생 정보·교차검증용 원국 자동 결합
- [x] 원클릭 복사 및 ChatGPT·Claude·Gemini 바로 열기 버튼 구현 (개인정보 서버 전송 없음, 브라우저 내 계산)
- [x] 기존 사이트 테마(`css/theme.css` 밤의 방·낮의 방, 다크/라이트 토글, `js/motion.js`) 적용
- [x] `c-side.html`(기록·도구·읽을거리)에 조용히 연결, `sitemap.xml`·`publish.py` 등록 (`py_compile` 검증)
- [x] 데스크톱·모바일, 라이트·다크 화면 및 콘솔 오류 검증

# 홈페이지 J-Card 개편 (2026-11-17)

범위: 홈(index.html)만. 다른 페이지의 이모지·팔레트는 건드리지 않음.

- [x] 상단 텍스트 메뉴·조감도 아래 칩 줄·모바일 하단 탭바 제거, 얇은 헤더(로고+토글)만 남김
- [x] 홈의 이모지 전부 제거(링크·푸터·날씨 아이콘·BGM 글자)
- [x] 제목 명조(Noto Serif KR), 번호·시간·날짜·삐삐 숫자 고정폭(JetBrains Mono)
- [x] A/B면 트랙리스트를 속지(#F5F2EB 종이, 1px #2C2A29 잉크, 점선)로. 둥근 테두리·그림자 없음
- [x] 날씨·노을, 오늘 뭐 먹지를 모달로 분리(푸터 버튼으로 열기, ESC·바깥 클릭 닫기)
- [x] 즐겨찾기를 푸터 텍스트 링크로
- [x] 하단 BGM 바 제거, 본문 데크 하나만 sticky로 작동
- [x] 팔레트: 종이 #F5F2EB / 월넛 #1C1B1A, 먹 #22201E, 오렌지 #C85A32, 올리브 #3D4B3E
- [x] 라이트·다크, 데스크톱·모바일 스크린샷 확인, 콘솔 오류 없음, 모달 열림 확인
- [x] 커밋·푸시·실서비스 확인

# 이번 주 AI 가이드: anthropics/skills (2026-11-16)

- [x] 트렌드에서 후보 선정(기존 repo 제외), README·라이선스·스킬 원본 확인
- [x] 초안을 채팅창에서 운영자 승인
- [x] 임시 폴더에 설치(`--scope local`) 후 docx·xlsx·pdf 직접 실행·결과 파일 검증, 시험용 설치 제거
- [x] 그림 4장 `img/guides/skills-*.svg`
- [x] `💬 AI가이드.md` 추가, `build_guides.py` 실행, `sitemap.xml` 추가
- [ ] 미시험(pptx·예시 스킬·이름 없는 요청·한국식 서식)은 본문에 밝힘 — 운영자가 써 보고 알려주면 갱신

# kordoc AI 가이드 발행 (2026-11-16)

- [x] kordoc 공식 README·npm·GitHub API로 버전(4.24.80)·스타(2,995)·라이선스(MIT)·Node 20+ 확인
- [x] PDF 변환, HWPX 생성·재읽기, json·chunks, lint를 직접 실행해 실제 출력 확보
- [x] 그림 5장(`img/guides/kordoc-*.svg`): 개요·설치·PDF 예시·HWPX 왕복 예시·MCP 흐름
- [x] `build_guides.py`에 `![설명](경로)` 그림 처리, `css/guides.css`에 `.g-fig` 추가
- [x] `💬 AI가이드.md`에 `claude-and-kordoc` 추가, `python3 build_guides.py` 실행
- [x] `sitemap.xml`에 항목 추가
- [x] 데스크톱 1100px·모바일 390px 확인(가로 넘침 없음)
- [x] '터미널을 못 쓰는 분을 위한 길' 절과 그림(`kordoc-no-terminal.svg`) 추가 (2026-11-16)
- [ ] 미실행 항목(.hwp 원본·OCR·setup)은 본문에 '직접 돌리지 않음'으로 밝힘 — 운영자가 실제 HWP로 확인하면 본문 갱신

# 항공권 검색 (`flights.html`) + 백엔드 배포 (2026-11-13)

- [x] GitHub에서 API 키 없는 오픈소스 조사 → `AWeirdDev/flights`(fast-flights, 구글 플라이츠 스크래핑) 선정
- [x] fast-flights 3.1.0 파서 버그 발견(가격 미확정 itinerary에서 `IndexError`) → `app.py`에 한 줄 패치한 `parse_js` 몽키패치로 우회
- [x] FastAPI 백엔드(`flight-search-api`) 작성, 로컬에서 국내선·국제선·왕복 실제 조회 확인
- [x] 새 저장소 `ChoiJC79/flight-search-api` 생성·푸시, Render 무료 배포 안내(README.md)
- [x] `flights.html` 작성(편도/왕복 폼, 결과 카드, 라이트/다크 테마), `index.html` B7·`tour.html` 내비·`sitemap.xml`·`publish.py` 연결
- [ ] Render에 실제 배포하고 `flights.html`의 `API_BASE`를 배포 URL로 교체
- [ ] 배포 후 실제 브라우저에서 라이트/다크·모바일 확인, git push로 배포

# 제10대 제천시의회 의정분석 대시보드 (`council.html`) 및 일일 자동화 구축 (2026-11-10)

- [x] 제천시의회 유튜브 채널(`UCg3R1CAEaA2VjeXZHQdCSSg`) 2026년 7월 이후 전체 영상 80편 메타데이터·자막 전수 추출
- [x] 의원 14명 성향(2x2 매트릭스·5축 레이더), 5대 회차 간 인과 흐름도, 15건 발언 5단계 해부도(`data/council_data.js`) 생성
- [x] 인터랙티브 의정분석 대시보드 `council.html` 작성 (타임스탬프 즉시 재생 모달·유기적 관계망 포함)
- [x] `index.html` 상단 내비게이션, 카세트 테이프 A면 트랙(`A7 시의회 분석`), 모바일 하단 `#mqb`에 `의회` 탭 연결
- [x] `sitemap.xml` 및 `publish.py` 배포 목록 갱신
- [x] 매일 신규 영상 업로드 감지·자막 분석·자동 배포 스크립트(`daily_council_sync.py`) 및 스케줄러 등록

# 카세트테이프·삐삐·공중전화 컨셉 개편 (2026-10-14)

- [x] `css/theme.css` 색 토큰을 테이프 톤(밤의 방 / 낮의 방)으로 교체
- [x] `css/tape.css` 작성 (카세트·데크·트랙 목록·모토로라 삐삐·속지·공중전화 부품, 레트로 글꼴)
- [x] `index.html` 첫 화면: 지구본 → 카세트 + 트랙 목록(A면·B면) + 모토로라 삐삐, 페이지 카드 그리드 제거
- [x] 삐삐 액정에 최신 글 자동 표시, 데크 버튼 연결(▶ 최신 칼럼 · ▶▶ 칼럼 목록 · ◀◀ 연대기 · ■ 소개)
- [x] `column.html` 목록을 테이프 속지(SIDE A 행정·정책 / SIDE B 삶의 기록)로
- [x] `guestbook.html`을 공중전화·음성사서함으로 (Supabase 입력·목록 기능 유지)
- [x] 지구본 제거로 쓰지 않게 된 `js/globe.js`·`img/earth.jpg`·배포 목록 정리
- [x] CLAUDE.md 파일 구조·디자인 시스템 갱신, `publish.py`에 `css/tape.css`
- [x] 브라우저로 데스크톱·모바일·라이트 모드·동작 줄이기 확인
- [x] 단계별 커밋, PR·병합·배포 확인

# 진로 나침반 공개 진로검사 (`career-compass.html`) + 구글 시트 수집 (2026-11-11)

- [x] `career-compass.html` 작성: 한 화면 한 문항 모션 진행(흥미 36·성격 50·적응력 16·가치 상위 5·이야기 4), 즉시 결과(육각형·막대·해석·계열/과목)
- [x] 결과 전송: 익명 별칭·학년만 받고, 동의 체크(만 14세 미만 보호자 동의 포함) 후 Apps Script로 전송. 미설정·실패 시 결과 코드 복사
- [x] `scripts/career-compass-sheet.gs` 작성: 시트 자동 머리행, 크기·형식 검사, 수식 주입 방지, 분당 전송 상한
- [x] 채점 검증: 역문항 18개·유형별 문항 수·결과 코드 계산을 node로 확인, 스크립트 구문 검사
- [x] `index.html` B면 트랙·`sitemap.xml`·`publish.py` 배포 목록 연결
- [x] Apps Script 웹 앱 배포(시트 "진로나침반 응답", 프로젝트 "진로나침반 수집", 실행: 운영자 / 액세스: 모든 사용자) 후 URL을 `ENDPOINT`에 넣고 배포

# 홈 첫 화면 배경 교체 (2026-11-17)

- [x] `#lounge-hero` 평면 배경을 1번 호수 아침 사진(`img/hero-lake-mist.jpg`) + 38초 천천히 흐르는 드리프트로 교체
- [x] 글자 가독용 어두운 그라디언트 오버레이, 동작 줄이기 설정 시 정지
- [x] `publish.py`에 `css/lounge-hero.css` 업로드 추가
- [ ] 운영자가 채팅에 올린 1번 사진을 `img/hero-lake-mist.jpg`로 저장 후 배포 확인

# 사이트 전용 MCP 서버 (2026-11-19)

목표: Claude Desktop 같은 Mac 앱에서 칼럼·AI 가이드를 추가하면 빌드·커밋·push까지 한 번에 끝나게 한다. 로컬 stdio 전용이며 인터넷에 열지 않는다.

- [x] `site_mcp.py` 작성. 도구는 `site_status`, `list_columns`, `add_column`, `add_guide`, `publish`
- [x] `add_column`: 칼럼 md 추가, column.html 목차·태그·개수·카드 갱신, 이미지 복사, sitemap, `build_columns.py`, 커밋·push
- [x] `add_guide`: AI가이드 md 추가, `build_guides.py`, sitemap, 커밋·push
- [x] `python3 site_mcp.py --selftest`로 임시 사본에서 칼럼·가이드 추가 검증(push 없음)
- [x] Claude Desktop 설정(`claude_desktop_config.json`)에 `jc-site` 등록
- [x] CLAUDE.md 파일 구조 표에 한 줄 추가

# 업무노트 페이지 (2026-11-19)

참고: 운영자가 보낸 「Le Petit Journal 업무수첩」 화면. 배치와 기능은 따르고, 색·글꼴은 사이트 테마 토큰(`css/theme.css`)을 쓴다.

- [x] `work.html` + `css/work.css` + `js/work.js` 작성
- [x] 책상: 오늘 요약 카드, 시계, 펼친 수첩(전날·날짜·오늘·다음날, 왼쪽 스티커 메모, 오른쪽 오늘의 할 일)
- [x] 업무 달력(날짜별 건수, 누르면 수첩 날짜 이동, 그날 업무 목록)
- [x] 업무 진행 현황 4칸(예정·진행 중·완료·연기), 완료 일괄 정리
- [x] 필드별 업무(사무·공무직급여·보안 기본값, 필드 추가·삭제)
- [x] 업무 추가·수정 창(제목·날짜·상태·필드·메모), 백업(JSON 내려받기)·복원
- [x] 저장은 localStorage(`jc-worknote-v1`)만, 읽기·쓰기 try/catch
- [x] 홈 A면 트랙 A10 추가, `sitemap.xml`, `publish.py` 업로드 목록
- [x] 브라우저로 다크·라이트, 휴대폰 폭 확인
# 진로 나침반 심화판 (v2): 다회차 비교·적성·교과·대학 선택 데이터 (2026-11-12)

계획: 1차판(흥미·성격·적응력·가치·이야기)에 적성 자기평가, 교과 선호·자신감, 진로결정 어려움, 일하는 방식, 대학·전공 선택 문항을 더하고, 13개 계열 데이터(관련 학과·2022 개정 선택과목·대학 선택 확인점)로 계열 적합도를 계산한다. 회차를 나눠 반복 응답하고 유지되는 신호를 본다.

- [x] `data/career_compass_data.js`: 문항(흥미 48·적성 24·교과 16·성격 50·적응력 16·결정 8·일 방식 10·가치 12·대학 선택 6·이야기 8)과 13개 계열 데이터
- [x] `career-compass.html` 재작성: 화면 엔진(문항 유형 6종), 계열 적합도(흥미·적성·교과·스스로 고름 4근거), 과목 로드맵, 회차 기록·비교
- [x] `scripts/career-compass-sheet.gs` v2: 새 탭 '응답2', 형식 검사 갱신
- [x] 검증: 채점 단위 확인, Playwright 전 문항 응답(1280·375px), 전송 본문이 스크립트 검사 통과
- [x] `publish.py` 배포 목록에 데이터 파일 추가, 커밋·push
- [ ] Apps Script 새 버전 배포(주소 유지)·시험 전송
- [ ] 자동 분석 예약 작업 지시문을 심화판·다회차 비교로 갱신, 프로젝트 문서 갱신
- [x] (2026-12-01 추가) 계열별 생기부 탐구 줄기 4개(SEN)와 결과 화면 3번 섹션 '생기부' 추가, 375px 표 넘침 수정


# 지식 탭 TED·Big Think (2026-11-30)

- [x] `~/talks-auto/update.py`, plist(load 전), 별도 clone
- [x] 채널별 2편 시험(자막·요약·페이지)
- [x] `ted.html`·`bigthink.html`, 탭 링크, sitemap, publish.py
- [ ] 50편 전체 요약
- [ ] 운영자 확인 뒤 push, launchd load

## 연우 자료 4편 공개 (2026-12-05)
- [x] 학평 대비·설명회 정리·진로 준비·진로·학업 가이드 공개 사본 생성
- [x] css/yeonwoo.css, 홈 위 메뉴, publish.py 연결
- [ ] 실제 휴대폰에서 확인
