"""Build the encrypted static release. Private inputs never get copied to dist."""
import base64, json, os, shutil
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
ROOT=Path(__file__).parent
private=ROOT/'private'
out=ROOT/'dist'
assets={'flowers':'flowers.jpg','portrait':'portrait.jpg','video':'video.mp4','lion':'lion.jpg','song':'song.mp3'}
def main():
    keyfile=private/'unlock.txt'
    if not keyfile.exists():
        fd=os.open(keyfile,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
        with os.fdopen(fd,'w') as f: f.write(base64.urlsafe_b64encode(os.urandom(32)).decode().rstrip('=')+'\n')
    key=base64.urlsafe_b64decode(keyfile.read_text().strip()+'=')
    if len(key)!=32: raise ValueError('Expected a 256-bit release key')
    if out.exists(): shutil.rmtree(out)
    shutil.copytree(ROOT/'site',out,ignore=shutil.ignore_patterns('*.sealed','gift'))
    aes=AESGCM(key)
    def encrypt(name,payload):
        iv=os.urandom(12)
        (out/(name+'.sealed')).write_bytes(iv+aes.encrypt(iv,payload,name.encode()))
    cfg=json.loads((private/'letter.json').read_text())
    cfg['media']={k:(private/v).is_file() for k,v in assets.items()}
    encrypt('card',(private/'card.svg').read_bytes())
    for k,v in assets.items():
        if cfg['media'][k]: encrypt(k,(private/v).read_bytes())
    encrypt('letter',json.dumps(cfg,ensure_ascii=False,separators=(',',':')).encode())
    assert sorted(p.name for p in out.glob('*.sealed'))==sorted(['letter.sealed','card.sealed']+[k+'.sealed' for k,v in cfg['media'].items() if v])
    for p in out.iterdir():
        assert keyfile.read_text().strip().encode() not in p.read_bytes(), p
    if (out/'letter.sealed').read_bytes().find('Fatoumata'.encode())!=-1: raise RuntimeError('Plaintext in ciphertext')
if __name__=='__main__': main()
