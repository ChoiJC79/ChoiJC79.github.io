# 회원 전용 페이지 묶기(데이터 넣기·사진 자리표시·링크 바꾸기) 검사: python3 tests/private_bundle_check.py
import sys
sys.path.insert(0, 'scripts')
import private_upload as pu

files = {'data/council_data.js': b'var D = "</script>";'}
html = '''<script src="/data/council_data.js"></script>
<script src="/js/council-obsidian.js"></script>
<img src="/img/yeonwoo/infographic_map.jpg"><a href="/img/yeonwoo/infographic_map.jpg">크게</a>
<img src="img/wonwoo/IMG_0159.JPG"> buildSlideshow(['/img/wonwoo/1.jpg']);
<img src="/img/public.jpg">
<a href="/council.html">의회</a> <a href="yeonwoo_hakpyeong.html#top">학평</a> <a href="/column.html">칼럼</a>'''
out, assets = pu.bundle(html, lambda p: files[p])
assert '<script>/* data/council_data.js */' in out and '<\\/script>' in out, out
assert '<script src="/js/council-obsidian.js"></script>' in out          # 공개 코드는 그대로
assert 'src="/__priv__/img/yeonwoo/infographic_map.jpg"' in out and 'href="/__priv__/img/yeonwoo/infographic_map.jpg"' in out
assert 'src="/__priv__/img/wonwoo/IMG_0159.JPG"' in out and "['/__priv__/img/wonwoo/1.jpg']" in out
assert 'src="/img/public.jpg"' in out                                   # 공개 사진은 그대로
assert 'href="/private.html?p=council"' in out and 'href="/private.html?p=yeonwoo_hakpyeong#top"' in out
assert 'href="/column.html"' in out
assert assets == ['img/wonwoo/1.jpg', 'img/wonwoo/IMG_0159.JPG', 'img/yeonwoo/infographic_map.jpg'], assets
print('private_bundle_check: OK')
