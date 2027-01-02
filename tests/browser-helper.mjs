// Test harness using the installed Chromium and Node's native WebSocket.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { mkdtemp, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const testBuild = process.env.SIMONI_TEST_BUILD === "1";
const root = fileURLToPath(new URL(testBuild ? "../dist/" : "../", import.meta.url));
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".jpeg": "image/jpeg", ".jpg": "image/jpeg",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".mp4": "video/mp4", ".vtt": "text/vtt; charset=utf-8" };

export async function openBrowser() {
  const missing = [];
  const customHeaders = {};
  if (testBuild) {
    // Apenas a regra global utilizada pelo projeto, não um emulador completo da Cloudflare.
    const lines = readFileSync(path.join(root, "_headers"), "utf8").split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim() || line.startsWith("#") || line === "/*") continue;
      const match = line.match(/^\s+([^:]+):\s*(.*)$/);
      if (!match) throw new Error("O teste local aceita somente o bloco global /* de _headers.");
      customHeaders[match[1]] = match[2];
    }
  }
  const server = createServer(async (req, res) => {
    for (const [name, value] of Object.entries(customHeaders)) res.setHeader(name, value);
    try {
      const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      const file = path.resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
      if (!file.startsWith(root) || !existsSync(file)) {
        missing.push(pathname);
        res.writeHead(404).end();
        return;
      }
      const { size } = await stat(file);
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = range ? Number(range[1]) : 0;
      const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      const headers = { "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        "Content-Length": end - start + 1, "Accept-Ranges": "bytes" };
      if (range) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
      res.writeHead(range ? 206 : 200, headers);
      createReadStream(file, { start, end }).pipe(res);
    } catch {
      res.writeHead(500).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const executable = process.env.CHROME_PATH || [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find(existsSync);
  if (!executable) throw new Error("Defina CHROME_PATH para Chrome/Edge instalado.");
  const profile = await mkdtemp(path.join(process.env.LOCALAPPDATA, "Temp", "opencode", "simoni-browser-"));
  const browser = spawn(executable, ["--headless=new", "--disable-gpu", "--no-first-run",
    "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const endpoint = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error("Chrome não iniciou.")), 20000);
    browser.stderr.on("data", (data) => {
      output += data;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
    browser.once("error", reject);
  });
  const debugOrigin = "http://" + new URL(endpoint).host;
  const pages = await (await fetch(debugOrigin + "/json/list")).json();
  const page = pages.find((item) => item.type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const promise = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) promise?.reject(new Error(JSON.stringify(message.error)));
      else promise?.resolve(message.result);
    }
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails);
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const requestID = ++id;
      pending.set(requestID, { resolve, reject });
      socket.send(JSON.stringify({ id: requestID, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + ": " +
      result.exceptionDetails.exception?.description);
    return result.result.value;
  }
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", event => {
        window.__cspViolations.push({ directive: event.violatedDirective, uri: event.blockedURI });
      });`,
  });
  await send("Network.enable");
  // External services are outside these local functional tests.
  await send("Network.setBlockedURLs", {
    urls: ["*google.com/maps*", "*fonts.googleapis.com*", "*fonts.gstatic.com*"],
  });
  async function navigate(url = origin) {
    const loaded = new Promise((resolve) => {
      const listener = ({ data }) => {
        if (JSON.parse(data).method === "Page.domContentEventFired") {
          socket.removeEventListener("message", listener);
          resolve();
        }
      };
      socket.addEventListener("message", listener);
    });
    await send("Page.navigate", { url });
    await loaded;
  }
  return { origin, send, evaluate, navigate, errors, missing, profile,
    async close() {
      socket.close();
      browser.kill();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    } };
}
