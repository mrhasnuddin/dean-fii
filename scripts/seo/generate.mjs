// SEO, AEO and GEO files, generated from the content so they never drift (docs/device-design.md §47, §62):
//   index.html and classic.html, between the seo markers: JSON-LD (@graph), prerendered links/bio, and the whole page as text
//   public/llms.txt, public/llms-full.txt   plain-text maps & Q&A for AI assistants and answer engines
//   public/sitemap.xml                      the page and its key images, with today's date
// Runs before every build (npm run build) and by hand: node scripts/seo/generate.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = 'https://0xdean.dev/';
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const data = JSON.parse(read('src/content/portfolio.json'));
const html = read('index.html');
const title = html.match(/<title>([^<]*)<\/title>/)[1];
const description = html.match(/<meta name="description" content="([^"]*)"/)[1];
const abs = (p) => new URL(p, SITE).href;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const today = new Date().toISOString().slice(0, 10);

// Facts about Dean: mirror src/content/portfolio.ts; no email, no phone, no invented base location.
const DEAN = {
  name: 'Muhammad Hasnuddin', // as on the page; Dean for short
  jobTitle: 'AI Native Product Designer (UIUX) and Frontend Developer',
  roles: ['AI Native Product Designer (UIUX)', 'Frontend Developer', 'Creative Designer'],
  bio: [
    'An AI-native designer who also ships the frontend, so design goes straight into the build with no handoff in between. UI/UX and creative design for user interfaces, landing pages and frontend builds, all led by Dean’s own taste.',
    'An experienced Web3 and blockchain speaker and presenter who also teaches Web3 topics.',
  ],
  knowsAbout: [
    'AI-native design',
    'UI/UX design',
    'Frontend development',
    'Creative design',
    'Design systems',
    'Web3',
    'Blockchain',
    'DeFi',
    'Three.js',
    'Next.js',
    'Public speaking',
  ],
  knowsLanguage: ['English', 'Mandarin Chinese', 'Bahasa Melayu'],
  languages: ['English', 'Mandarin', 'Bahasa Melayu'],
  tools: ['Figma', 'Photoshop', 'Gemini', 'Claude', 'Codex'],
  sameAs: ['https://www.linkedin.com/in/hasnuddin/'],
  services: [
    'UI/UX design',
    'Frontend development',
    'Creative design',
    'Design systems',
    'Web3 product design',
    'Landing pages',
    'Dapp prototyping',
  ],
  workflow: {
    intro: 'From client brief to production handoff or live launch, with AI agents doing the building.',
    steps: [
      { title: 'Brief', text: 'Client goals, audience, and the look and tone they have in mind.' },
      {
        title: 'Direction',
        text: 'Turn the brief into a visual direction through context, assets, and motion.',
        subs: [
          { title: 'Context', text: 'Visual references, open-source libraries, and UI patterns until a theme fits (Mobbin, Pinterest).' },
          { title: 'Assets', text: 'Custom vectors, illustrations, imagery, and 3D assets built for the brand (Figma, Photoshop, Gemini).' },
          { title: 'Motion', text: 'Scroll choreography, transitions, and tactile micro-interactions (GSAP, Motion).' },
        ],
      },
      { title: 'System', text: 'Install skills.md, brief the agent, and lock design tokens before building (Claude, Codex, Gemini).' },
      { title: 'Prototype', text: 'A working build comes early on localhost or a live preview URL (Vercel, GitHub, Netlify, Cloudflare).' },
      { title: 'Review', text: 'Agent self-review plus my own eye check on layout, copy, and interactions.' },
      { title: 'Fix', text: 'Iteration phase to fix bugs, refine UI components, and resolve review notes.' },
      { title: 'Final approval', text: 'Sent to the team lead or PM for final sign-off before handoff or launch.' },
      { title: 'Sent to dev', text: 'Production-ready frontend handed off to engineers for backend integration.' },
      { title: 'Ship', text: 'Approved, verified, and deployed live directly to production.' },
    ],
    closing: 'AI speeds up the work. A human still steers it.',
  },
};

// Every work in rank order: the first SELECTED are the selected works, the rest sit on the archive cartridge.
const SELECTED = 5; // keep in step with SELECTED_COUNT in src/content/portfolio.ts
const works = [...data.projects.map((p) => ({ ...p, kind: 'Web' })), ...data.apps.map((p) => ({ ...p, kind: 'Mobile app' }))].sort((a, b) => a.rank - b.rank);
const countries = { CN: 'China', ID: 'Indonesia', MY: 'Malaysia' };

const quickAnswers = [
  {
    q: 'Who is behind Dean Studio?',
    a: 'Dean Studio is the independent practice of Muhammad Hasnuddin (Dean), an AI-native UI/UX designer, frontend developer, and creative designer who ships design straight into production code without design-to-developer handoffs. Across 11 shipped projects spanning Web3, DeFi, AI, and corporate sites, Dean handles product architecture, visual direction, bespoke SVGs, 3D WebGL experiences, and live deployments end to end. Alongside studio client work, Dean is an active Web3 and blockchain speaker, host, and presenter with 9 industry appearances across Malaysia, China, and Indonesia.',
  },
  {
    q: 'What services does Dean Studio offer?',
    a: 'Dean Studio offers UI/UX design, frontend development, creative design, design systems, interactive motion engineering, landing pages, web apps, and Dapp prototyping for Web3, AI, and fintech teams. Projects are delivered solo without agency layers or handoff friction, from initial client brief and reference moodboards to reusable design tokens, GSAP or Three.js motion, and working Next.js or Vite builds deployed to production across Southeast Asia and worldwide.',
  },
  {
    q: 'How does Dean use AI in design and frontend builds?',
    a: 'Dean Studio follows a structured AI-native pipeline: Brief, Direction (Context, Assets, Motion), System, Prototype, Review, Fix, and Final approval, then routes either to Sent to dev for backend integration or straight to Ship in production. Dean installs targeted skills.md rules and briefs Claude, Codex, or Gemini on strict design tokens, validates early working previews, runs agent self-review alongside a personal eye check, iterates fixes, and obtains team lead or PM approval.',
  },
  {
    q: 'What Web3 and AI projects has Dean Studio shipped?',
    a: 'Dean Studio has shipped 11 production projects organized into four clear project types: five Landing Pages (Kairma AI workforce platform, Hevium multi-chain trading terminal built in five days, FlowFi institutional DAO treasury, PayGo x402 HTTP payment gateway, and Nikola AI coordination layer), three Websites (ASEAN Labs Web3 incubator in SEA, ENI Network, and multilingual Fortuna HK), two Web Apps (Stashcube, a curated builder directory with 282 tools across 14 categories, 61 agent skills, and 23 starter packs, and OpenCrew talent marketplace), and one wallet-connected mobile-first Dapp (NARO on BSC Testnet).',
  },
  {
    q: 'What languages does Dean speak and what speaking work has he done?',
    a: 'Dean works fluently in English, Mandarin, and Bahasa Melayu, enabling cross-border collaboration and public speaking across Asia. He has spoken, hosted, or presented at 9 blockchain, AI, and digital-economy events across three countries: Kuala Lumpur and Selangor in Malaysia (Selangor AI & Semiconductor Summit 2026, Chain of Trust, Christmas Crypto Gala, PayGo × ENI Community Night, NOVA × MEXC Builders Session, and Blockchain Evolution 2025), Changsha and Hangzhou in China (ENI DeFi Week World Tour and Web3 + RWA Global Infrastructure Summit), and Bali in Indonesia (Monster GameFi Soft Launch).',
  },
];

// ---------------------------------------------------------------- JSON-LD (@graph)
const work = (p, i) => ({
  '@type': 'ListItem',
  position: i + 1,
  item: {
    '@type': 'CreativeWork',
    name: p.title,
    url: p.link,
    description: p.description,
    genre: p.category,
    keywords: [...new Set([...p.tags, ...p.stack, ...(p.chain ? [p.chain.name] : [])])].join(', '),
    ...(p.images?.[0] ? { image: abs(p.images[0]) } : {}),
    creator: { '@id': SITE + '#dean' },
    ...(p.original ? { isBasedOn: p.original.link } : {}),
  },
});

const eventItem = (e, i) => ({
  '@type': 'ListItem',
  position: i + 1,
  item: {
    '@type': 'Event',
    name: e.title,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: `${e.place}, ${countries[e.country] ?? e.country}` },
    performer: { '@id': SITE + '#dean' },
    description: e.description,
  },
});

const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': SITE + '#website',
      url: SITE,
      name: 'Dean Studio',
      description,
      inLanguage: 'en',
      publisher: { '@id': SITE + '#dean' },
    },
    {
      '@type': 'ProfilePage',
      '@id': SITE + '#webpage',
      url: SITE,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: today,
      isPartOf: { '@id': SITE + '#website' },
      mainEntity: { '@id': SITE + '#dean' },
      about: { '@id': SITE + '#studio' },
    },
    {
      '@type': 'Person',
      '@id': SITE + '#dean',
      name: DEAN.name,
      alternateName: 'Dean',
      url: SITE,
      mainEntityOfPage: { '@id': SITE + '#webpage' },
      image: abs('media/dean-portrait.webp'),
      jobTitle: DEAN.jobTitle,
      description: DEAN.bio.join(' '),
      knowsAbout: DEAN.knowsAbout,
      knowsLanguage: DEAN.knowsLanguage,
      sameAs: DEAN.sameAs,
      worksFor: { '@id': SITE + '#studio' },
    },
    {
      '@type': 'ProfessionalService',
      '@id': SITE + '#studio',
      name: 'Dean Studio',
      url: SITE,
      logo: abs('icon-512.png'),
      image: abs('og-image.jpg'),
      description,
      areaServed: ['Southeast Asia', 'Worldwide'],
      founder: { '@id': SITE + '#dean' },
      serviceType: DEAN.services,
    },
    {
      '@type': 'ItemList',
      '@id': SITE + '#works',
      name: 'Works',
      numberOfItems: works.length,
      itemListElement: works.map(work),
    },
    {
      '@type': 'ItemList',
      '@id': SITE + '#events',
      name: 'Speaking and Events',
      numberOfItems: data.events.length,
      itemListElement: data.events.map(eventItem),
    },
  ],
};

const replaceMarker = (src, tag, inner) => {
  const re = new RegExp(`(<!-- ${tag}:start -->)[\\s\\S]*?(<!-- ${tag}:end -->)`);
  if (!re.test(src)) return src;
  return src.replace(re, `$1${inner}$2`);
};

const block = `<!-- seo:start (generated by scripts/seo/generate.mjs: edit the content, not this) -->\n  <script type="application/ld+json">${JSON.stringify(graph)}</script>\n  <!-- seo:end -->`;
const marked = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;
// The page as text, for readers and crawlers that run no scripts: <main> in index.html, <noscript> in classic.html.
const workSectionsHtml = works
  .map((p, i) => {
    const notes = p.highlights?.length
      ? p.highlights.map((h) => `<p><strong>${esc(h.title)}:</strong> ${esc(h.text)}</p>`).join('')
      : (p.story ?? []).map((x) => `<p><strong>${esc(x.label)}:</strong> ${esc(x.text)}</p>`).join('');
    const links = i < SELECTED
      ? `<a href="${esc(p.link)}">Live site</a> · <a href="${SITE}#works/${esc(p.id)}">Case study in Dean Studio</a>`
      : `<a href="${esc(p.link)}">Live site</a>`;
    return `<article><h3>${esc(p.title)} (${esc(p.category)}${p.kind === 'Mobile app' ? ' · Mobile app' : ''})</h3><p class="seo-meta">${esc(p.status)} · ${esc(p.roles.join(', '))} · Stack: ${esc(p.stack.join(', '))}${p.chain ? ` · Network: ${esc(p.chain.name)}` : ''}</p><p>${esc(p.description)}</p>${notes}<p>${links}</p></article>`;
  })
  .join('');

const workflowHtml = `<ol>${DEAN.workflow.steps
  .map(
    (s) =>
      `<li><strong>${esc(s.title)}:</strong> ${esc(s.text)}${
        s.subs ? `<ul>${s.subs.map((sub) => `<li><strong>${esc(sub.title)}:</strong> ${esc(sub.text)}</li>`).join('')}</ul>` : ''
      }</li>`,
  )
  .join('')}</ol><p><em>“${esc(DEAN.workflow.closing)}”</em></p>`;

const eventsHtml = data.events
  .map(
    (e) =>
      `<article><h3>${esc(e.title)}</h3><p class="seo-meta">${esc(e.place)}, ${esc(countries[e.country] ?? e.country)} · ${esc(e.role)}</p><p>${esc(e.description)}</p><p><strong>Takeaway:</strong> ${esc(e.conclusion)}</p></article>`,
  )
  .join('');

const fallbackHtml = `<h2>Dean Studio: AI-native UI/UX design and frontend</h2><p>Dean Studio is the independent practice of ${DEAN.name} (Dean). ${esc(DEAN.bio.join(' '))}</p><h2>How Dean Works</h2><p>${esc(DEAN.workflow.intro)}</p>${workflowHtml}<h2>Works &amp; Case Studies (${works.length})</h2>${workSectionsHtml}<h2>Speaking &amp; Events (${data.events.length})</h2>${eventsHtml}<h2>Contact</h2><p><a href="${DEAN.sameAs[0]}">${DEAN.name} on LinkedIn</a></p>`;

for (const file of ['index.html', 'classic.html']) {
  const page = read(file);
  let next = page.replace(marked, block);
  next = replaceMarker(
    next,
    'seo:works',
    works
      .slice(0, SELECTED)
      .map((p) => `<li><a href="#/work/${esc(p.id)}">${esc(p.title)}</a></li>`)
      .join(''),
  );
  next = replaceMarker(
    next,
    'seo:events',
    data.events.map((e) => `<li><a href="#/stage/${esc(e.id)}">${esc(e.place)}: ${esc(e.title)}</a></li>`).join(''),
  );
  next = replaceMarker(next, 'seo:bio', esc(DEAN.bio.join(' ')));
  next = replaceMarker(next, 'seo:fallback', fallbackHtml);
  if (next !== page) writeFileSync(join(ROOT, file), next);
}

// ---------------------------------------------------------------- llms.txt
const NL = String.fromCharCode(10);
const line = (p, hasCaseStudy) =>
  `- [${p.title}](${p.link})${hasCaseStudy ? ` ([Case study](${SITE}#works/${p.id}))` : ''}: ${p.category}. ${p.stack.join(', ')}.${p.flagship ? ' Flagship project.' : ''}`;
const entry = (p, hasCaseStudy = true) =>
  `${line(p, hasCaseStudy)}${
    p.kind === 'Mobile app'
      ? ` Mobile app prototype on ${p.chain?.name ?? 'testnet'}${p.original ? ` (production app: ${p.original.link})` : ''}.`
      : !hasCaseStudy && p.summary
        ? ` ${p.summary}`
        : ''
  }`;

const catCounts = works.reduce((acc, p) => {
  acc[p.category] = (acc[p.category] ?? 0) + 1;
  return acc;
}, {});

const llms = `# Dean Studio

> ${description}

Dean Studio is the portfolio of ${DEAN.name} (Dean), an AI-native UI/UX designer and frontend developer. The site is Dean’s desk in 3D, lit by the time of day in Kuala Lumpur: a hardware-wallet-style device on it holds the works, events and about pages, a box of cartridges the archive, a paper sheet the process, and a badge the contact details. Browsers without 3D get the same content as a plain page. Site: ${SITE} (until December 2026: www.dean-fi.my)

## Key Facts
- Model: Solo AI-native UI/UX design and frontend engineering (design goes straight to production with no handoff)
- Portfolio: ${works.length} shipped works (${catCounts['Landing Page'] ?? 0} Landing Pages, ${catCounts['Web App'] ?? 0} Web Apps, ${catCounts.Dapp ?? 0} Dapp, ${catCounts.Website ?? 0} Websites)
- Workflow: Brief > Direction (Context, Assets, Motion) > System > Prototype > Review > Fix > Final approval > Sent to dev / Ship ("${DEAN.workflow.closing}")
- Speaking: ${data.events.length} events across 3 countries (Malaysia, China, Indonesia)
- Languages: ${DEAN.languages.join(', ')}
- Contact: [LinkedIn](${DEAN.sameAs[0]}) or Get in touch on ${SITE}

## Profile & capabilities
- Roles: ${DEAN.roles.join(', ')}
- Services: ${DEAN.services.join(', ')}
- Tools: ${DEAN.tools.join(', ')}

## Selected works
${works.slice(0, SELECTED).map((p) => entry(p, true)).join('\n')}

## Selected archive
${works.slice(SELECTED).map((p) => entry(p, false)).join('\n')}

## Events
${data.events.map((e) => `- ${e.title} (${e.place}, ${countries[e.country] ?? e.country}, ${e.role}): ${e.description.split('. ')[0]}.`).join('\n')}

## More
- [Full detail of every work, workflow and event](${SITE}llms-full.txt)
- [LinkedIn](${DEAN.sameAs[0]})
`;
writeFileSync(join(ROOT, 'public/llms.txt'), llms);

// ---------------------------------------------------------------- llms-full.txt
const workflowText = DEAN.workflow.steps
  .map((s) => {
    const subs = s.subs ? '\n' + s.subs.map((sub) => `  - ${sub.title}: ${sub.text}`).join('\n') : '';
    return `- ${s.title}: ${s.text}${subs}`;
  })
  .join('\n');

const full = `# Dean Studio, in full

> ${description}

${DEAN.name} (Dean): ${DEAN.bio.join(' ')}

Roles: ${DEAN.roles.join(', ')}.
Services: ${DEAN.services.join(', ')}.
Tools: ${DEAN.tools.join(', ')}.
Languages: ${DEAN.languages.join(', ')}.
Knows about: ${DEAN.knowsAbout.join(', ')}.
Profile: ${DEAN.sameAs[0]}
Site: ${SITE}

## How Dean works
${DEAN.workflow.intro}
${workflowText}
Closing principle: "${DEAN.workflow.closing}"

## Works

${works
  .map(
    (p, i) => `### ${p.title} (${p.kind})
- Category: ${p.category}
- Status: ${p.status}
- Live: ${p.link}${i < SELECTED ? `\n- Case study: ${SITE}#works/${p.id}` : ''}${p.original ? `\n- Production app: ${p.original.link}` : ''}
- Roles: ${p.roles.join(', ')}${p.tools.length ? `\n- Tools: ${p.tools.join(', ')}` : ''}
- Tech stack: ${p.stack.join(', ')}${p.chain ? `\n- Network: ${p.chain.name}` : ''}
- Process: ${(p.flow?.steps ?? []).join(' > ')}${p.flagship ? NL + '- Flagship project' : ''}
${p.description}
${(p.highlights?.length ? p.highlights.map((h) => `${h.title}: ${h.text}`) : (p.story ?? []).map((x) => `${x.label}: ${x.text}`)).join(NL)}`,
  )
  .join('\n\n')}

## Events

${data.events
  .map(
    (e) =>
      `### ${e.title}\n- Where: ${e.place}, ${countries[e.country] ?? e.country}\n- Role: ${e.role}${
        e.links ? `\n- Links: ${e.links.map((l) => `${l.title} ${l.link}`).join(', ')}` : ''
      }\n${e.description}\nConclusion: ${e.conclusion}`,
  )
  .join('\n\n')}

## Quick answers (GEO)

${quickAnswers.map((item) => `### ${item.q}\n${item.a}`).join('\n\n')}
`;
writeFileSync(join(ROOT, 'public/llms-full.txt'), full);

// ---------------------------------------------------------------- sitemap
const sitemapImages = [
  { loc: abs('og-image.jpg'), title: 'Dean Studio' },
  { loc: abs('media/dean-portrait.webp'), title: 'Dean speaking on stage' },
  ...works.slice(0, SELECTED).map((p) => ({ loc: abs(p.images[0]), title: `${p.title}, ${p.category}` })),
];

writeFileSync(
  join(ROOT, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${sitemapImages.map((img) => `    <image:image><image:loc>${esc(img.loc)}</image:loc><image:title>${esc(img.title)}</image:title></image:image>`).join('\n')}
  </url>
</urlset>
`,
);
console.log(`seo: ${works.length} works, ${data.events.length} events, ${sitemapImages.length} images, JSON-LD ${JSON.stringify(graph).length} bytes, sitemap ${today}`);
