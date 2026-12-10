# 네이버 캘린더(CalDAV)를 구글 「네이버」 캘린더로 복사하고, 구글 「네이버로 보내기」 일정을 네이버로 옮기는 동기화 스크립트
"""GitHub Actions(.github/workflows/naver-sync.yml)가 30분마다 실행한다.

환경변수 (GitHub Secrets)
  NAVER_ID, NAVER_APP_PASSWORD  네이버 아이디와 앱 비밀번호(2단계 인증 뒤 발급)
  GOOGLE_SA_JSON                서비스 계정 키 JSON 전체
  GCAL_MIRROR_ID                구글 「네이버」 캘린더 ID (네이버 복사본)
  GCAL_OUTBOX_ID                구글 「네이버로 보내기」 캘린더 ID
  NAVER_CAL_NAME                (선택) 옮겨 넣을 네이버 캘린더 이름. 없으면 첫 캘린더

python3 scripts/naver_sync.py         동기화
python3 scripts/naver_sync.py --dry   바꿀 내용만 출력
"""
import hashlib
import json
import os
import sys
import uuid
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
CALDAV_URL = 'https://caldav.calendar.naver.com'
GAPI = 'https://www.googleapis.com/calendar/v3'
PAST_DAYS, FUTURE_DAYS = 30, 365
REQUIRED = ['NAVER_ID', 'NAVER_APP_PASSWORD', 'GOOGLE_SA_JSON', 'GCAL_MIRROR_ID', 'GCAL_OUTBOX_ID']


# ── 순수 변환 (tests/naver_sync_check.py가 검사) ──
def _when(v):
    """date 또는 datetime → 구글 start/end 값. 시간대 없는 시각은 한국 시각으로 본다."""
    if isinstance(v, datetime):
        if v.tzinfo is None:
            v = v.replace(tzinfo=KST)
        return {'dateTime': v.isoformat(), 'timeZone': 'Asia/Seoul'}
    return {'date': v.isoformat()}


def event_key(uid, start):
    return f'{uid}|{start.isoformat()}'


def to_gbody(uid, summary, start, end, location='', description=''):
    """네이버 일정 하나 → 구글 일정 본문(복사본 표시·변경 감지용 해시 포함)."""
    if end is None:
        end = start + (timedelta(hours=1) if isinstance(start, datetime) else timedelta(days=1))
    body = {'summary': summary or '(제목 없음)', 'start': _when(start), 'end': _when(end)}
    if location:
        body['location'] = location
    if description:
        body['description'] = description
    h = hashlib.sha1(json.dumps(body, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    body['extendedProperties'] = {'private': {'naverKey': event_key(uid, start), 'naverHash': h}}
    return body


def plan(naver, google):
    """naver: {key: 구글 본문}, google: {key: (구글 일정 id, 해시)} → (추가, 수정, 삭제) 목록."""
    inserts = [b for k, b in naver.items() if k not in google]
    patches = [(google[k][0], b) for k, b in naver.items()
               if k in google and google[k][1] != b['extendedProperties']['private']['naverHash']]
    deletes = [gid for k, (gid, _) in google.items() if k not in naver]
    return inserts, patches, deletes


def _ical_when(name, g):
    if 'date' in g:
        return f'{name};VALUE=DATE:{g["date"].replace("-", "")}'
    dt = datetime.fromisoformat(g['dateTime'].replace('Z', '+00:00')).astimezone(timezone.utc)
    return f'{name}:{dt.strftime("%Y%m%dT%H%M%SZ")}'


def _esc(s):
    return s.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\n', '\\n')


def to_ical(gev, uid=None):
    """구글 일정 → 네이버에 넣을 VCALENDAR 문자열."""
    lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//choijc79//naver-sync//KO', 'BEGIN:VEVENT',
             f'UID:{uid or uuid.uuid4()}@choijc79.github.io',
             'DTSTAMP:' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ'),
             _ical_when('DTSTART', gev['start']), _ical_when('DTEND', gev['end']),
             'SUMMARY:' + _esc(gev.get('summary', '(제목 없음)'))]
    if gev.get('location'):
        lines.append('LOCATION:' + _esc(gev['location']))
    if gev.get('description'):
        lines.append('DESCRIPTION:' + _esc(gev['description']))
    lines += ['END:VEVENT', 'END:VCALENDAR']
    return '\r\n'.join(lines) + '\r\n'


# ── 네이버 (CalDAV) ──
def naver_client():
    import caldav
    return caldav.DAVClient(url=CALDAV_URL, username=os.environ['NAVER_ID'], password=os.environ['NAVER_APP_PASSWORD'])


def read_naver(calendars, start, end):
    out = {}
    for cal in calendars:
        for obj in cal.search(start=start, end=end, event=True, expand=True):
            for c in obj.icalendar_instance.walk('VEVENT'):
                s = c.decoded('DTSTART')
                e = c.decoded('DTEND') if c.get('DTEND') else (s + c.decoded('DURATION') if c.get('DURATION') else None)
                body = to_gbody(str(c.get('UID')), str(c.get('SUMMARY', '')), s, e,
                                str(c.get('LOCATION', '')), str(c.get('DESCRIPTION', '')))
                out[body['extendedProperties']['private']['naverKey']] = body
    return out


# ── 구글 ──
def google_session():
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    info = json.loads(os.environ['GOOGLE_SA_JSON'])
    creds = service_account.Credentials.from_service_account_info(info, scopes=['https://www.googleapis.com/auth/calendar'])
    return AuthorizedSession(creds)


def g_list(s, cal_id, start, end):
    items, page = [], None
    while True:
        params = {'timeMin': start.isoformat(), 'timeMax': end.isoformat(), 'singleEvents': 'true', 'maxResults': 2500}
        if page:
            params['pageToken'] = page
        r = s.get(f'{GAPI}/calendars/{cal_id}/events', params=params)
        r.raise_for_status()
        j = r.json()
        items += j.get('items', [])
        page = j.get('nextPageToken')
        if not page:
            return items


def main():
    dry = '--dry' in sys.argv
    missing = [k for k in REQUIRED if not os.environ.get(k)]
    if missing:
        print('설정이 없어 건너뜁니다:', ', '.join(missing))
        return
    now = datetime.now(KST)
    start, end = now - timedelta(days=PAST_DAYS), now + timedelta(days=FUTURE_DAYS)
    mirror, outbox = os.environ['GCAL_MIRROR_ID'], os.environ['GCAL_OUTBOX_ID']
    gs = google_session()
    cals = naver_client().principal().calendars()
    if not cals:
        sys.exit('네이버 캘린더를 찾지 못했습니다.')

    # 1) 「네이버로 보내기」 → 네이버 (넣은 뒤 구글 쪽은 지움)
    name = os.environ.get('NAVER_CAL_NAME')
    target = next((c for c in cals if name and c.name == name), cals[0])
    sent = 0
    for gev in g_list(gs, outbox, now - timedelta(days=365), now + timedelta(days=FUTURE_DAYS * 2)):
        if dry:
            print('[네이버로]', gev.get('summary'))
            continue
        target.save_event(to_ical(gev))
        gs.delete(f'{GAPI}/calendars/{outbox}/events/{gev["id"]}').raise_for_status()
        sent += 1

    # 2) 네이버 → 구글 「네이버」 복사본
    naver = read_naver(cals, start, end)
    google = {}
    for g in g_list(gs, mirror, start, end):
        p = g.get('extendedProperties', {}).get('private', {})
        if p.get('naverKey'):
            google[p['naverKey']] = (g['id'], p.get('naverHash'))
    ins, pat, dele = plan(naver, google)
    if dry:
        print(f'[복사] 추가 {len(ins)} · 수정 {len(pat)} · 삭제 {len(dele)}')
        return
    for b in ins:
        gs.post(f'{GAPI}/calendars/{mirror}/events', json=b).raise_for_status()
    for gid, b in pat:
        gs.put(f'{GAPI}/calendars/{mirror}/events/{gid}', json=b).raise_for_status()
    for gid in dele:
        r = gs.delete(f'{GAPI}/calendars/{mirror}/events/{gid}')
        if r.status_code not in (200, 204, 410):
            r.raise_for_status()
    print(f'네이버로 보냄 {sent} · 복사본 추가 {len(ins)} · 수정 {len(pat)} · 삭제 {len(dele)}')


if __name__ == '__main__':
    main()
