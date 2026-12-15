# The Game

`/game` turns the Academy and the question bank into a company you grow. It is another way into the same material,
not a second course: lessons and questions keep their own progress, and only mission stars are stored.

| Mission | Teaches | Where it lives |
|---|---|---|
| Run the system | System design, scaling, failure handling | `frontend/src/game/sims.ts`, played by `engine.ts` |
| Fix the codebase | SOLID, design patterns, when not to use one | `frontend/src/game/refactors.ts` |
| Lesson drill | Any lesson that has ```` ```quiz ```` blocks | the lesson itself |
| Code it, Boss interview | Coding, design and behavioural questions | slugs in `frontend/src/game/stages.ts` |

## Rules

- **Five stages are the five Academy levels.** Every lesson belongs to one, so a new lesson joins the game by itself.
- **A stage opens** with one star in the previous stage's simulation, or half of its lessons done.
- **Points:** lesson 100, boss interview 80, coding question 60, simulation or refactor star 20, drill star 10.
- **Rank needs real study.** It can run at most 15 percentage points ahead of the share of lessons done (`progress.ts`).
- **The best stars are kept** on the server (`game` module, `GET /api/game`, `PUT /api/game/{mission}`), so phone and laptop match.

## Adding a mission

Add it to `sims.ts` or `refactors.ts`, then run `npm run check:game` in `frontend/`. It plays every simulation: doing nothing
must earn 0 stars and the written solution 3. It also checks that each refactor has one right fix and that every lesson
and question exists. Keep ids stable, because saved stars use them.

The simulations are simplified models. They show which part breaks first and why, not real capacity numbers.
