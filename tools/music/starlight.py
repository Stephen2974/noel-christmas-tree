# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pyloudnorm", "imageio-ffmpeg"]
# ///
"""Original opening score for the film. Render with uv run tools/music/starlight.py.

Four free-time crystal strikes lead into a 96 BPM groove. Beats 4, 5.5 and
7 drive the starbursts, 10 lights the crown and 20 opens the galaxy.
After beat 32 the music keeps playing under the interactive tree.
"""
import math
from pathlib import Path
import subprocess
from functools import lru_cache

import imageio_ffmpeg
import numpy as np
from scipy import signal

from engine import RATE, TAU, attack, midi, filter_audio, hall, master, times, tone

STEP = 60 / 96
START = 4
LENGTH = 57
random = np.random.default_rng(241204)
wet = np.zeros((RATE * LENGTH, 2), dtype='f')
dry = np.zeros_like(wet)

def instant(b):
    return START + b * STEP

def hz(note):
    return 440 * 2 ** ((midi(note) - 69) / 12)

def place(t, sound, v=1, pan=0, room=True):
    sample = round(t * RATE)
    source = sound[:len(wet)-sample] if sample >= 0 else sound[-sample:]
    if not len(source):
        return
    dest = wet if room else dry
    a = (1 + pan) * math.pi / 4
    start = max(0, sample)
    out = dest[start:start+len(source)]
    out[:, 0] += source * (v * math.cos(a))
    out[:, 1] += source * (v * math.sin(a))

@lru_cache(maxsize=96)
def bell(note):
    t = times(4.3)
    ph = t * TAU * hz(note)
    x = np.zeros_like(t)
    for r, gain, decay in [(1,1,1.02),(1.0021,.37,.74),(2.002,.24,.56),(3.84,.16,.26),(5.26,.09,.18),(6.92,.08,.08)]:
        if hz(note)*r < 16000:
            x += gain * np.cos(ph*r) * np.exp(-t/decay)
    x += .36 * np.sin(ph * 2.9) * np.exp(-t*50)
    return x * attack(t,.0013) * min(1, (1150 / hz(note))**.56)

@lru_cache(maxsize=140)
def electric(note):
    t = times(4.5)
    ph = t * TAU * hz(note)
    v = np.sin(ph + (.25 + .86*np.exp(-t*8))*np.sin(2.001*ph))
    v += .48*np.sin(ph*.998 - .37) + .23*np.sin(ph*2.002)*np.exp(-t*1.9)
    return v*attack(t,.008)*np.exp(-1.24*t)*(.92+.08*np.cos(TAU*t*4.7))

def note(b, name, duration, v, voice='electric', pan=0, human=0):
    length = duration * STEP
    n = midi(name)
    if voice in ('bell','electric'):
        arr = bell(n) if voice == 'bell' else electric(n)
    else:
        arr = tone(voice,n)
    release = {'strings':.45, 'piano':.2, 'bell':.36}.get(voice,.135)
    x = arr[:round((length+release*5)*RATE)].copy()
    after = round(length * RATE)
    if after < len(x):
        x[after:] *= np.exp(-times((len(x)-after)/RATE)/release)
    x[-200:] *= np.linspace(1,0,min(200,len(x)))
    place(instant(b)+human,x,v,pan)

def high(b, n, length, v, pan):
    """A soft wind-like top line, with a slow detuned double and a pluck."""
    f = hz(n)
    t = times(STEP * length + .49)
    ph = TAU*t*f - .56*np.exp(-65*t) + .11*np.sin(33*t)*attack(t,.18)
    env = attack(t,.022)*np.exp(-.85*t)*np.exp(-np.maximum(0,t-length*STEP)/.09)
    x = (np.sin(ph) + .15*np.sin(2*ph) + .11*np.sin(3.003*ph) + .34*np.sin(ph*.9985+.62))
    x += .1*filter_audio(random.standard_normal(len(x)),(1800,6500),'bandpass')*np.exp(-2*t)
    place(instant(b),x*env,v,pan)
    place(instant(b+.75),x*env,.18*v,-pan*.6)
    note(b,n,.7,v*.34,'box',-.12)

def bass(b, n, duration, level):
    t = times(STEP*duration+.32)
    ph = t*TAU*hz(n)-.62*np.exp(-70*t)
    x = np.sin(ph)+.28*np.sin(2*ph)+.097*np.sin(3*ph)
    env = attack(t,.012)*np.exp(-t*.55)*np.exp(-np.maximum(0,t-duration*STEP)*18)
    place(instant(b),x*env,level,0,False)

def air(t, freq):
    return filter_audio(random.standard_normal(len(t),dtype='f'),freq,'bandpass')

def sweep(end, seconds, gain, pan):
    t = times(seconds)
    mod = np.clip(t/seconds,0,1)
    tone_rise = np.sin(TAU*(120*t+250*t*t*t/(seconds*seconds)))
    x = (.58*air(t,(420,2750)) + .19*air(t,(2800,8200)) + .024*tone_rise)
    x *= mod**2.1*np.minimum(1,(seconds-t)*24)
    place(end-seconds,x,gain*.59,pan)
    place(end-.01,x[::-1].copy(),gain*.24,-pan)

def impact(s, gain, pan=0):
    t=times(1.8)
    wave = np.sin(TAU*(46*t-2.9*np.exp(-t*11))) + .28*np.sin(TAU*96*t)
    wave = wave * np.exp(-t*4.7)*attack(t,.004)
    crackle = air(t,(1700,10100))*np.exp(-t*5)
    crackle *= np.maximum(0,np.sin(t*101)+np.sin(t*269))**2*.072
    place(s,wave+crackle,gain,pan)

def drums(b, amount, fill=False):
    t=times(.51)
    kick = np.sin(TAU*(51*t-1.8*np.exp(-t*33)))*np.exp(-t*10.7)*attack(t,.002)
    kick += .28*np.sin(TAU*106*t)*np.exp(-t*28) + .19*air(t,(1100,4600))*np.exp(-t*126)
    rhythm = [(0,1), (1.75,.6),(2.5,.86)] if b%8==0 else [(0,1),(.75,.67),(2,.94),(2.75,.42)]
    if fill: rhythm = [(0,1),(.75,.68),(1.5,.86)]
    for k,v in rhythm:
        place(instant(b+k),kick,amount*v*.65,0,False)
    t=times(.41)
    for k in (1,3):
        if fill and k==3: continue
        slap = (.39*np.sin(TAU*192*t-.85*np.exp(-32*t))+.28*np.sin(TAU*354*t))*np.exp(-t*25)
        slap += .89*air(t,(640,8650))*np.exp(-t*22)
        for tap in [0,.009,.018,.026]:
            clap = air(t,(880,3870))*np.exp(-t*56)
            place(instant(b+k)+tap+.008,clap,.145*amount,(-.24 if tap<.015 else .24),False)
        place(instant(b+k)+.008,slap,.4*amount,0,False)
        place(instant(b+k)+.016,slap,.125*amount,-.19)
    t=times(.4)
    for k in range(16):
        if fill and k>10: break
        if k%4==3 and b%12!=4: continue
        x=air(t,(5750,12200))
        x*=attack(t,.001)*np.exp(-t*(22 if k%8==6 else 49 if k%2==0 else 98))
        v=(.072 if k%4==2 else .044 if k%4==0 else .023)
        place(instant(b+k*.25)+(k%2)*.014,x,v*amount*random.uniform(.84,1.06),(-.23 if k%2 else .26),False)

# Four glints crossing the lake in free time.
for i,(s,n) in enumerate([(.74,'E6'),(1.58,'C#6'),(2.405,'G#6'),(3.24,'B5')]):
    pos = -.23 if i%2==0 else .23
    place(s,bell(midi(n)),.31,pos)
    place(s+.006,bell(midi(n)-12),.12,-pos)
    place(s+.035,tone('piano',midi(n)-24),.064,pos)
    sweep(s,.55,.09,pos*2)
    if i>0: place(s+.024,tone('strings',midi(n)-24)[:RATE*3]*np.exp(-times(3)*1.48),.046,-pos)
sweep(4,1.32,.62,.04)

# Bass, Rhodes, strings and a brushed backbeat.
harmony=[
 ('D2','A3 C#4 E4 F#4 A4'),('E2','B3 E4 F#4 G#4 B4'),
 ('C#2','G#3 B3 D#4 E4 G#4'),('F#2','A3 C#4 E4 G#4 A4'),
 ('B1','A3 C#4 D4 F#4 A4'),('E2','B3 D4 E4 F#4 A4'),
 ('A1','G#3 B3 C#4 E4 A4'),('A2','G3 B3 C#4 E4 F#4'),
 ('D2','A3 C#4 E4 F#4 A4'),('E2','B3 D4 E4 F#4 G#4'),
 ('F#2','A3 C#4 E4 F#4 G#4'),('C#2','G#3 B3 D#4 E4 G#4'),
 ('D2','A3 C#4 D4 E4 F#4'),('C#2','G#3 B3 D#4 E4 G#4'),
 ('B1','A3 C#4 D4 F#4 A4'),('E2','G#3 B3 D4 F#4 G#4'),
 ('D2','A3 C#4 E4 F#4 A4'),('E2','B3 E4 F#4 G#4 B4'),
 ('A1','G#3 B3 C#4 E4 A4'),('A1','B3 C#4 E4 G#4 B4')]
for i,(low,keys) in enumerate(harmony):
    b = 4*i
    notes=keys.split()
    if i<18: drums(b,.94 if i<8 else .79,i in [1,4,7,15,17])
    if i<18:
        for k in (0,2.5):
            place(instant(b+k),tone('jingle',70),.068 if i<8 else .045,(-.38 if k==0 else .38))
    level=.33 if i<18 else .25
    bass(b,low,1.55 if i<18 else 3.68,level)
    if i<18:
        bass(b+1.75,midi(low)+12,.51,level*.64)
        bass(b+2.5,low,.99,level*.88)
    for j,n in enumerate(notes):
        p=(j-2)*.23
        note(b+.035*j,n,2.3,.091,'electric',p)
        if i<18: note(b+2.48+j*.014,n,1.1,.057,'electric',-p)
        if j!=4:
            note(b-.27+j*.018,n,4.1,.032 if i in [0,1,5,6] else .047,'strings',-p)
        if i in (2,3,5,6,8,12,16,18,19):
            note(b+.062*j,n,3.2,.065,'piano',-p*.56)
    if i not in [1,4,5,7,19]:
        for j in range(4):
            n=midi(notes[(i+2*j)%len(notes)])+12
            note(b+.5+j,n,.44,.031,'box',.38*math.sin(j*2))

# A recurring tune. Small syncopations leave space for the camera accents.
motif=[
 (0,'F#5',.56),(.75,'E5',.37),(1.5,'A5',1.28),(3,'E5',.57),
 (4,'B5',.87),(5.5,'G#5',.78),(7,'E5',.86),(8,'D#5',.55),
 (8.75,'E5',.38),(9.25,'G#5',.69),(10,'C#6',1.52),
 (12,'A5',.51),(12.75,'G#5',.32),(13.5,'E5',.83),(14.5,'C#5',1.13),
 (16,'D5',.62),(16.75,'C#5',.44),(17.5,'F#5',.89),(18.5,'A5',1.08),
 (20,'B5',1.74),(22,'G#5',.67),(23,'F#5',.77),(24,'E5',1.61),
 (26,'C#5',.62),(26.75,'E5',.41),(27.5,'A5',1.43),(29.5,'G5',.78),(30.5,'E5',.9)]
for offset in (0,32):
    for k,n,l in motif:
        if offset and k>23:
            n={24:'D5',26:'B4',26.75:'C#5',27.5:'F#5',29.5:'E5',30.5:'B4'}[k]
        high(offset+k,n,l,.155 if not offset else .135,.09*math.sin(k))
        if offset:
            note(offset+k,midi(n)-12,l+.16,.124,'piano',-.09)
for k,n in [(64,'F#5'),(65.5,'E5'),(67,'A5'),(68,'B5'),(69.5,'G#5'),(70.5,'E5'),(72,'A5'),(76,'E5')]:
    high(k,n,2 if k>=72 else 1.12,.13 if k<75 else .07,.02)
    note(k,midi(n)-12,2,.125,'piano',-.1)

for b in [0,4,5.5,7,10,12,15,16.5,18,20,22,25,28,32]:
    level=.31 if b in (4,5.5,7,10,20,32) else .13
    impact(instant(b),level,.2*math.sin(b))
    note(b,{4:'B6',5.5:'G#6',7:'E6',10:'C#7',20:'B6',22:'F#6',25:'C#6',28:'A6'}.get(b,'E6'),.66,.147 if level>.2 else .086,'bell',.36*math.cos(b))
for b,d,amp in [(3.8,1.3,.45),(8,.48,.43),(10,1.13,.69),(12,.48,.39),(20,1.37,.74),(28,.87,.43),(32,1.2,.53)]:
    sweep(instant(b),d,amp,.25*math.sin(b))
for b,base in [(3.25,0),(8.47,0),(18.5,0),(20,7),(21,4),(23.8,2),(26.25,4),(30,0),(70.25,0),(74,0)]:
    for j,n in enumerate(('A4','C#5','E5','G#5','B5','C#6','E6','A6')):
        note(b+j*.098,midi(n)+base,.49,.039+j*.004,'box',-.62+j*.168)

hall(wet,.23,3.35)
audio=master(wet+dry)
out=Path(__file__).resolve().parents[2]/'public/music/starlight.mp3'
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','-','-codec:a','libmp3lame','-q:a','2','-metadata','title=Starlight','-metadata','album=Noël',str(out)],input=audio.tobytes(),check=True)
print(out.name,round(len(audio)/RATE,3),'s',out.stat().st_size,'bytes')
