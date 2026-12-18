"use strict";

const searchForm = document.querySelector("#site-search");
const searchInput = document.querySelector("#search");
const popup = document.querySelector("#search-popup");
const suggestionList = document.querySelector("#suggestions");
const categoryFilter = document.querySelector("#category-filter");
const materialFilter = document.querySelector("#material-filter");
const catalog = document.querySelector("#products");
const showAllButton = document.querySelector("#show-all");
const dialog = document.querySelector("#detail-dialog");
const dialogContent = document.querySelector("#dialog-content");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");

const productById = new Map(products.map((product) => [product.id, product]));
const categoryById = new Map(categories.map((category) => [category.id, category]));
const guideById = new Map(guides.map((guide) => [guide.id, guide]));
const storageKey = "koer-demo-saved-v1";
const initialLimit = 4;
const saved = readSaved();
let appliedQuery = "";
let showFullCatalog = false;
let suggestions = [];
let activeSuggestion = -1;
let feedbackTimer;
let draftUrl;

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[¼½¾]/g, (fraction) => ({ "¼": "1/4", "½": "1/2", "¾": "3/4" })[fraction])
    .replace(/(?<=\d)\s*\/\s*(?=\d)/g, "/")
    .replace(/(?<=\d)\s*[x×]\s*(?=\d)/g, "x")
    .replace(/[^a-z0-9/]+/g, " ").trim();
}

function compact(value) {
  return normalize(value).replaceAll(" ", "");
}

function productScore(product, query) {
  const code = compact(product.sku);
  const condensed = compact(query);
  if (!condensed) return 1;
  if (code === condensed) return 100;
  if (condensed.length >= 3 && code.includes(condensed)) return 65;

  const name = normalize(product.name);
  const fields = normalize([
    product.sku, product.caption, product.search, product.description, categoryById.get(product.category).title,
    ...product.tags, ...Object.values(product.specs),
  ].join(" "));
  const terms = normalize(query).split(" ");
  if (!terms.every((term) => name.includes(term) || fields.includes(term))) return 0;
  return 10 + terms.filter((term) => name.includes(term)).length * 3;
}

function searchProducts(query) {
  return products
    .map((product) => ({ product, score: productScore(product, query) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .map(({ product }) => product);
}

function showSuggestions() {
  const query = searchInput.value.trim();
  const normalized = normalize(query);
  activeSuggestion = -1;
  searchInput.removeAttribute("aria-activedescendant");

  if (!normalized) {
    suggestions = ["žlab 600", "KB-72001-05", "ventil 1/2"].map((label) => ({ label, query: label, type: "query", icon: "search" }));
    document.querySelector("#search-hint").textContent = "Zkuste hledat podle názvu, kódu nebo rozměru.";
  } else {
    const matches = searchProducts(query);
    const matchingTopics = (items) => items.filter((item) => {
      const field = normalize(`${item.title} ${item.search}`);
      return normalized.split(" ").every((term) => field.includes(term));
    });
    suggestions = [
      ...matches.slice(0, 4).map((product) => ({
        label: product.name, meta: product.sku, id: product.id, type: "product", icon: "search",
      })),
      ...matchingTopics(categories).slice(0, 2).map((item) => ({
        label: item.title, meta: "Kategorie", id: item.id, type: "category", icon: "arrow",
      })),
      ...matchingTopics(guides).slice(0, 2).map((item) => ({
        label: item.title, meta: "Poradna a podklady", id: item.id, type: "guide", icon: "file",
      })),
    ];
    document.querySelector("#search-hint").textContent = suggestions.length
      ? "Návrhy hledání"
      : "Nic jsme nenašli. Zkuste kratší název nebo kód.";
    if (matches.length) {
      suggestions.push({ label: `Zobrazit výsledky (${matches.length})`, query, type: "query", icon: "arrow" });
    }
  }

  suggestionList.innerHTML = suggestions.map((item, index) => `
    <button class="suggestion" type="button" id="suggestion-${index}" tabindex="-1"
      role="option" aria-selected="false" data-suggestion="${index}">
      ${icon(item.icon)} <span><strong>${item.label}</strong>${item.meta ? `<small>${item.meta}</small>` : ""}</span>
    </button>
  `).join("");
  popup.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
  document.querySelector("#search-announcement").textContent = suggestions.length
    ? `Počet návrhů: ${suggestions.length}.`
    : "Žádné návrhy.";
}

function hideSuggestions() {
  popup.hidden = true;
  activeSuggestion = -1;
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
}

function activateSuggestion(index) {
  const item = suggestions[index];
  hideSuggestions();
  if (item.type === "product") openProduct(item.id);
  if (item.type === "guide") openGuide(item.id);
  if (item.type === "category") applyCategory(item.id);
  if (item.type === "query") applyQuery(item.query);
}

searchInput.addEventListener("input", showSuggestions);
searchInput.addEventListener("focus", showSuggestions);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !popup.hidden) {
    event.preventDefault();
    hideSuggestions();
  }
  if (event.key === "Enter" && !popup.hidden && activeSuggestion >= 0) {
    event.preventDefault();
    activateSuggestion(activeSuggestion);
  }
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  if (popup.hidden) showSuggestions();
  if (!suggestions.length) return;
  const direction = event.key === "ArrowDown" ? 1 : -1;
  const start = activeSuggestion < 0 && direction < 0 ? 0 : activeSuggestion;
  activeSuggestion = (start + direction + suggestions.length) % suggestions.length;
  Array.from(suggestionList.children).forEach((option, index) => {
    option.setAttribute("aria-selected", String(index === activeSuggestion));
  });
  const selected = suggestionList.children[activeSuggestion];
  searchInput.setAttribute("aria-activedescendant", selected.id);
  selected.scrollIntoView({ block: "nearest" });
});
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  applyQuery(searchInput.value);
});
suggestionList.addEventListener("mousedown", (event) => event.preventDefault());
suggestionList.addEventListener("click", (event) => {
  const option = event.target.closest("[data-suggestion]");
  if (option) activateSuggestion(Number(option.dataset.suggestion));
});
document.addEventListener("pointerdown", (event) => {
  if (!searchForm.contains(event.target)) hideSuggestions();
});
searchForm.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !searchForm.contains(event.relatedTarget)) hideSuggestions();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || dialog.open
    || event.target.closest("input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  searchInput.focus();
});

function catalogImage(product, lazy = true) {
  return `<img src="assets/${product.image}" ${lazy ? 'loading="lazy"' : ""} alt="">`;
}

function productCard(product) {
  return `
    <article class="product">
      <div class="product-visual">${catalogImage(product)}</div>
      <div class="product-body">
        <p class="product-meta">${product.sku}</p>
        <h3>${product.name}</h3>
        <p class="product-spec">${product.caption}</p>
        <button class="text-link product-detail" type="button" data-product="${product.id}"
          aria-label="Detail produktu ${product.name}, ${product.sku}">Detail produktu ${icon("arrow")}</button>
      </div>
      <button class="icon-button product-save" type="button" data-save="${product.id}"
        aria-label="Uložit ${product.sku}" aria-pressed="${saved.has(product.id)}">
        ${icon("bookmark")}
      </button>
    </article>
  `;
}

function renderCatalog() {
  const category = categoryFilter.value;
  const material = materialFilter.value;
  const matched = searchProducts(appliedQuery).filter((product) =>
    (category === "all" || product.category === category) && (material === "all" || product.tags.includes(material)));
  const visible = showFullCatalog ? matched : matched.slice(0, initialLimit);

  catalog.innerHTML = visible.length ? visible.map(productCard).join("") : `
    <div class="empty"><strong>Žádné odpovídající produkty.</strong>
    Upravte dotaz nebo vymažte filtry a zobrazte celý ukázkový katalog.</div>`;
  document.querySelector("#results-count").textContent = `Zobrazeno ${visible.length} z ${matched.length}`;
  document.querySelector("#reset-filters").hidden = !appliedQuery && category === "all" && material === "all";
  const summary = document.querySelector("#query-summary");
  summary.hidden = !appliedQuery;
  summary.textContent = appliedQuery ? `Výsledky pro „${appliedQuery}“` : "";
  showAllButton.hidden = visible.length === matched.length;
}

function resetCatalog() {
  categoryFilter.value = "all";
  materialFilter.value = "all";
  searchInput.value = "";
  appliedQuery = "";
  showFullCatalog = false;
}

function focusCatalog() {
  const title = document.querySelector("#catalog-title");
  if (location.hash !== "#katalog") location.hash = "katalog";
  title.focus({ preventScroll: true });
  document.querySelector("#katalog").scrollIntoView();
}

function applyCategory(category) {
  if (dialog.open) dialog.close();
  hideSuggestions();
  resetCatalog();
  categoryFilter.value = category;
  renderCatalog();
  focusCatalog();
}

function applyQuery(query) {
  hideSuggestions();
  resetCatalog();
  appliedQuery = normalize(query) ? query.trim() : "";
  searchInput.value = appliedQuery;
  renderCatalog();
  focusCatalog();
}

for (const filter of [categoryFilter, materialFilter]) {
  filter.addEventListener("change", () => {
    showFullCatalog = false;
    renderCatalog();
  });
}

document.querySelector("#reset-filters").addEventListener("click", () => {
  resetCatalog();
  renderCatalog();
  categoryFilter.focus();
});

showAllButton.addEventListener("click", () => {
  showFullCatalog = true;
  renderCatalog();
  catalog.querySelectorAll(".product-detail")[initialLimit]?.focus();
});

const tags = [...new Set(products.flatMap((product) => product.tags))];
for (const tag of tags.sort((first, second) => first.localeCompare(second, "cs"))) {
  materialFilter.add(new Option(tag, tag));
}

function readSaved() {
  try {
    const entries = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Map(entries.filter(([id, quantity]) =>
      productById.has(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 99999));
  } catch {
    return new Map();
  }
}

function persistSaved() {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]));
  } catch {
    // The current list still works when storage is disabled.
  }
}

function syncSavedControls() {
  const count = document.querySelector("#saved-count");
  count.textContent = saved.size;
  count.hidden = !saved.size;
  document.querySelector(".saved-toggle").setAttribute("aria-label", `Uložené produkty (${saved.size})`);

  document.querySelectorAll("[data-save]").forEach((button) => {
    const isSaved = saved.has(button.dataset.save);
    button.setAttribute("aria-pressed", String(isSaved));
    if (button.classList.contains("button")) {
      button.innerHTML = `${icon(isSaved ? "check" : "bookmark")} ${isSaved ? "Uloženo v seznamu" : "Uložit do seznamu"}`;
    }
  });
}

function notifySaved(message) {
  const status = document.querySelector("#feedback");
  status.hidden = false;
  status.textContent = message;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { status.hidden = true; }, 2200);
}

function toggleSaved(id) {
  if (saved.has(id)) {
    saved.delete(id);
    if (!dialog.open) notifySaved("Produkt odebrán ze seznamu.");
  } else {
    saved.set(id, 1);
    if (!dialog.open) notifySaved("Produkt uložen do seznamu.");
  }
  persistSaved();
  syncSavedControls();
}

function openDialog(content, view) {
  dialogContent.innerHTML = content;
  dialog.dataset.view = view;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("#dialog-title").focus();
}

function openProduct(id) {
  const product = productById.get(id);
  openDialog(`
    <p class="product-meta">${product.sku} · ${categoryById.get(product.category).title}</p>
    <h2 id="dialog-title" tabindex="-1">${product.name}</h2>
    <div class="detail-layout">
      <div class="detail-image">${catalogImage(product, false)}</div>
      <div>
        <p>${product.description}</p>
        <dl class="detail-specs">
          ${Object.entries(product.specs).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}
        </dl>
        ${product.document ? `<div class="document-links"><a href="${product.document}" download>Stáhnout výkres ${icon("download")}</a></div>` : ""}
      </div>
    </div>
    <div class="actions">
      <a class="button button-primary" href="${product.url}">Zobrazit na KOER.cz ${icon("external")}</a>
      <button class="button button-outline" type="button" data-save="${id}" aria-label="Uložit ${product.sku}"></button>
    </div>
  `, "product");
  syncSavedControls();
}

function openGuide(id) {
  const guide = guideById.get(id);
  openDialog(`
    <h2 id="dialog-title" tabindex="-1">${guide.title}</h2>
    <p>${guide.intro}</p>
    ${guide.points.length ? `<ul class="guide-points">${guide.points.map((point) => `<li>${point}</li>`).join("")}</ul>` : ""}
    <div class="document-links">${guide.links.map((link) => {
      if (link.category) return `<a href="#katalog" data-category="${link.category}">${link.label} ${icon("arrow")}</a>`;
      return `<a href="${link.url}" ${link.download ? "download" : ""}>${link.label} ${icon(link.download ? "download" : "external")}</a>`;
    }).join("")}</div>
  `, "guide");
}

function savedRows() {
  return `
    <ul class="saved-rows">${[...saved].map(([id, quantity]) => {
      const product = productById.get(id);
      return `
        <li class="saved-row">
          <div><strong>${product.name}</strong><small>${product.sku}</small></div>
          <label>Počet ks
            <input type="number" min="1" max="99999" step="1" required value="${quantity}"
              aria-label="Počet kusů ${product.sku}" data-quantity="${id}">
          </label>
          <button type="button" class="icon-button" data-remove="${id}" aria-label="Odebrat ${product.sku}">${icon("close")}</button>
        </li>`;
    }).join("")}</ul>
  `;
}

function openSaved() {
  openDialog(`
    <h2 id="dialog-title" tabindex="-1">Uložené produkty</h2>
    <p>${saved.size ? "Seznam zůstává v tomto prohlížeči. Počty kusů můžete upravit pro poptávku." : "Přidejte produkty pomocí ikony záložky v katalogu."}</p>
    ${saved.size ? savedRows() : ""}
    <div class="actions">
      ${saved.size ? '<button class="button button-primary" type="button" data-open="inquiry">Připravit poptávku</button>' : ""}
      <a class="button button-outline" href="#katalog" data-category="all">Prohlédnout katalog</a>
    </div>
  `, "saved");
}

function openInquiry() {
  openDialog(`
    <h2 id="dialog-title" tabindex="-1">Připravit firemní poptávku</h2>
    <p>Vytvořte si souhrn, který můžete stáhnout nebo otevřít v e-mailu.</p>
    <form class="inquiry-form" id="inquiry-form">
      <label>Název firmy <input name="company" required autocomplete="organization" maxlength="120"></label>
      <label>Kontaktní e-mail <input name="email" type="email" required autocomplete="email" maxlength="120"></label>
      <div class="wide" id="inquiry-products">
        ${saved.size ? savedRows() : '<p>Seznam z katalogu je prázdný. Popište níže, co potřebujete.</p>'}
      </div>
      <label class="wide">${saved.size ? "Poznámka k poptávce (volitelné)" : "Co potřebujete?"}
        <textarea name="note" rows="3" maxlength="800" ${saved.size ? "" : "required"}></textarea>
      </label>
      <div class="actions wide">
        <button class="button button-primary" type="submit">Vytvořit souhrn ${icon("arrow")}</button>
      </div>
    </form>
  `, "inquiry");

  dialogContent.querySelector("#inquiry-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const items = [...form.querySelectorAll("[data-quantity]")].map((input) => {
      const product = productById.get(input.dataset.quantity);
      return `• ${product.sku} | ${product.name} | ${input.valueAsNumber} ks`;
    }).join("\n");
    const note = fields.get("note").trim();
    const draft = [
      "Dobrý den, prosím o cenovou nabídku a informaci o dostupnosti.",
      `Firma: ${fields.get("company").trim()}\nKontaktní e-mail: ${fields.get("email")}`,
      items, note,
    ].filter(Boolean).join("\n\n");
    showDraft(draft);
  });
}

function releaseDraft() {
  if (draftUrl) URL.revokeObjectURL(draftUrl);
  draftUrl = undefined;
}

function showDraft(draft) {
  releaseDraft();
  draftUrl = URL.createObjectURL(new Blob([draft], { type: "text/plain;charset=utf-8" }));
  openDialog(`
    <h2 id="dialog-title" tabindex="-1">Souhrn poptávky</h2>
    <p>Souhrn je připravený. Poptávku můžete dokončit ve svém e-mailovém programu.</p>
    <div class="inquiry-preview" id="draft-text"></div>
    <div class="actions">
      <a class="button button-primary" id="draft-download" download="koer-poptavka.txt">Stáhnout souhrn ${icon("download")}</a>
      <a class="button button-outline" id="draft-email">Otevřít v e-mailu ${icon("mail")}</a>
    </div>
  `, "draft");
  dialogContent.querySelector("#draft-text").textContent = draft;
  dialogContent.querySelector("#draft-download").href = draftUrl;
  dialogContent.querySelector("#draft-email").href = `mailto:koersanitarycz@gmail.com?subject=${encodeURIComponent("Poptávka KOER")}&body=${encodeURIComponent(draft)}`;
}

dialog.addEventListener("close", releaseDraft);
dialog.addEventListener("change", (event) => {
  const input = event.target.closest("[data-quantity]");
  if (!input || !input.validity.valid) return;
  saved.set(input.dataset.quantity, input.valueAsNumber);
  persistSaved();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog || event.target.closest(".dialog-close")) dialog.close();
});

function setMenu(open) {
  navigation.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Zavřít navigaci" : "Otevřít navigaci");
  menuButton.innerHTML = icon(open ? "close" : "menu");
}

menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("click", (event) => {
  const control = event.target.closest("[data-category], [data-product], [data-guide], [data-save], [data-open], [data-remove]");
  if (!control || event.defaultPrevented) return;
  const { category, product, guide, save, open, remove } = control.dataset;
  if (category) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    applyCategory(category);
  }
  if (product) openProduct(product);
  if (guide) openGuide(guide);
  if (save) toggleSaved(save);
  if (open === "saved") openSaved();
  if (open === "inquiry") openInquiry();
  if (remove) {
    saved.delete(remove);
    persistSaved();
    syncSavedControls();
    if (dialog.dataset.view === "saved") {
      openSaved();
    } else {
      const list = document.querySelector("#inquiry-products");
      control.closest(".saved-row").remove();
      if (!saved.size) {
        list.innerHTML = "<p>Seznam z katalogu je prázdný. Popište níže, co potřebujete.</p>";
        const note = document.querySelector("#inquiry-form textarea");
        note.required = true;
        note.parentElement.firstChild.textContent = "Co potřebujete?";
      }
      (list.querySelector("[data-remove]") || dialogContent.querySelector("textarea")).focus();
    }
  }
});

renderCatalog();
syncSavedControls();
