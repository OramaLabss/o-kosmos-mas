export type AuthMode = 'signup' | 'signin' | 'forgot';

export const ADULT_CHECK_QUESTIONS = [
  { a: 6, b: 7 },
  { a: 7, b: 8 },
  { a: 9, b: 6 },
  { a: 8, b: 6 },
  { a: 7, b: 9 },
  { a: 8, b: 8 },
] as const;

export function pickAdultQuestionIndex(excludeIndex?: number): number {
  if (ADULT_CHECK_QUESTIONS.length <= 1) return 0;
  const randomBuf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(randomBuf);
  let next = randomBuf[0]! % ADULT_CHECK_QUESTIONS.length;
  if (excludeIndex !== undefined && next === excludeIndex) {
    next = (next + 1) % ADULT_CHECK_QUESTIONS.length;
  }
  return next;
}

export function isValidAdultBirthYear(
  rawBirthYear: string,
  currentYear = new Date().getFullYear(),
): boolean {
  const trimmed = rawBirthYear.trim();
  if (!/^\d{4}$/.test(trimmed)) return false;
  const parsedBirthYear = Number.parseInt(trimmed, 10);
  return (
    parsedBirthYear >= 1900 &&
    parsedBirthYear <= currentYear &&
    currentYear - parsedBirthYear >= 18
  );
}

export function isValidAdultMathAnswer(rawAnswer: string, questionIndex: number): boolean {
  if (!Number.isInteger(questionIndex)) return false;
  const activeQuestion = ADULT_CHECK_QUESTIONS[questionIndex];
  if (!activeQuestion) return false;
  const trimmed = rawAnswer.trim();
  if (!/^\d+$/.test(trimmed)) return false;
  const parsedAnswer = Number.parseInt(trimmed, 10);
  return parsedAnswer === activeQuestion.a * activeQuestion.b;
}
