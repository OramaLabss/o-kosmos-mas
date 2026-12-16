#!/usr/bin/env python3
"""
Incrementally generate missing Neural Greek (.mp3) vocabulary recordings and
frame-locked story chapters + exact WordBoundary karaoke timings.
Zero speechSynthesis in browser: all audio is pre-recorded static MP3.
"""
import asyncio
import json
import os
import re
import subprocess
import edge_tts

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORDS_DIR = os.path.join(ROOT, "public", "audio", "el", "words")
STORIES_DIR = os.path.join(ROOT, "public", "audio", "el", "stories")
TIMINGS_TS = os.path.join(ROOT, "src", "core", "storyWordTimings.ts")

VOICE_ATHINA = "el-GR-AthinaNeural"
VOICE_NESTORAS = "el-GR-NestorasNeural"


def load_catalog_and_stories() -> tuple[list[dict], list[dict]]:
    node_code = r"""
    import esbuild from 'esbuild';
    async function loadMod(entry) {
      const built = await esbuild.build({
        entryPoints: [entry],
        bundle: true,
        write: false,
        format: 'esm',
      });
      const url = 'data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64');
      return import(url);
    }
    const { GREEK_AUDIO_CATALOG } = await loadMod('src/core/greekAudioCatalog.ts');
    const { AESOP_FABLES } = await loadMod('src/core/aesopFablesData.ts');

    const words = Object.values(GREEK_AUDIO_CATALOG)
      .filter((e) => e.category === 'word')
      .map((e) => ({ id: e.id, src: e.src, el: e.el }));

    const stories = [];
    for (const fable of AESOP_FABLES) {
      for (const node of Object.values(fable.nodes)) {
        const fname = node.audioId.replace(/^story_/, '') + '.mp3';
        let text = node.textEl;
        if (node.promptEl) text = text + ' ' + node.promptEl;
        if (node.nodeType === 'moral') {
          text = 'Ηθικό δίδαγμα: ' + text + ' Καληνύχτα, και όνειρα γλυκά!';
        }
        stories.push({ fableId: fable.id, audioId: node.audioId, fname, text });
      }
    }
    console.log(JSON.stringify({ words, stories }));
    """
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", node_code],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    parsed = json.loads(proc.stdout)
    return parsed["words"], parsed["stories"]


def load_existing_timings() -> dict[str, list]:
    with open(TIMINGS_TS, "r", encoding="utf-8") as f:
        raw = f.read()
    m = re.search(r"STORY_WORD_TIMINGS[^=]*=\s*(\{.*\});", raw, re.S)
    if not m:
        return {}
    return json.loads(m.group(1))


async def synth_word(sem: asyncio.Semaphore, item: dict) -> str:
    fname = os.path.basename(item["src"])
    full_path = os.path.join(WORDS_DIR, fname)
    os.makedirs(WORDS_DIR, exist_ok=True)
    if os.path.exists(full_path) and os.path.getsize(full_path) > 1000:
        return fname

    async with sem:
        for attempt in range(1, 6):
            try:
                comm = edge_tts.Communicate(text=f"{item['el']}!", voice=VOICE_ATHINA, rate="-8%")
                tmp = full_path + ".tmp"
                await comm.save(tmp)
                if os.path.exists(tmp) and os.path.getsize(tmp) > 800:
                    os.replace(tmp, full_path)
                    return fname
            except Exception as exc:
                if attempt == 5:
                    raise RuntimeError(f"Failed word {fname}: {exc}") from exc
                await asyncio.sleep(1.2 * attempt)
    return fname


async def synth_story(sem: asyncio.Semaphore, item: dict) -> tuple[str, list]:
    voice = VOICE_NESTORAS if item["fableId"] in ("lion-and-mouse", "ant-and-grasshopper", "shepherd-and-wolf") else VOICE_ATHINA
    full_path = os.path.join(STORIES_DIR, item["fname"])
    os.makedirs(STORIES_DIR, exist_ok=True)

    async with sem:
        for attempt in range(1, 6):
            try:
                comm = edge_tts.Communicate(
                    text=item["text"],
                    voice=voice,
                    rate="-14%",
                    boundary="WordBoundary",
                )
                audio_chunks = bytearray()
                timings: list = []
                async for chunk in comm.stream():
                    ctype = chunk.get("type")
                    if ctype == "audio":
                        audio_chunks.extend(chunk["data"])
                    elif ctype == "WordBoundary":
                        s = round(chunk["offset"] / 10_000_000, 3)
                        e = round((chunk["offset"] + chunk["duration"]) / 10_000_000, 3)
                        timings.append([s, e, chunk["text"]])
                if len(audio_chunks) > 1000 and len(timings) > 0:
                    tmp = full_path + ".tmp"
                    with open(tmp, "wb") as f:
                        f.write(audio_chunks)
                    os.replace(tmp, full_path)
                    return item["audioId"], timings
            except Exception as exc:
                if attempt == 5:
                    raise RuntimeError(f"Failed story {item['audioId']}: {exc}") from exc
                await asyncio.sleep(1.5 * attempt)
    raise RuntimeError(f"No timings for {item['audioId']}")


async def main() -> None:
    words, stories = load_catalog_and_stories()
    existing_timings = load_existing_timings()

    missing_words = [
        w for w in words
        if not (os.path.exists(os.path.join(WORDS_DIR, os.path.basename(w["src"])))
                and os.path.getsize(os.path.join(WORDS_DIR, os.path.basename(w["src"]))) > 1000)
    ]
    missing_stories = [
        s for s in stories
        if s["audioId"] not in existing_timings
        or not os.path.exists(os.path.join(STORIES_DIR, s["fname"]))
    ]

    print(f"Missing words: {len(missing_words)} | Missing stories: {len(missing_stories)}", flush=True)
    sem = asyncio.Semaphore(3)

    if missing_words:
        w_tasks = [asyncio.create_task(synth_word(sem, w)) for w in missing_words]
        done = 0
        for fut in asyncio.as_completed(w_tasks):
            fname = await fut
            done += 1
            if done % 15 == 0 or done == len(missing_words):
                print(f"  [words {done}/{len(missing_words)}] {fname}", flush=True)

    if missing_stories:
        s_tasks = [asyncio.create_task(synth_story(sem, s)) for s in missing_stories]
        done = 0
        for fut in asyncio.as_completed(s_tasks):
            aid, timings = await fut
            existing_timings[aid] = timings
            done += 1
            if done % 6 == 0 or done == len(missing_stories):
                print(f"  [stories {done}/{len(missing_stories)}] {aid} ({len(timings)} words)", flush=True)

        ordered = {s["audioId"]: existing_timings[s["audioId"]] for s in stories if s["audioId"] in existing_timings}
        ts_lines = [
            "import type { GreekAudioId } from './greekAudioCatalog';",
            "",
            "/**",
            " * Exact millisecond word-level timings captured directly from Microsoft Neural Greek",
            " * (el-GR-AthinaNeural & el-GR-NestorasNeural) WordBoundary events.",
            " * Tuple format: [startSeconds, endSeconds, spokenWord]",
            " */",
            "export type StoryWordTiming = readonly [startSec: number, endSec: number, word: string];",
            "",
            "export const STORY_WORD_TIMINGS: Partial<Record<GreekAudioId, readonly StoryWordTiming[]>> = "
            + json.dumps(ordered, ensure_ascii=False, separators=(",", ":"))
            + ";",
            "",
        ]
        with open(TIMINGS_TS, "w", encoding="utf-8") as f:
            f.write("\n".join(ts_lines))
        print(f"Updated {TIMINGS_TS} with {len(ordered)} story chapters.", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
