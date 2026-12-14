import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const origin = 'https://microfinancepost.com';

test('category navigation points directly to every category landing page', async () => {
  const home = await fetch(new URL('/', baseUrl));
  assert.equal(home.status, 200);
  const html = await home.text();
  const nav = html.match(/<nav id="main-navigation" class="main-nav" aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav, 'category navigation is rendered in the header');
  const links = [...nav.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  const expected = [
    '/loans/', '/business/', '/student-loans/', '/home-equity/', '/mortgages/', '/auto-loans/',
    '/savings/', '/investments/', '/retirement/', '/taxes/', '/debt/', '/budgeting/', '/about/',
  ];
  assert.deepEqual([...links].sort(), [...expected].sort());

  const topLevelLinks = [...nav.matchAll(/<div class="category-nav-control [^"]*"><a\b[^>]*href="([^"]+)"/g)]
    .map((match) => match[1]);
  assert.deepEqual(topLevelLinks, [
    '/loans/', '/business/', '/mortgages/', '/savings/', '/investments/', '/taxes/', '/budgeting/', '/about/',
  ]);
  const loansPanel = nav.match(/<div id="category-panel-loans"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.match(loansPanel ?? '', /href="\/student-loans\/"/);
  assert.match(loansPanel ?? '', /href="\/auto-loans\/"/);

  for (const path of links) {
    const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
    assert.equal(response.status, 200, path);
    const page = await response.text();
    const categoryNav = page.match(/<nav id="main-navigation" class="main-nav" aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    const currentLink = categoryNav?.match(/<a\b[^>]*aria-current="page"[^>]*>/)?.[0];
    assert.ok(currentLink?.includes(`href="${path}"`), `${path} is marked as the current page`);
  }
});

test('robots advertises the canonical sitemap and permits crawling', async () => {
  const response = await fetch(new URL('/robots.txt', baseUrl));
  assert.equal(response.status, 200);
  const robots = await response.text();
  assert.match(robots, /^Sitemap: https:\/\/microfinancepost\.com\/sitemap\.xml$/m);
  assert.match(robots, /User-agent: Googlebot\s+Allow: \//);
  assert.doesNotMatch(robots, /^Disallow: \/\s*$/m);
});

test('legacy calculator links redirect to the indexable calculator URLs', async () => {
  const aliases = [
    '/mortgages/refinance-calculator/',
    '/mortgages/mortgage-calculator/',
    '/mortgages/mortgage-extra-payment-calculator/',
    '/business/gross-margin-calculator/',
    '/taxes/paycheck-calculator/',
    '/taxes/income-tax-calculator/',
  ];
  const sitemap = await (await fetch(new URL('/sitemap.xml', baseUrl))).text();
  for (const alias of aliases) {
    const canonical = alias.replace(/^\/[^/]+\//, '/calculators/');
    const response = await fetch(new URL(alias, baseUrl), { redirect: 'manual' });
    assert.equal(response.status, 308, alias);
    assert.equal(response.headers.get('location'), canonical, alias);
    assert.ok(sitemap.includes(`<loc>${origin}${canonical}</loc>`), canonical);
    const page = await fetch(new URL(canonical, baseUrl), { redirect: 'manual' });
    assert.equal(page.status, 200, canonical);
    assert.ok((await page.text()).includes(`rel="canonical" href="${origin}${canonical}"`), canonical);
  }
  const article = await (await fetch(new URL('/home-equity-loan-vs-second-mortgage/', baseUrl))).text();
  assert.ok(article.includes('href="/calculators/refinance-calculator/"'));
});

test('topical guides link directly to previously underlinked roundups', async () => {
  const links = [
    ['/best-llc-service/', '/best-business-insurance/'],
    ['/best-personal-loan-lenders/', '/best-credit-monitoring-services/'],
    ['/sofi-vs-wealthfront/', '/best-robo-advisors/'],
    ['/best-mortgage-loan-rates/', '/best-va-loan-rates/'],
  ];
  for (const [from, to] of links) {
    const response = await fetch(new URL(from, baseUrl));
    assert.equal(response.status, 200, from);
    assert.ok((await response.text()).includes(`href="${to}"`), `${from} links to ${to}`);
  }
});

test('checking-account comparison has one published URL linked from Savings', async () => {
  const path = '/best-banks-for-checking-accounts/';
  const category = await fetch(new URL('/savings/', baseUrl));
  assert.match(await category.text(), /href="\/best-banks-for-checking-accounts\/"/);

  const alias = await fetch(new URL(`/savings${path}`, baseUrl), { redirect: 'manual' });
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), path);

  const page = await fetch(new URL(path, baseUrl));
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<h1[^>]*>5 Best Banks for Checking Accounts in 2026<\/h1>/);
  assert.match(html, /<caption[^>]*>Monthly fees, checking APYs, and best uses by account<\/caption>/);
  assert.match(html, /<th scope="col"[^>]*>Checking APY<\/th>/);
  assert.match(html, /<td[^>]*><span[^>]*aria-hidden="true">Checking APY<\/span><span[^>]*><a href="https:\/\/www\.ally\.com\/bank\/interest-checking-account\/"[^>]*>0\.10%–0\.25%<\/a><\/span><\/td>/);

  const sitemap = await fetch(new URL('/sitemap.xml', baseUrl));
  const xml = await sitemap.text();
  assert.ok(xml.includes(`<loc>${origin}${path}</loc>`));
  assert.ok(!xml.includes(`<loc>${origin}/savings${path}</loc>`));
});

test('invoicing software guide is discoverable from Business and has both comparisons', async () => {
  const path = '/best-invoicing-software-for-small-businesses/';
  const category = await fetch(new URL('/business/', baseUrl));
  assert.ok((await category.text()).includes(`href="${path}"`));

  const alias = await fetch(new URL(`/business${path}`, baseUrl), { redirect: 'manual' });
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), path);

  const page = await fetch(new URL(path, baseUrl));
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<h1[^>]*>5 Best Invoicing Software for Small Businesses<\/h1>/);
  const softwareTable = html.match(/<caption[^>]*>Best invoicing software compared<\/caption>([\s\S]*?)<\/table>/)?.[1];
  assert.ok(softwareTable);
  assert.equal([...softwareTable.matchAll(/<th scope="row"/g)].length, 5);
  assert.match(html, /<h2 id="compare-products">Compare side by side<\/h2>/);
  assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));

  const sitemap = await fetch(new URL('/sitemap.xml', baseUrl));
  const xml = await sitemap.text();
  assert.ok(xml.includes(`<loc>${origin}${path}</loc>`));
  assert.ok(!xml.includes(`<loc>${origin}/business${path}</loc>`));
});

test('the California credit union guide is public and linked from Savings', async () => {
  const path = '/best-credit-unions-in-california/';
  const category = await fetch(new URL('/savings/', baseUrl));
  assert.ok((await category.text()).includes(`href="${path}"`));
  const alias = await fetch(new URL(`/savings${path}`, baseUrl), { redirect: 'manual' });
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), path);
  const page = await fetch(new URL(path, baseUrl));
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<h1[^>]*>7 Best Credit Unions in California for 2026<\/h1>/);
  assert.match(html, /<caption[^>]*>Best Credit Unions in California Compared<\/caption>/);
});

test('comparison guides link to their article sections in order', async () => {
  for (const path of [
    '/best-banks-for-checking-accounts/',
    '/best-invoicing-software-for-small-businesses/',
    '/best-credit-unions-in-california/',
  ]) {
    const html = await (await fetch(new URL(path, baseUrl))).text();
    const nav = html.match(/<nav[^>]*aria-labelledby="contents-title"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav, path);
    const links = [...nav.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
    const headings = [...html.matchAll(/<h2\b[^>]*id="([^"]+)"/g)]
      .map(match => match[1]).filter(id => id !== 'contents-title');
    if (path !== '/best-banks-for-checking-accounts/') {
      assert.deepEqual(links, ['top-picks', 'compare', 'compare-products', 'detailed-reviews', 'how-to-choose', 'methodology', 'faq', 'final-verdict']);
      assert.deepEqual(headings.filter(id => links.includes(id)), links);
      assert.match(html, /<details[^>]*><summary>On this page<\/summary><nav aria-label="Table of contents">/);
    } else {
      assert.deepEqual(links, headings, path);
    }
    assert.ok(!links.includes('quick-answer'), path);
  }
});

test('the new roundup batch renders its comparisons, editorial metadata, FAQs and sources', async () => {
  const articles = JSON.parse(readFileSync(new URL('../content/best-roundups.json', import.meta.url), 'utf8'));
  assert.equal(new Set(articles.map(article => article.path)).size, articles.length);

  for (const { path, category, picks, faq } of articles) {
    const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.equal([...html.matchAll(/class="editorial-byline"/g)].length, 1, path);
    const articleSchema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .flatMap(match => JSON.parse(match[1])['@graph'] ?? []).find(schema => schema['@type'] === 'Article');
    assert.ok(articleSchema?.datePublished, path);
    assert.ok(articleSchema.author?.name, path);
    assert.equal(articleSchema.author.url, origin + '/about/', path);
    const faqMarkup = html.match(/<section aria-labelledby="faq">([\s\S]*?)<\/section>/)?.[1];
    assert.ok(faqMarkup, path);
    assert.equal([...faqMarkup.matchAll(/<h3>/g)].length, 3, path);
    assert.equal([...faq.body.matchAll(/^### /gm)].length, 3, path);
    assert.match(html, /<h2 id="methodology">Research methodology<\/h2>/, path);
    assert.doesNotMatch(html, /<h[2-5][^>]*>(?:Official(?: research)? sources|Sources)<\/h[2-5]>/i, path);
    assert.match(html, /<h2 id="compare-products">Compare side by side<\/h2>/, path);
    for (const pick of picks) {
      assert.ok(html.includes(`id="${pick.id}"`) && html.includes(`href="${pick.product.replaceAll('&', '&amp;')}"`), `${path} ${pick.name}`);
    }

    const alias = await fetch(new URL(`/${category.slug}${path}`, baseUrl), { redirect: 'manual' });
    assert.equal(alias.status, 308, path);
    assert.equal(alias.headers.get('location'), path);
  }
});

test('student loans and other roundups use the shared ranked top picks rows', async () => {
  for (const path of ['/best-student-loans/', '/best-payroll-software-for-small-businesses/', '/best-banks-for-checking-accounts/']) {
    const response = await fetch(new URL(path, baseUrl));
    assert.equal(response.status, 200, path);
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const picks = html.match(/<section\b[^>]*data-top-picks[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(picks, path);
    assert.match(picks, /<ol\b[^>]*role="list"/, path);
    assert.match(picks, /data-featured="true"[^>]*>/, path);
    assert.match(picks.replaceAll('<!-- -->', ''), />#1 Our Pick</, path);
    assert.match(picks, /Read full review/, path);
    assert.match(picks, /href="#compare"/, path);
    if (path === '/best-student-loans/') {
      assert.match(picks, /Our Top Picks: Best Private Student Loans/);
      assert.match(picks, /Check rates/);
      assert.equal((picks.match(/data-featured="(?:true|false)"/g) ?? []).length, 5);
    }
  }
});

test('editorial pages keep contextual citations without standalone reference lists', async () => {
  const cases = [
    ['/best-payroll-software-for-small-businesses/', 'https://gusto.com/product/pricing'],
    ['/gusto-vs-quickbooks-payroll/', 'https://gusto.com/product/pricing'],
    ['/mortgage-apr-vs-interest-rate/', 'https://www.consumerfinance.gov/owning-a-home/compare/compare-loan-estimates/'],
    ['/calculators/texas-income-tax-calculator/', 'https://www.ssa.gov/oact/COLA/cbb.html'],
    ['/calculators/new-york-income-tax-calculator/', 'https://paidfamilyleave.ny.gov/cost'],
  ];
  for (const [path, citation] of cases) {
    const response = await fetch(new URL(path, baseUrl));
    assert.equal(response.status, 200, path);
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.doesNotMatch(html, /(?:id="sources"|href="#sources"|editorial-sources|retirement-source-list|researchSources)/, path);
    assert.doesNotMatch(html, /<(?:h[2-5]|summary)\b[^>]*>\s*(?:Official(?: research)? sources|Sources|Data and references|Authoritative sources|Sources for payroll pricing and features)\s*</i, path);
    assert.ok(html.includes(`href="${citation}"`), path);
    if (path.startsWith('/best-payroll')) {
      const table = html.match(/<section[^>]*aria-labelledby="compare"[^>]*>([\s\S]*?)<\/section>/)?.[1];
      assert.match(table ?? '', /<a href="https:\/\/gusto\.com\/product\/pricing"[^>]*>[^<]*\$49/);
      assert.ok(html.includes('href="/affiliate-disclosure/"'));
    }
  }
});

test('Texas income tax estimates annual liability at one canonical calculator route', async () => {
  const path = '/calculators/texas-income-tax-calculator/';
  const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
  assert.match(html, /Texas Income Tax Calculator 2026/);
  assert.match(html, /<article class="finance-article"><section[^>]+id="how-to-use"><h2>How to use this calculator<\/h2>/);
  assert.match(html, /"@type":"WebApplication"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /\$61,592\.50/);
  assert.match(html, /href="\/calculators\/texas-paycheck-calculator\/"/);
  assert.match(html, /href="https:\/\/www\.ssa\.gov\/oact\/COLA\/cbb\.html"/);
  const faqs = html.match(/<section[^>]*id="faq">([\s\S]*?)<\/section>/)?.[1] ?? '';
  assert.equal((faqs.match(/<summary>/g) ?? []).length, 3);
  const alias = await fetch(new URL('/taxes/texas-income-tax-calculator/', baseUrl), { redirect: 'manual' });
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), path);
  assert.equal((await fetch(new URL('/mortgages/texas-income-tax-calculator/', baseUrl))).status, 404);
  for (const listing of ['/taxes/', '/calculators/', '/calculators/texas-paycheck-calculator/']) {
    assert.ok((await (await fetch(new URL(listing, baseUrl))).text()).includes(`href="${path}"`), listing);
  }
  const sitemap = await (await fetch(new URL('/sitemap.xml', baseUrl))).text();
  assert.equal(sitemap.split(`<loc>${origin}${path}</loc>`).length, 2);
});

test('mortgage comparison batch has canonical pages, mortgage tools and exactly three FAQs', async () => {
  const articles = JSON.parse(readFileSync(new URL('../content/comparisons/mortgages/articles.json', import.meta.url), 'utf8'));
  const sitemap = await (await fetch(new URL('/sitemap.xml', baseUrl))).text();
  const directory = await (await fetch(new URL('/mortgages/', baseUrl))).text();
  assert.equal(articles.length, 9);
  for (const { path, references } of articles) {
    const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`), path);
    assert.ok(sitemap.includes(`<loc>${origin}${path}</loc>`), path);
    assert.ok(directory.includes(`href="${path}"`), path);
    for (const id of ['at-a-glance', 'quick-answer', 'scorecard', 'pros-and-cons', 'mortgage-comparison-calculator', 'recommendation', 'calculation-methodology', 'verdict']) {
      assert.ok(html.includes(`id="${id}"`), `${path} ${id}`);
    }
    assert.match(html, /"@type":"Article"/, path);
    assert.match(html, /"@type":"BreadcrumbList"/, path);
    const faq = html.match(/<section id="faq">([\s\S]*?)<\/section>/)?.[1];
    assert.equal((faq?.match(/<summary>/g) ?? []).length, 3, path);
    assert.ok(references.every(({ url }) => html.includes(`href="${url}"`)), path);
    assert.doesNotMatch(html, /<section id="pricing"|rel="sponsored"/, path);
  }
});

test('Dubsado vs HoneyBook serves the canonical comparison, pricing and exactly three FAQs in HTML', async () => {
  const path = '/dubsado-vs-honeybook/';
  const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
  assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
  const table = html.match(/<table[^>]*>[\s\S]*?Product features and pricing at a glance[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  for (const value of ['$35/mo', '$36/mo', '$55/mo', '$59/mo', '$335', '$348', '0.8%', '1.5%', '21 days', '30 days']) {
    assert.ok(table.includes(value), value);
  }
  assert.match(table, /href="https:\/\/www\.dubsado\.com\/pricing">\$35\/mo<\/a>/);
  assert.match(table, /href="https:\/\/www\.honeybook\.com\/pricing">30 days<\/a>/);
  const chart = html.match(/<figure[^>]*>[\s\S]*?Annual cost with 12 monthly payments[\s\S]*?<\/figure>/)?.[0];
  assert.ok(chart);
  for (const value of ['$420', '$432', '$660', '$708']) assert.ok(chart.includes(value), value);
  const faq = html.match(/<section id="faq">([\s\S]*?)<\/section>/)?.[1];
  assert.equal([...faq.matchAll(/<summary>/g)].length, 3);
  assert.doesNotMatch(html, /"@type":"(?:AggregateRating|Review)"|id="evidence"/);
  assert.ok(table.includes('href="https://www.dubsado.com/"') && table.includes('href="https://www.honeybook.com/"'));
  assert.match(html, /id="scorecard"/);
  assert.match(html, /<section id="quick-answer"[^>]*>[\s\S]*?<\/section><section id="pros-and-cons">/);
  const pricing = html.match(/<section id="pricing"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(pricing);
  assert.match(pricing, /href="https:\/\/www\.dubsado\.com\/pricing">Premier<\/a>/);
  assert.match(pricing, /href="https:\/\/www\.honeybook\.com\/pricing">Essentials<\/a>/);
  const fees = html.match(/<section id="payment-processing"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(fees);
  assert.match(fees, /href="https:\/\/help\.dubsado\.com\/[^"]+dubsado-payments-processing-fees">0\.8%<\/a>/);
  assert.match(fees, /href="https:\/\/www\.honeybook\.com\/blog\/honeybook-payment-fees">2\.9% \+ \$0\.25<\/a>/);
  assert.doesNotMatch(html, />\s*(?:Plan details|Fee details|Comparison sources)\s*</);
  const features = html.match(/<section id="features">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(features);
  assert.match(features, /Client and project management<\/th><td><a href="https:\/\/www\.dubsado\.com\/pricing">Both plans<\/a><\/td><td><a href="https:\/\/www\.honeybook\.com\/pricing">All plans<\/a><\/td>/);
  assert.doesNotMatch(features, /<input\b|<button\b|Pricing and plan comparison|Pricing and plans/);
  assert.doesNotMatch(html, /(?:id|href)="#?methodology"|Research methodology and sources/);
  assert.match(html, /property="og:image" content="[^"]*dubsado-vs-honeybook\/social-card\//);
  assert.match(html, /"dateModified":"2026-12-11"/);
  assert.match(html, /rel="author"[^>]*href="\/authors\/david-odoi\/"/);
  assert.doesNotMatch(html, /Compare annual software and payment costs|id="cost-calculator"/);
  const socialCard = await fetch(new URL(`${path}social-card/`, baseUrl));
  assert.equal(socialCard.status, 200);
  assert.match(socialCard.headers.get('content-type'), /image\/png/);

});

test('every sitemap entry is indexable, self-canonical, and reachable from the homepage', async () => {
  const response = await fetch(new URL('/sitemap.xml', baseUrl));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /xml/);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.ok(urls.length > 20);
  assert.equal(new Set(urls).size, urls.length);
  const titles = new Set();
  const internalLinks = new Map();
  for (const location of urls) {
    const url = new URL(location);
    assert.equal(url.origin, origin);
    assert.equal(url.search, ''); assert.equal(url.hash, '');
    assert.notEqual(url.pathname, '/search/');
    const page = await fetch(new URL(url.pathname, baseUrl), { redirect: 'manual' });
    assert.equal(page.status, 200, location);
    assert.doesNotMatch(page.headers.get('x-robots-tag') || '', /noindex/i, location);
    const html = await page.text();
    assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/i, location);
    assert.doesNotMatch(html, /This calculator is being built|<h1>Page not found<\/h1>/, location);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    assert.equal(canonical, location, location);
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
    assert.ok(title && !titles.has(title), `${location} has a distinct page title`);
    titles.add(title);
    assert.match(html, /<meta name="description" content="[^"]+"/, location);
    if (!['/contact/', '/authors/david-odoi/'].includes(url.pathname)) {
      const titleEnd = html.indexOf('</h1>');
      assert.ok(titleEnd >= 0, location);
      const byline = html.slice(titleEnd, titleEnd + 4500).match(/class="editorial-byline"[^>]*>[\s\S]*?(<a[^>]*>)/)?.[1];
      assert.ok(byline?.includes('rel="author"') && /href="(\/about\/|\/authors\/david-odoi\/)"/.test(byline), `${location} has a linked byline near the title`);
    }
    if (url.pathname.endsWith('-calculator/')) {
      assert.equal([...html.matchAll(/class="editorial-byline"/g)].length, 1, location);
      assert.doesNotMatch(html, /By David ·/, location);
      assert.match(html, /id="calculation-methodology"/, location);
      assert.match(html, /<dt>Worked example<\/dt>/, location);
    }
    const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.doesNotMatch(markup, /\b(?:not verified|verification pending|not confirmed)\b|>\s*not provided[.!]?\s*</i, location);
    internalLinks.set(location, [...markup.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)]
      .map((match) => new URL(match[1], location))
      .filter((target) => target.origin === origin && !target.search)
      .map((target) => new URL(target.pathname, origin).href));
  }

  const reachable = new Set([`${origin}/`]);
  for (const page of reachable) {
    for (const target of internalLinks.get(page) ?? []) {
      if (internalLinks.has(target)) reachable.add(target);
    }
  }
  assert.deepEqual(urls.filter((page) => !reachable.has(page)), [], 'every sitemap page has a path from the homepage');
});

test('homepage exposes the new icon formats and working calculator labels', async () => {
  const html = await (await fetch(new URL('/', baseUrl))).text();
  assert.match(html, /Calculators ready to use/);
  assert.match(html, /Popular calculators/);
  assert.doesNotMatch(html, /Calculators on the way|Calculators planned/);
  assert.match(html, /href="\/favicon\.ico\?v=money-1"/);
  assert.match(html, /href="\/favicon\.png\?v=money-1"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.ok(html.includes('<meta name="google-site-verification" content="f3Vd7topcQTp-5X6zpLxNf8RNBpGoPfeDUwA7nLEeuk"'));
  for (const path of ['/favicon.ico', '/favicon.png', '/apple-touch-icon.png']) {
    const response = await fetch(new URL(path, baseUrl));
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /image\//, path);
    assert.ok((await response.arrayBuffer()).byteLength > 100, path);
  }
});

test('Arizona retirement guide publishes at one canonical URL from the retirement directory', async () => {
  const path = '/best-places-to-retire-in-arizona/';
  const [page, retirement, sitemap] = await Promise.all([
    fetch(new URL(path, baseUrl), { redirect: 'manual' }),
    fetch(new URL('/retirement/', baseUrl)),
    fetch(new URL('/sitemap.xml', baseUrl)),
  ]);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${path}"`));
  assert.match(html, /<h1>10 Places to Consider for Retirement in Arizona<\/h1>/);
  assert.doesNotMatch(html, /noindex|Editorial preview|Verification pending/);
  assert.match(html, /"@type":"ItemList"[^<]*"itemListOrder":"https:\/\/schema.org\/ItemListUnordered"/);
  assert.ok((await retirement.text()).includes(`href="${path}"`));
  assert.equal((await sitemap.text()).split(`<loc>${origin}${path}</loc>`).length, 2);
});


test('the credit union pilot separates attribution, update dates and source verification', async () => {
  const path = '/best-credit-unions-in-california/';
  const html = await (await fetch(new URL(path, baseUrl))).text();
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  const article = schemas.flatMap(schema => schema['@graph'] ?? [schema]).find(schema => schema['@type'] === 'Article');
  assert.equal(article.mainEntityOfPage, origin + path);
  assert.equal(article.author['@type'], 'Organization');
  assert.equal(article.author.name, 'MicroFinancePost');
  assert.equal(article.datePublished, '2026-11-27');
  assert.equal(article.dateModified, '2026-12-11');
  assert.doesNotMatch(html, /Verification pending|Not verified/);
  assert.doesNotMatch(html, /Reviewed by|Accessed <time/);
  assert.match(html, /www\.golden1\.com\/checking\/free-checking-account/);
  assert.match(html, /id="methodology"/);
});

test('the founder profile has Person and ProfilePage markup without invented attribution', async () => {
  const path = '/authors/david-odoi/';
  const html = await (await fetch(new URL(path, baseUrl))).text();
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  const profile = schemas.find(schema => schema['@type'] === 'ProfilePage');
  assert.equal(profile.url, origin + path);
  assert.equal(profile.mainEntity['@type'], 'Person');
  assert.equal(profile.mainEntity.name, 'David Odoi');
  assert.equal(profile.mainEntity.jobTitle, 'Founder and finance analyst');
  assert.ok(schemas.some(schema => schema['@type'] === 'Organization' && schema.founder?.name === 'David Odoi'));
  assert.doesNotMatch(html, /Certified Financial Advisor/);
  assert.match(html, /Published calculator guides/);
  assert.match(html, /href="\/home-equity\/heloc-payment-calculator\/"/);

  const calculator = await (await fetch(new URL('/home-equity/heloc-payment-calculator/', baseUrl))).text();
  assert.match(calculator, /<a(?=[^>]*href="\/authors\/david-odoi\/")(?=[^>]*rel="author")[^>]*>David Odoi<\/a>/);
  assert.match(calculator, /"author":\{"@type":"Person","name":"David Odoi"/);
  assert.match(calculator, /Founder and finance analyst/);
  assert.doesNotMatch(calculator, /By David ·|software developer|computer science/i);
});


test('the online bank roundup is linked from Savings and publishes one canonical article', async () => {
  const path = '/best-online-bank-accounts/';
  const [category, article, alias, sitemap] = await Promise.all([
    fetch(new URL('/savings/', baseUrl)),
    fetch(new URL(path, baseUrl)),
    fetch(new URL(`/savings${path}`, baseUrl), { redirect: 'manual' }),
    fetch(new URL('/sitemap.xml', baseUrl)),
  ]);
  assert.equal(article.status, 200);
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), path);
  assert.ok((await category.text()).includes(`href="${path}"`));
  assert.ok((await sitemap.text()).includes(`<loc>${origin}${path}</loc>`));
  const html = await article.text();
  assert.match(html, /<h1[^>]*>Best Online Bank Accounts for 2026<\/h1>/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /id="compare-products"/);
  assert.match(html, /Banking rate sheet/);
  assert.doesNotMatch(html, /utm_source=chatgpt|Editor.s pre-publication checklist/);
  assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
});

test('the state income tax draft batch has canonical pages with instructions directly after the calculator', async () => {
  const codes = 'alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii idaho illinois indiana iowa kansas kentucky louisiana maine maryland massachusetts michigan minnesota mississippi missouri montana nevada new-hampshire new-jersey new-mexico new-york north-dakota ohio oklahoma oregon pennsylvania rhode-island south-carolina south-dakota'.split(' ');
  const sitemap = await (await fetch(new URL('/sitemap.xml', baseUrl))).text();
  for (const code of codes) {
    const path = `/calculators/${code}-income-tax-calculator/`;
    const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`), path);
    assert.ok(sitemap.includes(`<loc>${origin}${path}</loc>`), path);
    assert.match(html, /<article class="finance-article"><section[^>]+id="how-to-use"><h2>How to use this calculator<\/h2>/, path);
    assert.equal((html.match(/<section[^>]+id="faq">([\s\S]*?)<\/section>/)?.[1].match(/<summary>/g) ?? []).length, 3, path);
    const alias = await fetch(new URL(`/taxes/${code}-income-tax-calculator/`, baseUrl), { redirect: 'manual' });
    assert.equal(alias.status, 308, path);
    assert.equal(alias.headers.get('location'), path);
  }
});

test('Tennessee income tax is rendered at one canonical URL and links to live calculators', async () => {
  const path = '/calculators/tennessee-income-tax-calculator/';
  const response = await fetch(new URL(path, baseUrl), { redirect: 'manual' });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'));
  assert.match(html, /Tennessee Income Tax Calculator 2026–2027/);
  assert.match(html, /David Odoi/);
  assert.match(html, /"@type":"WebApplication"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /Tennessee does not impose personal state income tax\./);
  assert.match(html, /\$61,592\.50/);
  assert.match(html, /\$183,621\.40/);
  assert.match(html, /href="https:\/\/www\.irs\.gov\/irb\/2026-48_irb"/);
  const faqs = html.match(/<section[^>]*id="faq">([\s\S]*?)<\/section>/)?.[1] ?? '';
  assert.equal((faqs.match(/<summary>/g) ?? []).length, 3);

  const alias = await fetch(new URL('/taxes/tennessee-income-tax-calculator/', baseUrl), { redirect: 'manual' });
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), path);
  const sitemap = await (await fetch(new URL('/sitemap.xml', baseUrl))).text();
  assert.equal(sitemap.split('<loc>' + origin + path + '</loc>').length, 2);
  for (const listing of ['/taxes/', '/calculators/', '/calculators/tennessee-paycheck-calculator/']) {
    const listingHtml = await (await fetch(new URL(listing, baseUrl))).text();
    assert.ok(listingHtml.includes('href="' + path + '"'), listing);
  }
  const related = [
    'tennessee-paycheck-calculator', 'tennessee-mortgage-calculator', 'south-dakota-income-tax-calculator',
    'kentucky-income-tax-calculator', 'georgia-income-tax-calculator', 'income-tax-calculator', '1099-tax-calculator',
  ];
  await Promise.all(related.map(async slug => {
    const path = '/calculators/' + slug + '/';
    assert.ok(html.includes('href="' + path + '"'), path);
    assert.equal((await fetch(new URL(path, baseUrl), { redirect: 'manual' })).status, 200, path);
  }));
});
