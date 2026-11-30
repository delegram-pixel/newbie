// Uncaptured destinations use material that the saved home page actually contains.
// A captured page always takes precedence over a preview.
const origin = 'https://www.fewandfar.co.uk';

function pagePath(href) {
  if (!href || href.startsWith('#')) return null;
  let url;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const official = ['www.fewandfar.co.uk', 'fewandfar.co.uk'].includes(url.hostname);
  const oldCaseStudy = url.hostname === 'www.few-far.co' && path === '/case-studies/safer-places';
  if ((!official && !oldCaseStudy) || !['http:', 'https:'].includes(url.protocol)) return null;
  if (/^\/(?:assets|static)\//.test(path) || /\.\w+$/.test(path)) return null;
  return path;
}

function plain(html = '') {
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#(?:0?39|x27);/gi, "'")
    .replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').trim();
}

function humanTitle(path) {
  const words = path.split('/').at(-1).replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function originalLink(path) {
  // The asset importer leaves this explicit off-site escape intact.
  return { href: `${origin}${path}?view=original`, target: '_blank' };
}

function linkedPaths(node, links) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.href === 'string') {
    const path = pagePath(node.href);
    if (path) links.add(path);
  }
  if (typeof node.html === 'string') {
    for (const match of node.html.matchAll(/<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1/gi)) {
      const path = pagePath(match[2]);
      if (path) links.add(path);
    }
  }
  Object.values(node).forEach(value => linkedPaths(value, links));
}

function articleCard(item) {
  if (item.cta) return item;
  return {
    asset: item.asset,
    heading: item.heading,
    description: item.description,
    label: item.labels?.[0],
    cta: { copy: { text: 'Read' }, link: item.link, type: 'arrow' },
  };
}

export function buildPreviews(home, capturedPaths = [], additionalModels = []) {
  const { model } = home;
  const paths = new Set();
  linkedPaths(model, paths);
  for (const additional of additionalModels) linkedPaths(additional, paths);
  const captured = new Set(Array.from(capturedPaths, pagePath));
  const byType = type => model.blocks.find(block => block.type === type);
  const homeHero = byType('home_hero_2024');
  const showcase = byType('signpost_showcase');
  const journal = byType('journal_latest');
  const impact = byType('signpost_stat_list');
  const quotes = byType('quote_signpost');
  const journalItems = [...(journal?.items ?? []), ...(homeHero?.bulletins ?? []).map(articleCard)];
  const services = model.header?.menu_ctas ?? [];
  const signposts = model.blocks.filter(block => block.type === 'signpost');
  const contact = signposts.find(block => block.ctas?.some(cta => pagePath(cta.link?.href) === '/contact'));
  const audit = signposts.find(block => block.ctas?.some(cta => pagePath(cta.link?.href) === '/impact-optimiser'));

  const titleByPath = new Map();
  for (const item of Object.values(model.navs).flat()) {
    titleByPath.set(pagePath(item.link?.href), item.copy?.text);
  }
  for (const item of [...services, ...(showcase?.items ?? []), ...journalItems]) {
    const path = pagePath(item.cta?.link?.href);
    if (!path) continue;
    titleByPath.set(path, path.startsWith('/case-studies/') ? humanTitle(path).replace(/\b\w/g, c => c.toUpperCase()) : plain(item.heading?.html));
  }
  titleByPath.set('/discovery-call', 'Book a Call');

  const entries = new Map();
  function add(path, content, sections = []) {
    if (!content) return;
    entries.set(path, { content, sections: sections.filter(Boolean) });
  }

  for (const item of [...journalItems, ...(showcase?.items ?? [])]) {
    const path = pagePath(item.cta?.link?.href);
    if (path) add(path, item);
  }
  for (const service of services) {
    const path = pagePath(service.cta?.link?.href);
    if (path) add(path, { heading: service.heading, description: service.description });
  }

  // A separate full page wasn't saved for these paths. Use their named home
  // sections verbatim where possible, including working links to detail pages.
  if (homeHero) add('/about', homeHero, [byType('logo_list'), impact]);
  if (showcase) add('/case-studies', { heading: { html: 'Our Work' } }, [showcase]);
  if (journal) {
    const listing = prefix => journalItems.filter(item => pagePath(item.cta?.link?.href)?.startsWith(prefix));
    add('/journal', { heading: { html: 'Journal' } }, [{ ...journal, items: listing('/journal/') }]);
    const tools = listing('/charity-hub/');
    if (tools.length) {
      add('/charity-hub', { heading: { html: 'Charity Hub' } }, [
        { ...journal, heading: { html: 'Tools' }, items: tools },
      ]);
    }
  }
  if (contact) {
    add('/contact', contact);
    add('/discovery-call', { ...contact, heading: { html: 'Book a Call' } });
  }
  if (audit) add('/impact-optimiser', audit);
  const nurture = entries.get('/the-nurture-programme');
  if (nurture && quotes) {
    // The source links the quotes back to this same programme. Keep their
    // detail links meaningful once they're displayed on the programme itself.
    nurture.sections.push({
      ...quotes,
      items: quotes.items.map(item => item.cta ? {
        ...item, cta: { ...item.cta, link: originalLink('/the-nurture-programme') },
      } : item),
    });
    nurture.content.asset = quotes.items[0]?.asset;
  }

  const pages = new Map();
  for (const path of [...paths].sort()) {
    if (path === '/' || captured.has(path)) continue;
    const entry = entries.get(path);
    const title = titleByPath.get(path) || humanTitle(path);
    const content = entry?.content;
    const status = entry ? 'excerpt' : 'stub';
    const heading = content?.heading ?? { text: title, html: title };
    const description = content?.description;
    const descriptionText = description ? plain(description.html) : null;
    const parentPath = path.slice(0, path.lastIndexOf('/'));
    const breadcrumbs = [...model.breadcrumb];
    if (parentPath && paths.has(parentPath)) {
      breadcrumbs.push({ copy: { text: titleByPath.get(parentPath) }, link: { href: parentPath } });
    }
    breadcrumbs.push({ copy: { text: title }, link: { href: path } });

    const hero = {
      type: 'hero',
      settings: { padding: 1, margin: 0, hide_border: true },
      heading,
      description: description || (entry ? null : { html: '<p>The saved homepage links to this page. Its contents are available on the original website.</p>' }),
      label: { text: entry ? 'From the homepage' : 'Linked page' },
      asset: content?.asset ?? null,
      asset_mobile: content?.asset_mobile ?? null,
      asset_mobile_options: content?.asset_mobile ? 'asset' : 'desktop',
      overlay_opacity: 90,
      ctas: [{ copy: { text: 'View original page' }, link: originalLink(path), type: 'arrow' }],
    };
    pages.set(path, {
      pagemeta: {
        ...home.pagemeta,
        title: `${title} | Few and Far`,
        description: descriptionText ?? title,
        url: `${origin}${path}`,
        noindex: true,
        capture_status: status,
      },
      model: { ...model, blueprint: 'page', page: 'blocks', breadcrumb: breadcrumbs, blocks: [hero, ...(entry?.sections ?? [])] },
    });
  }
  return pages;
}
