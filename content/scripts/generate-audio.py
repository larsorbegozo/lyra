"""Generates the recordings of a pack with Kokoro, a local text-to-speech model: one clip of each term (its citation form
when it has one) and two of each
example sentence (at normal speed and slowly), written to `content/packs/<pair>/audio/` as AAC in an .m4a container.

`npm run build:pack` then finds the files on disk and puts their paths into pack.json. The voice and model used are
recorded in the pack's `audio` source in pack.meta.json: change them there too when you change them here.

Needs macOS (the built-in `afconvert` writes the .m4a files) and Python 3.10+ with `kokoro-onnx` and `soundfile`:

    uv venv --python 3.12 .venv-audio && uv pip install --python .venv-audio/bin/python kokoro-onnx soundfile
    .venv-audio/bin/python content/scripts/generate-audio.py <model dir> en-es

The model dir holds `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin`, from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 (never committed; they are large).
Existing clips are kept; pass --force to render everything again (for example after changing the voice).

A clip that Kokoro says badly gets an entry in the pack's `audio-fixes.json`, keyed by file name, saying how to render it
instead. Every render uses these. The keys:

- `text` and `speed`: what to say and how fast, for example {"here.word.m4a": {"text": "Here.", "speed": 0.9}}.
- `keepLastPart`: say `text` and keep only what follows its longest pause. Kokoro says some words much better inside a
  phrase: {"high.word.m4a": {"text": "Say this word. High.", "keepLastPart": true}}. The phrase is in the target language.
- `phonemes`: the exact sounds to say, instead of `text`, for a word the converter reads wrongly (for example "lives" in
  "my family lives" read as the plural of "life"). Start from `Kokoro.tokenizer.phonemize` and correct it by hand.

A slow clip (`.slow.m4a`) without an entry follows `slow_fix`. An entry replaces all of it, lead phrase and slow speed
included, so give its `speed` (and `text` with `keepLastPart` for another lead).

After changing a fix, pass --only with the clips' file names to render them again.
"""

import argparse
import json
import subprocess
from pathlib import Path

import numpy
import soundfile
from kokoro_onnx import Kokoro

# One voice per target language: (Kokoro voice, Kokoro language tag). The voice decides the accent, because a pack only
# knows its language ("en"). It must match the voice named in the pack's audio source. A new language is a new row.
VOICES = {"en": ("af_heart", "en-us")}
SPEED = 1.0
# Each example sentence is also recorded slowly, in a `.slow.m4a` clip, at the slowest speed the model takes. A slow
# sentence comes out best said after a lead phrase in the target language and cut out of it (one row per language, like
# VOICES); said alone at this speed, many sound wrong.
SLOW_SPEED = 0.5
SLOW_LEADS = {"en": "Say this sentence..."}
# The cut after a lead is its first pause at least this long, so a sentence's own pauses are kept. Lead phrases are a few
# words with no such pause inside; a first pause that starts later than the limit is not the lead's.
LEAD_PAUSE_SECONDS = 0.3
MAX_LEAD_SECONDS = 3.0
MODEL_FILE = "kokoro-v1.0.fp16.onnx"
VOICES_FILE = "voices-v1.0.bin"
AAC_BITS_PER_SECOND = "48000"
# For `keepLastPart`: the pause asked of Kokoro between sentences, what counts as silence (a share of the loudest 10 ms),
# the shortest silence taken for a pause and not part of a word, and the margin and fade left around the cut.
PHRASE_SENTENCE_PAUSE = 0.6
SILENCE_LEVEL = 0.02
MIN_PAUSE_SECONDS = 0.1
CUT_MARGIN_SECONDS = 0.05
CUT_FADE_SECONDS = 0.008
FIXES_FILE = "audio-fixes.json"
PACKS_DIR = Path(__file__).resolve().parent.parent / "packs"


def slug(word_id: str, pack_prefix: str) -> str:
    """The file name part of a word: its id without the pack prefix, dots turned into underscores.
    Must match `audioSlug` in pack-source.cjs, which finds the files again."""
    return word_id[len(pack_prefix) + 1 :].replace(".", "_")


def read_fixes(pack_dir: Path, clips: set[str]) -> dict[str, dict]:
    """The pack's per-clip corrections. A typo must not be silently ignored, so unknown clips and keys stop the run."""
    path = pack_dir / FIXES_FILE
    if not path.exists():
        return {}
    fixes = json.loads(path.read_text(encoding="utf-8"))
    for file, fix in fixes.items():
        if file not in clips:
            raise SystemExit(f"{FIXES_FILE}: the pack has no clip named {file!r}.")
        if not fix or not set(fix) <= {"text", "phonemes", "speed", "keepLastPart"}:
            raise SystemExit(f"{FIXES_FILE}: {file!r} takes `text`, `phonemes`, `speed` and `keepLastPart` only.")
        if "phonemes" in fix and ("text" in fix or fix.get("keepLastPart")):
            raise SystemExit(f"{FIXES_FILE}: {file!r} has `phonemes`, so it takes only `speed` besides.")
        if fix.get("keepLastPart") and "text" not in fix:
            raise SystemExit(f"{FIXES_FILE}: {file!r} needs the phrase to say in `text`.")
    return fixes


def slow_fix(sentence_fix: dict, language: str) -> dict:
    """How to say a sentence slowly: after the language's lead phrase, which is cut out. A sentence with hand-written
    phonemes keeps them."""
    fix = {"speed": SLOW_SPEED}
    if "phonemes" in sentence_fix:
        fix["phonemes"] = sentence_fix["phonemes"]
    if language in SLOW_LEADS:
        fix["lead"] = SLOW_LEADS[language]
    return fix


def cut_phrase(samples: numpy.ndarray, rate: int, clip: str, after_lead: bool) -> numpy.ndarray:
    """What follows one pause of a recording, faded at both ends: the lead phrase's pause, or else the longest one."""
    frame = rate // 100
    levels = numpy.array(
        [numpy.sqrt(numpy.mean(samples[i : i + frame] ** 2)) for i in range(0, len(samples) - frame, frame)]
    )
    loud = numpy.flatnonzero(levels > SILENCE_LEVEL * levels.max())
    gaps = numpy.diff(loud)
    if after_lead:
        long_pauses = numpy.flatnonzero(gaps * frame >= LEAD_PAUSE_SECONDS * rate)
        if not long_pauses.size or loud[long_pauses[0]] * frame > MAX_LEAD_SECONDS * rate:
            raise SystemExit(f"{clip}: no pause after the lead phrase. Give the clip a fix of its own.")
        pause = int(long_pauses[0])
    else:
        pause = int(numpy.argmax(gaps))
        if gaps[pause] * frame < MIN_PAUSE_SECONDS * rate:
            raise SystemExit(f"{clip}: the phrase has no pause to cut at. Try another phrase.")
    margin = int(CUT_MARGIN_SECONDS * rate)
    part = samples[max(0, loud[pause + 1] * frame - margin) : (loud[-1] + 1) * frame + margin].copy()
    fade = int(CUT_FADE_SECONDS * rate)
    part[:fade] *= numpy.linspace(0, 1, fade)
    part[-fade:] *= numpy.linspace(1, 0, fade)
    return part


def render(kokoro: Kokoro, text: str, voice: tuple[str, str], destination: Path, fix: dict) -> None:
    """Writes one clip. `fix` takes the keys of `audio-fixes.json` and, for a slow clip, `lead`."""
    name, language = voice
    text = fix.get("text", text)
    speed = fix.get("speed", SPEED)
    keep_last_part = fix.get("keepLastPart", False)
    lead = fix.get("lead")
    cut = keep_last_part or lead is not None
    pause = {"sentence_pause": PHRASE_SENTENCE_PAUSE} if cut else {}
    phonemes = fix.get("phonemes")
    if lead is not None:
        if phonemes is None:
            text = f"{lead} {text}"
        else:
            phonemes = f"{kokoro.tokenizer.phonemize(lead, language)} {phonemes}"
    samples, rate = kokoro.create(
        phonemes or text, voice=name, speed=speed, lang=language, is_phonemes=phonemes is not None, **pause
    )
    if cut:
        samples = cut_phrase(samples, rate, destination.name, after_lead=lead is not None)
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
    which = parser.add_mutually_exclusive_group()
    which.add_argument("--force", action="store_true", help="render clips that already exist again")
    which.add_argument("--only", nargs="+", metavar="FILE", help="render only these clips again, by file name")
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
    slow_sentences = {}
    for word in pack["words"]:
        name = slug(word["id"], prefix)
        jobs.append((word.get("citationForm", word["term"]), out / f"{name}.word.m4a"))
        if "example" in word:
            jobs.append((word["example"], out / f"{name}.sentence.m4a"))
            jobs.append((word["example"], out / f"{name}.slow.m4a"))
            slow_sentences[f"{name}.slow.m4a"] = f"{name}.sentence.m4a"

    clips = {destination.name for _, destination in jobs}
    fixes = read_fixes(pack_dir, clips)
    if args.only:
        if unknown := set(args.only) - clips:
            raise SystemExit(f"The pack has no clip named {', '.join(sorted(unknown))}.")
        jobs = [job for job in jobs if job[1].name in args.only]

    for done, (text, destination) in enumerate(jobs, start=1):
        if destination.exists() and not (args.force or args.only):
            continue
        fix = fixes.get(destination.name, {})
        # A fix of its own replaces how a slow clip is said; without one it follows its sentence.
        if not fix and destination.name in slow_sentences:
            sentence_fix = fixes.get(slow_sentences[destination.name], {})
            fix = slow_fix(sentence_fix, pack["targetLanguage"])
        render(kokoro, text, voice, destination, fix)
        if done % 50 == 0:
            print(f"{done}/{len(jobs)}", flush=True)
    print(f"{len(jobs)} clips in {out}")


if __name__ == "__main__":
    main()
