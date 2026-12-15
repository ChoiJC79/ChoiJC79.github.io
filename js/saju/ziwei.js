'use strict';
/* ============================================================
   자미두수(紫微斗數) 명반: 표준 안성법(安星法)
   닥터사주(drsaju-opensource, MIT)의 ziwei.ts 구조(12궁·사화·대한·유년)를 참고했으나,
   그쪽 코드는 12궁 방향·염정/파군 위치·우필·지공/지겁·대한 방향이 표준과 달라
   계산은 표준 공식으로 다시 작성했다.

   ponytail: 14주성 + 녹존·경양·타라 + 문창·문곡·좌보·우필·천괴·천월 + 지공·지겁만 배치.
   화성·영성, 별 밝기(묘왕) 표는 유파 차이가 커서 뺐다. 필요하면 그때 추가.
   ponytail: 윤달생은 같은 숫자 달로 본다(유파에 따라 15일 이후는 다음 달로 보기도 함).
   ============================================================ */

const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
// 명궁부터 역행(지지 -1)으로 배치
const PALACES = ['명궁', '형제궁', '부처궁', '자녀궁', '재백궁', '질액궁', '천이궁', '노복궁', '관록궁', '전택궁', '복덕궁', '부모궁'];
const JU = { '水': ['수이국', 2], '木': ['목삼국', 3], '金': ['금사국', 4], '土': ['토오국', 5], '火': ['화육국', 6] };
// 연간 사화: [화록, 화권, 화과, 화기]
const SIHUA = {
  '甲': ['염정', '파군', '무곡', '태양'], '乙': ['천기', '천량', '자미', '태음'],
  '丙': ['천동', '천기', '문창', '염정'], '丁': ['태음', '천동', '천기', '거문'],
  '戊': ['탐랑', '태음', '우필', '천기'], '己': ['무곡', '탐랑', '천량', '문곡'],
  '庚': ['태양', '무곡', '태음', '천동'], '辛': ['거문', '태양', '문곡', '문창'],
  '壬': ['천량', '자미', '좌보', '무곡'], '癸': ['파군', '거문', '태음', '탐랑']
};
const SIHUA_NAMES = ['화록', '화권', '화과', '화기'];
const MAIN_STARS = ['자미', '천기', '태양', '무곡', '천동', '염정', '천부', '태음', '탐랑', '거문', '천상', '천량', '칠살', '파군'];
const LUCUN = { '甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳', '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子' };
const KUI_YUE = { // [천괴, 천월]
  '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'],
  '丙': ['亥', '酉'], '丁': ['亥', '酉'], '辛': ['午', '寅'], '壬': ['卯', '巳'], '癸': ['卯', '巳']
};

const mod = (n, k) => ((n % k) + k) % k;

/** 궁 천간: 오호둔(五虎遁). 연간으로 寅궁 천간을 정하고 순행 */
function palaceGan(yearGanIdx, zhiIdx) {
  const start = [2, 4, 6, 8, 0][yearGanIdx % 5];
  return (start + mod(zhiIdx - 2, 12)) % 10;
}

/** 자미성 위치: (음력일 + x)가 국수로 나누어떨어지는 최소 x, 몫 q → 寅에서 q-1 순행 후 x 홀수면 x만큼 역행, 짝수면 순행 */
function ziweiPos(ju, lunarDay) {
  let x = 0;
  while ((lunarDay + x) % ju !== 0) x++;
  const base = 2 + (lunarDay + x) / ju - 1;
  return mod(x % 2 ? base - x : base + x, 12);
}

/**
 * @param {object} p
 *   yearGan       음력 연간(설날 기준)
 *   lunarMonth    1~12 (윤달은 같은 숫자)
 *   lunarDay      1~30
 *   hourZhi       시지 (사주 시주와 같은 글자)
 *   gender        '남' | '여'
 *   birthYear     양력 출생 연도 (대한 시작 연도 계산용)
 *   nayin(ganzhi) 납음 문자열을 돌려주는 함수 (예: '海中金')
 */
function createChart(p) {
  const yg = GAN.indexOf(p.yearGan);
  const h = ZHI.indexOf(p.hourZhi);
  const m = p.lunarMonth;

  const ming = mod(2 + (m - 1) - h, 12);   // 寅에서 생월 순행, 생시 역행
  const shen = mod(2 + (m - 1) + h, 12);   // 寅에서 생월 순행, 생시 순행

  const mingGanZhi = GAN[palaceGan(yg, ming)] + ZHI[ming];
  const nayin = p.nayin(mingGanZhi);
  const [juName, ju] = JU[nayin.slice(-1)];

  const palaces = PALACES.map((name, i) => {
    const z = mod(ming - i, 12);
    return { name, zhi: ZHI[z], ganZhi: GAN[palaceGan(yg, z)] + ZHI[z], isShen: z === shen, stars: [] };
  });
  const at = (zIdx) => palaces.find(x => x.zhi === ZHI[mod(zIdx, 12)]);
  const place = (name, zIdx) => at(zIdx).stars.push({ name });

  // 14주성
  const zw = ziweiPos(ju, p.lunarDay);
  [['자미', 0], ['천기', -1], ['태양', -3], ['무곡', -4], ['천동', -5], ['염정', -8]].forEach(([n, o]) => place(n, zw + o));
  const tf = mod(4 - zw, 12); // 천부: 寅申 축으로 자미와 대칭
  [['천부', 0], ['태음', 1], ['탐랑', 2], ['거문', 3], ['천상', 4], ['천량', 5], ['칠살', 6], ['파군', 10]].forEach(([n, o]) => place(n, tf + o));

  // 보좌성
  place('문창', 10 - h);           // 戌에서 시 역행
  place('문곡', 4 + h);            // 辰에서 시 순행
  place('좌보', 4 + (m - 1));      // 辰에서 월 순행
  place('우필', 10 - (m - 1));     // 戌에서 월 역행
  place('천괴', ZHI.indexOf(KUI_YUE[p.yearGan][0]));
  place('천월', ZHI.indexOf(KUI_YUE[p.yearGan][1]));
  const lc = ZHI.indexOf(LUCUN[p.yearGan]);
  place('녹존', lc); place('경양', lc + 1); place('타라', lc - 1);
  place('지겁', 11 + h);           // 亥에서 시 순행
  place('지공', 11 - h);           // 亥에서 시 역행

  applySihua(palaces, p.yearGan, true); // 생년 사화

  // 대한: 명궁에서 시작, 양남음녀 순행 / 음남양녀 역행. 나이는 세는나이(한국 나이)
  const yangYear = yg % 2 === 0;
  const forward = (yangYear && p.gender === '남') || (!yangYear && p.gender === '여');
  const daxian = [];
  for (let k = 0; k < 12; k++) {
    const pal = at(forward ? ming + k : ming - k);
    daxian.push({
      ageStart: ju + 10 * k, ageEnd: ju + 10 * k + 9,
      startYear: p.birthYear + ju + 10 * k - 1,
      palace: pal.name, ganZhi: pal.ganZhi,
      mainStars: pal.stars.filter(s => MAIN_STARS.includes(s.name)).map(s => s.name)
    });
  }

  return {
    mingGong: { zhi: ZHI[ming], ganZhi: mingGanZhi },
    shenGong: { zhi: ZHI[shen], palace: at(shen).name },
    wuXingJu: { name: juName, number: ju, nayin },
    palaces, daxian,
    note: '나이는 세는나이 기준. 화성·영성, 별 밝기(묘왕)는 계산하지 않음.'
  };
}

/** 천간 하나의 사화가 어느 궁의 어느 별에 붙는지. mark=true면 별에 표시도 남김 */
function applySihua(palaces, gan, mark) {
  const out = {};
  SIHUA[gan].forEach((star, i) => {
    const pal = palaces.find(x => x.stars.some(s => s.name === star));
    if (!pal) return;
    if (mark) pal.stars.find(s => s.name === star).siHua = SIHUA_NAMES[i];
    out[SIHUA_NAMES[i]] = { star, palace: pal.name };
  });
  return out;
}

/** 유년(流年): 그해 지지 궁이 유년 명궁, 그해 천간으로 사화. 그해의 대한도 함께 */
function liunian(chart, birthYear, targetYear) {
  const gan = GAN[mod(targetYear - 4, 10)];
  const zhi = ZHI[mod(targetYear - 4, 12)];
  const age = targetYear - birthYear + 1;
  return {
    year: targetYear, ganZhi: gan + zhi, age,
    mingGongAt: chart.palaces.find(x => x.zhi === zhi).name,
    siHua: applySihua(chart.palaces, gan, false),
    daxian: chart.daxian.find(d => age >= d.ageStart && age <= d.ageEnd) || null
  };
}

// node에서는 require, 브라우저에서는 window.Ziwei
if (typeof module !== 'undefined' && module.exports) module.exports = { createChart, liunian, ziweiPos };
else window.Ziwei = { createChart, liunian, ziweiPos };
