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
  let next = Math.floor(Math.random() * ADULT_CHECK_QUESTIONS.length);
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
  const parsedBirthYear = Number.parseInt(trimmed, 10);
  return (
    trimmed.length === 4 &&
    !Number.isNaN(parsedBirthYear) &&
    parsedBirthYear >= 1900 &&
    parsedBirthYear <= currentYear &&
    currentYear - parsedBirthYear >= 18
  );
}

export function isValidAdultMathAnswer(rawAnswer: string, questionIndex: number): boolean {
  const activeQuestion = ADULT_CHECK_QUESTIONS[questionIndex];
  const trimmed = rawAnswer.trim();
  const parsedAnswer = Number.parseInt(trimmed, 10);
  return (
    Boolean(trimmed) &&
    !Number.isNaN(parsedAnswer) &&
    parsedAnswer === activeQuestion.a * activeQuestion.b
  );
}
