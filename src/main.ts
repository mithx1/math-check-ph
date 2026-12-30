import questions from './data/questions.json';
import type { Question } from './engine';
import { renderApp } from './ui/app';
import './style.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('The app container is missing.');
renderApp(app, questions as Question[]);
