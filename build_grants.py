# data/grants_2027.xlsx를 읽어 grants-2027.html(2027 공모·국고보조사업 검색 페이지)을 생성하는 스크립트
import json, re, sys, openpyxl

SRC = 'data/grants_2027.xlsx'
OUT = 'grants-2027.html'

def clean(s):
    return re.sub(r'\s*\n\s*', ' ', str(s or '')).strip()

def load():
    wb = openpyxl.load_workbook(SRC)
    items = []
    for no, name, dept, when, qty in wb.worksheets[0].iter_rows(min_row=2, values_only=True):
        if no is None:
            continue
        name = clean(name)
        new = name.endswith('_N')
        lines = [re.sub(r'^[•·]\s*', '', l.strip()) for l in str(qty or '').split('\n') if l.strip()]
        items.append({'no': no, 'name': name[:-2] if new else name, 'new': new,
                      'dept': dept, 'when': clean(when), 'qty': lines})
    deadlines, basis, on = [], [], None
    for r in wb.worksheets[1].iter_rows(values_only=True):
        a = r[0]
        if isinstance(a, str) and a.startswith('2. '): on = 'd'; continue
        if isinstance(a, str) and a.startswith('3. '): on = 'b'; continue
        if on == 'd' and isinstance(a, int):
            deadlines.append({'no': a, 'name': clean(r[1]), 'due': r[2], 'dept': r[3], 'qty': clean(r[4]), 'note': clean(r[5])})
        elif on == 'b' and a:
            basis.append(a.lstrip('• ').strip())
    return items, deadlines, basis

TEMPLATE = open('templates/grants-2027.tpl.html', encoding='utf-8').read()

def main():
    items, deadlines, basis = load()
    nos = {i['no'] for i in items}
    assert len(items) == len({i['no'] for i in items}), '구분 번호 중복'
    assert all(d['no'] in nos for d in deadlines), '마감 목록에 없는 구분 번호'
    data = json.dumps({'items': items, 'deadlines': deadlines, 'basis': basis}, ensure_ascii=False).replace('</', '<\\/')
    print(f'사업 {len(items)}건, 신규 {sum(i["new"] for i in items)}건, 부처 {len({i["dept"] for i in items})}곳, 마감 {len(deadlines)}건')
    if '--check' in sys.argv:
        return
    open(OUT, 'w', encoding='utf-8').write(TEMPLATE.replace('__DATA__', data))

main()
