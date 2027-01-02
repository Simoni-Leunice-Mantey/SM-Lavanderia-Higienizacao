import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
const read = (file) => readFileSync(path.join(output, file), "utf8");

function list(directory, prefix = "") {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix + entry.name;
    return entry.isDirectory() ? list(path.join(directory, entry.name), name + "/") : [name];
  });
}

test("build Cloudflare gera apenas os arquivos públicos necessários", () => {
  const result = spawnSync(process.execPath, ["scripts/build.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const files = list(output);
  for (const required of ["index.html", "404.html", "_headers", "robots.txt", "sitemap.xml",
    "css/style.css", "js/config.js", "js/main.js", "Logo.Simoni01.png"]) {
    assert.ok(files.includes(required), required);
  }
  assert.ok(files.length < 1000);
  assert.ok(files.every((file) => !/^(tests|scripts|docs|node_modules)\//.test(file)));
  assert.ok(!files.includes("img/simoni/imagen.simoni.jpeg"), "anúncio antigo fora do pacote");
  assert.ok(!files.includes("img/geni/geni.poltrona depois.jpeg"), "duplicata fora do pacote");
  assert.ok(!files.includes("img/simoni/imagen.simoni.06 antes.jpeg"), "cópia duplicada da foto do colchão fora do pacote");
  assert.ok(files.includes("img/otimizadas/colchao-detalhe-1.webp"));
  assert.ok(!files.includes("img/otimizadas/colchao-detalhe-2.webp"), "miniatura duplicada fora do pacote");
  for (const legend of ["sofa-braco", "sofa-assento", "sofa-resultado", "colchao-resultado"]) {
    assert.ok(files.includes(`videos/legendas/${legend}.vtt`), `legenda ${legend}.vtt no pacote`);
  }
  assert.ok(files.includes("img/otimizadas/og-simoni.jpg"), "imagem de compartilhamento no pacote");
  assert.ok(!files.includes("scripts/og-card.html"), "cartão de desenvolvimento fora do pacote");
  assert.ok(!files.includes("README.md"));
  assert.ok(!files.includes("logo-demo.html"));
  assert.ok(files.every((file) => statSync(path.join(output, file)).size < 25 * 1024 * 1024));
  assert.equal(read("index.html"), readFileSync(path.join(root, "index.html"), "utf8"));
});

test("pacote aplica proteções sem autorizar scripts externos ou inline", () => {
  const headers = read("_headers");
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Referrer-Policy: no-referrer/);
  assert.match(headers, /Content-Security-Policy:.*script-src 'self'/);
  assert.match(headers, /frame-ancestors 'none'/);
  assert.match(headers, /frame-src https:\/\/www\.google\.com https:\/\/maps\.google\.com/);
  assert.ok(!headers.includes("unsafe-inline") && !headers.includes("unsafe-eval"));
  assert.ok(headers.split("\n").every((line) => line.length < 2000));
  assert.ok(!read("404.html").includes("<script"));
});

test("Workers usa somente assets de dist e resposta 404 real", () => {
  const config = JSON.parse(readFileSync(path.join(root, "wrangler.json"), "utf8"));
  assert.equal(config.assets.directory, "./dist");
  assert.equal(config.assets.not_found_handling, "404-page");
  assert.ok(!config.main, "não há Worker executável ou backend");
  assert.ok(!config.routes, "não inventar domínio ou alterar DNS");
  assert.ok(existsSync(path.join(output, "404.html")));
});

test("build não apaga nem publica arquivo desconhecido em dist", () => {
  const fixture = path.join(output, "arquivo-particular-de-teste.txt");
  writeFileSync(fixture, "arquivo de teste; preservar", { flag: "wx" });
  try {
    const result = spawnSync(process.execPath, ["scripts/build.mjs"], { cwd: root, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /dist contém arquivos fora da lista pública/);
    assert.equal(readFileSync(fixture, "utf8"), "arquivo de teste; preservar");
  } finally {
    unlinkSync(fixture);
  }
});
