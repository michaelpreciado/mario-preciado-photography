
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SITE, COPY, META, HERO, slugify } from './lib/content.mjs';
import { page, personSchema, esc, ICON_ARROW, ICON_ARROW_L } from './lib/shell.mjs';
import { media, picture, frame, SIZES, indent, abs } from './lib/media.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'assets', 'images', 'manifest.json');

// Pair photographs by orientation so the grid can preserve each original crop.
const order = [3, 2, 1, 7, 8, 9, 11, 5, 6, 4, 10].map(n => "portfolio_" + String(n).padStart(3, "0"));

function contactBlock() {
  const f = COPY.contact;
  return `  <section id="contact" class="contact" aria-label="Contact">
    <h1>Contact</h1>
    <div class="contact__grid">
      <div class="contact__aside reveal">
        <p>For bookings, please include the date and location.</p>
        <dl class="contact__list mono">
          <div><dt>Email</dt><dd><a href="mailto:${SITE.email}">${SITE.email}</a></dd></div>
          <div><dt>Instagram</dt><dd><a href="${SITE.instagram}" target="_blank" rel="noopener noreferrer">${esc(SITE.instagramHandle)}</a></dd></div>
          <div><dt>Based</dt><dd>${esc(SITE.location)}</dd></div>
        </dl>
      </div>

      <form id="contact-form" class="form reveal" action="${SITE.formspree}" method="POST" novalidate>
        <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" class="form__gotcha">

        <div class="field">
          <label for="name" class="mono">Name</label>
          <input id="name" name="name" type="text" required autocomplete="name" placeholder="Your name">
        </div>
        <div class="field">
          <label for="email" class="mono">Email</label>
          <input id="email" name="email" type="email" required autocomplete="email" placeholder="you@example.com">
        </div>
        <div class="field">
          <label for="subject" class="mono">Subject</label>
          <input id="subject" name="subject" type="text" placeholder="${esc(f.fields.subject)}">
        </div>
        <div class="field">
          <label for="message" class="mono">Message</label>
          <textarea id="message" name="message" rows="5" required placeholder="${esc(f.fields.message)}"></textarea>
        </div>

        <button type="submit" class="btn btn--block"><span class="form__label">Send message</span>${ICON_ARROW}</button>

        <p id="form-ok" class="form__msg form__msg--ok mono" role="status" hidden>${esc(f.ok)}</p>
        <p id="form-err" class="form__msg form__msg--err mono" role="alert" hidden>${esc(f.err)}</p>
      </form>
    </div>
  </section>`;
}

function homePage(images) {
  const e = images[HERO];
  const main = `<section class="home-intro">
    <div>
      <p class="location">Bay Area, California</p>
      <h1>Live music<br>&amp; portraits</h1>
      <a class="text-link" href="/work/">View portfolio <span aria-hidden="true">↗</span></a>
    </div>
    <a href="/work/" aria-label="Browse the live music portfolio">
      ${picture(e, META[HERO], { sizes: '(max-width: 680px) 92vw, 50vw', eager: true })}
    </a>
  </section>
  <section class="home-selection" aria-labelledby="selection">
    <div class="section-head"><h2 id="selection">From the gallery</h2><a href="/work/">All photos →</a></div>
    <div class="work__seq">${order.slice(0, 2).map((name, i) => {
      return frame(name, images[name], { sizes: '(max-width: 680px) 92vw, 46vw', size: 'grid', index: i + 3 });
    }).join('')}</div>
  </section>
  <div class="visuals-preview">
    <a class="visuals-link" href="/work/visuals/">
      <video id="visuals-preview-video" muted loop playsinline preload="none" poster="/assets/visuals/01.webp" aria-hidden="true">
        <source src="https://mariopreciado-photography.netlify.app/images/portfolio/Visuals/01.mp4" type="video/mp4">
      </video>
      <span class="visuals-label">Visuals <span aria-hidden="true">↗</span></span>
    </a>
    <button type="button" class="visuals-toggle" aria-controls="visuals-preview-video" hidden>Play preview</button>
  </div>`;
  return page({
    title: `${SITE.name} — Live Music & Concert Photography, Bay Area`,
    description: `${SITE.name} is a Bay Area photographer shooting live music, street, fashion, portraiture and community. Available for shows, editorial and portrait work.`,
    canonical: '/',
    ogImage: '/assets/images/hero-001.webp',
    jsonLd: personSchema(),
    preloadHero: {
      href: abs(e.variants[Math.min(1, e.variants.length - 1)].avif),
      srcset: e.variants.map((v) => `${abs(v.avif)} ${v.w}w`).join(', '),
      sizes: '(max-width: 680px) 92vw, 50vw',
    },
    main,
  });
}

function portfolioHeader(visuals = false) {
  return `<div class="section-head portfolio-head">
    <h1>Portfolio</h1>
    <nav class="categories" aria-label="Portfolio category">
      <a href="/work/"${visuals ? '' : ' aria-current="page"'}>Live Music</a>
      <a href="/work/visuals/"${visuals ? ' aria-current="page"' : ''}>Visuals</a>
    </nav>
  </div>`;
}

function workIndexPage(images) {
  const photos = order.map((name, index) => {
    const wide = name === 'portfolio_008';
    return frame(name, images[name], {
      sizes: wide ? '(max-width: 1200px) 92vw, 1100px' : '(max-width: 680px) 92vw, (max-width: 1200px) 46vw, 535px',
      size: wide ? 'wide' : 'grid', index: index + 1,
    });
  });
  const main = `${portfolioHeader()}
    <div class="work__seq">${photos.join('\n')}</div>`;
  return page({
    title: `Portfolio — ${SITE.name}`,
    description: `The full archive of ${SITE.name}'s live music and editorial photography from Bay Area venues.`,
    canonical: '/work/',
    ogImage: '/assets/images/portfolio_003.webp',
    jsonLd: personSchema(),
    hasLightbox: true,
    main,
  });
}
function visualsPage() {
  const source = 'https://mariopreciado-photography.netlify.app/images/portfolio/Visuals';
  const clips = ['01', '03', '05'].map(id =>
    `<video controls muted loop playsinline preload="none" poster="/assets/visuals/${id}.webp" aria-label="Visual ${id}">
      <source src="${source}/${id}.mp4" type="video/mp4">
      <a href="${source}/${id}.mp4">Download visual ${id}</a>
    </video>`);
  return page({
    title: `Visuals — ${SITE.name}`,
    description: `A selection of video work from ${SITE.name}.`,
    canonical: '/work/visuals/',
    ogImage: '/assets/visuals/01.webp',
    main: `${portfolioHeader(true)}<div class="visuals">${clips.join('\n')}</div>`,
  });
}

function framePage(name, images, order) {
  const entry = images[name];
  const meta = META[name];
  const slug = slugify(meta.title);
  const i = order.indexOf(name);
  const prev = order[(i - 1 + order.length) % order.length];
  const next = order[(i + 1) % order.length];
  const largest = entry.variants[entry.variants.length - 1];

  const nav = (target, dir) => {
    const m = META[target];
    return `<a class="framenav__link framenav__link--${dir}" href="/work/${slugify(m.title)}/">
      <span class="mono">${dir === 'prev' ? 'Previous' : 'Next'}</span>
      <span class="framenav__title">${esc(m.title)}</span>
    </a>`;
  };

  const main = `  <article class="solo" aria-labelledby="solo-title" data-name="${name}">
    <header class="solo__head">
      <h1 class="solo__title" id="solo-title">${esc(meta.title)}</h1>
    </header>

    <div class="solo__stage reveal">
${indent(media(entry, meta, { sizes: SIZES.solo, eager: true, className: 'solo__img' }, 'frame__media--solo'), 6)}
    </div>

    <nav class="framenav" aria-label="Frame navigation">
      ${nav(prev, 'prev')}
      <a class="framenav__all" href="/work/">${ICON_ARROW_L}<span class="mono">All work</span></a>
      ${nav(next, 'next')}
    </nav>
  </article>`;

  return page({
    title: `${meta.title} — ${SITE.name}`,
    description: meta.alt,
    canonical: `/work/${slug}/`,
    ogImage: abs(largest.webp),
    ogType: 'article',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'ImageObject',
      name: meta.title,
      description: meta.alt,
      contentUrl: SITE.origin + abs(largest.webp),
      thumbnailUrl: SITE.origin + abs(entry.variants[0].webp),
      width: entry.width,
      height: entry.height,
      creator: { '@type': 'Person', name: SITE.name, url: SITE.origin + '/' },
      copyrightHolder: { '@type': 'Person', name: SITE.name },
      contentLocation: { '@type': 'Place', name: 'Bay Area, California' },
      genre: 'Live music photography',
    },
    preloadHero: {
      href: abs(entry.variants[Math.min(1, entry.variants.length - 1)].avif),
      srcset: entry.variants.map((v) => `${abs(v.avif)} ${v.w}w`).join(', '),
      sizes: SIZES.solo,
    },
    // The room is already lit for this photograph before any script runs.
    hasLightbox: true,
    main,
  });
}

function aboutPage(images) {
  return page({
    title: `About — ${SITE.name}`,
    description: `${SITE.name} is a Bay Area based photographer working in live music, street, fashion, portraiture, art culture and community.`,
    canonical: '/about/',
    ogImage: '/assets/images/portfolio_009.webp',
    jsonLd: personSchema(),
    main: `<section class="about">
      ${picture(images.portfolio_009, META.portfolio_009, { sizes: '440px', eager: true })}
      <div>
        <h1>About</h1>
        <p>I’m Mario Preciado, a photographer based in the Bay Area.</p>
        <p>I photograph live music, street life, fashion and portraits. I use color to show how it felt to be in the room, on stage or in the crowd.</p>
        <a href="/contact/">Get in touch →</a>
      </div>
    </section>`,
  });
}

function contactPage() {
  return page({
    title: `Contact — ${SITE.name}`,
    description: `Get in touch with ${SITE.name} for live music, editorial, portrait and event photography in the Bay Area.`,
    canonical: '/contact/',
    jsonLd: personSchema(),
    main: contactBlock(),
  });
}

// ── run ──────────────────────────────────────────────────────────────────────

async function emit(rel, html) {
  const file = path.join(ROOT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
  return rel;
}

async function main() {
  const { images } = JSON.parse(await readFile(MANIFEST, 'utf8'));

  const missing = Object.keys(META).filter((k) => !images[k]);
  if (missing.length) {
    console.error(`✗ manifest is missing: ${missing.join(', ')} — run \`npm run images\``);
    process.exit(1);
  }

  const written = [];

  written.push(await emit('index.html', homePage(images)));
  written.push(await emit('work/index.html', workIndexPage(images)));
  written.push(await emit('work/visuals/index.html', visualsPage()));
  for (const name of order) {
    written.push(await emit(`work/${slugify(META[name].title)}/index.html`, framePage(name, images, order)));
  }
  written.push(await emit('about/index.html', aboutPage(images)));
  written.push(await emit('contact/index.html', contactPage()));

  // Built from the same list that was just written, so it can't list a page
  // that doesn't exist or miss one that does.
  const urls = written
    .map((w) => `  <url><loc>${SITE.origin}/${w.replace(/index\.html$/, '')}</loc></url>`)
    .join('\n');
  await emit(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
  await emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE.origin}/sitemap.xml\n`);

  console.log(`\n  Site built — ${written.length} pages + sitemap.xml, robots.txt\n`);
  for (const w of written) console.log(`    /${w.replace(/index\.html$/, '')}`);
  console.log(`\n  ${order.length} frames · one page each · shared chrome from tools/lib/shell.mjs\n`);
}

main().catch((err) => {
  console.error('\n✗ build-site failed:', err.message);
  process.exit(1);
});
