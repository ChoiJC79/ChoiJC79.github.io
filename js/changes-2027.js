// 2027년 달라지는 제도 시리즈 허브 검색·상태 필터 (연재 카드와 핵심 숫자 표를 함께 거른다)
(function () {
  'use strict';

  var q = document.getElementById('c27-q');
  var fbtns = Array.prototype.slice.call(document.querySelectorAll('.fbtn'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.ep-card'));
  var rows = Array.prototype.slice.call(document.querySelectorAll('#c27-summary tbody tr'));
  var count = document.getElementById('c27-count');
  var state = { filter: 'all', q: '' };

  function norm(s) { return (s || '').replace(/\s+/g, '').toLowerCase(); }
  function matchStatus(statuses) {
    if (state.filter === 'all') return true;
    return statuses.split(/\s+/).indexOf(state.filter) !== -1;
  }
  function apply() {
    var nq = norm(state.q);
    var shown = 0;
    cards.forEach(function (el) {
      var okStatus = matchStatus(el.getAttribute('data-statuses') || '');
      var okText = !nq || norm(el.textContent).indexOf(nq) !== -1 || norm(el.getAttribute('data-keywords')).indexOf(nq) !== -1;
      var show = okStatus && okText;
      el.classList.toggle('is-hidden', !show);
      if (show) shown++;
    });
    var rcount = 0;
    rows.forEach(function (tr) {
      var okStatus = matchStatus(tr.getAttribute('data-status') || '');
      var okText = !nq || norm(tr.textContent).indexOf(nq) !== -1;
      var show = okStatus && okText;
      tr.classList.toggle('is-hidden', !show);
      if (show) rcount++;
    });
    if (count) count.textContent = '연재 ' + shown + '편 · 핵심 숫자 ' + rcount + '건 표시';
  }

  fbtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      fbtns.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.filter = btn.getAttribute('data-filter') || 'all';
      apply();
    });
  });

  if (q) {
    q.addEventListener('input', function () { state.q = q.value; apply(); });
  }
  apply();
})();
