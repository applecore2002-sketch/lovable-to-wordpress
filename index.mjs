#!/usr/bin/env node
/**
 * lovable-to-wordpress
 * Zero-dependency CLI that converts a Lovable / Bolt / v0 / static HTML page
 * into an installable 9-file WordPress theme preview using LocaFact WPExport.
 *
 * Runtime: Node.js 18+ (built-in fetch). Zero npm dependencies.
 * Web UI:  https://locafact.com/3
 * License: MIT
 */

import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

const VERSION = '1.0.0';
const API_URL = 'https://locafact.com/3/api/preview';
const WEB_UI = 'https://locafact.com/3';
const REQUEST_TIMEOUT_MS = 30_000;

const EXIT_ERROR = 1;
const EXIT_USAGE = 2;

const HELP = `lovable-to-wordpress v${VERSION}
Convert a Lovable, Bolt, v0, Framer or static HTML page into an installable WordPress theme .zip.

USAGE
  node index.mjs --url <https://example.com> --name "<Theme Name>"
  node index.mjs --file <path/to/exported.html> --name "<Theme Name>"

OPTIONS
  -u, --url <url>        Public page URL to convert (http:// or https://)
  -f, --file <path>      Local HTML file to convert (recommended for client-side SPAs)
  -n, --name <name>      WordPress theme name (required)
  -a, --author <name>    Optional theme author name
  -k, --key <api_key>    Optional LocaFact Agency API key for direct .zip download URL
  -h, --help             Show this help
  -v, --version          Print CLI version

EXAMPLES
  node index.mjs --url https://example.com --name "Client Landing"
  node index.mjs --file ./exported.html --name "Client Landing"

WEB UI (NO INSTALL REQUIRED)
  ${WEB_UI}
`;

function fail(message, code = EXIT_ERROR) {
  console.error(`\n[error] ${message}\n`);
  process.exit(code);
}

function truncate(text, max = 400) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}...` : clean;
}

function parseArgs(argv) {
  const opts = { url: null, file: null, name: null, author: null, key: null, help: false, version: false };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const eq = arg.startsWith('--') ? arg.indexOf('=') : -1;
    const flag = eq === -1 ? arg : arg.slice(0, eq);
    const inlineValue = eq === -1 ? null : arg.slice(eq + 1);

    const readValue = () => {
      if (inlineValue !== null) return inlineValue;
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        fail(`Missing value for ${flag}.\n\n${HELP}`, EXIT_USAGE);
      }
      i += 1;
      return next;
    };

    switch (flag) {
      case '--url':
      case '-u':
        opts.url = readValue();
        break;
      case '--file':
      case '-f':
        opts.file = readValue();
        break;
      case '--name':
      case '-n':
        opts.name = readValue();
        break;
      case '--author':
      case '-a':
        opts.author = readValue();
        break;
      case '--key':
      case '-k':
        opts.key = readValue();
        break;
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--version':
      case '-v':
        opts.version = true;
        break;
      default:
        fail(`Unknown argument: ${arg}\n\n${HELP}`, EXIT_USAGE);
    }
  }

  return opts;
}

function validate(opts) {
  if (!opts.url && !opts.file) {
    fail(`Provide either --url <https://...> or --file <path.html>.\n\n${HELP}`, EXIT_USAGE);
  }
  if (opts.url && opts.file) {
    fail('--url and --file cannot be used together — choose one source.', EXIT_USAGE);
  }
  if (!opts.name || !opts.name.trim()) {
    fail(`Missing --name "<Theme Name>".\n\n${HELP}`, EXIT_USAGE);
  }
  if (opts.url) {
    let parsed;
    try {
      parsed = new URL(opts.url);
    } catch {
      fail(`Invalid --url: ${opts.url}`, EXIT_USAGE);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      fail(`--url must start with http:// or https:// (got: ${opts.url})`, EXIT_USAGE);
    }
  }
}

async function readHtmlFile(filePath) {
  let html;
  try {
    html = await readFile(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') fail(`File not found: ${filePath}`, EXIT_USAGE);
    if (error.code === 'EISDIR') fail(`Expected a file, got a directory: ${filePath}`, EXIT_USAGE);
    fail(`Could not read ${filePath}: ${error.message}`);
  }
  if (!html.trim()) fail(`File is empty: ${filePath}`, EXIT_USAGE);
  return html;
}

async function requestPreview(body, apiKey) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': `lovable-to-wordpress/${VERSION}`,
  };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  let response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      fail(`Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s. Try again or use ${WEB_UI}`);
    }
    fail(`Network error contacting ${API_URL}: ${error.message}`);
  }

  const raw = await response.text();
  if (!response.ok) {
    fail(`API returned HTTP ${response.status}: ${truncate(raw)}`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    fail(`API returned non-JSON response: ${truncate(raw)}`);
  }
  if (!data || typeof data !== 'object' || !data.ok) {
    fail(`Unexpected API response: ${truncate(raw)}`);
  }
  return data;
}

function formatBytes(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '';
  return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`;
}

function printReport(data, sourceLabel) {
  const slug = data.slug || 'custom-theme';
  const files = Array.isArray(data.files) ? data.files : [];

  console.log(`\n[ok] WordPress theme preview generated from ${sourceLabel}`);
  console.log(`  Theme name : ${data.theme_name || '(untitled)'}`);
  console.log(`  Slug       : ${slug}`);
  if (data.export_id) console.log(`  Export ID  : ${data.export_id}`);

  if (files.length > 0) {
    console.log(`\nGenerated WordPress theme structure (${files.length} files):`);
    files.forEach((entry, index) => {
      const name = typeof entry === 'string' ? entry : entry.name;
      const size = typeof entry === 'object' && entry.bytes ? ` (${formatBytes(entry.bytes)})` : '';
      const branch = index === files.length - 1 ? '`--' : '|--';
      console.log(`  ${branch} ${name}${size}`);
    });
  }

  if (data.stats && typeof data.stats === 'object') {
    console.log('\nConversion stats:');
    for (const [k, v] of Object.entries(data.stats)) {
      console.log(`  ${k}: ${v}`);
    }
  }

  if (data.paid && data.download_url) {
    console.log('\nDirect .zip download (Agency key active):');
    console.log(`  ${data.download_url}`);
  } else {
    console.log('\nNext step — download the installable .zip archive:');
    console.log(`  ${WEB_UI}`);
    console.log('  Free instant preview & file inspection | $19 one-time per export | $49/mo Agency unlimited.');
  }
  console.log('\nUpload in WordPress: Appearance -> Themes -> Add New -> Upload Theme -> Activate.\n');
}

async function main() {
  const [major] = process.versions.node.split('.').map(Number);
  if (major < 18) fail('Node.js 18 or newer is required.', EXIT_USAGE);

  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(HELP);
    return;
  }
  if (opts.version) {
    console.log(VERSION);
    return;
  }

  validate(opts);

  const body = { theme_name: opts.name.trim() };
  if (opts.author) body.author_name = opts.author.trim();

  let sourceLabel;
  if (opts.url) {
    body.url = opts.url;
    sourceLabel = opts.url;
  } else {
    body.html = await readHtmlFile(opts.file);
    sourceLabel = basename(opts.file);
  }

  console.log('Generating WordPress theme preview...');
  const data = await requestPreview(body, opts.key);
  printReport(data, sourceLabel);
}

main().catch((error) => fail(`Unexpected error: ${error?.message ?? error}`));
