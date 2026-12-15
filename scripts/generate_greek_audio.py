#!/usr/bin/env python3
"""
Generate expressive placeholder Greek (.mp3) voice recordings for Mythiko Chorio.
Outputs genuine MP3 audio files under public/audio/el/{ui,words,stories}/.
Later, swap any .mp3 with studio voice-actor recordings without changing app code!
"""
import concurrent.futures
import os
from gtts import gTTS

OUT_ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "audio", "el")

CLIPS = [
    # UI & Navigation
    ("ui/mythiko_chorio.mp3", "Μυθικό Χωριό!", False),
    ("ui/poios_paizei.mp3", "Ποιος εξερευνά σήμερα;", False),
    ("ui/kalos_irthes.mp3", "Καλώς ήρθες στο Μυθικό Χωριό! Πάμε να εξερευνήσουμε!", False),
    ("ui/chartis_odysseias.mp3", "Χάρτης Οδύσσειας!", False),
    ("ui/anoichtos_kosmos.mp3", "Ανοιχτός Κόσμος! Το χωριό μου!", False),
    ("ui/ora_paramythiou.mp3", "Ώρα Παραμυθιού! Μύθοι του Αισώπου.", False),
    ("ui/mikra_paichnidia.mp3", "Μικρά Παιχνίδια!", False),
    ("ui/pame.mp3", "Πάμε!", False),
    ("ui/bravo.mp3", "Μπράβο! Υπέροχα!", False),
    ("ui/prospathise_xana.mp3", "Καλή προσπάθεια! Δοκίμασε ξανά!", False),
    ("ui/kleidomeno_daskala.mp3", "Αυτό το νησί θα το ξεκλειδώσει σύντομα η δασκάλα σου!", False),
    ("ui/akouo_vrisko.mp3", "Άκουω και βρίσκω! Πάτα τη σωστή εικόνα!", False),
    ("ui/ftiaxe_lexi.mp3", "Φτιάξε τη λέξη με τα ελληνικά γράμματα!", False),
    ("ui/mnimi_agoras.mp3", "Μνήμη της Αγοράς! Βρες τα ταιριαστά ζευγάρια!", False),
    ("ui/telos_paichnidiou.mp3", "Φανταστικά! Ολοκλήρωσες την αποστολή! Πήρες αστέρια!", False),

    # Tappable Greek Vocabulary Words
    ("words/delfini.mp3", "Δελφίνι!", False),
    ("words/koukouvagia.mp3", "Κουκουβάγια!", False),
    ("words/pigasos.mp3", "Πήγασος!", False),
    ("words/elia.mp3", "Ελιά!", False),
    ("words/ilios.mp3", "Ήλιος!", False),
    ("words/thalassa.mp3", "Θάλασσα!", False),
    ("words/karavi.mp3", "Καράβι!", False),
    ("words/spiti.mp3", "Σπίτι!", False),
    ("words/feggari.mp3", "Φεγγάρι!", False),
    ("words/asteri.mp3", "Αστέρι!", False),
    ("words/stefani.mp3", "Δάφνινο στεφάνι!", False),
    ("words/amforeas.mp3", "Αμφορέας!", False),
    ("words/kanapes.mp3", "Καναπές!", False),
    ("words/chali.mp3", "Χαλί!", False),
    ("words/parathyro.mp3", "Παράθυρο!", False),
    ("words/kouzina.mp3", "Κουζίνα!", False),
    ("words/chelona.mp3", "Χελώνα!", False),
    ("words/lagos.mp3", "Λαγός!", False),
    ("words/liontari.mp3", "Λιοντάρι!", False),
    ("words/pontiki.mp3", "Ποντίκι!", False),
    ("words/alepou.mp3", "Αλεπού!", False),
    ("words/stafylia.mp3", "Σταφύλια!", False),
    ("words/myrmigki.mp3", "Μυρμήγκι!", False),
    ("words/tzitzikas.mp3", "Τζίτζικας!", False),

    # Interactive Aesop's Fables (multi-chapter gentle calm narration)
    ("stories/tortoise_intro.mp3", "Αργά και σταθερά, η μικρή χελώνα έφτασε στο ήσυχο μονοπάτι με τις ελιές κάτω από το φεγγάρι. Τι λες να κάνει τώρα;", False),
    ("stories/tortoise_choice_a.mp3", "Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια και πέρασε απαλά δίπλα από τον λαγό που κοιμόταν.", False),
    ("stories/tortoise_choice_b.mp3", "Η χελώνα πήρε μια βαθιά ανάσα κάτω από την ασημένια ελιά και άκουσε τα τριζόνια της νύχτας να της δίνουν κουράγιο.", False),
    ("stories/tortoise_finale_a.mp3", "Στο φωτεινό λιμάνι, όλα τα ζώα χειροκρότησαν τη χελώνα! Κι όταν ξύπνησε ο λαγός, εκείνη μοιράστηκε μαζί του δροσερό νερό και ένα μεγάλο χαμόγελο.", False),
    ("stories/tortoise_finale_b.mp3", "Η χελώνα έφτασε στον τερματισμό με ήρεμη καρδιά, και μαζί με τον λαγό κοίταξαν τα αστέρια πάνω από το Αιγαίο σαν καλοί φίλοι.", False),
    ("stories/tortoise_moral.mp3", "Η υπομονή και η επιμονή μάς πηγαίνουν πιο μακριά από τη βιασύνη. Καληνύχτα!", False),

    ("stories/lion_intro.mp3", "Ένα μικρό ποντίκι άκουσε έναν απαλό στεναγμό στο ήσυχο λιβάδι του Αιγαίου. Το λιοντάρι είχε μπλεχτεί σε ένα δίχτυ!", False),
    ("stories/lion_choice_a.mp3", "Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους από το σχοινί κάτω από τα λαμπερά αστέρια.", False),
    ("stories/lion_choice_b.mp3", "Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι το δυνατό λιοντάρι στάθηκε ήσυχο όσο το ποντίκι δούλευε.", False),
    ("stories/lion_finale_a.mp3", "Ξαφνικά το τελευταίο σχοινί άνοιξε! Το λιοντάρι έσκυψε απαλά, ευχαρίστησε το μικρό του φίλο και περπάτησαν μαζί ως το φεγγαρόλουστο χωριό.", False),
    ("stories/lion_finale_b.mp3", "Το λιοντάρι σήκωσε το μικρό ποντίκι στον ώμο του για να δει όλη τη θάλασσα από ψηλά, κι έγιναν αχώριστοι φίλοι για πάντα.", False),
    ("stories/lion_moral.mp3", "Καμία καλή πράξη, όσο μικρή κι αν είναι, δεν πάει ποτέ χαμένη. Καληνύχτα!", False),

    ("stories/fox_intro.mp3", "Γλυκά μωβ σταφύλια έλαμπαν ψηλά σε μια κυκλαδίτικη κληματαριά, και η περίεργη αλεπού τα κοίταζε με θαυμασμό.", False),
    ("stories/fox_choice_a.mp3", "Η σοφή κουκουβάγια τής θύμισε πως αύριο θα ωριμάσουν τα χαμηλά τσαμπιά, και της έδειξε το μονοπάτι του κήπου.", False),
    ("stories/fox_choice_b.mp3", "Αντί να γκρινιάξει, η αλεπού εξερεύνησε ήρεμα τον πέτρινο τοίχο και μύρισε γλυκά αρώματα στον αέρα.", False),
    ("stories/fox_finale_a.mp3", "Δίπλα στην παλιά ελιά, η αλεπού βρήκε ώριμα σύκα και τα μοιράστηκε με τη σοφή κουκουβάγια κάτω από το απαλό φως του φεγγαριού.", False),
    ("stories/fox_finale_b.mp3", "Πάνω στο μαλακό τριφύλλι περίμενε ένα γλυκό τσαμπί σταφύλια! Η αλεπού χαμογέλασε χαρούμενη που δεν τα παράτησε.", False),
    ("stories/fox_moral.mp3", "Όταν κάτι είναι δύσκολο, η υπομονή και η περιέργεια κερδίζουν πάντα. Καληνύχτα!", False),

    ("stories/ant_intro.mp3", "Κάτω από το μισοφέγγαρο, ο τζίτζικας κούρδισε τη μικρή του λύρα δίπλα στο εργατικό μυρμήγκι.", False),
    ("stories/ant_choice_a.mp3", "Ο τζίτζικας βοήθησε το μυρμήγκι να μεταφέρουν δύο καρπούς ελιάς στη ζεστή αποθήκη τους.", False),
    ("stories/ant_choice_b.mp3", "Ο τζίτζικας υποσχέθηκε να βοηθήσει νωρίς το πρωί και κάθισε δίπλα στο μυρμήγκι για να το ξεκουράσει με μουσική.", False),
    ("stories/ant_finale_a.mp3", "Μετά τη δουλειά, το μυρμήγκι έστρωσε ένα ζεστό τραπέζι και χειροκρότησε το πιο γλυκό νανούρισμα της λύρας!", False),
    ("stories/ant_finale_b.mp3", "Η απαλή μελωδία ταξίδεψε σε όλο το λιβάδι του Αιγαίου, κι οι δύο φίλοι αποκοιμήθηκαν ήρεμοι περιμένοντας τον πρωινό ήλιο.", False),
    ("stories/ant_moral.mp3", "Υπάρχει καλή ώρα για βοήθεια και όμορφη ώρα για τραγούδι. Καληνύχτα!", False),
]


def gen_one(item: tuple[str, str, bool]) -> str:
    rel_path, text, slow = item
    full_path = os.path.join(OUT_ROOT, rel_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    if os.path.exists(full_path) and os.path.getsize(full_path) > 1000:
        return rel_path
    tts = gTTS(text=text, lang="el", slow=slow)
    tts.save(full_path)
    return rel_path


def main() -> None:
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(gen_one, CLIPS))
    print(f"Generated {len(results)} Greek MP3 recordings under {OUT_ROOT}")


if __name__ == "__main__":
    main()
