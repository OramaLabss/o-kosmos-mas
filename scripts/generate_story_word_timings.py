#!/usr/bin/env python3
"""
Generate exact millisecond WordBoundary timestamps (and frame-locked MP3s) for all 36
Mythiko Chorio bedtime story chapters using Microsoft Neural Greek voices via edge-tts.
Outputs src/core/storyWordTimings.ts so StoryTimeScreen highlights every word in exact
lockstep with the spoken Greek narrator.
"""
import asyncio
import json
import os
import subprocess
import edge_tts

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_AUDIO_DIR = os.path.join(ROOT, "public", "audio", "el", "stories")
OUT_TS_FILE = os.path.join(ROOT, "src", "core", "storyWordTimings.ts")

VOICE_ATHINA = "el-GR-AthinaNeural"
VOICE_NESTORAS = "el-GR-NestorasNeural"


def load_story_chapters() -> list[dict]:
    node_code = r"""
    import esbuild from 'esbuild';
    const built = await esbuild.build({
      entryPoints: ['src/core/aesopFablesData.ts'],
      bundle: true,
      write: false,
      format: 'esm',
    });
    const modUrl = 'data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64');
    const { AESOP_FABLES } = await import(modUrl);
    const out = [];
    for (const fable of AESOP_FABLES) {
      for (const node of Object.values(fable.nodes)) {
        const fname = node.audioId.replace(/^story_/, '') + '.mp3';
        let text = node.textEl;
        if (node.promptEl) {
          text = text + ' ' + node.promptEl;
        }
        if (node.nodeType === 'moral') {
          text = 'Ηθικό δίδαγμα: ' + text + ' Καληνύχτα, και όνειρα γλυκά!';
        }
        out.push({
          fableId: fable.id,
          audioId: node.audioId,
          fname,
          text,
          bodyText: node.textEl,
          isMoral: node.nodeType === 'moral',
        });
      }
    }
    console.log(JSON.stringify(out));
    """
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", node_code],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


async def synth_with_timings(sem: asyncio.Semaphore, item: dict) -> tuple[str, list[list]]:
    voice = VOICE_NESTORAS if item["fableId"] in ("lion-and-mouse", "ant-and-grasshopper") else VOICE_ATHINA
    full_path = os.path.join(OUT_AUDIO_DIR, item["fname"])
    os.makedirs(os.path.dirname(full_path), exist_ok=True)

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
                timings: list[list] = []
                async for chunk in comm.stream():
                    ctype = chunk.get("type")
                    if ctype == "audio":
                        audio_chunks.extend(chunk["data"])
                    elif ctype == "WordBoundary":
                        # offset and duration are in 100-nanosecond ticks -> seconds
                        start_sec = round(chunk["offset"] / 10_000_000, 3)
                        end_sec = round((chunk["offset"] + chunk["duration"]) / 10_000_000, 3)
                        timings.append([start_sec, end_sec, chunk["text"]])

                if len(audio_chunks) > 1000 and len(timings) > 0:
                    tmp_path = full_path + ".tmp"
                    with open(tmp_path, "wb") as f:
                        f.write(audio_chunks)
                    os.replace(tmp_path, full_path)
                    return item["audioId"], timings
            except Exception as exc:
                if attempt == 5:
                    raise RuntimeError(f"Failed {item['audioId']}: {exc}") from exc
                await asyncio.sleep(1.5 * attempt)

    raise RuntimeError(f"No timings captured for {item['audioId']}")


async def main() -> None:
    items = load_story_chapters()
    print(f"Capturing exact WordBoundary timings for {len(items)} Greek story chapters...", flush=True)
    sem = asyncio.Semaphore(3)
    results: dict[str, list[list]] = {}

    tasks = [asyncio.create_task(synth_with_timings(sem, it)) for it in items]
    done = 0
    for fut in asyncio.as_completed(tasks):
        audio_id, timings = await fut
        results[audio_id] = timings
        done += 1
        if done % 6 == 0 or done == len(items):
            print(f"  [{done}/{len(items)}] {audio_id} ({len(timings)} words)", flush=True)

    ordered = {it["audioId"]: results[it["audioId"]] for it in items}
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
    with open(OUT_TS_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))

    print(f"Wrote exact word timings for {len(ordered)} chapters to {OUT_TS_FILE}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
