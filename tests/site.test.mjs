import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";

const config = vm.runInNewContext(
  readFileSync(new URL("../js/config.js", import.meta.url), "utf8") + "\nSIMONI_CONFIG"
);
const root = new URL("../", import.meta.url);

test("nome completo correto aparece ao lado do logo e na apresentação", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal((html.match(/<strong>Simoni Leunice Mantey<\/strong>/g) || []).length, 2);
  assert.ok(html.includes("<p>Simoni Leunice Mantey</p>"));
  assert.ok(!html.includes("Simoni Leimice Mantey"));
});

test("contatos usam apenas os dados confirmados", () => {
  assert.equal(config.whatsapp, "5545998477656");
  assert.equal(config.telefone, "(45) 99847-7656");
  assert.equal(config.redesSociais.instagram, "sm03.2025");
  assert.equal(config.endereco.rua, "Travessa Vereador Neldo Meinerz, 74");
  assert.equal(config.endereco.cidade, "Nova Santa Rosa");
  assert.equal(config.endereco.estado, "PR");
  assert.equal(config.depoimentos.length, 0);
});

test("todos os arquivos de mídia cadastrados existem", () => {
  const paths = [
    config.logo,
    ...config.servicos.map((item) => item.imagem),
    ...config.servicos.map((item) => item.miniatura),
    ...config.galeriaImagens.map((item) => typeof item === "string" ? item : item.src),
    ...config.galeriaImagens.map((item) => item.miniatura),
    ...config.videos.map((item) => item.src),
    ...config.videos.map((item) => item.poster),
    ...config.videos.map((item) => item.legendas),
    ...config.antesDepois.flatMap((item) => [item.antes, item.depois]),
    ...config.antesDepois.flatMap((item) => [item.miniaturaAntes, item.miniaturaDepois]),
  ];
  const absent = paths.filter((path) => !existsSync(new URL(path, root)));
  assert.deepEqual(absent, []);
});

test("galeria tem categorias e etapas explícitas", () => {
  for (const image of config.galeriaImagens) {
    assert.ok(image.src && image.alt);
    assert.ok(["camas", "poltronas", "sofas", "tapetes"].includes(image.categoria));
    assert.ok(["Antes", "Depois", "Registro"].includes(image.etapa));
    assert.notEqual(image.src, "img/simoni/imagen.simoni.jpeg", "não divulgar anúncio com telefone antigo");
  }
  assert.ok(config.videos.some((item) => item.etapa === "Durante"));
  assert.ok(config.videos.some((item) => item.etapa === "Depois"));
});

test("galeria não repete a mesma fonte de foto com legendas diferentes", () => {
  const sources = config.galeriaImagens.map((image) => image.src);
  assert.equal(new Set(sources).size, sources.length);
  assert.ok(!sources.includes("img/simoni/imagen.simoni.06 antes.jpeg"), "duplicata da foto do colchão preservada, não exibida duas vezes");
});

test("vídeos apontam para legenda de som WebVTT existente e não vazia", () => {
  for (const video of config.videos) {
    assert.match(video.legendas, /^videos\/legendas\/[\w-]+\.vtt$/);
    const vtt = readFileSync(new URL("../" + video.legendas, import.meta.url), "utf8");
    assert.ok(vtt.startsWith("WEBVTT\n"), video.legendas);
    assert.match(vtt, /00:00:00\.000 --> \d\d:\d\d:\d\d\.\d{3}\n\[.+\]/, video.legendas);
  }
});
