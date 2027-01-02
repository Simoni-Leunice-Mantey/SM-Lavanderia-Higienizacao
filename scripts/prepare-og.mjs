// Gera a imagem de compartilhamento (1200x630 JPEG) a partir do cartão local.
// Requer Node e Chrome/Edge instalado, como os demais testes. Não publica nada.
import { writeFile } from "node:fs/promises";
import { openBrowser } from "../tests/browser-helper.mjs";

const browser = await openBrowser();
try {
  await browser.send("Emulation.setDeviceMetricsOverride", {
    width: 1200, height: 630, deviceScaleFactor: 1, mobile: false,
  });
  await browser.navigate(browser.origin + "/scripts/og-card.html");
  const pronto = await browser.evaluate(`(async () => {
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
    await document.fonts.ready;
    return { largura: innerWidth, altura: innerHeight,
      imagens: [...document.images].map((image) => image.naturalWidth > 0) };
  })()`);
  if (pronto.largura !== 1200 || pronto.altura !== 630 || pronto.imagens.some((ok) => !ok)) {
    throw new Error(`Cartão não renderizou como esperado: ${JSON.stringify(pronto)}`);
  }
  const screenshot = await browser.send("Page.captureScreenshot", {
    format: "jpeg", quality: 90, captureBeyondViewport: false,
  });
  const target = new URL("../img/otimizadas/og-simoni.jpg", import.meta.url);
  await writeFile(target, Buffer.from(screenshot.data, "base64"));
  console.log("Imagem de compartilhamento gerada: img/otimizadas/og-simoni.jpg (1200x630, JPEG).");
} finally {
  await browser.close();
}
