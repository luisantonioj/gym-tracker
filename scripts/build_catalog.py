import json, sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
m = json.load(open(os.path.join(src, 'manifest.json')))
mine = [
 ('dumbbell-squat','Dumbbell Squat','goblet-squat','Quads','Dumbbell'),
 ('dumbbell-chest-press','Dumbbell Chest Press','dumbbell-bench-press','Chest','Dumbbell'),
 ('incline-dumbbell-chest-press','Incline Dumbbell Chest Press','incline-dumbbell-press','Chest','Dumbbell'),
 ('chest-fly','Chest Fly','pec-deck','Chest','Machine'),
 ('triceps-pushdown','Triceps Pushdown','rope-tricep-pushdown','Triceps','Cable'),
 ('triceps-pushdown-bar','Triceps Pushdown (bar)','tricep-pushdown','Triceps','Cable'),
 ('overhead-dumbbell-triceps-extension','Overhead Dumbbell Triceps Extension','dumbbell-overhead-tricep-extension','Triceps','Dumbbell'),
 ('shoulder-press','Shoulder Press','machine-shoulder-press','Shoulders','Machine'),
 ('lat-pulldown','Lat Pulldown','lat-pulldown','Lats','Cable'),
 ('seated-cable-row','Seated Cable Row','seated-row','Back','Cable'),
 ('triangle-seated-cable-row','Seated Cable Row (triangle grip)','seated-row','Back','Cable'),
 ('lateral-raise','Lateral Raise','lateral-raise','Shoulders','Dumbbell'),
 ('reverse-fly','Reverse Fly','reverse-pec-deck','Rear Delts','Machine'),
 ('decline-crunch','Decline Crunch','decline-sit-up','Core','Bench'),
 ('vertical-knee-raise','Vertical Knee Raise','captains-chair-knee-raise','Core','Bodyweight'),
 ('leg-curl','Leg Curl','seated-leg-curl','Hamstrings','Machine'),
 ('leg-extension','Leg Extension','leg-extension','Quads','Machine'),
 ('calf-raise','Calf Raise','calf-raise','Calves','Machine'),
 ('bicep-curl','Bicep Curl','bicep-curl','Biceps','Dumbbell'),
 ('bicep-curl-vertical','Bicep Curl (vertical)','hammer-curl','Biceps','Dumbbell'),
 ('abs','Abs','crunch','Core','Bodyweight'),
]
out = [{'id':i,'name':n,'img':s,'muscle':mu,'equip':eq,'type':'weight_reps','mine':True} for i,n,s,mu,eq in mine]
ids = {o['id'] for o in out}
for e in m:
    if e['slug'] in ids: continue
    out.append({'id':e['slug'],'name':e['name'],'img':e['slug'],'muscle':e['primaryMuscle'],'equip':e['equipment'],'type':e['exerciseType']})
json.dump(out, open(os.path.join(dst,'data','exercises.json'),'w'), separators=(',',':'))
for e in m:
    d = os.path.join(dst,'assets',e['slug']); os.makedirs(d, exist_ok=True)
    for k in (1,2,3): shutil.copy(os.path.join(src,'assets',e['slug'],f'frame-{k}.svg'), d)
print(len(out), 'exercises')
print(' '.join(sorted({s for _,_,s,_,_ in mine})))
