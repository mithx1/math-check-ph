import { describe, expect, it } from 'vitest';
import questions from '../src/data/questions.json';
import {
  answerQuestion, getResults, shuffle, startCheck, TOPICS, TOTAL_QUESTIONS, weakestTopic,
} from '../src/engine';
import type { Grade, Question } from '../src/engine';

const bank = questions as Question[];
const random = () => 0;

describe('adaptive check', () => {
  for (const grade of [6, 7, 8] as const) {
    for (const allCorrect of [true, false]) {
      it(`handles all ${allCorrect ? 'correct' : 'wrong'} answers from grade ${grade}`, () => {
        let check = startCheck(grade, bank, random);
        while (check.currentQuestion) {
          const question = check.currentQuestion;
          check = answerQuestion(check, allCorrect ? question.answer : (question.answer + 1) % question.choices.length, bank, random);
        }
        expect(check.responses).toHaveLength(TOTAL_QUESTIONS);
        expect(new Set(check.responses.map((response) => response.question.id)).size).toBe(TOTAL_QUESTIONS);
        for (const topic of TOPICS) {
          const responses = check.responses.filter((response) => response.question.topic === topic);
          const expected = [grade, Math.max(6, Math.min(8, grade + (allCorrect ? 1 : -1))), Math.max(6, Math.min(8, grade + (allCorrect ? 2 : -2)))];
          expect(responses.map((response) => response.question.grade)).toEqual(expected);
        }
        expect(getResults(check).map((result) => result.status)).toEqual(Array(4).fill(allCorrect ? 'Ready' : 'Practice this'));
      });
    }
  }

  it('handles every correct and incorrect pattern without repeating questions', () => {
    for (const grade of [6, 7, 8] as Grade[]) {
      for (let pattern = 0; pattern < 8; pattern++) {
        let check = startCheck(grade, bank, random);
        while (check.currentQuestion) {
          const question = check.currentQuestion;
          const correct = (pattern & (1 << (check.responses.length % 3))) !== 0;
          check = answerQuestion(check, correct ? question.answer : null, bank, random);
        }
        expect(new Set(check.responses.map((response) => response.question.id)).size).toBe(TOTAL_QUESTIONS);
        for (const topic of TOPICS) {
          const responses = check.responses.filter((response) => response.question.topic === topic);
          expect(responses[0].question.grade).toBe(grade);
          for (let i = 1; i < responses.length; i++) {
            const previous = responses[i - 1];
            expect(responses[i].question.grade).toBe(Math.max(6, Math.min(8, previous.question.grade + (previous.correct ? 1 : -1))));
          }
        }
      }
    }
  });

  it('marks one correct answer as Almost', () => {
    let check = startCheck(8, bank, random);
    while (check.currentQuestion) {
      const choice = check.responses.length % 3 === 1 ? check.currentQuestion.answer : null;
      check = answerQuestion(check, choice, bank, random);
    }
    expect(getResults(check).every((result) => result.correct === 1 && result.highestCorrectGrade === 7 && result.status === 'Almost')).toBe(true);
  });

  it('ranks weakest topics by correct count, then highest correct grade, then topic order', () => {
    const results = [
      { topic: 'Numbers' as const, correct: 1, highestCorrectGrade: 7 as const, status: 'Almost' },
      { topic: 'Algebra' as const, correct: 1, highestCorrectGrade: 6 as const, status: 'Almost' },
      { topic: 'Data and probability' as const, correct: 1, highestCorrectGrade: 6 as const, status: 'Almost' },
      { topic: 'Measurement and geometry' as const, correct: 2, highestCorrectGrade: 6 as const, status: 'Ready' },
    ];
    expect(weakestTopic(results).topic).toBe('Algebra');
  });

  it('rejects invalid answers and results before completion', () => {
    const check = startCheck(7, bank, random);
    expect(() => answerQuestion(check, -1, bank, random)).toThrow();
    expect(() => answerQuestion(check, 99, bank, random)).toThrow();
    expect(() => getResults(check)).toThrow();
  });

  it('shuffles without changing the original choices', () => {
    const choices = ['a', 'b', 'c'];
    expect(shuffle(choices, random)).toEqual(['b', 'c', 'a']);
    expect(choices).toEqual(['a', 'b', 'c']);
  });
});
