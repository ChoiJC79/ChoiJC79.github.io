// 바탕화면 「오늘」 위젯의 사이트 글·일정 해석과 정년 계산 검사: node tests/home_widget.check.js
const assert = require('assert'), fs = require('fs'), root = __dirname + '/../';
const src = fs.readFileSync(root + 'widgets/home.widget/index.jsx', 'utf8');
const body = src.split('// @parse-start')[1].split('// @parse-end')[0];
const { parseCal, parsePosts, retire } = new Function(body + '; return { parseCal, parsePosts, retire };')();
const grep = (f, k) => fs.readFileSync(root + f, 'utf8').split('\n').filter((l) => l.includes(k)).join('\n');

// 실제 column.html·guides.html에서 글을 읽어 날짜 내림차순으로 정렬하는지
const posts = parsePosts(grep('column.html', 'class="col-item'), grep('guides.html', 'class="col-card'));
assert.ok(posts.filter((p) => p.kind === '칼럼').length >= 10);
assert.ok(posts.filter((p) => p.kind === '가이드').length >= 10);
for (let i = 1; i < posts.length; i++) assert.ok(posts[i - 1].date >= posts[i].date);
for (const p of posts) { assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/); assert.ok(p.title && !p.title.includes('&')); }
const nim = posts.find((p) => p.url.includes('직위에님자'));
assert.strictEqual(nim.title, "직위에 '님' 자를 붙이는 현상");
for (const p of posts.filter((p) => p.kind === '칼럼')) assert.ok(fs.existsSync(root + p.url.slice(1)), p.url);

// 일정 해석은 schedule.widget과 같은 형식
const r = parseCal('2026-12-22 at 09:00 - 10:00 :: 간부회의 (업무) :: 시청\n2026-12-20 - 2026-12-31 :: 축제 (가족)\n잡음', ' :: ');
assert.deepStrictEqual([r.length, r[0].st, r[0].title, r[0].loc, r[1].ed], [2, '09:00', '간부회의', '시청', '2026-12-31']);

// 정년·연금 계산은 build_retire.py와 같은 값 (1979.11생, 2007.1 임용)
const t = retire(new Date(2026, 11, 22), [1979, 11], [2007, 1]);
assert.deepStrictEqual([t.ry, t.rm, t.sy, t.sm, t.age, t.left, t.served], [2039, 12, 2044, 11, 65, 156, 239]);
assert.strictEqual(t.dRetire, Math.round((new Date(2039, 11, 31) - new Date(2026, 11, 22)) / 864e5));
console.log('home_widget.check: OK (' + posts.length + '편, 최신 ' + posts[0].date + ' ' + posts[0].title + ')');
