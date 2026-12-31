#!/usr/bin/env python3
"""
Record the app's Greek audio in one or all ElevenLabs character voices under
public/audio/el/voices/<voice>/.

Character voice IDs and ElevenLabs settings live in scripts/voices.json so all
narrators can be generated together with `--voice all`. ELEVENLABS_API_KEY is
read from the environment or `.env.local` (or `--env-file`).

Examples:
  python3 scripts/generate_voice.py --voice all --set ui --dry-run
  python3 scripts/generate_voice.py --voice all --set words --only-articles --force
  python3 scripts/generate_voice.py --voice eleni --set stories
  python3 scripts/generate_voice.py --voice all --set words --with-timestamps --limit 2

Existing clips are skipped unless --force is passed, so interrupted runs resume cleanly.
Passing --with-timestamps (always on for stories) calls ElevenLabs'
`/v1/text-to-speech/{voice_id}/with-timestamps` endpoint and persists word and
character alignment timings for live read-along / letter highlighting.
"""
from __future__ import annotations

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


def setting(name: str, env_file: str | None = None) -> str:
    value = os.environ.get(name, "")
    candidate_file = env_file or os.path.join(ROOT, ".env.local")
    if not value and os.path.exists(candidate_file):
        with open(candidate_file, encoding="utf-8") as handle:
            for line in handle:
                key, sep, raw = line.strip().partition("=")
                if sep and key.removeprefix("export ").strip() == name:
                    value = raw.strip().strip("\"'")
    if not value:
        sys.exit(f"Missing {name}: set it in the environment or {candidate_file}")
    return value


def spoken_ui_overrides() -> dict[str, str]:
    """Fuller spoken phrasing already used for existing UI recordings (words use catalog + articles)."""
    script_path = os.path.join(ROOT, "scripts", "generate_greek_audio.py")
    if not os.path.exists(script_path):
        return {}
    with open(script_path, encoding="utf-8") as handle:
        tree = ast.parse(handle.read())
    for node in tree.body:
        if isinstance(node, (ast.AnnAssign, ast.Assign)) and isinstance(node.value, ast.List):
            return {
                item.elts[0].value: item.elts[1].value
                for item in node.value.elts
                if isinstance(item, ast.Tuple) and item.elts[0].value.startswith("ui/")
            }
    return {}


def build_jobs(source: dict, set_name: str, tags: dict, only_articles: bool = False) -> list[dict]:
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
        spoken = spoken_ui_overrides() if set_name == "ui" else {}
        jobs = []
        for clip in source["clips"]:
            if not clip["path"].startswith(f"{set_name}/"):
                continue
            if only_articles and not clip.get("hasArticle"):
                continue
            text = spoken.get(clip["path"]) or clip["text"]
            if text and text[-1] not in ".!;·":
                text += "!"
            jobs.append({"id": clip["id"], "path": clip["path"], "text": text})
        return jobs
    return [
        {
            "id": letter["id"],
            "path": f"{set_name}/{letter['id']}.mp3",
            "text": f"{letter['name']}." if set_name == "letters" else f"/{IPA[letter['number'] - 1]}/",
        }
        for letter in source["letters"]
    ]


# Same word boundaries as the app's tokenizer, so "νταν-νταν" is two highlightable words.
WORD_RE = re.compile(r"[^\W_]+(?:['’][^\W_]+)?")


def extract_alignment_positions(alignment: dict) -> tuple[list[list], list[list]]:
    """
    Convert ElevenLabs alignment payload into:
      - words: [[start, end, word], ...]
      - chars: [[start, end, char], ...]
    Delivery tags like [warmly] are stripped cleanly from both lists.
    """
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    raw_text = "".join(chars)
    masked_text = re.sub(r"\[[^\]]*\]", lambda tag: " " * len(tag.group()), raw_text)

    words = [
        [round(starts[m.start()], 3), round(ends[m.end() - 1], 3), m.group()]
        for m in WORD_RE.finditer(masked_text)
        if m.start() < len(starts) and (m.end() - 1) < len(ends)
    ]
    char_positions = [
        [round(starts[i], 3), round(ends[i], 3), ch]
        for i, ch in enumerate(masked_text)
        if not ch.isspace() and i < len(starts) and i < len(ends)
    ]
    return words, char_positions


def request_speech(text: str, voice: dict, api_key: str, with_timestamps: bool) -> bytes:
    suffix = "/with-timestamps" if with_timestamps else ""
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice['elevenLabsVoiceId']}{suffix}"
    payload = {
        "text": text,
        "model_id": voice["model"],
        "language_code": "el",
        "voice_settings": voice["voiceSettings"],
    }
    request = urllib.request.Request(
        f"{url}?output_format={voice['outputFormat']}",
        data=json.dumps(payload).encode("utf-8"),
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


def resolve_voices(voice_arg: str, voices: dict) -> list[str]:
    if voice_arg == "all":
        return sorted(voices.keys())
    selected = [v.strip() for v in voice_arg.split(",") if v.strip()]
    unknown = [v for v in selected if v not in voices]
    if unknown:
        sys.exit(f"Unknown voice(s): {', '.join(unknown)}. Valid: all, {', '.join(sorted(voices))}")
    return selected


def run_for_voice(
    voice_name: str,
    voice: dict,
    source: dict,
    args: argparse.Namespace,
    api_key: str | None,
) -> None:
    jobs = build_jobs(source, args.set_name, voice["storyTags"], only_articles=args.only_articles)
    if args.match:
        needle = args.match.lower()
        jobs = [j for j in jobs if needle in j["path"].lower() or needle in j["id"].lower()]
    out_dir = os.path.join(ROOT, "public", "audio", "el", "voices", voice_name)
    if not args.force:
        jobs = [j for j in jobs if not os.path.exists(os.path.join(out_dir, j["path"]))]
    if args.limit is not None:
        jobs = jobs[: args.limit]

    use_timestamps = args.set_name == "stories" or args.with_timestamps
    print(
        f"[{voice_name}] {args.set_name}: {len(jobs)} clips, "
        f"{sum(len(j['text']) for j in jobs)} characters"
        f"{' (with timestamps)' if use_timestamps else ''}"
    )
    if args.dry_run or not jobs:
        for job in jobs[:10]:
            print(f"  dry-run: {job['path']} -> {job['text']}")
        if len(jobs) > 10:
            print(f"  ... and {len(jobs) - 10} more")
        return

    assert api_key is not None
    timing_filename = (
        "storyWordTimings.json"
        if args.set_name == "stories"
        else f"{args.set_name.replace('-', '_')}Timings.json"
    )
    timing_path = os.path.join(
        ROOT, "src", "core", "data", "audio", "voices", voice_name, timing_filename
    )
    timings: dict = {}
    if use_timestamps and os.path.exists(timing_path):
        with open(timing_path, encoding="utf-8") as handle:
            timings = json.load(handle)

    for job in jobs:
        result = request_speech(job["text"], voice, api_key, use_timestamps)
        if use_timestamps:
            payload = json.loads(result)
            result = base64.b64decode(payload["audio_base64"])
            alignment = payload.get("normalized_alignment") or payload.get("alignment") or {}
            words, chars = extract_alignment_positions(alignment)
            if args.set_name == "stories":
                timings[job["id"]] = words
            else:
                timings[job["id"]] = {"words": words, "chars": chars}
            write_atomic(timing_path, json.dumps(timings, ensure_ascii=False).encode("utf-8"))
        # The MP3 is written last: its presence marks the clip as done.
        write_atomic(os.path.join(out_dir, job["path"]), result)
        print(f"  [{voice_name}] {job['path']}  {len(result)} bytes  ({job['text']})")


def main() -> None:
    with open(os.path.join(ROOT, "scripts", "voices.json"), encoding="utf-8") as handle:
        voices = json.load(handle)
    parser = argparse.ArgumentParser(description="Record app audio via ElevenLabs API.")
    parser.add_argument(
        "--voice",
        default="all",
        help=f"Voice id, comma-separated list, or 'all' (available: {', '.join(sorted(voices))})",
    )
    parser.add_argument("--set", required=True, choices=SETS, dest="set_name")
    parser.add_argument("--limit", type=int, help="record at most this many clips per voice")
    parser.add_argument("--force", action="store_true", help="re-record existing clips")
    parser.add_argument(
        "--only-articles",
        action="store_true",
        help="for --set words, only include nouns with a Greek definite article",
    )
    parser.add_argument("--match", help="only process clips whose path or id contains this text")
    parser.add_argument(
        "--with-timestamps",
        action="store_true",
        help="use /with-timestamps to also capture word & character highlight positions",
    )
    parser.add_argument("--env-file", help="optional path to env file containing ELEVENLABS_API_KEY")
    parser.add_argument("--dry-run", action="store_true", help="count clips and preview text only")
    args = parser.parse_args()

    selected_voices = resolve_voices(args.voice, voices)
    loaded = subprocess.run(
        ["node", "scripts/load_speech_text.mjs"], cwd=ROOT, capture_output=True, text=True, check=True
    )
    source = json.loads(loaded.stdout)
    api_key = None if args.dry_run else setting("ELEVENLABS_API_KEY", args.env_file)

    for voice_name in selected_voices:
        run_for_voice(voice_name, voices[voice_name], source, args, api_key)


if __name__ == "__main__":
    main()
