import {
  answerQuestion, getResults, shuffle, startCheck, TOTAL_QUESTIONS, weakestTopic,
} from '../engine';
import type { Check, Grade, Question } from '../engine';

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, text?: string, className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function renderApp(root: HTMLElement, bank: readonly Question[]): void {
  let check: Check | null = null;
  const header = element('header', undefined, 'site-header');
  const brand = element('div', undefined, 'brand');
  brand.append(element('span', '+', 'brand-mark'), element('span', 'Math Check PH'));
  header.append(brand, element('span', 'A little check-in for your math journey', 'header-note'));
  const main = element('main');
  main.id = 'main';
  main.tabIndex = -1;
  const footer = element('footer', 'Made for learning, one step at a time.');
  root.replaceChildren(header, main, footer);

  function show(content: HTMLElement): void {
    main.replaceChildren(content);
    main.focus();
    window.scrollTo(0, 0);
  }

  function button(label: string, action: () => void, className = 'button'): HTMLButtonElement {
    const result = element('button', label, className);
    result.type = 'button';
    result.addEventListener('click', action);
    return result;
  }

  function start(): void {
    const section = element('section', undefined, 'card intro');
    section.append(
      element('p', 'A QUICK MATH CHECK-IN', 'eyebrow'),
      element('h1', 'Let’s see what you know.'),
      element('p', 'A few short questions can help you find a good place to practice. Take your time—you’ve got this.', 'lead'),
    );
    const facts = element('div', undefined, 'facts');
    facts.append(
      element('span', '12 questions'),
      element('span', 'Grades 6–8'),
      element('span', 'No sign-in'),
    );
    section.append(facts, element('h2', 'Which grade are you in?'), element('p', 'Choose one to get started.', 'muted'));
    const choices = element('div', undefined, 'grade-grid');
    for (const grade of [6, 7, 8] as const) {
      choices.append(button(`Grade ${grade}`, () => begin(grade), 'button grade-button'));
    }
    choices.append(button('I’m not sure', () => begin(7), 'button grade-button'));
    section.append(choices, element('p', 'Your answers stay on this device and disappear when you leave or refresh the page.', 'privacy'));
    show(section);
  }

  function begin(grade: Grade): void {
    check = startCheck(grade, bank);
    questionScreen();
  }

  function questionScreen(): void {
    if (!check?.currentQuestion) throw new Error('There is no question to display.');
    const question = check.currentQuestion;
    const section = element('section', undefined, 'card question-card');
    const meta = element('div', undefined, 'question-meta');
    meta.append(
      element('span', `QUESTION ${check.responses.length + 1} OF ${TOTAL_QUESTIONS}`, 'eyebrow'),
      element('span', question.topic, 'topic-tag'),
    );
    const progress = element('progress');
    progress.max = TOTAL_QUESTIONS;
    progress.value = check.responses.length;
    progress.setAttribute('aria-label', `Completed ${check.responses.length} of ${TOTAL_QUESTIONS} questions`);
    section.append(meta, progress, element('h1', question.question), element('p', 'Choose the best answer.', 'muted'));
    const options = element('div', undefined, 'options');
    const indices = shuffle(question.choices.map((_, index) => index));
    for (const index of indices) {
      options.append(button(question.choices[index], () => submit(index), 'button option'));
    }
    options.append(button('I don’t know yet', () => submit(null), 'button option unknown'));
    section.append(options);
    show(section);
  }

  function submit(choice: number | null): void {
    if (!check) throw new Error('Start a check before answering.');
    check = answerQuestion(check, choice, bank);
    if (check.currentQuestion) questionScreen();
    else resultsScreen();
  }

  function resultsScreen(): void {
    if (!check) throw new Error('There are no results to display.');
    const results = getResults(check);
    const weakest = weakestTopic(results);
    const section = element('section', undefined, 'card results');
    section.append(
      element('p', 'CHECK-IN COMPLETE', 'eyebrow'),
      element('h1', 'Nice work showing up!'),
      element('p', 'Here’s a starting point for your next practice session.', 'lead'),
    );
    const highlight = element('div', undefined, 'highlight');
    highlight.append(
      element('span', 'START PRACTICING HERE', 'eyebrow'),
      element('h2', weakest.topic),
      element('p', 'A little practice here is a great next step.'),
    );
    section.append(highlight, element('h2', 'Your topics'));
    const list = element('div', undefined, 'result-list');
    for (const result of results) {
      const row = element('div', undefined, 'result-row');
      const info = element('div');
      info.append(element('h3', result.topic), element('p', `${result.correct} of 3 correct`, 'muted'));
      row.append(info, element('span', result.status, 'status'));
      list.append(row);
    }
    section.append(
      list,
      element('p', 'This is a rough guide, not a validated test or a grade. Questions have not yet been reviewed by a teacher.', 'disclaimer'),
      button('Review my answers', reviewScreen, 'button primary'),
      button('Start a new check', start, 'button text-button'),
    );
    show(section);
  }

  function reviewScreen(): void {
    if (!check) throw new Error('There are no answers to review.');
    const section = element('section', undefined, 'card');
    section.append(element('p', 'YOUR ANSWER REVIEW', 'eyebrow'), element('h1', 'Let’s look back.'), element('p', 'Mistakes are part of learning.', 'lead'));
    for (const [index, response] of check.responses.entries()) {
      const item = element('article', undefined, 'review-item');
      item.append(
        element('p', `${index + 1}. ${response.question.topic} · Grade ${response.question.grade}`, 'eyebrow'),
        element('h2', response.question.question),
        element('p', `Your answer: ${response.choice === null ? 'I don’t know yet' : response.question.choices[response.choice]}`),
        element('p', `Correct answer: ${response.question.choices[response.question.answer]}`, response.correct ? 'correct' : 'answer'),
      );
      section.append(item);
    }
    section.append(button('Back to results', resultsScreen, 'button primary'));
    show(section);
  }

  start();
}
