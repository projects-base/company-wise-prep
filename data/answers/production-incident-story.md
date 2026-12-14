**Short answer:** Pick one real incident where you had a clear role and tell it in order: impact, how you stopped the damage and found the cause, the lasting fix, and what changed after. Own your part honestly, and close with a number and a lesson.

## What they are checking

- **Ownership:** did you step in and drive it, or wait to be told?
- **Calm, structured debugging:** stop the bleeding first, find the cause second.
- **Honesty:** can you say "I caused this" without blaming others?
- **Learning:** what did you change so it cannot happen the same way again?
- **Communication:** did people who depended on you know what was happening?

## Structure

Use STAR with an incident timeline inside the Action.

1. **Situation:** the system, the impact (users, money, orders, data) and when it happened.
2. **Task:** your role. Were you on call, the author of the change, or the person who joined to help?
3. **Action:**
   - **Detect:** how you found out (alert, customer report).
   - **Mitigate:** the fast action (rollback, feature flag, scale up, pause a job).
   - **Diagnose:** the evidence you used (logs, metrics, traces, a diff) and the root cause.
   - **Fix:** the permanent change, with its tests.
   - **Communicate:** who you told and how often.
4. **Result:** time to recover, what you measured, and the follow-ups that stopped a repeat.
5. **Learning:** one thing you do differently now.

Stories that fit a backend engineer with about 5.5 years in Java and Spring Boot (choose one that is true for you):
- A slow query, missing index or N+1 that grew with data.
- A retry storm or a missing timeout against another service.
- A deployment or config change that was not safe to roll back.
- A duplicate or lost message in a queue or job.
- A cache or connection pool problem under load.

## Template

Fill the brackets with your own story. Do not use one that did not happen.

> "At [company], I worked on [system] that [what it does and who relies on it]. On [rough time], [alert or person] told us that [symptom], which affected [number of users, orders or records].
>
> I was [your role]. First I [mitigation, for example rolled back release X or turned off feature flag Y], which brought [metric] back to normal in [time].
>
> Then I looked for the cause. I checked [logs, metrics, traces, the recent diff] and found [root cause in one sentence]. [If you caused it: 'The change was mine. I had not tested X.']
>
> The permanent fix was [change], with [tests or checks] so it could not recur. I also told [stakeholders] at [intervals] so nobody was surprised.
>
> Afterwards we [blameless review, alert, runbook, test, safer deployment step]. The result was [number: for example recovery time, fewer incidents, no repeat in N months]. What I do differently now is [one habit]."

Have a short version ready (60 seconds) and a long one (3 minutes) with the same beats.

## Mistakes to avoid

- **Blaming people or teams.** Describe the gap in the process instead.
- **Skipping your own part.** "We fixed it" hides what you did. Say "I".
- **Fixing before stopping the damage.** Mitigate first, then dig into the root cause.
- **A story with no ending:** always give the result and the follow-up.
- **No numbers:** time to recover, users affected, cost. Estimates are fine if you say they are.
- **Inventing details.** If asked something you do not remember, say so. Do not make it up.
- **Including confidential or personal data** from the real system. Keep it general.
