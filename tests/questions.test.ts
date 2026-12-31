import { describe, expect, it } from 'vitest';
import questions from '../src/data/questions.json';
import explanations from '../src/data/explanations.json';
import { TOPICS } from '../src/engine';

const verifiedAnswers: Record<string, string> = {
  'num-6-001': '1', 'num-6-002': '10', 'num-6-003': '20',
  'num-7-001': '4', 'num-7-002': '−12', 'num-7-003': '2',
  'num-8-001': '32', 'num-8-002': '12', 'num-8-003': '√2',
  'alg-6-001': '5', 'alg-6-002': '15', 'alg-6-003': '9',
  'alg-7-001': 'x = 5', 'alg-7-002': '7x', 'alg-7-003': '5',
  'alg-8-001': '2x + 6', 'alg-8-002': 'x = 7', 'alg-8-003': '3',
  'geo-6-001': '16 cm', 'geo-6-002': '200', 'geo-6-003': '24 cm²',
  'geo-7-001': '70°', 'geo-7-002': '30 cm²', 'geo-7-003': '65°',
  'geo-8-001': '5 cm', 'geo-8-002': '9π cm²', 'geo-8-003': '64 cm³',
  'data-6-001': '4', 'data-6-002': '3', 'data-6-003': '6',
  'data-7-001': '1/2', 'data-7-002': '7', 'data-7-003': '2/5',
  'data-8-001': '1/2', 'data-8-002': '5', 'data-8-003': '1/4',
};

describe('question bank', () => {
  it('has a draft explanation for each question', () => {
    expect(Object.keys(explanations).sort()).toEqual(questions.map((question) => question.id).sort());
    for (const explanation of Object.values(explanations)) {
      expect(explanation.trim().length).toBeGreaterThan(0);
    }
  });

  it('has unique, complete questions with independently checked answer keys', () => {
    expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
    expect(Object.keys(verifiedAnswers).sort()).toEqual(questions.map((question) => question.id).sort());
    for (const question of questions) {
      expect(TOPICS).toContain(question.topic);
      expect([6, 7, 8]).toContain(question.grade);
      expect(question.id).toMatch(/^[a-z]+-[678]-\d{3}$/);
      expect(question.question.trim().length).toBeGreaterThan(0);
      expect(question.choices.length).toBeGreaterThanOrEqual(2);
      expect(new Set(question.choices).size).toBe(question.choices.length);
      expect(question.choices.every((choice) => choice.trim().length > 0)).toBe(true);
      expect(Number.isInteger(question.answer)).toBe(true);
      expect(question.answer).toBeGreaterThanOrEqual(0);
      expect(question.answer).toBeLessThan(question.choices.length);
      expect(question.choices[question.answer]).toBe(verifiedAnswers[question.id]);
      expect(typeof question.competency).toBe('string');
      expect(typeof question.reviewed).toBe('boolean');
    }
  });

  it('has at least three questions for every topic and grade', () => {
    for (const topic of TOPICS) {
      for (const grade of [6, 7, 8]) {
        expect(questions.filter((question) => question.topic === topic && question.grade === grade).length).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
