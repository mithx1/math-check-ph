export const TOPICS = [
  'Numbers',
  'Algebra',
  'Measurement and geometry',
  'Data and probability',
] as const;

export type Topic = (typeof TOPICS)[number];
export type Grade = 6 | 7 | 8;
export type Question = {
  id: string;
  topic: Topic;
  grade: Grade;
  question: string;
  choices: string[];
  answer: number;
  competency: string;
  reviewed: boolean;
};
export type Response = { question: Question; choice: number | null; correct: boolean };
export type Result = { topic: Topic; correct: number; highestCorrectGrade: Grade | null; status: string };
export type Check = {
  startingGrade: Grade;
  responses: Response[];
  currentQuestion: Question | null;
};

const PER_TOPIC = 3;
export const TOTAL_QUESTIONS = TOPICS.length * PER_TOPIC;

function randomItem<T>(items: T[], random: () => number): T {
  const index = Math.floor(random() * items.length);
  const item = items[index];
  if (item === undefined) throw new Error('No question is available for this topic and grade.');
  return item;
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function nextQuestion(check: Check, bank: readonly Question[], random: () => number): Question | null {
  const topic = TOPICS[Math.floor(check.responses.length / PER_TOPIC)];
  if (!topic) return null;
  const previous = check.responses.filter((response) => response.question.topic === topic);
  const last = previous[previous.length - 1];
  const grade = last
    ? Math.max(6, Math.min(8, last.question.grade + (last.correct ? 1 : -1)))
    : check.startingGrade;
  const used = new Set(check.responses.map((response) => response.question.id));
  return randomItem(bank.filter((question) => question.topic === topic && question.grade === grade && !used.has(question.id)), random);
}

export function startCheck(grade: Grade, bank: readonly Question[], random: () => number = Math.random): Check {
  const check: Check = { startingGrade: grade, responses: [], currentQuestion: null };
  return { ...check, currentQuestion: nextQuestion(check, bank, random) };
}

export function answerQuestion(
  check: Check,
  choice: number | null,
  bank: readonly Question[],
  random: () => number = Math.random,
): Check {
  const question = check.currentQuestion;
  if (!question) throw new Error('There is no question to answer.');
  if (choice !== null && (!Number.isInteger(choice) || choice < 0 || choice >= question.choices.length)) {
    throw new Error('That answer is not one of the available choices.');
  }
  const response = { question, choice, correct: choice === question.answer };
  const updated = { ...check, responses: [...check.responses, response], currentQuestion: null };
  return { ...updated, currentQuestion: nextQuestion(updated, bank, random) };
}

export function getResults(check: Check): Result[] {
  if (check.responses.length !== TOTAL_QUESTIONS) throw new Error('Finish the check before viewing results.');
  return TOPICS.map((topic) => {
    const correct = check.responses.filter((response) => response.question.topic === topic && response.correct);
    const highestCorrectGrade = correct.length
      ? Math.max(...correct.map((response) => response.question.grade)) as Grade
      : null;
    return {
      topic,
      correct: correct.length,
      highestCorrectGrade,
      status: correct.length >= 2 && highestCorrectGrade !== null && highestCorrectGrade >= check.startingGrade
        ? 'Ready'
        : correct.length > 0 ? 'Almost' : 'Practice this',
    };
  });
}

export function weakestTopic(results: readonly Result[]): Result {
  const ranked = [...results].sort((a, b) =>
    a.correct - b.correct || (a.highestCorrectGrade ?? 0) - (b.highestCorrectGrade ?? 0),
  );
  if (!ranked[0]) throw new Error('There are no results to compare.');
  return ranked[0];
}
