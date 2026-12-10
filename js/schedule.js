// 일정관리 탭: 구글 캘린더 API로 월 달력·하루 목록을 그리고, 본인 구글 로그인 시 전체 일정 보기·일정 추가
(function () {
  'use strict';
  // ── 설정: docs/schedule/setup.md 순서대로 만든 값을 넣는다 (모두 공개돼도 되는 값) ──
  var CONFIG = {
    clientId: '',   // OAuth 클라이언트 ID (웹 애플리케이션, 승인된 출처 https://choijc79.github.io)
    apiKey: '',     // API 키 (HTTP 리퍼러 https://choijc79.github.io/* 로 제한)
    publicId: '',   // 「공개」 캘린더 ID (…@group.calendar.google.com)
    mirrorName: '네이버',          // 네이버 복사본 캘린더 이름 (직접 일정 추가 대상에서 뺌)
    outboxName: '네이버로 보내기'  // 여기 넣은 일정은 동기화가 네이버로 옮김
  };
  var API = 'https://www.googleapis.com/calendar/v3';
  var SCOPE = 'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events';
  var $ = function (id) { return document.getElementById(id); };

  var today = new Date(); today.setHours(0, 0, 0, 0);
  var view = new Date(today.getFullYear(), today.getMonth(), 1);
  var sel = new Date(today);
  var token = null, cals = [], events = [], loadSeq = 0;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function parseDay(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function msg(t) { $('sc-msg').hidden = !t; $('sc-msg').textContent = t || ''; }

  // ── 구글 캘린더 API ──
  function api(path, opt) {
    opt = opt || {};
    var url = API + path, headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    else url += (url.indexOf('?') < 0 ? '?' : '&') + 'key=' + encodeURIComponent(CONFIG.apiKey);
    return fetch(url, { method: opt.method || 'GET', headers: headers, body: opt.body }).then(function (r) {
      if (r.status === 401 && token) { signOut(); throw new Error('로그인이 만료되었습니다. 다시 로그인해 주세요.'); }
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); });
      return r.json();
    });
  }
  function toEvent(it, cal) {
    var allDay = !!(it.start && it.start.date);
    var s = allDay ? parseDay(it.start.date) : new Date(it.start.dateTime);
    var e = allDay ? parseDay(it.end.date) : new Date(it.end.dateTime);
    return { title: it.summary || '(제목 없음)', loc: it.location || '', start: s, end: e, allDay: allDay, cal: cal };
  }
  function gridRange() {
    var first = addDays(view, -view.getDay());
    return [first, addDays(first, 42)];
  }
  function load() {
    var seq = ++loadSeq, r = gridRange();
    if (!cals.length) { render(); return; }
    var q = '/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=' + encodeURIComponent(r[0].toISOString()) + '&timeMax=' + encodeURIComponent(r[1].toISOString());
    Promise.all(cals.map(function (c) {
      return api('/calendars/' + encodeURIComponent(c.id) + q).then(function (j) {
        return (j.items || []).filter(function (it) { return it.status !== 'cancelled'; }).map(function (it) { return toEvent(it, c); });
      }).catch(function (err) { msg(c.name + ' 캘린더를 읽지 못했습니다. ' + err.message); return []; });
    })).then(function (lists) {
      if (seq !== loadSeq) return;
      events = [].concat.apply([], lists).sort(function (a, b) { return a.start - b.start; });
      render();
    });
  }
  function eventsOn(d) {
    var a = d, b = addDays(d, 1);
    return events.filter(function (e) { return e.start < b && e.end > a; });
  }

  // ── 그리기 ──
  function render() {
    $('sc-title').textContent = view.getFullYear() + '년 ' + (view.getMonth() + 1) + '월';
    var grid = $('sc-grid'), r = gridRange();
    grid.innerHTML = '';
    for (var d = r[0]; d < r[1]; d = addDays(d, 1)) {
      var c = document.createElement('div'), list = eventsOn(d);
      c.className = 'sc-day-c' + (d.getMonth() !== view.getMonth() ? ' other' : '') + (+d === +today ? ' today' : '') +
        (+d === +sel ? ' sel' : '') + (d.getDay() === 0 ? ' sun' : '');
      var b = document.createElement('b'); b.textContent = d.getDate(); c.appendChild(b);
      list.slice(0, 3).forEach(function (e) {
        var s = document.createElement('span');
        s.className = 'sc-chip'; s.style.setProperty('--c', e.cal.color); s.textContent = e.title;
        c.appendChild(s);
      });
      if (list.length > 3) { var m = document.createElement('span'); m.className = 'sc-more'; m.textContent = '+' + (list.length - 3); c.appendChild(m); }
      c.dataset.day = ymd(d);
      grid.appendChild(c);
    }
    renderDay();
  }
  function renderDay() {
    var wd = '일월화수목금토'[sel.getDay()];
    $('sc-day-t').textContent = (+sel === +today ? '오늘 · ' : '') + (sel.getMonth() + 1) + '월 ' + sel.getDate() + '일 (' + wd + ')';
    var ul = $('sc-day-list'), list = eventsOn(sel);
    ul.innerHTML = '';
    if (!list.length) { ul.innerHTML = '<li class="empty">일정이 없습니다.</li>'; return; }
    list.forEach(function (e) {
      var li = document.createElement('li'), i = document.createElement('i'), t = document.createElement('time'), s = document.createElement('span');
      i.style.setProperty('--c', e.cal.color);
      t.textContent = e.allDay ? '하루 종일' : hm(e.start) + ' ~ ' + hm(e.end);
      s.textContent = e.title;
      if (e.loc) { var sm = document.createElement('small'); sm.textContent = e.loc; s.appendChild(sm); }
      li.appendChild(i); li.appendChild(t); li.appendChild(s); ul.appendChild(li);
    });
  }
  $('sc-grid').addEventListener('click', function (ev) {
    var c = ev.target.closest('.sc-day-c'); if (!c) return;
    sel = parseDay(c.dataset.day); $('f-date').value = c.dataset.day;
    if (sel.getMonth() !== view.getMonth()) { view = new Date(sel.getFullYear(), sel.getMonth(), 1); load(); } else render();
  });
  $('sc-prev').onclick = function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); load(); };
  $('sc-next').onclick = function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); load(); };
  $('sc-today').onclick = function () { view = new Date(today.getFullYear(), today.getMonth(), 1); sel = new Date(today); load(); };

  // ── 방문자: 「공개」 캘린더만 ──
  function publicMode() {
    token = null;
    $('sc-who').textContent = '공개 일정만 보입니다.';
    $('sc-add').hidden = true;
    $('sc-login').textContent = '구글로 로그인';
    if (CONFIG.apiKey && CONFIG.publicId) { cals = [{ id: CONFIG.publicId, name: '공개', color: '#f2a33a' }]; load(); }
    else { cals = []; msg('캘린더 연결을 준비하고 있습니다.'); render(); }
  }

  // ── 본인: 구글 로그인(토큰은 이 탭에서 1시간만, sessionStorage) ──
  var tokenClient = null;
  function signIn() {
    if (!window.google || !google.accounts) { msg('구글 로그인 도구를 불러오는 중입니다. 잠시 뒤 다시 눌러 주세요.'); return; }
    if (!tokenClient) tokenClient = google.accounts.oauth2.initTokenClient({ client_id: CONFIG.clientId, scope: SCOPE, callback: function (r) {
      if (r.error) { msg('로그인하지 못했습니다: ' + r.error); return; }
      sessionStorage.setItem('sc-token', JSON.stringify({ t: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 }));
      ownerMode(r.access_token);
    } });
    tokenClient.requestAccessToken();
  }
  function signOut() {
    if (token && window.google && google.accounts) google.accounts.oauth2.revoke(token, function () {});
    sessionStorage.removeItem('sc-token');
    publicMode();
  }
  function ownerMode(t) {
    token = t; msg('');
    $('sc-login').textContent = '로그아웃';
    api('/users/me/calendarList?minAccessRole=writer').then(function (j) {
      cals = (j.items || []).map(function (c) { return { id: c.id, name: c.summaryOverride || c.summary, color: c.backgroundColor || '#f2a33a', primary: !!c.primary }; });
      $('sc-who').textContent = '내 캘린더 ' + cals.length + '개를 모두 보고 있습니다.';
      fillCalSelect();
      $('sc-add').hidden = false;
      load();
    }).catch(function (err) { msg(err.message); });
  }
  function fillCalSelect() {
    var s = $('f-cal'); s.innerHTML = '';
    cals.filter(function (c) { return c.name !== CONFIG.mirrorName; }).forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.id;
      o.textContent = c.primary ? '구글 (기본)' : c.name === CONFIG.outboxName ? '네이버 (30분 안에 옮겨짐)' : c.id === CONFIG.publicId ? '공개 (누구나 봄)' : c.name;
      if (c.primary) o.selected = true;
      s.appendChild(o);
    });
  }
  $('sc-login').onclick = function () { if (token) signOut(); else signIn(); };

  // ── 일정 추가 ──
  $('f-allday').onchange = function () { $('f-times').hidden = this.checked; };
  $('sc-add').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var day = $('f-date').value, body = { summary: $('f-title').value.trim(), location: $('f-loc').value.trim() || undefined };
    if ($('f-allday').checked) {
      body.start = { date: day }; body.end = { date: ymd(addDays(parseDay(day), 1)) };
    } else {
      var st = $('f-start').value, en = $('f-end').value;
      if (en <= st) { $('f-msg').textContent = '끝나는 시각이 시작보다 늦어야 합니다.'; return; }
      body.start = { dateTime: day + 'T' + st + ':00', timeZone: 'Asia/Seoul' };
      body.end = { dateTime: day + 'T' + en + ':00', timeZone: 'Asia/Seoul' };
    }
    var btn = this.querySelector('button'); btn.disabled = true; $('f-msg').textContent = '추가하고 있습니다.';
    api('/calendars/' + encodeURIComponent($('f-cal').value) + '/events', { method: 'POST', body: JSON.stringify(body) })
      .then(function () { $('f-msg').textContent = '추가했습니다.'; $('f-title').value = ''; $('f-loc').value = ''; sel = parseDay(day); load(); })
      .catch(function (err) { $('f-msg').textContent = '추가하지 못했습니다. ' + err.message; })
      .then(function () { btn.disabled = false; });
  });

  // ── 시작 ──
  $('f-date').value = ymd(today);
  if (CONFIG.clientId) {
    $('sc-login').hidden = false;
    var gs = document.createElement('script'); gs.src = 'https://accounts.google.com/gsi/client'; gs.async = true; document.head.appendChild(gs);
  }
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem('sc-token')); } catch (e) {}
  if (saved && saved.exp > Date.now()) ownerMode(saved.t); else publicMode();
})();
