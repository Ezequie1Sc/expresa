"""Instala los archivos originales del modelo tras verificar sus SHA-256."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


def install(source: Path) -> None:
    expected = json.loads((ROOT / "scripts/model-sha256.json").read_text())
    target = ROOT / "frontend/public/assets/models"
    target.mkdir(parents=True, exist_ok=True)
    with ZipFile(source) as archive, TemporaryDirectory(dir=target) as tmp:
        for name, digest in expected.items():
            members = [item for item in archive.infolist()
                       if PurePosixPath(item.filename.replace("\\", "/")).name == name]
            if len(members) != 1:
                raise ValueError(f"Se esperaba una copia de {name}.")
            data = archive.read(members[0])
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError(f"{name} difiere del original validado.")
            (Path(tmp) / name).write_bytes(data)
        for name in expected:
            (Path(tmp) / name).replace(target / name)
    print(f"Modelo local instalado. {len(expected)} archivos verificados.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path, help="ZIP de desarrollo Expresa o proyecto original")
    install(parser.parse_args().zip)
