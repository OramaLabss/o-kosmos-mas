-- Mythiko Chorio EU: Align curriculum_levels titles & topics to the 8 Greek Odyssey Quests (native EN & EL copy for ages 4-7)
-- Target Region: eu-west-3 (Paris)

update public.curriculum_levels set
  title_el = 'Χαιρετισμοί στο Λιμάνι',
  title_en = 'Harbor Hello',
  skill_topic_el = 'Χαιρετισμοί & Πρώτες Λέξεις',
  skill_topic_en = 'Greetings & First Words',
  island_name_el = 'Λιμάνι του Αιγαίου',
  island_name_en = 'Aegean Harbor'
where id = 'level-1';

update public.curriculum_levels set
  title_el = 'Αριθμοί στον Ελαιώνα',
  title_en = 'Olive Grove Numbers',
  skill_topic_el = 'Αριθμοί 1–10',
  skill_topic_en = 'Counting 1 to 10',
  island_name_el = 'Ελαιώνας',
  island_name_en = 'Olive Grove'
where id = 'level-2';

update public.curriculum_levels set
  title_el = 'Οικογένεια & Σπίτι',
  title_en = 'Family & Home',
  skill_topic_el = 'Η Οικογένειά μου',
  skill_topic_en = 'My Family & Home',
  island_name_el = 'Όρμος Δελφινιών',
  island_name_en = 'Dolphin Cove'
where id = 'level-3';

update public.curriculum_levels set
  title_el = 'Φίλοι του Αιγαίου',
  title_en = 'Aegean Animal Friends',
  skill_topic_el = 'Ζώα της Φύσης',
  skill_topic_en = 'Friendly Animals',
  island_name_el = 'Νησί της Κρήτης',
  island_name_en = 'Isle of Crete'
where id = 'level-4';

update public.curriculum_levels set
  title_el = 'Χρώματα & Σχήματα',
  title_en = 'Colours & Shapes',
  skill_topic_el = 'Χρώματα & Σχήματα',
  skill_topic_en = 'Bright Colours & Shapes',
  island_name_el = 'Νησί των Χρωμάτων',
  island_name_en = 'Colour Island'
where id = 'level-5';

update public.curriculum_levels set
  title_el = 'Γεύσεις της Αγοράς',
  title_en = 'Agora Market Treats',
  skill_topic_el = 'Φαγητό & Φρούτα',
  skill_topic_en = 'Food & Fruit',
  island_name_el = 'Κόλπος των Δελφών',
  island_name_en = 'Delphi Bay'
where id = 'level-6';

update public.curriculum_levels set
  title_el = 'Φύση & Καιρός',
  title_en = 'Sky, Sun & Nature',
  skill_topic_el = 'Καιρός & Φύση',
  skill_topic_en = 'Weather & Nature',
  island_name_el = 'Πρόποδες Ολύμπου',
  island_name_en = 'Olympus Foothills'
where id = 'level-7';

update public.curriculum_levels set
  title_el = 'Μύθοι της Ιθάκης',
  title_en = 'Ithaca Story Quest',
  skill_topic_el = 'Μύθοι του Αισώπου',
  skill_topic_en = 'Aesop''s Fables & Heroes',
  island_name_el = 'Λιμάνι Ιθάκης',
  island_name_en = 'Ithaca Harbor'
where id = 'level-8';
