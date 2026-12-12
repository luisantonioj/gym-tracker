import openpyxl, json, sys, datetime, re
src, out = sys.argv[1], sys.argv[2]
ws = openpyxl.load_workbook(src)['8-Week Tracker']
MAP = {  # sheet name (lower) -> (id, display name, illustration slug)
 'dumbbell squats':'dumbbell-squat','dumbell squat':'dumbbell-squat',
 'dumbbell chest press':'dumbbell-chest-press','dumbell chest press':'dumbbell-chest-press',
 'inclined dumbell chest press':'incline-dumbbell-chest-press',
 'chest fly':'chest-fly','triceps pushdown':'triceps-pushdown','triceps pushdown (stick)':'triceps-pushdown-bar',
 'overhead dumbell ?':'overhead-dumbbell-triceps-extension','shoulder press':'shoulder-press',
 'lat pulldown':'lat-pulldown','seated cable row':'seated-cable-row','triangle seated cable row':'triangle-seated-cable-row',
 'lateral raise':'lateral-raise','reverse fly':'reverse-fly','decline crunch':'decline-crunch',
 'vertical knee raise':'vertical-knee-raise','leg curl':'leg-curl','leg extension':'leg-extension',
 'calf raise':'calf-raise','bicep curl':'bicep-curl','bicep curl (vertical)':'bicep-curl-vertical','abs':'abs'}
def wparse(v):
    if v is None: return 0,'lbs'
    if isinstance(v,(int,float)): return float(v),'lbs'
    m = re.match(r'\s*([\d.]+)\s*(kg|lbs?)?', str(v).lower())
    if not m: return 0,'lbs'
    return float(m.group(1)), ('kg' if m.group(2)=='kg' else 'lbs')
def rparse(v):
    if v is None: return None
    m = re.search(r'\d+', str(v)); return int(m.group()) if m else None
rows = list(ws.iter_rows(min_row=2, values_only=True))
runs, cur, cues, skipped = [], [], {}, 0
def flush():
    global cur
    if cur: runs.append(cur); cur = []
prev_key = None
for r in rows:
    week, date, day, workout, ex = r[0], r[1], r[2], r[3], r[4]
    if workout == 'Optional': continue
    if not ex:
        if any(x not in (None, False, 3, 3.0, 12, 12.0, 'Full Body', '3') for x in (r[7], r[8], r[11])): skipped += 1
        flush(); prev_key=None; continue
    key = (date, day)
    if cur and key != prev_key and (date or day): flush()
    prev_key = key
    eid = MAP[ex.strip().lower()]
    if r[14]: cues[eid] = r[14].strip()
    cur.append(r)
flush()
start = datetime.date(2026, 8, 24)  # Monday of week 1
DOW = {'Monday':0,'Tuesday':1,'Wednesday':2,'Thursday':3,'Friday':4,'Saturday':5,'Sunday':6}
OFFS = [1,3,5,6,0,2,4]
per_week, sessions = {}, []
for i, run in enumerate(runs):
    w = int(run[0][0] or 1); d = run[0][1]
    k = per_week.get(w, 0); per_week[w] = k + 1
    est = False
    if isinstance(d, datetime.datetime): dt = d.date()
    else:
        est = True
        off = DOW.get(run[0][2], OFFS[k % 7])
        dt = start + datetime.timedelta(days=7*(w-1) + off)
    items = []
    for r in run:
        eid = MAP[r[4].strip().lower()]
        val, unit = wparse(r[7]); reps = rparse(r[8]); nsets = int(float(r[5] or 3))
        note = (r[11] or '').strip()
        if re.fullmatch(r'[-\s]*', note): note = ''
        sets = [{'w': val, 'u': unit, 'r': reps if reps is not None else 0, 'done': reps is not None} for _ in range(nsets)]
        items.append({'ex': eid, 'note': note, 'target': int(r[6] or 12), 'sets': sets})
    sessions.append({'id': f'imp{i+1}', 'date': dt.isoformat(), 'week': w, 'est': est, 'items': items, 'note': '', 'imported': True})
# avoid two sessions on same date
seen = {}
for s in sessions:
    d = datetime.date.fromisoformat(s['date'])
    while d.isoformat() in seen: d += datetime.timedelta(days=1)
    seen[d.isoformat()] = 1; s['date'] = d.isoformat()
json.dump({'sessions': sessions, 'cues': cues, 'skippedRows': skipped}, open(out,'w'), indent=1)
print(len(sessions), 'sessions; skipped unnamed rows:', skipped)
for s in sessions: print(s['date'], s['est'], 'W%d'%s['week'], [it['ex'] for it in s['items']][:3], len(s['items']))
