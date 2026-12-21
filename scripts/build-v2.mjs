#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const SITE_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(SITE_DIR, rel), "utf8"));
const readText = (rel) => fs.readFileSync(path.join(SITE_DIR, rel), "utf8");
const writeOut = (rel, content) => {
  const full = path.join(SITE_DIR, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
};

const site = readJson("data/site.json");
const productsData = readJson("data/products.json");
const wpData = readJson("data/white-papers.json");
const guidesData = readJson("data/guides.json");
const regionsData = readJson("data/regions.json");
const i18nData = readJson("data/i18n-regions.json");

const BASE_URL = site.baseUrl; // https://openfar-os.github.io/pillow-brand-preview
const PROD_URL = site.productionUrl; // https://iqcradle.com
const allCanonicalPaths = [];

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Preserve key legacy blocks before overwriting legacy root .html redirects
// Store extracted fragments in data/.preserved-fragments.json so re-running build-v2.mjs is 100% idempotent!
const fragPath = path.join(SITE_DIR, "data/.preserved-fragments.json");
let fragments = {};
if (fs.existsSync(fragPath)) {
  fragments = JSON.parse(fs.readFileSync(fragPath, "utf8"));
} else {
  const legacyAboutHtml = fs.existsSync(path.join(SITE_DIR, "about.html")) ? readText("about.html") : "";
  const legacyStudioHtml = fs.existsSync(path.join(SITE_DIR, "studio.html")) ? readText("studio.html") : "";
  const legacySpecsHtml = fs.existsSync(path.join(SITE_DIR, "specs.html")) ? readText("specs.html") : "";

  const extractBetween = (html, startStr, endStr) => {
    const s = html.indexOf(startStr);
    if (s === -1) return "";
    const e = html.indexOf(endStr, s);
    return e === -1 ? "" : html.slice(s, e);
  };

  fragments = {
    globalMap: extractBetween(legacyAboutHtml, '<section class="global" id="global-map">', '</section>')
      ? extractBetween(legacyAboutHtml, '<section class="global" id="global-map">', '</section>') + "</section>"
      : "",
    studioExtras: extractBetween(legacyStudioHtml, '<section class="philo iq-lab-sec"', '<footer'),
    specsPanel: extractBetween(legacySpecsHtml, '<section class="specs"', '</section>')
      ? extractBetween(legacySpecsHtml, '<section class="specs"', '</section>') + "</section>"
      : ""
  };
  fs.writeFileSync(fragPath, JSON.stringify(fragments), "utf8");
}

function prefixAssets(html, root) {
  if (!root || !html) return html || "";
  return html
    .replace(/(src|srcset|href)="assets\//g, `$1="${root}assets/`)
    .replace(/href="products\.html"/g, `href="${root}products/"`)
    .replace(/href="studio\.html"/g, `href="${root}3d-studio/"`)
    .replace(/href="specs\.html"/g, `href="${root}technology/"`)
    .replace(/href="white-papers\.html"/g, `href="${root}white-papers/"`)
    .replace(/href="about\.html"/g, `href="${root}about/"`)
    .replace(/href="partners\.html"/g, `href="${root}partners/"`)
    .replace(/href="contact\.html"/g, `href="${root}support/"`)
    .replace(/href="fit\.html"/g, `href="${root}fit/"`);
}

function rootPrefixFor(dirRel) {
  if (!dirRel || dirRel === "/") return "";
  const depth = dirRel.replace(/^\/+|\/+$/g, "").split("/").length;
  return "../".repeat(depth);
}

function orgSchema() {
  return {
    "@type": "Organization",
    "@id": `${BASE_URL}/#organization`,
    name: site.brand,
    url: `${BASE_URL}/`,
    logo: `${BASE_URL}/assets/iqcradle-logo.svg`,
    slogan: site.slogans.hero,
    description: "Singapore-headquartered brand for personalized 3D-printed zoned-lattice ergonomics across sleep, footwear, seating and clinical orthotics.",
    address: { "@type": "PostalAddress", addressLocality: "Singapore", addressCountry: "SG" },
    contactPoint: [
      { "@type": "ContactPoint", contactType: "general inquiries", email: site.emails.general },
      { "@type": "ContactPoint", contactType: "sales", email: site.emails.sales },
      { "@type": "ContactPoint", contactType: "customer support", email: site.emails.support }
    ]
  };
}

function breadcrumbSchema(crumbs) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: c.name,
      item: `${BASE_URL}${c.path}`
    }))
  };
}

const FOOTER_GROUPS = [
  {
    title: "Products",
    links: [
      { label: "All Products", href: "products/" },
      { label: "Contour Pillow", href: "products/contour-pillow/" },
      { label: "Custom 3D Insoles", href: "products/insoles/" },
      { label: "Seat Cushions", href: "products/seat-cushion/" },
      { label: "Spinal Braces", href: "products/spinal-braces/" },
      { label: "External Fixation", href: "products/external-fixation/" },
      { label: "Prosthetics", href: "products/prosthetics/" }
    ]
  },
  {
    title: "Technology & Research",
    links: [
      { label: "3D Studio", href: "3d-studio/" },
      { label: "Technology Center", href: "technology/" },
      { label: "Lattice Engineering", href: "technology/lattice/" },
      { label: "Materials & Safety", href: "technology/materials/" },
      { label: "White Papers", href: "white-papers/" },
      { label: "Ergonomics Guides", href: "guides/" }
    ]
  },
  {
    title: "Fit & Support",
    links: [
      { label: "Find Your Fit", href: "fit/" },
      { label: "Pillow Fit Matching", href: "fit/pillow/" },
      { label: "Insole Fit Matching", href: "fit/insoles/" },
      { label: "Support Center", href: "support/" },
      { label: "Shipping & Delivery", href: "shipping/" },
      { label: "Returns & Warranty", href: "returns/" }
    ]
  },
  {
    title: "Company & Partners",
    links: [
      { label: "About IQCradle", href: "about/" },
      { label: "Global Footprint", href: "about/#global-map" },
      { label: "Global Partners", href: "partners/" },
      { label: "Clinics & Specialists", href: "partners/#clinics" },
      { label: "Become a Partner", href: "partners/#become-partner" }
    ]
  }
];

function renderHeader(root, activeKey) {
  const navLinks = site.nav
    .map(n => {
      const cls = n.id === activeKey ? ' class="active" aria-current="page"' : "";
      return `<a href="${root}${n.href}"${cls}>${esc(n.label)}</a>`;
    })
    .join("");
  return `<header class="nav" id="nav">
  <a class="brand" href="${root || "./"}" aria-label="IQCradle Home">
    <img src="${root}assets/iqcradle-logo.svg" width="144" height="28" alt="IQCradle">
  </a>
  <nav class="nav-links" aria-label="Primary navigation">${navLinks}</nav>
  <div class="nav-right">
    <a class="btn btn-sm" href="${root}${site.cta.href}">${esc(site.cta.label)}</a>
    <button class="hamburger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer"><span></span><span></span></button>
  </div>
</header>`;
}

function renderDrawer(root) {
  return `<div class="drawer" id="drawer" aria-hidden="true">
  <a class="drawer-top" href="${root}products/">Products</a>
  <div class="drawer-sub">
    <a href="${root}products/contour-pillow/">Contour Pillow</a>
    <a href="${root}products/insoles/">3D Insoles</a>
    <a href="${root}products/seat-cushion/">Seat Cushion</a>
    <a href="${root}products/spinal-braces/">Spinal Braces</a>
    <a href="${root}products/external-fixation/">External Fixation</a>
    <a href="${root}products/prosthetics/">Prosthetics</a>
  </div>
  <a class="drawer-top" href="${root}3d-studio/">3D Studio</a>
  <a class="drawer-top" href="${root}technology/">Technology</a>
  <div class="drawer-sub">
    <a href="${root}technology/lattice/">Lattice Engineering</a>
    <a href="${root}technology/materials/">Materials &amp; Safety</a>
  </div>
  <a class="drawer-top" href="${root}white-papers/">White Papers</a>
  <a class="drawer-top" href="${root}guides/">Guides</a>
  <a class="drawer-top" href="${root}about/">About</a>
  <a class="drawer-top" href="${root}partners/">Global Partners</a>
  <a class="drawer-top" href="${root}support/">Support</a>
  <div class="drawer-sub">
    <a href="${root}shipping/">Shipping</a>
    <a href="${root}returns/">Returns &amp; Warranty</a>
  </div>
  <a class="drawer-cta" href="${root}fit/">Find Your Fit →</a>
</div>`;
}

function renderFooter(root) {
  const cols = FOOTER_GROUPS
    .map(g => `<div class="footer-v2-col"><h3>${esc(g.title)}</h3><ul>${g.links
      .map(l => `<li><a href="${root}${l.href}">${esc(l.label)}</a></li>`)
      .join("")}</ul></div>`)
    .join("");
  return `<footer class="footer-v2">
  <div class="footer-v2-grid">
    <div class="footer-v2-brand">
      <a href="${root || "./"}" aria-label="IQCradle Home"><img src="${root}assets/iqcradle-logo-dark.svg" width="154" height="30" alt="IQCradle"></a>
      <p><strong>${esc(site.slogans.hero)}</strong><br>${esc(site.slogans.philosophy)}</p>
      <p>${esc(site.positioning)} · Singapore Headquarters</p>
      <p><a href="mailto:${site.emails.general}" style="color:#62C4E3">${site.emails.general}</a> · <a href="mailto:${site.emails.support}" style="color:#62C4E3">${site.emails.support}</a></p>
    </div>
    ${cols}
  </div>
  <div class="footer-v2-bottom">
    <span>© 2026 IQCradle · Personalized Ergonomics Technology. All rights reserved.</span>
    <span>Singapore · Shenzhen · Wuhan · Japan · Malaysia</span>
  </div>
</footer>`;
}

function renderBreadcrumbs(root, crumbs) {
  return `<nav class="v2-crumbs" aria-label="Breadcrumb">${crumbs
    .map((c, i) =>
      i === crumbs.length - 1
        ? `<span aria-current="page">${esc(c.name)}</span>`
        : `<a href="${c.path === "/" ? (root || "./") : root + c.path.replace(/^\//, "")}">${esc(c.name)}</a><span aria-hidden="true">/</span>`
    )
    .join("")}</nav>`;
}

function renderPage({
  dirPath,
  title,
  description,
  activeNav,
  bodyClass = "subpage",
  crumbs = [],
  extraSchema = [],
  headExtra = "",
  bodyHtml = "",
  scriptsExtra = ""
}) {
  const cleanDir = dirPath.endsWith("/") ? dirPath : dirPath + "/";
  const root = rootPrefixFor(cleanDir);
  const canonicalUrl = `${BASE_URL}${cleanDir}`;
  allCanonicalPaths.push(cleanDir);

  const graph = [
    orgSchema(),
    { "@type": "WebSite", "@id": `${BASE_URL}/#website`, url: `${BASE_URL}/`, name: site.brand, publisher: { "@id": `${BASE_URL}/#organization` }, inLanguage: "en" },
    ...(crumbs.length ? [breadcrumbSchema(crumbs)] : []),
    ...extraSchema
  ];

  const hreflangLinks = i18nData.enabled
    ? i18nData.locales.map(l => `<link rel="alternate" hreflang="${l.hreflang}" href="${l.baseUrl}${cleanDir}">`).join("\n")
    : "";

  return `<!doctype html>
<html lang="en" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#102B43">
<link rel="canonical" href="${canonicalUrl}">
${hreflangLinks}
<meta property="og:type" content="website">
<meta property="og:site_name" content="IQCradle">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="${BASE_URL}/assets/og-cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${BASE_URL}/assets/og-cover.jpg">
<link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${root}assets/fonts/inter.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="${root}styles.css">
${headExtra}
<script type="application/ld+json">
${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)}
</script>
</head>
<body class="${bodyClass}" data-page="${activeNav}">
${renderHeader(root, activeNav)}
${renderDrawer(root)}
<main id="main">
${bodyHtml}
</main>
${renderFooter(root)}
<script src="${root}assets/analytics-config.js" defer></script>
<script src="${root}main.js" defer></script>
${scriptsExtra}
</body>
</html>`;
}

// -----------------------------------------------------------------------------
// 1. SYNC ROOT index.html (preserve 100% Hero/3D scroll/Philosophy/Manifesto)
// -----------------------------------------------------------------------------
{
  let homeHtml = readText("index.html");
  if (!homeHtml.includes('data-root=""')) {
    homeHtml = homeHtml.replace('<html lang="en">', '<html lang="en" data-root="">');
  }
  homeHtml = homeHtml
    .replace(/<header class="nav" id="nav">[\s\S]*?<\/header>/, renderHeader("", "home"))
    .replace(/<(?:div|nav) class="(?:drawer|menu)" id="(?:drawer|menu)"[\s\S]*?<\/(?:div|nav)>/, renderDrawer(""))
    .replace(/<footer[\s\S]*?<\/footer>/, renderFooter(""))
    .replace(/href="products\.html"/g, 'href="products/"')
    .replace(/href="studio\.html"/g, 'href="3d-studio/"')
    .replace(/href="specs\.html"/g, 'href="technology/"')
    .replace(/href="white-papers\.html"/g, 'href="white-papers/"')
    .replace(/href="about\.html"/g, 'href="about/"')
    .replace(/href="partners\.html"/g, 'href="partners/"')
    .replace(/href="contact\.html"/g, 'href="support/"')
    .replace(/href="fit\.html"/g, 'href="fit/"')
    .replace(/href="fit\.html\?fit=pillow"/g, 'href="fit/pillow/"')
    .replace(/href="fit\.html\?fit=insole"/g, 'href="fit/insoles/"');
  if (!homeHtml.includes("analytics-config.js")) {
    homeHtml = homeHtml.replace('<script src="main.js"', '<script src="assets/analytics-config.js" defer></script>\n<script src="main.js"');
  }
  writeOut("index.html", homeHtml);
  allCanonicalPaths.push("/");
}

// -----------------------------------------------------------------------------
// 2. PRODUCTS HUB (/products/) + ALL 6 DEDICATED PDPs
// -----------------------------------------------------------------------------
{
  const root = "../";
  const everyday = productsData.products.filter(p => p.category === "everyday-comfort");
  const clinical = productsData.products.filter(p => p.category === "clinical-mobility");

  const card = (p) => `<article class="v2-card">
    <div class="v2-card-media"><img src="${root}${p.heroImage}" alt="${esc(p.heroAlt)}" loading="lazy" decoding="async" width="800" height="500"></div>
    <span class="v2-badge">${esc(p.eyebrow)}</span>
    <h3>${esc(p.name)}</h3>
    <p>${esc(p.summary)}</p>
    <a class="v2-link-arrow" href="${root}products/${p.slug}/">Explore ${esc(p.shortName)} →</a>
  </article>`;

  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Products", path: "/products/" }])}
    <span class="v2-kicker">Product Architecture</span>
    <h1>Personalized 3D-Printed Ergonomics.</h1>
    <p class="v2-lead">Two cohesive product divisions built on the same zoned elastomeric lattice platform: Everyday Comfort for daily sleep, gait, and seating, and Clinical &amp; Mobility for patient-specific orthotic care.</p>
  </div></section>
  <section class="v2-sec" id="everyday-comfort"><div class="v2-wrap">
    <span class="v2-kicker">Division 01</span>
    <h2 class="v2-h2">Everyday Comfort</h2>
    <p class="v2-sub">Breathable, washable, zoned-lattice support engineered for daily rest, movement, and sitting.</p>
    <div class="v2-grid-4">
      ${everyday.map(card).join("")}
      <article class="v2-card" style="background:#FAF8F4;border-style:dashed">
        <div class="v2-card-media"><img src="${root}assets/lattice-macro.webp" alt="IQCradle Lumbar Support planned release lattice preview" loading="lazy" decoding="async" width="800" height="500"></div>
        <span class="v2-badge v2-badge-muted">Planned Release</span>
        <h3>Lumbar Support</h3>
        <p>Parametric lower-back lattice support engineered for office chairs and long-distance seating. Reserved in our Everyday Comfort roadmap.</p>
        <a class="v2-link-arrow" href="${root}support/#contact">Register interest →</a>
      </article>
    </div>
  </div></section>
  <section class="v2-sec v2-sec-alt" id="clinical-mobility"><div class="v2-wrap">
    <span class="v2-kicker">Division 02</span>
    <h2 class="v2-h2">Clinical &amp; Mobility</h2>
    <p class="v2-sub">Contactless 3D-scanned, ventilated patient-specific orthotics and mobility shells built for specialist clinics.</p>
    <div class="v2-grid-3">${clinical.map(card).join("")}</div>
  </div></section>`;

  writeOut("products/index.html", renderPage({
    dirPath: "/products/",
    title: "Products — IQCradle Everyday Comfort & Clinical Orthotics",
    description: "Explore IQCradle 3D-printed zoned-lattice Contour Pillows, Custom 3D Insoles, Seat Cushions, Spinal Braces, External Fixation, and Prosthetics.",
    activeNav: "products",
    crumbs: [{ name: "Home", path: "/" }, { name: "Products", path: "/products/" }],
    bodyHtml
  }));
}

for (const p of productsData.products) {
  const dirPath = `/products/${p.slug}/`;
  const root = "../../";
  const relatedGuides = guidesData.guides.filter(g => (p.relatedGuides || []).includes(g.slug));
  const relatedPapers = wpData.papers.filter(w => (p.relatedPapers || []).includes(w.slug));
  const configs = p.configurations || [];
  const zones = p.structureZones || [];
  const scenarios = p.scenarios || [];
  const galleryItems = [{ src: p.heroImage, alt: p.heroAlt }, ...(p.altImage ? [{ src: p.altImage, alt: p.name + " detail view" }] : [])];

  const productSchema = {
    "@type": configs.length ? "ProductGroup" : "Product",
    name: p.name,
    description: p.summary,
    brand: { "@type": "Brand", name: "IQCradle" },
    image: `${BASE_URL}/${p.heroImage}`,
    url: `${BASE_URL}${dirPath}`,
    category: p.eyebrow
  };

  const faqSchema = (p.faqs && p.faqs.length) ? [{
    "@type": "FAQPage",
    mainEntity: p.faqs.map(f => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a }
    }))
  }] : [];

  const galleryHtml = `<div class="pdp-gallery">
    <div class="pdp-main-img"><img src="${root}${p.heroImage}" alt="${esc(p.heroAlt)}" fetchpriority="high" width="960" height="720"></div>
    ${galleryItems.length > 1 ? `<div class="pdp-thumbs">${galleryItems.map((g, i) => `<button type="button" class="pdp-thumb${i === 0 ? " active" : ""}"><img src="${root}${g.src}" alt="${esc(g.alt)}" loading="lazy" width="320" height="240"></button>`).join("")}</div>` : ""}
  </div>`;

  const skuTableHtml = configs.length ? `<section class="v2-sec v2-sec-alt" id="configurations"><div class="v2-wrap">
    <span class="v2-kicker">Section 08 · Model &amp; Configuration Comparison</span>
    <h2 class="v2-h2">${configs.length} Precision-Matched Configurations</h2>
    <p class="v2-sub">Every Tier 1 assessment maps deterministically to one of these ${configs.length} production SKUs — zero guesswork and zero phantom model codes.</p>
    <div class="v2-table-wrap"><table class="v2-table">
      <thead><tr><th>SKU Code</th><th>Configuration</th><th>Firmness</th><th>Profile</th><th>Best Suited For</th></tr></thead>
      <tbody>${configs.map(s => `<tr><td><strong>${esc(s.sku)}</strong></td><td>${esc(s.name || s.label)}</td><td>${esc(s.firmness || s.feel)}</td><td>${esc(s.loft || s.arch || s.profile)}</td><td>${esc(s.bestFor || s.idealFor || "")}</td></tr>`).join("")}</tbody>
    </table></div>
  </div></section>` : "";

  const zonesHtml = zones.length ? `<section class="v2-sec" id="structure"><div class="v2-wrap">
    <span class="v2-kicker">Section 06 · Internal Structure &amp; Zoned Support</span>
    <h2 class="v2-h2">Multi-Density Continuous Lattice Architecture</h2>
    <div class="v2-grid-3">${zones.map(z => `<div class="v2-card"><span class="v2-badge">${esc(z.role || z.density || "Zone")}</span><h3>${esc(z.name || z.zone)}</h3><p>${esc(z.detail || z.desc)}</p></div>`).join("")}</div>
  </div></section>` : "";

  const scenariosHtml = scenarios.length ? `<section class="v2-sec v2-sec-alt" id="scenarios"><div class="v2-wrap">
    <span class="v2-kicker">Section 04 · Usage Scenarios</span>
    <h2 class="v2-h2">Engineered for Real Daily Demands</h2>
    <div class="v2-grid-2">${scenarios.map(s => `<div class="v2-card"><h3>${esc(typeof s === "string" ? s : s.title)}</h3>${typeof s === "object" && s.desc ? `<p>${esc(s.desc)}</p>` : ""}</div>`).join("")}</div>
  </div></section>` : "";

  const tierExplainHtml = p.fitComparison ? `<section class="v2-sec" id="fit-tiers"><div class="v2-wrap">
    <span class="v2-kicker">Section 07 · Personalized Fit vs. Bespoke 3D Scan</span>
    <h2 class="v2-h2">Two Clear Paths to Your Ideal Fit</h2>
    <div class="v2-grid-2">
      <div class="v2-card"><span class="v2-badge">Tier 1 · Standard Matched Fit</span><h3>${esc(p.fitComparison.tier1Title || "Personalized Fit Matching")}</h3><p>${esc(p.fitComparison.tier1Text || p.fitComparison.tier1 || "")}</p>${p.fitUrl ? `<a class="v2-link-arrow" href="${root}${p.fitUrl}">Start 5-Factor Fit Matching →</a>` : ""}</div>
      <div class="v2-card"><span class="v2-badge v2-badge-navy">Tier 2 · Clinical / Partner 3D Scan</span><h3>${esc(p.fitComparison.tier2Title || "Bespoke 1-to-1 3D Scan Customization")}</h3><p>${esc(p.fitComparison.tier2Text || p.fitComparison.tier2 || "")}</p><a class="v2-link-arrow" href="${root}partners/#clinics">Explore Clinic &amp; Specialist Scanning →</a></div>
    </div>
  </div></section>` : "";

  const quickSpecs = Array.isArray(p.quickSpecs) ? p.quickSpecs : [];

  const bodyHtml = `
  <!-- Section 1 & 2: Hero Visual, Name, Model/Dimensions & Structured Commerce Slot -->
  <section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Products", path: "/products/" }, { name: p.shortName, path: dirPath }])}
    <div class="pdp-hero-grid">
      ${galleryHtml}
      <div>
        <span class="v2-kicker">${esc(p.eyebrow)}</span>
        <h1>${esc(p.name)}</h1>
        ${p.slogan ? `<p class="pdp-slogan">${esc(p.slogan)}</p>` : ""}
        <p class="v2-lead">${esc(p.summary)}</p>
        <div class="pdp-commerce-box">
          <div class="pdp-price-slot">
            <strong>${esc(p.commerce?.pricingLabel || "Pricing available upon regional launch")}</strong>
            <span>${esc(p.commerce?.availabilityLabel || "Request pricing & availability")}</span>
          </div>
          <div class="pdp-spec-chips">${quickSpecs.map(q => `<span>${esc(typeof q === "string" ? q : (q.label + ": " + q.value))}</span>`).join("")}</div>
          <p style="margin:0;font-size:13px;color:var(--muted)">${esc(p.commerce?.deliverySlot || "")}</p>
          <div class="pdp-actions">
            ${p.fitUrl ? `<a class="btn btn-dark" href="${root}${p.fitUrl}">Find Your Matched SKU →</a>` : `<a class="btn btn-dark" href="${root}partners/#clinics">Request Clinical Consultation →</a>`}
            <a class="btn btn-ghost" href="${root}support/#contact">Request Pricing &amp; Availability</a>
          </div>
        </div>
      </div>
    </div>
  </div></section>

  <!-- Section 3: Core Selling Points -->
  <section class="v2-sec" id="highlights"><div class="v2-wrap">
    <span class="v2-kicker">Section 03 · Core Selling Points</span>
    <h2 class="v2-h2">Why ${esc(p.shortName)} Performs Differently</h2>
    <div class="v2-grid-4">${(p.sellingPoints || []).map(pt => `<div class="v2-card"><h3>${esc(pt.title)}</h3><p>${esc(pt.body || pt.desc)}</p></div>`).join("")}</div>
  </div></section>

  ${scenariosHtml}

  <!-- Section 5: 3D Interactive Showcase Embed/Link -->
  <section class="v2-sec" id="studio-showcase"><div class="v2-wrap">
    <div class="pdp-3d-banner">
      <div>
        <span class="v2-kicker" style="color:#62C4E3">Section 05 · 3D Interactive Showcase</span>
        <h2 class="v2-h2" style="color:#fff">Inspect the Lattice in 360° &amp; Inside View</h2>
        <p style="color:rgba(255,255,255,.8);margin-bottom:20px">Explore the continuous open-cell geometry, zoned stiffness transition, and compression rebound inside the IQCradle 3D Studio. Static visuals load instantly; interactive WebGL activates on demand.</p>
        <a class="btn btn-light" href="${root}3d-studio/?product=${p.studioProduct || p.slug}">Open in 3D Studio →</a>
      </div>
      <img src="${root}${p.heroImage}" alt="${esc(p.heroAlt)} 3D Studio preview" loading="lazy" width="640" height="400">
    </div>
  </div></section>

  ${zonesHtml}
  ${tierExplainHtml}
  ${skuTableHtml}

  <!-- Section 9: Technical Specifications, Materials & Testing Basis -->
  <section class="v2-sec" id="specifications"><div class="v2-wrap">
    <span class="v2-kicker">Section 09 · Technical Specifications &amp; Materials</span>
    <h2 class="v2-h2">Engineering Parameters</h2>
    <div class="v2-table-wrap"><table class="v2-table">
      <tbody>${(p.specs || []).map(row => `<tr><th style="width:32%">${esc(Array.isArray(row) ? row[0] : row.label)}</th><td>${esc(Array.isArray(row) ? row[1] : row.value)}</td></tr>`).join("")}</tbody>
    </table></div>
  </div></section>

  <!-- Section 10 & 11: Washing & Care + Shipping, Returns & Warranty -->
  <section class="v2-sec v2-sec-alt" id="care-and-policies"><div class="v2-wrap">
    <div class="v2-grid-2">
      <div class="v2-card">
        <span class="v2-kicker">Section 10 · Washing &amp; Care</span>
        <h3>Simple, Hygienic Maintenance</h3>
        <ul>${(p.careSteps || []).map(c => `<li>${esc(c)}</li>`).join("")}</ul>
      </div>
      <div class="v2-card">
        <span class="v2-kicker">Section 11 · Shipping, Returns &amp; Warranty</span>
        <h3>Global Delivery &amp; Clear Tier Policies</h3>
        <p>${esc(p.shippingSummary || "Global regional dispatch configured by market. Standard matched configurations and bespoke 3D-scanned items carry dedicated return and warranty policies.")}</p>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px">
          <a class="v2-link-arrow" href="${root}shipping/">Shipping &amp; Delivery →</a>
          <a class="v2-link-arrow" href="${root}returns/">Returns &amp; Warranty →</a>
          <a class="v2-link-arrow" href="${root}support/">Support Center →</a>
        </div>
      </div>
    </div>
  </div></section>

  <!-- Section 12: Product-Specific FAQ -->
  ${p.faqs && p.faqs.length ? `<section class="v2-sec" id="faq"><div class="v2-wrap">
    <span class="v2-kicker">Section 12 · Frequently Asked Questions</span>
    <h2 class="v2-h2">${esc(p.shortName)} FAQ</h2>
    <div class="pdp-faq-list">${p.faqs.map((f, i) => `<details class="pdp-faq-item"${i === 0 ? " open" : ""}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
  </div></section>` : ""}

  <!-- Section 13: Order Inquiry / Find Your Fit / Clinical Entry -->
  <section class="v2-sec v2-sec-dark" id="order-entry"><div class="v2-wrap">
    <span class="v2-kicker" style="color:#62C4E3">Section 13 · Next Step</span>
    <h2 class="v2-h2">Ready to Find Your Exact Fit?</h2>
    <p class="v2-sub" style="color:rgba(255,255,255,.8)">Complete our 30-second 5-factor fit assessment, request regional pricing and availability, or connect with our clinical partner network.</p>
    <div class="pdp-actions">
      ${p.fitUrl ? `<a class="btn btn-light" href="${root}${p.fitUrl}">Start Find Your Fit →</a>` : ""}
      <a class="btn btn-outline-light" href="${root}support/#contact">Request Pricing &amp; Availability</a>
      <a class="btn btn-outline-light" href="${root}partners/#clinics">Clinical &amp; Partner Inquiry</a>
    </div>
  </div></section>

  <!-- Section 14: Related Technology, White Papers & Guides -->
  <section class="v2-sec" id="related"><div class="v2-wrap">
    <span class="v2-kicker">Section 14 · Research &amp; Guides</span>
    <h2 class="v2-h2">Related Technology, White Papers &amp; Guides</h2>
    <div class="v2-grid-3">
      <article class="v2-card"><span class="v2-badge">Technology</span><h3>Lattice Engineering &amp; Materials</h3><p>Explore how parametric density modulation and skin-contact tested elastomers power every IQCradle product.</p><a class="v2-link-arrow" href="${root}technology/lattice/">Read Technology →</a></article>
      ${relatedPapers.slice(0, 2).map(w => `<article class="v2-card"><span class="v2-badge v2-badge-navy">${esc(w.classification)}</span><h3>${esc(w.shortTitle)}</h3><p>${esc(w.abstract.slice(0, 130))}…</p><a class="v2-link-arrow" href="${root}white-papers/${w.slug}/">Read ${esc(w.code)} →</a></article>`).join("")}
      ${relatedGuides.slice(0, 3).map(g => `<article class="v2-card"><span class="v2-badge">${esc(g.categoryLabel)}</span><h3>${esc(g.title)}</h3><p>${esc(g.directAnswer.slice(0, 130))}…</p><a class="v2-link-arrow" href="${root}guides/${g.slug}/">Read Guide →</a></article>`).join("")}
    </div>
  </div></section>`;

  writeOut(`products/${p.slug}/index.html`, renderPage({
    dirPath,
    title: `${p.name} — IQCradle${p.flagship ? " | 3D-Printed Zoned-Lattice Ergonomics" : ""}`,
    description: p.summary,
    activeNav: "products",
    crumbs: [{ name: "Home", path: "/" }, { name: "Products", path: "/products/" }, { name: p.shortName, path: dirPath }],
    extraSchema: [productSchema, ...faqSchema],
    bodyHtml
  }));
}

// -----------------------------------------------------------------------------
// 3. 3D STUDIO (/3d-studio/) — 6 modes, lazy WebGL, ?product= deep links
// -----------------------------------------------------------------------------
{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "3D Studio", path: "/3d-studio/" }])}
    <span class="v2-kicker">Digital Product Showroom</span>
    <h1>IQCradle 3D Studio.</h1>
    <p class="v2-lead">Inspect our zoned elastomeric lattice geometry from every angle. Switch between 360° View, Inside View, Exploded View, Support Zones, Compression Demo, and Fit Simulation — with instant static visuals and on-demand Three.js rendering.</p>
  </div></section>
  <section class="studio" id="studio" style="padding-top:40px">
    <div class="studio-inner">
      <div class="studio-bar" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;margin-bottom:16px">
        <div class="studio-products" role="group" aria-label="Select 3D product">
          <button type="button" class="filter-pill active" data-studio-product="pillow" aria-pressed="true">Contour Pillow</button>
          <button type="button" class="filter-pill" data-studio-product="insole" aria-pressed="false">3D Arch Insoles</button>
          <a class="filter-pill" href="${root}products/seat-cushion/">Seat Cushion PDP →</a>
          <a class="filter-pill" href="${root}products/spinal-braces/">Spinal Braces PDP →</a>
        </div>
        <div class="studio-covers" role="group" aria-label="Cover state">
          <button type="button" class="studio-mode-btn" data-studio-cover="closed" aria-pressed="true">Cover On</button>
          <button type="button" class="studio-mode-btn" data-studio-cover="open" aria-pressed="false">Lattice Core</button>
        </div>
      </div>

      <div class="studio-stage" id="studioStage" style="position:relative">
        <canvas id="studioCanvas" aria-label="Interactive 360 degree 3D view. Drag to rotate." role="img"></canvas>
        <div class="studio-lazy-overlay" id="studioLazyOverlay">
          <img src="${root}assets/pillow-angle-three-quarter.webp" alt="IQCradle 3D-printed contoured lattice pillow static studio render" width="640" height="426" fetchpriority="high">
          <p style="max-width:480px;margin:0;color:#102B43;font-weight:600">Interactive 3D Studio loads Three.js on demand to keep page loads fast on mobile and in-app browsers.</p>
          <button type="button" class="btn btn-dark" id="studioLaunchBtn">Launch Interactive 3D Viewer</button>
        </div>
        <div class="studio-fallback" id="studioFallback" hidden>
          <img src="${root}assets/pillow-angle-three-quarter.webp" alt="IQCradle contoured lattice pillow, three-quarter view">
          <p>Showing studio photography fallback.</p>
        </div>
        <div class="studio-caption">
          <strong id="studioName">IQCradle 3D Zoned-Lattice Pillow</strong>
          <span id="studioSpec">Adult contour · 60 × 40 × 15 cm · 2.2 kg</span>
        </div>
      </div>

      <div class="studio-mode-bar" role="group" aria-label="6 Studio Inspection Modes">
        <button type="button" class="studio-mode-btn" data-studio-mode="orbit" aria-pressed="true">360° View</button>
        <button type="button" class="studio-mode-btn" data-studio-mode="inside" aria-pressed="false">Inside View</button>
        <button type="button" class="studio-mode-btn" data-studio-mode="exploded" aria-pressed="false">Exploded View</button>
        <button type="button" class="studio-mode-btn" data-studio-mode="zones" aria-pressed="false">Support Zones</button>
        <button type="button" class="studio-mode-btn" data-studio-mode="compression" aria-pressed="false">Compression Demo</button>
        <button type="button" class="studio-mode-btn" data-studio-mode="fit" aria-pressed="false">Fit Simulation</button>
      </div>
      <div class="studio-mode-panel" id="studioModePanel">360° View: Drag freely to inspect the continuous outer contour and breathable knitted cover from every angle.</div>

      <div class="studio-controls" style="margin-top:14px">
        <div class="studio-views" role="group" aria-label="Camera presets">
          <button type="button" data-studio-view="orbit" aria-pressed="true">Auto Orbit</button>
          <button type="button" data-studio-view="cervical" aria-pressed="false">Cervical Curve</button>
          <button type="button" data-studio-view="lattice" aria-pressed="false">Lattice Detail</button>
          <button type="button" data-studio-view="underside" aria-pressed="false">Underside View</button>
        </div>
        <button type="button" class="studio-pause" id="studioPause" aria-pressed="false"><i aria-hidden="true"></i><span>Pause rotation</span></button>
      </div>
    </div>
  </section>
  ${prefixAssets(fragments.studioExtras, root)}
  <section class="v2-sec v2-sec-alt"><div class="v2-wrap">
    <h2 class="v2-h2">Continue Exploring</h2>
    <div class="v2-grid-3">
      <div class="v2-card"><h3>Contour Pillow PDP</h3><p>Full 14-section specifications, 6 precision-matched SKUs, and washing guide.</p><a class="v2-link-arrow" href="${root}products/contour-pillow/">View Contour Pillow →</a></div>
      <div class="v2-card"><h3>Technology Center</h3><p>Deep dive into parametric lattice engineering, materials, and manufacturing.</p><a class="v2-link-arrow" href="${root}technology/">Explore Technology →</a></div>
      <div class="v2-card"><h3>White Papers</h3><p>Read engineering technical notes on cervical airflow and plantar pressure.</p><a class="v2-link-arrow" href="${root}white-papers/">Read White Papers →</a></div>
    </div>
  </div></section>`;

  const lazyThreeScript = `<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.160.0/build/three.module.js"}}</script>
<script>
(function(){
  let loaded = false;
  function loadStudio(){
    if (loaded) return;
    loaded = true;
    const s = document.createElement('script');
    s.type = 'module';
    s.src = '../studio.js';
    document.body.appendChild(s);
  }
  const btn = document.getElementById('studioLaunchBtn');
  if (btn) btn.addEventListener('click', loadStudio);
  document.querySelectorAll('[data-studio-mode],[data-studio-product],[data-studio-view],[data-studio-cover]').forEach(el => {
    el.addEventListener('click', loadStudio, { once: true });
  });
})();
</script>`;

  writeOut("3d-studio/index.html", renderPage({
    dirPath: "/3d-studio/",
    title: "3D Studio — IQCradle Interactive 360° Digital Showroom",
    description: "Inspect IQCradle 3D-printed zoned-lattice pillows and custom insoles across 6 interactive modes: 360° View, Inside View, Exploded View, Support Zones, Compression Demo, and Fit Simulation.",
    activeNav: "studio",
    bodyClass: "subpage page-studio",
    crumbs: [{ name: "Home", path: "/" }, { name: "3D Studio", path: "/3d-studio/" }],
    bodyHtml,
    scriptsExtra: lazyThreeScript
  }));
}

// -----------------------------------------------------------------------------
// 4. TECHNOLOGY HUB (/technology/) + /technology/lattice/ + /technology/materials/
// -----------------------------------------------------------------------------
{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Technology", path: "/technology/" }])}
    <span class="v2-kicker">Engineering &amp; Technical Specifications</span>
    <h1>IQCradle Technology Center.</h1>
    <p class="v2-lead">How we capture human geometry, engineer variable-density elastomeric lattices, validate skin-contact safety, and manufacture personalized ergonomic systems at scale.</p>
  </div></section>
  <nav class="tech-anchor-nav" aria-label="Technology sections"><div class="v2-wrap"><div class="tech-anchor-list">
    <a href="#our-technology">1. Our Technology</a>
    <a href="#body-capture">2. 3D Body Data Capture</a>
    <a href="#lattice-engineering">3. Lattice Engineering</a>
    <a href="#materials-safety">4. Materials &amp; Safety</a>
    <a href="#manufacturing">5. Manufacturing</a>
    <a href="#specifications">6. Product Specifications</a>
    <a href="#testing-validation">7. Testing &amp; Validation</a>
  </div></div></nav>

  <section class="v2-sec" id="our-technology"><div class="v2-wrap">
    <span class="v2-kicker">01 · Our Technology</span>
    <h2 class="v2-h2">From Molded Compromises to Digital Biomechanics</h2>
    <p class="v2-sub">Traditional ergonomic products rely on fixed hard molds and single-density foams. IQCradle replaces molded blocks with continuous parametric lattices whose stiffness, loft, and ventilation are programmed millimeter by millimeter.</p>
    <div class="v2-grid-3">
      <div class="v2-card"><h3>Zoned Mechanical Precision</h3><p>Transition smoothly from supportive cervical bolsters or arch bridges to soft pressure-relief cradles within a single glue-free print.</p></div>
      <div class="v2-card"><h3>Open-Cell Micro-Climate</h3><p>Continuous air pathways through every filament layer eliminate heat traps and let water rinse clean through the core.</p></div>
      <div class="v2-card"><h3>Two-Tier Fit Pipeline</h3><p>Powering both 6-SKU Personalized Fit Matching (Tier 1) and Bespoke 1-to-1 3D Scan Customization (Tier 2) on one digital backbone.</p></div>
    </div>
  </div></section>

  <section class="v2-sec v2-sec-alt" id="body-capture"><div class="v2-wrap">
    <span class="v2-kicker">02 · 3D Body Data Capture</span>
    <h2 class="v2-h2">Contactless 0.5 mm Optical Scanning &amp; Biometric Profiling</h2>
    <div class="v2-grid-2">
      <div class="v2-card"><h3>Clinical &amp; Partner 3D Optical Capture</h3><p>Contactless optical scanners map plantar arches, spinal torsos, and limb contours at 0.5 mm accuracy in under 60 seconds — replacing messy plaster casting with traceable digital records.</p><a class="v2-link-arrow" href="${root}partners/#clinics">Clinic Scanner Network →</a></div>
      <div class="v2-card"><h3>5-Factor Biometric Fit Engine</h3><p>For Everyday Comfort pillows and insoles, our deterministic 5-factor model translates posture, frame, arch height, and climate into exact production SKUs without requiring a scan.</p><a class="v2-link-arrow" href="${root}fit/">Try Find Your Fit →</a></div>
    </div>
  </div></section>

  <section class="v2-sec" id="lattice-engineering"><div class="v2-wrap">
    <span class="v2-kicker">03 · Lattice Engineering</span>
    <h2 class="v2-h2">Parametric Multi-Density Lattice Architecture</h2>
    <p class="v2-sub">By modulating strut thickness, cell pitch, and spiral geometry, one elastomeric resin produces soft cushioning, structured rebound, and breathable ventilation simultaneously.</p>
    <a class="btn btn-dark" href="${root}technology/lattice/">Read Lattice Engineering Deep Dive →</a>
  </div></section>

  <section class="v2-sec v2-sec-alt" id="materials-safety"><div class="v2-wrap">
    <span class="v2-kicker">04 · Materials &amp; Safety</span>
    <h2 class="v2-h2">Skin-Contact Tested TPU &amp; Elastomeric Polymers</h2>
    <p class="v2-sub">Every core polymer is selected for elastic recovery, hydrolytic washability, and dermal safety screening (irritation, sensitization, and cytotoxicity).</p>
    <a class="btn btn-dark" href="${root}technology/materials/">Read Materials &amp; Safety Deep Dive →</a>
  </div></section>

  <section class="v2-sec" id="manufacturing"><div class="v2-wrap">
    <span class="v2-kicker">05 · Manufacturing</span>
    <h2 class="v2-h2">Zero-Tooling Industrial Additive Production</h2>
    <div class="v2-grid-4">
      <div class="v2-card"><span class="v2-badge">Step 01</span><h3>Digital Input</h3><p>5-factor SKU profile or 0.5 mm 3D optical scan enters parametric validation.</p></div>
      <div class="v2-card"><span class="v2-badge">Step 02</span><h3>Lattice Slicing</h3><p>Automated zone stiffness assignment across cervical, plantar, or seated load zones.</p></div>
      <div class="v2-card"><span class="v2-badge">Step 03</span><h3>Industrial Printing</h3><p>Controlled elastomeric 3D printing across Singapore-governed Asian production hubs.</p></div>
      <div class="v2-card"><span class="v2-badge">Step 04</span><h3>QC &amp; Traceability</h3><p>Dimensional tolerance verification, textile finishing, and digital fit archiving.</p></div>
    </div>
  </div></section>

  <section class="v2-sec v2-sec-alt" id="specifications"><div class="v2-wrap">
    <span class="v2-kicker">06 · Product Specifications</span>
    <h2 class="v2-h2">Complete Technical Parameter Reference</h2>
    ${prefixAssets(fragments.specsPanel, root).replace(/<h1/gi, "<h3").replace(/<\/h1>/gi, "</h3>")}
  </div></section>

  <section class="v2-sec" id="testing-validation"><div class="v2-wrap">
    <span class="v2-kicker">07 · Testing &amp; Validation</span>
    <h2 class="v2-h2">Durability, Rebound &amp; Documentation</h2>
    <p class="v2-sub">Explore our published engineering technical notes and product test reports in the standalone White Papers hub.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn-dark" href="${root}white-papers/">Explore White Papers →</a>
      <a class="btn btn-ghost" href="${root}3d-studio/">Inspect in 3D Studio</a>
    </div>
  </div></section>`;

  writeOut("technology/index.html", renderPage({
    dirPath: "/technology/",
    title: "Technology — IQCradle Lattice Engineering, Materials & Specifications",
    description: "Explore IQCradle's 7-pillar technology stack: 3D body capture, parametric lattice engineering, skin-contact safe materials, additive manufacturing, specifications, and validation.",
    activeNav: "technology",
    bodyClass: "subpage page-specs",
    crumbs: [{ name: "Home", path: "/" }, { name: "Technology", path: "/technology/" }],
    bodyHtml
  }));
}

writeOut("technology/lattice/index.html", renderPage({
  dirPath: "/technology/lattice/",
  title: "Lattice Engineering — IQCradle Technology",
  description: "How IQCradle tunes strut diameter, cell pitch, and continuous zonal density for cervical pillows, 3D insoles, and pressure-relief seat cushions.",
  activeNav: "technology",
  crumbs: [{ name: "Home", path: "/" }, { name: "Technology", path: "/technology/" }, { name: "Lattice Engineering", path: "/technology/lattice/" }],
  extraSchema: [{ "@type": "TechArticle", headline: "IQCradle Parametric Lattice Engineering", author: { "@type": "Organization", name: "IQCradle" } }],
  bodyHtml: `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs("../../", [{ name: "Home", path: "/" }, { name: "Technology", path: "/technology/" }, { name: "Lattice Engineering", path: "/technology/lattice/" }])}
    <span class="v2-kicker">Technology Deep Dive</span>
    <h1>Parametric Lattice Engineering.</h1>
    <p class="v2-lead">Continuous variable-density elastomeric lattices replace layered, glued foams with one unified structure tuned independently under every anatomical load zone.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">
    <img class="article-hero-img" src="../../assets/lattice-macro.webp" alt="Macro view of IQCradle open-cell 3D-printed lattice structure" width="1080" height="556" fetchpriority="high">
    <div class="v2-grid-3">
      <div class="v2-card"><h3>Zonal Stiffness Grading</h3><p>Varying strut thickness and cell density transitions smoothly from a firm cervical bolster or medial arch to a soft occipital or forefoot cradle with zero adhesive seams.</p></div>
      <div class="v2-card"><h3>Instant Elastic Rebound</h3><p>Unlike temperature-sensitive memory foam that lags when you move, elastomeric lattice nodes compress and spring back immediately.</p></div>
      <div class="v2-card"><h3>Unobstructed Convection</h3><p>Open-cell spiral geometry allows warm air and humidity to escape freely in all directions — ideal for tropical climates and warm sleepers.</p></div>
    </div>
    <div style="margin-top:32px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn-dark" href="../../3d-studio/?mode=zones">Inspect Support Zones in 3D Studio →</a>
      <a class="btn btn-ghost" href="../../white-papers/cervical-lattice-biomechanics/">Read WP-01 Technical Note</a>
    </div>
  </div></section>`
}));

writeOut("technology/materials/index.html", renderPage({
  dirPath: "/technology/materials/",
  title: "Materials & Safety — IQCradle Technology",
  description: "Skin-contact tested TPU elastomers, hydrolytic washability, cyclic fatigue resistance, and breathable knitted covers engineered by IQCradle.",
  activeNav: "technology",
  crumbs: [{ name: "Home", path: "/" }, { name: "Technology", path: "/technology/" }, { name: "Materials & Safety", path: "/technology/materials/" }],
  extraSchema: [{ "@type": "TechArticle", headline: "IQCradle Materials & Skin-Contact Safety", author: { "@type": "Organization", name: "IQCradle" } }],
  bodyHtml: `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs("../../", [{ name: "Home", path: "/" }, { name: "Technology", path: "/technology/" }, { name: "Materials & Safety", path: "/technology/materials/" }])}
    <span class="v2-kicker">Technology Deep Dive</span>
    <h1>Materials &amp; Skin-Contact Safety.</h1>
    <p class="v2-lead">Every IQCradle lattice uses resilient, rinse-clean elastomeric polymers selected for long-term rebound stability and dermal biocompatibility.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">
    <div class="v2-grid-3">
      <div class="v2-card"><h3>Biocompatible TPU Elastomers</h3><p>Selected for soft tactile compliance, tear resistance, and dermal evaluation covering irritation, sensitization, and cytotoxicity criteria.</p></div>
      <div class="v2-card"><h3>Hydrolytic Washability</h3><p>Open hydrophobic lattice filaments shed running water cleanly without soaking up moisture or breaking down like polyurethane sponge foam.</p></div>
      <div class="v2-card"><h3>Breathable Textile Interfaces</h3><p>Removable knitted pillow covers and low-friction insole top cloths pair natural comfort with open-cell airflow beneath.</p></div>
    </div>
    <div style="margin-top:32px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn-dark" href="../../white-papers/tpu-lattice-durability/">Read WP-06 Material Durability Report →</a>
      <a class="btn btn-ghost" href="../../guides/pillow-care/">Read Pillow Washing Guide</a>
    </div>
  </div></section>`
}));

// -----------------------------------------------------------------------------
// 5. WHITE PAPERS HUB (/white-papers/) + 6 STANDALONE INDEXABLE HTML PAGES
// -----------------------------------------------------------------------------
{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "White Papers", path: "/white-papers/" }])}
    <span class="v2-kicker">Research &amp; Engineering Publications</span>
    <h1>IQCradle White Papers.</h1>
    <p class="v2-lead">Standalone, indexable engineering technical notes and product test reports across our six research tracks. Document classifications clearly distinguish engineering notes, test reports, and scholarly research.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">
    <div class="filter-pills" data-target=".wp-card-item" role="group" aria-label="Filter by research track">
      <button type="button" class="filter-pill active" data-filter="all" aria-pressed="true">All 6 Tracks</button>
      ${wpData.tracks.map(t => `<button type="button" class="filter-pill" data-filter="${t.id}" aria-pressed="false">${esc(t.name)}</button>`).join("")}
    </div>
    <div class="v2-grid-3">
      ${wpData.papers.map(w => `<article class="v2-card wp-card-item" data-cat="${w.track}">
        <div class="v2-card-media"><img src="${root}${w.coverImage}" alt="${esc(w.coverAlt)}" loading="lazy" width="800" height="500"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="v2-badge">${esc(w.code)} · ${esc(w.trackLabel)}</span><span class="v2-badge v2-badge-navy">${esc(w.classification)}</span></div>
        <h3>${esc(w.title)}</h3>
        <p>${esc(w.abstract.slice(0, 165))}…</p>
        <div style="font-size:12.5px;color:var(--muted)">Published ${w.published} · Updated ${w.updated}</div>
        <a class="v2-link-arrow" href="${root}white-papers/${w.slug}/">Read Full HTML Paper →</a>
      </article>`).join("")}
    </div>
  </div></section>`;

  writeOut("white-papers/index.html", renderPage({
    dirPath: "/white-papers/",
    title: "White Papers — IQCradle Research & Engineering Technical Notes",
    description: "Read IQCradle engineering technical notes and product test reports across Sleep & Cervical Support, Foot Biomechanics, Spinal Support, Seating, Additive Manufacturing, and Materials.",
    activeNav: "white-papers",
    bodyClass: "subpage page-wp",
    crumbs: [{ name: "Home", path: "/" }, { name: "White Papers", path: "/white-papers/" }],
    bodyHtml
  }));
}

for (const w of wpData.papers) {
  const dirPath = `/white-papers/${w.slug}/`;
  const root = "../../";
  const relProds = productsData.products.filter(p => (w.relatedProducts || []).includes(p.slug));
  const relGuides = guidesData.guides.filter(g => (w.relatedGuides || []).includes(g.slug));

  const wpSchema = {
    "@type": w.schemaType || "TechArticle",
    headline: w.title,
    description: w.abstract,
    author: { "@type": "Organization", name: w.authors },
    publisher: { "@id": `${BASE_URL}/#organization` },
    datePublished: w.published,
    dateModified: w.updated,
    image: `${BASE_URL}/${w.coverImage}`,
    mainEntityOfPage: `${BASE_URL}${dirPath}`
  };

  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "White Papers", path: "/white-papers/" }, { name: w.code, path: dirPath }])}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      <span class="v2-badge">${esc(w.code)} · ${esc(w.trackLabel)}</span>
      <span class="v2-badge v2-badge-navy">${esc(w.classification)}</span>
    </div>
    <h1>${esc(w.title)}</h1>
    <dl class="wp-meta-grid">
      <div><dt>Authors &amp; Organization</dt><dd>${esc(w.authors)}<br>${esc(w.organization)}</dd></div>
      <div><dt>Published / Updated</dt><dd>Published: ${w.published}<br>Updated: ${w.updated}</dd></div>
      <div><dt>Distribution &amp; Archival Slots</dt><dd>PDF: ${esc(w.pdfSlot)}<br>DOI: ${esc(w.doiSlot)}</dd></div>
    </dl>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap"><div class="article-layout">
    <aside class="article-toc">
      <h2>Contents</h2>
      <ul>
        <li><a href="#abstract">Abstract</a></li>
        <li><a href="#background">1. Research Background</a></li>
        <li><a href="#methodology">2. Methodology</a></li>
        <li><a href="#findings">3. Data &amp; Findings</a></li>
        <li><a href="#conclusions">4. Conclusions &amp; Limitations</a></li>
        <li><a href="#references">5. References</a></li>
        <li><a href="#related">6. Related Products &amp; Guides</a></li>
      </ul>
    </aside>
    <article class="article-body">
      <img class="article-hero-img" src="${root}${w.coverImage}" alt="${esc(w.coverAlt)}" fetchpriority="high" width="960" height="540">
      <div class="geo-answer-box" id="abstract"><div class="geo-q">Abstract</div><p>${esc(w.abstract)}</p></div>
      <h2 id="background">1. Research Background</h2><p>${esc(w.background)}</p>
      <h2 id="methodology">2. Methodology</h2><p>${esc(w.methodology)}</p>
      <h2 id="findings">3. Data &amp; Key Findings</h2>
      <ul>${w.findings.map(f => `<li style="margin-bottom:10px;line-height:1.7;color:var(--ink-2)">${esc(f)}</li>`).join("")}</ul>
      <h2 id="conclusions">4. Conclusions &amp; Limitations</h2><p>${esc(w.conclusions)}</p>
      <h2 id="references">5. References</h2>
      <ol>${w.references.map(r => `<li style="margin-bottom:8px;line-height:1.6;color:var(--ink-2)">${esc(r)}</li>`).join("")}</ol>
      <div class="article-video-slot">
        <div><strong>Archival PDF &amp; External Repository Slot</strong><br><span style="font-size:13.5px;color:var(--muted)">${esc(w.pdfSlot)} · ${esc(w.doiSlot)}</span></div>
        <a class="btn btn-ghost btn-sm" href="${root}support/#contact">Request Technical Dossier</a>
      </div>
      <h2 id="related">6. Related Products &amp; Guides</h2>
      <div class="v2-grid-2">
        ${relProds.map(p => `<div class="v2-card"><span class="v2-badge">Product</span><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p><a class="v2-link-arrow" href="${root}products/${p.slug}/">View Product →</a></div>`).join("")}
        ${relGuides.map(g => `<div class="v2-card"><span class="v2-badge v2-badge-navy">${esc(g.categoryLabel)}</span><h3>${esc(g.title)}</h3><p>${esc(g.directAnswer.slice(0, 120))}…</p><a class="v2-link-arrow" href="${root}guides/${g.slug}/">Read Guide →</a></div>`).join("")}
      </div>
    </article>
  </div></div></section>`;

  writeOut(`white-papers/${w.slug}/index.html`, renderPage({
    dirPath,
    title: `${w.code}: ${w.shortTitle} — IQCradle White Papers`,
    description: w.abstract,
    activeNav: "white-papers",
    bodyClass: "subpage page-wp",
    crumbs: [{ name: "Home", path: "/" }, { name: "White Papers", path: "/white-papers/" }, { name: w.code, path: dirPath }],
    extraSchema: [wpSchema],
    bodyHtml
  }));
}

// -----------------------------------------------------------------------------
// 6. GUIDES KNOWLEDGE CENTER (/guides/) + 6 INAUGURAL GEO ARTICLES
// -----------------------------------------------------------------------------
{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }])}
    <span class="v2-kicker">Consumer Knowledge Center</span>
    <h1>IQCradle Ergonomics Guides.</h1>
    <p class="v2-lead">Clear, evidence-grounded answers on pillow height, 3D-printed lattice vs. memory foam, side-sleeper ergonomics, washing care, and choosing between precision-matched and 3D-scanned insoles.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">
    <div class="filter-pills" data-target=".guide-card-item" role="group" aria-label="Filter guides by category">
      <button type="button" class="filter-pill active" data-filter="all" aria-pressed="true">All Categories</button>
      ${guidesData.categories.map(c => `<button type="button" class="filter-pill" data-filter="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join("")}
    </div>
    <div class="v2-grid-3">
      ${guidesData.guides.map(g => `<article class="v2-card guide-card-item" data-cat="${g.category}">
        <div class="v2-card-media"><img src="${root}${g.heroImage}" alt="${esc(g.heroAlt)}" loading="lazy" width="800" height="500"></div>
        <span class="v2-badge">${esc(g.categoryLabel)}</span>
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.directAnswer.slice(0, 150))}…</p>
        <div style="font-size:12.5px;color:var(--muted)">${g.readTime} · Updated ${g.updated}</div>
        <a class="v2-link-arrow" href="${root}guides/${g.slug}/">Read Guide →</a>
      </article>`).join("")}
    </div>
  </div></section>
  <section class="v2-sec v2-sec-alt"><div class="v2-wrap">
    <h2 class="v2-h2">6 Scalable Editorial Pillars</h2>
    <div class="v2-grid-3">${guidesData.categories.map(c => `<div class="v2-card"><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p></div>`).join("")}</div>
  </div></section>`;

  writeOut("guides/index.html", renderPage({
    dirPath: "/guides/",
    title: "Guides — Sleep, Foot Biomechanics, Care & Buying Guides | IQCradle",
    description: "Evidence-grounded guides on pillow height, 3D-printed pillows vs memory foam, side-sleeper ergonomics, washing care, and custom vs standard insoles.",
    activeNav: "guides",
    crumbs: [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }],
    bodyHtml
  }));
}

for (const g of guidesData.guides) {
  const dirPath = `/guides/${g.slug}/`;
  const root = "../../";
  const relProds = productsData.products.filter(p => (g.relatedProducts || []).includes(p.slug));
  const relPapers = wpData.papers.filter(w => (g.relatedPapers || []).includes(w.slug));

  const articleSchema = {
    "@type": "Article",
    headline: g.title,
    description: g.directAnswer,
    author: { "@type": "Organization", name: g.author },
    publisher: { "@id": `${BASE_URL}/#organization` },
    datePublished: g.published,
    dateModified: g.updated,
    image: `${BASE_URL}/${g.heroImage}`,
    mainEntityOfPage: `${BASE_URL}${dirPath}`
  };
  const faqSchema = g.faqs && g.faqs.length ? [{
    "@type": "FAQPage",
    mainEntity: g.faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }))
  }] : [];

  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }, { name: g.title, path: dirPath }])}
    <span class="v2-badge" style="margin-bottom:12px">${esc(g.categoryLabel)}</span>
    <h1>${esc(g.title)}</h1>
    <div class="article-meta">
      <span>Author: <strong>${esc(g.author)}</strong></span>
      <span>Reviewed by: <strong>${esc(g.reviewer)}</strong></span>
      <span>Published: ${g.published}</span>
      <span>Updated: ${g.updated}</span>
      <span>${esc(g.readTime)}</span>
    </div>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap"><div class="article-layout">
    <aside class="article-toc">
      <h2>In This Guide</h2>
      <ul>
        <li><a href="#direct-answer">Quick Answer</a></li>
        ${g.sections.map(s => `<li><a href="#${s.id}">${esc(s.heading)}</a></li>`).join("")}
        <li><a href="#faq">FAQ</a></li>
        <li><a href="#references">References</a></li>
      </ul>
      <div style="margin-top:18px;padding-top:16px;border-top:1px solid rgba(16,43,67,.1)">
        <a class="btn btn-dark btn-sm" style="width:100%;justify-content:center" href="${root}${g.fitLink}">Find Your Fit →</a>
      </div>
    </aside>
    <article class="article-body">
      <div class="geo-answer-box" id="direct-answer">
        <div class="geo-q">${esc(g.question)}</div>
        <p>${esc(g.directAnswer)}</p>
      </div>
      <img class="article-hero-img" src="${root}${g.heroImage}" alt="${esc(g.heroAlt)}" fetchpriority="high" width="960" height="540">
      ${g.sections.map(s => `<section id="${s.id}">
        <h2>${esc(s.heading)}</h2>
        ${(s.paragraphs || []).map(p => `<p>${esc(p)}</p>`).join("")}
        ${s.table ? `<div class="v2-table-wrap" style="margin:20px 0"><table class="v2-table"><thead><tr>${s.table.headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${s.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
      </section>`).join("")}

      <div class="article-video-slot">
        <div><strong>${esc(g.videoSlotTitle)}</strong><br><span style="font-size:13.5px;color:var(--muted)">Structured VideoObject embed slot prepared for product demonstration media.</span></div>
        <a class="btn btn-ghost btn-sm" href="${root}3d-studio/">Explore 3D Studio →</a>
      </div>

      <section id="faq">
        <h2>Frequently Asked Questions</h2>
        <div class="pdp-faq-list">${(g.faqs || []).map((f, i) => `<details class="pdp-faq-item"${i === 0 ? " open" : ""}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
      </section>

      <section id="references">
        <h2>References &amp; Technical Basis</h2>
        <ol>${(g.references || []).map(r => `<li style="margin-bottom:8px;color:var(--ink-2)">${esc(r)}</li>`).join("")}</ol>
      </section>

      <section style="margin-top:36px;padding:28px;border-radius:18px;background:#102B43;color:#fff">
        <span class="v2-kicker" style="color:#62C4E3">Personalized Fit Matching</span>
        <h2 style="color:#fff;margin-top:4px">Find Your Exact IQCradle Configuration in 30 Seconds</h2>
        <p style="color:rgba(255,255,255,.8)">Answer 5 simple questions to match cleanly to 1 of 6 Precision-Matched SKUs — or browse all products directly.</p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:16px">
          <a class="btn btn-light" href="${root}${g.fitLink}">Start Find Your Fit →</a>
          <a class="btn btn-outline-light" href="${root}products/">Browse All Products</a>
        </div>
      </section>

      <section style="margin-top:36px">
        <h2>Related Products &amp; White Papers</h2>
        <div class="v2-grid-2">
          ${relProds.map(p => `<div class="v2-card"><span class="v2-badge">Product</span><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p><a class="v2-link-arrow" href="${root}products/${p.slug}/">View Product →</a></div>`).join("")}
          ${relPapers.map(w => `<div class="v2-card"><span class="v2-badge v2-badge-navy">${esc(w.code)}</span><h3>${esc(w.shortTitle)}</h3><p>${esc(w.abstract.slice(0, 120))}…</p><a class="v2-link-arrow" href="${root}white-papers/${w.slug}/">Read White Paper →</a></div>`).join("")}
        </div>
      </section>
    </article>
  </div></div></section>`;

  writeOut(`guides/${g.slug}/index.html`, renderPage({
    dirPath,
    title: `${g.title} — IQCradle Guides`,
    description: g.directAnswer,
    activeNav: "guides",
    crumbs: [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }, { name: g.title, path: dirPath }],
    extraSchema: [articleSchema, ...faqSchema],
    bodyHtml
  }));
}

// -----------------------------------------------------------------------------
// 7. ABOUT HUB (/about/) — Visual-first #41 order, NO SINGAPORE HEADQUARTERS caption,
//    NO dangling "02 ·" numbering, NO duplicate "Who we are." H1/H2
// -----------------------------------------------------------------------------
{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head" style="padding-bottom:24px"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "About", path: "/about/" }])}
    <span class="v2-kicker">Personalized Ergonomics Technology</span>
    <h1>About IQCradle.</h1>
    <p class="v2-lead"><strong>Intelligent Support. Natural Comfort.</strong> Headquartered in Singapore, IQCradle unites additive biometric engineering, clinical R&amp;D, and precision manufacturing around one quiet philosophy: <em>The intelligence is in the fit.</em></p>
  </div></section>

  <!-- Visual-First Order -->
  <section class="who-visuals" aria-label="IQCradle Brand Visuals" style="padding-top:28px">
    <div class="who-visuals-inner">
      <figure class="wv">
        <picture><source media="(max-width: 768px)" srcset="${root}assets/who-singapore-mobile.webp" width="1170" height="900"><img src="${root}assets/who-singapore-desktop.webp" width="2400" height="1200" alt="IQCradle Singapore brand identity" decoding="async" fetchpriority="high"></picture>
      </figure>
      <figure class="wv">
        <picture><source media="(max-width: 768px)" srcset="${root}assets/who-thefit-mobile.webp" width="1170" height="900"><img src="${root}assets/who-thefit-desktop.webp" width="2560" height="1440" alt="IQCradle — Support shaped around you: 3D-printed pillows, spinal braces, and custom insoles" loading="lazy" decoding="async"></picture>
        <figcaption>Brand Core — Support Shaped Around You</figcaption>
      </figure>
    </div>
  </section>

  <section class="who" id="who-we-are"><div class="who-inner">
    <div class="who-head">
      <p class="eyebrow">Who We Are</p>
      <h2>Engineered around human geometry.</h2>
      <p class="lead">IQCradle designs and manufactures personalized ergonomic support — quietly, precisely, and in service of the people who rely on it every night and every step.</p>
    </div>
    <dl class="who-pillars">
      <div class="who-pillar"><dt><span>01</span>Positioning</dt><dd>Personalized Ergonomics Technology across sleep, footwear, seating, and clinical orthotics.</dd></div>
      <div class="who-pillar"><dt><span>02</span>Primary Claim</dt><dd><img class="who-brand-logo" src="${root}assets/iqcradle-logo.svg" width="622" height="122" alt="IQCradle" loading="lazy"><em>Intelligent Support. Natural Comfort.</em></dd></div>
      <div class="who-pillar"><dt><span>03</span>Core Philosophy</dt><dd><em>The intelligence is in the fit.</em> Every millimeter of lattice density is tuned to match human contours rather than forcing the body onto flat foam.</dd></div>
      <div class="who-pillar"><dt><span>04</span>Scale &amp; Delivery</dt><dd>300,000+ delivered additive ergonomic units coordinated across our Asian R&amp;D and manufacturing synergy network.</dd></div>
    </dl>
  </div></section>

  ${prefixAssets(fragments.globalMap, root)}

  <section class="v2-sec" id="our-philosophy"><div class="v2-wrap">
    <div class="v2-grid-3">
      <div class="v2-card" id="philosophy-card"><span class="v2-kicker">Our Philosophy</span><h3>The intelligence is in the fit.</h3><p>True comfort is never accidental. It emerges when structural physics, open-cell breathability, and personal anatomy align without effort.</p></div>
      <div class="v2-card" id="our-approach"><span class="v2-kicker">Our Approach</span><h3>Two-Tier Precision Delivery</h3><p>Tier 1 delivers rapid 6-SKU precision matching for everyday comfort; Tier 2 delivers contactless 3D-scanned 1-to-1 customization for clinical and bespoke needs.</p></div>
      <div class="v2-card" id="brand-story"><span class="v2-kicker">Brand Story</span><h3>Built Across Five Specialized Hubs</h3><p>Coordinated from Singapore — uniting Shenzhen additive production, Wuhan clinical R&amp;D, Japanese ergonomic craft, and Malaysian natural materials.</p></div>
    </div>
  </div></section>`;

  writeOut("about/index.html", renderPage({
    dirPath: "/about/",
    title: "About IQCradle — Personalized Ergonomics Technology",
    description: "Meet IQCradle: Singapore-headquartered personalized ergonomics technology, our five-hub global footprint, philosophy, and additive manufacturing approach.",
    activeNav: "about",
    bodyClass: "subpage page-about",
    crumbs: [{ name: "Home", path: "/" }, { name: "About", path: "/about/" }],
    bodyHtml
  }));
}

// -----------------------------------------------------------------------------
// 8. GLOBAL PARTNERS (/partners/) — 5 Tracks + Dedicated B2B Inquiry Form
// -----------------------------------------------------------------------------
{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Global Partners", path: "/partners/" }])}
    <span class="v2-kicker">B2B &amp; Clinical Channels</span>
    <h1>Global Partners.</h1>
    <p class="v2-lead">Partner with IQCradle to bring 3D-printed zoned-lattice everyday comfort and 0.5 mm optical-scan clinical orthotics to your region, retail stores, or specialist clinic.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">
    <div class="v2-grid-2">
      <article class="v2-card" id="distributors"><span class="v2-badge">Track 01</span><h3>Regional Distributors</h3><p>Territory distribution rights across Asia-Pacific, Europe, North America, and Middle East markets with Singapore quality governance and scalable supply.</p></article>
      <article class="v2-card" id="retail"><span class="v2-badge">Track 02</span><h3>Retail Partners</h3><p>Flagship bedding, sleep-tech, specialty footwear, and ergonomic lifestyle retail programs featuring compact 6-SKU precision-matched assortments and in-store fit kiosks.</p></article>
      <article class="v2-card" id="clinics"><span class="v2-badge v2-badge-navy">Track 03</span><h3>Clinics &amp; Specialists</h3><p>Podiatry, orthopedics, physiotherapy, and rehabilitation centers equipped with contactless 3D optical scanning for Tier 2 bespoke insoles, spinal braces, and external fixation.</p></article>
      <article class="v2-card" id="technology-partners"><span class="v2-badge v2-badge-navy">Track 04</span><h3>Technology Partners</h3><p>Joint R&amp;D collaborations in parametric lattice software, optical 3D body capture, elastomeric polymer science, and clinical biomechanics.</p></article>
    </div>
  </div></section>
  <section class="v2-sec v2-sec-alt" id="become-partner"><div class="v2-wrap">
    <span class="v2-kicker">Track 05 · Dedicated B2B Inquiry Channel</span>
    <h2 class="v2-h2">Become an IQCradle Partner</h2>
    <p class="v2-sub">This form routes exclusively to our Global Partnerships desk (<strong>sales@iqcradle.com</strong>), separate from consumer support inquiries.</p>
    <form class="v2-form v2-card" data-channel="b2b-partner" style="max-width:820px">
      <label>Full Name<input type="text" name="name" required placeholder="Dr. / Mr. / Ms. Full Name"></label>
      <label>Work Email<input type="email" name="email" required placeholder="name@company.com"></label>
      <label>Company / Clinic Name<input type="text" name="company" required placeholder="Organization name"></label>
      <label>Target Market / Region<input type="text" name="region" required placeholder="e.g. Singapore, Germany, USA, Japan"></label>
      <label>Partnership Track<select name="track">
        <option>Regional Distributor</option>
        <option>Retail Partner</option>
        <option>Clinic / Specialist (3D Scanner &amp; Sample Kit)</option>
        <option>Technology / R&amp;D Partner</option>
      </select></label>
      <label>Estimated Annual Volume / Clinic Tier<select name="tier">
        <option>Pilot / Sample Evaluation</option>
        <option>Boutique / Single Clinic</option>
        <option>Multi-Location Retail / Hospital Group</option>
        <option>National / Regional Distributor</option>
      </select></label>
      <label class="full">Project Details<textarea name="message" rows="4" placeholder="Tell us about your channel, product lines of interest, and target launch timeline."></textarea></label>
      <div class="full"><button type="submit" class="btn btn-dark">Submit B2B Partner Inquiry</button><p class="v2-form-msg" role="status"></p></div>
    </form>
  </div></section>`;

  writeOut("partners/index.html", renderPage({
    dirPath: "/partners/",
    title: "Global Partners — Distributors, Retail, Clinics & Technology | IQCradle",
    description: "Partner with IQCradle across 5 global tracks: Regional Distributors, Retail Partners, Clinics & Specialists, Technology Partners, and B2B onboarding.",
    activeNav: "partners",
    bodyClass: "subpage page-partners",
    crumbs: [{ name: "Home", path: "/" }, { name: "Global Partners", path: "/partners/" }],
    bodyHtml
  }));
}

// -----------------------------------------------------------------------------
// 9. SUPPORT CENTER (/support/) + /shipping/ + /returns/
// -----------------------------------------------------------------------------
function renderRegionWidget() {
  return `<div class="region-tabs" role="tablist" aria-label="Select region">
    ${regionsData.regions.map((r, i) => `<button type="button" class="region-tab${i === 0 ? " active" : ""}" data-region="${r.code}" role="tab">${esc(r.name)}</button>`).join("")}
  </div>
  ${regionsData.regions.map((r, i) => `<dl class="region-panel" data-region-panel="${r.code}"${i > 0 ? " hidden" : ""}>
    <div><dt>Currency Slot</dt><dd>${esc(r.currency)}</dd></div>
    <div><dt>Estimated Dispatch Window</dt><dd>${esc(r.shippingSlot)}</dd></div>
    <div><dt>Duties &amp; Tax Handling</dt><dd>${esc(r.dutiesSlot)}</dd></div>
    <div><dt>Regional Support Hours</dt><dd>${esc(r.supportHours)}</dd></div>
  </dl>`).join("")}`;
}

function renderPolicyCompare() {
  const std = regionsData.policyTiers.standard;
  const bes = regionsData.policyTiers.bespoke;
  return `<div class="v2-grid-2">
    <div class="v2-card"><span class="v2-badge">Tier 1 · Standard Matched Fit</span><h3>${esc(std.label || std.title)}</h3>
      <p><strong>Returns:</strong> ${esc(std.returns)}</p>
      <p><strong>Exchanges:</strong> ${esc(std.exchanges)}</p>
      <p><strong>Warranty:</strong> ${esc(std.warranty)}</p>
    </div>
    <div class="v2-card"><span class="v2-badge v2-badge-navy">Tier 2 · Bespoke 3D-Scanned</span><h3>${esc(bes.label || bes.title)}</h3>
      <p><strong>Returns:</strong> ${esc(bes.returns)}</p>
      <p><strong>Fit Adjustments:</strong> ${esc(bes.exchanges)}</p>
      <p><strong>Warranty:</strong> ${esc(bes.warranty)}</p>
    </div>
  </div>`;
}

{
  const root = "../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, [{ name: "Home", path: "/" }, { name: "Support", path: "/support/" }])}
    <span class="v2-kicker">Customer Care &amp; Policies</span>
    <h1>IQCradle Support Center.</h1>
    <p class="v2-lead">Help center, multi-region shipping &amp; delivery, clear return and warranty policies for standard vs. bespoke products, product care, fit assistance, and direct contact.</p>
  </div></section>
  <section class="v2-sec" id="help-center"><div class="v2-wrap">
    <span class="v2-kicker">8 Support Pillars</span>
    <div class="v2-grid-4">
      <a class="v2-card" href="#help-center"><h3>1. Help Center</h3><p>Quick answers on sizing, loft adjustment, and product selection.</p></a>
      <a class="v2-card" href="${root}shipping/"><h3>2. Shipping &amp; Delivery</h3><p>Multi-region transit windows and duties/tax configuration.</p></a>
      <a class="v2-card" href="${root}returns/"><h3>3. Returns &amp; Exchanges</h3><p>Clear policies for Tier 1 Standard vs. Tier 2 Bespoke items.</p></a>
      <a class="v2-card" href="#warranty"><h3>4. Warranty</h3><p>Structural lattice resilience and manufacturing workmanship coverage.</p></a>
      <a class="v2-card" href="#order-tracking"><h3>5. Order Tracking</h3><p>Reserved lookup portal for commercial dispatch tracking.</p></a>
      <a class="v2-card" href="${root}guides/pillow-care/"><h3>6. Product Care</h3><p>Washing, rinsing, and drying instructions for lattice cores.</p></a>
      <a class="v2-card" href="${root}fit/"><h3>7. Fit Assistance</h3><p>Re-check your 5-factor SKU match or book specialist guidance.</p></a>
      <a class="v2-card" href="#contact"><h3>8. Contact Us</h3><p>Direct email desks for General, Sales, and Customer Support.</p></a>
    </div>
  </div></section>
  <section class="v2-sec v2-sec-alt" id="regions"><div class="v2-wrap">
    <span class="v2-kicker">Multi-Region Policy Configuration</span>
    <h2 class="v2-h2">Shipping, Duties &amp; Support by Region</h2>
    ${renderRegionWidget()}
  </div></section>
  <section class="v2-sec" id="warranty"><div class="v2-wrap">
    <span class="v2-kicker">Standard vs. Bespoke Policy Distinction</span>
    <h2 class="v2-h2">Returns, Exchanges &amp; Warranty by Delivery Tier</h2>
    ${renderPolicyCompare()}
  </div></section>
  <section class="v2-sec v2-sec-alt" id="order-tracking"><div class="v2-wrap">
    <div class="v2-grid-2">
      <div class="v2-card">
        <span class="v2-kicker">Order Tracking Slot</span>
        <h3>Track Your IQCradle Order</h3>
        <p>Enter your order reference and email once regional commercial fulfillment opens.</p>
        <form class="v2-form" data-channel="order-track" style="grid-template-columns:1fr">
          <label>Order Number<input type="text" placeholder="e.g. IQC-2026-0000" required></label>
          <label>Email Address<input type="email" placeholder="you@example.com" required></label>
          <button type="submit" class="btn btn-dark">Check Status</button>
          <p class="v2-form-msg" role="status"></p>
        </form>
      </div>
      <div class="v2-card" id="contact">
        <span class="v2-kicker">Direct Contact Desks</span>
        <h3>Send a Consumer Support Inquiry</h3>
        <p>General: <a href="mailto:${site.emails.general}">${site.emails.general}</a> · Support: <a href="mailto:${site.emails.support}">${site.emails.support}</a> · B2B Sales: <a href="mailto:${site.emails.sales}">${site.emails.sales}</a></p>
        <form class="v2-form" data-channel="b2c-support" style="grid-template-columns:1fr">
          <label>Your Name<input type="text" required placeholder="Your name"></label>
          <label>Your Email<input type="email" required placeholder="you@example.com"></label>
          <label>How can we help?<textarea rows="3" required placeholder="Product question, fit help, care guidance, or pricing request"></textarea></label>
          <button type="submit" class="btn btn-dark">Send Message</button>
          <p class="v2-form-msg" role="status"></p>
        </form>
      </div>
    </div>
  </div></section>`;

  writeOut("support/index.html", renderPage({
    dirPath: "/support/",
    title: "Support Center — Help, Shipping, Returns, Warranty & Contact | IQCradle",
    description: "IQCradle Support Center covering multi-region shipping, standard vs bespoke return & warranty policies, order tracking, product care, fit help, and contact.",
    activeNav: "support",
    bodyClass: "subpage page-contact",
    crumbs: [{ name: "Home", path: "/" }, { name: "Support", path: "/support/" }],
    bodyHtml
  }));
}

writeOut("shipping/index.html", renderPage({
  dirPath: "/shipping/",
  title: "Shipping & Delivery — IQCradle Global Policy",
  description: "Multi-region IQCradle shipping windows, duties & tax handling across Singapore, US, EU, UK, Japan, Australia, and Rest of World.",
  activeNav: "support",
  crumbs: [{ name: "Home", path: "/" }, { name: "Support", path: "/support/" }, { name: "Shipping & Delivery", path: "/shipping/" }],
  bodyHtml: `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs("../", [{ name: "Home", path: "/" }, { name: "Support", path: "/support/" }, { name: "Shipping & Delivery", path: "/shipping/" }])}
    <span class="v2-kicker">Global Logistics Configuration</span>
    <h1>Shipping &amp; Delivery.</h1>
    <p class="v2-lead">Select your destination region below to review configured dispatch windows and duties/tax handling slots.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">${renderRegionWidget()}</div></section>`
}));

writeOut("returns/index.html", renderPage({
  dirPath: "/returns/",
  title: "Returns, Exchanges & Warranty — IQCradle Policy",
  description: "Clear IQCradle return, exchange, and warranty terms distinguishing Tier 1 Standard Precision-Matched Products from Tier 2 Bespoke 3D-Scanned Products.",
  activeNav: "support",
  crumbs: [{ name: "Home", path: "/" }, { name: "Support", path: "/support/" }, { name: "Returns & Warranty", path: "/returns/" }],
  bodyHtml: `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs("../", [{ name: "Home", path: "/" }, { name: "Support", path: "/support/" }, { name: "Returns & Warranty", path: "/returns/" }])}
    <span class="v2-kicker">After-Sales Policy</span>
    <h1>Returns, Exchanges &amp; Warranty.</h1>
    <p class="v2-lead">Standard precision-matched items and bespoke 1-to-1 3D-scanned items are manufactured differently and carry clearly separated policies.</p>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">${renderPolicyCompare()}</div></section>`
}));

// -----------------------------------------------------------------------------
// 10. FIND YOUR FIT (/fit/, /fit/pillow/, /fit/insoles/) — Fixed 6-SKU & 100% Context Sync
// -----------------------------------------------------------------------------
function buildFitPage({ dirPath, defaultProduct, title, description, crumbLabel }) {
  const root = rootPrefixFor(dirPath);
  const isInsole = defaultProduct === "insole";
  const heroKicker = isInsole
    ? "Tier 1 Personalized Fit Matching · 3D Arch Insoles"
    : "Tier 1 Personalized Fit Matching · Contour Pillow";
  const heroH1 = isInsole
    ? "Match your arch & gait to 1 of 6 Precision-Matched Insole Configurations."
    : "Match your sleep posture to 1 of 6 Precision-Matched Pillow Configurations.";
  const heroLead = isInsole
    ? "Answer 5 quick questions on arch height, daily activity, pressure focus, footwear climate, and foot sensitivity to unlock your exact 3D Insole SKU — ready to order in your shoe size with no 3D foot scan required."
    : "Answer 5 quick questions on sleep posture, shoulder build, firmness preference, bedroom climate, and neck tension to unlock your exact Contour Pillow SKU — ready to order with no 3D scan required.";
  const factors = isInsole
    ? ["01 · Arch height", "02 · Daily activity & impact", "03 · Plantar pressure focus", "04 · Footwear climate", "05 · Foot routine & sensitivity"]
    : ["01 · Sleep posture", "02 · Shoulder frame", "03 · Lattice firmness", "04 · Bedroom climate", "05 · Neck & rest sensitivity"];
  const tier1Txt = isInsole
    ? "Tier 1 · Personalized Fit Matching — 5-factor foot & gait assessment mapped strictly to 6 Precision-Matched Insole SKUs (Cushioned/Structured × Low/Neutral/High arch). No 3D scan required."
    : "Tier 1 · Personalized Fit Matching — 5-factor sleep assessment mapped strictly to 6 Precision-Matched Contour Pillow SKUs (Soft/Firm × Low/Medium/High loft).";
  const tier2Txt = isInsole
    ? "Tier 2 · Bespoke 1-to-1 3D Foot Scan — Optional upgrade for asymmetric arches, clinical foot conditions, or bespoke millimeter-exact plantar geometry via our clinic partner network."
    : "Tier 2 · Bespoke 1-to-1 3D Scan — Optional clinical or partner cervical contour scan for one-of-one lattice geometry.";

  const crumbs = dirPath === "/fit/"
    ? [{ name: "Home", path: "/" }, { name: "Find Your Fit", path: "/fit/" }]
    : [{ name: "Home", path: "/" }, { name: "Find Your Fit", path: "/fit/" }, { name: crumbLabel, path: dirPath }];

  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    ${renderBreadcrumbs(root, crumbs)}
    <span class="v2-kicker" id="fitHeroKicker">${esc(heroKicker)}</span>
    <h1 id="fitHeroH1">${esc(heroH1)}</h1>
    <p class="v2-lead" id="fitHeroLead">${esc(heroLead)}</p>
    <div class="pdp-spec-chips" id="fitHeroFactors" style="margin-top:18px">${factors.map(f => `<span>${esc(f)}</span>`).join("")}</div>
    <div class="v2-grid-2" style="margin-top:22px">
      <div class="v2-card" style="padding:16px 20px"><p id="fitHeroTier1" style="margin:0;font-size:13.5px">${esc(tier1Txt)}</p></div>
      <div class="v2-card" style="padding:16px 20px"><p id="fitHeroTier2" style="margin:0;font-size:13.5px">${esc(tier2Txt)}</p></div>
    </div>
  </div></section>
  <section class="fit" id="fit" style="padding-top:36px">
    <div class="v2-wrap">
      <div class="fit-bypass-bar">
        <span>Already know what you want? Skip the 5-factor assessment and explore our catalog directly.</span>
        <div style="display:flex;gap:12px;flex-wrap:wrap">
          <a class="v2-link-arrow" href="${root}products/">Browse all products directly →</a>
          <a class="v2-link-arrow" href="${root}fit/pillow/">Pillow Fit URL</a>
          <a class="v2-link-arrow" href="${root}fit/insoles/">Insoles Fit URL</a>
        </div>
      </div>
    </div>
    <div class="fit-inner">
      <div class="fb" id="fitBuilder" data-product="${defaultProduct}" data-default-product="${defaultProduct}">
        <div class="fb-bar">
          <div class="fb-tabs" role="tablist" aria-label="Choose product to match">
            <button type="button" class="fb-tab${!isInsole ? " active" : ""}" role="tab" aria-selected="${!isInsole}" data-fb-product="pillow">Contour Pillow (6 SKUs)</button>
            <button type="button" class="fb-tab${isInsole ? " active" : ""}" role="tab" aria-selected="${isInsole}" data-fb-product="insole">3D Arch Insoles (6 SKUs)</button>
          </div>
          <div class="fb-prog"><span id="fbCount">0 of 5 chosen</span><div class="fb-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>
        </div>
        <div class="fb-grid">
          <div class="fb-steps" id="fbSteps"></div>
          <aside class="fb-live" id="fbLive" aria-live="polite">
            <div class="fb-live-head"><span class="eyebrow">Live Fit Preview</span><strong id="fbLiveCode">${isInsole ? "IQ-IN-·-·" : "IQ-CP-·-·"}</strong></div>
            <div class="fb-diagram" id="fbDiagram"></div>
            <dl class="fb-live-specs" id="fbLiveSpecs"></dl>
            <button type="button" class="btn btn-dark fb-reveal" id="fbReveal" disabled>Reveal my precision-matched SKU</button>
            <p class="fb-live-hint" id="fbLiveHint">Tap the cards — your profile updates instantly.</p>
          </aside>
        </div>
        <div class="fb-result" id="fbResult" hidden></div>
      </div>
    </div>
  </section>`;

  writeOut(`${dirPath.replace(/^\//, "")}index.html`, renderPage({
    dirPath,
    title,
    description,
    activeNav: "fit",
    bodyClass: "subpage page-fit",
    crumbs,
    bodyHtml
  }));
}

buildFitPage({
  dirPath: "/fit/",
  defaultProduct: "pillow",
  title: "Find Your Fit — Personalized 6-SKU Ergonomic Matching | IQCradle",
  description: "Match your sleep posture or foot arch to 1 of 6 Precision-Matched IQCradle configurations in 30 seconds — or explore bespoke 1-to-1 3D scan customization.",
  crumbLabel: "Find Your Fit"
});
buildFitPage({
  dirPath: "/fit/pillow/",
  defaultProduct: "pillow",
  title: "Pillow Fit Matching — 6 Precision-Matched Contour Pillow SKUs | IQCradle",
  description: "Answer 5 questions on sleep posture, shoulder build, firmness, and climate to match strictly to 1 of 6 IQCradle Contour Pillow configurations.",
  crumbLabel: "Contour Pillow"
});
buildFitPage({
  dirPath: "/fit/insoles/",
  defaultProduct: "insole",
  title: "Insole Fit Matching — 6 Precision-Matched 3D Arch Insole SKUs | IQCradle",
  description: "Answer 5 questions on arch height, gait activity, plantar pressure focus, and footwear climate to match strictly to 1 of 6 IQCradle 3D Arch Insole configurations.",
  crumbLabel: "3D Arch Insoles"
});

// -----------------------------------------------------------------------------
// 11. AD-READY MARKETING LANDING PAGE TEMPLATE (/lp/contour-pillow/)
// -----------------------------------------------------------------------------
{
  const root = "../../";
  const bodyHtml = `<section class="v2-page-head"><div class="v2-wrap">
    <span class="v2-kicker">IQCradle Flagship · Zoned 3D Lattice</span>
    <h1>Cradle Your Head. Rest Your Mind.</h1>
    <p class="v2-lead">Intelligent Support. Natural Comfort. Experience a breathable, rinse-clean 3D-printed ergonomic pillow tuned to your exact sleep posture across 6 Precision-Matched Configurations.</p>
    <div class="pdp-actions" style="margin-top:24px">
      <a class="btn btn-dark" href="${root}fit/pillow/">Find Your Pillow SKU in 30 Seconds →</a>
      <a class="btn btn-ghost" href="${root}products/contour-pillow/">View Full Product Specs</a>
    </div>
  </div></section>
  <section class="v2-sec"><div class="v2-wrap">
    <div class="v2-grid-3">
      <div class="v2-card"><h3>Zoned Cervical Loft</h3><p>Firmer neck bolster and softer cranial cradle printed continuously without glue seams.</p></div>
      <div class="v2-card"><h3>Open-Cell Cooling</h3><p>Unobstructed airflow through every elastomeric cell — zero memory-foam heat trap.</p></div>
      <div class="v2-card"><h3>Rinse-Clean Hygiene</h3><p>Unzip the cover and rinse the entire lattice core under running water.</p></div>
    </div>
  </div></section>`;

  writeOut("lp/contour-pillow/index.html", renderPage({
    dirPath: "/lp/contour-pillow/",
    title: "Cradle Your Head. Rest Your Mind. — IQCradle Contour Pillow",
    description: "Discover the IQCradle 3D-Printed Zoned-Lattice Contour Pillow. Match your sleep posture to 1 of 6 Precision-Matched Configurations in 30 seconds.",
    activeNav: "products",
    crumbs: [{ name: "Home", path: "/" }, { name: "Contour Pillow", path: "/lp/contour-pillow/" }],
    bodyHtml
  }));
}

// -----------------------------------------------------------------------------
// 12. LEGACY ROOT .HTML REDIRECTS (Zero 404s for any previously shared links!)
// -----------------------------------------------------------------------------
const legacyRedirects = [
  ["products.html", "products/"],
  ["studio.html", "3d-studio/"],
  ["specs.html", "technology/"],
  ["white-papers.html", "white-papers/"],
  ["about.html", "about/"],
  ["partners.html", "partners/"],
  ["contact.html", "support/"],
  ["fit.html", "fit/"]
];
for (const [legacyFile, target] of legacyRedirects) {
  const targetUrl = `${BASE_URL}/${target}`;
  writeOut(legacyFile, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Redirecting to IQCradle…</title>
<link rel="canonical" href="${targetUrl}">
<meta http-equiv="refresh" content="0; url=${target}">
<script>location.replace("${target}" + location.search + location.hash);</script>
</head>
<body><p>Redirecting to <a href="${target}">${target}</a>…</p></body>
</html>`);
}

// -----------------------------------------------------------------------------
// 13. SITEMAP.XML, ROBOTS.TXT, ROBOTS.PRODUCTION.TXT, FEEDS/PRODUCTS.JSON
// -----------------------------------------------------------------------------
const today = "2026-12-21";
const uniquePaths = [...new Set(allCanonicalPaths)];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniquePaths.map(p => `  <url><loc>${BASE_URL}${p}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>`;
writeOut("sitemap.xml", sitemapXml);

const robotsPreview = `# IQCradle GitHub Pages Preview Environment
# Prevents accidental search indexing of staging/preview URLs.
# On commercial launch at iqcradle.com, replace this file with robots.production.txt.
User-agent: *
Disallow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;
writeOut("robots.txt", robotsPreview);

const robotsProd = `# IQCradle Production Robots Policy (for https://iqcradle.com/)
# Explicitly permits search discovery & AI retrieval while keeping model training (GPTBot) separately configurable
# and protecting private user/scan/order routes.

User-agent: Googlebot
Allow: /
Disallow: /account/
Disallow: /orders/
Disallow: /scans/
Disallow: /fit-profile/

User-agent: Bingbot
Allow: /
Disallow: /account/
Disallow: /orders/
Disallow: /scans/
Disallow: /fit-profile/

User-agent: OAI-SearchBot
Allow: /
Disallow: /account/
Disallow: /orders/
Disallow: /scans/
Disallow: /fit-profile/

# Model training crawler configured separately from ChatGPT Search (OAI-SearchBot)
User-agent: GPTBot
Disallow: /

User-agent: *
Allow: /
Disallow: /account/
Disallow: /orders/
Disallow: /scans/
Disallow: /fit-profile/

Sitemap: ${PROD_URL}/sitemap.xml
`;
writeOut("robots.production.txt", robotsProd);

const productFeed = {
  feed_version: "1.0",
  schema_compatibility: ["Google Merchant Center", "OpenAI Commerce Feed Scaffold"],
  status: "scaffold_pre_commercial_launch",
  brand: site.brand,
  generated_at: today,
  items: productsData.products.map(p => ({
    id: p.slug,
    title: p.name,
    description: p.summary,
    link: `${PROD_URL}/products/${p.slug}/`,
    preview_link: `${BASE_URL}/products/${p.slug}/`,
    image_link: `${BASE_URL}/${p.heroImage}`,
    category: p.eyebrow,
    sku_variants: (p.configurations || []).map(s => ({ sku: s.sku, name: s.name || s.label, firmness: s.firmness || s.feel, profile: s.loft || s.arch || s.profile })),
    price: null,
    currency: null,
    availability: "regional_launch_pending"
  }))
};
writeOut("feeds/products.json", JSON.stringify(productFeed, null, 2));

console.log(`Built IQCradle v2 successfully! Canonical pages: ${uniquePaths.length}, Legacy redirects: ${legacyRedirects.length}`);
