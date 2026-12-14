**Short answer:** I treat AI output as a pull request from a fast junior: useful, never trusted until verified by tests, a diff read-through and the same standards as hand-written code. I pick tools and models by task fit and can explain the trade-off. [Add one real example from your own work.]

## What they are checking

- Do you stay accountable for what ships, even when an AI wrote it?
- Do you have a repeatable validation habit, not just "I read it"?
- Do you pick tools for reasons (cost, latency, context size, privacy) and know their limits?
- Have you gone past chat use: skills, agents, prompts that others reuse?

## Structure

Answer the four parts of the prompt in order, about 30 seconds each:

- **Tool and model:** what you use, what for, and why this one over others (task fit, context window, speed, cost, data policy).
- **Validation:** your checklist, with one story where it caught a problem.
- **Skills or agents:** what you built, who uses it, what it saved.
- **Production optimisation:** what you would optimise for (reliability first, then cost and latency) and how you would measure it.

## Template

"I use [tool] with [model] for [tasks], because [reason: for example, it handles large context and follows instructions well]. For quick edits I use a faster model, and for design or hard debugging a stronger one.

I validate in layers. First I make the tool state its plan, then I read the whole diff as if a colleague wrote it.

Then I run the tests, and I add a test for the behaviour it was supposed to change.

I also check what it often misses: nulls, empty input, concurrency, error paths, and security such as injection or secrets in logs.

[Story: a time the AI output looked right but failed on X, and how you caught it.]

Anything touching [money, PHI, or production data] gets extra review, and I never paste sensitive data into a tool that my company has not approved.

At work I wrote [a skill, agent, prompt template or review checklist] that [what it does], and it [result, with a real number if you have one]. [Only say this if true. Otherwise say what you would build and why.]

For production I would optimise for correctness and observability first: evals on a fixed test set, logging of prompts and outputs without sensitive data, timeouts, retries and fallbacks. Then cost and latency, using a smaller model for easy cases and caching."

## Mistakes to avoid

- Saying "I just trust it" or "I rewrite everything": both show a weak process.
- Naming a tool without a reason for choosing it.
- Claiming an agent or skill you did not build. Say what you did and what you only observed.
- Forgetting security and privacy: what data may go to which tool.
- No example. A single concrete catch beats a long list of principles.

Related Academy lesson: [G6 · Evals and safety](../academy/lessons/G6.md).
