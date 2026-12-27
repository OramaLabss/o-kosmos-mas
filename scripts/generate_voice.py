#!/usr/bin/env python3
"""
Record the app's Greek audio in one ElevenLabs voice, under public/audio/el/voices/<voice>/.

Voices are listed in scripts/voices.json. ELEVENLABS_API_KEY comes from the environment or
.env.local. Story word timings go to src/core/data/audio/voices/<voice>/storyWordTimings.json.

  python3 scripts/generate_voice.py --voice eleni --set stories --limit 1   # sample first
  python3 scripts/generate_voice.py --voice eleni --set stories
  python3 scripts/generate_voice.py --voice eleni --set words               # then ui
  python3 scripts/generate_voice.py --voice eleni --set letters             # then letter-sounds

Existing clips are skipped, so an interrupted run can be repeated. --force re-records.
"""
import argparse
import ast
import base64
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SETS = ["stories", "words", "ui", "letters", "letter-sounds"]

# Alphabet order, alpha-01 … alpha-24. Continuant sounds are lengthened.
IPA = [
    "a", "vː", "ɣː", "ðː", "e", "zː", "i", "θː", "i", "k", "lː", "mː",
    "nː", "ks", "o", "p", "r", "sː", "t", "i", "fː", "xː", "ps", "o",
]


def setting(name: str) -> str:
    value = os.environ.get(name, "")
    env_file = os.path.join(ROOT, ".env.local")
    if not value and os.path.exists(env_file):
        with open(env_file, encoding="utf-8") as handle:
            for line in handle:
                key, sep, raw = line.strip().partition("=")
                if sep and key.removeprefix("export ").strip() == name:
                    value = raw.strip().strip("\"'")
    if not value:
        sys.exit(f"Missing {name}: add it to .env.local")
    return value


def spoken_overrides() -> dict[str, str]:
    """Fuller spoken phrasing already used for the current UI and word recordings."""
    with open(os.path.join(ROOT, "scripts", "generate_greek_audio.py"), encoding="utf-8") as handle:
        tree = ast.parse(handle.read())
    for node in tree.body:
        if isinstance(node, (ast.AnnAssign, ast.Assign)) and isinstance(node.value, ast.List):
            return {
                item.elts[0].value: item.elts[1].value
                for item in node.value.elts
                if isinstance(item, ast.Tuple)
            }
    return {}


def build_jobs(source: dict, set_name: str, tags: dict) -> list[dict]:
    if set_name == "stories":
        jobs = []
        for story in source["stories"]:
            text = story["text"]
            if story["nodeType"] == "moral":
                text = f"Ηθικό δίδαγμα: {text} Καληνύχτα, και όνειρα γλυκά!"
            tag = tags.get(story["nodeType"], tags["default"])
            jobs.append({"id": story["id"], "path": story["path"], "text": f"{tag} {text}"})
        return jobs
    if set_name in ("words", "ui"):
        spoken = spoken_overrides()
        jobs = []
        for clip in source["clips"]:
            if clip["path"].startswith(f"{set_name}/"):
                text = spoken.get(clip["path"]) or clip["text"]
                if text[-1] not in ".!;·":
                    text += "!"
                jobs.append({"path": clip["path"], "text": text})
        return jobs
    return [
        {
            "path": f"{set_name}/{letter['id']}.mp3",
            "text": f"{letter['name']}." if set_name == "letters" else f"/{IPA[letter['number'] - 1]}/",
        }
        for letter in source["letters"]
    ]


# Same word boundaries as the app's tokenizer, so "νταν-νταν" is two highlightable words.
WORD_RE = re.compile(r"[^\W_]+(?:['’][^\W_]+)?")


def word_timings(alignment: dict) -> list[list]:
    """Group character timings into [start, end, word], leaving out [delivery tags]."""
    chars = alignment["characters"]
    starts = alignment["character_start_times_seconds"]
    ends = alignment["character_end_times_seconds"]
    text = re.sub(r"\[[^\]]*\]", lambda tag: " " * len(tag.group()), "".join(chars))
    return [
        [round(starts[m.start()], 3), round(ends[m.end() - 1], 3), m.group()]
        for m in WORD_RE.finditer(text)
    ]


def request_speech(text: str, voice: dict, api_key: str, with_timestamps: bool) -> bytes:
    suffix = "/with-timestamps" if with_timestamps else ""
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice['elevenLabsVoiceId']}{suffix}"
    request = urllib.request.Request(
        f"{url}?output_format={voice['outputFormat']}",
        data=json.dumps({
            "text": text,
            "model_id": voice["model"],
            "language_code": "el",
            "voice_settings": voice["voiceSettings"],
        }).encode(),
        headers={"xi-api-key": api_key, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=300) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        sys.exit(f"ElevenLabs returned {error.code}: {error.read().decode(errors='replace')}")


def write_atomic(path: str, data: bytes) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "wb") as handle:
        handle.write(data)
    os.replace(path + ".tmp", path)


def main() -> None:
    with open(os.path.join(ROOT, "scripts", "voices.json"), encoding="utf-8") as handle:
        voices = json.load(handle)
    parser = argparse.ArgumentParser(description="Record app audio in one voice.")
    parser.add_argument("--voice", required=True, choices=sorted(voices))
    parser.add_argument("--set", required=True, choices=SETS, dest="set_name")
    parser.add_argument("--limit", type=int, help="record at most this many clips")
    parser.add_argument("--force", action="store_true", help="re-record existing clips")
    parser.add_argument("--dry-run", action="store_true", help="count clips and characters only")
    args = parser.parse_args()

    loaded = subprocess.run(
        ["node", "scripts/load_speech_text.mjs"], cwd=ROOT, capture_output=True, text=True, check=True
    )
    jobs = build_jobs(json.loads(loaded.stdout), args.set_name, voices[args.voice]["storyTags"])
    out_dir = os.path.join(ROOT, "public", "audio", "el", "voices", args.voice)
    if not args.force:
        jobs = [j for j in jobs if not os.path.exists(os.path.join(out_dir, j["path"]))]
    jobs = jobs[: args.limit]
    print(f"{args.set_name}: {len(jobs)} clips, {sum(len(j['text']) for j in jobs)} characters")
    if args.dry_run:
        return

    voice, api_key = voices[args.voice], setting("ELEVENLABS_API_KEY")
    timing_path = os.path.join(
        ROOT, "src", "core", "data", "audio", "voices", args.voice, "storyWordTimings.json"
    )
    timings = {}
    if os.path.exists(timing_path):
        with open(timing_path, encoding="utf-8") as handle:
            timings = json.load(handle)

    for job in jobs:
        is_story = args.set_name == "stories"
        result = request_speech(job["text"], voice, api_key, is_story)
        if is_story:
            payload = json.loads(result)
            result = base64.b64decode(payload["audio_base64"])
            timings[job["id"]] = word_timings(payload["alignment"])
            write_atomic(timing_path, json.dumps(timings, ensure_ascii=False).encode())
        # The MP3 is written last: its presence marks the clip as done.
        write_atomic(os.path.join(out_dir, job["path"]), result)
        print(f"  {job['path']}  {len(result)} bytes")


if __name__ == "__main__":
    main()
