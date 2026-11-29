import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const DIST = path.resolve('dist');

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const escapeXml = escapeHtml;

const jsonForScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Removes the head tags this script rewrites, so none appear twice. */
function stripHead(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="(?:description|robots|twitter:[^"]*)"[^>]*>/g, '')
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/g, '')
    .replace(/<link\s+rel="canonical"[^>]*>/g, '')
    .replace(/<script id="page-structured-data"[\s\S]*?<\/script>/g, '');
}

function headTags(meta, blocks) {
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow'}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="As-salafi Gadgets" />',
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
  ];
  if (meta.image) {
    tags.push(`<meta property="og:image" content="${escapeHtml(meta.image)}" />`);
    tags.push(`<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`);
  }
  if (blocks.length > 0) {
    tags.push(
      `<script id="page-structured-data" type="application/ld+json">${jsonForScript(blocks)}</script>`,
    );
  }
  return tags.join('\n    ');
}

async function loadProducts(server) {
  const { CATALOG } = await server.ssrLoadModule('/src/data/catalog/index.ts');
  const { fetchProductsFromDB, isSupabaseConfigured } = await server.ssrLoadModule(
    '/src/lib/supabase.ts',
  );

  if (!isSupabaseConfigured) {
    console.log('Prerender: Supabase not configured, using the shipped catalogue.');
    return CATALOG;
  }

  const cloud = await fetchProductsFromDB().catch(() => null);
  if (!cloud || cloud.length === 0) {
    console.log('Prerender: no cloud products found, using the shipped catalogue.');
    return CATALOG;
  }

  const cloudById = new Map(cloud.map((product) => [product.id, product]));
  const catalogIds = new Set(CATALOG.map((product) => product.id));
  const cloudOnly = cloud.filter((product) => !catalogIds.has(product.id));
  console.log(`Prerender: layering ${cloud.length} cloud products over the catalogue.`);
  return [...cloudOnly, ...CATALOG.map((product) => cloudById.get(product.id) ?? product)];
}

function list(items) {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
}

async function main() {
  const server = await createServer({
    appType: 'custom',
    server: { middlewareMode: true },
    logLevel: 'error',
  });

  try {
    const { getPageMeta } = await server.ssrLoadModule('/src/lib/seo.ts');
    const { getStructuredData } = await server.ssrLoadModule('/src/lib/structured-data.ts');
    const { productPath } = await server.ssrLoadModule('/src/lib/routes.ts');
    const { FAQ_ITEMS } = await server.ssrLoadModule('/src/lib/faq.ts');
    const format = await server.ssrLoadModule('/src/lib/format.ts');
    const policy = await server.ssrLoadModule('/src/lib/policy.ts');
    const categories = await server.ssrLoadModule('/src/lib/categories.ts');
    const { SHOP } = policy;

    const products = await loadProducts(server);
    const template = stripHead(await readFile(path.join(DIST, 'index.html'), 'utf8'));

    const homeBody = () => `
      <h1>Used gaming laptops and gadgets in Kaduna</h1>
      <p>${escapeHtml(SHOP.name)}, ${escapeHtml(SHOP.address)}. Phone: ${escapeHtml(SHOP.phoneDisplay)}.</p>
      <ul>${products
        .map(
          (product) =>
            `<li><a href="${escapeHtml(productPath(product.id))}">${escapeHtml(product.name)}</a>, ${escapeHtml(format.formatPrice(product.price))}</li>`,
        )
        .join('')}</ul>
      <p><a href="/policy">Warranty and policies</a> | <a href="/faq">Questions and answers</a></p>`;

    const productBody = (product) => {
      const rows = [
        `<p>${escapeHtml(product.brand)}, ${escapeHtml(categories.CATEGORY_LABELS[product.category])}. Condition: ${escapeHtml(format.CONDITION_LABELS[product.condition])}.</p>`,
        `<p>${escapeHtml(format.formatPrice(product.price))}. ${escapeHtml(format.getAvailabilityLabel(product))}.</p>`,
      ];
      if (product.specsConfirmed && product.specs.length > 0) {
        rows.push(
          `<ul>${product.specs.map((row) => `<li>${escapeHtml(row.label)}: ${escapeHtml(row.value)}</li>`).join('')}</ul>`,
        );
      } else {
        rows.push('<p>Full specs on request.</p>');
      }
      if (product.description) rows.push(`<p>${escapeHtml(product.description)}</p>`);
      rows.push('<p><a href="/policy">Warranty and policies</a> | <a href="/">All listings</a></p>');
      return `<h1>${escapeHtml(product.name)}</h1>${rows.join('')}`;
    };

    const policyBody = () => `
      <h1>Warranty and policies</h1>
      <h2>About used items</h2>${list(policy.DISCLOSURES)}
      <h2>Warranty on laptops: ${policy.WARRANTY_DAYS} days</h2>${list(policy.WARRANTY_TERMS)}
      <h3>Not covered</h3>${list(policy.WARRANTY_EXCLUSIONS)}
      <h2>Returns: ${policy.RETURN_DAYS} days</h2>${list(policy.RETURN_TERMS)}
      <h2>Pre-orders</h2>${list(policy.PRE_ORDER_TERMS)}
      <h2>Swaps for returning customers</h2><p>${escapeHtml(policy.SWAP_NOTE)}</p>${list(policy.SWAP_CONDITIONS)}`;

    const faqBody = () =>
      `<h1>Frequently asked questions</h1>${FAQ_ITEMS.map(
        (item) => `<h2>${escapeHtml(item.question)}</h2><p>${escapeHtml(item.answer)}</p>`,
      ).join('')}`;

    const pages = [
      { route: { name: 'home' }, urlPath: '/', body: homeBody() },
      { route: { name: 'policy' }, urlPath: '/policy', body: policyBody() },
      { route: { name: 'faq' }, urlPath: '/faq', body: faqBody() },
      ...products.map((product) => ({
        route: { name: 'product', id: product.id },
        urlPath: productPath(product.id),
        body: productBody(product),
      })),
    ];

    for (const page of pages) {
      const meta = getPageMeta(page.route, products);
      const blocks = getStructuredData(page.route, products);
      const html = template
        .replace('</head>', `    ${headTags(meta, blocks)}\n  </head>`)
        .replace('<div id="root"></div>', `<div id="root">${page.body}</div>`);

      const target =
        page.urlPath === '/'
          ? path.join(DIST, 'index.html')
          : path.join(DIST, ...page.urlPath.split('/').filter(Boolean), 'index.html');
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, html, 'utf8');
    }

    const urls = pages.map((page) => `${SHOP.url}${page.urlPath}`);
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join('\n')}
</urlset>
`;
    await writeFile(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');

    console.log(`Prerender: wrote ${pages.length} pages and sitemap.xml.`);
  } finally {
    await server.close();
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Prerender failed:', error);
    process.exit(1);
  });