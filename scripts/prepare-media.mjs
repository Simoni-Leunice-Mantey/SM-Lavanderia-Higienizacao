// Deriva miniaturas das mídias locais, sem alterar os originais.
// Requer Node e Chrome/Edge instalado. Nenhum pacote precisa ser instalado.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import vm from "node:vm";
import { openBrowser } from "../tests/browser-helper.mjs";

const config = vm.runInNewContext(
  await readFile(new URL("../js/config.js", import.meta.url), "utf8") + "\nSIMONI_CONFIG"
);
const browser = await openBrowser();
try {
  await mkdir(new URL("../img/otimizadas/", import.meta.url), { recursive: true });
  await browser.navigate(browser.origin + "/logo-demo.html");
  const jobs = config.galeriaImagens.map((image) => ({
    src: image.src, dest: image.miniatura, width: 1000, type: "image",
  }));
  for (const width of [192, 512]) {
    jobs.push({ src: config.logo, dest: `img/otimizadas/logo-simoni-${width}.webp`, width, type: "image" });
  }
  jobs.push(...config.videos.map((video) => ({
    src: video.src, dest: video.poster, width: 500, type: "video",
  })));
  for (const job of jobs) {
    const result = await browser.evaluate(`(async () => {
      const job = ${JSON.stringify(job)};
      let media;
      if (job.type === "image") {
        media = new Image(); media.src = job.src; await media.decode();
      } else {
        media = document.createElement("video");
        media.muted = true; media.preload = "auto"; media.src = job.src;
        document.body.append(media);
        await new Promise((resolve, reject) => {
          media.onloadedmetadata = resolve;
          media.onerror = () => reject(new Error(job.src));
        });
        media.currentTime = Math.min(1, media.duration / 2);
        await new Promise(resolve => media.onseeked = resolve);
      }
      const w = media.naturalWidth || media.videoWidth;
      const h = media.naturalHeight || media.videoHeight;
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(w, job.width);
      canvas.height = Math.round(canvas.width * h / w);
      canvas.getContext("2d").drawImage(media, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/webp", .83);
      media.remove();
      return { data, width: canvas.width, height: canvas.height };
    })()`);
    await writeFile(new URL("../" + job.dest, import.meta.url), Buffer.from(result.data.split(",")[1], "base64"));
    console.log(job.dest, `${result.width}x${result.height}`);
  }
} finally {
  await browser.close();
}
