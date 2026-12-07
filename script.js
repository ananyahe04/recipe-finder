// ---------- Main app: intro, navigation, categories, search ----------

// Each food block pulls recipes from one or more API sources.
//   { search: "burger" }            -> search by name
//   { key: "c", value: "Dessert" }  -> filter by category / attribute
const CATEGORIES = [
  {
    title: "Fast Food", blurb: "Burgers, pizza & quick bites", api: "meal",
    sources: [
      { search: "burger" }, { search: "pizza" }, { search: "sandwich" },
      { search: "taco" }, { search: "fries" }, { search: "wings" },
    ],
  },
  {
    title: "Desserts", blurb: "Cakes, pies & sweet treats", api: "meal",
    sources: [{ key: "c", value: "Dessert" }],
  },
  {
    title: "Mid Day Meals", blurb: "Hearty lunches & mains", api: "meal",
    sources: [
      { key: "c", value: "Pasta" }, { key: "c", value: "Chicken" }, { key: "c", value: "Vegetarian" },
    ],
  },
  {
    title: "Beverages", blurb: "Coffee, tea, shakes & coolers", api: "drink",
    sources: [
      { key: "c", value: "Coffee / Tea" }, { key: "c", value: "Shake" }, { key: "a", value: "Non_Alcoholic" },
    ],
  },
  {
    title: "Salads & Sauces", blurb: "Fresh bowls, dips & dressings", api: "meal",
    sources: [
      { search: "salad" }, { search: "sauce" }, { search: "slaw" }, { search: "chutney" },
    ],
  },
];

const MAX_RESULTS = 36;
let loadToken = 0; // ignores slow responses from an older click

/* ---------- Intro animation ---------- */
let introTimer = null;

function playIntro() {
  clearTimeout(introTimer);
  const old = byId("intro");
  const fresh = old.cloneNode(true); // new element = animation restarts
  fresh.classList.remove("hide");
  old.replaceWith(fresh);
  document.body.classList.add("no-scroll");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function end() {
    clearTimeout(introTimer);
    fresh.classList.add("hide");
    document.body.classList.remove("no-scroll");
  }
  fresh.addEventListener("click", end);
  introTimer = setTimeout(end, reduced ? 900 : 2400);
}

/* ---------- Sidebar ---------- */
function setupSidebar() {
  const menuBtn = byId("menuBtn");
  const sidebar = byId("sidebar");
  const overlay = byId("overlay");

  function setMenu(open) {
    sidebar.classList.toggle("open", open);
    overlay.classList.toggle("show", open);
    menuBtn.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  menuBtn.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
  overlay.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });
  sidebar.querySelectorAll(".sidebar-link").forEach((link) =>
    link.addEventListener("click", () => setMenu(false))
  );
}

/* ---------- Helpers ---------- */
function showMessage(text) {
  byId("message").textContent = text;
}

function showResultsHeading(text) {
  byId("resultsTitle").textContent = text;
}

function scrollToResults() {
  byId("resultsArea").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderResults(items) {
  const box = byId("results");
  box.innerHTML = "";
  items.forEach((recipe) => box.appendChild(createRecipeCard(recipe)));
}

// Mixes several lists so one source doesn't dominate: [a1,b1,c1,a2,b2,...]
function interleave(lists) {
  const out = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) {
    lists.forEach((l) => {
      if (l[i]) out.push(l[i]);
    });
  }
  return out;
}

async function fetchSource(source, api) {
  const base = api === "drink" ? DRINK_API : MEAL_API;
  const url = source.search
    ? base + "search.php?s=" + encodeURIComponent(source.search)
    : base + "filter.php?" + source.key + "=" + encodeURIComponent(source.value);

  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  const list = api === "drink" ? data.drinks : data.meals;
  return Array.isArray(list) ? list.map((item) => normalizeItem(item, api)) : [];
}

async function loadRecipes(heading, sources, api) {
  const token = ++loadToken;
  showResultsHeading(heading);
  showMessage("Loading recipes…");
  byId("results").innerHTML = "";
  scrollToResults();

  const settled = await Promise.allSettled(sources.map((s) => fetchSource(s, api)));
  if (token !== loadToken) return; // a newer click took over

  const lists = settled.filter((s) => s.status === "fulfilled").map((s) => s.value);
  if (lists.length === 0) {
    showMessage("Couldn't load recipes. Please check your internet connection and try again.");
    return;
  }

  const seen = new Set();
  const items = interleave(lists)
    .filter((r) => (seen.has(r.id) ? false : seen.add(r.id)))
    .slice(0, MAX_RESULTS);

  if (items.length === 0) {
    showMessage("No recipes found. Try something else!");
    return;
  }
  showMessage(items.length + " recipes found. Click one to see the details.");
  renderResults(items);
}

/* ---------- Categories + search ---------- */
// Picks a random item with a photo from a list
function randomWithPhoto(items) {
  const withPhoto = items.filter((i) => i.thumb);
  return withPhoto.length ? withPhoto[Math.floor(Math.random() * withPhoto.length)] : null;
}

// Fades in a real food photo on an element once it has loaded
function applyPhoto(node, url) {
  const img = new Image();
  img.onload = () => {
    node.style.backgroundImage = 'url("' + url + '")';
    node.classList.add("ready");
  };
  img.src = url;
}

async function loadCategoryPhoto(cat, photoNode) {
  try {
    const pick = randomWithPhoto(await fetchSource(cat.sources[0], cat.api));
    if (pick) applyPhoto(photoNode, pick.thumb);
  } catch (e) {
    /* tile keeps its plain dark background */
  }
}

async function loadHeroPhoto() {
  const terms = ["pizza", "pasta", "burger", "steak", "curry"];
  try {
    const term = terms[Math.floor(Math.random() * terms.length)];
    const pick = randomWithPhoto(await fetchSource({ search: term }, "meal"));
    if (pick) applyPhoto(byId("heroBg"), pick.thumb);
  } catch (e) {
    /* hero keeps its dark background */
  }
}

function renderCategories() {
  const box = byId("categories");
  CATEGORIES.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "cat-card";
    const photo = el("div", null, "cat-photo");
    btn.appendChild(photo);
    btn.appendChild(el("span", cat.title, "cat-title"));
    btn.appendChild(el("span", cat.blurb, "cat-blurb"));

    btn.addEventListener("click", () => {
      box.querySelectorAll(".cat-card").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadRecipes(cat.title, cat.sources, cat.api);
    });
    box.appendChild(btn);
    loadCategoryPhoto(cat, photo);
  });
}

function searchRecipes() {
  const query = byId("searchInput").value.trim();
  if (!query) {
    showMessage("Type a dish name to search.");
    return;
  }
  document.querySelectorAll(".cat-card").forEach((b) => b.classList.remove("active"));
  loadRecipes("Results for “" + query + "”", [{ search: query }], "meal");
}

/* ---------- Start ---------- */
byId("searchBtn").addEventListener("click", searchRecipes);
byId("searchInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchRecipes();
});

// Clicking the website title replays the intro and returns to the home section
byId("siteTitle").addEventListener("click", (e) => {
  e.preventDefault();
  playIntro();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

setupSidebar();
renderCategories();
renderFavorites();
loadHeroPhoto();
playIntro();