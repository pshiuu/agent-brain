---
name: web-crawl
description: Crawl web pages to clean markdown inside the sandbox with brain-crawl (crawl4ai), for migrating an old site's content, auditing one, or reading reference sites. Use whenever a phase needs the actual text of pages rather than a screenshot or a guess.
---

# Crawling pages

`brain-crawl` turns pages into markdown you can quote and cite. Run it in the project
root, inside the sandbox.

```bash
brain-crawl https://old-site.example/about            # one or more URLs
brain-crawl --sitemap https://old-site.example/sitemap.xml
brain-crawl --deep https://old-site.example/ 50        # and the pages it links to, ≤ 50
brain-crawl --run crawl/products.py                   # your own script, crawl4ai importable
```

One file per URL under `crawl/`, named for the URL, so a re-crawl overwrites rather
than piling up. A page it could not extract is reported `✗` and no file is written —
an empty file would read as an empty page. Under the `✗` it prints the crawler's own
reason, so read that before concluding the sites blocked you.

First run installs crawl4ai (~20s, ~730 MB) and the Chromium headless shell its
Playwright pins — a different build from the image's, and without it every URL comes
back `✗`. It is deliberately not in the template image: most projects never crawl.

## Structured output: products, images, fields

Markdown is for reading. When the human wants records in a format they named (products
with price and images, a CSV, a JSON for an import), write a script and run it with
`brain-crawl --run`. The format they gave is the spec: show them a few records from a
small run before crawling everything.

1. Read one detail page first (`curl -s <url>` or `brain-crawl <url>`) and pick the CSS
   selectors from it. `baseSelector` must match only on a detail page, so the listing,
   category and info pages the crawl passes through extract nothing.
2. Find the detail URLs. A sitemap is fastest and exact (`/sitemap.xml`, Shopify
   `/sitemap_products_1.xml`, WooCommerce `/product-sitemap.xml`): read its `<loc>`s and
   give them to `crawler.arun_many(urls, config=cfg)`, with no deep crawl. Without one,
   deep crawl as below. It goes breadth first, so the budget runs out on navigation
   before the products: on a test shop, 30 pages found 0 products and 120 found 64.
   Raise `MOST`, or keep it on the products with `filter_chain=FilterChain([URLPatternFilter(patterns=[...])])`
   (from `crawl4ai.deep_crawling.filters`). A filter also limits which links are
   followed, so let the category pages through.
3. Image `src`s are often relative: `urljoin` them with the page URL. Download the
   files only if the output needs them, into `crawl/images/`.

```python
# crawl/products.py: brain-crawl --run crawl/products.py
import asyncio, json
from urllib.parse import urljoin
from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig, JsonCssExtractionStrategy
from crawl4ai.deep_crawling import BFSDeepCrawlStrategy

START, MOST = "https://shop.example/", 200
SCHEMA = {
    "name": "product", "baseSelector": "article.product_page",   # only on a product page
    "fields": [
        {"name": "title", "selector": "h1", "type": "text"},
        {"name": "price", "selector": ".price", "type": "text"},
        {"name": "images", "selector": ".gallery img", "type": "nested_list",
         "fields": [{"name": "src", "type": "attribute", "attribute": "src"},
                    {"name": "alt", "type": "attribute", "attribute": "alt"}]},
    ],
}

async def main():
    cfg = CrawlerRunConfig(verbose=False, stream=True,
                           extraction_strategy=JsonCssExtractionStrategy(SCHEMA),
                           deep_crawl_strategy=BFSDeepCrawlStrategy(max_depth=20, max_pages=MOST))
    products = []
    async with AsyncWebCrawler(config=BrowserConfig(verbose=False)) as crawler:
        async for r in await crawler.arun(START, config=cfg):
            for p in json.loads(r.extracted_content or "[]") if r.success else []:
                for img in p.get("images", []):
                    img["src"] = urljoin(r.url, img["src"])
                products.append({"url": r.url, **p})
                print("  ✓", r.url)
    json.dump(products, open("crawl/products.json", "w"), indent=2, ensure_ascii=False)
    print(f"▸ {len(products)} products in crawl/products.json")

asyncio.run(main())
```

Field types: `text`, `attribute`, `html`, `regex` (with `pattern`), `nested`, `list`
and `nested_list`. Keep the script in `crawl/` beside its output, so the run can be
repeated.

## When to reach for it

- **Content migration.** Crawl the whole sitemap before writing anything. The old
  site's words are the source of truth; do not retype or paraphrase from memory.
- **Auditing a site.** Crawl the pages you are judging so findings quote real text.
- **Reference sites.** Crawl for structure and copy. For how a site *looks*, take
  screenshots instead — `brain-shoot` and the `visual-qa` skill.

## Rules

- **Cite the file, never the URL you did not crawl.** A claim about a page needs
  `crawl/<file>.md` behind it. This is what stops invented content.
- Crawl once per phase, not per question. The files persist; re-read them.
- A page behind a login, a form, or heavy interaction will come back thin or empty.
  Say so in your phase summary rather than filling the gap from imagination.
- JavaScript-rendered pages are fine — it drives a real browser.
- `crawl/` is output, not source. Keep it out of the repo's history unless the human
  asks: add it to `.git/info/exclude`.
- Only crawl what the brief points at. Someone else's site is not yours to hammer:
  a sitemap of hundreds of pages is a decision to check with the human first.
