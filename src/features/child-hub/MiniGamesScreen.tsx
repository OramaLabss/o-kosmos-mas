import { useState } from 'react';
import { ArrowLeft, CheckCircle2, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  BilingualLabel,
  MythBadge,
  MythButton,
  MythCard,
} from '../../components/ui/MythPrimitives';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import { playGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

interface ListenChoice {
  audioId: GreekAudioId;
  imgSrc: string;
  el: string;
  en: string;
}

interface ListenRound {
  targetAudioId: GreekAudioId;
  owlHint: string;
  choices: ListenChoice[];
}

const LISTEN_ITEMS: Record<
  'word_delfini' | 'word_koukouvagia' | 'word_pigasos' | 'word_chelona' | 'word_liontari' | 'word_alepou',
  ListenChoice
> = {
  word_delfini: {
    audioId: 'word_delfini',
    imgSrc: '/images/mythiko/dolphin.png',
    el: 'Δελφίνι',
    en: 'Dolphin',
  },
  word_koukouvagia: {
    audioId: 'word_koukouvagia',
    imgSrc: '/images/mythiko/owl.png',
    el: 'Κουκουβάγια',
    en: 'Owl',
  },
  word_pigasos: {
    audioId: 'word_pigasos',
    imgSrc: '/images/mythiko/pegasus.png',
    el: 'Πήγασος',
    en: 'Pegasus',
  },
  word_chelona: {
    audioId: 'word_chelona',
    imgSrc: '/images/mythiko/fable_tortoise_hare.jpg',
    el: 'Χελώνα',
    en: 'Tortoise',
  },
  word_liontari: {
    audioId: 'word_liontari',
    imgSrc: '/images/mythiko/fable_lion_mouse.jpg',
    el: 'Λιοντάρι',
    en: 'Lion',
  },
  word_alepou: {
    audioId: 'word_alepou',
    imgSrc: '/images/mythiko/fable_fox_grapes.jpg',
    el: 'Αλεπού',
    en: 'Fox',
  },
};

const LISTEN_ROUNDS: ListenRound[] = [
  {
    targetAudioId: 'word_delfini',
    owlHint: 'Listen for "thel-FEE-nee" — our playful friend of the blue Aegean sea!',
    choices: [LISTEN_ITEMS.word_delfini, LISTEN_ITEMS.word_koukouvagia, LISTEN_ITEMS.word_pigasos],
  },
  {
    targetAudioId: 'word_koukouvagia',
    owlHint: 'Listen for "koo-koo-VAH-ya" — Athena’s wise night bird!',
    choices: [LISTEN_ITEMS.word_pigasos, LISTEN_ITEMS.word_koukouvagia, LISTEN_ITEMS.word_chelona],
  },
  {
    targetAudioId: 'word_pigasos',
    owlHint: 'Listen for "PEE-ga-sos" — the winged horse with golden wings!',
    choices: [LISTEN_ITEMS.word_liontari, LISTEN_ITEMS.word_delfini, LISTEN_ITEMS.word_pigasos],
  },
  {
    targetAudioId: 'word_chelona',
    owlHint: 'Listen for "he-LO-na" — slow and steady wins the race!',
    choices: [LISTEN_ITEMS.word_chelona, LISTEN_ITEMS.word_alepou, LISTEN_ITEMS.word_delfini],
  },
  {
    targetAudioId: 'word_liontari',
    owlHint: 'Listen for "lyon-DAH-ree" — the gentle king helped by Little Mouse!',
    choices: [LISTEN_ITEMS.word_alepou, LISTEN_ITEMS.word_liontari, LISTEN_ITEMS.word_koukouvagia],
  },
  {
    targetAudioId: 'word_alepou',
    owlHint: 'Listen for "a-le-POO" — the clever friend admiring sweet purple grapes!',
    choices: [LISTEN_ITEMS.word_chelona, LISTEN_ITEMS.word_pigasos, LISTEN_ITEMS.word_alepou],
  },
];

type MiniGameId =
  | 'olive-counting'
  | 'aegean-letters'
  | 'pegasus-patterns'
  | 'amphora-matching';

interface MiniGameDef {
  id: MiniGameId;
  el: string;
  en: string;
  subtitleEl: string;
  subtitleEn: string;
  audioId: GreekAudioId;
  imgSrc?: string;
  symbol?: string;
  accentBg: string;
}

interface QuickQuestion {
  promptEl: string;
  promptEn: string;
  visualTiles: { label: string; imgSrc?: string }[];
  choices: { id: string; el: string; en: string; imgSrc?: string; symbol?: string; isCorrect: boolean }[];
  owlHint: string;
  successPraiseEl: string;
  successPraiseEn: string;
}

const MINI_GAMES: MiniGameDef[] = [
  {
    id: 'olive-counting',
    el: 'Μέτρημα Ελιάς',
    en: 'Olive Counting',
    subtitleEl: 'Μέτρα & Πρόσθεσε',
    subtitleEn: 'Count & Add',
    audioId: 'word_elia',
    symbol: '3 + 2',
    accentBg: 'bg-olive-green text-cycladic-white',
  },
  {
    id: 'aegean-letters',
    el: 'Ελληνικά Γράμματα',
    en: 'Greek Letters',
    subtitleEl: 'Αλφάβητο & Ήχοι',
    subtitleEn: 'Letters & Sounds',
    audioId: 'word_delfini',
    symbol: 'Δ δ',
    accentBg: 'bg-aegean-cobalt text-cycladic-white',
  },
  {
    id: 'pegasus-patterns',
    el: 'Μοτίβα Πήγασου',
    en: 'Pegasus Patterns',
    subtitleEl: 'Σειρές & Μοτίβα',
    subtitleEn: 'Pattern Quest',
    audioId: 'word_pigasos',
    imgSrc: '/images/mythiko/pegasus.png',
    accentBg: 'bg-olympus-gold text-aegean-navy border-2 border-olympus-gold-border',
  },
  {
    id: 'amphora-matching',
    el: 'Ζευγάρια Αμφορέα',
    en: 'Amphora Match',
    subtitleEl: 'Αγγεία & Σχήματα',
    subtitleEn: 'Pottery & Shapes',
    audioId: 'word_amforeas',
    imgSrc: '/images/mythiko/temple_crest.png',
    accentBg: 'bg-terracotta-deep text-cycladic-white',
  },
];

const QUEST_ROUNDS: Record<MiniGameId, QuickQuestion[]> = {
  'pegasus-patterns': [
    {
      promptEl: 'Ποιος φίλος συνεχίζει το μοτίβο;',
      promptEn: 'Which friend completes the Pegasus Pattern?',
      visualTiles: [
        { label: 'Pegasus', imgSrc: '/images/mythiko/pegasus.png' },
        { label: 'Owl', imgSrc: '/images/mythiko/owl.png' },
        { label: 'Pegasus', imgSrc: '/images/mythiko/pegasus.png' },
        { label: '?' },
      ],
      choices: [
        { id: 'owl', el: 'Κουκουβάγια', en: 'Owl', imgSrc: '/images/mythiko/owl.png', isCorrect: true },
        { id: 'dolphin', el: 'Δελφίνι', en: 'Dolphin', imgSrc: '/images/mythiko/dolphin.png', isCorrect: false },
        { id: 'tortoise', el: 'Χελώνα', en: 'Tortoise', imgSrc: '/images/mythiko/fable_tortoise_hare.jpg', isCorrect: false },
      ],
      owlHint: 'Look at the repeat: Πήγασος (Pegasus), Κουκουβάγια (Owl), Πήγασος… what comes next?',
      successPraiseEl: 'Μπράβο! Ο Πήγασος χαίρεται!',
      successPraiseEn: 'Pegasus is cheering for your pattern skills!',
    },
    {
      promptEl: 'Συμπλήρωσε τη σειρά του Αιγαίου!',
      promptEn: 'Complete the Aegean harbor sequence!',
      visualTiles: [
        { label: 'Dolphin', imgSrc: '/images/mythiko/dolphin.png' },
        { label: 'Temple', imgSrc: '/images/mythiko/temple_crest.png' },
        { label: 'Dolphin', imgSrc: '/images/mythiko/dolphin.png' },
        { label: '?' },
      ],
      choices: [
        { id: 'temple', el: 'Ναός', en: 'Temple', imgSrc: '/images/mythiko/temple_crest.png', isCorrect: true },
        { id: 'pegasus', el: 'Πήγασος', en: 'Pegasus', imgSrc: '/images/mythiko/pegasus.png', isCorrect: false },
        { id: 'owl', el: 'Κουκουβάγια', en: 'Owl', imgSrc: '/images/mythiko/owl.png', isCorrect: false },
      ],
      owlHint: 'Δελφίνι (Dolphin), Ναός (Temple), Δελφίνι… which landmark is next?',
      successPraiseEl: 'Υπέροχα! Βρήκες τη σειρά!',
      successPraiseEn: 'Smooth sailing across the Aegean Sea!',
    },
  ],
  'olive-counting': [
    {
      promptEl: 'Πόσες ελιές είναι μαζί στο καλάθι;',
      promptEn: 'How many olives are in the basket altogether?',
      visualTiles: [{ label: '3' }, { label: '+' }, { label: '2' }, { label: '=' }, { label: '?' }],
      choices: [
        { id: 'four', el: 'Τέσσερις (4)', en: '4 Olives', symbol: '4', isCorrect: false },
        { id: 'five', el: 'Πέντε (5)', en: '5 Olives', symbol: '5', isCorrect: true },
        { id: 'six', el: 'Έξι (6)', en: '6 Olives', symbol: '6', isCorrect: false },
      ],
      owlHint: 'Count 3 olives on the left, then count 2 more: 3 + 2 = Πέντε!',
      successPraiseEl: 'Πέντε ελιές! Μπράβο!',
      successPraiseEn: 'Olive grove math champion!',
    },
  ],
  'aegean-letters': [
    {
      promptEl: 'Ποιος φίλος αρχίζει από το γράμμα Δ (Δέλτα);',
      promptEn: 'Which friend starts with the Greek letter Δ (Delta, "th/d" sound)?',
      visualTiles: [{ label: 'Δ' }, { label: 'δ' }, { label: '→' }, { label: '?' }],
      choices: [
        { id: 'dolphin', el: 'Δελφίνι', en: 'Dolphin', imgSrc: '/images/mythiko/dolphin.png', isCorrect: true },
        { id: 'owl', el: 'Κουκουβάγια', en: 'Owl', imgSrc: '/images/mythiko/owl.png', isCorrect: false },
        { id: 'pegasus', el: 'Πήγασος', en: 'Pegasus', imgSrc: '/images/mythiko/pegasus.png', isCorrect: false },
      ],
      owlHint: 'Say the Greek word out loud: Δ-Δ-Δελφίνι (thel-FEE-nee)!',
      successPraiseEl: 'Σωστά! Δ όπως Δελφίνι!',
      successPraiseEn: 'Wise choice! Athena Owl gives a happy hoot!',
    },
  ],
  'amphora-matching': [
    {
      promptEl: 'Βρες το ιερό σύμβολο του χωριού μας!',
      promptEn: 'Find the matching Mythiko Temple Crest!',
      visualTiles: [
        { label: 'Crest', imgSrc: '/images/mythiko/temple_crest.png' },
        { label: '→' },
        { label: '?' },
      ],
      choices: [
        { id: 'fox', el: 'Αλεπού', en: 'Fox', imgSrc: '/images/mythiko/fable_fox_grapes.jpg', isCorrect: false },
        { id: 'lion', el: 'Λιοντάρι', en: 'Lion', imgSrc: '/images/mythiko/fable_lion_mouse.jpg', isCorrect: false },
        { id: 'crest', el: 'Έμβλημα Ναού', en: 'Temple Crest', imgSrc: '/images/mythiko/temple_crest.png', isCorrect: true },
      ],
      owlHint: 'Look for the golden Cycladic temple emblem.',
      successPraiseEl: 'Μπράβο! Ταίριαξες το έμβλημα!',
      successPraiseEn: 'Museum master! You matched the temple crest!',
    },
  ],
};

export function MiniGamesScreen() {
  const navigate = useNavigate();
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  // 1. Listen & Find Greek Audio Game State
  const [listenIndex, setListenIndex] = useState(0);
  const [listenSolved, setListenSolved] = useState(false);
  const [listenHint, setListenHint] = useState<string | null>(null);

  // 2. Bilingual Mini-Game Quest Preview State
  const [selectedGameId, setSelectedGameId] = useState<MiniGameId>('pegasus-patterns');
  const [roundIndices, setRoundIndices] = useState<Record<MiniGameId, number>>({
    'pegasus-patterns': 0,
    'olive-counting': 0,
    'aegean-letters': 0,
    'amphora-matching': 0,
  });
  const [solved, setSolved] = useState(false);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [sessionEarnedStars, setSessionEarnedStars] = useState(0);

  const listenRound = LISTEN_ROUNDS[listenIndex % LISTEN_ROUNDS.length];
  const listenTargetEntry = GREEK_AUDIO_CATALOG[listenRound.targetAudioId];

  const activeGame = MINI_GAMES.find((g) => g.id === selectedGameId) ?? MINI_GAMES[2];
  const rounds = QUEST_ROUNDS[selectedGameId];
  const roundIdx = roundIndices[selectedGameId] % rounds.length;
  const activeQuestion = rounds[roundIdx];

  const awardOneStar = () => {
    if (!activeChild) return;
    usePlatformStore.setState((state) => ({
      children: state.children.map((c) =>
        c.id === activeChild.id ? { ...c, starBalance: c.starBalance + 1 } : c,
      ),
    }));
    setSessionEarnedStars((prev) => prev + 1);
  };

  const handleListenChoiceTap = (choice: ListenChoice) => {
    if (listenSolved) return;
    if (choice.audioId === listenRound.targetAudioId) {
      playGreekAudio('ui_bravo');
      setListenSolved(true);
      setListenHint(null);
      awardOneStar();
      showToast({
        message: 'Μπράβο! +1 ★',
        subMessage: `«${listenTargetEntry.el}» (${listenTargetEntry.en}${listenTargetEntry.phonetic ? ` • ${listenTargetEntry.phonetic}` : ''})`,
        tone: 'olive',
      });
    } else {
      playGreekAudio('ui_prospathise_xana');
      setListenHint(
        `${listenRound.owlHint} («${listenTargetEntry.el}» — ${listenTargetEntry.phonetic ?? ''})`,
      );
    }
  };

  const handleNextListenWord = () => {
    const nextIdx = (listenIndex + 1) % LISTEN_ROUNDS.length;
    setListenIndex(nextIdx);
    setListenSolved(false);
    setListenHint(null);
    playGreekAudio(LISTEN_ROUNDS[nextIdx].targetAudioId);
  };

  const handleSelectGame = (game: MiniGameDef) => {
    playGreekAudio(game.audioId);
    setSelectedGameId(game.id);
    setSolved(false);
    setHintMessage(null);
  };

  const handleAnswerTap = (choice: QuickQuestion['choices'][number]) => {
    if (solved) return;
    if (choice.isCorrect) {
      playGreekAudio('ui_bravo');
      setSolved(true);
      setHintMessage(null);
      awardOneStar();
      showToast({
        message: 'Μπράβο! +1 ★',
        subMessage: `${activeQuestion.successPraiseEl} (${activeQuestion.successPraiseEn})`,
        tone: 'olive',
      });
    } else {
      playGreekAudio('ui_prospathise_xana');
      setHintMessage(activeQuestion.owlHint);
    }
  };

  const handleNextQuest = () => {
    setRoundIndices((prev) => ({
      ...prev,
      [selectedGameId]: prev[selectedGameId] + 1,
    }));
    setSolved(false);
    setHintMessage(null);
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#EDF5FF] to-[#FFFFFF]">
      {/* Pinned Top Bar */}
      <header className="shrink-0 z-30 w-full border-b border-aegean-border/60 bg-[#E6F4FE]/90 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3">
          <MythButton
            variant="white"
            size="kid"
            audioId="ui_kalos_irthes"
            icon={<ArrowLeft className="h-5 w-5 stroke-[2.8]" />}
            onClick={() => navigate('/kid/home')}
          >
            Αρχική • Home
          </MythButton>

          <div className="flex flex-wrap items-center gap-2.5">
            {sessionEarnedStars > 0 ? (
              <MythBadge tone="olive" className="tabular-nums">
                <Sparkles className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />+
                {sessionEarnedStars} ★
              </MythBadge>
            ) : null}
            <MythBadge tone="cobalt">Γρήγορες Αποστολές • Quick Quests</MythBadge>
            {activeChild ? (
              <span className="inline-flex min-h-[40px] items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3.5 py-1 text-[14px] font-black text-aegean-navy tabular-nums">
                {activeChild.starBalance} ★
              </span>
            ) : null}
          </div>
        </div>
      </header>

      {/* Scrollable Middle Content */}
      <main className="flex-1 min-h-0 w-full overflow-y-auto px-4 py-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-5">
        <div>
          <h1 className="text-[26px] font-black leading-[1.15] text-aegean-navy sm:text-[32px]">
            Μικρά Παιχνίδια
          </h1>
          <p className="mt-1 text-[15px] font-bold text-aegean-navy-muted">
            Mini Games • Listen to Greek words and solve quick Aegean quests to earn +1 ★!
          </p>
        </div>

        {/* FEATURED: "Άκου και Βρες!" (Listen & Find!) Greek Audio Game */}
        <MythCard className="p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[22px] font-black leading-tight text-aegean-navy sm:text-[26px]">
                  Άκου και Βρες!
                </h2>
                <MythBadge tone="gold">Ελληνικός Ήχος • +1 ★</MythBadge>
              </div>
              <p className="mt-1 text-[14.5px] font-bold text-aegean-navy-muted">
                Listen &amp; Find! Tap the blue speaker button, hear the Greek word, and pick the matching friend.
              </p>
            </div>

            <MythButton
              variant="cobalt"
              size="kid"
              audioId={listenRound.targetAudioId}
              icon={<Volume2 className="h-6 w-6 stroke-[2.6]" />}
            >
              Άκουσε τη λέξη • Listen
            </MythButton>
          </div>

          {/* 3 Big Clickable Illustrated Answer Cards */}
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {listenRound.choices.map((choice) => {
              const isWinner = listenSolved && choice.audioId === listenRound.targetAudioId;
              return (
                <button
                  key={choice.audioId}
                  type="button"
                  disabled={listenSolved && choice.audioId !== listenRound.targetAudioId}
                  onClick={() => handleListenChoiceTap(choice)}
                  aria-label={`${choice.el} (${choice.en})`}
                  className={`myth-tactile flex flex-col items-center gap-2.5 rounded-[20px] border-[2.5px] p-4 text-center ${
                    isWinner
                      ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_5px_0_#B45309]'
                      : listenSolved
                        ? 'myth-locked-flat opacity-65'
                        : 'myth-card-clickable'
                  }`}
                >
                  <img
                    src={choice.imgSrc}
                    alt={choice.en}
                    className="h-28 w-full max-w-[180px] rounded-2xl border-2 border-aegean-border bg-olympus-cream object-cover"
                    draggable={false}
                  />
                  <BilingualLabel
                    el={choice.el}
                    en={choice.en}
                    primary="el"
                    className="items-center text-center"
                    primaryClassName="text-[19px]"
                    secondaryClassName="text-[13px]"
                  />
                </button>
              );
            })}
          </div>

          {/* Reserved Fixed-Height Feedback Slot (0px layout shift) */}
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex min-h-[44px] flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 px-3.5 py-1 transition-colors sm:flex-nowrap ${
              listenSolved
                ? 'border-olive-green bg-olive-tint'
                : listenHint
                  ? 'border-olympus-gold-border bg-olympus-cream'
                  : 'border-aegean-border/60 bg-aegean-mist/60'
            }`}
          >
            {listenSolved ? (
              <>
                <div className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-black text-aegean-navy sm:text-[15px]">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    Μπράβο! +1 ★ — «{listenTargetEntry.el}» ({listenTargetEntry.en}
                    {listenTargetEntry.phonetic ? ` • ${listenTargetEntry.phonetic}` : ''})
                  </span>
                </div>
                <MythButton
                  variant="olive"
                  size="sm"
                  className="shrink-0 min-h-[32px]! py-1!"
                  icon={<RefreshCw className="h-4 w-4 stroke-[2.6]" />}
                  onClick={handleNextListenWord}
                >
                  Επόμενη λέξη • Next Word
                </MythButton>
              </>
            ) : listenHint ? (
              <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-extrabold text-aegean-navy">
                <img
                  src="/images/mythiko/owl.png"
                  alt="Athena Owl"
                  className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
                  draggable={false}
                />
                <span>{listenHint}</span>
              </div>
            ) : (
              <div className="flex min-h-[32px] items-center gap-2 text-[13.5px] font-bold text-aegean-navy-muted">
                <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
                <span>Πάτα τη σωστή εικόνα • Tap the picture matching the Greek word!</span>
              </div>
            )}
          </div>
        </MythCard>

        {/* 4 Clickable Bilingual Aegean Mini-Game Cards */}
        <section
          aria-label="Choose a mini game"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4"
        >
          {MINI_GAMES.map((game) => {
            const isSelected = game.id === selectedGameId;
            return (
              <MythCard
                key={game.id}
                interactive
                onClick={() => handleSelectGame(game)}
                ariaLabel={`${game.el} (${game.en})`}
                className={`flex min-h-[136px] flex-col justify-between p-4 sm:p-5 ${
                  isSelected ? 'ring-4 ring-olympus-gold border-aegean-cobalt' : ''
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  {game.imgSrc ? (
                    <img
                      src={game.imgSrc}
                      alt={game.en}
                      className="h-12 w-12 rounded-2xl border-2 border-aegean-border bg-olympus-cream object-cover p-0.5"
                      draggable={false}
                    />
                  ) : (
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl text-[17px] font-black ${game.accentBg}`}
                      aria-hidden="true"
                    >
                      {game.symbol}
                    </span>
                  )}
                  {isSelected ? <MythBadge tone="gold">Ενεργό • Active</MythBadge> : null}
                </div>
                <div className="mt-3">
                  <BilingualLabel
                    el={game.el}
                    en={game.en}
                    primary="el"
                    primaryClassName="text-[18px]"
                    secondaryClassName="mt-0.5 text-[13px]"
                  />
                  <div className="mt-1 text-[12px] font-bold text-aegean-cobalt">
                    {game.subtitleEl} • {game.subtitleEn}
                  </div>
                </div>
              </MythCard>
            );
          })}
        </section>

        {/* Interactive 1-Tap Bilingual Quest Preview Card */}
        <MythCard className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-black leading-tight text-aegean-navy sm:text-[22px]">
                {activeGame.el} • {activeGame.en}
              </h2>
              <p className="text-[13.5px] font-bold text-aegean-navy-muted">
                Αποστολή 1 πατήματος • 1-tap quick challenge (+1 ★)
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[18px] font-black text-aegean-navy sm:text-[20px]">
              {activeQuestion.promptEl}
            </p>
            <p className="mt-0.5 text-[14px] font-bold text-aegean-navy-muted">
              {activeQuestion.promptEn}
            </p>
          </div>

          {/* Visual Sequence Strip (flat informational tiles) */}
          <div className="mt-3 flex flex-wrap items-center gap-2.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-3.5 sm:gap-3 sm:p-4">
            {activeQuestion.visualTiles.map((tile, index) => {
              const winningChoice = activeQuestion.choices.find((c) => c.isCorrect);
              const isMystery = tile.label === '?';
              return (
                <span
                  key={`${tile.label}-${index}`}
                  className={`flex h-14 min-w-[56px] items-center justify-center rounded-xl border-2 px-2.5 text-xl font-black sm:h-16 sm:min-w-[64px] ${
                    isMystery
                      ? 'border-dashed border-olympus-gold-border bg-olympus-cream text-aegean-navy'
                      : 'border-aegean-border bg-cycladic-white text-aegean-navy'
                  }`}
                >
                  {isMystery && solved && winningChoice ? (
                    winningChoice.imgSrc ? (
                      <img
                        src={winningChoice.imgSrc}
                        alt={winningChoice.en}
                        className="h-11 w-11 rounded-lg object-cover"
                        draggable={false}
                      />
                    ) : (
                      <span>{winningChoice.symbol ?? '★'}</span>
                    )
                  ) : tile.imgSrc ? (
                    <img
                      src={tile.imgSrc}
                      alt={tile.label}
                      className="h-11 w-11 rounded-lg object-cover"
                      draggable={false}
                    />
                  ) : (
                    <span>{tile.label}</span>
                  )}
                </span>
              );
            })}
          </div>

          {/* 1-Tap Choice Buttons */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {activeQuestion.choices.map((choice) => {
              const isWinningChoice = solved && choice.isCorrect;
              return (
                <MythButton
                  key={choice.id}
                  variant={isWinningChoice ? 'gold' : 'white'}
                  size="kid"
                  disabled={solved && !choice.isCorrect}
                  onClick={() => handleAnswerTap(choice)}
                  className="w-full justify-center"
                >
                  <span className="inline-flex items-center gap-2.5">
                    {choice.imgSrc ? (
                      <img
                        src={choice.imgSrc}
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 rounded-lg border border-aegean-border object-cover"
                        draggable={false}
                      />
                    ) : null}
                    <span className="flex flex-col text-left leading-tight">
                      <span className="text-[16px] font-black">{choice.el}</span>
                      <span className="text-[12px] font-bold opacity-80">{choice.en}</span>
                    </span>
                  </span>
                </MythButton>
              );
            })}
          </div>

          {/* Reserved Fixed-Height Feedback Slot (0px layout shift) */}
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex min-h-[44px] flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 px-3.5 py-1 transition-colors sm:flex-nowrap ${
              solved
                ? 'border-olive-green bg-olive-tint'
                : hintMessage
                  ? 'border-olympus-gold-border bg-olympus-cream'
                  : 'border-aegean-border/60 bg-aegean-mist/60'
            }`}
          >
            {solved ? (
              <>
                <div className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-black text-aegean-navy sm:text-[15px]">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    +1 ★! {activeQuestion.successPraiseEl} ({activeQuestion.successPraiseEn})
                  </span>
                </div>
                <MythButton
                  variant="olive"
                  size="sm"
                  className="shrink-0 min-h-[32px]! py-1!"
                  icon={<RefreshCw className="h-4 w-4 stroke-[2.6]" />}
                  onClick={handleNextQuest}
                >
                  Επόμενο • Next Quest
                </MythButton>
              </>
            ) : hintMessage ? (
              <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-extrabold text-aegean-navy">
                <img
                  src="/images/mythiko/owl.png"
                  alt="Athena Owl"
                  className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
                  draggable={false}
                />
                <span>{hintMessage}</span>
              </div>
            ) : (
              <div className="flex min-h-[32px] items-center gap-2 text-[13.5px] font-bold text-aegean-navy-muted">
                <Sparkles className="h-4 w-4 shrink-0 text-olympus-gold-border" aria-hidden="true" />
                <span>Πάτα μία απάντηση παραπάνω • Tap an answer card above to earn +1 ★!</span>
              </div>
            )}
          </div>
        </MythCard>
        </div>
      </main>
    </div>
  );
}
