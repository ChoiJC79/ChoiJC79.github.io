# 회원 전용 페이지를 한 파일로 묶어(데이터 js 넣기·사진은 따로 올리고 자리표시·링크 바꾸기) Supabase 비공개 저장소에 올리는 스크립트
"""python3 scripts/private_upload.py council letter_wonwoo   이 페이지들만
python3 scripts/private_upload.py --all                       목록 전체
python3 scripts/private_upload.py --all --check               묶기만 하고 크기 출력(올리지 않음)

서비스 키: 환경변수 SUPABASE_SERVICE_KEY 또는 ~/.config/choijc/supabase.env 의 SUPABASE_SERVICE_KEY=…
(이 키는 저장소에 넣지 않는다. Supabase 대시보드 → Project Settings → API Keys → secret)
"""
import mimetypes
import os
import re
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB_URL = 'https://jjuefmevllvyyjywxsno.supabase.co'
BUCKET = 'private'
PRIVATE = ['council', 'letter_wonwoo', 'yeonwoo_admission_talk', 'yeonwoo_career_guide', 'yeonwoo_career_prep',
           'yeonwoo_ebs_winter_2028', 'yeonwoo_hakpyeong', 'yeonwoo_suneung_map', 'yeonwoo_suneung_roadmap']
ASSET_DIRS = ('img/yeonwoo', 'img/wonwoo')

RE_DATA = re.compile(r'<script\b[^>]*\bsrc="/?(data/[A-Za-z0-9_\-]+\.js)"[^>]*>\s*</script>')
RE_ASSET = re.compile(r'(["\'(=\s])/?((?:%s)/[A-Za-z0-9_\-.]+)' % '|'.join(re.escape(d) for d in ASSET_DIRS))
RE_LINK = re.compile(r'href="/?(%s)\.html([#?][^"]*)?"' % '|'.join(PRIVATE))


def bundle(html, read):
    """html 문자열 → (묶은 html, 따로 올릴 사진 경로 목록). read(경로)는 bytes를 돌려준다."""
    def inline(m):
        js = read(m.group(1)).decode('utf-8').replace('</script', '<\\/script')
        return '<script>/* %s */\n%s\n</script>' % (m.group(1), js)
    html = RE_DATA.sub(inline, html)
    assets = []

    def asset(m):
        assets.append(m.group(2))
        return m.group(1) + '/__priv__/' + m.group(2)
    html = RE_ASSET.sub(asset, html)
    html = RE_LINK.sub(lambda m: 'href="/private.html?p=%s%s"' % (m.group(1), (m.group(2) or '').replace('?', '&', 1) if (m.group(2) or '').startswith('?') else (m.group(2) or '')), html)
    return html, sorted(set(assets))


def read(rel):
    """작업 폴더 파일을 읽고, iCloud에 내려받아져 있지 않아 실패하면 git 저장본(HEAD)에서 읽는다."""
    try:
        with open(os.path.join(ROOT, rel), 'rb') as f:
            return f.read()
    except OSError:
        return subprocess.run(['git', '-C', ROOT, 'show', 'HEAD:' + rel], check=True, capture_output=True).stdout


def service_key():
    k = os.environ.get('SUPABASE_SERVICE_KEY')
    p = os.path.expanduser('~/.config/choijc/supabase.env')
    if not k and os.path.exists(p):
        for line in open(p, encoding='utf-8'):
            if line.startswith('SUPABASE_SERVICE_KEY='):
                k = line.split('=', 1)[1].strip()
    if not k:
        sys.exit('서비스 키가 없습니다: ' + p + ' 에 SUPABASE_SERVICE_KEY=… 를 넣어 주세요.')
    return k


def upload(key, path, data, ctype):
    req = urllib.request.Request(f'{SB_URL}/storage/v1/object/{BUCKET}/{path}', data=data, method='POST', headers={
        'Authorization': 'Bearer ' + key, 'apikey': key, 'x-upsert': 'true', 'Content-Type': ctype, 'Cache-Control': 'max-age=60'})
    with urllib.request.urlopen(req) as r:
        if r.status >= 300:
            raise RuntimeError(f'{path}: HTTP {r.status}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    names = PRIVATE if '--all' in sys.argv else args
    check = '--check' in sys.argv
    if not names:
        sys.exit(__doc__)
    bad = [n for n in names if n not in PRIVATE]
    if bad:
        sys.exit('목록(PRIVATE)에 없는 페이지: ' + ', '.join(bad))
    key = None if check else service_key()
    done_assets = set()
    for n in names:
        html, assets = bundle(read(n + '.html').decode('utf-8'), read)
        print(f'{n}: {len(html.encode()) // 1024}KB, 사진 {len(assets)}개')
        if check:
            continue
        upload(key, f'pages/{n}.html', html.encode('utf-8'), 'text/html; charset=utf-8')
        for a in assets:
            if a in done_assets:
                continue
            ctype = mimetypes.guess_type(a)[0] or ('image/heic' if a.lower().endswith('.heic') else 'application/octet-stream')
            upload(key, 'assets/' + a, read(a), ctype)
            done_assets.add(a)
    print('완료' if not check else '검사만 했습니다(올리지 않음)')


if __name__ == '__main__':
    main()
