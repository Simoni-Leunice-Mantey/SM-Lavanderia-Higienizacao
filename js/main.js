/* SIMONI — HTML, CSS e JavaScript puro. */
(function () {
  "use strict";
  if (typeof SIMONI_CONFIG === "undefined") {
    console.error("A configuração da Simoni não foi carregada.");
    return;
  }
  const config = SIMONI_CONFIG;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapar = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
  const icone = (name) => `<svg class="icone" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const whatsappURL = (message) => `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message)}`;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function preencherContatos() {
    $$("[data-whatsapp]").forEach((link) => {
      link.href = whatsappURL("Olá, Simoni! Vi o site e gostaria de mais informações sobre a higienização.");
    });
    $$("[data-telefone]").forEach((link) => {
      link.href = `tel:+${config.whatsapp}`;
      link.textContent = config.telefone;
    });
    $$("[data-instagram]").forEach((link) => {
      link.href = `https://www.instagram.com/${config.redesSociais.instagram}/`;
    });
    $$("[data-instagram-nome]").forEach((text) => {
      text.textContent = `@${config.redesSociais.instagram}`;
    });
    $$("[data-logo]").forEach((image) => { image.src = config.logo; });
    $$("[data-cidade]").forEach((text) => {
      text.textContent = `${config.endereco.cidade} · ${config.endereco.estado}`;
    });
    const address = `${config.endereco.rua}, ${config.endereco.cidade}, ${config.endereco.estado}, Brasil`;
    $$("[data-endereco]").forEach((text) => {
      text.textContent = `${config.endereco.rua} · ${config.endereco.cidade}–${config.endereco.estado}`;
    });
    const encoded = encodeURIComponent(address);
    $("#mapa").src = `https://www.google.com/maps?q=${encoded}&output=embed`;
    $$("[data-mapa]").forEach((link) => {
      link.href = `https://www.google.com/maps/search/?api=1&query=${encoded}`;
    });
    $("#ano-atual").textContent = new Date().getFullYear();
  }

  function cardVideo(video, gallery = false) {
    // Na galeria os cards de vídeo ficam sob o H2 da seção: usam H3. Em resultados há um H3 intermediário: usam H4.
    const titulo = gallery ? "h3" : "h4";
    return `<figure class="item-video ${gallery ? "item-galeria" : ""}" data-categoria="${escapar(video.categoria)}" data-tipo="video">
      <div class="video-moldura">
        <video controls preload="none" playsinline poster="${escapar(video.poster)}"
          aria-label="${escapar(video.legenda)}">
          <source src="${escapar(video.src)}" type="video/mp4">
          ${video.legendas ? `<track kind="captions" src="${escapar(video.legendas)}" srclang="pt-BR" label="Legenda de som (pt-BR)" default>` : ""}
          Seu navegador não suporta vídeo. <a href="${escapar(video.src)}">Abra o arquivo de vídeo</a>.
        </video>
      </div>
      <figcaption><span class="etapa ${video.etapa === "Depois" ? "etapa--depois" : ""}">${icone("play")}${escapar(video.etapa)}</span>
        <${titulo}>${escapar(video.legenda)}</${titulo}><p>${escapar(video.descricao)}</p>
      </figcaption>
    </figure>`;
  }

  function renderizar() {
    $("#grid-servicos").innerHTML = config.servicos.map((service) => `
      <article class="card-servico">
        <div class="card-imagem"><img src="${escapar(service.miniatura)}" alt="${escapar(service.titulo)}" width="${service.w}" height="${service.h}" loading="lazy" decoding="async"></div>
        <div class="card-conteudo"><span class="numero-servico">${service.numero}</span>
          <h3>${escapar(service.titulo)}</h3><p>${escapar(service.descricao)}</p>
          <button type="button" class="link-seta" data-orcamento data-servico="${escapar(service.id)}"
            aria-label="Pedir orçamento de ${escapar(service.titulo.toLowerCase())}">Pedir orçamento${icone("seta")}</button>
        </div>
      </article>`).join("");
    $("#servico-interesse").innerHTML += config.servicos.map((service) =>
      `<option value="${escapar(service.id)}">${escapar(service.titulo)}</option>`).join("");

    $("#grid-antesdepois").innerHTML = config.antesDepois.map((pair, index) => `
      <article class="card-antesdepois">
        <div class="comparacao-fotos">
          ${["antes", "depois"].map((stage) => {
            const title = stage === "antes" ? "Antes" : "Depois";
            return `<figure><button type="button" class="foto-comparacao" data-par="${index}" data-etapa="${stage}"
              aria-label="Ampliar ${title.toLowerCase()}: ${escapar(pair.titulo)}">
              <img src="${escapar(pair[stage === "antes" ? "miniaturaAntes" : "miniaturaDepois"])}"
                alt="${title}: ${escapar(pair.titulo)}" loading="lazy" decoding="async" width="${pair.w}" height="${pair.h}">
              <span class="etapa ${stage === "depois" ? "etapa--depois" : ""}">${title}</span>
              <span class="ampliar-indicador">${icone("expandir")}</span>
            </button></figure>`;
          }).join("")}
        </div>
        <div class="comparacao-texto"><h3>${escapar(pair.titulo)}</h3><p>${escapar(pair.descricao)}</p></div>
      </article>`).join("");
    $("#grid-videos-resultados").innerHTML = config.videos.map((video) => cardVideo(video)).join("");
    $("#grid-galeria").innerHTML = config.galeriaImagens.map((image, index) => `
      <figure class="item-galeria item-foto" data-categoria="${escapar(image.categoria)}" data-tipo="foto">
        <button type="button" data-galeria-imagem="${index}" aria-label="Ampliar: ${escapar(image.alt)}">
          <img src="${escapar(image.miniatura)}" alt="${escapar(image.alt)}" width="${image.w}" height="${image.h}" loading="lazy" decoding="async">
          <span class="ampliar-indicador">${icone("expandir")}</span>
        </button>
        <figcaption><span class="etapa ${image.etapa === "Depois" ? "etapa--depois" : ""}">${escapar(image.etapa)}</span><p>${escapar(image.alt)}</p></figcaption>
      </figure>`).join("") + config.videos.map((video) => cardVideo(video, true)).join("");
  }

  function inicializarMenu() {
    const hamburger = $(".hamburger");
    const menu = $(".nav-menu");
    const mobile = window.matchMedia("(max-width: 900px)");
    let aberto = false;
    function atualizar() {
      menu.classList.toggle("ativo", aberto);
      menu.inert = mobile.matches && !aberto;
      hamburger.setAttribute("aria-expanded", String(aberto));
      hamburger.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
    }
    function fechar() {
      aberto = false;
      atualizar();
    }
    hamburger.addEventListener("click", () => { aberto = !aberto; atualizar(); });
    $$("a", menu).forEach((link) => link.addEventListener("click", fechar));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && aberto) { fechar(); hamburger.focus(); }
    });
    document.addEventListener("click", (event) => {
      if (aberto && !menu.contains(event.target) && !hamburger.contains(event.target)) fechar();
    });
    mobile.addEventListener("change", fechar);
    atualizar();
  }

  function prepararDialog(dialog) {
    let origem;
    $$("[data-fechar-dialog]", dialog).forEach((button) =>
      button.addEventListener("click", () => dialog.close()));
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("dialog-aberto");
      if (origem?.isConnected) origem.focus({ preventScroll: true });
    });
    return (button) => {
      origem = button;
      dialog.showModal();
      document.body.classList.add("dialog-aberto");
    };
  }

  function inicializarGaleria() {
    const dialog = $("#lightbox");
    const abrir = prepararDialog(dialog);
    let imagens = [];
    let atual = 0;
    function mostrar() {
      const image = imagens[atual];
      $("#lightbox-imagem").src = image.src;
      $("#lightbox-imagem").alt = image.alt;
      $("#lightbox-legenda").textContent = image.alt;
      $("#lightbox-contador").textContent = `${atual + 1} / ${imagens.length}`;
    }
    function mudar(step) {
      atual = (atual + step + imagens.length) % imagens.length;
      mostrar();
    }
    $$("[data-galeria-imagem]").forEach((button) => {
      button.addEventListener("click", () => {
        const botoesVisiveis = $$("#grid-galeria .item-foto:not([hidden]) [data-galeria-imagem]");
        imagens = botoesVisiveis.map((item) => config.galeriaImagens[Number(item.dataset.galeriaImagem)]);
        atual = botoesVisiveis.indexOf(button);
        mostrar();
        abrir(button);
      });
    });
    $$("[data-par]").forEach((button) => {
      button.addEventListener("click", () => {
        const pair = config.antesDepois[Number(button.dataset.par)];
        imagens = ["antes", "depois"].map((stage) => ({
          src: pair[stage], alt: `${stage === "antes" ? "Antes" : "Depois"}: ${pair.titulo}`,
        }));
        atual = button.dataset.etapa === "antes" ? 0 : 1;
        mostrar();
        abrir(button);
      });
    });
    $("#imagem-anterior").addEventListener("click", () => mudar(-1));
    $("#imagem-proxima").addEventListener("click", () => mudar(1));
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        mudar(event.key === "ArrowLeft" ? -1 : 1);
      }
    });
    const filters = $$(".filtro-btn");
    const items = $$("#grid-galeria .item-galeria");
    function filtrar(filter) {
      items.forEach((item) => {
        item.hidden = !(filter === "todos" || item.dataset.categoria === filter ||
          (filter === "videos" && item.dataset.tipo === "video"));
        if (item.hidden) $("video", item)?.pause();
      });
      const visible = items.filter((item) => !item.hidden).length;
      $("#contagem-galeria").textContent = `${visible} ${visible === 1 ? "registro" : "registros"} na galeria`;
    }
    filters.forEach((button) => button.addEventListener("click", () => {
      filters.forEach((other) => {
        other.classList.toggle("ativo", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      });
      filtrar(button.dataset.filtro);
    }));
    filtrar("todos");
    // Um vídeo por vez, inclusive entre galeria e resultados.
    const videos = $$("video");
    videos.forEach((video) => video.addEventListener("play", () =>
      videos.forEach((other) => { if (other !== video) other.pause(); })));
  }

  function inicializarOrcamento() {
    const dialog = $("#modal-orcamento");
    const abrir = prepararDialog(dialog);
    const form = $(".form-orcamento");
    const phone = form.elements.telefone;
    const name = form.elements.nome;
    const feedback = $("#retorno-formulario");
    // Uma edição exige nova revisão; não oferecer uma mensagem com dados antigos.
    ["input", "change"].forEach((type) => form.addEventListener(type, () => {
      feedback.hidden = true;
    }));
    $$("[data-orcamento]").forEach((button) => button.addEventListener("click", () => {
      if (button.dataset.servico) form.elements.servico.value = button.dataset.servico;
      feedback.hidden = true;
      abrir(button);
    }));
    function validar() {
      const digits = phone.value.replace(/\D/g, "");
      const local = digits.startsWith("55") && digits.length > 11 ? digits.slice(2) : digits;
      phone.setCustomValidity(/^[1-9]{2}\d{8,9}$/.test(local) ? "" : "Informe um telefone com DDD e 10 ou 11 dígitos.");
      name.setCustomValidity(name.value.trim() ? "" : "Informe seu nome.");
    }
    [phone, name].forEach((input) => input.addEventListener("input", validar));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      validar();
      if (!form.reportValidity()) return;
      const service = config.servicos.find((item) => item.id === form.elements.servico.value);
      const message = [
        "Olá, Simoni! Gostaria de um orçamento.",
        `Nome: ${name.value.trim()}`,
        `Telefone: ${phone.value.trim()}`,
        `Serviço: ${service.titulo}`,
        form.elements.mensagem.value.trim() ? `Detalhes: ${form.elements.mensagem.value.trim()}` : "",
      ].filter(Boolean).join("\n");
      const url = whatsappURL(message);
      $("#whatsapp-fallback").href = url;
      feedback.hidden = false;
      // Não fechar ou apagar o formulário: pop-ups podem ser bloqueados.
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  function inicializarNavegacao() {
    const top = $(".voltar-topo");
    top.addEventListener("click", () => {
      $("#inicio").scrollIntoView({ behavior: prefersReducedMotion.matches ? "instant" : "smooth" });
      $(".marca").focus({ preventScroll: true });
    });
    function onScroll() {
      top.hidden = window.scrollY < 600;
      $(".cabecalho").classList.toggle("rolado", window.scrollY > 20);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    // Conteúdo é visível por padrão; a revelação discreta acontece só nos títulos de seção.
    if ("IntersectionObserver" in window && !prefersReducedMotion.matches) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.animate(
              [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
              { duration: 550, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
            );
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
      $$(".section-title").forEach((item) => observer.observe(item));
    }
  }

  preencherContatos();
  renderizar();
  inicializarMenu();
  inicializarGaleria();
  inicializarOrcamento();
  inicializarNavegacao();
})();
