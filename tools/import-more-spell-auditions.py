#!/usr/bin/env python3
"""Append the next three audition sources, preserving previous listening decisions.
Usage: python3 tools/import-more-spell-auditions.py /tmp/lf-more-spells
"""
import hashlib, json, pathlib, re, shutil, subprocess, sys, tempfile, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]
INPUT = pathlib.Path(sys.argv[1])
OUT = ROOT / 'public/audio/audition/spells'
manifest = json.loads((OUT / 'clips.json').read_text())
reviews = json.loads((OUT / 'reviews.json').read_text())
PACKS = [
 dict(id='renvgate', title='Dramatic Magic', author='RenVGate', url='https://renvgate.itch.io/human-dramatic-magic-french', license='Royalty-free personal / commercial use', licenseUrl='https://renvgate.itch.io/human-dramatic-magic-french', note='50 human-recorded female dark-magic phrases, in English with a French accent. Reverb is already in the originals.', suggestedHeroes=['glasswitch']),
 dict(id='frosthardr', title='Arcane Incantations', author='frosthardr', url='https://freesound.org/people/frosthardr/sounds/553453/', license='CC0', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/', note='Mysterious incantation phrases. Separate takes are cut at quiet pauses; the complete recording is also available. Public HQ MP3 preview; original WAV requires login.', suggestedHeroes=['kade']),
 dict(id='darkfemme', title='Dark Femme · Aggressive', author='topmademarti', url='https://topmademarti.itch.io/dark-femme-aggressive', license='Free personal / commercial use; no resale or redistribution as-is', licenseUrl='https://topmademarti.itch.io/dark-femme-aggressive', note='18 acted boss taunts and combat reactions. These are dialogue calls rather than spell incantations. Credit appreciated.', suggestedHeroes=['glasswitch']),
]
ids = {p['id'] for p in PACKS}
manifest['packs'] = [p for p in manifest['packs'] if p['id'] not in ids]
manifest['clips'] = [c for c in manifest['clips'] if c['pack'] not in ids]
clips = []
def probe(path):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(path)],text=True))
def convert(pack, raw, source, code, title, voice, start=None, end=None):
 fx = (f'atrim=start={start}:end={end},asetpts=PTS-STARTPTS,' if start is not None else '')
 fx += 'silenceremove=start_periods=1:start_duration=0.005:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_duration=0.01:start_threshold=-50dB,areverse,afade=t=in:d=0.003,areverse,afade=t=in:d=0.015,areverse'
 stats = subprocess.run(['ffmpeg','-v','info','-i',str(raw),'-af',fx+',volumedetect','-f','null','-'],capture_output=True,text=True,check=True).stderr
 peak = float(re.search(r'max_volume: ([-\d.]+) dB',stats)[1])
 dest = OUT / (code.lower()+'.mp3')
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(raw),'-ac','1','-ar','44100','-af',fx+f',volume={-3-peak:.2f}dB','-q:a','2',str(dest)],check=True)
 clip = dict(code=code,pack=pack['id'],title=title,voice=voice,reviewStatus=('approved' if code in reviews.get('approved', []) else 'rejected' if code in reviews.get('rejected', []) else 'unreviewed'),sourceFile=source,suggestedHeroes=pack['suggestedHeroes'],path='/audio/audition/spells/'+dest.name,seconds=round(probe(dest),3))
 if start is not None: clip['sourceRangeSeconds'] = [round(start,3),round(end,3)]
 clips.append(clip)
with tempfile.TemporaryDirectory() as tmp:
 for pack in PACKS:
  if pack['id'] in reviews.get('packFeedback', {}):
   pack['feedback']=reviews['packFeedback'][pack['id']]
   pack['reviewStatus']='approved' if pack['id']=='renvgate' else 'rejected'
  pack['downloadedOn']='2026-10-07' if pack['id']=='frosthardr' else '2026-10-06'
  retained = ROOT/'artwork/audio-sources'/pack['id']; retained.mkdir(parents=True,exist_ok=True)
  if pack['id'] != 'frosthardr':
   source = next((INPUT/pack['id']).glob('*.zip'))
   if source.resolve() != (retained/source.name).resolve(): shutil.copy2(source,retained/source.name)
   with zipfile.ZipFile(source) as z:
    members = [n for n in z.namelist() if n.lower().endswith('.wav') and '__MACOSX' not in n]
    members.sort(key=lambda n: int(pathlib.PurePosixPath(n).stem.split('.')[0]) if pack['id']=='renvgate' else n)
    for i,n in enumerate(members,1):
     raw=pathlib.Path(tmp)/'clip.wav';raw.write_bytes(z.read(n))
     stem=pathlib.PurePosixPath(n).stem
     title = re.sub(r'^\d+\.\s*','',stem) if pack['id']=='renvgate' else stem.replace('_',' ').replace('-2',' · alternate')
     convert(pack,raw,n,('RV' if pack['id']=='renvgate' else 'DF')+f'{i:02}',title,'French accent' if pack['id']=='renvgate' else 'Boss taunt')
    pack['totalRecordings']=len(members)
  else:
   source = INPUT/'frosthardr/553453-hq.mp3'
   if not source.exists():
    pack['totalRecordings']=0;pack['auditionCount']=0;pack['unavailable']=True;pack['note']='Download pending: Freesound is returning errors. Use the original recording link to listen on Freesound.'
    continue
   if source.resolve() != (retained/source.name).resolve(): shutil.copy2(source,retained/source.name)
   pack['sourceFormat']='Public Freesound HQ MP3 preview'
   pack['previewUrl']='https://cdn.freesound.org/previews/553/553453_2196245-hq.mp3'
   for filename in ['archived-source-page.html','preview-url.txt','download-url.txt']:
    if (INPUT/'frosthardr'/filename).exists() and (INPUT/'frosthardr'/filename).resolve() != (retained/filename).resolve(): shutil.copy2(INPUT/'frosthardr'/filename,retained/filename)
   duration=probe(source)
   log=subprocess.run(['ffmpeg','-v','info','-i',str(source),'-af','silencedetect=noise=-38dB:d=0.55','-f','null','-'],capture_output=True,text=True,check=True).stderr
   silences=[]; pending=None
   for line in log.splitlines():
    m=re.search(r'silence_start: ([\d.]+)',line)
    if m:pending=float(m[1])
    m=re.search(r'silence_end: ([\d.]+)',line)
    if m and pending is not None:silences.append((pending,float(m[1])));pending=None
   cuts=[0]+[(a+b)/2 for a,b in silences if a>0.2 and b<duration-0.2]+[duration]
   i=0
   for a,b in zip(cuts,cuts[1:]):
    if b-a<0.5:continue
    i+=1;convert(pack,source,source.name,f'FA{i:02}',f'Arcane phrase · take {i:02}','Arcane voice',a,b)
   convert(pack,source,source.name,'FA00','Complete recording · all takes','Complete recording')
   pack['totalRecordings']=1
  pack['sourceName']=source.name;pack['sourceSha256']=hashlib.sha256(source.read_bytes()).hexdigest()
  pack['auditionCount']=sum(c['pack']==pack['id'] for c in clips)
  (retained/'SOURCE.md').write_text(f"# {pack['title']}\n\nAuthor: {pack['author']}\nSource: {pack['url']}\nDownloaded free: {pack['downloadedOn']}.\nLicense: {pack['license']}\nTerms: {pack['licenseUrl']}\nSource SHA-256: {pack['sourceSha256']}\n\n{pack['note']}\n\nAudition conversion: quiet-edge trimming, brief fades, peak level matching and mono MP3. No pitch changes, synthesis, time stretching or added reverb. Source ranges: public/audio/audition/spells/clips.json. No gameplay assignments.\n")
manifest['packs']+=PACKS;manifest['clips']+=clips
(OUT/'clips.json').write_text(json.dumps(manifest,indent=2)+'\n')
license_path=OUT/'LICENSE.txt';old=license_path.read_text().split('Additional auditions — 6 October 2026')[0].rstrip()
license_path.write_text(old+'\n\nAdditional auditions — 6 October 2026\n\n'+'\n\n'.join(f"{p['title']} by {p['author']}\n{p['url']}\n{p['license']}\n{p['licenseUrl']}\nChanges: quiet-edge trim, brief fades, peak level matching, mono MP3; Freesound recording split into phrases. No pitch change or added reverb." for p in PACKS)+'\n')
print(f'Added {len(clips)} auditions. Previous reviews preserved; gameplay voices unchanged.')
