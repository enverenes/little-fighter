"""Import the CC0 announcer and foley from the downloaded Kenney packs.
Usage: python3 tools/import-performed-audio.py /tmp/lf-audio-upgrade
Sources, license and per-file mappings are retained in public/audio/performed. Character voices come from
tools/incantations.py (ultimate lines); both scripts merge into the same index.json / sources.json.
"""
import pathlib,sys,subprocess,json,shutil,re
root=pathlib.Path(__file__).resolve().parents[1]
source=pathlib.Path(sys.argv[1]);out=root/'public/audio/performed';out.mkdir(exist_ok=True)
load=lambda f:json.loads((out/f).read_text()) if (out/f).exists() else {}
manifest=load('index.json');provenance=load('sources.json')
def convert(name,path,limit=1.4,level=-18):
    # Short dry performances, trimmed before normalisation, with click-free tails.
    fx=f'highpass=f=100,lowpass=f=10500,silenceremove=start_periods=1:start_duration=0.008:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_duration=0.015:start_threshold=-42dB,areverse,atrim=duration={limit},afade=t=in:d=0.004,areverse,afade=t=in:d=0.025,areverse,acompressor=threshold=0.16:ratio=2:attack=3:release=70:makeup=1,aresample=44100'
    if '/impact/' in str(path):
        fx=f'highpass=f=70,lowpass=f=11000,atrim=duration={limit},afade=t=in:d=0.001,areverse,afade=t=in:d=0.008,areverse,aresample=44100'
    stats=subprocess.run(['ffmpeg','-v','info','-i',str(path),'-af',fx+',volumedetect','-f','null','-'],capture_output=True,text=True,check=True).stderr
    mean=float(re.search(r'mean_volume: ([-\d.]+) dB',stats)[1]);peak=float(re.search(r'max_volume: ([-\d.]+) dB',stats)[1])
    gain=min(level-mean,-3-peak)
    fx+=f',volume={gain}dB,alimiter=limit=0.8:level=false'
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(path),'-af',fx,'-ac','1','-q:a','3',str(out/(name+'.mp3'))],check=True)
    manifest[name]='/audio/performed/'+name+'.mp3';provenance[name]=str(path.relative_to(source))
ann={'choose':'choose_your_character','round1':'round_1','round2':'round_2','final':'final_round','fight':'fight','ko':'game_over','perfect':'flawless_victory','youwin':'you_win','youlose':'you_lose','p1wins':'player_1','p2wins':'player_2'}
for key,clip in ann.items():convert('announcer_'+key,source/'fighter/Audio'/(clip+'.ogg'),3,-16)
foley={'hit_light':('impactPunch_medium',3,-20),'hit_heavy':('impactPunch_heavy',3,-17),'hit_crit':('impactPunch_heavy',2,-15),'block':('impactMetal_light',3,-22),'block_heavy':('impactMetal_medium',2,-19),'armor':('impactPlate_light',2,-22),'step':('footstep_concrete',4,-28),'body_fall':('impactSoft_heavy',2,-22)}
for name,(clip,count,level) in foley.items():
 for i in range(count):convert(f'{name}_{i+1}',source/'impact/Audio'/f'{clip}_{i:03d}.ogg',.65,level)
(out/'index.json').write_text(json.dumps(manifest,indent=2)+'\n');(out/'sources.json').write_text(json.dumps(provenance,indent=2)+'\n')
for key in ['fighter','impact']:shutil.copyfile(source/key/'License.txt',out/(key+'-LICENSE.txt'))
print(f'Imported {len(manifest)} recordings')
