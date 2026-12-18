// Masai AI-ML course (IIT Roorkee programme): self-contained revision pages served as static files from public/masai/.
// To add one: put the HTML in frontend/public/masai/ and add an entry here. Each page keeps its own quiz progress
// in localStorage, so a page's file name is its identity: rename it and that progress starts over.

export type MasaiPage = {
  module: string
  title: string
  href: string
  summary: string
  exam?: string
}

export const MASAI_PAGES: MasaiPage[] = [
  {
    module: 'Module 2',
    title: 'Data analysis with NumPy, Pandas and Seaborn',
    href: '/masai/module-2-eval-prep.html',
    summary:
      'Sessions 15–26, the AI co-pilot masterclass and hands-on 1: 150-question predict-the-output quiz, ' +
      'cheat sheets and an exam-day checklist.',
    exam: 'Evaluation Sat 19 Dec 2026',
  },
]
