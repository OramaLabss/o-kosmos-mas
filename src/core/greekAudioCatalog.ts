export interface GreekAudioEntry {
  id: GreekAudioId;
  src: string;
  el: string;
  en: string;
  phonetic?: string;
  category: 'ui' | 'word' | 'story';
  sfx?: 'pop' | 'splash' | 'owl' | 'sparkle' | 'lock';
}

export type GreekAudioId =
  // UI & Navigation
  | 'ui_mythiko_chorio'
  | 'ui_poios_paizei'
  | 'ui_kalos_irthes'
  | 'ui_chartis_odysseias'
  | 'ui_anoichtos_kosmos'
  | 'ui_ora_paramythiou'
  | 'ui_mikra_paichnidia'
  | 'ui_pame'
  | 'ui_bravo'
  | 'ui_prospathise_xana'
  | 'ui_kleidomeno_daskala'
  | 'ui_akouo_vrisko'
  | 'ui_ftiaxe_lexi'
  | 'ui_mnimi_agoras'
  | 'ui_telos_paichnidiou'
  // Tappable Greek Vocabulary Words
  | 'word_delfini'
  | 'word_koukouvagia'
  | 'word_pigasos'
  | 'word_elia'
  | 'word_ilios'
  | 'word_thalassa'
  | 'word_karavi'
  | 'word_spiti'
  | 'word_feggari'
  | 'word_asteri'
  | 'word_stefani'
  | 'word_amforeas'
  | 'word_kanapes'
  | 'word_chali'
  | 'word_parathyro'
  | 'word_kouzina'
  | 'word_chelona'
  | 'word_lagos'
  | 'word_liontari'
  | 'word_pontiki'
  | 'word_alepou'
  | 'word_stafylia'
  | 'word_myrmigki'
  | 'word_tzitzikas'
  // Interactive Aesop's Fables (7-chapter bedtime narration)
  | 'story_tortoise_intro'
  | 'story_tortoise_journey'
  | 'story_tortoise_choice_a'
  | 'story_tortoise_choice_b'
  | 'story_tortoise_turning_point'
  | 'story_tortoise_finale_a'
  | 'story_tortoise_finale_b'
  | 'story_tortoise_epilogue'
  | 'story_tortoise_moral'
  | 'story_lion_intro'
  | 'story_lion_journey'
  | 'story_lion_choice_a'
  | 'story_lion_choice_b'
  | 'story_lion_turning_point'
  | 'story_lion_finale_a'
  | 'story_lion_finale_b'
  | 'story_lion_epilogue'
  | 'story_lion_moral'
  | 'story_fox_intro'
  | 'story_fox_journey'
  | 'story_fox_choice_a'
  | 'story_fox_choice_b'
  | 'story_fox_turning_point'
  | 'story_fox_finale_a'
  | 'story_fox_finale_b'
  | 'story_fox_epilogue'
  | 'story_fox_moral'
  | 'story_ant_intro'
  | 'story_ant_journey'
  | 'story_ant_choice_a'
  | 'story_ant_choice_b'
  | 'story_ant_turning_point'
  | 'story_ant_finale_a'
  | 'story_ant_finale_b'
  | 'story_ant_epilogue'
  | 'story_ant_moral';

export const GREEK_AUDIO_CATALOG: Record<GreekAudioId, GreekAudioEntry> = {
  // UI & Navigation
  ui_mythiko_chorio: {
    id: 'ui_mythiko_chorio',
    src: '/audio/el/ui/mythiko_chorio.mp3',
    el: 'Μυθικό Χωριό',
    en: 'Mythiko Chorio',
    phonetic: 'Mee-thee-KO ho-ree-O',
    category: 'ui',
    sfx: 'sparkle',
  },
  ui_poios_paizei: {
    id: 'ui_poios_paizei',
    src: '/audio/el/ui/poios_paizei.mp3',
    el: 'Ποιος εξερευνά σήμερα;',
    en: "Who's Exploring Today?",
    category: 'ui',
    sfx: 'pop',
  },
  ui_kalos_irthes: {
    id: 'ui_kalos_irthes',
    src: '/audio/el/ui/kalos_irthes.mp3',
    el: 'Καλώς ήρθες στο Μυθικό Χωριό!',
    en: 'Welcome to Mythiko Chorio!',
    category: 'ui',
    sfx: 'sparkle',
  },
  ui_chartis_odysseias: {
    id: 'ui_chartis_odysseias',
    src: '/audio/el/ui/chartis_odysseias.mp3',
    el: 'Χάρτης Οδύσσειας',
    en: 'Odyssey Map',
    category: 'ui',
    sfx: 'pop',
  },
  ui_anoichtos_kosmos: {
    id: 'ui_anoichtos_kosmos',
    src: '/audio/el/ui/anoichtos_kosmos.mp3',
    el: 'Ανοιχτός Κόσμος',
    en: 'Open World • My Village',
    category: 'ui',
    sfx: 'pop',
  },
  ui_ora_paramythiou: {
    id: 'ui_ora_paramythiou',
    src: '/audio/el/ui/ora_paramythiou.mp3',
    el: 'Ώρα Παραμυθιού',
    en: "Story Time • Aesop's Fables",
    category: 'ui',
    sfx: 'pop',
  },
  ui_mikra_paichnidia: {
    id: 'ui_mikra_paichnidia',
    src: '/audio/el/ui/mikra_paichnidia.mp3',
    el: 'Μικρά Παιχνίδια',
    en: 'Mini Games • Quick Quests',
    category: 'ui',
    sfx: 'pop',
  },
  ui_pame: {
    id: 'ui_pame',
    src: '/audio/el/ui/pame.mp3',
    el: 'Πάμε!',
    en: "Let's Play!",
    phonetic: 'PAH-meh',
    category: 'ui',
    sfx: 'sparkle',
  },
  ui_bravo: {
    id: 'ui_bravo',
    src: '/audio/el/ui/bravo.mp3',
    el: 'Μπράβο! Υπέροχα!',
    en: 'Bravo! Wonderful!',
    phonetic: 'BRAH-vo',
    category: 'ui',
    sfx: 'sparkle',
  },
  ui_prospathise_xana: {
    id: 'ui_prospathise_xana',
    src: '/audio/el/ui/prospathise_xana.mp3',
    el: 'Καλή προσπάθεια! Δοκίμασε ξανά!',
    en: 'Good try! Try again!',
    category: 'ui',
    sfx: 'pop',
  },
  ui_kleidomeno_daskala: {
    id: 'ui_kleidomeno_daskala',
    src: '/audio/el/ui/kleidomeno_daskala.mp3',
    el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
    en: 'Your teacher will unlock this island soon!',
    category: 'ui',
    sfx: 'lock',
  },
  ui_akouo_vrisko: {
    id: 'ui_akouo_vrisko',
    src: '/audio/el/ui/akouo_vrisko.mp3',
    el: 'Ακούω & Βρίσκω',
    en: 'Listen & Match',
    category: 'ui',
    sfx: 'pop',
  },
  ui_ftiaxe_lexi: {
    id: 'ui_ftiaxe_lexi',
    src: '/audio/el/ui/ftiaxe_lexi.mp3',
    el: 'Φτιάξε τη Λέξη',
    en: 'Greek Letter Builder',
    category: 'ui',
    sfx: 'pop',
  },
  ui_mnimi_agoras: {
    id: 'ui_mnimi_agoras',
    src: '/audio/el/ui/mnimi_agoras.mp3',
    el: 'Μνήμη της Αγοράς',
    en: 'Agora Memory Pairs',
    category: 'ui',
    sfx: 'pop',
  },
  ui_telos_paichnidiou: {
    id: 'ui_telos_paichnidiou',
    src: '/audio/el/ui/telos_paichnidiou.mp3',
    el: 'Φανταστικά! Ολοκλήρωσες την αποστολή!',
    en: 'Fantastic! You finished the quest!',
    category: 'ui',
    sfx: 'sparkle',
  },

  // Tappable Greek Vocabulary Words
  word_delfini: {
    id: 'word_delfini',
    src: '/audio/el/words/delfini.mp3',
    el: 'Δελφίνι',
    en: 'Dolphin',
    phonetic: 'thel-FEE-nee',
    category: 'word',
    sfx: 'splash',
  },
  word_koukouvagia: {
    id: 'word_koukouvagia',
    src: '/audio/el/words/koukouvagia.mp3',
    el: 'Κουκουβάγια',
    en: 'Owl',
    phonetic: 'koo-koo-VAH-ya',
    category: 'word',
    sfx: 'owl',
  },
  word_pigasos: {
    id: 'word_pigasos',
    src: '/audio/el/words/pigasos.mp3',
    el: 'Πήγασος',
    en: 'Pegasus',
    phonetic: 'PEE-ga-sos',
    category: 'word',
    sfx: 'sparkle',
  },
  word_elia: {
    id: 'word_elia',
    src: '/audio/el/words/elia.mp3',
    el: 'Ελιά',
    en: 'Olive Tree',
    phonetic: 'eh-LYAH',
    category: 'word',
    sfx: 'pop',
  },
  word_ilios: {
    id: 'word_ilios',
    src: '/audio/el/words/ilios.mp3',
    el: 'Ήλιος',
    en: 'Sun',
    phonetic: 'EE-lyos',
    category: 'word',
    sfx: 'sparkle',
  },
  word_thalassa: {
    id: 'word_thalassa',
    src: '/audio/el/words/thalassa.mp3',
    el: 'Θάλασσα',
    en: 'Sea',
    phonetic: 'THAH-la-sa',
    category: 'word',
    sfx: 'splash',
  },
  word_karavi: {
    id: 'word_karavi',
    src: '/audio/el/words/karavi.mp3',
    el: 'Καράβι',
    en: 'Ship',
    phonetic: 'ka-RAH-vee',
    category: 'word',
    sfx: 'splash',
  },
  word_spiti: {
    id: 'word_spiti',
    src: '/audio/el/words/spiti.mp3',
    el: 'Σπίτι',
    en: 'House',
    phonetic: 'SPEE-tee',
    category: 'word',
    sfx: 'pop',
  },
  word_feggari: {
    id: 'word_feggari',
    src: '/audio/el/words/feggari.mp3',
    el: 'Φεγγάρι',
    en: 'Moon',
    phonetic: 'feng-GAH-ree',
    category: 'word',
    sfx: 'sparkle',
  },
  word_asteri: {
    id: 'word_asteri',
    src: '/audio/el/words/asteri.mp3',
    el: 'Αστέρι',
    en: 'Star',
    phonetic: 'a-STEH-ree',
    category: 'word',
    sfx: 'sparkle',
  },
  word_stefani: {
    id: 'word_stefani',
    src: '/audio/el/words/stefani.mp3',
    el: 'Δάφνινο στεφάνι',
    en: 'Laurel Wreath',
    phonetic: 'THAF-nee-no ste-FAH-nee',
    category: 'word',
    sfx: 'sparkle',
  },
  word_amforeas: {
    id: 'word_amforeas',
    src: '/audio/el/words/amforeas.mp3',
    el: 'Αμφορέας',
    en: 'Amphora',
    phonetic: 'am-fo-REH-as',
    category: 'word',
    sfx: 'pop',
  },
  word_kanapes: {
    id: 'word_kanapes',
    src: '/audio/el/words/kanapes.mp3',
    el: 'Καναπές',
    en: 'Sofa',
    phonetic: 'ka-na-PES',
    category: 'word',
    sfx: 'pop',
  },
  word_chali: {
    id: 'word_chali',
    src: '/audio/el/words/chali.mp3',
    el: 'Χαλί',
    en: 'Rug',
    phonetic: 'ha-LEE',
    category: 'word',
    sfx: 'pop',
  },
  word_parathyro: {
    id: 'word_parathyro',
    src: '/audio/el/words/parathyro.mp3',
    el: 'Παράθυρο',
    en: 'Window',
    phonetic: 'pa-RAH-thee-ro',
    category: 'word',
    sfx: 'pop',
  },
  word_kouzina: {
    id: 'word_kouzina',
    src: '/audio/el/words/kouzina.mp3',
    el: 'Κουζίνα',
    en: 'Kitchen',
    phonetic: 'koo-ZEE-na',
    category: 'word',
    sfx: 'pop',
  },
  word_chelona: {
    id: 'word_chelona',
    src: '/audio/el/words/chelona.mp3',
    el: 'Χελώνα',
    en: 'Tortoise',
    phonetic: 'he-LO-na',
    category: 'word',
    sfx: 'pop',
  },
  word_lagos: {
    id: 'word_lagos',
    src: '/audio/el/words/lagos.mp3',
    el: 'Λαγός',
    en: 'Hare',
    phonetic: 'la-GOS',
    category: 'word',
    sfx: 'pop',
  },
  word_liontari: {
    id: 'word_liontari',
    src: '/audio/el/words/liontari.mp3',
    el: 'Λιοντάρι',
    en: 'Lion',
    phonetic: 'lyon-DAH-ree',
    category: 'word',
    sfx: 'pop',
  },
  word_pontiki: {
    id: 'word_pontiki',
    src: '/audio/el/words/pontiki.mp3',
    el: 'Ποντίκι',
    en: 'Mouse',
    phonetic: 'pon-DEE-kee',
    category: 'word',
    sfx: 'pop',
  },
  word_alepou: {
    id: 'word_alepou',
    src: '/audio/el/words/alepou.mp3',
    el: 'Αλεπού',
    en: 'Fox',
    phonetic: 'a-le-POO',
    category: 'word',
    sfx: 'pop',
  },
  word_stafylia: {
    id: 'word_stafylia',
    src: '/audio/el/words/stafylia.mp3',
    el: 'Σταφύλια',
    en: 'Grapes',
    phonetic: 'sta-FEE-lya',
    category: 'word',
    sfx: 'pop',
  },
  word_myrmigki: {
    id: 'word_myrmigki',
    src: '/audio/el/words/myrmigki.mp3',
    el: 'Μυρμήγκι',
    en: 'Ant',
    phonetic: 'meer-MEEN-gee',
    category: 'word',
    sfx: 'pop',
  },
  word_tzitzikas: {
    id: 'word_tzitzikas',
    src: '/audio/el/words/tzitzikas.mp3',
    el: 'Τζίτζικας',
    en: 'Grasshopper',
    phonetic: 'DZEE-dzee-kas',
    category: 'word',
    sfx: 'pop',
  },

  // Aesop's Fables Stories (7-chapter bedtime narration)
  story_tortoise_intro: {
    id: 'story_tortoise_intro',
    src: '/audio/el/stories/tortoise_intro.mp3',
    el: 'Καθώς το χρυσό ηλιοβασίλεμα του Αιγαίου έσβηνε απαλά, το φεγγάρι ανέτειλε πάνω από τον ασημένιο ελαιώνα.',
    en: 'As the golden Aegean sunset faded softly, the moon rose above the silver olive grove.',
    category: 'story',
  },
  story_tortoise_journey: {
    id: 'story_tortoise_journey',
    src: '/audio/el/stories/tortoise_journey.mp3',
    el: 'Ο γρήγορος λαγός έτρεξε μπροστά, μα κάτω από τη δροσερή ιτιά ξάπλωσε για έναν σύντομο ύπνο.',
    en: 'Speedy Hare dashed ahead, yet curled up for a quick nap beneath the cool willow tree.',
    category: 'story',
  },
  story_tortoise_choice_a: {
    id: 'story_tortoise_choice_a',
    src: '/audio/el/stories/tortoise_choice_a.mp3',
    el: 'Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια και πέρασε απαλά δίπλα από τον λαγό που κοιμόταν.',
    en: 'Step by calm step, Tortoise followed the golden lanterns softly past the sleeping Hare.',
    category: 'story',
  },
  story_tortoise_choice_b: {
    id: 'story_tortoise_choice_b',
    src: '/audio/el/stories/tortoise_choice_b.mp3',
    el: 'Η χελώνα πήρε τρεις ήρεμες ανάσες κάτω από την ασημένια ελιά και άκουσε τα τριζόνια της νύχτας.',
    en: 'Tortoise paused for three calm breaths beneath the silver olive tree and listened to the night crickets.',
    category: 'story',
  },
  story_tortoise_turning_point: {
    id: 'story_tortoise_turning_point',
    src: '/audio/el/stories/tortoise_turning_point.mp3',
    el: 'Ο λαγός ξύπνησε ξαφνιασμένος, είδε τη χελώνα κοντά στο λιμάνι και έτρεξε όσο πιο γρήγορα μπορούσε.',
    en: 'Hare woke in surprise, saw Tortoise nearing the harbor, and sprinted as fast as he could.',
    category: 'story',
  },
  story_tortoise_finale_a: {
    id: 'story_tortoise_finale_a',
    src: '/audio/el/stories/tortoise_finale_a.mp3',
    el: 'Στο φωτεινό λιμάνι, όλα τα ζώα χειροκρότησαν τη χελώνα! Κι εκείνη μοιράστηκε δροσερό νερό με τον λαγό.',
    en: 'At the lantern-lit harbor, everyone cheered for Tortoise! She shared cool water and a warm smile with Hare.',
    category: 'story',
  },
  story_tortoise_finale_b: {
    id: 'story_tortoise_finale_b',
    src: '/audio/el/stories/tortoise_finale_b.mp3',
    el: 'Η χελώνα έφτασε στον τερματισμό με ήρεμη καρδιά, και μαζί με τον λαγό κοίταξαν τα αστέρια του Αιγαίου.',
    en: 'Tortoise reached the finish with a peaceful heart, and together with Hare watched the Aegean stars.',
    category: 'story',
  },
  story_tortoise_epilogue: {
    id: 'story_tortoise_epilogue',
    src: '/audio/el/stories/tortoise_epilogue.mp3',
    el: 'Το χρυσό φεγγάρι έστειλε μια απαλή αχτίδα πάνω σε όλο το Μυθικό Χωριό, ψιθυρίζοντας όνειρα γλυκά.',
    en: 'The golden moon cast a soft silvery glow across Mythiko Chorio, whispering sweet dreams.',
    category: 'story',
  },
  story_tortoise_moral: {
    id: 'story_tortoise_moral',
    src: '/audio/el/stories/tortoise_moral.mp3',
    el: 'Η υπομονή και η επιμονή μάς πηγαίνουν πιο μακριά από τη βιασύνη.',
    en: 'Steady patience and perseverance carry us farther than rushing.',
    category: 'story',
  },

  story_lion_intro: {
    id: 'story_lion_intro',
    src: '/audio/el/stories/lion_intro.mp3',
    el: 'Ένα μεγάλο χρυσό λιοντάρι ξεκουραζόταν κάτω από την ελιά και χαμογέλασε καλόκαρδα στο μικρό ποντίκι.',
    en: 'A big golden Lion rested beneath an olive tree and smiled kindly at little Mouse.',
    category: 'story',
  },
  story_lion_journey: {
    id: 'story_lion_journey',
    src: '/audio/el/stories/lion_journey.mp3',
    el: 'Το ποντίκι άκουσε έναν απαλό στεναγμό στο λιβάδι και βρήκε το λιοντάρι μπλεγμένο σε ένα παλιό δίχτυ.',
    en: 'Mouse heard a soft sigh in the meadow and found kind Lion tangled in an old fishing net.',
    category: 'story',
  },
  story_lion_choice_a: {
    id: 'story_lion_choice_a',
    src: '/audio/el/stories/lion_choice_a.mp3',
    el: 'Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους από το σχοινί κάτω από τα αστέρια.',
    en: 'With gentle patience, little Mouse nibbled one knot after another beneath the stars.',
    category: 'story',
  },
  story_lion_choice_b: {
    id: 'story_lion_choice_b',
    src: '/audio/el/stories/lion_choice_b.mp3',
    el: 'Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι έλυσαν μαζί το σχοινί.',
    en: 'Mouse whispered calmly so Lion stayed still, and together they loosened the rope.',
    category: 'story',
  },
  story_lion_turning_point: {
    id: 'story_lion_turning_point',
    src: '/audio/el/stories/lion_turning_point.mp3',
    el: 'Έμενε μόνο ένας τελευταίος κόμπος — και με μια γενναία προσπάθεια, το δίχτυ άνοιξε διάπλατα!',
    en: 'Only one final knot remained—and with one brave nibble, the net fell wide open!',
    category: 'story',
  },
  story_lion_finale_a: {
    id: 'story_lion_finale_a',
    src: '/audio/el/stories/lion_finale_a.mp3',
    el: 'Το λιοντάρι ευχαρίστησε το ποντίκι και περπάτησαν μαζί ως την πλατεία του φεγγαρόλουστου χωριού.',
    en: 'Lion gently thanked little Mouse and they walked together toward the moonlit village square.',
    category: 'story',
  },
  story_lion_finale_b: {
    id: 'story_lion_finale_b',
    src: '/audio/el/stories/lion_finale_b.mp3',
    el: 'Το λιοντάρι σήκωσε το μικρό ποντίκι στον ώμο του για να δει όλη τη θάλασσα από ψηλά, σαν αχώριστοι φίλοι.',
    en: 'Lion lifted little Mouse onto his shoulder to gaze over the sparkling Aegean Sea as lifelong friends.',
    category: 'story',
  },
  story_lion_epilogue: {
    id: 'story_lion_epilogue',
    src: '/audio/el/stories/lion_epilogue.mp3',
    el: 'Κάτω από το λαμπερό φεγγάρι και τα ήσυχα αστέρια, το λιοντάρι και το ποντίκι αποκοιμήθηκαν ήρεμα.',
    en: 'Beneath the glowing moon and quiet stars, Lion and little Mouse drifted peacefully to sleep.',
    category: 'story',
  },
  story_lion_moral: {
    id: 'story_lion_moral',
    src: '/audio/el/stories/lion_moral.mp3',
    el: 'Καμία καλή πράξη, όσο μικρή κι αν είναι, δεν πάει ποτέ χαμένη.',
    en: 'No act of kindness, no matter how small, is ever wasted.',
    category: 'story',
  },

  story_fox_intro: {
    id: 'story_fox_intro',
    src: '/audio/el/stories/fox_intro.mp3',
    el: 'Σε μια ήσυχη κυκλαδίτικη αυλή, γλυκά μωβ σταφύλια έλαμπαν ψηλά σε μια ξύλινη κληματαριά.',
    en: 'In a quiet Cycladic courtyard, sweet purple grapes shimmered high on a wooden trellis.',
    category: 'story',
  },
  story_fox_journey: {
    id: 'story_fox_journey',
    src: '/audio/el/stories/fox_journey.mp3',
    el: 'Η αλεπού δοκίμασε τρία άλματα, μα τότε άκουσε ένα φιλικό χου-χου από τη σοφή κουκουβάγια.',
    en: 'Fox tried three nimble hops, then heard a friendly hoo-hoo from Athena’s wise Owl.',
    category: 'story',
  },
  story_fox_choice_a: {
    id: 'story_fox_choice_a',
    src: '/audio/el/stories/fox_choice_a.mp3',
    el: 'Η σοφή κουκουβάγια τής θύμισε πως κάθε κήπος κρύβει όμορφα δώρα για όποιον έχει υπομονή.',
    en: 'Wise Owl reminded Fox that every garden holds lovely gifts for those with patience.',
    category: 'story',
  },
  story_fox_choice_b: {
    id: 'story_fox_choice_b',
    src: '/audio/el/stories/fox_choice_b.mp3',
    el: 'Αντί να γκρινιάξει, η αλεπού εξερεύνησε ήρεμα τον πέτρινο τοίχο του κήπου.',
    en: 'Instead of grumbling, Fox calmly explored the Cycladic stone garden wall.',
    category: 'story',
  },
  story_fox_turning_point: {
    id: 'story_fox_turning_point',
    src: '/audio/el/stories/fox_turning_point.mp3',
    el: 'Το βραδινό αεράκι έφερε ένα γλυκό άρωμα από την παλιά ελιά και το μαλακό τριφύλλι.',
    en: 'The evening breeze carried a sweet fragrance from the old olive tree and soft clover.',
    category: 'story',
  },
  story_fox_finale_a: {
    id: 'story_fox_finale_a',
    src: '/audio/el/stories/fox_finale_a.mp3',
    el: 'Δίπλα στην παλιά ελιά, η αλεπού βρήκε ώριμα σύκα και τα μοιράστηκε με τη σοφή κουκουβάγια.',
    en: 'Beside the ancient olive tree, Fox discovered sweet figs and shared them with wise Owl.',
    category: 'story',
  },
  story_fox_finale_b: {
    id: 'story_fox_finale_b',
    src: '/audio/el/stories/fox_finale_b.mp3',
    el: 'Πάνω στο μαλακό τριφύλλι περίμενε ένα γλυκό τσαμπί σταφύλια! Η αλεπού χαμογέλασε χαρούμενη.',
    en: 'Resting in soft clover waited a sweet bunch of ripe grapes! Fox smiled warmly.',
    category: 'story',
  },
  story_fox_epilogue: {
    id: 'story_fox_epilogue',
    src: '/audio/el/stories/fox_epilogue.mp3',
    el: 'Η αλεπού τυλίχτηκε με τη ζεστή της ουρά, κι η κουκουβάγια φύλαγε ήσυχα την κυκλαδίτικη αυλή.',
    en: 'Fox curled up in her warm tail while wise Owl watched gently over the Cycladic courtyard.',
    category: 'story',
  },
  story_fox_moral: {
    id: 'story_fox_moral',
    src: '/audio/el/stories/fox_moral.mp3',
    el: 'Όταν κάτι είναι δύσκολο, η υπομονή και η περιέργεια κερδίζουν πάντα.',
    en: 'When something feels tricky, patience and curiosity always win.',
    category: 'story',
  },

  story_ant_intro: {
    id: 'story_ant_intro',
    src: '/audio/el/stories/ant_intro.mp3',
    el: 'Κάτω από το φωτεινό μισοφέγγαρο, το εργατικό μυρμήγκι μάζευε σπόρους δίπλα στον μουσικό τζίτζικα.',
    en: 'Beneath the crescent moon, hardworking Ant gathered grain beside musical Grasshopper.',
    category: 'story',
  },
  story_ant_journey: {
    id: 'story_ant_journey',
    src: '/audio/el/stories/ant_journey.mp3',
    el: 'Το μυρμήγκι είχε μόνο δύο καρπούς ελιάς ακόμα για το κελάρι, κι ο τζίτζικας σκέφτηκε πώς να βοηθήσει.',
    en: 'Ant had just two olives left for the pantry, and Grasshopper wondered how to help.',
    category: 'story',
  },
  story_ant_choice_a: {
    id: 'story_ant_choice_a',
    src: '/audio/el/stories/ant_choice_a.mp3',
    el: 'Ο τζίτζικας βοήθησε το μυρμήγκι να μεταφέρουν δύο καρπούς ελιάς στη ζεστή αποθήκη τους.',
    en: 'Grasshopper helped Ant carry two olives into their cozy pantry.',
    category: 'story',
  },
  story_ant_choice_b: {
    id: 'story_ant_choice_b',
    src: '/audio/el/stories/ant_choice_b.mp3',
    el: 'Ο τζίτζικας υποσχέθηκε να βοηθήσει νωρίς το πρωί και συνόδευσε το μυρμήγκι με απαλή λύρα.',
    en: 'Grasshopper promised to help at sunrise and accompanied Ant with his soft wooden lyre.',
    category: 'story',
  },
  story_ant_turning_point: {
    id: 'story_ant_turning_point',
    src: '/audio/el/stories/ant_turning_point.mp3',
    el: 'Το μυρμήγκι άναψε το φαναράκι της πόρτας και κάλεσε τον φίλο του στη ζεστή αγκαλιά του σπιτιού.',
    en: 'Ant lit the doorway lantern and welcomed his friend into the warm shelter of home.',
    category: 'story',
  },
  story_ant_finale_a: {
    id: 'story_ant_finale_a',
    src: '/audio/el/stories/ant_finale_a.mp3',
    el: 'Το μυρμήγκι έστρωσε ένα ζεστό τραπέζι και χειροκρότησε το πιο γλυκό νανούρισμα της λύρας!',
    en: 'Ant set a cozy table and clapped softly to the sweetest lullaby on the lyre!',
    category: 'story',
  },
  story_ant_finale_b: {
    id: 'story_ant_finale_b',
    src: '/audio/el/stories/ant_finale_b.mp3',
    el: 'Η απαλή μελωδία ταξίδεψε σε όλο το λιβάδι του Αιγαίου, γεμίζοντας τη νύχτα με ειρήνη.',
    en: 'The gentle Aegean melody drifted across the entire meadow, filling the night with peace.',
    category: 'story',
  },
  story_ant_epilogue: {
    id: 'story_ant_epilogue',
    src: '/audio/el/stories/ant_epilogue.mp3',
    el: 'Το μυρμήγκι και ο τζίτζικας τυλίχτηκαν στις κουβερτούλες τους κάτω από τα λαμπερά αστέρια.',
    en: 'Ant and Grasshopper tucked under their soft blankets beneath the bright night stars.',
    category: 'story',
  },
  story_ant_moral: {
    id: 'story_ant_moral',
    src: '/audio/el/stories/ant_moral.mp3',
    el: 'Υπάρχει καλή ώρα για βοήθεια και όμορφη ώρα για τραγούδι.',
    en: 'There is a good time for helpful work and a joyful time for song.',
    category: 'story',
  },
};

export const WEEKLY_PRACTICE_WORDS: GreekAudioId[] = [
  'word_delfini',
  'word_koukouvagia',
  'word_pigasos',
  'word_elia',
  'word_chelona',
  'word_thalassa',
  'word_karavi',
  'word_ilios',
];
