import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const site = "https://sm-lavanderia-higienizacao.pages.dev/";
const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("tag fornecida pelo proprietário está no head para verificação no Google", () => {
  const head = read("index.html").split("</head>")[0];
  assert.ok(head.includes('<meta name="google-site-verification" content="UvUqBxOaAf3Zv2yWhYLcjZHcP3RaTsqvavUpcsC0OPU" />'));
});

test("página inicial declara uma única URL oficial e compartilhamento absoluto", () => {
  const html = read("index.html");
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)];
  assert.equal(canonical.length, 1);
  assert.equal(canonical[0][1], site);
  assert.ok(html.includes(`<meta property="og:url" content="${site}">`));
  const image = site + "img/otimizadas/og-simoni.jpg";
  assert.ok(html.includes(`<meta property="og:image" content="${image}">`));
  assert.ok(html.includes(`<meta name="twitter:image" content="${image}">`));
  assert.ok(html.includes('<meta property="og:image:type" content="image/jpeg">'));
  assert.ok(html.includes('<meta property="og:image:width" content="1200">'));
  assert.ok(html.includes('<meta property="og:image:height" content="630">'));
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(html.includes('<meta property="og:image:alt" content="Cartão da SIMONI'));
  assert.ok(html.includes('<meta name="twitter:image:alt" content="Cartão da SIMONI'));
  assert.ok(!html.includes('name="robots" content="noindex"'));
});

test("imagem de compartilhamento é JPEG 1200x630", () => {
  const file = new URL("../img/otimizadas/og-simoni.jpg", import.meta.url);
  const bytes = readFileSync(file);
  assert.equal(bytes[0], 0xff, "assinatura SOI");
  assert.equal(bytes[1], 0xd8, "assinatura SOI");
  assert.equal(bytes[bytes.length - 2], 0xff, "fim do JPEG");
  assert.equal(bytes[bytes.length - 1], 0xd9, "fim do JPEG");
  let pos = 2;
  let size;
  while (pos + 9 < bytes.length) {
    assert.equal(bytes[pos], 0xff, "marcador JPEG");
    while (bytes[pos] === 0xff) pos++;
    const marker = bytes[pos++];
    const length = bytes.readUInt16BE(pos);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      size = { height: bytes.readUInt16BE(pos + 3), width: bytes.readUInt16BE(pos + 5) };
      break;
    }
    pos += length;
  }
  assert.deepEqual(size, { width: 1200, height: 630 });
  assert.ok(bytes.length < 300 * 1024, `tamanho: ${bytes.length} bytes`);
});

test("JSON-LD descreve somente o negócio local com dados confirmados", () => {
  const html = read("index.html");
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const data = JSON.parse(scripts[0][1]);
  assert.equal(data["@context"], "https://schema.org");
  assert.equal(data["@type"], "LocalBusiness");
  assert.equal(data.url, site);
  assert.equal(data.image, site + "img/otimizadas/og-simoni.jpg");
  assert.equal(data.logo, site + "img/otimizadas/logo-simoni-512.webp");
  assert.equal(data.telephone, "+5545998477656");
  assert.equal(data.address["@type"], "PostalAddress");
  assert.equal(data.address.streetAddress, "Travessa Vereador Neldo Meinerz, 74");
  assert.equal(data.address.addressLocality, "Nova Santa Rosa");
  assert.equal(data.address.addressRegion, "PR");
  assert.equal(data.address.addressCountry, "BR");
  assert.deepEqual(data.sameAs, ["https://www.instagram.com/sm03.2025/"]);
  assert.ok(data.hasMap.startsWith("https://www.google.com/maps/search/?api=1&query="));
  assert.ok(decodeURIComponent(data.hasMap).includes("Nova Santa Rosa, PR"));
  for (const campo of ["openingHours", "openingHoursSpecification", "priceRange", "aggregateRating",
    "review", "geo", "email"]) {
    assert.ok(!(campo in data), `não inventar ${campo}`);
  }
});

test("robots permite rastreamento e aponta para o sitemap oficial", () => {
  const robots = read("robots.txt");
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /^Allow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${site}sitemap.xml`));
  assert.ok(!/^Disallow:\s*\/\s*$/m.test(robots));
});

test("sitemap contém somente a home pública, sem inventar páginas para as seções", () => {
  const sitemap = read("sitemap.xml");
  assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locations, [site]);
  assert.ok(!sitemap.includes("404.html"));
  assert.ok(!sitemap.includes("<lastmod>"), "não inventar data de atualização");
});
