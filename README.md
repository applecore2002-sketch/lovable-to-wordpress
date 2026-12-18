# lovable-to-wordpress

Convert a **Lovable**, **Bolt**, **v0**, **Framer**, or plain **static HTML** page into an installable **WordPress theme `.zip`** — from your terminal or directly in the browser.

Zero npm dependencies. Node.js 18+. MIT licensed.

Web UI (no install required): **https://locafact.com/3**

---

## Why

AI site builders export HTML, not WordPress themes. Clients ask to move the approved landing page onto their existing WordPress site — manual slicing takes 3 to 6 hours, while page builders add hundreds of kilobytes of bloat.

`lovable-to-wordpress` calls the LocaFact WPExport edge converter (`https://locafact.com/3/api/preview`) to split a live URL or local HTML file into a clean, readable 9-file WordPress theme so you can inspect the generated file tree before downloading the `.zip`.

Built for developers and agencies searching for:
- `lovable to wordpress`
- `bolt to wordpress`
- `v0 to wordpress`
- `html to wordpress theme`

---

## Quickstart

### Option 1 — Web UI (fastest, no install)

Open **https://locafact.com/3**, paste your URL or raw HTML, preview the generated files for free, and download the installable `.zip`.

### Option 2 — CLI (Node.js 18+, zero dependencies)

```bash
git clone https://github.com/applecore2002-sketch/lovable-to-wordpress.git
cd lovable-to-wordpress

# Convert a live public URL
node index.mjs --url https://example.com --name "Client Landing"

# Convert a local HTML file (best for client-side SPAs)
node index.mjs --file ./exported.html --name "Client Landing"
```

Example output:

```text
[ok] WordPress theme preview generated from https://example.com
  Theme name : Client Landing
  Slug       : client-landing
  Export ID  : wpx_...

Generated WordPress theme structure (9 files):
  |-- client-landing/style.css
  |-- client-landing/functions.php
  |-- client-landing/header.php
  |-- client-landing/footer.php
  |-- client-landing/front-page.php
  |-- client-landing/index.php
  |-- client-landing/page.php
  |-- client-landing/theme.json
  `-- client-landing/README-INSTALL.txt
```

---

## CLI options

| Flag | Description |
| --- | --- |
| `-u, --url <url>` | Public page URL to convert (`http://` or `https://`) |
| `-f, --file <path>` | Local HTML file to convert (recommended for JS-only SPAs) |
| `-n, --name <name>` | WordPress theme name (required) |
| `-a, --author <name>` | Optional theme author header |
| `-k, --key <api_key>` | Optional LocaFact Agency API key for direct `.zip` download URL |
| `-h, --help` | Show help |
| `-v, --version` | Print CLI version |

---

## Generated 9-file WordPress theme

Every export produces a clean, readable WordPress theme with untrusted PHP tags neutralized and relative asset URLs resolved:

| File | Purpose |
| --- | --- |
| `style.css` | WordPress Theme Header metadata + extracted CSS |
| `functions.php` | `title-tag`, `post-thumbnails`, navigation menu & asset enqueueing |
| `header.php` | `<head>`, `wp_head()`, extracted header markup |
| `footer.php` | Extracted footer markup + `wp_footer()` |
| `front-page.php` | Converted landing page template |
| `index.php` | Required blog archive fallback template |
| `page.php` | Standard WordPress page template |
| `theme.json` | WordPress Block Editor v2 global settings |
| `README-INSTALL.txt` | Step-by-step upload & activation guide |

---

## Install the theme in WordPress

1. Download the `.zip` from **https://locafact.com/3**.
2. In WordPress Admin (`/wp-admin`), go to **Appearance → Themes → Add New → Upload Theme**.
3. Upload the `.zip`, click **Install Now**, then click **Activate**.

---

## Note on client-side SPAs

If a Lovable, Bolt, or v0 site renders all content purely via client-side JavaScript, a server-side URL fetch may return an empty shell. For JS-only sites:
1. Open the deployed preview in your browser.
2. Open DevTools → right-click `<html>` → **Copy outerHTML** and save to `exported.html`.
3. Run `node index.mjs --file ./exported.html --name "Client Landing"` (or paste directly into the Raw HTML tab at **https://locafact.com/3**).

---

## Pricing

- **Free preview**: Instant file tree & preview at **https://locafact.com/3** (no signup).
- **Single Export**: **$19 one-time** per installable `.zip` download (no recurring lock-in).
- **Agency Plan**: **$49/month** for unlimited exports + API key access.

Need working contact forms inside your converted WordPress or static site? Connect **[LocaFact Forms](https://locafact.com/2)** in 10 seconds.

---

## License

MIT — see [LICENSE](./LICENSE).
