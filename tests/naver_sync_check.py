# 네이버↔구글 동기화의 변환·비교 계획 검사: python3 tests/naver_sync_check.py
import sys
from datetime import date, datetime, timedelta, timezone
sys.path.insert(0, 'scripts')
import naver_sync as ns

KST = timezone(timedelta(hours=9))

# 하루 종일: 끝 없으면 다음 날
b = ns.to_gbody('u1', '회의', date(2026, 12, 10), None)
assert b['start'] == {'date': '2026-12-10'} and b['end'] == {'date': '2026-12-11'}, b

# 시간대 없는 시각은 한국 시각, 끝 없으면 1시간
b = ns.to_gbody('u2', '강의', datetime(2026, 12, 10, 9, 0), None, '제천시청')
assert b['start']['dateTime'] == '2026-12-10T09:00:00+09:00', b
assert b['end']['dateTime'] == '2026-12-10T10:00:00+09:00', b
assert b['location'] == '제천시청'
key = b['extendedProperties']['private']['naverKey']
assert key == 'u2|2026-12-10T09:00:00', key

# 같은 내용이면 해시가 같고, 바뀌면 달라짐
same = ns.to_gbody('u2', '강의', datetime(2026, 12, 10, 9, 0), None, '제천시청')
moved = ns.to_gbody('u2', '강의', datetime(2026, 12, 10, 9, 0), None, '의림지')
h = lambda x: x['extendedProperties']['private']['naverHash']
assert h(b) == h(same) and h(b) != h(moved)

# 비교 계획: 새 일정 추가, 바뀐 일정 수정, 사라진 일정 삭제, 그대로면 손대지 않음
naver = {key: moved, 'new|x': ns.to_gbody('new', '새 일정', date(2026, 12, 24), None)}
google = {key: ('g1', h(b)), 'gone|y': ('g2', 'zzz')}
ins, pat, dele = ns.plan(naver, google)
assert [x['summary'] for x in ins] == ['새 일정'], ins
assert [p[0] for p in pat] == ['g1'], pat
assert dele == ['g2'], dele
assert ns.plan({key: same}, {key: ('g1', h(b))}) == ([], [], [])

# 구글 → 네이버 iCal: 시각은 UTC, 쉼표·세미콜론은 이스케이프
ical = ns.to_ical({'summary': '점심, 회의; 준비', 'start': {'dateTime': '2026-12-10T12:00:00+09:00'},
                   'end': {'dateTime': '2026-12-10T13:00:00+09:00'}}, uid='t')
assert 'DTSTART:20261210T030000Z' in ical and 'DTEND:20261210T040000Z' in ical, ical
assert r'SUMMARY:점심\, 회의\; 준비' in ical, ical
ical = ns.to_ical({'summary': '휴가', 'start': {'date': '2026-12-24'}, 'end': {'date': '2026-12-26'}}, uid='t')
assert 'DTSTART;VALUE=DATE:20261224' in ical and 'DTEND;VALUE=DATE:20261226' in ical
print('naver_sync_check: OK')
