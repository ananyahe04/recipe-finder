// ---------- Recipe cards + details popup ----------
const MEAL_API = "https://www.themealdb.com/api/json/v1/1/";
const DRINK_API = "https://www.thecocktaildb.com/api/json/v1/1/";

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Turns a meal or drink from either API into one simple shape
function normalizeItem(item, api) {
  if (api === "drink") {
    return { id: item.idDrink, name: item.strDrink, thumb: item.strDrinkThumb, api: "drink" };
  }
  return { id: item.idMeal, name: item.strMeal, thumb: item.strMealThumb, api: "meal" };
}

function createRecipeCard(recipe, options) {
  const opts = options || {};
  const card = el("div", null, "card");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", "View recipe: " + recipe.name);

  const img = document.createElement("img");
  img.src = recipe.thumb;
  img.alt = recipe.name;
  img.loading = "lazy";
  card.appendChild(img);

  const body = el("div", null, "card-body");
  body.appendChild(el("h3", recipe.name));
  card.appendChild(body);

  if (opts.removable) {
    const remove = el("button", "♥", "card-remove");
    remove.title = "Remove from favorites";
    remove.setAttribute("aria-label", "Remove " + recipe.name + " from favorites");
    remove.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(recipe);
    });
    card.appendChild(remove);
  }

  card.addEventListener("click", () => openDetails(recipe));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openDetails(recipe);
    }
  });
  return card;
}

async function fetchFull(id, api) {
  const base = api === "drink" ? DRINK_API : MEAL_API;
  const res = await fetch(base + "lookup.php?i=" + encodeURIComponent(id));
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  const list = api === "drink" ? data.drinks : data.meals;
  return Array.isArray(list) ? list[0] : null;
}

async function openDetails(stub) {
  const modal = byId("modal");
  const box = byId("modalContent");
  box.innerHTML = "";
  box.appendChild(el("p", "Loading recipe…", "modal-loading"));
  modal.classList.remove("hidden");
  document.body.classList.add("modal-open");

  try {
    const item = await fetchFull(stub.id, stub.api);
    if (!item) throw new Error("Recipe not found");
    renderDetails(item, stub.api);
  } catch (e) {
    box.innerHTML = "";
    box.appendChild(el("p", "Sorry, we couldn't load this recipe. Please try again.", "modal-loading"));
  }
}

function updateFavButton(btn, recipe) {
  const fav = isFavorite(recipe);
  btn.textContent = fav ? "♥ Remove from Favorites" : "♡ Add to Favorites";
  btn.classList.toggle("active", fav);
}

function renderDetails(item, api) {
  const box = byId("modalContent");
  box.innerHTML = "";

  const recipe = normalizeItem(item, api);

  const img = document.createElement("img");
  img.className = "modal-img";
  img.src = recipe.thumb;
  img.alt = recipe.name;
  box.appendChild(img);

  const body = el("div", null, "modal-body");
  body.appendChild(el("h2", recipe.name));

  // Info chips
  const chips = el("div", null, "chips");
  const tags = api === "drink"
    ? [item.strCategory, item.strAlcoholic, item.strGlass]
    : [item.strCategory, item.strArea];
  tags.filter(Boolean).forEach((t) => chips.appendChild(el("span", t, "chip")));
  body.appendChild(chips);

  // Add / remove favorite
  const favBtn = el("button", "", "fav-btn");
  updateFavButton(favBtn, recipe);
  favBtn.addEventListener("click", () => {
    toggleFavorite(recipe);
    updateFavButton(favBtn, recipe);
  });
  body.appendChild(favBtn);

  // Ingredients + instructions
  const cols = el("div", null, "detail-cols");

  const ingCol = el("div");
  ingCol.appendChild(el("h3", "Ingredients"));
  const ul = document.createElement("ul");
  for (let i = 1; i <= 20; i++) {
    const ing = item["strIngredient" + i];
    const measure = item["strMeasure" + i];
    if (ing && ing.trim()) {
      const text = ((measure || "").trim() + " " + ing.trim()).trim();
      ul.appendChild(el("li", text));
    }
  }
  ingCol.appendChild(ul);
  cols.appendChild(ingCol);

  const insCol = el("div");
  insCol.appendChild(el("h3", "Instructions"));
  (item.strInstructions || "No instructions available.")
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => insCol.appendChild(el("p", line)));
  cols.appendChild(insCol);
  body.appendChild(cols);

  // Extra links
  const links = el("div", null, "detail-links");
  [["▶ Watch on YouTube", item.strYoutube], ["Original source", item.strSource]].forEach(([label, url]) => {
    if (url && /^https?:\/\//.test(url)) {
      const a = el("a", label);
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      links.appendChild(a);
    }
  });
  if (links.children.length) body.appendChild(links);

  box.appendChild(body);
}

function closeDetails() {
  byId("modal").classList.add("hidden");
  document.body.classList.remove("modal-open");
}

byId("closeModal").addEventListener("click", closeDetails);
byId("modal").addEventListener("click", (e) => {
  if (e.target === byId("modal")) closeDetails();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeDetails();
});