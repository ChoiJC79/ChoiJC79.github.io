// 블록 카세트 게임 로직: 블록 생성·배치·줄 지우기·점수·콤보·기록·연출·효과음
(function () {
  'use strict';
  var N = 8;
  var COLORS = ['#f2a33a', '#f2cc4d', '#e2603f', '#a9c46a', '#7fb3c8', '#c9a0dc', '#e98aa0'];
  // [모양, 뽑힐 비중]  # = 칸, | = 줄바꿈
  var BASE = [
    ['#', 1], ['##', 3], ['###', 3], ['####', 2], ['#####', 1],
    ['##|##', 3], ['###|###', 2], ['###|###|###', 1],
    ['##|#.', 3], ['#..|###', 3], ['#..|#..|###', 2],
    ['.#.|###', 2], ['.##|##.', 2], ['#.|.#', 1]
  ];
  var COMBO_LIFE = 3; // 줄을 못 지우고 이만큼 놓으면 콤보가 끊긴다

  // ── 순수 로직 (node 검사용으로 밖에 내보냄) ──
  function parse(s) {
    var out = [];
    s.split('|').forEach(function (row, r) {
      for (var c = 0; c < row.length; c++) if (row[c] === '#') out.push([r, c]);
    });
    return out;
  }
  function norm(cells) {
    var mr = Math.min.apply(null, cells.map(function (x) { return x[0]; }));
    var mc = Math.min.apply(null, cells.map(function (x) { return x[1]; }));
    return cells.map(function (x) { return [x[0] - mr, x[1] - mc]; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  }
  function rotations(cells) {
    var seen = {}, out = [], cur = norm(cells);
    for (var k = 0; k < 4; k++) {
      var key = JSON.stringify(cur);
      if (!seen[key]) { seen[key] = 1; out.push(cur); }
      cur = norm(cur.map(function (x) { return [x[1], -x[0]]; }));
    }
    return out;
  }
  var SHAPES = BASE.map(function (b) { return { w: b[1], rots: rotations(parse(b[0])) }; });
  var TOTAL_W = SHAPES.reduce(function (s, x) { return s + x.w; }, 0);

  function makePiece(cells, color) {
    var h = 0, w = 0;
    cells.forEach(function (x) { h = Math.max(h, x[0] + 1); w = Math.max(w, x[1] + 1); });
    return { cells: cells, h: h, w: w, color: color };
  }
  function randomPiece() {
    var r = Math.random() * TOTAL_W, s = SHAPES[0];
    for (var i = 0; i < SHAPES.length; i++) { r -= SHAPES[i].w; if (r < 0) { s = SHAPES[i]; break; } }
    return makePiece(s.rots[Math.floor(Math.random() * s.rots.length)], Math.floor(Math.random() * COLORS.length));
  }
  function canPlace(board, cells, r0, c0) {
    return cells.every(function (x) {
      var r = r0 + x[0], c = c0 + x[1];
      return r >= 0 && r < N && c >= 0 && c < N && !board[r * N + c];
    });
  }
  function fits(board, cells) {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (canPlace(board, cells, r, c)) return true;
    return false;
  }
  // 블록을 놓고 꽉 찬 가로·세로줄을 지운 결과
  function applyPlace(board, cells, r0, c0, color) {
    var b = board.slice(), full = {}, lines = 0, cleared = [];
    cells.forEach(function (x) { b[(r0 + x[0]) * N + c0 + x[1]] = color + 1; });
    for (var r = 0; r < N; r++) {
      var rowFull = true;
      for (var c = 0; c < N; c++) if (!b[r * N + c]) { rowFull = false; break; }
      if (rowFull) { lines++; for (c = 0; c < N; c++) full[r * N + c] = 1; }
    }
    for (var cc = 0; cc < N; cc++) {
      var colFull = true;
      for (var rr = 0; rr < N; rr++) if (!b[rr * N + cc]) { colFull = false; break; }
      if (colFull) { lines++; for (rr = 0; rr < N; rr++) full[rr * N + cc] = 1; }
    }
    Object.keys(full).forEach(function (k) { cleared.push({ i: +k, v: b[k] }); b[k] = 0; });
    return { board: b, lines: lines, cleared: cleared, allClear: lines > 0 && b.every(function (v) { return !v; }) };
  }
  function lineScore(n) { return n <= 4 ? [0, 100, 300, 600, 1000][n] : 1000 + 500 * (n - 4); }
  function pointsFor(cellCount, lines, combo, allClear) {
    return cellCount * 10 + lineScore(lines) * Math.max(1, combo) + (allClear ? 3000 : 0);
  }
  // 놓을 자리가 하나도 없는 세트는 다시 뽑는다
  function newTray(board) {
    var t;
    for (var k = 0; k < 30; k++) {
      t = [randomPiece(), randomPiece(), randomPiece()];
      if (t.some(function (p) { return fits(board, p.cells); })) break;
    }
    return t;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { N: N, parse: parse, rotations: rotations, canPlace: canPlace, fits: fits, applyPlace: applyPlace, pointsFor: pointsFor, newTray: newTray, SHAPES: SHAPES };
    return;
  }

  // ── 화면 ──
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('bc-board'), trayEl = $('bc-tray'), fxEl = $('bc-fx');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cellEls = [], slotEls = [];
  var S = {}; // board, tray, score, combo, miss, newRec
  var busy = false, drag = null;
  var stats = Object.assign({ best: 0, bestCombo: 0, allClears: 0, games: 0 }, readJSON('bc-stats'));

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function saveStats() { localStorage.setItem('bc-stats', JSON.stringify(stats)); }
  function saveGame() { localStorage.setItem('bc-save', JSON.stringify(S)); }

  for (var i = 0; i < N * N; i++) { var d = document.createElement('div'); d.className = 'cell'; boardEl.appendChild(d); cellEls.push(d); }
  for (i = 0; i < 3; i++) {
    var s = document.createElement('div'); s.className = 'bc-slot'; s.dataset.i = i;
    s.addEventListener('pointerdown', startDrag);
    s.addEventListener('pointermove', moveDrag);
    s.addEventListener('pointerup', endDrag);
    s.addEventListener('pointercancel', endDrag);
    trayEl.appendChild(s); slotEls.push(s);
  }

  function pieceEl(p, size, gap) {
    var el = document.createElement('div');
    el.className = 'bc-piece';
    el.style.gridTemplateColumns = 'repeat(' + p.w + ',' + size + 'px)';
    el.style.gap = gap + 'px';
    var on = {};
    p.cells.forEach(function (x) { on[x[0] * 10 + x[1]] = 1; });
    for (var r = 0; r < p.h; r++) for (var c = 0; c < p.w; c++) {
      var b = document.createElement('i');
      b.style.width = b.style.height = size + 'px';
      if (on[r * 10 + c]) b.style.setProperty('--c', COLORS[p.color]); else b.className = 'x';
      el.appendChild(b);
    }
    return el;
  }

  function renderBoard() {
    S.board.forEach(function (v, k) {
      var el = cellEls[k];
      el.className = 'cell' + (v ? ' on' : '');
      if (v) el.style.setProperty('--c', COLORS[v - 1]); else el.style.removeProperty('--c');
    });
  }
  function renderTray() {
    var small = Math.min(18, Math.floor((trayEl.clientWidth / 3 - 16) / 5));
    S.tray.forEach(function (p, k) {
      var slot = slotEls[k];
      slot.innerHTML = '';
      slot.classList.remove('dead', 'lifted');
      if (!p) return;
      slot.appendChild(pieceEl(p, small, 2));
      if (!fits(S.board, p.cells)) slot.classList.add('dead');
    });
  }
  function renderHUD(bumped) {
    var sc = $('bc-score');
    sc.textContent = S.score;
    if (bumped && !reduced) { sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
    $('bc-best').textContent = Math.max(stats.best, S.score);
    var cb = $('bc-combo');
    cb.hidden = S.combo < 2;
    $('bc-combo-n').textContent = '×' + S.combo;
    var life = '';
    for (var k = 0; k < COMBO_LIFE; k++) life += '<i' + (k < COMBO_LIFE - S.miss ? '' : ' class="off"') + '></i>';
    $('bc-combo-life').innerHTML = life;
  }

  // ── 미리보기 ──
  function clearPreview() {
    cellEls.forEach(function (el, k) {
      if (el.classList.contains('ghost') || el.classList.contains('willclear')) {
        el.classList.remove('ghost', 'willclear');
        if (!S.board[k]) el.style.removeProperty('--c'); else el.style.setProperty('--c', COLORS[S.board[k] - 1]);
      }
    });
  }
  function showPreview(p, r0, c0) {
    clearPreview();
    var res = applyPlace(S.board, p.cells, r0, c0, p.color);
    p.cells.forEach(function (x) {
      var el = cellEls[(r0 + x[0]) * N + c0 + x[1]];
      el.classList.add('ghost'); el.style.setProperty('--c', COLORS[p.color]);
    });
    res.cleared.forEach(function (x) {
      var el = cellEls[x.i];
      el.classList.remove('ghost'); el.classList.add('willclear'); el.style.setProperty('--c', COLORS[p.color]);
    });
  }

  // ── 끌어 놓기 ──
  function startDrag(e) {
    var k = +e.currentTarget.dataset.i, p = S.tray[k];
    if (busy || !p || drag) return;
    unlockAudio();
    var r0 = cellEls[0].getBoundingClientRect(), r1 = cellEls[1].getBoundingClientRect();
    var size = r0.width, gap = r1.left - r0.right;
    var el = pieceEl(p, size, gap);
    var wrap = document.createElement('div');
    wrap.className = 'bc-drag'; wrap.appendChild(el);
    document.body.appendChild(wrap);
    drag = { k: k, p: p, wrap: wrap, pitch: size + gap, lift: e.pointerType === 'mouse' ? 0 : 1, r: null, c: null };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('lifted');
    sfx.pick();
    moveDrag(e);
  }
  function moveDrag(e) {
    if (!drag) return;
    var w = drag.wrap.offsetWidth, h = drag.wrap.offsetHeight;
    var x = e.clientX - w / 2;
    var y = drag.lift ? e.clientY - h - 48 : e.clientY - h / 2; // 손가락에 가리지 않게 위로 띄움
    drag.wrap.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    var o = cellEls[0].getBoundingClientRect();
    var c = Math.round((x - o.left) / drag.pitch), r = Math.round((y - o.top) / drag.pitch);
    if (canPlace(S.board, drag.p.cells, r, c)) {
      if (r !== drag.r || c !== drag.c) { drag.r = r; drag.c = c; showPreview(drag.p, r, c); }
    } else if (drag.r !== null) { drag.r = drag.c = null; clearPreview(); }
  }
  function endDrag(e) {
    if (!drag) return;
    var d0 = drag; drag = null;
    d0.wrap.remove();
    clearPreview();
    slotEls[d0.k].classList.remove('lifted');
    if (e.type === 'pointerup' && d0.r !== null) place(d0.k, d0.r, d0.c);
  }

  // ── 놓기·점수 ──
  function place(k, r0, c0) {
    var p = S.tray[k];
    var res = applyPlace(S.board, p.cells, r0, c0, p.color);
    S.board = res.board;
    S.tray[k] = null;
    if (res.lines) { S.combo++; S.miss = 0; }
    else if (++S.miss >= COMBO_LIFE) { S.combo = 0; S.miss = 0; }
    var pts = pointsFor(p.cells.length, res.lines, S.combo, res.allClear);
    S.score += pts;
    if (S.combo > stats.bestCombo) stats.bestCombo = S.combo;
    if (res.allClear) stats.allClears++;
    renderBoard();
    if (res.lines) celebrate(res, pts); else sfx.place();
    if (S.tray.every(function (x) { return !x; })) S.tray = newTray(S.board);
    renderTray();
    checkRecord();
    renderHUD(true);
    saveStats(); saveGame();
    if (!S.tray.some(function (x) { return x && fits(S.board, x.cells); })) {
      busy = true;
      setTimeout(gameOver, res.lines ? 1200 : 600);
    }
  }
  function checkRecord() {
    if (!S.newRec && stats.best > 0 && S.score > stats.best) {
      S.newRec = true;
      pop('NEW RECORD!', 'big', 0.2, 300);
      setTimeout(sfx.record, 300);
    }
  }

  // ── 연출 ──
  function celebrate(res, pts) {
    var n = res.lines;
    sfx.clear(n, S.combo);
    if (navigator.vibrate) navigator.vibrate(n > 1 ? [25, 40, 35] : 22);
    res.cleared.forEach(function (x) {
      var el = cellEls[x.i];
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    });
    if (!reduced) { burst(res.cleared); shake(Math.min(3 + n * 2, 12)); }
    var t = 0;
    if (n >= 2) { pop(n === 2 ? '더블!' : n === 3 ? '트리플!' : '울트라!', '', 0.38, t); t += 120; }
    if (S.combo >= 2) { pop('COMBO ×' + S.combo, '', 0.52, t); t += 120; }
    pop('+' + pts, 'pts', 0.66, t);
    if (res.allClear) { pop('올 클리어!', 'big', 0.3, 350); setTimeout(sfx.all, 350); }
  }
  function burst(cleared) {
    var per = cleared.length > 30 ? 2 : 4;
    cleared.forEach(function (x) {
      var r = cellEls[x.i].getBoundingClientRect();
      for (var j = 0; j < per; j++) {
        var b = document.createElement('i');
        b.className = 'bc-bit';
        b.style.background = COLORS[x.v - 1];
        b.style.left = (r.left + r.width / 2) + 'px';
        b.style.top = (r.top + r.height / 2) + 'px';
        fxEl.appendChild(b);
        var a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90;
        var dx = Math.cos(a) * dist, dy = Math.sin(a) * dist + 60;
        b.animate([
          { transform: 'translate(-50%,-50%) rotate(0deg) scale(1)', opacity: 1 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg) scale(.4)', opacity: 0 }
        ], { duration: 500 + Math.random() * 350, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' })
          .onfinish = (function (el) { return function () { el.remove(); }; })(b);
      }
    });
  }
  function shake(px) {
    boardEl.animate([
      { transform: 'translate(0,0)' },
      { transform: 'translate(' + (-px) + 'px,' + (px / 2) + 'px)' },
      { transform: 'translate(' + px * 0.7 + 'px,' + (-px / 2) + 'px)' },
      { transform: 'translate(' + (-px * 0.4) + 'px,0)' },
      { transform: 'translate(0,0)' }
    ], { duration: 260, easing: 'ease-out' });
  }
  function pop(text, cls, frac, delay) {
    var r = boardEl.getBoundingClientRect();
    var el = document.createElement('div');
    el.className = 'bc-pop ' + cls;
    el.textContent = text;
    el.style.top = (r.top + r.height * frac) + 'px';
    fxEl.appendChild(el);
    el.animate([
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.18 },
      { opacity: 1, transform: 'translate(-50%,-70%) scale(1)', offset: 0.75 },
      { opacity: 0, transform: 'translate(-50%,-95%) scale(1)' }
    ], { duration: reduced ? 900 : 1150, delay: delay, easing: 'ease-out', fill: 'both' }).onfinish = function () { el.remove(); };
  }

  // ── 효과음 (Web Audio로 직접 합성) ──
  var ac = null, muted = localStorage.getItem('bc-mute') === '1';
  function unlockAudio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, at, dur, type, vol, f2) {
    if (muted || !ac) return;
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  var sfx = {
    pick: function () { tone(520, 0, 0.05, 'triangle', 0.05); },
    place: function () { tone(190, 0, 0.09, 'triangle', 0.14, 90); },
    clear: function (n, combo) {
      tone(140, 0, 0.18, 'sine', 0.3, 45); // 쿵
      var base = 392 * Math.pow(2, Math.min(combo - 1, 8) / 12); // 콤보마다 반음씩 높게
      var steps = [0, 4, 7, 12, 16];
      for (var k = 0; k < Math.min(n + 1, 5); k++) tone(base * Math.pow(2, steps[k] / 12), 0.03 + k * 0.055, 0.16, 'square', 0.045);
    },
    all: function () { [523, 659, 784, 1047, 1319].forEach(function (f, k) { tone(f, k * 0.08, 0.45, 'triangle', 0.08); }); },
    record: function () { tone(1760, 0, 0.07, 'square', 0.05); tone(1760, 0.11, 0.07, 'square', 0.05); tone(2093, 0.22, 0.14, 'square', 0.05); },
    over: function () { tone(330, 0, 0.25, 'triangle', 0.1, 220); tone(220, 0.26, 0.5, 'triangle', 0.1, 110); }
  };
  var soundBtn = $('bc-sound');
  function soundLabel() { soundBtn.textContent = muted ? '🔇' : '🔊'; }
  soundBtn.addEventListener('click', function () {
    muted = !muted; localStorage.setItem('bc-mute', muted ? '1' : '0'); soundLabel(); unlockAudio();
  });
  soundLabel();

  // ── 시작·끝 ──
  function newGame() {
    var b = new Array(N * N).fill(0);
    S = { board: b, tray: newTray(b), score: 0, combo: 0, miss: 0, newRec: false };
    busy = false;
    renderBoard(); renderTray(); renderHUD(false);
    saveGame();
  }
  function gameOver() {
    sfx.over();
    var isNew = S.score > stats.best;
    stats.games++;
    if (isNew) stats.best = S.score;
    saveStats();
    localStorage.removeItem('bc-save');
    $('bc-over-score').textContent = S.score;
    $('bc-over-new').hidden = !isNew || S.score === 0;
    $('st-best').textContent = stats.best;
    $('st-combo').textContent = stats.bestCombo;
    $('st-clear').textContent = stats.allClears;
    $('st-games').textContent = stats.games;
    $('bc-over').hidden = false;
    $('bc-again').focus();
  }
  $('bc-again').addEventListener('click', function () { $('bc-over').hidden = true; unlockAudio(); newGame(); });

  // 하던 판이 있으면 이어서
  var saved = readJSON('bc-save');
  if (Array.isArray(saved.board) && saved.board.length === N * N && Array.isArray(saved.tray)) {
    S = saved;
    renderBoard(); renderTray(); renderHUD(false);
    if (!S.tray.some(function (x) { return x && fits(S.board, x.cells); })) { busy = true; gameOver(); }
  } else newGame();
  window.addEventListener('resize', renderTray);
})();
