/* Empacotamento local sem dependências. Não faz login, deploy ou alterações de DNS. */
import { copyFile, lstat, mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
const config = vm.runInNewContext(
  await readFile(path.join(root, "js/config.js"), "utf8") + "\nSIMONI_CONFIG"
);
const files = new Set([
  "index.html", "404.html", "_headers", "robots.txt", "sitemap.xml", "favicon.ico",
  "css/style.css", "js/config.js", "js/main.js", config.logo,
  "fonts/inter-var-latin.woff2", "fonts/instrument-serif-latin.woff2",
  "fonts/instrument-serif-italic-latin.woff2",
  "img/otimizadas/logo-simoni-192.webp", "img/otimizadas/logo-simoni-512.webp",
  "img/otimizadas/og-simoni.jpg", "img/otimizadas/favicon-32.png",
  "img/otimizadas/apple-touch-icon.png",
]);
function coletarMidias(value) {
  if (typeof value === "string" && /^(img|videos)\//.test(value)) files.add(value);
  else if (value && typeof value === "object") Object.values(value).forEach(coletarMidias);
}
coletarMidias(config);

async function listar(directory, prefix = "") {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const found = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error(`Link simbólico não permitido em dist: ${entry.name}`);
    const relative = prefix + entry.name;
    if (entry.isDirectory()) found.push(...await listar(path.join(directory, entry.name), relative + "/"));
    else found.push(relative);
  }
  return found;
}

// Não apagar pastas ou arquivos desconhecidos que possam ser trabalho do usuário.
const existing = await listar(output);
const unexpected = existing.filter((file) => !files.has(file));
if (unexpected.length) {
  throw new Error(`dist contém arquivos fora da lista pública: ${unexpected.join(", ")}. ` +
    "Mova dist para uma pasta de backup antes de gerar novamente; nada foi apagado.");
}
if (files.size > 1000) throw new Error("O pacote excede 1.000 arquivos para upload pelo painel Pages.");

let totalBytes = 0;
let largest = { name: "", size: 0 };
const missing = [];
// Validar tudo antes de sobrescrever uma versão anterior do pacote.
for (const file of files) {
  if (file.includes("\\") || file.split("/").some((part) => part === ".." || !part) ||
      path.isAbsolute(file)) throw new Error(`Caminho público inválido: ${file}`);
  let info;
  try {
    info = await lstat(path.join(root, file));
  } catch (error) {
    if (error.code === "ENOENT") { missing.push(file); continue; }
    throw error;
  }
  if (!info.isFile() || info.isSymbolicLink()) throw new Error(`Arquivo comum esperado: ${file}`);
  if (info.size >= 25 * 1024 * 1024) throw new Error(`Arquivo excede o limite de 25 MiB: ${file}`);
  totalBytes += info.size;
  if (info.size > largest.size) largest = { name: file, size: info.size };
}
if (missing.length) {
  throw new Error(`Arquivos do pacote ausentes no repositório (${missing.length}): ` +
    `${missing.sort().join(", ")}. Envie esses arquivos ao GitHub com os mesmos nomes e ` +
    "pastas; nada foi gerado em dist.");
}
for (const file of [...files].sort()) {
  const destination = path.join(output, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(root, file), destination);
}
console.log(`Pacote pronto em dist/: ${files.size} arquivos, ${(totalBytes / 1024 / 1024).toFixed(2)} MiB.`);
console.log(`Maior arquivo: ${largest.name} (${(largest.size / 1024 / 1024).toFixed(2)} MiB; limite: 25 MiB).`);
console.log("Apenas arquivos públicos foram copiados. Nenhum upload foi realizado.");
