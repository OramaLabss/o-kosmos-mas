-- Mythiko Chorio EU: Middle School (Years 3-6) & GCSE Greek (Pearson Edexcel 1GK0) Curriculum Levels
-- Uses the unified `class_level_releases` table (release_at + due_at, permanent unlock after release_at, delete to re-lock).

-- Expand curriculum_levels.category check constraint to include 'middle_school' and 'gcse'
do $$
declare
  constraint_name text;
begin
  select c.conname into constraint_name
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  where t.relname = 'curriculum_levels'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) like '%category%';

  if constraint_name is not null then
    execute format('alter table public.curriculum_levels drop constraint %I', constraint_name);
  end if;
end $$;

alter table public.curriculum_levels
  add constraint curriculum_levels_category_check
    check (category in ('odyssey', 'alphabet', 'words', 'spelling', 'middle_school', 'gcse'));

-- Seed Middle School (Years 3-6, level_index 401..406) & GCSE Edexcel Greek (level_index 501..510)
insert into public.curriculum_levels (
  id, level_index, term_number, island_id, category,
  title_el, title_en, skill_topic_el, skill_topic_en,
  island_name_el, island_name_en, is_published
) values
  -- Middle School (Years 3-6 / KS2 Greek as a Foreign Language)
  ('ms-articles-1', 401, 1, 'middle-school-hub', 'middle_school', 'Άρθρα: ο, η, το (Μέρος 1)', 'Articles: ο, η, το (Part 1)', 'Γένος & Άρθρα', 'Nouns & Definite Articles', 'Γυμνάσιο / Δ-ΣΤ Δημοτικού', 'Middle School (Y3–6)', true),
  ('ms-articles-2', 402, 2, 'middle-school-hub', 'middle_school', 'Άρθρα: ο, η, το (Μέρος 2)', 'Articles: ο, η, το (Part 2)', 'Καθημερινά Ουσιαστικά', 'Everyday Nouns & Gender', 'Δ-ΣΤ Δημοτικού', 'Middle School (Y3–6)', true),
  ('ms-sentences-1', 403, 1, 'middle-school-hub', 'middle_school', 'Φτιάξε την Πρόταση (Μέρος 1)', 'Sentence Builder (Part 1)', 'Σύνταξη Προτάσεων', 'Everyday Greek Sentences', 'Δ-ΣΤ Δημοτικού', 'Middle School (Y3–6)', true),
  ('ms-sentences-2', 404, 2, 'middle-school-hub', 'middle_school', 'Φτιάξε την Πρόταση (Μέρος 2)', 'Sentence Builder (Part 2)', 'Περιγραφή & Δράσεις', 'Describing & Actions', 'Δ-ΣΤ Δημοτικού', 'Middle School (Y3–6)', true),
  ('ms-dialogue-1', 405, 2, 'middle-school-hub', 'middle_school', 'Μικροί Διάλογοι: Στην Πόλη', 'Mini Dialogues: Around Town', 'Κατανόηση & Διάλογος', 'Reading & Conversation', 'Δ-ΣΤ Δημοτικού', 'Middle School (Y3–6)', true),
  ('ms-dialogue-2', 406, 3, 'middle-school-hub', 'middle_school', 'Μικροί Διάλογοι: Σχολείο & Χόμπι', 'Mini Dialogues: School & Hobbies', 'Επικοινωνία', 'Everyday Communication', 'Δ-ΣΤ Δημοτικού', 'Middle School (Y3–6)', true),

  -- GCSE Greek (Pearson Edexcel 1GK0 — 5 Themes + Verb Tenses + Exam Comprehension & Translation)
  ('gcse-theme-1', 501, 1, 'gcse-hub', 'gcse', 'GCSE Θέμα 1: Ταυτότητα & Πολιτισμός', 'GCSE Theme 1: Identity & Culture', 'Λεξιλόγιο Edexcel Θέμα 1', 'Edexcel Theme 1 Vocabulary', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-theme-2', 502, 1, 'gcse-hub', 'gcse', 'GCSE Θέμα 2: Περιοχή, Διακοπές & Ταξίδια', 'GCSE Theme 2: Local Area, Holiday & Travel', 'Λεξιλόγιο Edexcel Θέμα 2', 'Edexcel Theme 2 Vocabulary', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-theme-3', 503, 2, 'gcse-hub', 'gcse', 'GCSE Θέμα 3: Σχολείο', 'GCSE Theme 3: School', 'Λεξιλόγιο Edexcel Θέμα 3', 'Edexcel Theme 3 Vocabulary', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-theme-4', 504, 2, 'gcse-hub', 'gcse', 'GCSE Θέμα 4: Σπουδές & Εργασία', 'GCSE Theme 4: Future Aspirations, Study & Work', 'Λεξιλόγιο Edexcel Θέμα 4', 'Edexcel Theme 4 Vocabulary', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-theme-5', 505, 3, 'gcse-hub', 'gcse', 'GCSE Θέμα 5: Διεθνής & Παγκόσμια Διάσταση', 'GCSE Theme 5: International & Global Dimension', 'Λεξιλόγιο Edexcel Θέμα 5', 'Edexcel Theme 5 Vocabulary', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-verbs-present', 506, 1, 'gcse-hub', 'gcse', 'GCSE Ρήματα: Ενεστώτας (εγώ, εσύ, αυτός...)', 'GCSE Verbs: Present Tense', 'Κλίση Ρημάτων • Ενεστώτας', 'Present Tense Conjugation', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-verbs-past', 507, 2, 'gcse-hub', 'gcse', 'GCSE Ρήματα: Αόριστος (Past Tense)', 'GCSE Verbs: Simple Past (Aorist)', 'Κλίση Ρημάτων • Αόριστος', 'Past Tense Conjugation', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-verbs-future', 508, 3, 'gcse-hub', 'gcse', 'GCSE Ρήματα: Μέλλοντας (Future Tense)', 'GCSE Verbs: Future Tense', 'Κλίση Ρημάτων • Μέλλοντας', 'Future Tense Conjugation', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-exam-foundation', 509, 2, 'gcse-hub', 'gcse', 'GCSE Εξέταση: Κατανόηση & Μετάφραση (Foundation)', 'GCSE Exam Practice: Reading & Translation (Foundation)', 'Βαθμοί 1–5 • Foundation', 'Foundation Grades 1–5', 'Ενότητα GCSE', 'GCSE Greek', true),
  ('gcse-exam-higher', 510, 3, 'gcse-hub', 'gcse', 'GCSE Εξέταση: Κατανόηση & Μετάφραση (Higher)', 'GCSE Exam Practice: Reading & Translation (Higher)', 'Βαθμοί 6–9 • Higher', 'Higher Grades 6–9', 'Ενότητα GCSE', 'GCSE Greek', true)
on conflict (id) do update set
  category = excluded.category,
  title_el = excluded.title_el,
  title_en = excluded.title_en,
  skill_topic_el = excluded.skill_topic_el,
  skill_topic_en = excluded.skill_topic_en,
  is_published = excluded.is_published;
