"""Restore private editable content from the encrypted release. Never send the key."""
import base64, getpass, os, sys
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
mapping={'letter':'letter.json','card':'card.svg','flowers':'flowers.jpg','portrait':'portrait.jpg','video':'video.mp4','lion':'lion.jpg','song':'song.mp3'}
source=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
target=Path(sys.argv[2] if len(sys.argv)>2 else 'private')
raw=''.join(getpass.getpass('Code de l’invitation : ').split())
aes=AESGCM(base64.urlsafe_b64decode(raw+'='))
restored={}
for k,v in mapping.items():
    p=source/(k+'.sealed')
    if not p.exists() and k in ('lion','song'): continue
    b=p.read_bytes()
    restored[v]=aes.decrypt(b[:12],b[12:],k.encode())
restored['unlock.txt']=(raw+'\n').encode()
target.mkdir(mode=0o700,parents=True,exist_ok=True)
if any((target/k).exists() for k in restored): raise SystemExit('Dossier cible non vide : choisir un autre dossier.')
for name, data in restored.items():
    with os.fdopen(os.open(target/name,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as f:f.write(data)
print('Restauration terminée. Ne pas publier les fichiers en clair.')
