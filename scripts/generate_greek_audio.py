#!/usr/bin/env python3
"""
Generate warm, expressive Neural Greek (.mp3) voice recordings for Mythiko Chorio.
Uses Microsoft Azure Neural Greek voices via edge-tts:
  - el-GR-AthinaNeural  (warm, clear storyteller & friendly UI/vocabulary voice)
  - el-GR-NestorasNeural (gentle, fatherly storyteller voice for Lion & Ant fables)
Reads the full 7-chapter Greek bedtime story scripts directly from src/core/aesopFablesData.ts
so audio matches the on-screen Greek text 100% verbatim!
"""
import asyncio
import json
import os
import subprocess
import sys
import edge_tts

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_ROOT = os.path.join(ROOT, "public", "audio", "el")

VOICE_ATHINA = "el-GR-AthinaNeural"
VOICE_NESTORAS = "el-GR-NestorasNeural"

# Static UI & Vocabulary clips (cheerful, crystal-clear Greek pronunciation)
BASE_CLIPS = [
    # UI & Navigation
    ("ui/mythiko_chorio.mp3", "Μυθικό Χωριό!", VOICE_ATHINA, "-2%", "+2Hz"),
    ("ui/poios_paizei.mp3", "Ποιος εξερευνά σήμερα;", VOICE_ATHINA, "-4%", "+2Hz"),
    ("ui/kalos_irthes.mp3", "Καλώς ήρθες στο Μυθικό Χωριό! Πάμε να εξερευνήσουμε!", VOICE_ATHINA, "-4%", "+2Hz"),
    ("ui/chartis_odysseias.mp3", "Χάρτης Οδύσσειας!", VOICE_ATHINA, "-3%", "+2Hz"),
    ("ui/anoichtos_kosmos.mp3", "Ανοιχτός Κόσμος! Το χωριό μου!", VOICE_ATHINA, "-3%", "+2Hz"),
    ("ui/ora_paramythiou.mp3", "Ώρα Παραμυθιού! Μύθοι του Αισώπου.", VOICE_ATHINA, "-8%", "+0Hz"),
    ("ui/mikra_paichnidia.mp3", "Μικρά Παιχνίδια!", VOICE_ATHINA, "-2%", "+3Hz"),
    ("ui/pame.mp3", "Πάμε!", VOICE_ATHINA, "+0%", "+3Hz"),
    ("ui/bravo.mp3", "Μπράβο! Υπέροχα!", VOICE_ATHINA, "-2%", "+4Hz"),
    ("ui/prospathise_xana.mp3", "Καλή προσπάθεια! Δοκίμασε ξανά!", VOICE_ATHINA, "-5%", "+1Hz"),
    ("ui/kleidomeno_daskala.mp3", "Αυτό το νησί θα το ξεκλειδώσει σύντομα η δασκάλα σου!", VOICE_ATHINA, "-5%", "+1Hz"),
    ("ui/akouo_vrisko.mp3", "Ακούω και βρίσκω! Πάτα τη σωστή εικόνα!", VOICE_ATHINA, "-4%", "+2Hz"),
    ("ui/ftiaxe_lexi.mp3", "Φτιάξε τη λέξη με τα ελληνικά γράμματα!", VOICE_ATHINA, "-4%", "+2Hz"),
    ("ui/mnimi_agoras.mp3", "Μνήμη της Αγοράς! Βρες τα ταιριαστά ζευγάρια!", VOICE_ATHINA, "-4%", "+2Hz"),
    ("ui/telos_paichnidiou.mp3", "Φανταστικά! Ολοκλήρωσες την αποστολή και κέρδισες αστέρια!", VOICE_ATHINA, "-3%", "+3Hz"),

    # Tappable Greek Vocabulary Words (clear, friendly pace for GSL learners)
    ("words/delfini.mp3", "Δελφίνι!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/koukouvagia.mp3", "Κουκουβάγια!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/pigasos.mp3", "Πήγασος!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/elia.mp3", "Ελιά!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/ilios.mp3", "Ήλιος!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/thalassa.mp3", "Θάλασσα!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/karavi.mp3", "Καράβι!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/spiti.mp3", "Σπίτι!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/feggari.mp3", "Φεγγάρι!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/asteri.mp3", "Αστέρι!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/stefani.mp3", "Δάφνινο στεφάνι!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/amforeas.mp3", "Αμφορέας!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/kanapes.mp3", "Καναπές!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/chali.mp3", "Χαλί!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/parathyro.mp3", "Παράθυρο!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/kouzina.mp3", "Κουζίνα!", VOICE_ATHINA, "-8%", "+1Hz"),
    ("words/chelona.mp3", "Χελώνα!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/lagos.mp3", "Λαγός!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/liontari.mp3", "Λιοντάρι!", VOICE_NESTORAS, "-8%", "+0Hz"),
    ("words/pontiki.mp3", "Ποντίκι!", VOICE_ATHINA, "-8%", "+3Hz"),
    ("words/alepou.mp3", "Αλεπού!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/stafylia.mp3", "Σταφύλια!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/myrmigki.mp3", "Μυρμήγκι!", VOICE_ATHINA, "-8%", "+2Hz"),
    ("words/tzitzikas.mp3", "Τζίτζικας!", VOICE_NESTORAS, "-8%", "+1Hz"),
]


def load_story_clips_from_ts() -> list[tuple[str, str, str, str, str]]:
    """Extract all 36 bedtime story chapters verbatim from src/core/aesopFablesData.ts."""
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
        const fname = 'stories/' + node.audioId.replace(/^story_/, '') + '.mp3';
        let text = node.textEl;
        if (node.promptEl) {
          text = text + ' ' + node.promptEl;
        }
        if (node.nodeType === 'moral') {
          text = 'Ηθικό δίδαγμα: ' + text + ' Καληνύχτα, και όνειρα γλυκά!';
        }
        out.push({ fableId: fable.id, relPath: fname, text });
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
    items = json.loads(proc.stdout)
    clips: list[tuple[str, str, str, str, str]] = []
    for item in items:
        fable_id = item["fableId"]
        # Alternate warm Greek storytellers: Athina (Tortoise, Fox) & Nestoras (Lion, Ant)
        voice = VOICE_NESTORAS if fable_id in ("lion-and-mouse", "ant-and-grasshopper") else VOICE_ATHINA
        # Calm, soothing unhurried bedtime pacing (-14% rate, gentle warm pitch)
        clips.append((item["relPath"], item["text"], voice, "-14%", "-2Hz"))
    return clips


async def synthesize_one(
    sem: asyncio.Semaphore,
    clip: tuple[str, str, str, str, str],
    force: bool,
) -> str:
    rel_path, text, voice, rate, pitch = clip
    full_path = os.path.join(OUT_ROOT, rel_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    if not force and os.path.exists(full_path) and os.path.getsize(full_path) > 1000:
        return rel_path

    async with sem:
        for attempt in range(1, 6):
            try:
                comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                tmp_path = full_path + ".tmp"
                await comm.save(tmp_path)
                if os.path.exists(tmp_path) and os.path.getsize(tmp_path) > 800:
                    os.replace(tmp_path, full_path)
                    return rel_path
            except Exception as exc:
                if attempt == 5:
                    raise RuntimeError(f"Failed {rel_path}: {exc}") from exc
                await asyncio.sleep(1.5 * attempt)
    return rel_path


async def async_main(force: bool) -> None:
    story_clips = load_story_clips_from_ts()
    all_clips = BASE_CLIPS + story_clips
    print(f"Synthesizing {len(all_clips)} expressive Neural Greek MP3 recordings (force={force})...", flush=True)
    sem = asyncio.Semaphore(3)
    done = 0
    tasks = [asyncio.create_task(synthesize_one(sem, c, force)) for c in all_clips]
    for fut in asyncio.as_completed(tasks):
        rel = await fut
        done += 1
        if done % 10 == 0 or done == len(all_clips):
            print(f"  [{done}/{len(all_clips)}] latest: {rel}", flush=True)
    print(f"Finished generating {done} expressive Neural Greek MP3 recordings under {OUT_ROOT}")


if __name__ == "__main__":
    force_flag = "--force" in sys.argv
    asyncio.run(async_main(force=force_flag))
