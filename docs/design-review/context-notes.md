# 애플 디자인 기준 전체 수정 작업 메모

## 출발점
2026. 12. 18. apple-design 스킬로 홈(데스크톱·모바일·전체 목차)과 column.html을 화면·코드로 검토했다. 운영자가 「전체적으로 모두 수정」을 지시했다.

## 결정과 이유
- 칼럼 목록 구분 제목(`.idx-side`): 스타일이 tape.css에만 있고 column.html은 tape.css를 더 이상 부르지 않는다. 지금 목록은 날짜순 한 줄 목록이라 A·B 제목이 둘 다 맨 위에 붙는다. 필터 버튼이 같은 구분을 이미 보여 주므로 제목은 숨긴다.
- 헤더 색 기준: CLAUDE.md 디자인 시스템과 40개 페이지가 쓰는 theme.css 값을 기준으로 삼고, 홈(home.css) 값을 그쪽에 맞춘다. 대비가 기준(4.5:1)에 못 미치면 홈 값을 유지하고 여기에 적는다.
- 메뉴 이름: 「가이드」보다 내용이 분명한 「AI 가이드」로 맞춘다(스킬 16장 구체적인 이름).
- 버튼 모양: 서브페이지·유리 메뉴·모바일 하단 메뉴가 모두 알약 모양이라 홈 버튼도 알약 모양으로 맞춘다.
- 전체 목차: 목록을 홈 HTML과 서브페이지에 따로 두면 어긋나므로 `js/site-drawer.js` 한 곳에 두고 홈도 같은 스크립트를 쓴다.
- 설정 확인 방법: 이 Playwright 판은 emulateMedia의 features를 무시하므로 CDP Emulation.setEmulatedMedia로 투명도·대비·동작 줄이기를 흉내 냈다. 헤더 불투명·테두리 진하게·유리 메뉴 대체 배경을 홈과 column.html에서 확인했다.
- 헤더 색: theme.css 라이트 값이 보조 글자 4.43:1, 강조색 3.77:1로 기준 미달이었다. 다크는 theme.css 값 그대로, 라이트는 같은 색상에서 밝기만 낮춘 muted #716250·accent #a74a1a·accent2 #885d10(모두 4.6:1 이상)으로 두 파일과 CLAUDE.md를 맞췄다. 홈 전용 토큰(hair·rule·paper·accent2 초록)과 맛집 뽑기 위젯 안의 지역 값은 그대로 둔다.
- 메뉴 이름: 헤더(nav-links)만 「AI 가이드」로 바꿨다. 모바일 하단 메뉴는 다섯 칸이 좁아 「가이드」로 둔다. guides·practice·vibe는 build_guides.py·build_practice.py를 고쳐 다시 생성했다(바꾸기 전 재생성 결과가 기존과 같음을 먼저 확인).
- 헤더 배치: 서브페이지도 메뉴를 오른쪽에, 데스크톱에서 폭 1120px·높이 54px로 홈과 같게 했다.
- 전체 목차: 목록은 js/site-drawer.js의 ROWS 한 곳에만 있다. 페이지를 목차에 더하거나 빼려면 이 배열만 고친다. 스타일은 css/site-drawer.css. 홈의 고정 목록 HTML·인라인 스크립트와 home.css의 .tm 규칙은 지웠다.
- 연결 범위: .site-header가 있는 최상위 39개, 홈, 그리고 build_guides.py·build_practice.py(바이브는 practice의 head·foot을 공유) 템플릿으로 생성되는 57개. 새 페이지를 .site-header로 만들면 `<link rel="stylesheet" href="/css/site-drawer.css">`와 `<script src="/js/site-drawer.js" defer></script>`를 같이 넣는다.
- 여닫는 효과: CSS 전환(투명도 0.2초 + 위에서 6px 내려옴, easeOut). 도중에 다시 누르면 현재 값에서 되돌아간다. 동작 줄이기 설정에서는 투명도만 바뀐다. 닫힌 상태는 visibility:hidden이라 탭 이동에서 빠진다.
- 헤더 아래 선: css/motion.css의 스크롤 연동 애니메이션(animation-timeline: scroll(root))으로 0~24px 구간에서 나타난다. 지원하지 않는 브라우저는 @supports로 걸러 기존처럼 항상 보인다. 대비 높이기 설정의 !important 테두리가 우선한다.
- 글자 크기 rem: home.css 49곳, dusk.css 12곳, jc-picker.css 11곳, site-drawer.css 3곳의 font-size px를 /16 정확값 rem으로 바꿨다. 브라우저 기본(16px)에서 홈 481개 요소의 계산 크기가 전과 완전히 같고, 기본 글자 20px에서는 모두 1.25배가 되는 것을 확인했다. 처음엔 소수 넷째 자리 반올림으로 0.0008px 차이가 나서 여섯째 자리까지 쓰도록 다시 했다.
- 전체 확인: 목차가 연결된 97개 페이지를 모두 열어 목차 생성과 스크립트 오류를 검사했다(문제 0, 외부 라이브러리를 막아 생긴 기존 오류 5건은 무관). 새 색에서 유리 메뉴 최저 대비는 다크 7.02:1, 라이트 6.95:1. 새 공개 페이지가 없어 sitemap은 바꾸지 않았다.
- 헤더 폭 후속(2026. 12. 18.): 95곳을 1280px에서 재 보니 28곳이 홈과 달랐다. 17곳은 페이지 자체 <style>이 theme.css 뒤에서 여백·높이를 다시 정했고, 11곳은 theme.css를 아예 쓰지 않았다. 헤더 배치 규칙을 theme.css에서 site-drawer.css(헤더 페이지 전부가 씀)로 옮기고 !important로 고정했다. 900px 이하에서는 헤더 메뉴를 숨기고 「전체 목차」로 이동한다. 95곳 모두 데스크톱 위치·높이가 홈과 같고, 390px에서 한 줄·넘침 없음을 확인했다.
- writings.html의 site-header는 메뉴가 아닌 제목 배너다. 지난번 목차 연결이 잘못 들어가 되돌렸다(헤더 페이지는 이제 96곳).
- publish.py의 build_memo_html 템플릿에도 목차 두 줄을 넣었다. 단, 이 템플릿은 원래부터 지금 memo.html보다 오래됐다(메뉴·스타일 차이). Windows bat로 정리노트를 다시 올리면 그 차이만큼 바뀐다.
