// 블록 카세트 순수 로직(배치·줄 지우기·점수·회전) 검사: node tests/game.check.js
const assert = require('assert');
const G = require('../js/game.js');
const N = G.N, empty = () => new Array(N * N).fill(0);

// 회전: 일자 3칸은 2가지, 정사각형은 1가지, T는 4가지
assert.strictEqual(G.rotations(G.parse('###')).length, 2);
assert.strictEqual(G.rotations(G.parse('##|##')).length, 1);
assert.strictEqual(G.rotations(G.parse('.#.|###')).length, 4);

// 판 밖·겹침은 못 놓음
const b = empty(); b[0] = 1;
assert.ok(!G.canPlace(b, [[0, 0]], 0, 0));
assert.ok(!G.canPlace(b, [[0, 0], [0, 1]], 0, 7));
assert.ok(G.canPlace(b, [[0, 0]], 7, 7));

// 가로줄 하나 채우면 1줄 지워지고 판이 비면 올 클리어
const row = empty(); for (let c = 0; c < 7; c++) row[c] = 1;
let r = G.applyPlace(row, [[0, 0]], 0, 7, 2);
assert.strictEqual(r.lines, 1); assert.strictEqual(r.cleared.length, 8); assert.ok(r.allClear);

// 가로·세로가 겹치는 칸은 한 번만 지움 (15칸, 2줄)
const cross = empty();
for (let i = 1; i < N; i++) { cross[i] = 1; cross[i * N] = 1; }
r = G.applyPlace(cross, [[0, 0]], 0, 0, 0);
assert.strictEqual(r.lines, 2); assert.strictEqual(r.cleared.length, 15); assert.ok(r.allClear);

// 점수: 칸×10 + 줄점수×콤보 + 올클리어 3000
assert.strictEqual(G.pointsFor(3, 0, 0, false), 30);
assert.strictEqual(G.pointsFor(1, 2, 3, true), 10 + 300 * 3 + 3000);

// 새 세트는 빈 판에서 늘 놓을 수 있음
const t = G.newTray(empty());
assert.strictEqual(t.length, 3); assert.ok(t.some(p => G.fits(empty(), p.cells)));
console.log('game.check: OK');
