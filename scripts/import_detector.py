"""Instala solo Hand Landmarker desde una copia local o un ZIP de desarrollo."""
import argparse
import hashlib
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile

def install(source):
    if source.suffix.lower() == '.zip':
        with ZipFile(source) as archive:
            matches = [n for n in archive.namelist() if n.replace(chr(92), '/').split('/')[-1] == 'hand_landmarker.task']
            if len(matches) != 1:
                raise ValueError('El ZIP debe contener exactamente un hand_landmarker.task.')
            data = archive.read(matches[0])
    else:
        data = source.read_bytes()
    if hashlib.sha256(data).hexdigest() != 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1':
        raise ValueError('El detector difiere del verificado en Expresa V1.2.')
    target = Path(__file__).resolve().parents[1] / 'frontend/public/assets/models/hand_landmarker.task'
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(target)
    print('Detector verificado e instalado.')
if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    install(parser.parse_args().source)
