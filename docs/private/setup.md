# 회원 전용 페이지 설정 안내 (약 10분, PC 권장)

다 하면 Claude에게 「회원 전용 전환해 줘」라고 말한다. 그때 페이지를 올리고 공개 파일을 지운다.

## 1. 구글 로그인 키 (console.cloud.google.com, 일정 탭과 같은 프로젝트)
1. 「API 및 서비스 → 사용자 인증 정보」의 OAuth 클라이언트 ID(웹)를 연다. 일정 탭용으로 만든 것을 그대로 써도 된다.
2. **승인된 리디렉션 URI**에 `https://jjuefmevllvyyjywxsno.supabase.co/auth/v1/callback` 추가 → 저장.
3. 클라이언트 ID와 **클라이언트 보안 비밀번호**를 복사한다.
4. 「OAuth 동의 화면」을 **게시(프로덕션)** 상태로 바꾼다. 테스트 상태면 테스트 사용자로 등록한 사람만 가입할 수 있다. (이름·이메일만 받으므로 구글 심사는 필요 없다)

## 2. Supabase (supabase.com → 방명록 프로젝트)
1. Authentication → Sign In / Providers → **Google** 켜기 → 1-3의 ID와 보안 비밀번호 붙여 넣기 → 저장.
2. Authentication → URL Configuration
   - Site URL: `https://choijc79.github.io`
   - Redirect URLs: `https://choijc79.github.io/**` 추가
3. SQL Editor → `docs/private/setup.sql` 내용 전체 붙여 넣기 → Run.

## 3. 나를 관리자로
1. https://choijc79.github.io/private.html 에서 「구글로 로그인·가입」 → 「승인을 기다리고 있습니다」가 나오면 정상.
2. Supabase SQL Editor에서 아래 한 줄을 내 이메일로 바꿔 실행한다.
   `update public.members set status = 'approved', is_admin = true where email = '내구글이메일@gmail.com';`
3. private.html을 새로 고치면 「회원 관리」 버튼이 보인다. 다른 사람의 가입 신청은 여기서 승인한다.

## 4. 맥에 올리기용 키 저장 (저장소에 넣지 않는다)
Supabase → Project Settings → API Keys → **secret** 키를 복사해 터미널에서:
```
mkdir -p ~/.config/choijc && printf 'SUPABASE_SERVICE_KEY=%s\n' '복사한키' > ~/.config/choijc/supabase.env && chmod 600 ~/.config/choijc/supabase.env
```

## 이후 새 비공개 페이지 추가
1. `scripts/private_upload.py`의 `PRIVATE` 목록과 `js/private.js`의 `TITLES`에 슬러그를 넣는다.
2. `python3 scripts/private_upload.py 슬러그` 로 올린다. 공개 저장소에는 그 HTML을 커밋하지 않는다.
