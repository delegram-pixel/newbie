// Convert saved pages and the optional online capture into a fully local reference.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildPreviews } from './preview-pages.mjs';
import { adaptRuntime } from './adapt-runtime.mjs';

const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser');
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const base = 'https://www.fewandfar.co.uk';
const captured = new Map();
const tags = new Map();
const lookup = new Map();
const missing = new Set();
const published = new Map();
const publishedFiles = new Map();
const content = 'src/content';
const cache = '.source-cache/assets';
const missingImage = '/reference/missing-image.svg';
fs.mkdirSync('public/reference/media', { recursive: true });
fs.mkdirSync(content + '/pages', { recursive: true });

function files(dir, suffix, deep = false) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const location = path.join(dir, entry.name);
    if (deep && entry.isDirectory()) return files(location, suffix, true);
    return entry.isFile() && entry.name.endsWith(suffix) ? [location] : [];
  });
}

function save(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}

function canonical(href) {
  const url = new URL(href, base);
  return url.pathname.replace(/\/+$/, '') || '/';
}

function sameSite(url) {
  return ['www.fewandfar.co.uk', 'fewandfar.co.uk'].includes(url.hostname) ||
    (url.hostname === 'www.few-far.co' && url.pathname === '/case-studies/safer-places');
}

function siteLink(href, page) {
  if (href.startsWith('#')) return href;
  const url = new URL(href, base + page);
  if (!sameSite(url) || url.searchParams.get('view') === 'original') return href;
  const file = cachedFile(url.href);
  if (file) return publish(file, path.basename(url.pathname)) + url.hash;
  return url.pathname + url.search + url.hash;
}

function cachedFile(url) {
  if (!url) return;
  const address = new URL(url, base);
  if (!sameSite(address)) return;
  const filename = path.resolve(cache, '.' + decodeURIComponent(address.pathname));
  if (!filename.startsWith(path.resolve(cache) + path.sep)) return;
  const info = fs.statSync(filename, { throwIfNoEntry: false });
  if (info?.isFile()) return filename;
  if (info?.isDirectory() && fs.existsSync(path.join(filename, '__original__'))) {
    return path.join(filename, '__original__');
  }
}

function publish(file, name = path.basename(file)) {
  file = path.resolve(file);
  if (publishedFiles.has(file)) return publishedFiles.get(file);
  const hash = createHash('sha256');
  const fd = fs.openSync(file, 'r');
  const buffer = Buffer.alloc(128 * 1024);
  try {
    let bytes;
    while ((bytes = fs.readSync(fd, buffer, 0, buffer.length)) > 0) hash.update(buffer.subarray(0, bytes));
  } finally {
    fs.closeSync(fd);
  }
  const digest = hash.digest('hex').slice(0, 16);
  const local = published.get(digest) || '/reference/media/' + digest + '-' + name.replace(/[^\w.-]+/g, '-');
  if (!published.has(digest)) fs.copyFileSync(file, 'public' + local);
  published.set(digest, local);
  publishedFiles.set(file, local);
  return local;
}

function remember(doc, filename) {
  const state = doc.querySelector('script#app-json');
  if (!state) return;
  const data = JSON.parse(state.innerHTML);
  if (!sameSite(new URL(data.pagemeta.url, base))) return;
  const page = canonical(data.pagemeta.url);
  const bundle = doc.querySelectorAll('script[src]').map(el => el.getAttribute('src'))
    .find(src => src.endsWith('/app.js') && !/^(https?:|\/)/.test(src));
  const folder = bundle && path.join(path.dirname(filename), path.dirname(decodeURIComponent(bundle)));
  captured.set(page, { data, doc, folder });
  for (const el of doc.querySelectorAll('#app img[src]')) {
    const src = el.getAttribute('src');
    if (/^(?:https?:|\/|data:)/.test(src)) continue;
    const file = path.resolve(path.dirname(filename), decodeURIComponent(src));
    if (!file.startsWith(root) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) continue;
    const alt = el.getAttribute('alt') || '';
    const name = path.basename(file).replace(/\(\d+\)(?=\.[^.]+$)/, '');
    if (!tags.has(alt)) tags.set(alt, []);
    tags.get(alt).push({ name, file });
  }
}

// Browser archives stay outside public/. Only their page models and site assets are used.
for (const filename of [...files('.', '.html'), ...files('docs/design-references', '.html', true)]) {
  remember(parse(fs.readFileSync(filename, 'utf8')), filename);
}
for (const file of files('.source-cache/pages', 'index.json', true)) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const route = '/' + path.relative('.source-cache/pages', path.dirname(file)).split(path.sep).join('/');
  const previous = captured.get(route);
  captured.set(route, { ...previous, data, doc: undefined, folder: previous?.folder });
}
const home = captured.get('/');
if (!home) throw new Error('Place the saved homepage and its asset folder in this project or run the capture command first.');
const srcFolder = home.folder;
function runtimeFile(name) {
  if (srcFolder && fs.existsSync(path.join(srcFolder, name))) return path.join(srcFolder, name);
  return files(cache, name, true).find(file => path.basename(file) === name);
}
const appFile = runtimeFile('app.js');
if (appFile) save('public/reference/app.js', adaptRuntime(fs.readFileSync(appFile, 'utf8')));
const lenis = runtimeFile('lenis.js');
if (lenis) fs.copyFileSync(lenis, 'public/reference/lenis.js');
for (const required of ['public/reference/app.js', 'public/reference/lenis.js']) {
  if (!fs.existsSync(required)) throw new Error('Missing motion runtime: ' + required);
}

function imageAsset(image) {
  if (image.src.startsWith('/reference/')) return;
  const variants = image.sources?.images || [];
  const candidates = tags.get(image.alt || '') || [];
  const all = [image, ...variants].filter(v => v.src).map(v => {
    const url = new URL(v.src, base);
    const basename = decodeURIComponent(path.basename(url.pathname));
    const file = cachedFile(v.src) || candidates.find(c => c.name === basename)?.file;
    return { ...v, local: file && publish(file, path.basename(file) === '__original__' ? basename : path.basename(file)) };
  });
  const available = all.filter(v => v.local);
  if (!available.length) missing.add(image.src);
  const fallback = available.at(-1)?.local || missingImage;
  image.src = all[0]?.local || fallback;
  if (variants.length) {
    const valid = all.slice(1).filter(v => v.local);
    image.sources.images = valid.length ? valid.map(v => ({ width: v.width, src: v.local })) : [{ width: image.width || 1, src: fallback }];
  }
}

function localize(obj, route) {
  if (!obj || typeof obj !== 'object') return;
  if (obj.image?.src) imageAsset(obj.image);
  if (obj.video?.src) {
    const original = obj.video.src;
    const file = cachedFile(original);
    if (!file) missing.add(original);
    obj.video.src = file ? publish(file, path.basename(new URL(original, base).pathname)) : null;
  }
  if (typeof obj.href === 'string') obj.href = siteLink(obj.href, route);
  if (typeof obj.html === 'string') {
    obj.html = obj.html.replace(/\b(href|src|poster)=(["'])(.*?)\2/gi, (_match, attr, quote, value) =>
      attr + '=' + quote + siteLink(value, route) + quote);
  }
  for (const [key, value] of Object.entries(obj)) {
    if (key !== 'image' && key !== 'video') localize(value, route);
  }
}

// Match the two static logos and any supplied font/background files to their original URLs.
function copyStatic(url) {
  const source = cachedFile(url) || (srcFolder && path.join(srcFolder, path.basename(url)));
  if (source && fs.statSync(source, { throwIfNoEntry: false })?.isFile()) {
    save('public' + url, fs.readFileSync(source));
    return true;
  }
  return fs.existsSync('public' + url);
}
for (const url of ['/static/images/logo-black.svg', '/static/images/marque.svg']) copyStatic(url);
const cssFile = runtimeFile('app.css');
if (cssFile) {
  let css = fs.readFileSync(cssFile, 'utf8');
  css = css.replace(/@font-face\{[^{}]*\}/g, rule => {
    const urls = [...rule.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]);
    const available = urls.filter(copyStatic);
    if (available.length) return rule.replace(/src:[^}]+/, 'src:' + [...new Set(available)].map(v => 'url(' + v + ')').join(','));
    for (const url of urls) missing.add(base + url);
    const italic = rule.includes('font-style:italic');
    const serif = rule.includes('PP Eiko') || italic;
    const font = serif ? (italic ? 'Georgia Italic' : 'Georgia') : (rule.includes('font-weight:700') ? 'Arial Bold' : 'Arial');
    return rule.replace(/src:[^}]+/, 'src:local("' + font + '")');
  });
  for (const match of css.matchAll(/url\((\/static\/images\/[^)]+)\)/g)) {
    if (!copyStatic(match[1])) missing.add(base + match[1]);
  }
  css = css.replaceAll('rgb(33 30 28/', 'rgb(var(--brand-ink)/')
    .replaceAll('rgb(242 239 237/', 'rgb(var(--brand-paper)/')
    .replaceAll('rgb(179 176 174/', 'rgb(var(--brand-muted)/')
    .replaceAll('font-family:PP Neue Montreal,sans-serif', 'font-family:var(--brand-body)')
    .replaceAll('font-family:PP Eiko,serif', 'font-family:var(--brand-serif)');
  save('public/reference/site.css', css);
}

// For browser-saved pages the server can paint the exact saved DOM before motion starts.
function snapshot(page, route) {
  const app = page.doc?.querySelector('#app');
  if (!app) return;
  for (const el of app.querySelectorAll('script,iframe,object,embed,template,link,style,base')) el.remove();
  for (const el of app.querySelectorAll('*')) {
    for (const attr of Object.keys(el.attributes)) {
      if (/^on/i.test(attr) || ['srcset', 'srcdoc', 'action', 'formaction'].includes(attr)) el.removeAttribute(attr);
    }
    const href = el.getAttribute('href');
    if (href && el.tagName === 'A') el.setAttribute('href', siteLink(href, route));
    if (el.tagName === 'IMG' && el.getAttribute('src')) {
      const src = el.getAttribute('src');
      const local = page.folder && path.join(page.folder, path.basename(decodeURIComponent(src)));
      el.setAttribute('src', local && fs.existsSync(local) ? publish(local) : missingImage);
    }
  }
  return app.innerHTML;
}

const routes = new Map(captured);
for (const [route, data] of buildPreviews(home.data, captured.keys(), [...captured.values()].map(page => page.data.model))) {
  routes.set(route, { data });
}
for (const [route, page] of routes) {
  const data = structuredClone(page.data);
  localize(data.model, route);
  const key = createHash('sha256').update(route).digest('hex').slice(0, 14);
  const markup = snapshot(page, route);
  save(content + '/pages/' + key + '.json', JSON.stringify({ state: data, markup }));
  lookup.set(route, { file: key, status: data.pagemeta.capture_status || 'captured', title: data.pagemeta.title });
}
save(content + '/routes.json', JSON.stringify(Object.fromEntries([...lookup].sort()), null, 2) + '\n');
save('docs/research/BUILD_PLAN.md', '# Page scope\n\nThe user selected every discoverable page for a UI-only build. Full browser captures and downloaded page models take priority over excerpts. An excerpt reproduces material about a destination from another captured page. A stub provides the original page link when its content is unavailable.\n\n| Route | Current source |\n| --- | --- |\n' +
  [...lookup].sort().map(([route, entry]) => '| ' + route + ' | ' + entry.status + ' |').join('\n') + '\n');
const summary = [...lookup.values()].reduce((acc, p) => { acc[p.status] = (acc[p.status] || 0) + 1; return acc; }, {});
save('docs/research/IMPORT.md', '# Local import\n\n' + Object.entries(summary).map(([k, n]) => '- ' + k + ' pages — ' + n).join('\n') +
  '\n- Unique local media files — ' + published.size + '\n\n## Resources missing from the supplied capture\n\n' +
  ([...missing].filter(Boolean).sort().map(url => '- ' + url).join('\n') || 'All referenced resources are available.') +
  '\n\nRun the capture and import commands in the README to restore available source files and pages.\n');
console.log('Prepared', routes.size, 'routes.', summary, 'Local media files:', published.size);
