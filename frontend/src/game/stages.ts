/** The five company stages. Each is one Academy level, so every lesson belongs to a stage. */

export interface Stage {
  /** 1 to 5: the Academy level it teaches. */
  n: number
  name: string
  story: string
  /** Runnable coding questions ("Code it"), by bank slug. */
  code: string[]
  /** Questions to explain ("Boss interview"), by bank slug. */
  bosses: string[]
}

export const STAGES: Stage[] = [
  {
    n: 1, name: 'The garage', story: 'One server, your first visitors, and everything to learn.',
    code: ['two-sum', 'valid-parentheses', 'best-time-to-buy-and-sell-stock'],
    bosses: ['hashmap-internals'],
  },
  {
    n: 2, name: 'The small office', story: 'Real customers, and code that is getting messy.',
    code: ['longest-substring-without-repeating-characters', 'merge-intervals', 'number-of-islands'],
    bosses: ['solid-principles', 'why-are-you-looking-for-a-change'],
  },
  {
    n: 3, name: 'The scale-up', story: 'A whole team, and traffic that comes in waves.',
    code: ['lru-cache', 'meeting-rooms-ii', 'course-schedule-ii'],
    bosses: ['design-parking-lot', 'producer-consumer-problem', 'most-challenging-project'],
  },
  {
    n: 4, name: 'The platform', story: 'Other companies depend on you, and things fail at night.',
    code: ['find-median-from-data-stream', 'merge-k-sorted-lists', 'binary-tree-maximum-path-sum'],
    bosses: ['design-rate-limiter', 'design-url-shortener', 'tell-me-about-a-failure'],
  },
  {
    n: 5, name: 'The headquarters', story: 'Millions of users, and every choice has a price.',
    code: ['minimum-difficulty-of-a-job-schedule', 'alien-dictionary', 'trapping-rain-water-ii'],
    bosses: ['design-payment-system', 'design-collaborative-editor', 'system-failure-and-fault-tolerance-story'],
  },
]
