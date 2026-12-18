import type { MsDialogueItem } from './types';

export const MS_DIALOGUE_ITEMS: MsDialogueItem[] = [
  // Part 1: ms-dialogue-1 — Around Town (5 mini dialogues)
  {
    id: 'ms-dlg-1',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στον φούρνο',
    scenarioEn: 'At the bakery',
    speakerPromptEl: 'Καλημέρα! Τι θα θέλατε σήμερα;',
    speakerPromptEn: 'Good morning! What would you like today?',
    options: [
      {
        textEl: 'Ένα ψωμί, παρακαλώ.',
        textEn: 'A loaf of bread, please.',
        correct: true,
      },
      {
        textEl: 'Είμαι εννέα χρονών.',
        textEn: 'I am nine years old.',
        correct: false,
      },
      {
        textEl: 'Καληνύχτα, τα λέμε αύριο.',
        textEn: 'Goodnight, see you tomorrow.',
        correct: false,
      },
    ],
    explanationEn: 'When ordering in a shop, say what you would like followed by παρακαλώ (please).',
  },
  {
    id: 'ms-dlg-2',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στον δρόμο',
    scenarioEn: 'Asking for directions',
    speakerPromptEl: 'Συγγνώμη, πού είναι το πάρκο;',
    speakerPromptEn: 'Excuse me, where is the park?',
    options: [
      {
        textEl: 'Μου αρέσει το κόκκινο χρώμα.',
        textEn: 'I like the colour red.',
        correct: false,
      },
      {
        textEl: 'Είναι ευθεία και μετά αριστερά.',
        textEn: 'It is straight ahead and then left.',
        correct: true,
      },
      {
        textEl: 'Έχω δύο γάτες στο σπίτι.',
        textEn: 'I have two cats at home.',
        correct: false,
      },
    ],
    explanationEn: 'ευθεία (straight ahead) and αριστερά (left) are key direction words in town.',
  },
  {
    id: 'ms-dlg-3',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στο παγωτατζίδικο',
    scenarioEn: 'At the ice cream shop',
    speakerPromptEl: 'Τι γεύση παγωτό θέλεις;',
    speakerPromptEn: 'What flavour of ice cream do you want?',
    options: [
      {
        textEl: 'Θέλω σοκολάτα και φράουλα, παρακαλώ.',
        textEn: 'I want chocolate and strawberry, please.',
        correct: true,
      },
      {
        textEl: 'Πηγαίνω στο σχολείο με λεωφορείο.',
        textEn: 'I go to school by bus.',
        correct: false,
      },
      {
        textEl: 'Ο καιρός είναι βροχερός.',
        textEn: 'The weather is rainy.',
        correct: false,
      },
    ],
    explanationEn: 'Θέλω ... (I want ...) is the natural way to answer Τι θέλεις; (What do you want?).',
  },
  {
    id: 'ms-dlg-4',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στο μανάβικο',
    scenarioEn: 'At the greengrocer',
    speakerPromptEl: 'Πόσο κάνουν τα μήλα;',
    speakerPromptEn: 'How much do the apples cost?',
    options: [
      {
        textEl: 'Τα μήλα είναι στην κουζίνα.',
        textEn: 'The apples are in the kitchen.',
        correct: false,
      },
      {
        textEl: 'Κάνουν δύο ευρώ το κιλό.',
        textEn: 'They cost two euros a kilo.',
        correct: true,
      },
      {
        textEl: 'Διαβάζω ένα βιβλίο.',
        textEn: 'I am reading a book.',
        correct: false,
      },
    ],
    explanationEn: 'Πόσο κάνουν; asks for the price of plural items, answered with Κάνουν ... ευρώ.',
  },
  {
    id: 'ms-dlg-5',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στη στάση του λεωφορείου',
    scenarioEn: 'At the bus stop',
    speakerPromptEl: 'Ευχαριστώ πολύ για τη βοήθεια!',
    speakerPromptEn: 'Thank you very much for the help!',
    options: [
      {
        textEl: 'Πόσο χρονών είσαι;',
        textEn: 'How old are you?',
        correct: false,
      },
      {
        textEl: 'Θέλω ένα ποτήρι νερό.',
        textEn: 'I want a glass of water.',
        correct: false,
      },
      {
        textEl: 'Παρακαλώ! Να έχετε μια όμορφη μέρα!',
        textEn: 'You are welcome! Have a lovely day!',
        correct: true,
      },
    ],
    explanationEn: 'Παρακαλώ means both "please" and "you are welcome" in Greek!',
  },

  // Part 2: ms-dialogue-2 — School & Hobbies (5 mini dialogues)
  {
    id: 'ms-dlg-6',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στην τάξη',
    scenarioEn: 'In the classroom',
    speakerPromptEl: 'Γεια σου! Πώς σε λένε;',
    speakerPromptEn: 'Hello! What is your name?',
    options: [
      {
        textEl: 'Με λένε Νίκο. Εσένα;',
        textEn: 'My name is Nikos. And you?',
        correct: true,
      },
      {
        textEl: 'Η τσάντα μου είναι μπλε.',
        textEn: 'My bag is blue.',
        correct: false,
      },
      {
        textEl: 'Τρώω ένα σάντουιτς.',
        textEn: 'I am eating a sandwich.',
        correct: false,
      },
    ],
    explanationEn: 'Answer Πώς σε λένε; with Με λένε ... (My name is ...), and ask Εσένα; (And you?).',
  },
  {
    id: 'ms-dlg-7',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στο διάλειμμα',
    scenarioEn: 'At breaktime',
    speakerPromptEl: 'Ποιο είναι το αγαπημένο σου μάθημα;',
    speakerPromptEn: 'What is your favourite subject?',
    options: [
      {
        textEl: 'Μένω κοντά στο πάρκο.',
        textEn: 'I live near the park.',
        correct: false,
      },
      {
        textEl: 'Μου αρέσουν τα μαθηματικά και τα ελληνικά.',
        textEn: 'I like maths and Greek.',
        correct: true,
      },
      {
        textEl: 'Η δασκάλα έχει ένα βιβλίο.',
        textEn: 'The teacher has a book.',
        correct: false,
      },
    ],
    explanationEn: 'Use Μου αρέσουν (plural) when talking about plural school subjects like τα μαθηματικά.',
  },
  {
    id: 'ms-dlg-8',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Μετά το σχολείο',
    scenarioEn: 'After school',
    speakerPromptEl: 'Τι κάνεις το Σάββατο το πρωί;',
    speakerPromptEn: 'What do you do on Saturday morning?',
    options: [
      {
        textEl: 'Πηγαίνω στο ελληνικό σχολείο και παίζω μπάσκετ.',
        textEn: 'I go to Greek school and play basketball.',
        correct: true,
      },
      {
        textEl: 'Το μολύβι είναι πάνω στο θρανίο.',
        textEn: 'The pencil is on the desk.',
        correct: false,
      },
      {
        textEl: 'Συγγνώμη, δεν έχω ρολόι.',
        textEn: 'Sorry, I do not have a watch.',
        correct: false,
      },
    ],
    explanationEn: 'Describe weekend routines with present-tense verbs like Πηγαίνω (I go) and παίζω (I play).',
  },
  {
    id: 'ms-dlg-9',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στο θρανίο',
    scenarioEn: 'At the desk',
    speakerPromptEl: 'Μπορώ να δανειστώ ένα μολύβι;',
    speakerPromptEn: 'Can I borrow a pencil?',
    options: [
      {
        textEl: 'Χρόνια πολλά!',
        textEn: 'Happy birthday!',
        correct: false,
      },
      {
        textEl: 'Φυσικά! Ορίστε το μολύβι μου.',
        textEn: 'Of course! Here is my pencil.',
        correct: true,
      },
      {
        textEl: 'Σήμερα είναι Δευτέρα.',
        textEn: 'Today is Monday.',
        correct: false,
      },
    ],
    explanationEn: 'Φυσικά! (Of course!) and Ορίστε (Here you are) are super polite classroom phrases.',
  },
  {
    id: 'ms-dlg-10',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στη μουσική',
    scenarioEn: 'In music club',
    speakerPromptEl: 'Παίζεις κάποιο μουσικό όργανο;',
    speakerPromptEn: 'Do you play any musical instrument?',
    options: [
      {
        textEl: 'Έχω ένα μεγάλο παράθυρο.',
        textEn: 'I have a big window.',
        correct: false,
      },
      {
        textEl: 'Ο ήλιος λάμπει σήμερα.',
        textEn: 'The sun is shining today.',
        correct: false,
      },
      {
        textEl: 'Ναι, παίζω πιάνο και μου αρέσει πολύ.',
        textEn: 'Yes, I play piano and I like it a lot.',
        correct: true,
      },
    ],
    explanationEn: 'Παίζω πιάνο means "I play piano" — no article is needed before the instrument.',
  },
];
