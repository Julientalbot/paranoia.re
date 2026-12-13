#!/usr/bin/env node
import { verifierPage, MOTS_INTERDITS } from './contenu-public.mjs';

const BASE_URL = (process.env.PARANOIA_HEALTH_BASE_URL || 'https://paranoia.re').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.PARANOIA_HEALTH_TIMEOUT_MS || 10_000);

const checks = [];

const fail = (name, message, context = {}) => {
  const error = new Error(`${name}: ${message}`);
  error.context = context;
  throw error;
};

const request = async (path, init = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'user-agent': 'paranoia-production-check/1.1',
        ...(init.headers || {}),
      },
    });
    const text = await response.text();
    const contentType = response.headers.get('content-type') || '';
    const body = contentType.includes('application/json') && text ? JSON.parse(text) : text;

    return {
      status: response.status,
      body,
      headers: response.headers,
    };
  } finally {
    clearTimeout(timeout);
  }
};

const includesSnippet = (body, snippet) => {
  if (body.includes(snippet)) return true;
  return body.toLocaleLowerCase('fr-FR').includes(snippet.toLocaleLowerCase('fr-FR'));
};

const runCheck = async (name, fn) => {
  const startedAt = Date.now();
  await fn();
  checks.push({ name, durationMs: Date.now() - startedAt });
};

const pageChecks = [
  {
    path: '/',
    mustInclude: ['mailto:contact@ergonomia.re', 'Retirer les noms de vos clients', 'id="concrete"', 'xo-form-contact', 'href="#contact"', 'id="contact"'],
  },
  {
    path: '/en',
    mustInclude: ['psychiatric term', 'Write to Julien Talbot', 'mailto:contact@ergonomia.re', 'xo-form-contact'],
  },
  {
    path: '/rapports-incidents',
    mustInclude: ['transparence', 'Sentry'],
  },
  {
    path: '/pilote',
    mustInclude: ['Des essais sont prévus sur les postes des cabinets', 'mailto:contact@ergonomia.re', 'xo-form-contact', 'id="contact"'],
  },
];

pageChecks.push({ path: '/mentions-legales', mustInclude: ['Mentions légales', '935 284 448', 'mailto:contact@ergonomia.re'] });

for (const page of pageChecks) {
  await runCheck(`GET ${page.path} returns expected content`, async () => {
    const response = await request(page.path);

    if (response.status !== 200) {
      fail(`GET ${page.path}`, `expected 200, got ${response.status}`, { body: response.body });
    }

    if (typeof response.body !== 'string') {
      fail(`GET ${page.path}`, 'expected HTML body', { body: response.body });
    }

    const fichier = page.path === '/' ? 'index.html' : `${page.path.slice(1)}/index.html`;
    verifierPage(fichier, response.body, (ok, message) => {
      if (!ok) fail(`GET ${page.path}`, message);
    });
    const footer = response.body.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] || '';
    for (const link of ['mailto:contact@ergonomia.re', 'tel:+262693655544', 'https://ergonomia.re/', 'https://talaria.re/', page.path === '/en' ? '/en#contact' : page.path === '/' ? 'href="#contact"' : '/pilote#contact']) {
      if (!footer.includes(link)) fail(`GET ${page.path}`, `missing footer link: ${link}`);
    }
    for (const snippet of page.mustInclude || []) {
      if (!includesSnippet(response.body, snippet)) {
        fail(`GET ${page.path}`, `missing expected snippet: ${snippet}`, {
          body: response.body.slice(0, 500),
        });
      }
    }

    for (const snippet of page.mustIncludeInsensitive || []) {
      if (!includesSnippet(response.body, snippet)) {
        fail(`GET ${page.path}`, `missing expected snippet (case-insensitive): ${snippet}`, {
          body: response.body.slice(0, 500),
        });
      }
    }
  });
}

await runCheck('GET /llms.txt describes planned trials', async () => {
  const { status, body } = await request('/llms.txt');
  if (status !== 200 || typeof body !== 'string' || MOTS_INTERDITS.test(body) || !body.includes('Des essais sont prévus')) {
    fail('GET /llms.txt', 'description or trial status incorrect');
  }
});

// Pages fusionnées le 09/12 (passe de fond) : redirection permanente vers la page qui les remplace.
for (const [source, destination] of [['/cas-usages', '/'], ['/securite', '/rapports-incidents'], ['/confidentialite-prompts-ia', '/rapports-incidents']]) {
  await runCheck(`GET ${source} redirects (308) to ${destination}`, async () => {
    const response = await request(source, { redirect: 'manual' });
    const location = response.headers.get('location') || '';
    if (response.status !== 308 || new URL(location, BASE_URL).pathname !== destination) {
      fail(`GET ${source}`, `expected 308 to ${destination}, got ${response.status} ${location}`);
    }
  });
}

await runCheck('GET /unknown-page returns 404 without indexable canonical', async () => {
  const response = await request('/unknown-page-paranoia-health-check');

  if (response.status !== 404) {
    fail('GET /unknown-page', `expected 404, got ${response.status}`, { body: response.body });
  }

  if (typeof response.body !== 'string') {
    fail('GET /unknown-page', 'expected HTML body', { body: response.body });
  }

  if (!response.body.includes('noindex')) {
    fail('GET /unknown-page', 'missing noindex robots meta', { body: response.body.slice(0, 500) });
  }

  if (response.body.includes('rel="canonical" href="https://paranoia.re/404')) {
    fail('GET /unknown-page', '404 should not expose canonical to /404', {
      body: response.body.slice(0, 500),
    });
  }
});

await runCheck('GET /robots.txt references sitemap', async () => {
  const response = await request('/robots.txt');

  if (response.status !== 200) {
    fail('GET /robots.txt', `expected 200, got ${response.status}`, { body: response.body });
  }

  if (typeof response.body !== 'string' || !response.body.includes('sitemap')) {
    fail('GET /robots.txt', 'missing sitemap reference', { body: response.body });
  }
});

await runCheck('GET /sitemap-index.xml returns sitemap index', async () => {
  const response = await request('/sitemap-index.xml');

  if (response.status !== 200) {
    fail('GET /sitemap-index.xml', `expected 200, got ${response.status}`, { body: response.body });
  }

  if (typeof response.body !== 'string' || !response.body.includes('<sitemapindex')) {
    fail('GET /sitemap-index.xml', 'unexpected sitemap index body', { body: String(response.body).slice(0, 500) });
  }
});

await runCheck('GET /api/contact is POST-only', async () => {
  const response = await request('/api/contact');
  if (response.status !== 405) {
    fail('GET /api/contact', `expected 405, got ${response.status}`, { body: response.body });
  }
});

await runCheck('POST /api/contact rejects invalid email without sending', async () => {
  const response = await request('/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      variant: 'pilote',
      email: 'not-an-email',
      fields: { champ1: 'a', champ2: 'b', champ3: 'c' },
      website: '',
    }),
  });
  const error = response.body && typeof response.body === 'object' ? response.body.error : null;
  if (response.status !== 400 || error !== 'invalid_email') {
    fail('POST /api/contact invalid email', `expected 400 invalid_email, got ${response.status} ${JSON.stringify(response.body).slice(0, 200)}`);
  }
});

console.log(JSON.stringify({
  ok: true,
  baseUrl: BASE_URL,
  checks,
}, null, 2));
