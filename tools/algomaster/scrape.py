"""Scrape the PUBLIC AlgoMaster list pages (titles, sections, difficulty, order, hrefs) to raw JSON.

Usage: python -I tools/algomaster/scrape.py <raw-output-dir>

A fresh headless Chromium context with no cookies or login; a handful of page loads. Only structural facts are
extracted; no problem statements, lesson text, solutions or images.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "https://algomaster.io"

# Walks section headings and problem cards in document order. A card carries the title, difficulty, the AlgoMaster
# practice link (absent for a few problems) and the LeetCode link.
DSA_JS = """() => {
  const out = [];
  document.querySelectorAll('h3, div.border.rounded-lg.p-2').forEach(el => {
    if (el.tagName === 'H3') { out.push({t: 'section', title: (el.textContent || '').trim()}); return; }
    const titleLink = el.querySelector('.flex-grow a');
    if (!titleLink) return;
    const text = (el.textContent || '').trim();
    const m = text.match(/(Easy|Medium|Hard)$/);
    const am = el.querySelector('a[href^="/practice/dsa/"]');
    const lc = el.querySelector('a[href*="leetcode.com/problems/"]');
    out.push({t: 'problem', title: (titleLink.textContent || '').trim(), href: am ? am.getAttribute('href') : null,
              difficulty: m ? m[1].toLowerCase() : null, leetcode: lc ? lc.href : null});
  });
  return out;
}"""

# LLD: section h3s followed by table rows; each row has a title cell and links (concept page or GitHub solution).
LLD_JS = """() => {
  const out = [];
  document.querySelectorAll('h3, tr').forEach(el => {
    if (el.tagName === 'H3') { out.push({t: 'section', title: (el.textContent||'').trim()}); return; }
    const cells = [...el.querySelectorAll('td')];
    if (!cells.length) return;
    const title = cells.map(c => c.innerText.trim()).find(x => x);
    if (!title) return;
    const links = [...el.querySelectorAll('a[href]')].map(a => a.href);
    out.push({t: 'row', title, links});
  });
  return out;
}"""

# System design sidebar: chapter headings look like "05." followed by a title; items are /learn/system-design/<slug> links.
SD_JS = """() => {
  const out = [];
  const nav = document.querySelector('aside, nav') || document.body;
  const walker = document.createTreeWalker(nav, NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = walker.nextNode())) {
    if (n.tagName === 'A' && /\\/learn\\/system-design\\/[^/?#]+$/.test(n.getAttribute('href') || '')) {
      out.push({t: 'item', title: (n.textContent||'').trim(), href: n.getAttribute('href')});
    } else if (n.children.length === 0 && /^\\d\\d\\.$/.test((n.textContent||'').trim())) {
      const nm = n.nextElementSibling;
      out.push({t: 'chapter', number: (n.textContent||'').trim(), title: nm ? (nm.textContent||'').trim() : ''});
    } else if (n.children.length === 0 && /^[A-Z][A-Z &/-]{3,}$/.test((n.textContent||'').trim())) {
      out.push({t: 'label', title: (n.textContent||'').trim()});
    }
  }
  return out;
}"""


def settle(page):
    """Scroll to the bottom until the number of headings and links stops growing (the lists render lazily)."""
    page.wait_for_load_state("networkidle")
    last, stable = -1, 0
    for _ in range(60):
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.wait_for_timeout(500)
        size = page.evaluate("document.querySelectorAll('h3, a, tr').length")
        stable = stable + 1 if size == last else 0
        if stable >= 4:
            break
        last = size
    page.evaluate("window.scrollTo(0, 0)")


def scrape_dsa(page, out):
    page.goto(BASE + "/practice/dsa-patterns", wait_until="networkidle", timeout=60000)
    for tab, key in (("AlgoMaster 300", "dsa300"), ("AlgoMaster 150", "dsa150")):
        page.get_by_text(tab, exact=False).first.click()
        page.wait_for_timeout(1500)
        settle(page)
        data = page.evaluate(DSA_JS)
        (out / f"{key}.json").write_text(json.dumps(data, indent=1), encoding="utf-8")
        print(key, "problems:", sum(1 for d in data if d["t"] == "problem"))


def scrape_simple(page, path, js, name, out):
    page.goto(BASE + path, wait_until="networkidle", timeout=60000)
    page.wait_for_timeout(1500)
    settle(page)
    data = page.evaluate(js)
    (out / f"{name}.json").write_text(json.dumps(data, indent=1), encoding="utf-8")
    print(name, len(data))


def main(out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        page = browser.new_context().new_page()
        scrape_dsa(page, out)
        scrape_simple(page, "/learn/lld", LLD_JS, "lld", out)
        scrape_simple(page, "/learn/system-design", SD_JS, "system-design", out)
        browser.close()


if __name__ == "__main__":
    main(sys.argv[1])
