import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { openBrowser } from "./browser-helper.mjs";

const browser = await openBrowser();
let failures = 0;
async function check(name, fn) {
  try { await fn(); console.log("PASS", name); }
  catch (error) { failures++; console.error("FAIL", name, error.message); }
}
try {
  await browser.send("Emulation.setDeviceMetricsOverride", {
    width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false,
  });
  await browser.navigate();
  await check("serviços dinâmicos estão visíveis", async () => {
    const visible = await browser.evaluate(`(() => {
      const card = document.querySelector(".card-servico");
      card.scrollIntoView();
      return new Promise(resolve => setTimeout(() => resolve(getComputedStyle(card).opacity === "1"), 1000));
    })()`);
    assert.equal(visible, true);
  });
  await check("filtro seleciona apenas as poltronas", async () => {
    const result = await browser.evaluate(`(() => {
      document.querySelector('[data-filtro="poltronas"]').click();
      const items = [...document.querySelectorAll(".item-galeria")];
      return {
        visible: items.filter(i => !i.hidden && getComputedStyle(i).display !== "none").map(i => i.dataset.categoria),
        pressed: document.querySelector('[data-filtro="poltronas"]').getAttribute("aria-pressed")
      };
    })()`);
    assert.ok(result.visible.length > 0);
    assert.ok(result.visible.every((category) => category === "poltronas"));
    assert.equal(result.pressed, "true");
  });
  await check("ampliação abre por botão e ESC devolve o foco", async () => {
    assert.equal(await browser.evaluate(`(() => {
      const button = document.querySelector('.item-galeria:not([hidden]) button');
      if (!button) return false;
      button.focus(); button.click();
      return document.querySelector("#lightbox").open;
    })()`), true);
    await browser.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await browser.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    assert.equal(await browser.evaluate(`!document.querySelector("#lightbox").open &&
      document.activeElement.matches(".item-galeria button")`), true);
  });
  await check("CTA abre orçamento e mantém serviço selecionado", async () => {
    assert.equal(await browser.evaluate(`(() => {
      const button = document.querySelector(".card-servico [data-orcamento]");
      button.click();
      return document.querySelector("#modal-orcamento").open &&
        document.querySelector("#servico-interesse").value === button.dataset.servico;
    })()`), true);
  });
  await check("WhatsApp recebe texto correto sem perder os dados", async () => {
    const result = await browser.evaluate(`(() => {
      const form = document.querySelector(".form-orcamento");
      form.elements.nome.value = "Maria & João";
      form.elements.telefone.value = "45999887766";
      form.elements.mensagem.value = "Limpar sofá\\nDuas peças";
      let opened;
      const originalOpen = window.open;
      window.open = (url) => { opened = url; return null; };
      form.requestSubmit();
      window.open = originalOpen;
      return { url: opened, name: form.elements.nome.value,
        fallback: document.querySelector("#whatsapp-fallback")?.href };
    })()`);
    const url = new URL(result.url);
    assert.equal(url.pathname, "/5545998477656");
    const text = url.searchParams.get("text");
    assert.ok(text.includes("Maria & João"));
    assert.ok(text.includes("\n"));
    assert.ok(!text.includes("%0A"));
    assert.equal(result.name, "Maria & João");
    assert.equal(result.fallback, result.url);
    await browser.evaluate(`document.querySelector("#modal-orcamento").close()`);
  });
  await check("editar orçamento invalida o link da mensagem anterior", async () => {
    const result = await browser.evaluate(`(() => {
      document.querySelector(".card-servico [data-orcamento]").click();
      const form = document.querySelector(".form-orcamento");
      const originalOpen = window.open;
      window.open = () => null;
      form.requestSubmit();
      const wasVisible = !document.querySelector("#retorno-formulario").hidden;
      form.elements.mensagem.value = "Pedido atualizado";
      form.elements.mensagem.dispatchEvent(new Event("input", { bubbles: true }));
      const hiddenAfterEdit = document.querySelector("#retorno-formulario").hidden;
      window.open = originalOpen;
      document.querySelector("#modal-orcamento").close();
      return { wasVisible, hiddenAfterEdit };
    })()`);
    assert.equal(result.wasVisible, true);
    assert.equal(result.hiddenAfterEdit, true);
  });
  await check("vídeos possuem controles e não iniciam sozinhos", async () => {
    assert.equal(await browser.evaluate(`(() => {
      const videos = [...document.querySelectorAll("video")];
      return videos.length >= 8 && videos.every(v => v.controls && !v.autoplay && v.preload === "none");
    })()`), true);
  });
  await check("todas as fotos visíveis carregam", async () => {
    const broken = await browser.evaluate(`(async () => {
      document.querySelector('[data-filtro="todos"]').click();
      const images = [...document.querySelectorAll("img")];
      images.forEach(i => i.loading = "eager");
      await Promise.all(images.map(i => i.decode().catch(() => {})));
      return images.filter(i => !i.naturalWidth).map(i => i.getAttribute("src"));
    })()`);
    assert.deepEqual(broken, []);
  });
  await check("contatos e mapa usam Nova Santa Rosa", async () => {
    assert.equal(await browser.evaluate(`(() => {
      const links = [...document.querySelectorAll('a[href*="wa.me"]')];
      return links.length > 3 && links.every(a => new URL(a.href).pathname === "/5545998477656") &&
        document.querySelector('[data-instagram]').href === "https://www.instagram.com/sm03.2025/" &&
        decodeURIComponent(document.querySelector("#mapa").src).includes("Nova Santa Rosa");
    })()`), true);
  });
  for (const [width, height] of [[375, 812], [812, 375], [768, 1024], [1440, 1000]]) {
    await check(`layout ${width}x${height} sem transbordamento`, async () => {
      await browser.send("Emulation.setDeviceMetricsOverride", {
        width, height, deviceScaleFactor: 1, mobile: width < 600,
      });
      const result = await browser.evaluate(`(async () => {
        window.scrollTo({ top: 0, behavior: "instant" });
        await new Promise(resolve => requestAnimationFrame(resolve));
        return { viewport: innerWidth, content: document.documentElement.scrollWidth };
      })()`);
      assert.ok(result.content <= result.viewport, JSON.stringify(result));
      const screenshot = await browser.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      await writeFile(path.join(browser.profile, `simoni-${width}.png`), Buffer.from(screenshot.data, "base64"));
    });
  }
  await check("menu móvel fecha com ESC sem links ocultos focáveis", async () => {
    await browser.send("Emulation.setDeviceMetricsOverride", {
      width: 375, height: 812, deviceScaleFactor: 1, mobile: true,
    });
    assert.equal(await browser.evaluate(`(() => {
      document.querySelector(".hamburger").click();
      return document.querySelector(".hamburger").getAttribute("aria-expanded") === "true";
    })()`), true);
    await browser.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await browser.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    assert.equal(await browser.evaluate(`document.querySelector(".hamburger").getAttribute("aria-expanded")`), "false");
    assert.equal(await browser.evaluate(`document.querySelector(".nav-menu").inert`), true);
  });
  await check("filtros de vídeo e tapete respeitam o conteúdo", async () => {
    assert.equal(await browser.evaluate(`(() => {
      document.querySelector('[data-filtro="videos"]').click();
      const videos = [...document.querySelectorAll(".item-galeria:not([hidden])")];
      document.querySelector('[data-filtro="tapetes"]').click();
      const rugs = [...document.querySelectorAll(".item-galeria:not([hidden])")];
      document.querySelector('[data-filtro="todos"]').click();
      return videos.length === 4 && videos.every(item => item.dataset.tipo === "video") &&
        rugs.length === 1 && rugs[0].dataset.categoria === "tapetes";
    })()`), true);
  });
  await check("formulário rejeita telefone incompleto e nome vazio", async () => {
    const invalid = await browser.evaluate(`(() => {
      document.querySelector("[data-orcamento]").click();
      const form = document.querySelector(".form-orcamento");
      form.elements.nome.value = "   ";
      form.elements.telefone.value = "123";
      form.elements.nome.dispatchEvent(new Event("input"));
      form.elements.telefone.dispatchEvent(new Event("input"));
      return !form.checkValidity() && !form.elements.nome.validity.valid &&
        !form.elements.telefone.validity.valid;
    })()`);
    assert.equal(invalid, true);
    await browser.evaluate(`document.querySelector("#modal-orcamento").close()`);
  });
  await check("borda dos campos do orçamento tem contraste mínimo de 3:1", async () => {
    const ratio = await browser.evaluate(`(async () => {
      document.querySelector(".banner [data-orcamento]").click();
      const el = document.querySelector("#nome");
      const rgb = (value) => value.match(/\\d+/g).slice(0, 3).map(Number);
      const lum = (channels) => {
        const c = channels.map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      const style = getComputedStyle(el);
      const [a, b] = [lum(rgb(style.borderTopColor)), lum(rgb(style.backgroundColor))].sort((x, y) => y - x);
      document.querySelector("#modal-orcamento").close();
      await new Promise(resolve => setTimeout(resolve, 30));
      return (a + 0.05) / (b + 0.05);
    })()`);
    assert.ok(ratio >= 3, `contraste medido: ${ratio}`);
  });
  await check("hierarquia de títulos sem salto na galeria", async () => {
    assert.equal(await browser.evaluate(`(() => {
      const galeria = document.querySelector("#grid-galeria");
      const resultados = document.querySelector("#grid-videos-resultados");
      return galeria.querySelectorAll(".item-video h3").length === 4 &&
        galeria.querySelectorAll(".item-video h4").length === 0 &&
        resultados.querySelectorAll(".item-video h4").length === 4;
    })()`), true);
  });
  await check("nome acessível contém o texto visível dos controles", async () => {
    assert.equal(await browser.evaluate(`(() => {
      const norm = value => value.replace(/\\s+/g, " ").trim().toLowerCase();
      const fixo = document.querySelector(".whatsapp-fixo");
      const marca = document.querySelector(".cabecalho .marca");
      const rodape = document.querySelector(".marca-rodape");
      return norm(fixo.getAttribute("aria-label")).includes(norm("Vamos conversar?")) &&
        norm(marca.getAttribute("aria-label")).includes("simoni leunice mantey") &&
        norm(marca.getAttribute("aria-label")).includes("lavanderia & higienização") &&
        norm(rodape.getAttribute("aria-label")).includes("simoni leunice mantey") &&
        norm(rodape.getAttribute("aria-label")).includes("voltar ao início") &&
        !document.querySelector("#imagem-anterior").hasAttribute("aria-label") &&
        norm(document.querySelector("#imagem-anterior").textContent) === "anterior" &&
        norm(document.querySelector("#imagem-proxima").textContent) === "próxima";
    })()`), true);
  });
  await check("abrir dialog não desloca o conteúdo horizontalmente", async () => {
    await browser.send("Emulation.setDeviceMetricsOverride", {
      width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false,
    });
    const shift = await browser.evaluate(`(async () => {
      const caixa = () => {
        const rect = document.querySelector(".container").getBoundingClientRect();
        return { left: rect.left, width: rect.width };
      };
      const antes = caixa();
      document.querySelector(".banner [data-orcamento]").click();
      const aberto = { ...caixa(), overflow: getComputedStyle(document.body).overflow,
        gutter: getComputedStyle(document.documentElement).scrollbarGutter };
      document.querySelector("#modal-orcamento").close();
      await new Promise(resolve => setTimeout(resolve, 50));
      const depois = caixa();
      return { antes, aberto, depois };
    })()`);
    assert.equal(shift.aberto.overflow, "hidden", JSON.stringify(shift));
    assert.equal(shift.aberto.gutter, "stable", JSON.stringify(shift));
    assert.equal(shift.antes.left, shift.aberto.left, JSON.stringify(shift));
    assert.equal(shift.antes.width, shift.aberto.width, JSON.stringify(shift));
    assert.equal(shift.antes.left, shift.depois.left, JSON.stringify(shift));
  });
  await check("preferência por movimento reduzido mantém conteúdo visível", async () => {
    await browser.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    assert.equal(await browser.evaluate(`getComputedStyle(document.documentElement).scrollBehavior === "auto" &&
      getComputedStyle(document.querySelector(".card-servico")).opacity === "1"`), true);
  });
  await check("os quatro vídeos locais são decodificáveis", async () => {
    const result = await browser.evaluate(`(async () => {
      const videos = [...document.querySelectorAll("#grid-videos-resultados video")];
      return Promise.all(videos.map(video => new Promise(resolve => {
        const timeout = setTimeout(() => resolve({ ok: false, src: video.currentSrc }), 15000);
        video.onloadeddata = () => {
          clearTimeout(timeout);
          resolve({ ok: video.videoWidth > 0 && video.duration > 0,
            width: video.videoWidth, height: video.videoHeight });
        };
        video.onerror = () => { clearTimeout(timeout); resolve({ ok: false, src: video.currentSrc }); };
        video.preload = "auto"; video.load();
      })));
    })()`);
    assert.equal(result.length, 4);
    assert.ok(result.every((video) => video.ok), JSON.stringify(result));
  });
  await check("vídeos têm legenda de som em português carregada", async () => {
    const result = await browser.evaluate(`(async () => {
      const videos = [...document.querySelectorAll("#grid-videos-resultados video")];
      return Promise.all(videos.map(video => new Promise(resolve => {
        const track = video.querySelector('track[kind="captions"][srclang="pt-BR"]');
        if (!track) return resolve({ ok: false, why: "sem faixa" });
        const finish = () => resolve({ ok: track.readyState === 2 &&
          !!track.track.cues && track.track.cues.length > 0,
          ready: track.readyState,
          cues: track.track.cues ? [...track.track.cues].map(cue => cue.text) : [] });
        if (track.readyState === 2) return finish();
        const timer = setTimeout(finish, 10000);
        track.addEventListener("load", () => { clearTimeout(timer); finish(); }, { once: true });
        track.addEventListener("error", () => { clearTimeout(timer); finish(); }, { once: true });
      })));
    })()`);
    assert.equal(result.length, 4);
    assert.ok(result.every((item) => item.ok && item.cues.length > 0 &&
      item.cues.every((text) => /^\[.+\]$/.test(text))), JSON.stringify(result));
  });
  await check("sem exceções JavaScript ou arquivos locais ausentes", async () => {
    assert.deepEqual(browser.errors, []);
    assert.deepEqual(browser.missing.filter((url) => url !== "/favicon.ico"), []);
  });
  if (process.env.SIMONI_TEST_BUILD === "1") {
    await check("pacote público funciona com CSP sem violações", async () => {
      assert.deepEqual(await browser.evaluate("window.__cspViolations"), []);
      const response = await fetch(browser.origin);
      assert.ok(response.headers.get("content-security-policy").includes("frame-ancestors 'none'"));
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    });
  }
  console.log("Screenshots:", browser.profile);
} finally {
  await browser.close();
}
process.exitCode = failures ? 1 : 0;
