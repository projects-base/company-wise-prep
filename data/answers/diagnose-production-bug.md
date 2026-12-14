**Short answer:** First stop the pain (rollback, flag off, scale up), then find the cause with evidence, not guesses. Work from symptom to scope to timeline, fix the smallest thing, verify, and write a short post-mortem.

## Explanation

Use the same loop every time:

1. **Stabilise.** Mitigate before you understand: roll back the last deploy, turn off the feature flag, shed load. Users first, root cause second.
2. **Scope it.** How many users, which endpoints, which region, which version? Is it all requests or a slice?
3. **Build a timeline.** When did it start? Compare with deploys, config changes, traffic spikes, a dependency incident or a cron job.
4. **Gather evidence.** Dashboards (error rate, latency p99, saturation), logs by correlation id, distributed traces, DB slow-query log, thread and heap dumps.
5. **Form one hypothesis at a time** and test it cheaply. Change one thing, then observe.
6. **Reproduce** in a lower environment or with a failing test. If you cannot, add targeted logging or a metric and wait.
7. **Fix, verify, and guard.** Ship the smallest fix, watch the metrics, add a regression test and an alert.
8. **Post-mortem.** Blameless: timeline, root cause, why it was not caught, follow-up actions.

Safety rules in production: read-only first, no PHI or secrets in tickets or logs, and never test a fix by guessing on live data.

## Example

Symptom: checkout p99 latency jumps from 300 ms to 6 s after a release.

- Scope: only `POST /orders`, all regions, started 10 minutes after deploy 142.
- Evidence: the trace shows 5 s in one DB call. The slow-query log shows a new query without an index.
- Mitigate: roll back deploy 142. Latency recovers.
- Root cause: a new filter column was added without an index, so each order did a full table scan.
- Fix: add the index (concurrently), add a query-plan check to CI, add an alert on p99.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders WHERE merchant_id = 42 AND status = 'OPEN';
```

## Pitfalls and follow-ups

- **Changing many things at once:** you cannot tell which one helped. Change one, measure, repeat.
- **Fixing before mitigating:** a 2-hour investigation during an outage is a bad trade. Roll back first.
- **Trusting averages:** use percentiles. An average hides the slow tail.
- **"Works on my machine":** compare config, data volume, version and traffic shape. Production data is bigger and dirtier.
- **If you cannot reproduce it:** add structured logs with a correlation id, a metric, or a feature-flagged debug path. Then wait for it to happen again.
- **Intermittent bugs:** think races, timeouts, retries, connection-pool exhaustion, clock skew and cache expiry.
- **What do you tell stakeholders?** Short updates on a fixed rhythm: impact, current action, next update time.

Related Academy lessons: [H3 · Debugging and production habits](../academy/lessons/H3.md) and [I7 · Observability in production](../academy/lessons/I7.md).
