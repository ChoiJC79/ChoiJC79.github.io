# 일정관리 탭 작업 체크리스트

이어서 작업할 때 이 파일과 context-notes.md부터 읽는다. 끝낸 항목은 [x]로 바꾸고 커밋한다.

## 코드 (Claude)
- [x] schedule.html · css/schedule.css · js/schedule.js: 달력(월)·다가오는 일정 목록, 방문자는 「공개」 캘린더, 구글 로그인하면 전체
- [x] 일정 추가 칸: 구글 기본·공개·네이버(대기 캘린더 경유)
- [x] scripts/naver_sync.py: 네이버(CalDAV) → 구글 「네이버」 캘린더 복사, 「네이버로 보내기」 → 네이버 옮기기
- [x] tests/naver_sync_check.py: 비교 계획(추가·수정·삭제) 검사
- [ ] (맥에만 있음, push 안 됨: GitHub 토큰에 workflow 권한 필요 → `gh auth refresh -h github.com -s workflow` 뒤 `gh auth setup-git` 하고 커밋) .github/workflows/naver-sync.yml: 30분마다 실행 (Secrets 없으면 건너뜀)
- [x] widgets/schedule.widget: Übersicht 바탕화면 위젯 (icalBuddy로 맥 캘린더 읽기, 사이트와 같은 카세트 테마)
- [x] widgets/home.widget: 「오늘」 위젯(오늘·내일 일정 + 사이트 새 글 + 정년·연금 D-day), 검사 tests/home_widget.check.js
- [x] 홈 A면 내비·sitemap 등록
- [x] docs/schedule/setup.md: 운영자 설정 안내

## 설정 (운영자, PC 권장)
- [ ] 구글 캘린더 3개 만들기: 공개 · 네이버 · 네이버로 보내기
- [ ] Google Cloud: Calendar API 켜기, OAuth 클라이언트 ID, API 키, 서비스 계정 키
- [ ] 네이버 2단계 인증 + 앱 비밀번호
- [ ] GitHub Secrets 입력, js/schedule.js 위쪽 CONFIG 채우기
- [x] Übersicht·icalBuddy 설치, 위젯 링크 (2026. 12. 10.)
- [ ] Übersicht 「데스크탑 폴더 접근」 허용 클릭, 로그인 시 자동 실행 체크
- [ ] (선택) 맥 캘린더 앱에 네이버 CalDAV 추가
- [ ] 「오늘」 위젯 링크 (setup.md 6절 「오늘」 위젯의 ln 한 줄)
