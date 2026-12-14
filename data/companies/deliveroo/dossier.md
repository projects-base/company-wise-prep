# Deliveroo — interview dossier

Target: **Software Engineer II, backend, Hyderabad** (referral, no interview date yet). Researched 24-25 Nov 2026.
Everything from candidate reports is `claimed`. Much of the Glassdoor text was read from search snippets, so wording can be partial.

## 1. TL;DR

- **Check the board first.** On 24 Nov 2026 Deliveroo's public board had no open SE II in Hyderabad (only Senior, Staff and EM). The nearest open match was DoorDash India "Software Engineer, Backend", Hyderabad (3+ years, posted 23 Nov).
- **Ask which process applies, and whether AI is allowed.** Deliveroo: no AI in live rounds. DoorDash (Mar 2026): a 60-minute coding session where AI use is expected.
- **The loop:** recruiter call, 90-minute HackerRank, then coding, architecture and behavioural, 60 minutes each.
- **Three things repeat everywhere:** the cron-parser take-home with live extensions, the 6-million-burger design, and the HackerRank pair (rate limiter plus paginated REST API).
- **Where people fail (reported):** missing tests and docs in the take-home, unseen coding (authentication manager), and the behavioural round on its own.

## 2. The loop

| Round | What it assesses | Time |
|---|---|---|
| Recruiter prescreen | Background, interest, logistics | 20-45 min |
| HackerRank | 15 MCQs (20 min), then algorithms and REST API coding (70 min); no going back | 90 min |
| Coding | Take-home walkthrough plus live extension, **or** a live HackerRank problem; no AI | 60 min |
| Architecture | Product brief to a design you could hand to a team; no AI | 60 min |
| Behavioural | STAR stories | 60 min |
| Committee, then team match | No interview | - |

- Source for the official steps: [engineers' guide](https://careers.deliveroo.co.uk/interview-guide-for-engineers/) and [backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/) (Feb-Mar 2026).
- The guide gives no split by level or country. Which coding option Hyderabad SE II gets is **not published**; prepare both.
- **Older reports:** Karat as the first step (2022-23), and campus rounds with three DSA problems plus SQL and system design (2024).

## 3. The bar

- No SE II bar is published for India.
- The London SE II posting (Oct 2026) names team goals, monitoring and system health, code review, influence on the roadmap and interviewing.
- Inference: tested, readable, extensible code and a design with failure modes beat clever algorithms.

## 4. Question patterns

- **Take-home and extensions:** [cron parser](#/q/cron-expression-parser-take-home). 75 public candidate repos were found (2018 to Nov 2025); 5 are kept as sightings.
- **HackerRank:** [MCQ topics](#/q/hackerrank-backend-mcq), [rate limiter](#/q/design-rate-limiter), [logger rate limiter](#/q/logger-rate-limiter), [paginated REST API](#/q/paginated-rest-api-top-result).
- **Unseen coding:** [authentication manager](#/q/design-authentication-manager) replaced the take-home for one Nov 2025 candidate and tops the LeetCode tag lists.
- **Design:** [6M burgers](#/q/design-flash-giveaway-free-burgers), then [sudden load](#/q/design-system-for-sudden-load), [vouchers](#/q/design-voucher-application-service), [food delivery](#/q/design-food-delivery-app).
- **Campus DSA (2024):** vertical traversal, invalid parentheses, smallest range, nice subarrays.
- **Not reported:** Java or Spring theory. SQL appears only as a follow-up or in campus rounds.

## 5. Behavioural

Published examples: a [missed deadline](#/q/missed-a-deadline), a [challenge you saw through](#/q/most-challenging-project), a [difference of opinion](#/q/tell-me-about-a-conflict). Also reported: [mentoring juniors](#/q/guiding-junior-developers), [failure](#/q/tell-me-about-a-failure), [cross-functional decisions](#/q/driving-cross-functional-decisions), [impact](#/q/business-impact-you-created).

| What they listen for | Story to choose from the story bank |
|---|---|
| Customer first, operational excellence | A production issue you owned end to end |
| Bias to action, ownership | Something you fixed that was nobody's job |
| Seek disconfirming evidence, best idea wins | A decision where data changed your mind |
| Company > team > self | Help you gave another team |
| Embrace new technology | The LLM or automation work |

## 6. Company-specific angle

- **Language:** interview in Java (the process is language agnostic), and have an honest answer to "are you happy to move to Go?".
- **Scale words:** postings mention 20k+ requests per minute; Kafka, DynamoDB and Redis are core.
- **Merger:** Deliveroo, DoorDash and Wolt are moving to one stack, so a good question is which parts of the Hyderabad roadmap stay on Go and Ruby.

## 6b. What the job postings ask for

- 4 of 4 Hyderabad texts: Go/Ruby/Python/Scala/Rust, PostgreSQL, Redis, DynamoDB, Elasticsearch, scale, testing. **Java 0 of 4.**
- The 2024-25 postings accepted "any language" plus interest in Go. The Oct 2026 Senior posting drops that; the Staff one keeps "a strong desire to learn".

## 6c. Tech stack and frameworks to prepare

| Group | Core | Common |
|---|---|---|
| Frameworks & languages | Go, Ruby/Rails, REST | Python, Scala, Rust |
| Patterns | Service-oriented, event-driven over Kafka | Stream aggregation (mentioned) |
| Tools | AWS, ECS, PostgreSQL, DynamoDB, Redis, Kafka | Elasticsearch, Snowflake, SQS, Terraform, Datadog |

- **Revise:** REST and HTTP clients (REST lessons), PostgreSQL, testing, resilience and system design.
- **Learn:** Go basics, DynamoDB, Kafka, Redis, AWS/ECS.

## 6d. If it turns out to be DoorDash's process

- DoorDash (Mar 2026): one 60-minute AI-assisted session replaces traditional coding; agent mode allowed, starter code in your language. Whether India uses it is unknown.
- DoorDash now has its own company page, dossier and plan (researched 14 Dec 2026): see the DoorDash dossier and the `doordash-2027-02` campaign.
- Its reported rounds are in the bank: food review and voting system design, API aggregator, refund workflow DAG, Dasher payout, and debugging broken services.
- Both plans run side by side. If the referral turns out to use DoorDash's process, shift the Deliveroo time to the DoorDash plan.

## 7. Strategy: how to think, and what they score

Researched 14 Dec 2026. Everything here is `claimed`. "My read" marks Claude's inference, not a source.

### The one-line mindset

- **Deliveroo hires the engineer who writes a small, tested, extensible solution and talks through the trade-offs.** That beats the one who finds a clever trick.
- **Reported rejections are about missing tests, unstated decisions and too little detail.** Algorithm difficulty is not the pattern (my read of 3-5 reports, below).

### Official tips: what Deliveroo itself says

All tips are paraphrased from Deliveroo's own pages, fetched 14 Dec 2026:
- [backend interview guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/) (Feb-Mar 2026)
- [engineers' guide](https://careers.deliveroo.co.uk/interview-guide-for-engineers/) (Feb-Mar 2026)
- [how we interview](https://deliveroo.engineering/2017/11/23/engineering-interviews.html) (Nov 2017)
- [architecture interview prep](https://deliveroo.engineering/2022/01/14/preparing-for-the-deliveroo-architecture-interview.html) (Jan 2022)

- **The whole process**
  - It's a two-way street. Bring real questions about the team.
  - A hiring committee decides on all the signals together, not one interviewer alone.
- **HackerRank**
  - Practise in the HackerRank environment beforehand. Knowing the tool is a big part of success.
  - You can't go back to a finished section.
- **Take-home**
  - Meet every requirement.
  - Test the happy and the sad paths.
  - Return it at least 48 hours before the interview.
  - Don't use AI: AI-generated submissions are rejected.
  - Trade-offs are fine. They become discussion points.
- **Review and extension**
  - Expect to walk through your thinking and the alternatives, then extend your code live.
  - You aren't expected to finish every extension, so watch the time.
  - Being asked to change your code is not a failure, and asking for help is welcome.
- **Architecture**
  - The goal is a design you could hand to a team.
  - There are no trick questions.
  - Give the overview first, and ask before you go deep.
  - Iterate from a minimal design, and use technology you know from production.
- **Behavioural**
  - Use STAR.
  - Answer the question that was asked.
  - Use real examples of teamwork, delivery and creative thinking.

### Recruiter screen (20-45 min)

- **What it is:** an informal chat to explain the role and answer your questions. No scoring is published ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **How to think:** treat it as "a two-way street" ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026). Bring questions about the team's priorities and the Hyderabad roadmap.
- **Ask:** which process applies (Deliveroo or DoorDash), the AI rule, the take-home deadline, and the level.

### HackerRank (90 min, auto-graded)

- **What it is:** 15 MCQs in 20 minutes, then 70 minutes of algorithms and a REST API problem. You cannot go back after a section ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **What scores:** hidden test cases, so correctness and speed. One TreeMap solution timed out on large inputs ([LeetCode](https://leetcode.com/discuss/interview-experience/7082718), 2025, snippet).
- **How to think:**
  - Practise inside HackerRank itself. Deliveroo says "a significant percentage of your success" depends on knowing the environment ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
  - Read the limits first and pick the complexity before you code.
  - Leave the MCQs you're unsure of and move on. The clock matters more than one question.

### Take-home (cron parser): the official four dimensions

Deliveroo's guide scores the take-home on four things ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026):

| Dimension | What they want | What it means for your cron parser |
|---|---|---|
| **Coding** | Use your language and framework well | Idiomatic Java 21: records, small classes, one parser per field type |
| **Problem-solving** | Finish the main task, even if it isn't optimal, and say so | Every required field works before any extras |
| **Communication** | Ask, and explain your reasoning | Short notes in the README on decisions and what you left out (my read) |
| **Testing** | Show happy and sad paths | Tests for each field, for errors and for the output format, with no real I/O |

- **Hard rules:**
  - "All AI-generated submissions will be rejected" ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
  - Send it back **at least 48 hours** before the interview ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **Design it to be extended.** Candidates advise this because the next round extends it live ([LeetCode](https://leetcode.com/discuss/interview-experience/7082718), 2025, snippet).
- **The README is my read, not theirs.** The guide names tests, not a README. Keep it short: how to run it, the decisions you made, and what you skipped.

### Take-home review and extension (10-15 min walkthrough, then 25-30 min live)

- **What they score:** how you reached the solution and "how resilient and robust your code is". Two engineers each write feedback on their own ([2017 blog](https://deliveroo.engineering/2017/11/23/engineering-interviews.html), Nov 2017).
- **Where people get cut:** interviewers interrupt and push, and memorised answers backfire ([LeetCode](https://leetcode.com/discuss/interview-experience/7082718), 2025, snippet).
- **How to think:**
  - **Walkthrough:** give the shape in one minute (input, field parsers, output), one decision and its alternative, then one thing you'd improve.
  - **Extension:** say where the change goes *before* typing. Add a test first, then the code, then run everything.
  - **Interruptions are hints, not attacks.** Stop, answer, and follow their direction.
  - Being asked to change your code "should not be considered a failure", and asking for help is encouraged ([2017 blog](https://deliveroo.engineering/2017/11/23/engineering-interviews.html), Nov 2017).
- **Likely extensions:** wrap-around ranges, the year field, day and month names, and the next N run times ([LeetCode](https://leetcode.com/discuss/interview-experience/7082718), 2025, snippet).

### Architecture (about 60 min, about 45 of them designing)

- **What it is:** a product brief in, "a design you could hand off to an engineering team" out. No trick questions and no AI ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **Scored well** ([architecture prep post](https://deliveroo.engineering/2022/01/14/preparing-for-the-deliveroo-architecture-interview.html), Jan 2022):
  - name several options and their trade-offs before you choose;
  - use technology you have run in production;
  - start with a minimal working system, then iterate;
  - start at low scale and adapt;
  - treat interruptions as cues for where to go deeper.
- **Scored badly** (same post): hunting for one trick technology, diving deep too early, aiming for a perfect design up front, using tech you don't know, skipping trade-offs, and treating scale as an afterthought.
- **How to think:** clarify, estimate, then the core components end to end. Then **ask** "where would you like me to go deeper?", because "we can't cover everything" ([architecture prep post](https://deliveroo.engineering/2022/01/14/preparing-for-the-deliveroo-architecture-interview.html), Jan 2022).
- **Your edge:** use Postgres, Redis, queues and the Spring patterns you have run in production. Don't name Go or Kafka features you haven't used.

### Behavioural

- **What they score:** communication, problem-solving, flexibility and a can-do attitude, growth mindset, organisation, self-development and decision-making ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **Their own sample prompts:** a missed deadline (root cause, why the decision seemed reasonable, what changed), a challenge completed, and a disagreement (the data you used, how it was resolved, the effect on the relationship) ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **How to think:** use STAR, and **answer the question asked**. Don't recite a prepared story that only half fits ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
- **Values to show:**
  - The guide's six include "Obsess about operational excellence" and "Be curious and intellectually honest" ([backend guide](https://careers.deliveroo.co.uk/our-interview-guide-backend-engineering/), Feb-Mar 2026).
  - DoorDash, Deliveroo and Wolt now share 14 Global Operating Principles, such as "1% better every day" and "debate and commit" ([Deliveroo values page](https://careers.deliveroo.co.uk/our-values/); [DoorDash Mission & Values](https://careersatdoordash.com/mission-and-values/), read 14 Dec 2026). The guide's six values may predate the merger, so prepare for both.
  - The engineering principles include "favour simple and incremental", "learn from your mistakes" and "build to last" ([engineering page](https://careers.deliveroo.co.uk/software-engineering-at-deliveroo/), Dec 2026).
  - Prepare one story each for ownership of an incident, a mistake you learned from, and a disagreement you committed to.

### Why people were rejected (candidate reports, all snippets)

- Unit tests not finished in live coding, and tests that made real network calls instead of mocking ([Taro](https://www.jointaro.com/interviews/companies/deliveroo/experiences/senior-ios-engineer-london-united-kingdom-april-1-2025-no-offer-negative-2614e197/), Apr 2025).
- No stated architectural decisions, testability or caching, even where the brief didn't ask for them ([Glassdoor](https://www.glassdoor.co.uk/Interview/Deliveroo-Interview-E1053365-RVW89752075.htm), 2025).
- Too little detail, even though the brief said not to overcomplicate (Glassdoor, 2025).
- **Lesson (my read):** state your decisions out loud, test without the network, and show depth where the interviewer points.

### SE II versus Senior

- An Engineer II owns pieces of work that affect the team's goals. A Senior's work affects several teams and includes interviewing and mentoring (Deliveroo postings, 2025-26, snippet).
- **How to pitch yourself:** lead with ownership of a feature end to end, then one example of influence beyond your team.

### Timeline

- **Now:** ask the referrer for the job link or ID, the board, the process and the AI rule.
- **Before HackerRank:** the MCQ sheet, the rate limiter and the paginated API from a blank editor, and one timed 90-minute mock in HackerRank's own editor.
- **Before the loop:**
  - Write your own cron parser, scored against the four dimensions above.
  - Do two extension drills with someone interrupting you.
  - Do two blank-page designs, using the good-and-bad list above.
  - Say six behavioural stories aloud.
- **Last day:** re-read your code and the decisions you made, redraw the burger design, and sleep.

## 8. Sources

Harvest log (24 Nov 2026): official guides, careers site, the Greenhouse API for both boards, SEC filings and the engineering blog; Glassdoor and mirrors, Blind, interviewexperiences.in, GeeksforGeeks, LeetCode posts, the LeetCode company tag list, FleetCode and GitHub.

- **Nothing found:** AmbitionBox, Naukri, Indeed, Levels.fyi, Reddit (blocked), Quora, YouTube.
- **Partial:** Glassdoor, Blind and LeetCode pages refused fetches, so wording came from search snippets and about a third of the job-board months are estimates (marked in the sighting's round).
- **Dropped:** 11 items too vague or off-stack (iOS, ML, analytics, unnamed problems) and 70 of 75 GitHub repos.
- **No 2026 Hyderabad SE II interview report was found.**
