// 회원 관리: 관리자만 가입 신청 목록을 보고 승인·차단·대기로 바꾼다 (권한은 Supabase 접근 규칙이 막음)
(function () {
  'use strict';
  var SB_URL = 'https://jjuefmevllvyyjywxsno.supabase.co', SB_KEY = 'sb_publishable_Jyj8YIWlwGAJWKMqAQAccA_FC1rA-Kz';
  var LABEL = { pending: '승인 대기', approved: '승인', blocked: '차단' };
  var $ = function (id) { return document.getElementById(id); };
  var sb = supabase.createClient(SB_URL, SB_KEY);
  var me = null;

  function load() {
    return sb.from('members').select('user_id,email,name,status,is_admin,created_at').order('created_at', { ascending: false }).then(function (r) {
      if (r.error) { $('mb-msg').textContent = '목록을 불러오지 못했습니다. ' + r.error.message; return; }
      var tb = $('mb-rows'); tb.innerHTML = '';
      var waiting = r.data.filter(function (m) { return m.status === 'pending'; }).length;
      $('mb-msg').textContent = '회원 ' + r.data.length + '명 · 승인 대기 ' + waiting + '명';
      r.data.forEach(function (m) {
        var tr = document.createElement('tr');
        var who = document.createElement('td'); who.textContent = m.name || '(이름 없음)';
        var em = document.createElement('small'); em.textContent = m.email + (m.is_admin ? ' · 관리자' : ''); who.appendChild(em);
        var day = document.createElement('td'); day.textContent = new Date(m.created_at).toLocaleDateString('ko-KR');
        var st = document.createElement('td'), b = document.createElement('span'); b.className = 'mb-st ' + m.status; b.textContent = LABEL[m.status]; st.appendChild(b);
        var act = document.createElement('td');
        if (m.user_id !== me) ['approved', 'blocked', 'pending'].filter(function (s) { return s !== m.status; }).forEach(function (s) {
          var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = s === 'approved' ? '승인' : s === 'blocked' ? '차단' : '대기로';
          btn.onclick = function () { btn.disabled = true; sb.from('members').update({ status: s }).eq('user_id', m.user_id).then(function (u) { if (u.error) alertMsg(u.error.message); load(); }); };
          act.appendChild(btn);
        });
        [who, day, st, act].forEach(function (td) { tr.appendChild(td); });
        tb.appendChild(tr);
      });
      $('mb-table').hidden = false;
    });
  }
  function alertMsg(t) { $('mb-msg').textContent = '바꾸지 못했습니다. ' + t; }

  sb.auth.getSession().then(function (res) {
    var s = res.data.session;
    if (!s) { $('mb-msg').textContent = '로그인이 필요합니다. 회원 전용 페이지에서 먼저 로그인해 주세요.'; return; }
    me = s.user.id;
    return sb.from('members').select('is_admin,status').eq('user_id', me).maybeSingle().then(function (r) {
      if (!r.data || !r.data.is_admin || r.data.status !== 'approved') { $('mb-msg').textContent = '관리자만 볼 수 있습니다.'; return; }
      return load();
    });
  });
})();
