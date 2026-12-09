"""Compose an original, seamless 16-second miniature. No samples."""
from pathlib import Path
import math, struct, wave, subprocess, tempfile
RATE=22050; DUR=16; N=RATE*DUR
chords=((48,55,59,62,64),(45,52,55,60,64),(41,48,52,57,60),(43,50,53,57,62))
lead=((.5,72),(1.6,76),(3.1,74),(4.5,72),(5.7,69),(7.15,67),(8.5,69),(9.7,72),(11.3,76),(12.45,74),(13.7,71),(15.1,67))
notes=[]
for bar,chord in enumerate(chords):
    for i,note in enumerate(chord):
        notes.append((bar*4+i*.14,note,.06 if i==0 else .035,2.1))
for beat,note in lead: notes.append((beat,note,.053,1.05))
left=[0.0]*N;right=[0.0]*N
for index,(start,note,vol,decay) in enumerate(notes):
    freq=440*2**((note-69)/12); pan=(index%5-2)*.10
    for j in range(int(RATE*min(8,3.8*decay))):
        t=j/RATE; env=(1-math.exp(-t*48))*math.exp(-t/decay); phase=math.tau*freq*t
        s=vol*env*(math.sin(phase)+.21*math.sin(phase*2.002)*math.exp(-t*2)+.08*math.sin(phase*3.013)*math.exp(-t*4))
        pos=(int(start*RATE)+j)%N;left[pos]+=s*(.7-pan);right[pos]+=s*(.7+pan)
with tempfile.TemporaryDirectory() as d:
    p=Path(d)/'n.wav'
    with wave.open(str(p),'wb') as f:
        f.setparams((2,2,RATE,N,'NONE','not compressed'))
        f.writeframes(b''.join(struct.pack('<hh',int(l*31000),int(r*31000)) for l,r in zip(left,right)))
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(p),'-c:a','libmp3lame','-b:a','64k',str(Path(__file__).parent/'site/nocturne.mp3')],check=True)
