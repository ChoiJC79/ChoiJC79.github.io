// 나의 AI 기록 아카이브 데이터(써 온 AI·완성작·멈춘 실험)와 탭·해시·분야 필터·검색 렌더링 스크립트
(function () {
  var STACK = [
    {
      id: 'claude-code-orca',
      period: '2026.07 – 현재',
      cat: '주력 정착',
      badge: 'core',
      title: 'Claude Code + Orca 멀티 에이전트 환경',
      summary: '기능 구현과 리팩터링, launchd 무인 자동화 스크립트의 주력 실행기입니다. 여러 프로젝트를 동시에 열어 두는 Orca 워크스페이스와 결합해 쓰고 있으며, 예약 작업에서 OAuth 세션이 끊기지 않도록 활성 프로필 경로를 스스로 찾아가는 구조(claude_env)로 정착했습니다.',
      detail: '<strong>연결 구성</strong> · claude CLI 비대화형 파이프라인(-p), 프로젝트별 CLAUDE.md 작업 규율, 계획·체크리스트·맥락 노트 3종 산출물 규칙, launchd 정기 실행 6종',
      tools: ['Claude Code', 'Orca.app', 'Sonnet / Opus', 'launchd']
    },
    {
      id: 'antigravity-agy',
      period: '2026.08 – 현재',
      cat: '주력 정착',
      badge: 'core',
      title: 'AGY (Google Antigravity Desktop & CLI)',
      summary: '360여 개 세션을 운영하며 클로드가 만든 코드·통계·문서를 독립된 눈으로 다시 점검하는 교차 검수자이자 병렬 리서처로 자리 잡았습니다. 파일 수정 없이 읽기 전용으로 통계 오류나 보안 허점을 짚어 내고, 멀티모달 이미지·영상 프레임 검수와 대규모 웹 조사에서 강점을 발휘합니다.',
      detail: '<strong>실제 맡긴 일</strong> · 박사논문 로짓·K-means 계량 검수 및 도표 9장 흑백 인쇄 가독성 점검, HWPX XML 구조 검증, 로컬 현황판 3차 보안·UX 감사, 공공 AI 챌린지 모의 심사, 고1 학평 6과목 출제 전수 조사, TED·시의회 회의록 배치 추론, 시안 이미지 생성',
      tools: ['Antigravity.app', 'agy CLI', 'hwpforge / pptx / fli MCP', '멀티모달 검수']
    },
    {
      id: 'claude-desktop',
      period: '2026.07 – 현재',
      cat: '주력 정착',
      badge: 'core',
      title: '클로드 데스크탑 (전용 MCP · 확장 · Cowork · 설치형 앱)',
      summary: '일상 행정 문서를 읽고 홈페이지 글을 즉시 발행하는 대화형 창구입니다. 채팅창에서 칼럼이나 가이드를 승인하면 전용 MCP 서버가 빌드부터 GitHub 배포까지 한 번에 끝내고, 한글(HWP·HWPX) 공문서를 별도 변환 없이 바로 읽고 다듬습니다.',
      detail: '<strong>설치 내역</strong> · MCP 4종(jc-site 홈페이지 발행·갱신, hwp·hwpforge·kordoc 한글 문서 처리) · 공식 확장 3종(Filesystem, Chrome Control, PowerPoint 자동화) · Cowork 로컬 세션 120회 · Artifact 설치형 앱 2종(건설업 등록기준·진로 준비 기록장)',
      tools: ['Claude.app', 'jc-site MCP', 'hwp / hwpforge / kordoc', 'Cowork']
    },
    {
      id: 'aside-browser',
      period: '2026.09 – 현재',
      cat: '주력 정착',
      badge: 'core',
      title: 'Aside 로그인 유지형 AI 브라우저',
      summary: '본인 계정이 로그인된 브라우저 세션을 그대로 쓰면서 백그라운드 탭과 Playwright REPL로 웹을 제어합니다. 기존 Chrome 확장 연결 방식이 겪던 화면 점유와 인증 만료 문제를 해결해 주간 SNS 시정 노트 수집의 기본 브라우저로 전환했습니다.',
      detail: '<strong>활용 방식</strong> · aside mcp 백그라운드 탭(openTab → 본문 펼침·수집 → closeTab), 작업 중인 화면 포커스를 빼앗지 않는 무인 수집',
      tools: ['Aside.app', 'aside CLI', 'aside mcp', 'Playwright REPL']
    },
    {
      id: 'korean-gov-doc-chain',
      period: '2026.09 – 현재',
      cat: '주력 정착',
      badge: 'core',
      title: '한글(HWP·HWPX) & 공공문서 작성·윤문 스킬 체인',
      summary: '공공 행정에서 가장 큰 병목인 한글 문서(.hwp·.hwpx)와 공문서 특유의 개조식 문체를 다루는 도구 묶음입니다. 문서를 통째로 갈아엎지 않고 원문과 수정안을 나란히 제시하며 번역투와 AI 상투어를 걷어냅니다.',
      detail: '<strong>도구 조합</strong> · kordoc(HWP·PDF 마크다운 변환), hwpforge(HWPX 구조 편집·도표 자동 삽입), gov-docs-core(계획·현황·방침 보고서 및 보도자료·의전 서열·AI투 윤문), MarkItDown',
      tools: ['gov-docs-core', 'kordoc', 'hwpforge', 'MarkItDown'],
      link: '/guides/claude-and-kordoc.html',
      linkLabel: '관련 가이드 보기'
    },
    {
      id: 'craft-anti-slop',
      period: '2026.09 – 현재',
      cat: '주력 정착',
      badge: 'core',
      title: '웹 디자인 & 한국어 문장 품질 통제 스킬',
      summary: 'AI가 관성적으로 만드는 보라색 그라데이션, 획일적인 둥근 카드, 영문 대문자 라벨, "의의가 있다" 같은 상투적 문장을 막기 위해 전역 스킬과 커밋 전 검사 규칙으로 고정한 품질 장치입니다.',
      detail: '<strong>적용 스킬</strong> · frontend-design · impeccable · web-design-guidelines · apple-design · korean-web-typography · humanizer · unslop',
      tools: ['frontend-design', 'impeccable', 'humanizer', 'unslop'],
      link: '/guides/claude-and-impeccable.html',
      linkLabel: '관련 가이드 보기'
    },
    {
      id: 'voicebox-tts',
      period: '2026.10 – 현재',
      cat: '보조 활용',
      badge: 'aux',
      title: 'Voicebox 로컬 음성 복제·내레이션 합성',
      summary: '외부 유료 구독 없이 맥 로컬에서 본인 목소리 프로필을 학습해 한국어 내레이션을 합성합니다. 박사논문 5분 일반인 해설 영상과 가족 연말 인사 동영상의 음성 트랙을 모두 이 도구로 만들었습니다.',
      detail: '<strong>장점</strong> · 클라우드에 음성 원본을 올리지 않고 말속도·호흡을 세밀하게 조절해 FFmpeg·코드 렌더링 화면과 정확히 맞물림',
      tools: ['Voicebox.app', 'FFmpeg', '로컬 음성 프로필']
    },
    {
      id: 'notebooklm-graphify',
      period: '2026.08 – 2026.11',
      cat: '보조 활용',
      badge: 'aux',
      title: 'NotebookLM CLI/MCP & Graphify 지식 그래프',
      summary: '방대한 논문 참고문헌과 행정 보고서를 묶어 출처 근거가 달린 요약을 뽑고(nlm), 코드 저장소와 옵시디언 노트의 연결 구조를 그래프(graphify)로 시각화할 때 활용했습니다.',
      detail: '<strong>산출물</strong> · 업무보고 시스템 홍보 리플릿 초안, 개인 위키·계약 분석 구조 그래프 추출',
      tools: ['nlm', 'notebooklm-mcp', 'graphify', 'Obsidian']
    },
    {
      id: 'domain-mcps',
      period: '2026.08 – 2026.12',
      cat: '보조 활용',
      badge: 'aux',
      title: '목적별 도메인 MCP (항공권 fli · 특허 kipris · PPTX)',
      summary: '필요한 작업마다 전용 MCP를 붙여 에이전트의 손발을 넓혔습니다. 구글 플라이츠 실시간 항공권 탐색(fli), 민원 AI 특허 출원 전 선행특허 검색(mcp-kipris), 발표자료 슬라이드 구조 편집(pptx)에 각각 썼습니다.',
      detail: '<strong>운영 원칙</strong> · 상시 켜 두면 컨텍스트만 차지하므로 평소에는 최소 MCP만 유지하고 작업 성격에 맞춰 선별 연결',
      tools: ['fli-mcp', 'mcp-kipris', 'pptx-mcp', 'eldo']
    },
    {
      id: 'local-llm-mlx',
      period: '2026.08 – 2026.12',
      cat: '보조 활용',
      badge: 'aux',
      title: '로컬 LLM 추론 실험 (Ollama · MLX · Gemma 3 · Qwen)',
      summary: '민감한 민원 텍스트처럼 외부 API 전송이 조심스러운 공공 데이터를 로컬에서만 처리할 수 있는지 검증하기 위해 애플 실리콘(MLX·Ollama) 위에 경량 모델을 올려 시험했습니다.',
      detail: '<strong>검증 결과</strong> · 민원 유형 분류·마스킹 보조에는 Gemma 3 로컬 모델이 충분히 작동함을 확인해 공공 AI 챌린지 프로토타입에 반영',
      tools: ['Ollama', 'Apple MLX', 'Gemma 3', 'Qwen / ccmlx']
    },
    {
      id: 'cursor-codex',
      period: '2026.07 – 2026.10',
      cat: '탐색 후 전환',
      badge: 'past',
      title: 'Cursor 에이전트 & OpenAI Codex CLI',
      summary: '초기에는 Cursor에 Superpowers·Hindsight·AgentSkills를 얹어 브레인스토밍 규칙을 시험하고 Codex CLI로 Cowork 작업 이관을 테스트했습니다. 이후 터미널 자율성과 긴 문맥 유지가 나은 Claude Code + AGY 조합으로 주력을 모았습니다.',
      detail: '<strong>남긴 자산</strong> · 당시 정립한 "코드부터 고치지 않고 계획·체크리스트부터 세운다"는 규칙은 현재 CLAUDE.md에 그대로 계승',
      tools: ['Cursor', 'cursor-agent', 'codex CLI', 'Superpowers'],
      link: '/guides/claude-and-superpowers.html',
      linkLabel: '당시 기록 보기'
    },
    {
      id: 'resident-daemons',
      period: '2026.09 – 2026.11',
      cat: '탐색 후 전환',
      badge: 'past',
      title: '상주형 자율 게이트웨이 & 원격 봇 (Hermes · OpenClaw · GrokBot)',
      summary: '자체 칸반 보드와 크론을 품은 Nous Research의 Hermes, OpenClaw 상주 데몬, 스마트폰에서 조달 주문을 점검하는 GrokBot, OpenClaude·Muse 등을 두루 설치해 시험했습니다.',
      detail: '<strong>전환 이유</strong> · 무거운 상주 게이트웨이 여러 개를 항상 띄워 두는 것보다 macOS 기본 launchd가 정해진 시각에 가벼운 Python 스크립트만 깨우는 편이 훨씬 투명하고 고장이 적었음',
      tools: ['Hermes Agent', 'OpenClaw', 'GrokBot', 'OpenClaude']
    }
  ];

  var DONE = [
    {
      id: 'workreport-system',
      period: '2026.08 – 2026.12',
      cat: '행정·공공',
      title: '업무보고 자동취합 시스템 (저작권 등록 완료)',
      summary: '부서마다 한글·메일로 따로 모으던 주간·월중·반기 업무보고를 한 화면에서 입력·결재(담당→팀장→과장→국장)·자동 취합하는 웹 시스템입니다. 위변조 방지 감사 로그와 회의 지시사항 추적까지 구현해 한국저작권위원회 등록을 마쳤고, 축적된 과거 보고서 24,735건은 제천형 AI 1호 과제 기획의 밑자료가 되었습니다.',
      tools: ['Claude Code', 'AGY 코드·보안 검수', 'KRDS Pretendard GOV'],
      link: '/workreport.html',
      linkLabel: '소개 및 체험판 열기'
    },
    {
      id: 'jecheon-council',
      period: '2026.11 – 현재',
      cat: '행정·공공',
      title: '제10대 제천시의회 의정분석 & 일일 자동 동기화',
      summary: '본회의·상임위·행정사무감사 유튜브 영상과 자막을 매일 자동 수집해 행정 고유명사 오탈자를 문맥으로 바로잡고, 발언 타임스탬프 즉시 재생·질의 이면의 행간·부서별 쟁점·3D 관계망으로 시각화해 배포합니다.',
      tools: ['AGY 문맥 분석', 'Claude Code', 'yt-dlp', 'launchd 일일 동기화'],
      link: '/council.html',
      linkLabel: '시의회 분석 열기'
    },
    {
      id: 'minseon9-tracker',
      period: '2026.11 – 현재',
      cat: '행정·공공',
      title: '민선9기 시정 노트 · 공약백서 · 7개년 예산 연속성 분석',
      summary: '시장 SNS 게시글을 매주 Aside 브라우저로 자동 확인해 공약 추적표와 시정 타임라인을 갱신하고, 인수위 56개 공약백서 융합 뷰어 및 2021~2027 당초예산 7개년 추이 대시보드를 한 흐름으로 엮었습니다.',
      tools: ['Claude Sonnet', 'Aside MCP', 'Chart.js', 'launchd 주간 갱신'],
      link: '/minseon9.html',
      linkLabel: '민선9기 노트 열기'
    },
    {
      id: 'minwon-ai-challenge',
      period: '2026.08 – 2026.11',
      cat: '행정·공공',
      title: '2026 공공 AI 대전환 챌린지 출품 · 민원 CASE 플랫폼 & 특허 명세서 2종',
      summary: '비정형 민원의 개인정보 자동 마스킹, 5차원 유사·반복민원 탐지, 기관 사무분장 기반 담당부서 추천을 수행하는 프로토타입입니다. 로컬 LLM(Gemma 3) 연동과 AGY 모의 심사·지도 UI 회귀 검수를 거쳐 출품작과 특허 출원용 명세서 2건을 완성했습니다.',
      tools: ['Python', 'Gemma 3 로컬 추론', 'AGY 심사·회귀검수', 'mcp-kipris']
    },
    {
      id: 'admin-boundary-ai',
      period: '2026.10 – 2026.12',
      cat: '행정·공공',
      title: '제천시 동지역 행정구역 재편 공간 AI 데이터 분석',
      summary: '하천·철도·간선도로 같은 물리적 장벽을 인식하는 공간 분석과 주민 생활권 데이터를 결합해 동지역 행정구역 경계 재편안을 도출하고, 공모전 제출용 데이터분석 본보고서와 요약서(HWPX)까지 완성했습니다.',
      tools: ['AGY 파이프라인 설계', 'Claude Opus 자문', '공간 데이터 분석', 'HWPX']
    },
    {
      id: 'civic-web-tools',
      period: '2026.10 – 2026.12',
      cat: '행정·공공',
      title: '현장 실무 즉시 조회·편집 웹 도구 5종',
      summary: '클로드 데스크탑 Artifact 설치형 앱에서 출발해 누구나 브라우저에서 바로 쓰도록 정적 웹으로 다듬은 도구들입니다. 건설업 등록기준·기술자 자격 양방향 찾기, 제천시 업무별 담당부서 찾기, A4 3단 리플릿 제작기, 하루 한 장 업무노트, 퇴직이후 연금·소득공백 계산기를 운영합니다.',
      tools: ['Claude Desktop Artifact', 'Vanilla JS', '브라우저 로컬 저장'],
      link: '/construction_registration.html',
      linkLabel: '건설업 등록기준 열기'
    },
    {
      id: 'phd-thesis-pipeline',
      period: '2026.08 – 현재',
      cat: '학술연구',
      title: '박사학위논문 통계·HWPX 자동 조판 & 주간 교차검토 파이프라인',
      summary: '등록면허세 과세자료 140만 건의 납세지-사업장 불일치(33%)를 분석한 로짓·K-means 모델과 도표 28개를 한글(HWPX) 본문에 자동 삽입하는 파이프라인입니다. 매주 금요일 심사 일정 단계에 맞춰 Claude가 보강 보고서를 쓰고 AGY가 핵심 추천을 교차 검증합니다.',
      tools: ['Python 통계 모델', 'HWPX XML 조판', 'Claude + AGY 주간 검수'],
      link: '/research.html',
      linkLabel: '연구 포트폴리오 열기'
    },
    {
      id: 'thesis-explainer-video',
      period: '2026.12',
      cat: '학술연구',
      title: '일반인용 박사논문 5분 해설 영상 (코드 연출 + 내 목소리 합성)',
      summary: '어려운 지방세 납세지 불일치 문제를 일반 시민도 귀로 듣고 이해할 수 있도록 대본을 다듬고, 코드로 그린 차트 장면 위에 Voicebox 본인 복제 음성을 입혔습니다. AGY로 대본 청취 난이도와 장면별 12컷 글자 잘림·수치 일치 검수를 거쳐 완성했습니다.',
      tools: ['Playwright 화면 렌더링', 'Voicebox 음성 복제', 'FFmpeg', 'AGY 시각 검수']
    },
    {
      id: 'youtube-5ch-curation',
      period: '2026.11 – 현재',
      cat: '무인 큐레이션',
      title: '유튜브 5개 채널 심층 요약 & 3D 맥락 그래프 자동 발행',
      summary: '지식인사이드(3일 주기), 정영진의 나쁜질문, 머니인사이드, TED, Big Think(7일 주기) 최신 영상을 자동 수집해 자막 오탈자 교정, 3단 브리핑·핵심 지표·지방행정 시사점 정리, 3D 옵시디언 연결 그래프 갱신과 GitHub 배포까지 무인으로 돌아갑니다.',
      tools: ['Claude Sonnet', 'AGY (TED·Big Think)', 'yt-dlp', '3D Canvas 그래프'],
      link: '/jisikinside.html',
      linkLabel: '지식 노트 열기'
    },
    {
      id: 'personal-site-mcp',
      period: '2026.09 – 현재',
      cat: '무인 큐레이션',
      title: '1979 라운지 개인 홈페이지 & 전용 발행 MCP 서버 (jc-site)',
      summary: '서재 조감도와 카세트·턴테이블 감성을 담은 개인 기록 사이트와, 클로드 데스크탑 대화만으로 칼럼·AI 가이드·퇴직 자료 추가부터 사이트맵 갱신·자동 작업 즉시 실행·배포까지 처리하는 전용 MCP 서버(site_mcp.py)입니다.',
      tools: ['GitHub Pages', 'FastMCP (jc-site)', 'GitHub Actions', 'Motion'],
      link: '/',
      linkLabel: '홈 화면 보기'
    },
    {
      id: 'ai-guides-vibe-course',
      period: '2026.09 – 현재',
      cat: '무인 큐레이션',
      title: '주간 AI 오픈소스 가이드(17편) · 실무 프롬프트(20편) · 바이브 코딩 과정(22편)',
      summary: '직접 설치해 시험한 GitHub 오픈소스 가이드 17편, 행정·연구 현장에서 바로 복사해 쓰는 실무 프롬프트 20선, 비개발자 공무원이 단계별로 개념 카드를 넘기며 익히는 바이브 코딩·자동화 도구 상자 22레슨을 구축했습니다.',
      tools: ['build_guides.py', 'build_practice.py', 'build_vibe.py'],
      link: '/vibe.html',
      linkLabel: '바이브 코딩 과정 열기'
    },
    {
      id: 'calendar-sync-widget',
      period: '2026.12 – 현재',
      cat: '가족·일상',
      title: '구글·네이버 CalDAV 일정 통합 탭 & 맥 바탕화면 위젯',
      summary: '네이버 캘린더 일정을 GitHub Actions가 30분마다 구글 캘린더로 동기화하고, 홈페이지 일정 탭(공개 일정 열람·본인 로그인 시 일정 추가)과 맥 바탕화면 Übersicht 위젯에서 동시에 보여 줍니다.',
      tools: ['Google Calendar API', 'CalDAV', 'GitHub Actions', 'Übersicht'],
      link: '/schedule.html',
      linkLabel: '일정 탭 열기'
    },
    {
      id: 'local-second-brain-hub',
      period: '2026.11 – 현재',
      cat: '가족·일상',
      title: '로컬 세컨드 브레인 3D 현황판 (127.0.0.1:7690)',
      summary: '개인 옵시디언 위키와 작업 폴더 1,600여 개 파일을 피보나치 구체 3D 그래프로 띄우고 제천 날씨·지역 뉴스·일정과 Claude/Gemini 실시간 스트리밍 대화창을 한 화면에 담은 개인용 대시보드입니다. AGY 3차 보안 검수를 거쳐 맥 로그인 시 자동 기동됩니다.',
      tools: ['Python SSE 서버', '3D 구체 그래프', 'Claude / Gemini 스트리밍', 'AGY 보안 감사']
    },
    {
      id: 'family-app-and-private',
      period: '2026.08 – 2026.12',
      cat: '가족·일상',
      title: '가족 전용 앱 「도란도란」 v1.0 & 홈페이지 회원 전용 공간',
      summary: '가족 일정·약속·작성자 본인만 읽는 비밀일기를 갖춘 가족 전용 웹·모바일 앱(Supabase RLS·스모크 테스트 완비)과, 구글 로그인 후 운영자 승인을 받은 가족·지인만 비공개 문서를 여는 홈페이지 회원 공간입니다.',
      tools: ['Supabase Auth / RLS', 'Capacitor', 'AGY · Claude 협업'],
      link: '/private.html',
      linkLabel: '회원 공간 열기'
    },
    {
      id: 'father-story-and-video',
      period: '2026.11 – 2026.12',
      cat: '가족·일상',
      title: '아버지 자서전 문답 웹앱 & 연말 내 목소리 가족 영상',
      summary: '생애 질문에 답을 남기면 구글 시트로 자동 정리되는 아버지 자서전 PWA와, 가족 사진 위에 Voicebox로 합성한 본인 목소리 편지를 얹어 카카오톡 공유용으로 렌더링한 연말연시 인사 영상입니다.',
      tools: ['PWA', 'Google Apps Script', 'Voicebox', 'AGY 영상 플랜·편집']
    },
    {
      id: 'student-roadmap-compass',
      period: '2026.11 – 2026.12',
      cat: '가족·일상',
      title: '2028 대입·고1 학평 6과목 출제 분석 시리즈 & 진로 나침반',
      summary: '2022 개정 교육과정 고1 교과서 6종 공식 목차와 최근 4개년 3월 학력평가 문항·성취기준을 AGY 병렬 리서치로 전수 조사해 학습 로드맵·출제지도를 만들고, 청소년 학과 탐색용 진로 나침반을 공개했습니다.',
      tools: ['AGY 병렬 웹 리서치', 'Claude 구조화', '진로 탐색 인터랙티브'],
      link: '/career-compass.html',
      linkLabel: '진로 나침반 열기'
    },
    {
      id: 'b2g-order-quotelens',
      period: '2026.09 – 2026.12',
      cat: '조달·자동화',
      title: '공공 조달(B2G) 주문·납품 관리 및 견적 데이터 검증 시스템',
      summary: '수요기관 발주부터 시안 검수·납품 서류까지 다루는 공급자·수요자 웹앱과 과거 단가·원가표 실자료를 검증하는 분석 파이프라인입니다. 멀티 에이전트 병렬 구현 뒤 단위 테스트 111개 통과와 AGY 종합 보안성 검토까지 마쳤습니다.',
      tools: ['단일 HTML SPA', 'Supabase Edge Functions', 'Python 111 테스트', 'AGY 보안 검토']
    }
  ];

  var PAUSED = [
    {
      id: 'esubmit-mvp',
      period: '2026.09 – 2026.10',
      cat: '행정 프로토타입',
      title: '관공서 공사·용역 서류 전자제출 프로그램 (E-submit)',
      summary: '착공·준공·청구 등 계약 상대방이 내는 공사·용역 서류를 담당자별 전용 링크 하나로 받아 누락을 막고 열람 여부를 투명하게 보여 주는 웹 프로그램입니다.',
      progress: '관리자 창구 생성, 토큰 링크 무로그인 제출·접수증 발급, 담당자 열람일시 조회, 접수확인·보완요청(사유 필수)·검토완료 감사이력, 기간별 통계 화면까지 1단계 MVP 로컬 E2E 검증을 모두 끝냈습니다.',
      reason: '체크리스트의 마지막 한 칸인 실제 청사 서버 환경(방화벽 포트·HTTPS 인증서·내부 스토리지 연동) 실배포 테스트 단계 앞에서 대기 중입니다.',
      next: '내부망 직접 개방이 까다로우면 외부 암호화 임시 접수함에서 담당자가 일괄 반입하는 구조로 경계를 단순화해 1개 팀 시범 운영부터 시작할 수 있습니다.',
      tools: ['Node.js', 'Express', 'SQLite', '전자정부법·민원처리법 검토']
    },
    {
      id: 'bulky-waste-system',
      period: '2026.09 – 2026.10',
      cat: '행정 프로토타입',
      title: '제천시 대형폐기물 지도 접수·수거 배정 시스템 (웹 & 모바일 앱)',
      summary: '시민이 지도를 찍어 배출 위치를 신고하고, 담당 직원이 수거구역과 차량에 바로 배정하는 대형폐기물 관리 프로토타입입니다.',
      progress: 'Leaflet 오픈스트리트맵 핀 신고·직원 수거구역 동기화 웹 v1.0(무상 폐가전 안내 분기·공공 포털 녹색 톤 UI), Supabase·Vercel 전환 구조, Expo 기반 모바일 앱 초기 골격까지 만들었습니다.',
      reason: '제천시 조례 확정 수수료표 전수 대조, 주소→좌표 변환 API 이용약관 확정, 수수료 전자결제 연동 및 시민 외부망·행정 내부망 분리 협의가 필요해 프로토타입에서 멈췄습니다.',
      next: '시민 결제 기능을 먼저 빼고 전화·방문 접수분을 수거팀이 지도 위에서 배정·완료 처리하는 내부 현장판으로 좁히면 바로 시험할 수 있습니다.',
      tools: ['Leaflet 지도', 'Supabase / Vercel', 'Expo React Native', 'SQLite']
    },
    {
      id: 'lexdiff-legal-ai',
      period: '2026.10',
      cat: '행정 프로토타입',
      title: '공공 법령·자치법규 개정 비교 AI (LexDiff)',
      summary: '법령과 조례 개정 전후 조문을 비교하고 실무 영향도를 쉽게 풀어 주는 공공 Legal AI 웹 서비스 구상입니다.',
      progress: 'Next.js 16과 MCP SDK 기반 프로젝트 스캐폴딩, 법령 비교 화면 구조와 의존성 보안 패치까지 로컬에서 구성했습니다.',
      reason: '같은 시기 제천시의회 회의록 분석 시스템과 공공 AI 대전환 챌린지 출품 작업에 집중하면서 배포 전 로컬 단계에서 보류했습니다.',
      next: '범용 법령 서비스 대신 우리 시 자치법규 입법예고안의 신·구 조문 대조 한 가지 기능으로 좁혀 시의회 분석 탭과 연결하면 실용성이 커집니다.',
      tools: ['Next.js 16', 'TypeScript', 'MCP SDK', '국가법령정보 연동']
    },
    {
      id: 'stock-paper-trading',
      period: '2026.08 – 2026.11',
      cat: '금융·데이터',
      title: '국내·미국 주식 모의관찰(PAPER) & 시초가 갭 전략 시스템',
      summary: '국내·미국 장 사이클을 따라 복수 전략 신호를 관찰하고 9셀 매트릭스 대시보드로 성과를 기록하는 자동매매 연구 프로젝트입니다.',
      progress: '장별 launchd 스케줄러, 9셀 PAPER 관찰 엔진, 09:00~09:30 시초가 갭 모멘텀 코드, 딥 다크 운영 대시보드, 수동 승인 전 실계좌 주문을 원천 차단하는 격리 구조까지 수천 스텝에 걸쳐 구축했습니다.',
      reason: '실자금이 걸리는 영역이라 예상체결가·변동성완화장치(VI)·시장경보 등 예외 상황 검증 전에는 실주문을 열지 않는다는 원칙을 지켰고, 일일 JSONL 로그 누적 부담이 커져 11월 중순 이후 PAPER 관찰 상태에서 멈췄습니다.',
      next: '주문 실행 계층은 완전히 덜어내고 장 마감 뒤 시장 국면만 요약해 주는 가벼운 관찰 노트로 데이터와 소스를 분리할 계획입니다.',
      tools: ['Python', 'launchd 사이클', 'PAPER 격리 아키텍처', 'AGY 안정성 분석']
    },
    {
      id: 'phone-mirroring-ledger',
      period: '2026.12',
      cat: '자동화·봇',
      title: '아이폰 미러링 알림·결제 내역 자동 가계부 파서',
      summary: '맥 화면에 띄운 아이폰 미러링 알림에서 카드·계좌 결제 내역을 읽어 자동으로 엑셀·CSV 가계부로 쌓으려던 실험입니다.',
      progress: '결제·이체 알림 문구와 앱 거래내역 화면에서 금액·가맹점·일시를 추출해 .xlsx 및 .csv로 누적 저장하는 파서 엔진까지 완성했습니다.',
      reason: 'macOS 아이폰 미러링 창을 백그라운드에서 상시 감시·캡처하는 단계가 화면 잠금과 보안 권한에 자주 막혀 상시 데몬 연결 직전에 멈췄습니다.',
      next: '화면 캡처 대신 아이폰 단축어(Shortcuts) 자동화로 결제 알림 텍스트를 파일이나 웹훅으로 바로 넘겨 기존 파서 엔진에 물리는 쪽이 훨씬 단단합니다.',
      tools: ['Python 파서', 'openpyxl / CSV', 'AGY 설계', 'macOS 미러링']
    },
    {
      id: 'kakao-briefing-bots',
      period: '2026.09 – 2026.10',
      cat: '자동화·봇',
      title: '카카오톡 자동 브리핑 봇 3종 (아침 뉴스 · 영어 학습 · 모임 안내)',
      summary: '매일 아침 요약 뉴스, 영어 표현, 모임 공지를 생성해 맥용 카카오톡 채팅방으로 자동 발송하던 스크립트 묶음입니다.',
      progress: 'Claude 비대화형 요약과 kmsg·AppleScript 제어로 아침 종합 브리핑, 영어 공부 브리핑, 동문 행사 브리핑 3종을 구축해 실제 발송까지 돌렸습니다.',
      reason: '맥용 카카오톡 창이 친구 탭에 놓여 있으면 단체방 이름 검색이 빗나가고, 발송 순간 카카오톡 창이 앞으로 튀어나와 작업 흐름을 끊어 3종을 비활성화(disabled_kmsg_briefings)했습니다. 현재는 가족방 짧은 아침 인사만 최소한으로 유지합니다.',
      next: '개인 열람용 브리핑은 카카오톡 UI 제어 대신 이미 안착한 로컬 현황판(127.0.0.1:7690)이나 API 기반 메신저로 일원화하는 편이 깔끔합니다.',
      tools: ['Python', 'kmsg / openkakao-cli', 'AppleScript', 'launchd']
    },
    {
      id: 'claude-cowork-scheduled',
      period: '2026.07 – 2026.09',
      cat: '자동화·봇',
      title: '클로드 데스크탑 초기 예약 에이전트 3종 (나라장터 입찰·개찰 & AI 동향)',
      summary: '클로드 데스크탑 로컬 예약 기능으로 매일 아침 AI·MCP 새 소식과 나라장터 제천 지역 입찰공고·개찰결과 1~3위를 모으던 초기 자동화입니다.',
      progress: '두 달 동안 일일 AI 코딩 브리핑 55회, 나라장터 제천 입찰공고·개찰결과 Chrome 자동 조회 24회를 성실히 수행하며 초기 AI 학습과 지역 조달 흐름 파악을 도왔습니다.',
      reason: '9월 말 클로드 데스크탑 예약 작업이 원격 트리거 구조로 개편되면서 로컬 브라우저 조작 작업들이 비활성화되었고, 뉴스·트렌드 수집은 로컬 현황판의 RSS·GitHub 파서가 이어받았습니다.',
      next: '나라장터 조회가 다시 필요할 때는 브라우저 화면 클릭 대신 공공데이터포털 조달청 오픈API 스크립트로 재구축하는 것이 정확합니다.',
      tools: ['Claude Desktop Cowork', 'Chrome Control', '나라장터(G2B)']
    },
    {
      id: 'shortform-video-generators',
      period: '2026.09 – 2026.11',
      cat: '미디어·지식',
      title: 'AI 숏폼·텍스트-투-비디오 자동 생성기 4종 실험',
      summary: '주제만 넣으면 릴스·쇼츠와 인트로 영상을 자동으로 만들어 준다는 오픈소스와 API 도구들을 차례로 시험한 기록입니다.',
      progress: 'Text-To-Video-AI(MuAPI), ShortGPT, MoneyPrinterTurbo, 코드 기반 intro-video까지 네 가지를 설치해 홍보 숏폼과 시스템 인트로 시안을 렌더링해 보았습니다.',
      reason: '자동으로 짜깁기된 스톡 영상과 기계적인 자막 호흡이 한눈에 양산형 AI 영상처럼 보여 원하는 품격이 나오지 않았습니다.',
      next: '이 실험을 접은 덕분에 코드(Playwright)로 화면을 직접 설계하고 Voicebox 내 목소리를 입히는 방식으로 선회해 박사논문 5분 해설 영상과 연말 가족 영상을 완성했습니다.',
      tools: ['ShortGPT', 'MoneyPrinterTurbo', 'Text-To-Video-AI', 'Remotion / Node']
    },
    {
      id: 'obsidian-wiki-blog-mcp',
      period: '2026.07 – 2026.11',
      cat: '미디어·지식',
      title: '옵시디언 개인 LLM 위키 이중화 & 초기 블로그 MCP (choijc79-blog)',
      summary: '인생 10대 영역을 하나의 마크다운 위키로 묶으려던 세컨드 브레인 실험과 초기 블로그 발행용 MCP 서버입니다.',
      progress: '345개 마크다운 노트와 한글 도메인 분류 스키마(~/wiki), 데스크탑 복제 위키, 그리고 초기 FastMCP 기반 blog_mcp.py까지 만들었습니다.',
      reason: '위키 폴더가 홈과 데스크탑 두 곳으로 갈라진 뒤 손으로 노트를 정리하는 빈도가 줄었고, 초기 blog_mcp는 홈페이지 전체를 제어하는 site_mcp.py(jc-site)가 완성되면서 역할을 넘겼습니다.',
      next: '위키는 현재 로컬 현황판 3D 구체 그래프의 원천 데이터로 쓰이고 있어, 두 경로를 하나로 합친 뒤 직접 집필보다 자동 스크랩 보관함으로 단순화할 예정입니다.',
      tools: ['Obsidian', 'LLM Wiki 스키마', 'FastMCP'],
      link: '/guides/claude-and-knowledge-manager.html',
      linkLabel: '옵시디언 가이드 보기'
    },
    {
      id: 'contract-ledger-analysis',
      period: '2026.08',
      cat: '금융·데이터',
      title: '공공 계약대장·수의계약 발주 흐름 분석 대시보드',
      summary: '지자체 계약대장 엑셀 데이터를 공종·계약방식별로 분해해 지역 발주 구조와 과업 흐름을 살피려던 데이터 분석 작업입니다.',
      progress: '연간 수의계약·일반용역·소규모 공사 등을 분류하는 Python 분석 스크립트 8종과 로컬 HTML 대시보드 산출물까지 뽑았습니다.',
      reason: '원천 엑셀에 담긴 개별 사업자 정보와 공개 가능한 집계 화면의 경계를 엄격히 나눠야 해 외부 배포 없이 일회성 로컬 분석으로만 남겼습니다.',
      next: '업체 식별 정보를 완전히 걷어낸 연도별·분야별 집계 지표만 추리면 기존 7개년 예산 분석 페이지의 보조 자료로 엮을 수 있습니다.',
      tools: ['Python', 'pandas / Excel', 'Graphify', '로컬 대시보드']
    },
    {
      id: 'hermes-rvc-srtgo',
      period: '2026.08 – 2026.09',
      cat: '자동화·봇',
      title: '상주 게이트웨이(Hermes·OpenClaw) · RVC 음성학습 · 기차표 예매 스크립트',
      summary: '초기에 흥미로운 오픈소스 에이전트와 생활 자동화 도구를 맥에 상주·설치해 시험해 본 탐색 기록입니다.',
      progress: 'Hermes 칸반·크론 데몬과 OpenClaw 게이트웨이 등록, RVC-WebUI 음성 변환 테스트, 터미널 기차표 조회·예매 보조(srtgo_plus) 설치까지 마쳤습니다.',
      reason: '상주 데몬은 메모리·포트 점유 대비 실사용 빈도가 낮았고, RVC는 설정이 번거로워 Voicebox로 대체했으며, 기차표 역시 자동 결제 대신 필요할 때만 수동 명령으로 여는 쪽이 안전했습니다.',
      next: '남아 있는 미사용 상주 LaunchAgent(hermes·openclaw)를 비활성화 목록으로 옮겨 맥 부팅 환경을 더 가볍게 정리할 수 있습니다.',
      tools: ['Hermes', 'OpenClaw', 'RVC-WebUI', 'SRTgo']
    },
    {
      id: 'cheonjiin-and-branding',
      period: '2026.08 – 2026.10',
      cat: '미디어·지식',
      title: '초기 만세력 웹앱 「천지인 감정소 v9」 & 지역 매장 브랜딩·블로그 스튜디오',
      summary: '정적 웹 만세력 계산기와 지역 소상공인 메뉴 리터칭·별자리/MBTI 카드뉴스·블로그 콘텐츠 템플릿을 만들던 초기 창작 실험입니다.',
      progress: '만세력·관계 해석 엔진을 v1부터 v9까지 거듭 개량했고, 지역 음식점 메뉴판·간판 시안과 12컷 스마트폰 카드뉴스, 블로그 템플릿을 제작해 전달했습니다.',
      reason: '천지인 감정소는 9개 버전 파일이 흩어져 대표 호스팅 버전을 하나로 고정하지 못했고, 매장·블로그 도구는 단발성 시안 완성 뒤 상시 플랫폼으로 넓히지 않았습니다.',
      next: '천지인 감정소에서 다듬은 절기·진태양시 만세력 원국 계산 로직은 홈페이지의 「매운맛 AI 사주」 페이지에 검증용 엔진으로 흡수되어 이미 결실을 맺었습니다.',
      tools: ['만세력 JS 엔진', '이미지 생성·리터칭', 'Canva / HTML 템플릿'],
      link: '/saju-roast.html',
      linkLabel: '흡수된 완성작 보기'
    }
  ];

  var TAB_META = {
    done: {
      label: '완성·운영 중',
      desc: '실제 배포해 공개 중이거나 맥에서 정기 스케줄로 매일·매주 돌아가고 있는 완성 작업 17건입니다.',
      items: DONE
    },
    paused: {
      label: '하다가 멈춘 실험',
      desc: '중간까지 만들었다가 현장 제약·안전 원칙·품질 기준 때문에 멈췄거나, 핵심 로직만 다른 완성작으로 흡수된 실험 12건입니다. 다음에 다시 꺼낼 때 바로 이어 갈 수 있도록 멈춘 지점과 단서를 함께 남겼습니다.',
      items: PAUSED
    },
    stack: {
      label: '써 온 AI·환경',
      desc: '클로드 코드·오르카, AGY(Antigravity), 클로드 데스크탑(MCP·확장·Cowork), Aside 브라우저부터 거쳐 간 에이전트까지 직접 써 보고 나눈 도구 기록 12종입니다.',
      items: STACK
    },
    all: {
      label: '전체 검색',
      desc: '써 온 AI 도구와 완성작, 멈춘 실험 41건을 한꺼번에 펼쳐 두고 키워드로 찾습니다.',
      items: DONE.concat(PAUSED).concat(STACK)
    }
  };

  var VALID_TABS = ['done', 'paused', 'stack', 'all'];
  var state = { tab: 'done', cat: '', q: '' };

  var elTabs = document.getElementById('ar-tabs');
  var elChips = document.getElementById('ar-chips');
  var elDesc = document.getElementById('ar-panel-desc');
  var elCount = document.getElementById('ar-result-count');
  var elLedger = document.getElementById('ar-ledger');
  var elInput = document.getElementById('ar-q');

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function itemKind(item) {
    if (item.progress) return 'paused';
    if (item.badge) return 'stack';
    return 'done';
  }

  function badgeInfo(item) {
    var k = itemKind(item);
    if (k === 'paused') return { cls: 'badge-paused', text: '보류·실험 노트' };
    if (k === 'done') return { cls: 'badge-done', text: '완성·운영 중' };
    if (item.badge === 'core') return { cls: 'badge-core', text: '주력 정착' };
    if (item.badge === 'aux') return { cls: 'badge-aux', text: '보조 활용' };
    return { cls: 'badge-past', text: '탐색 후 전환' };
  }

  function categoriesFor(tab) {
    var list = TAB_META[tab].items;
    var seen = [];
    list.forEach(function (it) {
      if (seen.indexOf(it.cat) === -1) seen.push(it.cat);
    });
    return seen;
  }

  function matchesQuery(it, q) {
    if (!q) return true;
    var hay = [
      it.title, it.cat, it.period, it.summary,
      it.detail || '', it.progress || '', it.reason || '', it.next || '',
      (it.tools || []).join(' ')
    ].join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderTabs() {
    elTabs.innerHTML = VALID_TABS.map(function (key) {
      var m = TAB_META[key];
      var sel = state.tab === key;
      return '<button type="button" role="tab" class="ar-tab" id="tab-' + key + '" data-tab="' + key + '" aria-selected="' + sel + '" aria-controls="ar-panel" tabindex="' + (sel ? '0' : '-1') + '">' +
        '<span>' + esc(m.label) + '</span>' +
        '<span class="ar-tab-count">' + m.items.length + '</span>' +
        '</button>';
    }).join('');
  }

  function renderChips() {
    var cats = categoriesFor(state.tab);
    var allBtn = '<button type="button" class="ar-chip" data-cat="" aria-pressed="' + (state.cat === '') + '">전체 분야</button>';
    elChips.innerHTML = allBtn + cats.map(function (c) {
      return '<button type="button" class="ar-chip" data-cat="' + esc(c) + '" aria-pressed="' + (state.cat === c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  function renderEntry(it) {
    var b = badgeInfo(it);
    var k = itemKind(it);
    var linkHtml = '';
    if (it.link) {
      var ext = /^https?:/.test(it.link);
      linkHtml = '<a class="ar-link" href="' + esc(it.link) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(it.linkLabel || '페이지 열기') + '</a>';
    }

    var extraHtml = '';
    if (k === 'paused') {
      extraHtml = '<div class="paused-notes">' +
        '<div class="paused-row"><span class="paused-key">어디까지</span><span class="paused-val">' + esc(it.progress) + '</span></div>' +
        '<div class="paused-row"><span class="paused-key">멈춘 이유</span><span class="paused-val">' + esc(it.reason) + '</span></div>' +
        '<div class="paused-row"><span class="paused-key">다음 단서</span><span class="paused-val">' + esc(it.next) + '</span></div>' +
        '</div>';
    } else if (k === 'stack' && it.detail) {
      extraHtml = '<div class="stack-detail">' + it.detail + '</div>';
    }

    var toolsHtml = (it.tools && it.tools.length)
      ? '<div class="ledger-tools">' + it.tools.map(function (t) { return '<span class="tool-pill">' + esc(t) + '</span>'; }).join('') + '</div>'
      : '';

    var catLine = (k === 'stack' && state.tab === 'stack') ? '' : '<span class="ledger-cat">' + esc(it.cat) + '</span>';

    return '<div class="ledger-item">' +
      '<div class="ledger-meta">' +
        '<span class="ledger-period">' + esc(it.period) + '</span>' +
        '<span class="ledger-badge ' + b.cls + '">' + esc(b.text) + '</span>' +
        catLine +
      '</div>' +
      '<div class="ledger-body">' +
        '<div class="ledger-title-row">' +
          '<h2 class="ledger-title">' + esc(it.title) + '</h2>' +
          linkHtml +
        '</div>' +
        '<p class="ledger-summary">' + esc(it.summary) + '</p>' +
        extraHtml +
        toolsHtml +
      '</div>' +
    '</div>';
  }

  function renderList() {
    var meta = TAB_META[state.tab];
    elDesc.textContent = meta.desc;
    var q = state.q.trim().toLowerCase();
    var rows = meta.items.filter(function (it) {
      var okCat = !state.cat || it.cat === state.cat;
      return okCat && matchesQuery(it, q);
    });
    elCount.textContent = rows.length + ' / ' + meta.items.length + '건';

    if (!rows.length) {
      elLedger.innerHTML = '<div class="ar-empty">' +
        '<p>조건에 맞는 항목이 없습니다. 다른 탭이나 검색어로 다시 찾아보세요.</p>' +
        '<button type="button" class="ar-reset-btn" id="ar-reset">필터·검색 초기화</button>' +
        '</div>';
      var resetBtn = document.getElementById('ar-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          state.cat = '';
          state.q = '';
          elInput.value = '';
          renderChips();
          renderList();
        });
      }
      return;
    }

    elLedger.innerHTML = rows.map(renderEntry).join('');
  }

  function switchTab(nextTab, pushHash) {
    if (VALID_TABS.indexOf(nextTab) === -1) nextTab = 'done';
    state.tab = nextTab;
    state.cat = '';
    renderTabs();
    renderChips();
    renderList();
    var panel = document.getElementById('ar-panel');
    if (panel) panel.setAttribute('aria-labelledby', 'tab-' + nextTab);
    if (pushHash) {
      history.replaceState(null, '', '#' + nextTab);
    }
  }

  function readHashTab() {
    var h = (location.hash || '').replace(/^#/, '').trim();
    return VALID_TABS.indexOf(h) !== -1 ? h : 'done';
  }

  elTabs.addEventListener('click', function (e) {
    var btn = e.target.closest('.ar-tab');
    if (!btn) return;
    switchTab(btn.getAttribute('data-tab'), true);
  });

  elTabs.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var idx = VALID_TABS.indexOf(state.tab);
    var next = e.key === 'ArrowRight'
      ? VALID_TABS[(idx + 1) % VALID_TABS.length]
      : VALID_TABS[(idx - 1 + VALID_TABS.length) % VALID_TABS.length];
    e.preventDefault();
    switchTab(next, true);
    var focusEl = document.getElementById('tab-' + next);
    if (focusEl) focusEl.focus();
  });

  elChips.addEventListener('click', function (e) {
    var btn = e.target.closest('.ar-chip');
    if (!btn) return;
    state.cat = btn.getAttribute('data-cat') || '';
    renderChips();
    renderList();
  });

  elInput.addEventListener('input', function () {
    state.q = elInput.value || '';
    renderList();
  });

  document.querySelectorAll('[data-jump-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-jump-tab');
      switchTab(target, true);
      var controls = document.querySelector('.ar-controls');
      if (controls) controls.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  window.addEventListener('hashchange', function () {
    var h = readHashTab();
    if (h !== state.tab) switchTab(h, false);
  });

  switchTab(readHashTab(), false);
})();
