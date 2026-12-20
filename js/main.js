(function () {
  "use strict";

  const CONFIG = window.ALTGEN_CONFIG || {};

  /* ---------- Enlaces y versión desde config.js ---------- */
  const getPath = (obj, path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), obj);

  document.querySelectorAll("[data-link]").forEach((el) => {
    const url = getPath(CONFIG, el.dataset.link);
    // Ignora los marcadores sin rellenar como "[TU_ENLACE_DE_DISCORD]" o "#"
    const valid = url && url !== "#" && !url.startsWith("[");
    if (valid) el.href = url;
    // Las redes sin enlace se ocultan para no mostrar enlaces muertos
    else if (el.dataset.link.startsWith("socials.")) el.hidden = true;
  });
  document.querySelectorAll("[data-version]").forEach((el) => {
    if (CONFIG.version) el.textContent = CONFIG.version;
  });
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Reloj de la barra de terminal ---------- */
  const clock = document.getElementById("sys-clock");
  if (clock) {
    const tick = () => (clock.textContent = new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Utilidades ---------- */
  const escapeHTML = (str = "") =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const formatDate = (iso) => {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso || "";
    return d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  };

  const slug = (s = "") =>
    s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");

  // URLs http(s) del texto -> enlaces que abren en otra pestaña. Todo se escapa: el texto normal,
  // el href y el texto del enlace; solo se aceptan http:// y https:// (nunca javascript:).
  // La puntuación final (".", ",", ")"...) se queda fuera del enlace.
  const URL_RE = /https?:\/\/[^\s<>"']+/g;
  const linkify = (str = "") => {
    const text = String(str);
    let out = "";
    let last = 0;
    for (const m of text.matchAll(URL_RE)) {
      const url = m[0].replace(/[.,;:!?)\]]+$/, "");
      out += escapeHTML(text.slice(last, m.index));
      out += `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(url)}</a>`;
      last = m.index + url.length;
    }
    return out + escapeHTML(text.slice(last));
  };

  // El contenido completo admite párrafos separados por línea en blanco,
  // listas con líneas que empiezan por "- " y URLs clicables.
  const renderContent = (text = "") =>
    String(text)
      .split(/\n\s*\n/)
      .map((block) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.trim().startsWith("- "))) {
          return "<ul>" + lines.map((l) => `<li>${linkify(l.trim().slice(2))}</li>`).join("") + "</ul>";
        }
        return `<p>${linkify(block).replace(/\n/g, "<br>")}</p>`;
      })
      .join("");

  /* ---------- Noticias ---------- */
  const grid = document.getElementById("news-grid");
  const modal = document.getElementById("news-modal");
  const modalImg = modal.querySelector(".modal__img");
  let news = [];

  const pad = (n) => String(n).padStart(2, "0");
  // Nombre de "archivo" para la tarjeta y el modal: actualizacion_2026-12-18.log
  const fileName = (item) => `${slug(item.categoria) || "noticia"}_${item.fecha || "sin-fecha"}.log`;

  function cardHTML(item, index) {
    const media = item.imagen
      ? `<img class="news-card__img" src="${escapeHTML(item.imagen)}" alt="" loading="lazy" />`
      : `<span class="news-card__placeholder" aria-hidden="true"><img src="assets/launcher/images/retro/logo-stamp.svg" alt="" width="64" height="64" /></span>`;
    return `
      <button type="button" class="news-card" data-index="${index}" aria-haspopup="dialog">
        <span class="news-card__head" aria-hidden="true">
          <span class="news-card__head-id"><span class="icon icon--news"></span>MOD.${pad(index + 1)}</span>
          <span>${escapeHTML(fileName(item))}</span>
        </span>
        ${media}
        <div class="news-card__body">
          <div class="news-card__meta">
            <span class="tag tag--${slug(item.categoria)}">${escapeHTML(item.categoria)}</span>
            <time datetime="${escapeHTML(item.fecha)}">${formatDate(item.fecha)}</time>
          </div>
          <h3>${escapeHTML(item.titulo)}</h3>
          <p>${escapeHTML(item.resumen)}</p>
          <span class="news-card__more">&gt; LEER_MÁS<span aria-hidden="true"> _</span></span>
        </div>
      </button>`;
  }

  function openModal(item) {
    if (item.imagen) {
      modalImg.src = item.imagen;
      modalImg.hidden = false;
    } else {
      modalImg.removeAttribute("src");
      modalImg.hidden = true;
    }
    const tag = document.getElementById("modal-tag");
    tag.textContent = item.categoria || "";
    tag.className = `tag tag--${slug(item.categoria)}`;
    const date = document.getElementById("modal-date");
    date.textContent = formatDate(item.fecha);
    date.setAttribute("datetime", item.fecha || "");
    document.getElementById("modal-file").textContent = fileName(item);
    document.getElementById("modal-title").textContent = item.titulo || "";
    document.getElementById("modal-content").innerHTML = renderContent(item.contenido || item.resumen);
    modal.showModal();
    document.body.style.overflow = "hidden";
  }

  modal.addEventListener("close", () => (document.body.style.overflow = ""));
  modal.querySelector(".modal__close").addEventListener("click", () => modal.close());
  // Cerrar al hacer clic fuera de la tarjeta
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".news-card");
    if (card) openModal(news[Number(card.dataset.index)]);
  });

  async function loadNews() {
    try {
      const res = await fetch("noticias.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      news = (Array.isArray(data) ? data : data.noticias || [])
        .slice()
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
      grid.innerHTML = news.length
        ? news.map(cardHTML).join("")
        : '<p class="news-status">&gt; 0 registros. Aún no hay noticias, ¡vuelve pronto!</p>';
    } catch (err) {
      console.error("No se pudieron cargar las noticias:", err);
      grid.innerHTML =
        '<p class="news-status news-status--error">[ ERROR ] No se pudieron cargar las noticias. Si abriste el archivo directamente, usa un servidor local (ver README).</p>';
    }
  }

  loadNews();
})();
