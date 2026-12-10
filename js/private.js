// 회원 전용 페이지 보기: Supabase 구글 로그인 → 승인 확인 → 비공개 저장소에서 페이지를 받아 사진 주소를 서명 주소로 바꿔 띄운다
(function () {
  'use strict';
  var SB_URL = 'https://jjuefmevllvyyjywxsno.supabase.co', SB_KEY = 'sb_publishable_Jyj8YIWlwGAJWKMqAQAccA_FC1rA-Kz';
  var BUCKET = 'private';
  // 목록에 보일 이름 (없으면 파일 이름)
  var TITLES = {
    council: '제천시의회 분석', letter_wonwoo: '원우에게',
    yeonwoo_admission_talk: '연우 · 입시 설명회 정리', yeonwoo_career_guide: '연우 · 진로 가이드',
    yeonwoo_career_prep: '연우 · 진로 준비', yeonwoo_ebs_winter_2028: '연우 · EBS 겨울방학',
    yeonwoo_hakpyeong: '연우 · 학평 대비', yeonwoo_suneung_map: '연우 · 수능 지도', yeonwoo_suneung_roadmap: '연우 · 수능 로드맵'
  };
  var $ = function (id) { return document.getElementById(id); };
  var sb = supabase.createClient(SB_URL, SB_KEY);
  var slug = new URLSearchParams(location.search).get('p') || '';

  function show(title, text) { $('pv-title').textContent = title; $('pv-msg').textContent = text || ''; }
  $('pv-login').onclick = function () { sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } }); };
  $('pv-logout').onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };

  // /__priv__/경로 자리표시를 1시간짜리 서명 주소로 바꾼다
  function signAssets(html) {
    var found = {}, re = /\/__priv__\/([A-Za-z0-9_\-./]+)/g, m;
    while ((m = re.exec(html))) found[m[1]] = 1;
    var paths = Object.keys(found);
    if (!paths.length) return Promise.resolve(html);
    return sb.storage.from(BUCKET).createSignedUrls(paths.map(function (p) { return 'assets/' + p; }), 3600).then(function (r) {
      if (r.error) throw r.error;
      r.data.forEach(function (d, i) { if (d.signedUrl) html = html.split('/__priv__/' + paths[i]).join(d.signedUrl); });
      return html;
    });
  }
  function openPage() {
    return sb.storage.from(BUCKET).download('pages/' + slug + '.html').then(function (r) {
      if (r.error) { show('페이지를 찾지 못했습니다', '주소를 다시 확인해 주세요.'); listPages(); return; }
      return r.data.text().then(signAssets).then(function (html) { document.open(); document.write(html); document.close(); });
    });
  }
  function listPages() {
    return sb.storage.from(BUCKET).list('pages', { limit: 200, sortBy: { column: 'name', order: 'asc' } }).then(function (r) {
      var ul = $('pv-list'); ul.innerHTML = '';
      (r.data || []).filter(function (f) { return /\.html$/.test(f.name); }).forEach(function (f) {
        var s = f.name.replace(/\.html$/, ''), li = document.createElement('li'), a = document.createElement('a');
        a.href = '/private.html?p=' + encodeURIComponent(s); a.textContent = TITLES[s] || s;
        li.appendChild(a); ul.appendChild(li);
      });
      ul.hidden = !ul.children.length;
    });
  }

  sb.auth.getSession().then(function (res) {
    var session = res.data.session;
    if (slug && !/^[a-z0-9_-]+$/.test(slug)) { show('없는 페이지입니다'); return; }
    if (!session) { show('로그인이 필요합니다', '구글 계정으로 가입하면 운영자가 확인한 뒤 볼 수 있게 열어 드립니다.'); $('pv-login').hidden = false; return; }
    $('pv-logout').hidden = false;
    return sb.from('members').select('status,is_admin').eq('user_id', session.user.id).maybeSingle().then(function (r) {
      var m = r.data;
      if (r.error) { show('확인하지 못했습니다', '잠시 뒤 다시 열어 주세요. (' + r.error.message + ')'); return; }
      if (!m || m.status === 'pending') { show('승인을 기다리고 있습니다', session.user.email + ' 계정으로 가입 신청이 들어갔습니다. 운영자가 승인하면 이 주소에서 바로 볼 수 있습니다.'); return; }
      if (m.status === 'blocked') { show('볼 수 없는 계정입니다', '운영자에게 문의해 주세요.'); return; }
      $('pv-admin').hidden = !m.is_admin;
      if (slug) { show('불러오고 있습니다'); return openPage(); }
      show('회원 전용 페이지', ''); return listPages();
    });
  }).catch(function (e) { show('문제가 생겼습니다', String(e && e.message || e)); });
})();
