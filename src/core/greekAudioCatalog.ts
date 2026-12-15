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
  // Interactive Aesop's Fables
  | 'story_tortoise_intro'
  | 'story_tortoise_choice_a'
  | 'story_tortoise_choice_b'
  | 'story_tortoise_finale_a'
  | 'story_tortoise_finale_b'
  | 'story_tortoise_moral'
  | 'story_lion_intro'
  | 'story_lion_choice_a'
  | 'story_lion_choice_b'
  | 'story_lion_finale_a'
  | 'story_lion_finale_b'
  | 'story_lion_moral'
  | 'story_fox_intro'
  | 'story_fox_choice_a'
  | 'story_fox_choice_b'
  | 'story_fox_finale_a'
  | 'story_fox_finale_b'
  | 'story_fox_moral'
  | 'story_ant_intro'
  | 'story_ant_choice_a'
  | 'story_ant_choice_b'
  | 'story_ant_finale_a'
  | 'story_ant_finale_b'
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

  // Aesop's Fables Stories
  story_tortoise_intro: {
    id: 'story_tortoise_intro',
    src: '/audio/el/stories/tortoise_intro.mp3',
    el: 'Αργά και σταθερά, η μικρή χελώνα έφτασε στο ήσυχο μονοπάτι με τις ελιές...',
    en: 'Slow and steady, little Tortoise reached the quiet olive path under the moon...',
    category: 'story',
  },
  story_tortoise_choice_a: {
    id: 'story_tortoise_choice_a',
    src: '/audio/el/stories/tortoise_choice_a.mp3',
    el: 'Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια και έφτασε στο λιμάνι με ένα ζεστό χαμόγελο.',
    en: 'Step by calm step, Tortoise followed the golden lanterns past the sleeping Hare and reached the harbor smiling.',
    category: 'story',
  },
  story_tortoise_choice_b: {
    id: 'story_tortoise_choice_b',
    src: '/audio/el/stories/tortoise_choice_b.mp3',
    el: 'Η χελώνα πήρε μια βαθιά ανάσα κάτω από την ασημένια ελιά και άκουσε τα τριζόνια της νύχτας.',
    en: 'Tortoise took a deep breath beneath the silver olive tree and listened to the gentle night crickets.',
    category: 'story',
  },
  story_tortoise_finale_a: {
    id: 'story_tortoise_finale_a',
    src: '/audio/el/stories/tortoise_finale_a.mp3',
    el: 'Στο φωτεινό λιμάνι, όλα τα ζώα χειροκρότησαν τη χελώνα! Κι εκείνη μοιράστηκε δροσερό νερό με τον λαγό.',
    en: 'At the lantern-lit harbor, everyone cheered for Tortoise! When Hare woke up, Tortoise shared cool water and a warm smile.',
    category: 'story',
  },
  story_tortoise_finale_b: {
    id: 'story_tortoise_finale_b',
    src: '/audio/el/stories/tortoise_finale_b.mp3',
    el: 'Η χελώνα έφτασε στον τερματισμό με ήρεμη καρδιά, και μαζί με τον λαγό κοίταξαν τα αστέρια του Αιγαίου.',
    en: 'Tortoise reached the finish with a peaceful heart, and together with Hare watched the Aegean stars like true friends.',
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
    el: 'Ένα μικρό ποντίκι άκουσε έναν απαλό στεναγμό στο ήσυχο λιβάδι του Αιγαίου...',
    en: 'Little Mouse heard a soft sigh echoing across the quiet Aegean meadow...',
    category: 'story',
  },
  story_lion_choice_a: {
    id: 'story_lion_choice_a',
    src: '/audio/el/stories/lion_choice_a.mp3',
    el: 'Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους μέχρι να ελευθερωθεί το λιοντάρι.',
    en: 'With patient tiny nibbles, Mouse freed one knot after another until Lion stood free beneath the stars.',
    category: 'story',
  },
  story_lion_choice_b: {
    id: 'story_lion_choice_b',
    src: '/audio/el/stories/lion_choice_b.mp3',
    el: 'Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι έλυσαν μαζί το σχοινί.',
    en: 'Mouse whispered calmly so Lion stayed still, and together they untied the rope with kindness.',
    category: 'story',
  },
  story_lion_finale_a: {
    id: 'story_lion_finale_a',
    src: '/audio/el/stories/lion_finale_a.mp3',
    el: 'Το τελευταίο σχοινί άνοιξε! Το λιοντάρι ευχαρίστησε το ποντίκι και περπάτησαν μαζί ως το φεγγαρόλουστο χωριό.',
    en: 'The final knot loosened! Lion gently thanked little Mouse and they walked together toward the moonlit village.',
    category: 'story',
  },
  story_lion_finale_b: {
    id: 'story_lion_finale_b',
    src: '/audio/el/stories/lion_finale_b.mp3',
    el: 'Το λιοντάρι σήκωσε το μικρό ποντίκι στον ώμο του για να δει όλη τη θάλασσα από ψηλά, σαν αχώριστοι φίλοι.',
    en: 'Lion lifted little Mouse onto his shoulder to gaze over the sparkling Aegean Sea, becoming lifelong friends.',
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
    el: 'Γλυκά μωβ σταφύλια έλαμπαν ψηλά σε μια κυκλαδίτικη κληματαριά...',
    en: 'Sweet purple grapes shimmered high on a Cycladic garden trellis...',
    category: 'story',
  },
  story_fox_choice_a: {
    id: 'story_fox_choice_a',
    src: '/audio/el/stories/fox_choice_a.mp3',
    el: 'Η σοφή κουκουβάγια τής θύμισε πως αύριο θα ωριμάσουν τα χαμηλά τσαμπιά, κι η αλεπού χαμογέλασε.',
    en: 'Athena’s wise Owl reminded Fox the lower vine would ripen tomorrow, so Fox smiled and found sweet figs nearby.',
    category: 'story',
  },
  story_fox_choice_b: {
    id: 'story_fox_choice_b',
    src: '/audio/el/stories/fox_choice_b.mp3',
    el: 'Αντί να γκρινιάξει, η αλεπού εξερεύνησε ήρεμα τον πέτρινο τοίχο του κήπου.',
    en: 'Instead of grumbling, Fox calmly explored the Cycladic stone garden wall.',
    category: 'story',
  },
  story_fox_finale_a: {
    id: 'story_fox_finale_a',
    src: '/audio/el/stories/fox_finale_a.mp3',
    el: 'Δίπλα στην παλιά ελιά, η αλεπού βρήκε ώριμα σύκα και τα μοιράστηκε με τη σοφή κουκουβάγια.',
    en: 'Beside the ancient olive tree, Fox discovered sweet figs and shared them with Athena’s wise Owl under the moonlight.',
    category: 'story',
  },
  story_fox_finale_b: {
    id: 'story_fox_finale_b',
    src: '/audio/el/stories/fox_finale_b.mp3',
    el: 'Πάνω στο μαλακό τριφύλλι περίμενε ένα γλυκό τσαμπί σταφύλια! Η αλεπού χαμογέλασε χαρούμενη.',
    en: 'Resting in soft clover waited a sweet bunch of ripe grapes! Fox smiled warmly for staying curious and patient.',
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
    el: 'Κάτω από το μισοφέγγαρο, ο τζίτζικας κούρδισε τη μικρή του λύρα δίπλα στο μυρμήγκι...',
    en: 'Under a crescent moon, Grasshopper tuned his little wooden lyre beside helpful Ant...',
    category: 'story',
  },
  story_ant_choice_a: {
    id: 'story_ant_choice_a',
    src: '/audio/el/stories/ant_choice_a.mp3',
    el: 'Ο τζίτζικας βοήθησε να μεταφέρουν δύο ελιές, και μετά το μυρμήγκι χειροκρότησε το νανούρισμά του.',
    en: 'Grasshopper helped carry two olives to the cozy pantry, and Ant clapped along to his gentle lullaby.',
    category: 'story',
  },
  story_ant_choice_b: {
    id: 'story_ant_choice_b',
    src: '/audio/el/stories/ant_choice_b.mp3',
    el: 'Ο τζίτζικας υποσχέθηκε να βοηθήσει νωρίς το πρωί και κάθισε δίπλα στο μυρμήγκι με τη λύρα του.',
    en: 'Grasshopper promised to help at sunrise and sat softly beside Ant with his little wooden lyre.',
    category: 'story',
  },
  story_ant_finale_a: {
    id: 'story_ant_finale_a',
    src: '/audio/el/stories/ant_finale_a.mp3',
    el: 'Μετά τη δουλειά, το μυρμήγκι έστρωσε ένα ζεστό τραπέζι και χειροκρότησε το πιο γλυκό νανούρισμα της λύρας!',
    en: 'After helping out, Ant set a cozy lantern table and clapped along to the sweetest lullaby on the lyre!',
    category: 'story',
  },
  story_ant_finale_b: {
    id: 'story_ant_finale_b',
    src: '/audio/el/stories/ant_finale_b.mp3',
    el: 'Η απαλή μελωδία ταξίδεψε σε όλο το λιβάδι του Αιγαίου, κι οι δύο φίλοι αποκοιμήθηκαν ήρεμοι.',
    en: 'The gentle Aegean melody drifted across the meadow, and both friends drifted peacefully to sleep awaiting sunrise.',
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
