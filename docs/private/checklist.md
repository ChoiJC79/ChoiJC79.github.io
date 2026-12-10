# 회원 전용 페이지 작업 체크리스트

이어서 작업할 때 이 파일과 context-notes.md부터 읽는다.

## 1단계: 코드 (Claude, 공개 파일은 아직 그대로)
- [x] docs/private/setup.sql: 회원 표(members)·승인 함수·비공개 저장소(private)·접근 규칙
- [x] private.html · js/private.js: 구글 로그인 → 승인 확인 → 비공개 페이지 띄우기, p 없으면 목록
- [x] members.html · js/members.js: 관리자 승인·차단
- [x] scripts/private_upload.py: 페이지 묶기(데이터 파일 넣기·사진은 따로 올리고 자리표시·링크 바꾸기) 후 업로드
- [x] tests/private_bundle_check.py
- [x] letter_wonwoo.html: 사진 목록을 페이지 안에 직접 적기
- [x] docs/private/setup.md: 운영자 설정 안내

## 2단계: 설정 (운영자)
- [ ] Supabase 구글 로그인 켜기, setup.sql 실행, 첫 로그인 뒤 관리자 지정
- [ ] 맥에 서비스 키 저장 (~/.config/choijc/supabase.env)

## 3단계: 전환 (설정 끝난 뒤 Claude)
- [ ] python3 scripts/private_upload.py --all 로 업로드
- [ ] 공개 저장소에서 비공개 파일 지우기 (council.html, data/council_*·meeting_notes·qa_data, yeonwoo_*, letter_wonwoo, img/yeonwoo, img/wonwoo)
- [ ] index.html·jecheon_budget_promise.html 링크를 /private.html?p=… 로 (🔒 표시), sitemap에서 빼기
- [ ] 시의회 월요일 자동 갱신(~/council-auto)이 git push 대신 업로드하도록 (먼저 수정 시각·미커밋 변경 확인)
