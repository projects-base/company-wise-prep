# DoorDash — interview dossier

Target: **Software Engineer, Backend, Hyderabad** (3+ years, posted Nov 2026). Researched 14 Dec 2026.
Everything here is `claimed`: the AI-assisted-round blog was read through a mirror and search snippets, and no Hyderabad interview report was found.

## 1. TL;DR

- **AI-assisted 60-minute session replaces the traditional coding rounds** ([daily.dev mirror of DoorDash's post](https://daily.dev/posts/why-doordash-is-rebuilding-its-engineering-interviews-around-ai-7molfavfy), Mar 2026).
  - Bring your own machine, IDE and AI tools (Cursor, Claude Code, Codex).
  - You get a realistic task and are judged on how you work, not only on the output.
- **Debugging round.**
  - You get a small unfamiliar codebase with broken behaviour and failing tests.
  - Reported: a round-robin router, a Dasher assignment service, a map-based bug bash ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-four-round-virtual-onsite-rejected-in-three-days), Jul 2026).
- **System design and domain round.**
  - The most reported prompt is a food review, voting and reward system.
  - One India SDE-2 candidate (3.5 years) was rejected after a table-count follow-up, though the design went well ([report](https://interviewexperiences.in/experience/doordash/doordash-interview-experience-rejected), May 2026).
- **Hiring manager and values round.**
  - Project deep dive, conflict, failure, incident and "how do AI tools help you?" ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-five-onsite-rounds-including-a-live-ai-coding-challenge), Sep 2026).
- **India postings say AI is the default way of working** ([SE Backend, Hyderabad](https://job-boards.greenhouse.io/doordashindia/jobs/8411698), Dec 2026).
  - Over-prepare the AI workflow: plan, verify, test, narrate.

## 2. The loop

| Round | What it assesses | Time |
|---|---|---|
| Recruiter screen | Background, logistics ([Exponent](https://www.tryexponent.com/guides/doordash-software-engineer-interview), Dec 2026) | about 30 min |
| Technical screen (older) | Shared-platform coding; may now be replaced ([Exponent](https://tryexponent.com/blog/doordash-interview-process), Dec 2026) | about 60 min |
| AI-assisted working session | Unfamiliar codebase, trade-offs, ambiguity, checking AI output, explaining ([daily.dev](https://daily.dev/posts/why-doordash-is-rebuilding-its-engineering-interviews-around-ai-7molfavfy), Mar 2026) | 60 min |
| Debugging | Find and fix bugs, make tests pass, sometimes optimise | not stated |
| System design and domain | A product-shaped design with follow-ups | not stated |
| Hiring manager and values | Project deep dive, values stories, AI use | not stated |

- **Mix by level:** the virtual onsite varies by team, so confirm the format with the recruiter ([DesignGurus](https://www.designgurus.io/answers/detail/what-is-the-doordash-interview-process-like-round-by-round), Dec 2026).
- **Reported four-round onsite with an AI round:** debugging, food review design, AI coding with a DAG, behavioural ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-four-round-onsite-with-an-ai-assisted-coding-round), Aug 2026).
- **Scope is kept small** enough to finish meaningfully in the hour, and expectations are set in advance.

## 3. The bar

- No bar is published for India.
- The posting asks for ownership, bias for action, pragmatic speed against quality, product sense, SOA and unit testing ([posting](https://job-boards.greenhouse.io/doordashindia/jobs/8411698), Dec 2026).
- Inference: a working, tested solution in an hour, explained out loud, with AI output checked rather than trusted.

## 4. Question patterns

138 questions in the bank carry a DoorDash sighting. About 100 are LeetCode tag-list items (generic prompts), so the patterns below come from the reported interviews.

- **AI Code Craft (live, AI allowed):**
  - [Order-refund workflow DAG engine](#/q/order-refund-workflow-dag-engine)
  - [Dasher payout service](#/q/dasher-payout-service)
  - [Resilient API aggregator](#/q/resilient-api-aggregator)
  - [Live Dasher tracking over SSE](#/q/ai-live-dasher-tracking-sse)
  - [Restaurant onboarding, five all-or-nothing calls](#/q/ai-restaurant-onboarding-class)
- **Debugging:**
  - [Round-robin router](#/q/debug-round-robin-router)
  - [Dasher assignment service](#/q/debug-dasher-assignment-service)
  - [Failing tests in a small codebase](#/q/debug-failing-tests-small-codebase)
  - [Map-based bug bash](#/q/bug-bash-map-based-codebase)
  - [Debug then optimise](#/q/debug-code-with-optimizations)
- **System design:**
  - [Review, voting and reward system](#/q/design-review-system)
  - [Donation platform](#/q/design-donations-platform)
  - [Job scheduler](#/q/design-job-scheduler)
  - [Ads click aggregator](#/q/design-ads-click-aggregator)
  - [Idempotent API](#/q/design-idempotent-api)
  - [Real-time Dasher tracking](#/q/design-dasher-realtime-tracking)
- **Coding that recurs:**
  - [Closest DashMart in a grid](#/q/closest-dashmart-in-grid)
  - [Course Schedule II](#/q/course-schedule-ii)
  - [LRU cache](#/q/lru-cache)
  - [Number of islands](#/q/number-of-islands)
  - [Binary tree maximum path sum](#/q/binary-tree-maximum-path-sum)
  - [Maximum profit in job scheduling](#/q/maximum-profit-in-job-scheduling)
  - [Consistent hashing](#/q/implement-consistent-hashing)
- **Thin evidence:** the LeetCode tag lists (Oct 2026) give titles with no per-problem story, and two 2026-12 GitHub aggregator repos are low-trust.
- **Not reported:** Java or Spring theory questions.

## 5. Behavioural

DoorDash's values: be an owner, dream big and start small, choose optimism and have a plan, customer-obsessed ([values page](https://careers.doordash.com/?p=13), Dec 2026, snippets only). "Get 1% better every day" appears only on a [third-party page](https://www.comparably.com/companies/doordash/mission).

Reported questions: [conflict](#/q/tell-me-about-a-conflict), [challenging project](#/q/most-challenging-project), [AI tools](#/q/how-you-use-ai-tools), [failure](#/q/tell-me-about-a-failure), [production incident](#/q/production-incident-story), [why DoorDash](#/q/why-doordash), [ownership beyond your role](#/q/ownership-beyond-your-role), [a 1% improvement](#/q/one-percent-better-improvement), [validating AI output](#/q/how-you-validate-ai-output).

| What they listen for | Story to choose from the story bank |
|---|---|
| Be an owner | Something you fixed that was nobody's job |
| Dream big, start small | A feature you shipped as a thin slice first |
| Choose optimism, have a plan | A production issue you owned, with the recovery plan |
| Customer-obsessed | A decision where the user outcome beat the easy path |
| 1% better | A small repeated improvement with a number |
| AI use | The Claude Code or Copilot workflow, and one time AI was wrong |

## 6. Company-specific angle

- **AI is the format.** Narrate the plan, ask clarifying questions, prompt in small steps, read every diff and run the tests before you say done.
- **Marketplace domain.** Dashers, merchants, orders, refunds, payouts and ratings are the nouns of every prompt.
- **Failure is the theme.** Partial failure, idempotency, retries and all-or-nothing calls recur in code craft and design.
- **Stack signals.** The blog shows Kotlin services, gRPC, Kafka, CockroachDB and Redis (2020-2024), while Hyderabad postings stay language-agnostic.

### How this loop differs from Deliveroo's

You are preparing both, and the rules point in opposite directions ([Deliveroo dossier](data/companies/deliveroo/dossier.md)).

| | DoorDash | Deliveroo |
|---|---|---|
| AI in coding | Expected; your own tools (Mar 2026) | Banned in live rounds; AI-written take-homes rejected |
| Coding format | 60-minute AI session on a realistic task, plus debugging | HackerRank, then take-home extension or live problem |
| Practice for | Reviewing and verifying AI output | Writing it yourself from a blank editor |
| Design | Review system, scheduler, payouts | 6 million burgers in 10 minutes |
| Language | Any, Java fine | Any, but the job is Go and Ruby |

- **Shared prep:** rate limiting, paginated REST, idempotency, tests, design with failure modes and behavioural stories.
- **Do not mix the habits.** Practise with AI for DoorDash and with AI off for Deliveroo, and put the Deliveroo take-home through no AI at all.
- **Ownership caution:** DoorDash owns Deliveroo (Oct 2025), so confirm which company's process applies to each referral.

## 6b. What the job postings ask for

Counted over 10 postings (4 India backend, 1 India data, 4 US and Brazil, 1 Air), accessed 14 Dec 2026. Posting bullets are requirements, never interview questions.

- **AI coding tools** 9 of 10, **scalability** 9, **SQL** 7.
- **SOA, REST, unit testing, architecture design** 6 each; **Postgres, Redis, NoSQL** 6 each.
- **Elasticsearch** 5, **RabbitMQ** 5, **gRPC** 3.
- **Java** 2 (Pune only), Go 3, Python 3.
- **Implied prep beyond DSA:** AI workflow, SOA and API design, database fundamentals, and clear communication across time zones.
- **Postings ([Hyderabad SE Backend](https://job-boards.greenhouse.io/doordashindia/jobs/8411698), [Senior](https://job-boards.greenhouse.io/doordashindia/jobs/8146493)):** identical bullets apart from 3+ versus 5+ years.

## 6c. Tech stack and frameworks to prepare

| Group | Core | Common |
|---|---|---|
| Frameworks & languages | Java (Pune), REST APIs | Go, Python, Kotlin, gRPC |
| Patterns | Microservices / SOA, AI-assisted development | Event-driven (Kafka, Cadence) |
| Tools | PostgreSQL, Redis, Elasticsearch, RabbitMQ | Kafka, CockroachDB, Cassandra, AWS, Kubernetes |

Mentioned only: Flink, Spark, Iceberg, Airflow, cell-based architecture, service mesh.

**Revise** (you have it; in order of importance):

- **AI-assisted coding workflow** — two timed sessions, plan, review diffs, test, narrate. Academy: H2, H3.
- **REST API design and SOA** — aggregator with partial failure and idempotency keys. Academy: W2, W3, S8.
- **PostgreSQL and SQL** — indexes, isolation, counting queries. Academy: Q5, Q6, Q7.
- **Testing and debugging** — fix a seeded bug with failing tests. Academy: D12, H3.
- **System design and workflow engines** — review system, scheduler, DAG. Academy: F3, F7, H4, I13.
- **Resilience patterns** — timeouts, retries, circuit breaker. Academy: I3.
- **Collections and concurrency** — O(1) random pick and remove, thread-safe round robin. Academy: J6, B3, B7.
- **Behavioural stories** — six STAR stories. Academy: H6.

**Learn** (basic or none in your profile):

- **Redis** — counters, TTL, caching, data loss. Academy: I2.
- **Elasticsearch** — inverted index, match and filter, shards. Academy: Q11.
- **RabbitMQ and Kafka** — queues vs logs, acks, redelivery. Academy: I1 (no RabbitMQ lesson exists).
- **gRPC** — one proto, one call from Spring. Academy: W6, W3.
- **AWS and Kubernetes basics** — one page. Academy: I8, I4.

## 7. Strategy: how to think, and what they score

Researched 14 Dec 2026. Everything here is `claimed`. "My read" marks Claude's inference, and "(coaching site)" marks a prep site, not DoorDash.

### The one-line mindset

- **DoorDash hires the engineer who stays in control of the AI.** That means a plan first, small steps, and every output verified and explained.
- **Coding is a bar, not the decider.** After it, design depth and project depth matter most ([Blind](https://www.teamblind.com/post/doordash-interview-expectations-wnozznf0), Aug 2021). In seven 2025-26 rejection reports, design depth was the problem in 5, debugging in 4, the AI-round process in 3 and the hiring-manager round in 3 (doordash-signals research, Dec 2026).

### Official tips: what DoorDash itself says

Read directly on DoorDash's careers site on 14 Dec 2026. The tips are paraphrased.

**The AI-assisted session** ([Why DoorDash is rebuilding its engineering interviews around AI](https://careersatdoordash.com/blog/doordash-is-rebuilding-its-engineering-interviews-around-ai/), 19 Mar 2026)

- **The format:**
  - 60 minutes on your own machine and IDE. They give you starter code in your language and a realistic task.
  - Example tasks: extend an order dispatch system, build a smart menu composer, or automate support-request resolution.
- **Tools:**
  - Use an editor-integrated AI assistant, because they want to see the full loop: edit, run, debug, iterate.
  - Every feature is allowed, including agent mode and one-shotting. Free tiers of Cursor, Claude Code or Codex are enough.
- **The five things they score:**
  - how you get oriented;
  - how you use AI **and verify its output**;
  - how you debug;
  - how you manage scope;
  - how you communicate trade-offs.
- **Finishing every task matters less than a tight loop and good judgement, though velocity does matter.**
- **The skills they want:**
  - get unblocked in an unfamiliar codebase;
  - make pragmatic trade-offs with merchants, Dashers and consumers in mind;
  - turn ambiguity into a step-by-step plan;
  - validate with rigour: a minimal repro, read the logs, targeted checks, never blind trust in the AI;
  - narrate *why* as you work.
- **"Explain what success looks like" to the AI.** The post's point is that an agent can't succeed unless you define success for it.
- **Lessons from their pilots:**
  - Tasks are now small and focused, because exploring a large codebase ate 15-20 minutes.
  - Candidates get a guide in advance. Arrive with a **working setup**.
  - Interviewers are trained to judge workflow, not only output.

**AI rules for every other round** ([Our stance on AI and Interviewing](https://careersatdoordash.com/blog/doordash-stance-ai-interviewing/), Oct 2025)

- **No AI or transcription tools in live interviews unless the interviewer invites you.** Using AI in a way that misrepresents your skills can disqualify you.
- **Take-homes:** read the instructions, because some ban AI and some allow it. Either way, the core thinking must be yours, and you must be able to explain any AI involvement.
- **Preparation:** AI help is fine, but don't repeat AI answers word for word. Interviewers may ask how you used AI to prepare.
- **What this means for you:** AI is expected in the working session only. Debugging, system design and the hiring-manager round are your own head, unless you are told otherwise.

### Recruiter screen (about 30 min)

- **What they check:** background, level fit, motivation and logistics (coaching site: [aced.io](https://www.aced.io/guides/doordash-software-engineer-interview), 2026).
- **How to think:** tie "why DoorDash" to logistics and marketplace problems such as dispatch, ETAs and three-sided trade-offs, not only to the app (coaching site: [aced.io](https://www.aced.io/guides/doordash-software-engineer-interview), 2026).
- **Ask:**
  - does my loop include the AI-assisted session, and which tools are allowed?
  - is there starter code, or is it on HackerRank? One candidate lost time because pasting was blocked ([PracHub](https://prachub.com/interview-experiences/doordash-senior-software-engineer-interview-experience-rejected-after-the-ai-coding-round-went-badly), Nov 2026).
  - can you share prep material for the values round ([Blind](https://www.teamblind.com/post/doordash-values-interview-bwaenm8q), Sep 2021)?

### AI-assisted working session (60 min)

- **The five signals** (summarised from the official post by [aceround](https://www.aceround.app/blog/doordash-ai-assisted-engineering-interview/), Oct 2026):
  - orientation;
  - AI use and verification;
  - debugging;
  - scope management;
  - explaining trade-offs.
- **A tight, verified loop beats finishing everything.**
- **How to think, minute by minute (my read, built from the signals):**
  - **0-5:** restate the task, the success condition and what you will cut. Ask one or two clarifying questions.
  - **5-10:** orient. Find the entry point, run the existing tests and the app. Don't spend 15-20 minutes exploring ([aceround](https://www.aceround.app/blog/doordash-ai-assisted-engineering-interview/), Oct 2026).
  - **10-45:** prompt in small steps, each with a success condition. Read every diff. After each step, run it and check it with a test or a `curl`.
  - **45-55:** finish end to end. A working thin slice beats a half-built big one ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-five-onsite-rounds-including-a-live-ai-coding-challenge), Sep 2026).
  - **55-60:** say what you would add, the risks, and how you'd test it in production.
- **What sinks people:**
  - handing the whole problem to the AI with no plan of your own ([PracHub](https://prachub.com/interview-experiences/doordash-senior-software-engineer-interview-experience-rejected-after-the-ai-coding-round-went-badly), Nov 2026);
  - not being able to say which of the AI's suggestions fit the codebase ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-four-round-onsite-with-an-ai-assisted-coding-round), Aug 2026);
  - leaving output formats undefined ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-ai-system-design-bq-and-debug-rounds-rejected-anyway), Nov 2026);
  - an unconfigured IDE, or treating AI as cheating ([aceround](https://www.aceround.app/blog/doordash-ai-assisted-engineering-interview/), Oct 2026).
- **Frame trade-offs for merchants, Dashers and consumers** ([aceround](https://www.aceround.app/blog/doordash-ai-assisted-engineering-interview/), Oct 2026). Example: "a retry here could double-pay a Dasher, so I make the call idempotent."

### Debugging round

- **The task:** a buggy round-robin load balancer, then hand-code consistent hashing. Another variant is a random Dasher picker that must keep its time complexity ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-system-design-debugging-ai-coding-and-hm-over-two-days-rejected), Nov 2026; [PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-five-onsite-rounds-including-a-live-ai-coding-challenge), Sep 2026).
- **What it rewards:** systematic hunting, using the given tests, reading unfamiliar code, and narrating (coaching site: [aced.io](https://www.aced.io/guides/doordash-software-engineer-interview), 2026).
- **How to think:**
  - Run the tests first.
  - Read the code once, top to bottom, and list your suspects.
  - Fix one bug at a time and re-run after each fix.
  - **Don't restyle their code.** One candidate broke the given tests that way and ran out of time ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-system-design-debugging-ai-coding-and-hm-over-two-days-rejected), Nov 2026).
  - Check empty input and other edge cases explicitly; one candidate missed empty input ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-ai-system-design-bq-and-debug-rounds-rejected-anyway), Nov 2026).
  - Bank time for part 2 (consistent hashing).
- **Expect PR-style questions** such as "what would you watch for when pushing this to production?" ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-five-onsite-rounds-including-a-live-ai-coding-challenge), Sep 2026).

### System design and domain knowledge (about 75 min)

- **The format:** often a project deep dive first, then a design such as the food review and rating system. Follow-ups covered Redis counters, eviction, the schema, and the read and write paths ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-four-round-onsite-with-an-ai-assisted-coding-round), Aug 2026).
- **What they score:** requirements, high-level design, trade-offs, scale, and how you'd run it (monitoring, reliability). In the deep dive, they also want lessons from projects that failed (coaching site: [aced.io](https://www.aced.io/guides/doordash-software-engineer-interview), 2026).
- **How to think:**
  - For every choice, give the option you rejected and **why**. "SQL, either works" was not enough ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-ai-system-design-bq-and-debug-rounds-rejected-anyway), Nov 2026).
  - Pick two or three areas to go deep in, and say up front which ones (coaching site: [techinterview.org](https://www.techinterview.org/post/3233476844/doordash-software-engineer-interview/?format=md), Jul 2026).
  - Draw the data model early, because schema follow-ups come.
- **Project deep dive:** prepare one project at "lowest level of detail": numbers, failure modes, and what you'd do differently.

### Hiring manager and values (about 60 min)

- **Scored, not a formality.** Generic answers land badly, and they expect numbers and real mistakes (coaching site: [techinterview.org](https://www.techinterview.org/post/3233476844/doordash-software-engineer-interview/?format=md), Jul 2026).
- **Reported prompts:**
  - a surge of wrong-delivery complaints;
  - how you use AI at work, and how much of your code it writes;
  - your proudest project;
  - a disagreement;
  - an incident you caused;
  - validating a big migration;
  - feedback you received ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-five-onsite-rounds-including-a-live-ai-coding-challenge), Sep 2026).
- **Also asked:** urgently helping another team's project, which a candidate had no story for ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-ai-system-design-bq-and-debug-rounds-rejected-anyway), Nov 2026). Expect a detailed resume probe ([PracHub](https://prachub.com/interview-experiences/doordash-software-engineer-interview-experience-bootstrap-phone-screen-consistent-hashing-debug-round-ai-coding-dag-rejected), Sep 2026).
- **Values:** since the merger, DoorDash, Deliveroo and Wolt share 14 **Global Operating Principles** ([Mission & Values](https://careersatdoordash.com/mission-and-values/), read 14 Dec 2026). The ones that most often turn into interview stories (my read):
  - **Customer-obsessed:** work back from the customer, whether consumer, merchant or Dasher.
  - **Operate at the lowest level of detail:** break a metric into its input drivers and customer cohorts.
  - **Bias for action:** a clear hypothesis, then ship, because being wrong fast beats being right slowly.
  - **Truth seek:** look for evidence that disproves your idea. When anecdotes and data disagree, fix your measurement.
  - **"And", not "either/or":** set goals and constraints, then state the trade-offs.
  - **1% better every day:** small improvements compound.
  - **One team, one fight:** company over team over self. Jump in to help, whatever your job description says.
  - **Earn and maintain trust:** admit mistakes, and argue the other side before your own.
  - **Debate, then commit:** back the decision maker's call fully once it is made.
- **One story per principle (my read):**

  | Principle | Story to prepare |
  |---|---|
  | One team, one fight | urgent help you gave another team's project (asked in a 2026 loop, see above) |
  | Earn and maintain trust | an incident you caused, and how you owned it |
  | Lowest level of detail | your project deep dive: the metric, its inputs, the numbers |
  | Truth seek | a project that failed, and what the data showed |
  | Debate, then commit | a disagreement where you argued, lost and committed |
  | 1% better every day | feedback you acted on |

### E4 versus E5

- No source shows how scoring differs between levels. E5 and above get more design load and harder failure-mode questions (coaching site: [techinterview.org](https://www.techinterview.org/post/3233476844/doordash-software-engineer-interview/?format=md), Jul 2026).
- **Pitch yourself (my read):** ownership of a service end to end, plus one example of influence across teams. That reads as a strong E4 with a case for E5.

### Timeline

- **Now:** set up your AI workspace (IDE, tool, a Java project whose tests run). Then re-read DoorDash's two official posts linked above.
- **Weeks 1-4:** build one AI Code Craft task a week and score it against the five signals. Do two debugging drills a week, and run the tests first.
- **Weeks 5-7:** do one design a week with explicit trade-offs and a schema, and prepare the four values stories.
- **Last week:** one full mock of each round. Rehearse a two-minute answer to "how do you verify AI output?", and test your setup: keys, IDE, network, screen sharing.

## 8. Sources

Sources are dated in `company.yaml`, and each question file carries its own sighting URLs.

**Harvest log (14 Dec 2026):**

- **Official:** the Greenhouse boards API for DoorDash India (13 jobs), US (400) and international (19), 10 postings used, plus engineering blog posts (read via snippets).
- **Boards and forums:** PracHub, interviewexperiences.in, FastPrep, TopTechTransition, CodingKaro, aicodinginterview, oavoservice, Blind, dev.to, Hashnode, Roundz, dataford.
- **Lists:** liquidslr, snehasishroy and krishnadey30 LeetCode company lists, plus four GitHub repos.
- **Hits:** boards 65 records, forums 15, lists 153, official 0 sample questions, on top of 81 records held from Nov 2026.
- **Merged:** 138 questions now carry a DoorDash sighting (99 DSA, 15 HLD, 9 LLD, 9 behavioural, 6 domain).
- **Blocked (HTTP 403):** Glassdoor, LeetCode discuss, AmbitionBox and careersatdoordash.com. Snippets only; 1point3acres and Jointaro also refused or limited (403/429).
- **Nothing found:** Reddit, Quora, YouTube, GeeksforGeeks, InterviewBit and PrepInsta (404), Naukri, Indeed.
- **Dropped:** undated or title-only items (landed.jobs, Glassdoor snippets, the Blind list page) and the ambiguous GitHub titles.

**Thin or contradictory:**

- No Hyderabad or India SE interview report with a full loop; one India SDE-2 report (May 2026) is the closest.
- The AI-session official wording is unread (403), and round durations other than 60 minutes are third-party.
- Values come from search snippets; Blind reports 12 values in 4 themes, not captured.
- Tech-stack evidence is 2020-2024 (Kotlin, Kafka), while postings stress Postgres, Redis, Elasticsearch and RabbitMQ.
- Postings: Hyderabad is language-agnostic, Pune names Java; the old technical screen may be gone.
