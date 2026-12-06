console.log("favorites.js loaded");

const FAV_KEY = "recipeFavorites";

// Get the list of saved meal IDs (returns an array)
function getFavorites() {
  const saved = localStorage.getItem(FAV_KEY);
  return saved ? JSON.parse(saved) : [];
}

// Check if a meal is already a favorite (true or false)
function isFavorite(id) {
  return getFavorites().includes(String(id));
}

// Add a meal ID to favorites
function saveFavorite(id) {
  const favs = getFavorites();
  if (!favs.includes(String(id))) {
    favs.push(String(id));
    localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  }
}

// Remove a meal ID from favorites
function removeFavorite(id) {
  const favs = getFavorites().filter((favId) => favId !== String(id));
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
}