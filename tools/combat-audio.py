#!/usr/bin/env python3
"""Original cinematic spell layers. No sampled game audio; deterministic DSP + stereo room.
Run: python3 tools/combat-audio.py. Requires numpy, scipy, ffmpeg.
Charge ends at the game's release frame: .5 s, or 1.6 s for Kade.
Existing spoken incantations remain a separate, intelligible layer in AudioBank.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
OUT = Path(__file__).resolve().parents[1] / 'public/audio/sfx'
rng = np.random.default_rng(2719)

def filt(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], btype='bandpass', fs=SR, output='sos'), x)

def tone(t, hz, glide=0):
    return np.sin(2*np.pi*(hz*t + glide*t*t/2))

def room(x, wet=.25, decay=.65):
    t=np.arange(int(SR*1.7))/SR
    ir=filt(rng.normal(0,1,len(t)),170,3800)*np.exp(-t/decay)
    ir[:int(.025*SR)]=0
    ir/=max(1, np.sqrt(np.sum(ir*ir)))
    tail=fftconvolve(x,ir)
    dry=np.pad(x,(0,len(tail)-len(x)))
    left=dry+wet*tail
    right=dry+wet*np.roll(tail,int(.019*SR))
    return np.stack([left,right],axis=1)

def save(name, x, wet=.25):
    y=room(x,wet)
    for c in range(2): y[:,c]=sosfilt(butter(2,35,btype='highpass',fs=SR,output='sos'),y[:,c])
    y=np.tanh(y*1.1)
    peak=np.max(np.abs(y)); y*=.70/max(peak,1e-8)
    fade=min(len(y),int(.18*SR));y[-fade:]*=np.linspace(1,0,fade)[:,None]
    y[:int(.004*SR)]*=np.linspace(0,1,int(.004*SR))[:,None]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','192k',str(OUT/(name+'.mp3'))],input=y.astype('<f4').tobytes(),check=True)
    print(f'{name}: {len(y)/SR:.2f}s, peak {20*np.log10(np.max(np.abs(y))):.1f} dBFS')

# Dark open fifths, detuned partials and inharmonic bells: a different identity per fighter.
profiles={'ronin':(146.83,.5, .18), 'kaito':(196,.5,.26), 'bastion':(98,.5,.12), 'kade':(130.81,1.6,.23), 'sora':(174.61,.5,.40)}
for name,(root,duration,wet) in profiles.items():
    t=np.arange(int((duration+.15)*SR))/SR
    u=np.clip(t/duration,0,1)
    swell=np.sin(u*np.pi/2)**2 * np.clip((duration+.1-t)/.1,0,1)
    # A bowed low choir and reverse metallic breath gather into the release.
    choir=sum(tone(t,root*r*(1+det),3*r)*a for r,a in [(1,.32),(1.5,.19),(2.002,.13),(3,.07)] for det in [-.003,.003])
    breath=filt(rng.normal(0,1,len(t)),350,2400 if name!='kaito' else 5200)
    bell=tone(t,root*4.73,-root*.5)*.07
    save('ult_charge_'+name,(choir+breath*.35+bell)*swell,wet)

    t=np.arange(int(1.35*SR))/SR
    body=sum(tone(t,root*r)*a*np.exp(-t/(.28+r*.09)) for r,a in [(1,.55),(2,.38),(3.01,.2),(4.76,.12)])
    crack=filt(rng.normal(0,1,len(t)),600,6500)*np.exp(-t/.055)*.85
    sub=tone(t,76,-24)*np.exp(-t/.20)*.22
    brass=np.tanh(tone(t,root)*2+tone(t,root*1.5))*.22*np.exp(-t/.3)
    if name=='sora':
        # Deep water pressure + glass overtones, rather than an explosion.
        crack=filt(rng.normal(0,1,len(t)),900,4200)*np.exp(-t/.15)*.30
        body+=sum(tone(t,root*r)*np.exp(-t/.65)*.12 for r in [3,5.01,7.02])
    if name=='kade':
        # Descending raptor-like harmonic cry above the golden impact.
        body+=tone(t,900,-420)*(.18+tone(t,31)*.06)*np.exp(-t/.30)
    save('ult_release_'+name,(body+sub+brass+crack)*(1-np.exp(-t/.0015)),wet+.08)

for name in ['kade','sora']:
    t=np.arange(int(.65*SR))/SR
    env=(1-np.exp(-t/.003))*np.exp(-t/.11)
    noise=filt(rng.normal(0,1,len(t)),650,4700)
    if name=='kade':
        x=(tone(t,640,-560)*.23+tone(t,1280,-1120)*.1+noise*.6+tone(t,210,-110)*.55)*env
    else:
        x=(tone(t,420,-290)*.4+tone(t,845,-120)*.18+tone(t,1680,-320)*.1+noise*.24)*env
    save('shot_'+name,x,.16 if name=='kade' else .28)
    save('shot_hit_'+name,(filt(rng.normal(0,1,len(t)),350,5200)*.6+tone(t,190,-110))*(1-np.exp(-t/.001))*np.exp(-t/.08),.18)
