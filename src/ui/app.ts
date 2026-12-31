import explanations from '../data/explanations.json';
import {
  answerQuestion, getResults, shuffle, startCheck, TOTAL_QUESTIONS, weakestTopic,
} from '../engine';
import type { Check, Grade, Question, Topic } from '../engine';
import { translations } from './text';
import type { Language } from './text';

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
  let language: Language = 'en';
  let redraw: () => void = start;
  let practice: { topic: Topic; questions: Question[]; index: number; choice: number | null | undefined } | null = null;
  const text = () => translations[language];
  const header = element('header', undefined, 'site-header');
  const brand = element('div', undefined, 'brand');
  brand.append(element('span', '+', 'brand-mark'), element('span', 'Math Check PH'));
  const headerNote = element('span', undefined, 'header-note');
  const languageLabel = element('label', undefined, 'language-label');
  const languageText = element('span');
  const languageSelect = element('select');
  for (const [value, name] of [['en', 'English'], ['fil', 'Filipino']] as const) {
    const option = element('option', name);
    option.value = value;
    languageSelect.append(option);
  }
  languageLabel.append(languageText, languageSelect);
  header.append(brand, headerNote, languageLabel);
  const main = element('main');
  main.id = 'main';
  main.tabIndex = -1;
  const footer = element('footer');
  root.replaceChildren(header, main, footer);

  function updateLanguage(): void {
    document.documentElement.lang = language;
    languageText.textContent = text().language;
    headerNote.textContent = text().headerNote;
    footer.textContent = text().footer;
  }
  languageSelect.addEventListener('change', () => {
    language = languageSelect.value === 'fil' ? 'fil' : 'en';
    updateLanguage();
    redraw();
  });
  updateLanguage();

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

  function topicName(topic: Topic): string {
    const names: Record<Topic, string> = {
      Numbers: text().numbers,
      Algebra: text().algebra,
      'Measurement and geometry': text().geometry,
      'Data and probability': text().data,
    };
    return names[topic];
  }

  function statusName(status: string): string {
    if (status === 'Ready') return text().ready;
    if (status === 'Almost') return text().almost;
    if (status === 'Practice this') return text().practiceStatus;
    throw new Error(`Unknown result status: ${status}`);
  }

  function questionText(question: Question): HTMLHeadingElement {
    const heading = element('h1', question.question);
    heading.lang = 'en';
    return heading;
  }

  function explanation(question: Question): HTMLElement {
    const content = element('div', undefined, 'explanation');
    const detail = explanations[question.id as keyof typeof explanations];
    if (!detail) throw new Error(`No explanation is available for ${question.id}.`);
    const steps = element('p', detail);
    steps.lang = 'en';
    content.append(element('h3', text().explanation), steps);
    return content;
  }

  function start(): void {
    redraw = start;
    const section = element('section', undefined, 'card intro');
    section.append(
      element('p', text().eyebrow, 'eyebrow'),
      element('h1', text().introTitle),
      element('p', text().introLead, 'lead'),
    );
    const facts = element('div', undefined, 'facts');
    facts.append(
      element('span', text().questions),
      element('span', text().grades),
      element('span', text().noSignIn),
    );
    section.append(facts, element('h2', text().gradeQuestion), element('p', text().gradePrompt, 'muted'));
    const choices = element('div', undefined, 'grade-grid');
    for (const grade of [6, 7, 8] as const) {
      choices.append(button(`${text().grade} ${grade}`, () => begin(grade), 'button grade-button'));
    }
    choices.append(button(text().unsure, () => begin(7), 'button grade-button'));
    section.append(choices, element('p', text().privacy, 'privacy'));
    if (language === 'fil') section.append(element('p', text().englishContent, 'muted'));
    show(section);
  }

  function begin(grade: Grade): void {
    check = startCheck(grade, bank);
    questionScreen();
  }

  function questionScreen(): void {
    if (!check?.currentQuestion) throw new Error('There is no question to display.');
    redraw = questionScreen;
    const question = check.currentQuestion;
    const section = element('section', undefined, 'card question-card');
    const meta = element('div', undefined, 'question-meta');
    meta.append(
      element('span', `${text().question} ${check.responses.length + 1} ${text().of} ${TOTAL_QUESTIONS}`, 'eyebrow'),
      element('span', topicName(question.topic), 'topic-tag'),
    );
    const progress = element('progress');
    progress.max = TOTAL_QUESTIONS;
    progress.value = check.responses.length;
    progress.setAttribute('aria-label', `${text().completed} ${check.responses.length} ${text().of} ${TOTAL_QUESTIONS}`);
    section.append(meta, progress, questionText(question), element('p', text().choose, 'muted'));
    const options = element('div', undefined, 'options');
    for (const index of shuffle(question.choices.map((_, index) => index))) {
      const choice = button(question.choices[index], () => submit(index), 'button option');
      choice.lang = 'en';
      options.append(choice);
    }
    options.append(button(text().unknown, () => submit(null), 'button option unknown'));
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
    redraw = resultsScreen;
    const results = getResults(check);
    const weakest = weakestTopic(results);
    const section = element('section', undefined, 'card results');
    section.append(
      element('p', text().complete, 'eyebrow'),
      element('h1', text().niceWork),
      element('p', text().resultsLead, 'lead'),
    );
    const highlight = element('div', undefined, 'highlight');
    highlight.append(
      element('span', text().startPracticing, 'eyebrow'),
      element('h2', topicName(weakest.topic)),
      element('p', text().practiceLead),
      button(text().practiceTopic, () => beginPractice(weakest.topic), 'button practice-button'),
    );
    section.append(highlight, element('h2', text().yourTopics));
    const list = element('div', undefined, 'result-list');
    for (const result of results) {
      const row = element('div', undefined, 'result-row');
      const info = element('div');
      info.append(element('h3', topicName(result.topic)), element('p', `${result.correct} / 3 ${text().correctCount}`, 'muted'));
      const actions = element('div', undefined, 'result-actions');
      const practiceButton = button(text().practice, () => beginPractice(result.topic), 'button practice-button');
      practiceButton.setAttribute('aria-label', `${text().practice}: ${topicName(result.topic)}`);
      actions.append(element('span', statusName(result.status), 'status'), practiceButton);
      row.append(info, actions);
      list.append(row);
    }
    section.append(
      list,
      element('p', text().disclaimer, 'disclaimer'),
      button(text().review, reviewScreen, 'button primary'),
      button(text().print, () => window.print(), 'button text-button'),
      button(text().newCheck, start, 'button text-button'),
    );
    show(section);
  }

  function reviewScreen(): void {
    if (!check) throw new Error('There are no answers to review.');
    redraw = reviewScreen;
    const section = element('section', undefined, 'card');
    section.append(element('p', text().answerReview, 'eyebrow'), element('h1', text().lookBack), element('p', text().mistakes, 'lead'));
    for (const [index, response] of check.responses.entries()) {
      const item = element('article', undefined, 'review-item');
      const heading = element('h2', response.question.question);
      heading.lang = 'en';
      item.append(
        element('p', `${index + 1}. ${topicName(response.question.topic)} · ${text().grade} ${response.question.grade}`, 'eyebrow'),
        heading,
        element('p', `${text().yourAnswer}: ${response.choice === null ? text().unknown : response.question.choices[response.choice]}`),
        element('p', `${text().correctAnswer}: ${response.question.choices[response.question.answer]}`, response.correct ? 'correct' : 'answer'),
        explanation(response.question),
      );
      section.append(item);
    }
    section.append(button(text().backResults, resultsScreen, 'button primary'));
    show(section);
  }

  function beginPractice(topic: Topic): void {
    if (!check) throw new Error('Finish a check before practicing.');
    const questions = shuffle(bank.filter((question) => question.topic === topic && question.grade === check?.startingGrade));
    if (questions.length === 0) throw new Error('There are no practice questions for this topic and grade.');
    practice = { topic, questions, index: 0, choice: undefined };
    practiceScreen();
  }

  function practiceScreen(): void {
    if (!practice) throw new Error('Start practice before displaying a question.');
    redraw = practiceScreen;
    const current = practice;
    const question = current.questions[current.index];
    if (!question) throw new Error('There is no practice question to display.');
    const section = element('section', undefined, 'card');
    section.append(
      element('p', text().practiceHeading, 'eyebrow'),
      element('p', `${topicName(current.topic)} · ${text().grade} ${question.grade} · ${text().question} ${current.index + 1} ${text().of} ${current.questions.length}`, 'muted'),
      questionText(question),
    );
    if (current.choice === undefined) {
      section.append(element('p', text().practiceIntro, 'muted'), element('p', text().choose, 'muted'));
      const options = element('div', undefined, 'options');
      for (const index of shuffle(question.choices.map((_, index) => index))) {
        const choice = button(question.choices[index], () => { current.choice = index; practiceScreen(); }, 'button option');
        choice.lang = 'en';
        options.append(choice);
      }
      options.append(button(text().unknown, () => { current.choice = null; practiceScreen(); }, 'button option unknown'));
      section.append(options);
    } else {
      const feedback = current.choice === null ? text().skippedFeedback
        : current.choice === question.answer ? text().correctFeedback : text().incorrectFeedback;
      section.append(
        element('p', feedback, 'correct'),
        element('p', `${text().yourAnswer}: ${current.choice === null ? text().unknown : question.choices[current.choice]}`),
        element('p', `${text().correctAnswer}: ${question.choices[question.answer]}`, 'answer'),
        explanation(question),
        button(current.index + 1 === current.questions.length ? text().finish : text().next, () => {
          current.index++;
          current.choice = undefined;
          if (current.index === current.questions.length) practiceFinished();
          else practiceScreen();
        }, 'button primary'),
      );
    }
    section.append(button(text().backResults, resultsScreen, 'button text-button'));
    show(section);
  }

  function practiceFinished(): void {
    if (!practice) throw new Error('There is no practice session.');
    redraw = practiceFinished;
    const topic = practice.topic;
    const section = element('section', undefined, 'card');
    section.append(
      element('p', text().practiceHeading, 'eyebrow'),
      element('h1', text().practiceFinished),
      element('p', text().practiceFinishedLead, 'lead'),
      button(text().tryAgain, () => beginPractice(topic), 'button primary'),
      button(text().backResults, resultsScreen, 'button text-button'),
    );
    show(section);
  }

  start();
}
