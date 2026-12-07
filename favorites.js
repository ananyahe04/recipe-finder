// ---------- Favorites (saved in the browser with localStorage) ----------
const FAV_KEY = "recipeFinderFavorites";

const byId = (id) => document.getElementById(id);

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveFavorites(list) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(list));
  } catch (e) {
    /* storage unavailable: favorites just won't persist */
  }
}

function favKey(recipe) {
  return recipe.api + ":" + recipe.id;
}

function isFavorite(recipe) {
  return getFavorites().some((f) => favKey(f) === favKey(recipe));
}

// Adds or removes a recipe. Returns true if it is now a favorite.
function toggleFavorite(recipe) {
  let list = getFavorites();
  const key = favKey(recipe);
  let nowFavorite;

  if (list.some((f) => favKey(f) === key)) {
    list = list.filter((f) => favKey(f) !== key);
    nowFavorite = false;
  } else {
    list.push({ id: recipe.id, name: recipe.name, thumb: recipe.thumb, api: recipe.api });
    nowFavorite = true;
  }

  saveFavorites(list);
  renderFavorites();
  return nowFavorite;
}

function renderFavorites() {
  const box = byId("favorites");
  box.innerHTML = "";
  const list = getFavorites();

  const badge = byId("favCount");
  if (badge) {
    badge.textContent = list.length;
    badge.classList.toggle("hidden", list.length === 0);
  }

  if (list.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No favorites yet. Open a recipe and tap “Add to Favorites”.";
    box.appendChild(empty);
    return;
  }

  list.forEach((recipe) => box.appendChild(createRecipeCard(recipe, { removable: true })));
}