// 바탕화면 일정 위젯의 icalBuddy 출력 해석 검사: node tests/schedule_widget.check.js
const assert = require('assert'), fs = require('fs');
const src = fs.readFileSync(__dirname + '/../widgets/schedule.widget/index.jsx', 'utf8');
const body = src.split('// @parse-start')[1].split('// @parse-end')[0];
const parse = new Function(body + '; return parse;')();
const S = ' :: ';
const out = [
  '2026-12-10 at 16:30 - 18:00 :: 수학 학원 (글로리) (me@example.com)',
  '2026-12-10 at 17:00 - 18:30 :: 과학 학원 (me@example.com) :: 제천시 장락동',
  '2026-10-30 - 2027-02-27 :: 겨울 축제 (가족)',
  '2026-11-09 at 00:00 - 2026-12-12 at 00:00 :: 논문 심사 기간 (학위)',
  '2026-12-24 :: 성탄 (네이버)',
  '쓸모없는 줄', ''
].join('\n');
const r = parse(out, S);
assert.strictEqual(r.length, 5);
assert.deepStrictEqual(r[0], { sd: '2026-12-10', st: '16:30', ed: '2026-12-10', et: '18:00', title: '수학 학원 (글로리)', cal: 'me@example.com', loc: '' });
assert.strictEqual(r[1].loc, '제천시 장락동');
assert.deepStrictEqual([r[2].sd, r[2].ed, r[2].st], ['2026-10-30', '2027-02-27', '']);
assert.deepStrictEqual([r[3].st, r[3].ed, r[3].et], ['00:00', '2026-12-12', '00:00']);
assert.deepStrictEqual([r[4].sd, r[4].ed, r[4].cal], ['2026-12-24', '2026-12-24', '네이버']);
console.log('schedule_widget.check: OK');
