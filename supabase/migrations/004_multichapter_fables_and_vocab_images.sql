-- Mythiko Chorio EU: Multi-Chapter Branching Aesop's Fables + Vocabulary Image URLs
-- Populates 6 story_nodes per fable (intro -> branch_a/branch_b -> finale_a/finale_b -> moral)
-- and maps illustrated image_url entries on public.vocabulary_words for Mini-Games.

-- 1. Update vocabulary_words image_url so Mini-Games pull illustrated cards directly from EU DB
update public.vocabulary_words set image_url = '/images/mythiko/dolphin.png' where id = 'word_delfini';
update public.vocabulary_words set image_url = '/images/mythiko/owl.png' where id = 'word_koukouvagia';
update public.vocabulary_words set image_url = '/images/mythiko/pegasus.png' where id = 'word_pigasos';
update public.vocabulary_words set image_url = '/images/mythiko/fable_tortoise_hare.jpg' where id in ('word_chelona', 'word_lagos');
update public.vocabulary_words set image_url = '/images/mythiko/fable_lion_mouse.jpg' where id in ('word_liontari', 'word_pontiki');
update public.vocabulary_words set image_url = '/images/mythiko/fable_fox_grapes.jpg' where id in ('word_alepou', 'word_stafylia');
update public.vocabulary_words set image_url = '/images/mythiko/fable_ant_grasshopper.jpg' where id in ('word_myrmigki', 'word_tzitzikas');
update public.vocabulary_words set image_url = '/images/mythiko/map_harbor_town.jpg' where id = 'word_karavi';
update public.vocabulary_words set image_url = '/images/mythiko/card_odyssey_map.jpg' where id = 'word_thalassa';
update public.vocabulary_words set image_url = '/images/mythiko/card_open_world.jpg' where id = 'word_spiti';
update public.vocabulary_words set image_url = '/images/mythiko/map_treasure_chest.jpg' where id = 'word_amforeas';
update public.vocabulary_words set image_url = '/images/mythiko/temple_crest.png' where id = 'word_stefani';
update public.vocabulary_words set image_url = '/images/mythiko/card_story_time.jpg' where id = 'word_feggari';
update public.vocabulary_words set image_url = '/images/mythiko/card_mini_games.jpg' where id = 'word_asteri';
update public.vocabulary_words set image_url = '/images/mythiko/scene_hills_left.png' where id = 'word_elia';
update public.vocabulary_words set image_url = '/images/mythiko/scene_santorini_corner.png' where id = 'word_ilios';

-- 2. Upsert full 6-node multi-chapter branching graphs for all 4 Aesop's Fables
insert into public.story_nodes (
  id, story_id, node_key, node_type, sort_order,
  text_el, text_en, prompt_el, prompt_en, audio_url_el, choices
) values
  -- TORTOISE & HARE
  (
    'tortoise-intro', 'tortoise-and-hare', 'intro', 'intro', 1,
    'Αργά και σταθερά, η μικρή χελώνα έφτασε στο ήσυχο μονοπάτι με τις ελιές κάτω από το φεγγάρι...',
    'Slow and steady, little Tortoise reached the quiet olive path under the moon...',
    'Τι να κάνει η χελώνα στο μονοπάτι;',
    'What should Tortoise do at the olive fork?',
    '/audio/el/stories/tortoise_intro.mp3',
    '[
      {"id":"walk-slowly","labelEl":"Συνέχισε αργά","label":"Keep Walking Slowly","tone":"gold","nextNodeKey":"branch_a","audioId":"story_tortoise_choice_a","outcomeTextEl":"Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια και πέρασε απαλά δίπλα από τον λαγό που κοιμόταν.","outcomeText":"Step by calm step, Tortoise followed the golden lanterns softly past the sleeping Hare."},
      {"id":"rest-olive","labelEl":"Ξεκουράσου στην ελιά","label":"Rest by the Olive Tree","tone":"cobalt","nextNodeKey":"branch_b","audioId":"story_tortoise_choice_b","outcomeTextEl":"Η χελώνα πήρε μια βαθιά ανάσα κάτω από την ασημένια ελιά και άκουσε τα τριζόνια της νύχτας.","outcomeText":"Tortoise took a deep breath beneath the silver olive tree and listened to the gentle night crickets."}
    ]'::jsonb
  ),
  (
    'tortoise-branch-a', 'tortoise-and-hare', 'branch_a', 'choice_outcome', 2,
    'Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια και πέρασε απαλά δίπλα από τον λαγό που κοιμόταν.',
    'Step by calm step, Tortoise followed the golden lanterns softly past the sleeping Hare.',
    'Πώς να γιορτάσει η χελώνα στον τερματισμό;',
    'How should Tortoise celebrate at the finish line?',
    '/audio/el/stories/tortoise_choice_a.mp3',
    '[
      {"id":"share-water","labelEl":"Μοιράσου νερό στο λιμάνι","label":"Share Water at Harbor","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"watch-stars","labelEl":"Δες τα αστέρια μαζί","label":"Stargaze Together","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'tortoise-branch-b', 'tortoise-and-hare', 'branch_b', 'choice_outcome', 3,
    'Η χελώνα πήρε μια βαθιά ανάσα κάτω από την ασημένια ελιά και άκουσε τα τριζόνια της νύχτας.',
    'Tortoise took a deep breath beneath the silver olive tree and listened to the gentle night crickets.',
    'Τι να κάνει μόλις φτάσει στον τερματισμό;',
    'What should Tortoise do upon reaching the finish?',
    '/audio/el/stories/tortoise_choice_b.mp3',
    '[
      {"id":"share-water","labelEl":"Μοιράσου νερό στο λιμάνι","label":"Share Water at Harbor","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"watch-stars","labelEl":"Δες τα αστέρια μαζί","label":"Stargaze Together","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'tortoise-finale-a', 'tortoise-and-hare', 'finale_a', 'choice_outcome', 4,
    'Στο φωτεινό λιμάνι, όλα τα ζώα χειροκρότησαν τη χελώνα! Κι εκείνη μοιράστηκε δροσερό νερό με τον λαγό.',
    'At the lantern-lit harbor, everyone cheered for Tortoise! When Hare woke, Tortoise shared cool water and a warm smile.',
    null, null,
    '/audio/el/stories/tortoise_finale_a.mp3',
    '[]'::jsonb
  ),
  (
    'tortoise-finale-b', 'tortoise-and-hare', 'finale_b', 'choice_outcome', 5,
    'Η χελώνα έφτασε στον τερματισμό με ήρεμη καρδιά, και μαζί με τον λαγό κοίταξαν τα αστέρια του Αιγαίου.',
    'Tortoise reached the finish with a peaceful heart, and together with Hare watched the Aegean stars like true friends.',
    null, null,
    '/audio/el/stories/tortoise_finale_b.mp3',
    '[]'::jsonb
  ),
  (
    'tortoise-moral', 'tortoise-and-hare', 'moral', 'moral', 6,
    'Η υπομονή και η επιμονή μάς πηγαίνουν πιο μακριά από τη βιασύνη.',
    'Steady patience and perseverance carry us farther than rushing.',
    null, null,
    '/audio/el/stories/tortoise_moral.mp3',
    '[]'::jsonb
  ),

  -- LION & MOUSE
  (
    'lion-intro', 'lion-and-mouse', 'intro', 'intro', 1,
    'Ένα μικρό ποντίκι άκουσε έναν απαλό στεναγμό στο ήσυχο λιβάδι του Αιγαίου...',
    'Little Mouse heard a soft sigh echoing across the quiet Aegean meadow...',
    'Πώς να βοηθήσει το ποντίκι το λιοντάρι;',
    'How should little Mouse help the Lion?',
    '/audio/el/stories/lion_intro.mp3',
    '[
      {"id":"nibble-rope","labelEl":"Κόψε τους κόμπους","label":"Nibble the Tangled Net","tone":"gold","nextNodeKey":"branch_a","audioId":"story_lion_choice_a","outcomeTextEl":"Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους από το σχοινί κάτω από τα αστέρια.","outcomeText":"With patient tiny nibbles, Mouse freed one knot after another beneath the shimmering stars."},
      {"id":"sing-calm","labelEl":"Ψιθύρισε γλυκά","label":"Whisper a Calm Plan","tone":"cobalt","nextNodeKey":"branch_b","audioId":"story_lion_choice_b","outcomeTextEl":"Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι έλυσαν μαζί το σχοινί.","outcomeText":"Mouse whispered calmly so Lion stayed still, and together they untied the rope with kindness."}
    ]'::jsonb
  ),
  (
    'lion-branch-a', 'lion-and-mouse', 'branch_a', 'choice_outcome', 2,
    'Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους από το σχοινί κάτω από τα αστέρια.',
    'With patient tiny nibbles, Mouse freed one knot after another beneath the shimmering stars.',
    'Πού να πάνε μαζί οι δύο νέοι φίλοι;',
    'Where should the two friends adventure together?',
    '/audio/el/stories/lion_choice_a.mp3',
    '[
      {"id":"walk-village","labelEl":"Περπάτησε στο χωριό","label":"Walk to the Village","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"view-sea","labelEl":"Κοίτα τη θάλασσα","label":"Gaze Over the Sea","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'lion-branch-b', 'lion-and-mouse', 'branch_b', 'choice_outcome', 3,
    'Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι έλυσαν μαζί το σχοινί.',
    'Mouse whispered calmly so Lion stayed still, and together they untied the rope with kindness.',
    'Πού να πάνε μαζί οι δύο νέοι φίλοι;',
    'Where should the two friends adventure together?',
    '/audio/el/stories/lion_choice_b.mp3',
    '[
      {"id":"walk-village","labelEl":"Περπάτησε στο χωριό","label":"Walk to the Village","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"view-sea","labelEl":"Κοίτα τη θάλασσα","label":"Gaze Over the Sea","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'lion-finale-a', 'lion-and-mouse', 'finale_a', 'choice_outcome', 4,
    'Το τελευταίο σχοινί άνοιξε! Το λιοντάρι ευχαρίστησε το ποντίκι και περπάτησαν μαζί ως το φεγγαρόλουστο χωριό.',
    'The final knot loosened! Lion gently thanked little Mouse and they walked together toward the moonlit village.',
    null, null,
    '/audio/el/stories/lion_finale_a.mp3',
    '[]'::jsonb
  ),
  (
    'lion-finale-b', 'lion-and-mouse', 'finale_b', 'choice_outcome', 5,
    'Το λιοντάρι σήκωσε το μικρό ποντίκι στον ώμο του για να δει όλη τη θάλασσα από ψηλά, σαν αχώριστοι φίλοι.',
    'Lion lifted little Mouse onto his shoulder to gaze over the sparkling Aegean Sea, becoming lifelong friends.',
    null, null,
    '/audio/el/stories/lion_finale_b.mp3',
    '[]'::jsonb
  ),
  (
    'lion-moral', 'lion-and-mouse', 'moral', 'moral', 6,
    'Καμία καλή πράξη, όσο μικρή κι αν είναι, δεν πάει ποτέ χαμένη.',
    'No act of kindness, no matter how small, is ever wasted.',
    null, null,
    '/audio/el/stories/lion_moral.mp3',
    '[]'::jsonb
  ),

  -- FOX & GRAPES
  (
    'fox-intro', 'fox-and-grapes', 'intro', 'intro', 1,
    'Γλυκά μωβ σταφύλια έλαμπαν ψηλά σε μια κυκλαδίτικη κληματαριά...',
    'Sweet purple grapes shimmered high on a Cycladic garden trellis...',
    'Τι να δοκιμάσει η αλεπού;',
    'What should curious Fox try next?',
    '/audio/el/stories/fox_intro.mp3',
    '[
      {"id":"ask-friend","labelEl":"Ρώτα την κουκουβάγια","label":"Ask Owl for Advice","tone":"gold","nextNodeKey":"branch_a","audioId":"story_fox_choice_a","outcomeTextEl":"Η σοφή κουκουβάγια τής θύμισε πως αύριο θα ωριμάσουν τα χαμηλά τσαμπιά και της έδειξε το μονοπάτι.","outcomeText":"Athena’s wise Owl reminded Fox the lower vine would ripen tomorrow and showed the garden path."},
      {"id":"look-closer","labelEl":"Εξερεύνησε τον κήπο","label":"Explore the Garden","tone":"cobalt","nextNodeKey":"branch_b","audioId":"story_fox_choice_b","outcomeTextEl":"Αντί να γκρινιάξει, η αλεπού εξερεύνησε ήρεμα τον πέτρινο τοίχο του κήπου.","outcomeText":"Instead of grumbling, Fox calmly explored the Cycladic stone garden wall."}
    ]'::jsonb
  ),
  (
    'fox-branch-a', 'fox-and-grapes', 'branch_a', 'choice_outcome', 2,
    'Η σοφή κουκουβάγια τής θύμισε πως αύριο θα ωριμάσουν τα χαμηλά τσαμπιά και της έδειξε το μονοπάτι.',
    'Athena’s wise Owl reminded Fox the lower vine would ripen tomorrow and showed the garden path.',
    'Ποιο γλυκό κέρασμα να ψάξει η αλεπού;',
    'Which sweet treat should Fox look for?',
    '/audio/el/stories/fox_choice_a.mp3',
    '[
      {"id":"share-figs","labelEl":"Σύκα στην παλιά ελιά","label":"Figs by the Olive Tree","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"clover-grapes","labelEl":"Σταφύλια στο τριφύλλι","label":"Grapes in the Clover","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'fox-branch-b', 'fox-and-grapes', 'branch_b', 'choice_outcome', 3,
    'Αντί να γκρινιάξει, η αλεπού εξερεύνησε ήρεμα τον πέτρινο τοίχο του κήπου.',
    'Instead of grumbling, Fox calmly explored the Cycladic stone garden wall.',
    'Πού να ακολουθήσει το γλυκό άρωμα;',
    'Where should Fox follow the sweet scent?',
    '/audio/el/stories/fox_choice_b.mp3',
    '[
      {"id":"share-figs","labelEl":"Σύκα στην παλιά ελιά","label":"Figs by the Olive Tree","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"clover-grapes","labelEl":"Σταφύλια στο τριφύλλι","label":"Grapes in the Clover","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'fox-finale-a', 'fox-and-grapes', 'finale_a', 'choice_outcome', 4,
    'Δίπλα στην παλιά ελιά, η αλεπού βρήκε ώριμα σύκα και τα μοιράστηκε με τη σοφή κουκουβάγια.',
    'Beside the ancient olive tree, Fox discovered sweet figs and shared them with Athena’s wise Owl under the moonlight.',
    null, null,
    '/audio/el/stories/fox_finale_a.mp3',
    '[]'::jsonb
  ),
  (
    'fox-finale-b', 'fox-and-grapes', 'finale_b', 'choice_outcome', 5,
    'Πάνω στο μαλακό τριφύλλι περίμενε ένα γλυκό τσαμπί σταφύλια! Η αλεπού χαμογέλασε χαρούμενη.',
    'Resting in soft clover waited a sweet bunch of ripe grapes! Fox smiled warmly for staying curious and patient.',
    null, null,
    '/audio/el/stories/fox_finale_b.mp3',
    '[]'::jsonb
  ),
  (
    'fox-moral', 'fox-and-grapes', 'moral', 'moral', 6,
    'Όταν κάτι είναι δύσκολο, η υπομονή και η περιέργεια κερδίζουν πάντα.',
    'When something feels tricky, patience and curiosity always win.',
    null, null,
    '/audio/el/stories/fox_moral.mp3',
    '[]'::jsonb
  ),

  -- ANT & GRASSHOPPER
  (
    'ant-intro', 'ant-and-grasshopper', 'intro', 'intro', 1,
    'Κάτω από το μισοφέγγαρο, ο τζίτζικας κούρδισε τη μικρή του λύρα δίπλα στο μυρμήγκι...',
    'Under a crescent moon, Grasshopper tuned his little wooden lyre beside helpful Ant...',
    'Πώς να περάσουν το βράδυ τους;',
    'How should Ant and Grasshopper spend the evening?',
    '/audio/el/stories/ant_intro.mp3',
    '[
      {"id":"share-harvest","labelEl":"Βοήθησε με τις ελιές","label":"Help Carry Olives","tone":"gold","nextNodeKey":"branch_a","audioId":"story_ant_choice_a","outcomeTextEl":"Ο τζίτζικας βοήθησε το μυρμήγκι να μεταφέρουν δύο καρπούς ελιάς στη ζεστή αποθήκη τους.","outcomeText":"Grasshopper helped Ant carry two olives into their cozy Cycladic pantry."},
      {"id":"play-lullaby","labelEl":"Παίξε απαλή λύρα","label":"Play Soft Lyre","tone":"cobalt","nextNodeKey":"branch_b","audioId":"story_ant_choice_b","outcomeTextEl":"Ο τζίτζικας υποσχέθηκε να βοηθήσει νωρίς το πρωί και κάθισε δίπλα στο μυρμήγκι με τη λύρα του.","outcomeText":"Grasshopper promised to help at sunrise and sat softly beside Ant with his little wooden lyre."}
    ]'::jsonb
  ),
  (
    'ant-branch-a', 'ant-and-grasshopper', 'branch_a', 'choice_outcome', 2,
    'Ο τζίτζικας βοήθησε το μυρμήγκι να μεταφέρουν δύο καρπούς ελιάς στη ζεστή αποθήκη τους.',
    'Grasshopper helped Ant carry two olives into their cozy Cycladic pantry.',
    'Πώς να τελειώσει η ήρεμη νύχτα τους;',
    'How should their cozy evening end?',
    '/audio/el/stories/ant_choice_a.mp3',
    '[
      {"id":"lantern-feast","labelEl":"Τραπέζι & νανούρισμα","label":"Cozy Table & Song","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"meadow-lullaby","labelEl":"Μελωδία στο λιβάδι","label":"Meadow Lullaby","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'ant-branch-b', 'ant-and-grasshopper', 'branch_b', 'choice_outcome', 3,
    'Ο τζίτζικας υποσχέθηκε να βοηθήσει νωρίς το πρωί και κάθισε δίπλα στο μυρμήγκι με τη λύρα του.',
    'Grasshopper promised to help at sunrise and sat softly beside Ant with his little wooden lyre.',
    'Πώς να τελειώσει η ήρεμη νύχτα τους;',
    'How should their cozy evening end?',
    '/audio/el/stories/ant_choice_b.mp3',
    '[
      {"id":"lantern-feast","labelEl":"Τραπέζι & νανούρισμα","label":"Cozy Table & Song","tone":"gold","nextNodeKey":"finale_a"},
      {"id":"meadow-lullaby","labelEl":"Μελωδία στο λιβάδι","label":"Meadow Lullaby","tone":"cobalt","nextNodeKey":"finale_b"}
    ]'::jsonb
  ),
  (
    'ant-finale-a', 'ant-and-grasshopper', 'finale_a', 'choice_outcome', 4,
    'Μετά τη δουλειά, το μυρμήγκι έστρωσε ένα ζεστό τραπέζι και χειροκρότησε το πιο γλυκό νανούρισμα της λύρας!',
    'After helping out, Ant set a cozy lantern table and clapped along to the sweetest lullaby on the lyre!',
    null, null,
    '/audio/el/stories/ant_finale_a.mp3',
    '[]'::jsonb
  ),
  (
    'ant-finale-b', 'ant-and-grasshopper', 'finale_b', 'choice_outcome', 5,
    'Η απαλή μελωδία ταξίδεψε σε όλο το λιβάδι του Αιγαίου, κι οι δύο φίλοι αποκοιμήθηκαν ήρεμοι.',
    'The gentle Aegean melody drifted across the meadow, and both friends drifted peacefully to sleep awaiting sunrise.',
    null, null,
    '/audio/el/stories/ant_finale_b.mp3',
    '[]'::jsonb
  ),
  (
    'ant-moral', 'ant-and-grasshopper', 'moral', 'moral', 6,
    'Υπάρχει καλή ώρα για βοήθεια και όμορφη ώρα για τραγούδι.',
    'There is a good time for helpful work and a joyful time for song.',
    null, null,
    '/audio/el/stories/ant_moral.mp3',
    '[]'::jsonb
  )
on conflict (story_id, node_key) do update set
  node_type = excluded.node_type,
  sort_order = excluded.sort_order,
  text_el = excluded.text_el,
  text_en = excluded.text_en,
  prompt_el = excluded.prompt_el,
  prompt_en = excluded.prompt_en,
  audio_url_el = excluded.audio_url_el,
  choices = excluded.choices;
