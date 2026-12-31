# Math Check PH

A short math check-in for students in Grades 6–8 in the Philippines. It suggests a topic to practice, but **is not a validated assessment or a grade**. All 36 original questions and their explanations are drafts, unreviewed and not yet matched to DepEd MATATAG competencies. A teacher must check them before a pilot.

The app runs in the browser without sign-in, a server, or saved answers. Leaving or refreshing the page clears the current check. Because this site is public, anyone can see its questions and answers. It is a proof of concept, not a secure test.

After a check-in, learners can review draft step-by-step explanations, practice any topic at their starting grade without changing their results, and print or save the results using the browser's print dialog. Practice reuses the question bank. The interface can be switched between English and Filipino; questions, answer choices, and explanations remain in English. A printed or saved copy is kept wherever the user chooses.

## Run on your computer

Install Node.js 24 and npm. In this folder, run:

```sh
npm ci
npm run dev
```

Open the address printed in the terminal. Stop the app with Ctrl+C.

## Check the project

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

The tests check the question bank, all answer keys, and the adaptive rules. Answers still need teacher review for clarity, suitability, and curriculum alignment.

## Publish on GitHub Pages

1. Create a **public** GitHub repository called `math-check-ph`, with `main` as its default branch.
2. Upload this project, including `package-lock.json`, to that repository and push to `main`.
3. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
4. On future pushes to `main`, the workflow checks the project and, if all checks pass, publishes it. Check the **Actions** tab for progress or errors. Pull requests run checks without publishing.
5. The usual address is `https://YOUR-USERNAME.github.io/math-check-ph/`. GitHub displays the actual address in Settings > Pages.

The project is configured for the `/math-check-ph/` path; a different repository name requires updating `base` in `vite.config.js`.

## How results work

Each topic has three questions. The first is at the chosen grade (Grade 7 if unsure); after each answer the next grade goes up for a correct answer or down otherwise, within Grades 6–8. Questions do not repeat.

- **Ready:** at least two correct, including one at or above the starting grade.
- **Almost:** at least one correct, but not Ready.
- **Practice this:** none correct.

The suggested topic has the fewest correct answers. Ties go to the topic with the lower highest correct grade, then the topic shown first in the check.

## Questions and privacy

Each question has an empty `competency` field for a teacher to fill in and a `reviewed` field that must remain `false` until a teacher checks it. No student information should be committed to this public project. Before collecting any data in a later phase, plan consent and compliance with the Data Privacy Act of 2012 (RA 10173).

## Rights

The code and question content are all rights reserved. See `LICENSE`.
