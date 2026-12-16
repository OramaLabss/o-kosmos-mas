-- Mythiko Chorio EU: Teacher Release + Due-Date Homework Scheduling & 24 Greek Alphabet + Words/Spelling Levels
-- Rules:
--   1. Every unlockable game/level (Odyssey, Alphabet letters, Words, Spelling) uses `class_level_releases`.
--   2. A game remains LOCKED until `release_at <= now()`, then stays UNLOCKED permanently (even after `due_at`).
--   3. Deleting the `class_level_releases` row is the ONLY action that re-locks a game.
--   4. `due_at` marks when homework is due before the next lesson so the child's screen highlights what is due next.

alter table public.curriculum_levels
  add column if not exists category text not null default 'odyssey'
    check (category in ('odyssey', 'alphabet', 'words', 'spelling'));

alter table public.class_level_releases
  add column if not exists due_at timestamptz;

create index if not exists idx_curriculum_levels_category on public.curriculum_levels(category, level_index);
create index if not exists idx_class_level_releases_release_due on public.class_level_releases(classroom_id, release_at, due_at);

-- Seed all 24 Greek Alphabet Letter Levels (level_index 101..124, ~8-15 min each; 2 letters = 15-30 min weekly homework)
insert into public.curriculum_levels (
  id, level_index, term_number, island_id, category,
  title_el, title_en, skill_topic_el, skill_topic_en,
  island_name_el, island_name_en, is_published
) values
  ('alpha-01', 101, 1, 'alphabet-island', 'alphabet', 'Γράμμα Α α • Άλφα', 'Letter Α α • Alpha', 'Αλφάβητο • Α α', 'Alphabet • Α α', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-02', 102, 1, 'alphabet-island', 'alphabet', 'Γράμμα Β β • Βήτα', 'Letter Β β • Beta', 'Αλφάβητο • Β β', 'Alphabet • Β β', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-03', 103, 1, 'alphabet-island', 'alphabet', 'Γράμμα Γ γ • Γάμμα', 'Letter Γ γ • Gamma', 'Αλφάβητο • Γ γ', 'Alphabet • Γ γ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-04', 104, 1, 'alphabet-island', 'alphabet', 'Γράμμα Δ δ • Δέλτα', 'Letter Δ δ • Delta', 'Αλφάβητο • Δ δ', 'Alphabet • Δ δ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-05', 105, 1, 'alphabet-island', 'alphabet', 'Γράμμα Ε ε • Έψιλον', 'Letter Ε ε • Epsilon', 'Αλφάβητο • Ε ε', 'Alphabet • Ε ε', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-06', 106, 1, 'alphabet-island', 'alphabet', 'Γράμμα Ζ ζ • Ζήτα', 'Letter Ζ ζ • Zeta', 'Αλφάβητο • Ζ ζ', 'Alphabet • Ζ ζ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-07', 107, 1, 'alphabet-island', 'alphabet', 'Γράμμα Η η • Ήτα', 'Letter Η η • Eta', 'Αλφάβητο • Η η', 'Alphabet • Η η', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-08', 108, 1, 'alphabet-island', 'alphabet', 'Γράμμα Θ θ • Θήτα', 'Letter Θ θ • Theta', 'Αλφάβητο • Θ θ', 'Alphabet • Θ θ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-09', 109, 2, 'alphabet-island', 'alphabet', 'Γράμμα Ι ι • Ιώτα', 'Letter Ι ι • Iota', 'Αλφάβητο • Ι ι', 'Alphabet • Ι ι', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-10', 110, 2, 'alphabet-island', 'alphabet', 'Γράμμα Κ κ • Κάππα', 'Letter Κ κ • Kappa', 'Αλφάβητο • Κ κ', 'Alphabet • Κ κ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-11', 111, 2, 'alphabet-island', 'alphabet', 'Γράμμα Λ λ • Λάμδα', 'Letter Λ λ • Lambda', 'Αλφάβητο • Λ λ', 'Alphabet • Λ λ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-12', 112, 2, 'alphabet-island', 'alphabet', 'Γράμμα Μ μ • Μυ', 'Letter Μ μ • Mu', 'Αλφάβητο • Μ μ', 'Alphabet • Μ μ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-13', 113, 2, 'alphabet-island', 'alphabet', 'Γράμμα Ν ν • Νυ', 'Letter Ν ν • Nu', 'Αλφάβητο • Ν ν', 'Alphabet • Ν ν', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-14', 114, 2, 'alphabet-island', 'alphabet', 'Γράμμα Ξ ξ • Ξι', 'Letter Ξ ξ • Xi', 'Αλφάβητο • Ξ ξ', 'Alphabet • Ξ ξ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-15', 115, 2, 'alphabet-island', 'alphabet', 'Γράμμα Ο ο • Όμικρον', 'Letter Ο ο • Omicron', 'Αλφάβητο • Ο ο', 'Alphabet • Ο ο', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-16', 116, 2, 'alphabet-island', 'alphabet', 'Γράμμα Π π • Πι', 'Letter Π π • Pi', 'Αλφάβητο • Π π', 'Alphabet • Π π', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-17', 117, 3, 'alphabet-island', 'alphabet', 'Γράμμα Ρ ρ • Ρω', 'Letter Ρ ρ • Rho', 'Αλφάβητο • Ρ ρ', 'Alphabet • Ρ ρ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-18', 118, 3, 'alphabet-island', 'alphabet', 'Γράμμα Σ σ • Σίγμα', 'Letter Σ σ • Sigma', 'Αλφάβητο • Σ σ', 'Alphabet • Σ σ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-19', 119, 3, 'alphabet-island', 'alphabet', 'Γράμμα Τ τ • Ταυ', 'Letter Τ τ • Tau', 'Αλφάβητο • Τ τ', 'Alphabet • Τ τ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-20', 120, 3, 'alphabet-island', 'alphabet', 'Γράμμα Υ υ • Ύψιλον', 'Letter Υ υ • Upsilon', 'Αλφάβητο • Υ υ', 'Alphabet • Υ υ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-21', 121, 3, 'alphabet-island', 'alphabet', 'Γράμμα Φ φ • Φι', 'Letter Φ φ • Phi', 'Αλφάβητο • Φ φ', 'Alphabet • Φ φ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-22', 122, 3, 'alphabet-island', 'alphabet', 'Γράμμα Χ χ • Χι', 'Letter Χ χ • Chi', 'Αλφάβητο • Χ χ', 'Alphabet • Χ χ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-23', 123, 3, 'alphabet-island', 'alphabet', 'Γράμμα Ψ ψ • Ψι', 'Letter Ψ ψ • Psi', 'Αλφάβητο • Ψ ψ', 'Alphabet • Ψ ψ', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),
  ('alpha-24', 124, 3, 'alphabet-island', 'alphabet', 'Γράμμα Ω ω • Ωμέγα', 'Letter Ω ω • Omega', 'Αλφάβητο • Ω ω', 'Alphabet • Ω ω', 'Νησί του Αλφαβήτου', 'Alphabet Island', true),

  -- Words Practice Packs (level_index 201..204)
  ('words-01', 201, 1, 'words-island', 'words', 'Λέξεις: Σπίτι & Οικογένεια', 'Words: Home & Family', 'Λεξιλόγιο Σπιτιού', 'Home Vocabulary', 'Νησί Λέξεων', 'Words Island', true),
  ('words-02', 202, 1, 'words-island', 'words', 'Λέξεις: Ζώα & Φύση', 'Words: Animals & Nature', 'Ζώα & Φύση', 'Animals & Nature', 'Νησί Λέξεων', 'Words Island', true),
  ('words-03', 203, 2, 'words-island', 'words', 'Λέξεις: Φαγητό & Χρώματα', 'Words: Food & Colours', 'Αγορά & Χρώματα', 'Market & Colours', 'Νησί Λέξεων', 'Words Island', true),
  ('words-04', 204, 3, 'words-island', 'words', 'Λέξεις: Παραλία & Κήπος', 'Words: Beach & Garden', 'Καλοκαίρι & Κήπος', 'Summer & Garden', 'Νησί Λέξεων', 'Words Island', true),

  -- Spelling Practice Packs (level_index 301..304)
  ('spelling-01', 301, 1, 'spelling-island', 'spelling', 'Ορθογραφία: Πρώτες Λέξεις', 'Spelling: First Words', 'Συλλαβές & Γράμματα', 'Syllables & Letters', 'Νησί Ορθογραφίας', 'Spelling Island', true),
  ('spelling-02', 302, 2, 'spelling-island', 'spelling', 'Ορθογραφία: Ζώα του Αιγαίου', 'Spelling: Aegean Animals', 'Ονόματα Ζώων', 'Animal Names', 'Νησί Ορθογραφίας', 'Spelling Island', true),
  ('spelling-03', 303, 2, 'spelling-island', 'spelling', 'Ορθογραφία: Φρούτα & Χρώματα', 'Spelling: Fruit & Colours', 'Λέξεις της Αγοράς', 'Market Words', 'Νησί Ορθογραφίας', 'Spelling Island', true),
  ('spelling-04', 304, 3, 'spelling-island', 'spelling', 'Ορθογραφία: Μύθοι & Ήρωες', 'Spelling: Fables & Heroes', 'Λέξεις Παραμυθιών', 'Story Words', 'Νησί Ορθογραφίας', 'Spelling Island', true)
on conflict (id) do update set
  category = excluded.category,
  title_el = excluded.title_el,
  title_en = excluded.title_en,
  skill_topic_el = excluded.skill_topic_el,
  skill_topic_en = excluded.skill_topic_en,
  is_published = excluded.is_published;
