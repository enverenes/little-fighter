"""Sevrin audio. Uses CC0 Kenney Sci-fi + Impact packs; original pressure synthesis.
python3 tools/sevrin-audio.py /tmp/sevrin-scifi /tmp/lf-boss-audio/impacts /tmp/sevrin-voices
Voices: optional WAVs rendered by tools/kokoro-lines.mjs, bm_daniel (Kokoro Apache-2.0).
"""
import json, pathlib, sys, shutil
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parents[1]
source=(ROOT/'tools/incantations.py').read_text()
d={'__file__':str(ROOT/'tools/incantations.py'),'__name__':'sevrin_dsp'}
exec(compile(source[:source.index("if not os.environ.get('KOKORO_DIR')")],'incantations.py','exec'),d)
SR=d['SR'];mix=d['mix'];load=d['load'];hp=d['hp'];lp=d['lp'];write=d['write_mp3'];reverb=d['reverb']
scifi,impact=map(pathlib.Path,sys.argv[1:3]);out=ROOT/'public/audio/sfx'
rng=np.random.default_rng(7749)
def sample(pack,name,pitch=0):return d['repitch'](load(pack/'Audio'/name),pitch)
def pulse(length=.65):
 t=np.arange(int(SR*length))/SR
 body=(np.sin(2*np.pi*(132*t-35*t*t))+.3*np.sin(2*np.pi*396*t))*np.exp(-t*9)
 air=lp(hp(rng.normal(0,1,len(t)),600),6500)*np.exp(-t*22)
 return body*.5+air*.2
def master(x):
 x=hp(x,65);x=np.tanh(x*.9);x*=.73/(np.max(np.abs(x))+1e-9)
 n=min(int(SR*.06),len(x)//3);x[-n:]*=np.linspace(1,0,n);x[:132]*=np.linspace(0,1,132)
 return x
field=sample(scifi,'forceField_002.ogg',-5)
metal=sample(impact,'impactMetal_heavy_000.ogg',-3)
engine=sample(scifi,'spaceEngineSmall_000.ogg',-2)
t=np.arange(int(SR*1.2))/SR;u=t/1.2
charge=(np.sin(2*np.pi*(110*t+75*t*t))*.22+lp(rng.normal(0,1,len(t)),2200)*.12)*u**2
release=mix(pulse(.9),metal*.6)
cues={
'boss_arrive_sevrin':(mix(field*.45,np.pad(pulse(),(int(SR*.2),0))),'forceField_002.ogg'),
'boss_phase_sevrin':(mix(engine[:int(SR*1.8)]*.5,pulse(1.2)),'spaceEngineSmall_000.ogg'),
'boss_pulse_sevrin':(release,'impactMetal_heavy_000.ogg'),
'ult_charge_sevrin':(charge,'original synthesis'),
'ult_release_sevrin':(release,'impactMetal_heavy_000.ogg'),
'sevrin_needle':(mix(field[:int(SR*.4)]*.25,d['repitch'](pulse(.35),7)),'forceField_002.ogg'),
'sevrin_vice':(mix(metal*.4,np.pad(metal*.3,(int(SR*.08),0)),pulse(.65)),'impactMetal_heavy_000.ogg'),
'sevrin_backpressure':(mix(field[:int(SR*.35)]*.18,d['repitch'](pulse(.4),-5)*.6),'forceField_002.ogg'),
}
sources={}
for key,(x,file) in cues.items():
 x=master(reverb(x,.35,4200,-20))
 write(x,out/(key+'.mp3'))
 sources[key]={'source':file,'license':'CC0-1.0' if file!='original synthesis' else 'Original','packs':['https://kenney.nl/assets/sci-fi-sounds','https://kenney.nl/assets/impact-sounds'],'processing':'Pitch, filtering, short room, layered original pressure pulse; deterministic seed 7749','duration':round(len(x)/SR,3),'peak':round(float(np.max(np.abs(x))),3)}
(out/'sevrin-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
shutil.copyfile(scifi/'License.txt',out/'sevrin-scifi-LICENSE.txt')
if len(sys.argv)>3:
 voices=pathlib.Path(sys.argv[3]);vout=ROOT/'public/audio/performed'
 index=json.loads((vout/'index.json').read_text());provenance=json.loads((vout/'sources.json').read_text())
 lines={'intro':'You are already out of time.','phase':'Then I will be precise.','ultimate':'Every second accounted for.','quote':'Precision is a courtesy.'}
 for cue,line in lines.items():
  x=d['trim'](load(voices/(cue+'.wav')));x=d['eq'](hp(x,90),2200,1.3)
  x=reverb(x,.38,3600,-23);x=d['limit'](x*d['db'](-14-d['k_weighted_db'](x)))
  key='sevrin_'+cue;write(x,vout/(key+'.mp3'));index[key]='/audio/performed/'+key+'.mp3'
  provenance[key]=f'Original line: {line} | Kokoro-82M Apache-2.0, bm_daniel, speed .98; dry composed delivery, light room/EQ. No cloned voice.'
 (vout/'index.json').write_text(json.dumps(index,indent=2)+'\n');(vout/'sources.json').write_text(json.dumps(provenance,indent=2)+'\n')
 (vout/'sevrin-voices-LICENSE.txt').write_text('Original Sevrin dialogue synthesized locally using Kokoro-82M, Apache-2.0. Voice bm_daniel. https://huggingface.co/hexgrad/Kokoro-82M\nNo franchise audio or voice cloning. See sources.json.\n')
print('Wrote 8 Sevrin sound cues and optional four voices.')
