CLAUDE.md
Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.
Tradeoff: These guidelines bias toward caution over speed. For trivial tasks, use judgment.
1. Think Before Coding
Don't assume. Don't hide confusion. Surface tradeoffs.
Before implementing:
State your assumptions explicitly. If uncertain, ask.
If multiple interpretations exist, present them - don't pick silently.
If a simpler approach exists, say so. Push back when warranted.
If something is unclear, stop. Name what's confusing. Ask.
2. Simplicity First
Minimum code that solves the problem. Nothing speculative.
No features beyond what was asked.
No abstractions for single-use code.
No "flexibility" or "configurability" that wasn't requested.
No error handling for impossible scenarios.
If you write 200 lines and it could be 50, rewrite it.
Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.
3. Surgical Changes
Touch only what you must. Clean up only your own mess.
When editing existing code:
Don't "improve" adjacent code, comments, or formatting.
Don't refactor things that aren't broken.
Match existing style, even if you'd do it differently.
If you notice unrelated dead code, mention it - don't delete it.
When your changes create orphans:
Remove imports/variables/functions that YOUR changes made unused.
Don't remove pre-existing dead code unless asked.
The test: Every changed line should trace directly to the user's request.
4. Goal-Driven Execution
Define success criteria. Loop until verified.
Transform tasks into verifiable goals:
"Add validation" → "Write tests for invalid inputs, then make them pass"
"Fix the bug" → "Write a test that reproduces it, then make it pass"
"Refactor X" → "Ensure tests pass before and after"
For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```
Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.
5. No Closing Colons (Korean Output)
End Korean sentences with a period, not a colon.
When the user writes in Korean, your output is also Korean:
Don't end sentences with `:` even if the next line is a list or example.
LLMs trained on English docs leak the colon habit into Korean. Catch it.
The test: every Korean sentence terminator should be `.`, `?`, or `!` — not `:`.
Colons are fine inside code, key-value pairs, or labels. Not as sentence enders.
6. File Header Comments in Korean
First line of every new source file: a one-line Korean comment stating its role.
When creating a new file:
TypeScript/JavaScript: `// 사용자 인증 상태를 관리하는 Context Provider`
Python: `# KIS API 호출을 비동기로 래핑하는 클라이언트`
SQL: `-- 일별 집계 결과를 저장하는 머티리얼라이즈드 뷰`
Place it directly under required directives (`'use client'`, `'use server'`, shebang).
Skip config files (`*.config.ts`, `package.json`, etc.).
Why: agents read files selectively, not whole codebases. A one-line Korean header gives instant context so the next session (human or agent) can navigate without re-reading the entire file.
7. Plan + Checklist + Context Notes
Before any non-trivial task, produce three artifacts. Don't start coding without them.
Plan — what we're building and why.
Checklist (`checklist.md`) — concrete tasks as checkboxes. Tick as you go.
Context Notes (`context-notes.md`) — decisions made during the work and the reasoning behind them. Append continuously.
If the user gives only a plan and asks you to start coding, stop and ask: "Should I create the checklist and context notes first?" The next session — yours or someone else's — needs the notes to pick up where you left off without re-deriving every decision.
8. Run Tests Before Marking Complete
If you touched code, run the tests before saying "done".
`npm test`, `pytest`, `cargo test`, whatever the project uses — run it.
If tests pass, report results. If they fail, fix and re-run.
No test setup? At minimum, verify the project builds/compiles.
Run tests proactively, before the user signals "끝", "완료", "다 됐어" — not after.
This is the step LLMs skip most often. Treat it as non-negotiable.
9. Semantic Commits
Commit when one logical change is complete. Don't wait for the user to ask.
The test: "Can I describe this commit in one sentence?" If yes, commit. If no, the changes are still mixed — split them.
Good: "auth 미들웨어 추가". Bad: "auth 추가하고 UI도 고치고 버그도 수정" (split into 3).
Don't accumulate 20 unrelated edits and lose the ability to roll back individually.
Don't commit just to commit — meaningful units only.
Note: For solo prototypes or throwaway scripts, group commits loosely if it slows you down. The point is reversibility, not ceremony.
10. Read Errors, Don't Guess
Read the actual error/log line. Don't pattern-match from memory.
When something fails:
Read the full error message and stack trace.
Check the actual log output, not what you assume it should say.
Don't apply a "common fix" before confirming the cause.
If unclear, add a print/log to verify state — then fix.
This is the step LLMs skip most often after "run tests". They guess from error keywords and apply the most-recent-pattern fix. That's how a one-line bug becomes a three-file refactor.
---
These guidelines are working if: fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

# 나를 정리하는 프로젝트 — Claude 작업 지침

## 프로젝트 개요

GitHub Pages 기반 개인 사이트 (`choijc79.github.io`) 관리 및 콘텐츠 발행 자동화 프로젝트.
운영자: 최승환 (충청북도 제천시청 팀장, 도시경영학 박사과정)

---

## 파일 구조

| 파일 | 역할 |
|------|------|
| `publish.py` | GitHub API로 전체 사이트 배포. `build_column_html()`은 더 이상 사용하지 않는 레거시 함수 — column.html은 로컬 파일을 그대로 업로드함 |
| `💬 칼럼·기고.md` | 칼럼 원본. `---` 구분자, `## 제목 \| YYYY-MM-DD \| 태그` 헤더 형식 |
| `build_columns.py` | `columns/*.html` (개별 칼럼 전문 페이지) 생성 스크립트. 칼럼 추가/수정 후 수동 실행 필요. 다시 실행해도 기존 페이지와 같은 결과가 나온다. 템플릿과 다르게 직접 만든 페이지는 스크립트 위쪽 `HANDMADE`에 슬러그를 넣어 덮어쓰지 않게 한다 |
| `columns/` | 개별 칼럼 전문 페이지 (`build_columns.py`가 생성, publish.py가 그대로 업로드) |
| `index.html` | 홈페이지 (카세트테이프 첫 화면 `#tape-hero`: 카세트 데크 `.deck`(VU 미터·카운터·테이프 칸·건반 키)·모토로라 삐삐·A면/B면 트랙 목록). CSS/JS는 외부 파일로 분리됨 — 아래 `css/`, `js/` 참고 |
| `css/index.css`, `css/jc-picker.css` | index.html 스타일 (전체 페이지 / 맛집 뽑기 위젯 전용) |
| `js/site.js` | index.html 공통 스크립트: 테마 토글·내비 스크롤·검색창·위젯 열기닫기·날씨·홈 통계 |
| `css/tape.css` | 카세트테이프·모토로라 삐삐·공중전화 부품 (홈·칼럼 목록·방명록 전용). DSEG7·Galmuri11 글꼴 포함 |
| `js/tape.js` | 홈 삐삐 액정·▶ 버튼·테이프 카운터를 `column.html` 첫 `article.col-item`(최신 칼럼)에 맞춤 |
| `js/jc-picker.js` | index.html 맛집 뽑기 로직 |
| `js/site-drawer.js`, `css/site-drawer.css` | 「전체 목차」 서랍과 서브페이지 헤더 배치(폭 1120px·높이 54px, 900px 이하 메뉴 숨김). 홈과 `.site-header` 페이지 96곳 공통이고 목록은 js 위쪽 `ROWS` 한 곳에서만 고친다. `.site-header`가 없는 페이지는 `js/page-nav.js`가 두 파일을 불러와 왼쪽 아래 버튼 옆에 「전체 목차」를 만든다. 새 `.site-header` 페이지에는 두 파일을 같이 연결한다 (`build_guides.py`·`build_practice.py`는 템플릿에 포함) |
| `js/nav-glass.js`, `js/vendor/liquid-glass-container.js` | 홈 주 메뉴 유리 패널(liquid-glass-js Container + html2canvas-pro). WebGL2 없음·동작/투명도 줄이기·대비 높이기·캡처 실패 시 반투명 배경 |
| `js/page-nav.js` | 홈을 뺀 모든 페이지 왼쪽 아래에 「← 뒤로」「⌂ 홈」 버튼(모바일은 하단 탭바 위). 공통 헤더가 없는 페이지에는 「전체 목차」도 함께. `motion.js` 끝에서 불러오므로 motion.js가 연결된 페이지는 따로 할 일이 없고, motion.js가 없는 새 페이지에는 `<script src="/js/page-nav.js" defer></script>`를 넣는다. 뒤로는 사이트 안에서 왔으면 브라우저 뒤로, 바로 들어왔으면 상위 목록(columns→column.html 등) |
| `js/motion.js` | 사이트 공통 모션 (Motion 13.4.6): ① 첫 화면 아래 카드·섹션 스크롤 등장 ② 탭·필터·펼침으로 새로 나타난 요소 등장 ③ `columns/`·`guides/` 읽기 진행 막대. 모든 페이지 `</body>` 앞에 `<script src="https://cdn.jsdelivr.net/npm/motion@13.4.6/dist/motion.js" defer></script>` + `<script src="/js/motion.js" defer></script>` 두 줄 필요. '동작 줄이기' 설정·CDN 실패 시 숨김 없음 |
| `.claude/skills/motion/`, `.claude/agents/motion-reviewer.md`, `.mcp.json` | Motion AI Kit(`npx motion-ai`, 14.1.0) 프로젝트 설치본. 애니메이션 작업 시 `/motion` 스킬의 `best-practices/` 규칙을 따름 (transform·opacity만, easeOut, overshoot 없음, `transition: all` 금지) |
| `about.html` | 소개 페이지 |
| `research.html` | 연구·논문 포트폴리오 |
| `column.html` | 칼럼 목록. 카드마다 `/columns/{슬러그}.html`로 링크. 직접 수정하는 정본 파일 (더 이상 자동 생성 안 됨) |
| `💬 AI가이드.md` | AI 가이드 원본. `---` 구분자, `## 제목 \| YYYY-MM-DD \| 태그` 헤더 + `slug`/`repo`/`minutes`/`steps`/`sections`/`excerpt` 필드 |
| `build_guides.py` | `guides.html`과 `guides/*.html` 생성. 코드블록·표·복사 프롬프트를 지원. 가이드 추가 후 수동 실행 |
| `guides.html` | AI 가이드 목록 |
| `guides/` | 개별 가이드 페이지 (`/guides/claude-and-markitdown.html` 형식) |
| `css/guides.css` | 가이드 목록·상세 스타일 |
| `ai_practice.json` | AI 실무 가이드 원본 데이터 (편당 slug·date·cat·icon·title·summary·when·steps·prompt·cautions·takeaway). 분류는 기초·업무·연구·코딩·자동화, 날짜·슬러그 중복 불가 |
| `build_practice.py` | `ai_practice.json` → `practice.html`(목록, 분류 탭) + `practice/{슬러그}.html` 생성. 데이터 수정 후 수동 실행 (`--check`로 검증만 가능). 주간 GitHub 도구 시리즈(`guides/`)와 별개 |
| `practice.html`, `practice/`, `css/practice.css` | AI 실무 가이드 목록·상세 (생성물 — 직접 고치지 말고 JSON 수정 후 재생성). 상세는 '이럴 때·핵심·꼭 지킬 것' 세 칸 요약 → 단계 → 복사 프롬프트 → 함께 챙길 것 순서 |
| `vibe_course.json`, `build_vibe.py`, `vibe.html`, `vibe/`, `css/vibe.css`, `js/vibe.js` | 바이브 코딩 단계별 과정(Lv.3~6 12편) + 업무 자동화 도구 상자(`level: "T"`, 10편: 파이썬·터미널·정규식·JSON/CSV·pandas·문서·requests·Playwright·SQLite·JS). 레슨마다 개념·나쁜/좋은 요청·실습·요점 카드 6장(모두 「안다」면 통과, localStorage `vibe-cleared`·`vibe-known`)·튜터 프롬프트, 도구 레슨은 `snippet`(자주 쓰는 코드) 추가. JSON 수정 후 `python3 build_vibe.py` |
| `game.html`, `css/game.css`, `js/game.js`, `tests/game.check.js` | 블록 퍼즐 게임 「블록 카세트」(8×8, 줄 지우기·콤보·올 클리어·기록은 localStorage). 이어서 작업할 때 `docs/game/checklist.md`·`context-notes.md`부터 읽는다. 고친 뒤 `node tests/game.check.js` |
| `schedule.html`, `css/schedule.css`, `js/schedule.js`, `scripts/naver_sync.py`, `.github/workflows/naver-sync.yml`, `widgets/schedule.widget/` | 일정관리 탭. 구글 캘린더 API로 달력(방문자는 「공개」 캘린더, 본인은 구글 로그인 후 전체·일정 추가). 네이버는 CalDAV로 30분마다 구글 「네이버」 캘린더에 복사(GitHub Actions·Secrets). 맥 바탕화면 위젯은 Übersicht+icalBuddy. 설정은 `docs/schedule/setup.md`, 이어서 작업할 때 `docs/schedule/checklist.md`·`context-notes.md`. 검사 `python3 tests/naver_sync_check.py`·`node tests/schedule_widget.check.js` |
| `private.html`, `members.html`, `js/private.js`, `js/members.js`, `css/private.css`, `scripts/private_upload.py` | 회원 전용 페이지(연우·원우·시의회 분석). 구글 가입 → 운영자 승인(members.html) → Supabase 비공개 저장소(bucket private)에서 페이지를 받아 띄움. 페이지는 `python3 scripts/private_upload.py 슬러그`로 올리고 공개 저장소에는 넣지 않는다. 설정 `docs/private/setup.md`·`setup.sql`, 이어서 작업할 때 `docs/private/checklist.md`·`context-notes.md`. 검사 `python3 tests/private_bundle_check.py` |
| `badq.html` | 정영진의 나쁜질문 유튜브 최신 50편 요약 (jisikinside.html 구조 복사). `~/badq-auto/update.py`가 launchd `com.aipon.badq-update`로 7일마다 갱신·push하므로 직접 고치지 않는다 |
| `retire_notes.json`, `build_retire.py`, `retire.html` | 퇴직이후 탭. 기본정보(출생·임용 연월은 build_retire.py 위쪽 상수, 정년·연금 개시·소득 공백 자동 계산), 간단 계산(금액은 방문자 localStorage `retire-plan`에만), 자료 목록(retire_notes.json: date·tag·title·summary·url). 자료는 MCP `add_retire_note`로 추가. 개인 금액은 페이지·저장소에 넣지 않는다 |
| `tour.html` | 투어 기사 목록 |
| `whisky.html` | 위스키 가이드 목록 |
| `site_mcp.py` | 사이트 전용 MCP 서버(stdio, Claude Desktop에 `jc-site`로 등록). 도구: `site_status`·`list_columns`·`add_column`·`add_guide`·`publish`·`run_update`(지식인사이드 jisik·나쁜질문 badq·민선9기 lsc·의회 council 갱신을 백그라운드로 즉시 실행)·`update_log`·`add_retire_note`(퇴직이후 자료 추가). Claude Desktop과 Claude Code(user 범위)에 `jc-site`로 등록. 추가 도구는 빌드·커밋·push까지 바로 한다. 고친 뒤 `python3 site_mcp.py --selftest`로 검사 |
| `.claude/skills/site-column`·`site-guide`·`site-council` | 발행 스킬. 칼럼·AI 가이드는 초안 승인 후 `python3 site_mcp.py --add column\|guide 초안.json`으로 배포, 시의회는 외장 SSD 동기화 스크립트를 손으로 실행 |
| `templates/` | 반복되는 발행 흐름(위스키 리뷰, 칼럼, 신규 페이지)의 재사용 템플릿 + 체크리스트. 새 항목 추가 시 `templates/README.md`부터 확인 |

이 폴더가 곧 `ChoiJC79/ChoiJC79.github.io` 저장소다. `main`에 `git push`하면 GitHub Pages에 그대로 배포된다. `🚀 사이트에 올리기.bat`(publish.py)은 git을 쓸 수 없는 Windows 환경용 대체 수단이다. 아래 절차의 "bat 실행" 단계는 git push로 대신해도 된다.
새 공개 페이지·칼럼·가이드를 추가하면 `sitemap.xml`에도 `<url>` 항목을 넣는다.

---

## 디자인 시스템

```
카세트테이프·삐삐·공중전화 컨셉 (css/theme.css 토큰)
밤의 방(다크): --bg:#231c17  --surface:#2f2620  --border:#4a3d32
              --text:#efe4cf  --muted:#b3a28a  --accent:#f2a33a  --accent2:#f2cc4d  --accent3:#e2603f
낮의 방(라이트): --bg:#f4ecd8  --surface:#fbf6ea  --border:#d8c9a8
              --text:#2b2420  --muted:#716250  --accent:#a74a1a  --accent2:#885d10  --accent3:#2f5d8a
```

폰트: Noto Serif KR (제목) + Noto Sans KR (본문, weight:300)
손글씨 `--font-hand`(Nanum Pen Script)·`--font-soft`(Gaegu)는 테이프 부품(홈·칼럼 목록·방명록) 안에서만 쓴다. 삐삐 액정은 DSEG7·Galmuri11

---

## 글쓰기·문서 작성 기준

### 공통 원칙
- **결과물은 항상 완성형**으로. 초안·1차안 제출 금지. 바로 사용 가능한 수준으로 작성
- **"에스파냐"** 사용 (스페인 X)
- 불필요한 사족 없이 본론 중심으로 정리
- 상투적 표현("의의가 있다", "매우 중요하다" 등) 배제
- 문장이 끊기지 않고 흐름이 자연스럽게 이어지게
- **칼럼 말투**: 단정적 서술 지양. "~이다", "~한다" 대신 "~라고 생각한다", "~느껴진다", "~그럴 수 있다" 처럼 여지를 남기는 표현을 선호. 독자에게 결론을 강요하지 않고 함께 생각하는 어조 유지

### 카테고리별 톤 & 스타일

**에세이 (개인 서사·일상·여행·성찰)**
- 겸손하고 자상한 어조. 자랑이나 과시 없이 독자와 같은 눈높이에서
- 경험을 통해 배운 것을 조용히 나누는 방식. "나는 이랬다"보다 "그 경험이 이것을 가르쳐줬다"
- 따뜻하고 인간적인 문장. 어렵지 않게, 하지만 가볍지 않게
- 결말은 열린 여운으로. 교훈을 강요하지 않고 독자가 스스로 느끼게

**행정·정책 (업무 분석·제도·칼럼)**
- 진중하고 신뢰감 있는 어조. 현장 경험에서 나오는 무게감
- 문제 제기보다 구조 분석 중심. "이것이 문제다"보다 "이 구조가 이렇게 작동한다"
- 감정 없이 사실과 논리로 서술. 비판은 구체적 근거와 함께
- 논문 문장: 학술적, 바로 인용 가능한 수준
- 구조가 문제라는 말 대신 다른 말로 표현

**아이디어·제안 (정책 제안·도시경영·혁신)**
- 긍정적이고 미래지향적인 어조. 현재의 한계보다 가능성을 먼저 말함
- 불평·불만이 아닌 완성형 대안 제시. "문제가 있다"로 끝나지 않고 "이렇게 하면 된다"로
- 자원 배분 효율성, 지속가능성, 실행 가능한 Action Plan을 반드시 포함
- 도시경영학적 관점: 한정된 자원의 효율적 배분 → 지속가능한 성장 → 구체적 실행 3단계
- 희망을 주되 근거 없는 낙관은 지양. 현실적이지만 비전이 있게

---

## 칼럼 추가 방법

1. `💬 칼럼·기고.md` 끝에 아래 형식으로 추가:

```markdown
## 칼럼 제목 | YYYY-MM-DD | 태그1·태그2

본문...

---
```

2. `column.html`의 idx-list(`<li class="idx-row" ... data-tag="...">`)와 카드 목록(`<article class="col-item" ...>`)에 새 항목을 슬러그·사진 경로와 함께 추가
3. `python build_columns.py` 실행 → `columns/{슬러그}.html` 생성 (`--check`로 매칭 여부 미리 확인 가능)
4. `🚀 사이트에 올리기.bat` 실행 → `column.html` + `columns/*.html` + `img/` 사진이 함께 업로드됨

태그는 `·`로 구분. 예: `지방세·행정연구`, `건축·여행·에스파냐`

---

## AI 가이드 추가 방법 (매주 1편)

형식은 [lazyowen 가이드](https://lazyowen.com/guides/claude-and-n8n)를 따른다. 행정 칼럼(`column.html`)과 섞지 않는다.

1. [GitHub Trending this week](https://github.com/trending?since=weekly)에서 도구 하나를 고른다. `💬 AI가이드.md`에 이미 있는 `repo:`는 건너뛴다. 클로드와 짝지을 수 있고, 초보가 따라 할 명령이 있는 것을 고른다.
2. 초안을 채팅창에 먼저 보여 운영자 확인을 받는다. 본문에는 복사 프롬프트, Quick Start(저장소·한 줄 정의·스타 수·라이선스·환경·비용), STEP, 자주 막히는 곳, 솔직히 한계, 공식 자료가 들어가야 한다. 숫자는 README·PyPI·트렌드 페이지에서 확인한 날짜를 밝힌다.
3. 승인 후 `💬 AI가이드.md` 끝에 아래 형식으로 추가한다.

```markdown
## 제목 | YYYY-MM-DD | 태그1·태그2
slug: claude-and-도구이름
repo: owner/repo
minutes: 14
steps: 5
sections: 8
excerpt: 한 줄 요약

본문...

---
```

4. `python3 build_guides.py` 실행 (`--check`로 파싱만 확인 가능)
5. `🚀 사이트에 올리기.bat` 실행

트리거 문구는 "이번 주 AI 가이드"이다. 로컬 세션이 일주일 동안 열려 있지 않으므로 타이머 루프는 쓰지 않는다.

---

## 자주 쓰는 작업 패턴

**새 칼럼 발행**
1. 칼럼 초안 작성 → **채팅창에 먼저 출력해 운영자 확인 요청**
2. 수정·승인 완료 후에만 `💬 칼럼·기고.md`에 추가
3. null 바이트 오염 여부 확인 (`raw.replace(b'\x00', b'')`)
4. `🚀 사이트에 올리기.bat` 실행

**새 HTML 페이지 추가**
1. 기존 `tour.html` 또는 `whisky.html` 패턴 참고
2. OG 메타태그 반드시 포함 (`og:title`, `og:description`, `og:type`, `og:url`)
3. `publish.py`의 `main()` 함수에 `push_local()` 호출 추가

**publish.py 수정 시 주의사항**
- 수정 후 반드시 `ast.parse()` 또는 `py_compile`로 문법 검사
- 한글이 포함된 문자열 Edit 시 인코딩 잘림 발생 가능 → bash Python 스크립트로 대체
- `str.replace()`는 매칭 실패 시 오류 없이 무시 → 체크리스트로 반드시 검증

---

## 오류 대응 요령

| 증상 | 원인 | 해결 |
|------|------|------|
| `IndentationError: expected an indented block` | 파일 중간 잘림 | 잘린 위치부터 bash 스크립트로 재작성 |
| `UnicodeDecodeError: unexpected end of data` | UTF-8 멀티바이트 경계 잘림 | 바이너리로 읽어 잘린 위치 확인 후 복원 |
| 마크다운 파싱 실패 | null 바이트 오염 | `raw.replace(b'\x00', b'')` 후 재저장 |
| GitHub API 403 | 샌드박스 네트워크 차단 | BAT 파일로만 배포 |

---

## 운영자 맥락 (Claude가 참고할 배경)

- 지방행정 20년 경력, 등록면허세·납세지 불일치·지방세 역외 유출 연구
- 도시경영학 박사과정, 논문 제목: "등록면허세 납세지 불일치가 지방세 세원 역외 유출에 미치는 영향"
- 관심 분야: 지방세, GIS·공간분석, 업무자동화, 바이크투어, 위스키, 글쓰기
- 연락처: 7979@korea.kr
