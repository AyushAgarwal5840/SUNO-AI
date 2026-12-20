"""Install verified local speech assets on Windows x64. No cloud credentials."""
from pathlib import Path
from urllib.request import urlopen
import hashlib, os, shutil, sys, tempfile, zipfile

ROOT = Path(__file__).resolve().parents[1] / ".local-speech"
MODEL = "ggml-small-q5_1.bin"
MODEL_SHA = "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb"
BIN_SHA = "ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b"

def fetch(url, path, sha):
    print("Downloading", path.name, flush=True)
    with urlopen(url, timeout=120) as source, path.open("wb") as out:
        shutil.copyfileobj(source, out)
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        raise RuntimeError("Checksum mismatch. No installation performed.")

if __name__ == "__main__":
    if sys.platform != "win32":
        sys.exit("On Mac/Linux follow docs/SPEECH.md for whisper-cli.")
    ROOT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        temp = Path(tmp)
        fetch("https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip", temp/"whisper.zip", BIN_SHA)
        destination = ROOT/MODEL
        if not destination.exists() or hashlib.sha256(destination.read_bytes()).hexdigest() != MODEL_SHA:
            fetch("https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/"+MODEL, temp/MODEL, MODEL_SHA)
            os.replace(temp/MODEL, destination)
        with zipfile.ZipFile(temp/"whisper.zip") as archive:
            for entry in archive.namelist():
                if entry == "Release/whisper-cli.exe" or (entry.startswith("Release/") and entry.endswith(".dll")):
                    archive.extract(entry, ROOT)
    print("Ready. Restart npm start and choose Live mic.")
