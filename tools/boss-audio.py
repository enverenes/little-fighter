"""Original boss sound design: Kokoro voices + CC0 Kenney metal/glass/stone foley.
KOKORO_DIR=/tmp/lf-boss-audio python3 tools/boss-audio.py /tmp/lf-boss-audio/impacts
The speech model runs locally. Only final MP3 assets ship; provenance is saved.
"""
import json, os, pathlib, subprocess, sys, tempfile, shutil
import numpy as np

ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'public/audio/performed'
SFX=ROOT/'public/audio/sfx'
PACK=pathlib.Path(sys.argv[1])
src=(ROOT/'tools/incantations.py').read_text()
d={'__file__':str(ROOT/'tools/incantations.py'),'__name__':'boss_dsp'}
exec(compile(src[:src.index("if not os.environ.get('KOKORO_DIR')")],'incantations.py','exec'),d)
SR=d['SR'];load=d['load'];trim=d['trim'];lp=d['lp'];hp=d['hp'];mix=d['mix'];db=d['db'];shift=d['shift'];reverb=d['reverb'];write=d['write_mp3']
rng=np.random.default_rng(77431)
voices={
 'warden':('am_onyx',.89,-3.5,{'intro':'The bell tolls for you.','phase':'Your chains are mine.','ultimate':'Your sentence... is silence.','quote':'The sentence begins.'}),
 'glasswitch':('bf_emma',.94,-.5,{'intro':'I see every flaw.','phase':'Now... shatter.','ultimate':'Every shard... remembers.','quote':'A perfect fracture.'}),
 'regent':('bm_fable',.85,-2,{'intro':'The living have no place here.','phase':'The depths answer me.','ultimate':'Kneel... before the drowned.','quote':'The court awakens.'}),
}
def voice_fx(x,boss):
 x=d['eq'](hp(x,85),2800,2,.8)
 if boss=='warden':x=reverb(d['helmet'](x)+db(-15)*lp(shift(x,-7),850),2.5,2100,-10)
 elif boss=='glasswitch':x=reverb(d['chorus'](x,12,1.1,.35,.15),1.4,5800,-14)
 else:x=reverb(d['echo'](x+db(-18)*lp(shift(x,-12),900),.18,.3,-17,2000,2),2.7,2700,-11)
 x=x[:int(SR*3.8)].copy();n=int(SR*.16);x[-n:]*=np.linspace(1,0,n)
 return d['limit'](x*db(-14-d['k_weighted_db'](x)))

if '--sfx-only' not in sys.argv:
 if not os.environ.get('KOKORO_DIR'):raise SystemExit('Set KOKORO_DIR for local speech generation.')
 with tempfile.TemporaryDirectory() as folder:
  tmp=pathlib.Path(folder);jobs=[]
  for boss,(voice,speed,semis,lines) in voices.items():
   for cue,text in lines.items():jobs.append(dict(text=text,voice=voice,speed=speed,out=str(tmp/f'{boss}_{cue}.wav')))
  (tmp/'jobs.json').write_text(json.dumps(jobs))
  subprocess.run(['node',str(ROOT/'tools/kokoro-lines.mjs'),str(tmp/'jobs.json')],check=True)
  index=json.loads((OUT/'index.json').read_text());sources=json.loads((OUT/'sources.json').read_text())
  for boss,(voice,speed,semis,lines) in voices.items():
   for cue,text in lines.items():
    key=f'{boss}_{cue}';x=d['repitch'](trim(load(tmp/f'{key}.wav')),semis)
    write(voice_fx(x,boss),OUT/f'{key}.mp3')
    index[key]=f'/audio/performed/{key}.mp3';sources[key]=f'Original line: {text} | Kokoro-82M Apache-2.0, {voice}; boss-specific room/EQ/pitch.'
  (OUT/'index.json').write_text(json.dumps(index,indent=2)+'\n');(OUT/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')

def tone(t,hz,fall=0):return np.sin(2*np.pi*(hz*t+fall*t*t/2))
def impulse(length,root,kind):
 t=np.arange(int(SR*length))/SR
 if kind=='bell':return sum(tone(t,root*r)*a*np.exp(-t/dec) for r,a,dec in [(1,.7,1.0),(2.76,.27,.55),(5.41,.13,.3)])
 if kind=='glass':return sum(tone(t,root*r)*.18*np.exp(-t/(.7-i*.1)) for i,r in enumerate([1,1.42,2.17,3.01,4.37]))
 return sum(tone(t,root*r,-root*.2)*a*np.exp(-t/.65) for r,a in [(1,.55),(1.498,.3),(2.003,.2)])+lp(rng.normal(0,1,len(t)),1600)*np.exp(-t/.12)*.24
def foley(name,semis=0):return d['repitch'](load(PACK/'Audio'/name),semis)
def master(x,peak=.76):
 x=hp(x,45);x=np.tanh(x*1.2);x*=peak/(np.max(np.abs(x))+1e-9)
 n=min(len(x)//3,int(.18*SR));x[-n:]*=np.linspace(1,0,n);x[:int(.003*SR)]*=np.linspace(0,1,int(.003*SR))
 return x
sources={}
for boss,root,material in [('warden',73.42,'bell'),('glasswitch',440,'glass'),('regent',65.41,'deep')]:
 release={'warden':1.2,'glasswitch':1.4,'regent':1.5}[boss]
 t=np.arange(int(SR*(release+.04)))/SR;u=np.clip(t/release,0,1)
 swell=np.sin(u*np.pi/2)**2*np.clip((release+.04-t)/.07,0,1)
 choir=sum(tone(t,root*r,12*r)*a for r,a in [(1,.35),(1.498,.25),(2.01,.13)])
 noise=lp(hp(rng.normal(0,1,len(t)),350),4300 if boss=='glasswitch' else 1900)*.25
 charge=(choir+noise)*swell
 if boss=='warden':hit=foley('impactMetal_heavy_000.ogg',-6)
 elif boss=='glasswitch':hit=foley('impactGlass_heavy_000.ogg',-2)
 else:hit=foley('impactMining_000.ogg',-5)
 blast=mix(impulse(1.7,root,material),hit*.85)
 cues={f'ult_charge_{boss}':charge,f'ult_release_{boss}':blast,
       f'boss_arrive_{boss}':mix(impulse(2.2,root*.75,material),np.pad(hit*.4,(int(SR*.12),0))),
       f'boss_phase_{boss}':mix(impulse(1.8,root,material),impulse(1.4,root*1.5,material)*.32),
       f'boss_pulse_{boss}':mix(hit*.8,impulse(.7,root,material)*.5)}
 for name,x in cues.items():
  x=reverb(x,1.8 if boss!='glasswitch' else 1.1,2800 if boss!='glasswitch' else 6500,-13)
  write(master(x,.6 if 'charge' in name else .76),SFX/f'{name}.mp3');sources[name]=f'Original deterministic synthesis + Kenney Impact Sounds CC0: {boss}, {material}; processed impact {"metal" if boss=="warden" else "glass" if boss=="glasswitch" else "stone"}. '
  print(f'{name}: {len(x)/SR:.2f}s')
(SFX/'boss-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
shutil.copyfile(PACK/'License.txt',SFX/'boss-foley-LICENSE.txt')
(OUT/'boss-voices-LICENSE.txt').write_text('Original boss dialogue synthesized locally with Kokoro-82M (hexgrad), Apache-2.0. https://huggingface.co/hexgrad/Kokoro-82M\nVoices: Morrow am_onyx, Veyra bf_emma, Nacre bm_fable. No voice cloning or game recordings. Per-file provenance: sources.json.\n')
print('Boss voices and sound layers written.')
