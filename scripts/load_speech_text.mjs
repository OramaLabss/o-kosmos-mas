// Prints the story, word, UI and letter text to be recorded, as JSON.
import { rolldown } from 'rolldown';

async function load(entry) {
  const bundle = await rolldown({ input: entry, logLevel: 'silent' });
  const { output } = await bundle.generate({ format: 'esm' });
  await bundle.close();
  return import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
}

const { AESOP_FABLES } = await load('src/core/aesopFablesData.ts');
const { GREEK_AUDIO_CATALOG } = await load('src/core/greekAudioCatalog.ts');
const { GREEK_ALPHABET_CURRICULUM } = await load('src/core/greekAlphabetCurriculum.ts');
const { formatGreekWordWithArticle, getGreekWordArticle } = await load(
  'src/core/greekWordArticles.ts',
);

const stories = AESOP_FABLES.flatMap((fable) =>
  Object.values(fable.nodes).map((node) => ({
    id: node.audioId,
    nodeType: node.nodeType,
    path: `stories/${node.audioId.replace(/^story_/, '')}.mp3`,
    text: [node.textEl, node.promptEl].filter(Boolean).join(' '),
  })),
);
const clips = Object.values(GREEK_AUDIO_CATALOG)
  .filter((entry) => entry.category !== 'story')
  .map((entry) => {
    const hasArticle = entry.category === 'word' && Boolean(getGreekWordArticle(entry.id));
    return {
      id: entry.id,
      category: entry.category,
      hasArticle,
      path: entry.src.replace(/^\/audio\/el\/(voices\/[^/]+\/)?/, ''),
      text: entry.category === 'word' ? formatGreekWordWithArticle(entry.id, entry.el) : entry.el,
    };
  });
const letters = GREEK_ALPHABET_CURRICULUM.map((letter) => ({
  number: letter.index,
  id: letter.id,
  name: letter.nameEl,
}));

console.log(JSON.stringify({ stories, clips, letters }));
