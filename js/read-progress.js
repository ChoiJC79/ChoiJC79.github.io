// 지식 탭 카드별로 읽은 비율을 localStorage에 저장하고 그라데이션 채움으로 보여주는 공통 스크립트
(function () {
  var list = document.getElementById('list');
  if (!list || typeof V === 'undefined') return;

  var KEY = 'read-progress', TICK = 800; // 두 번 연속(0.8초 이상) 보인 곳까지만 읽은 것으로 친다
  var UNITS = '.meta,h3,.guest,.one,.v-brief,.v-metrics,summary,.v-sec-head,.pts li,blockquote,.kw,.admin,' +
              '.uk-year,.uk-a p,.uk-b b,.uk-b p,.vd-side p';
  var ids = V.map(function (v) { return v.id || v.y + ' ' + v.t; });
  var saved = {}, prev = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }

  var style = document.createElement('style');
  style.textContent =
    '[data-rp]{background-image:linear-gradient(90deg,color-mix(in srgb,var(--accent) 4%,transparent),' +
    'color-mix(in srgb,var(--accent) 13%,transparent) var(--rp),transparent var(--rp))}' +
    '#list>[data-rp]{position:relative}' +
    '#list>[data-done]::before{content:"✓ 다 읽음";position:absolute;top:8px;right:12px;font-size:11px;font-weight:600;color:var(--accent)}' +
    '.rp-sum{display:flex;gap:10px;align-items:center;margin:14px 0;font-size:13px}' +
    '.rp-sum span{flex:1;padding:6px 10px;border:1px solid var(--border);border-radius:6px}' +
    '.rp-sum button{font:inherit;background:none;color:var(--muted);border:1px solid var(--border);border-radius:6px;padding:6px 10px;cursor:pointer}';
  document.head.appendChild(style);

  var sum = document.createElement('div');
  sum.className = 'rp-sum';
  sum.innerHTML = '<span data-rp></span><button type="button">읽음 초기화</button>';
  var header = document.querySelector('.wrap > header');
  if (header) header.appendChild(sum);
  else document.querySelector('.kn-tabs').after(sum);

  function key(card) {
    if (card.id) return card.id.slice(2); // "v-영상id"
    var year = card.querySelector('.uk-year');
    return year && parseInt(year.textContent, 10) + ' ' + card.querySelector('h3').textContent;
  }
  function paint() {
    for (var i = 0; i < list.children.length; i++) {
      var card = list.children[i], k = key(card), r = saved[k] || 0;
      if (!k) continue;
      card.toggleAttribute('data-rp', r > 0);
      card.toggleAttribute('data-done', r >= 1);
      card.style.setProperty('--rp', r * 100 + '%');
    }
    var done = ids.filter(function (id) { return saved[id] >= 1; }).length;
    sum.firstChild.textContent = '전체 ' + ids.length + '개 중 ' + done + '개 읽음';
    sum.firstChild.style.setProperty('--rp', (ids.length ? done / ids.length * 100 : 0) + '%');
  }

  // 화면 아래 끝보다 위에 있는 본문 글자 수 비율. 접힌 details 안은 세지 않되 전체 글자 수에는 넣는다.
  function seen(card, limit) {
    var box = card.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= limit) return 0;
    var read = 0, total = 0;
    card.querySelectorAll(UNITS).forEach(function (el) {
      var len = el.textContent.length;
      total += len;
      if (el.tagName !== 'SUMMARY' && el.closest('details:not([open])')) return;
      var r = el.getBoundingClientRect();
      if (r.height) read += len * Math.max(0, Math.min(1, (limit - r.top) / r.height));
    });
    return total ? read / total : 0;
  }

  setInterval(function () {
    if (document.hidden) { prev = {}; return; }
    var bottomBar = document.getElementById('mqb');
    var limit = innerHeight - (bottomBar ? bottomBar.offsetHeight : 0);
    var now = {}, changed = false;
    for (var i = 0; i < list.children.length; i++) {
      var card = list.children[i], k = key(card);
      if (!k) continue;
      now[k] = seen(card, limit);
      var r = Math.min(now[k], prev[k] || 0);
      r = r >= 0.98 ? 1 : Math.floor(r * 100) / 100;
      if (r > (saved[k] || 0)) { saved[k] = r; changed = true; }
    }
    var vd = document.getElementById('vd');
    if (vd && vd.open) {
      var mc = vd.querySelector('[data-id^="v-"],[data-rk]');
      if (mc) {
        var mk = mc.hasAttribute('data-rk') ? mc.getAttribute('data-rk') : mc.getAttribute('data-id').slice(2);
        var vr = vd.getBoundingClientRect();
        now[mk] = Math.max(now[mk] || 0, seen(mc, Math.min(innerHeight, vr.bottom)));
        var mr = Math.min(now[mk], prev[mk] || 0);
        mr = mr >= 0.98 ? 1 : Math.floor(mr * 100) / 100;
        if (mr > (saved[mk] || 0)) { saved[mk] = mr; changed = true; }
      }
    }
    prev = now;
    if (changed) { save(); paint(); }
  }, TICK);

  sum.lastChild.onclick = function () {
    if (!confirm('이 페이지의 읽음 표시를 모두 지울까요?')) return;
    ids.forEach(function (id) { delete saved[id]; });
    prev = {};
    save();
    paint();
  };

  new MutationObserver(paint).observe(list, { childList: true }); // 검색·필터·정렬로 다시 그려질 때
  paint();
})();
