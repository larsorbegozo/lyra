"""Generates the recordings of a pack with Kokoro, a local text-to-speech model: one clip of each term and one of each
example sentence, written to `content/packs/<pair>/audio/` as AAC in an .m4a container.

`npm run build:pack` then finds the files on disk and puts their paths into pack.json. The voice and model used are
recorded in the pack's `audio` source in pack.meta.json: change them there too when you change them here.

Needs macOS (the built-in `afconvert` writes the .m4a files) and Python 3.10+ with `kokoro-onnx` and `soundfile`:

    uv venv --python 3.12 .venv-audio && uv pip install --python .venv-audio/bin/python kokoro-onnx soundfile
    .venv-audio/bin/python content/scripts/generate-audio.py <model dir> en-es

The model dir holds `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin`, from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 (never committed; they are large).
Existing clips are kept; pass --force to render everything again (for example after changing the voice).
"""

import argparse
import json
import subprocess
from pathlib import Path

import soundfile
from kokoro_onnx import Kokoro

# One voice per target language: (Kokoro voice, Kokoro language tag). The voice decides the accent, because a pack only
# knows its language ("en"). It must match the voice named in the pack's audio source. A new language is a new row.
VOICES = {"en": ("af_heart", "en-us")}
SPEED = 1.0
MODEL_FILE = "kokoro-v1.0.fp16.onnx"
VOICES_FILE = "voices-v1.0.bin"
AAC_BITS_PER_SECOND = "48000"
PACKS_DIR = Path(__file__).resolve().parent.parent / "packs"


def slug(word_id: str, pack_prefix: str) -> str:
    """The file name part of a word: its id without the pack prefix, dots turned into underscores.
    Must match `audioSlug` in pack-source.cjs, which finds the files again."""
    return word_id[len(pack_prefix) + 1 :].replace(".", "_")


def render(kokoro: Kokoro, text: str, voice: tuple[str, str], destination: Path) -> None:
    name, language = voice
    samples, rate = kokoro.create(text, voice=name, speed=SPEED, lang=language)
    wav = destination.with_suffix(".wav")
    soundfile.write(wav, samples, rate)
    try:
        subprocess.run(
            ["afconvert", "-f", "m4af", "-d", "aac", "-b", AAC_BITS_PER_SECOND, str(wav), str(destination)],
            check=True,
        )
    finally:
        wav.unlink(missing_ok=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("model_dir", type=Path)
    parser.add_argument("pack", help="pack folder name under content/packs, for example en-es")
    parser.add_argument("--force", action="store_true", help="render clips that already exist again")
    args = parser.parse_args()

    pack_dir = PACKS_DIR / args.pack
    pack = json.loads((pack_dir / "pack.json").read_text(encoding="utf-8"))
    voice = VOICES.get(pack["targetLanguage"])
    if voice is None:
        raise SystemExit(f"No voice for target language {pack['targetLanguage']!r}: add one to VOICES.")

    kokoro = Kokoro(str(args.model_dir / MODEL_FILE), str(args.model_dir / VOICES_FILE))
    out = pack_dir / "audio"
    out.mkdir(exist_ok=True)
    prefix = f"{pack['targetLanguage']}-{pack['learnerLanguage']}"

    jobs = []
    for word in pack["words"]:
        name = slug(word["id"], prefix)
        jobs.append((word["term"], out / f"{name}.word.m4a"))
        if "example" in word:
            jobs.append((word["example"], out / f"{name}.sentence.m4a"))

    for done, (text, destination) in enumerate(jobs, start=1):
        if destination.exists() and not args.force:
            continue
        render(kokoro, text, voice, destination)
        if done % 50 == 0:
            print(f"{done}/{len(jobs)}", flush=True)
    print(f"{len(jobs)} clips in {out}")


if __name__ == "__main__":
    main()
