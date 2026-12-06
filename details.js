console.log("details.js loaded");

const modal = document.getElementById("modal");
const modalContent = document.getElementById("modalContent");
const closeModal = document.getElementById("closeModal");
const favoritesBox = document.getElementById("favorites");

// Open popup and show full recipe
async function showMeal(id) {
  modal.classList.remove("hidden");
  modalContent.innerHTML = "<p>Loading...</p>";

  try {
    const res = await fetch(
      `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`
    );
    const data = await res.json();
    const meal = data.meals[0];

    // Collect ingredients (API gives strIngredient1 to strIngredient20)
    let ingredients = "";
    for (let i = 1; i <= 20; i++) {
      const ing = meal["strIngredient" + i];
      const measure = meal["strMeasure" + i];
      if (ing && ing.trim() !== "") {
        ingredients += `<li>${measure} ${ing}</li>`;
      }
    }

    const favText = isFavorite(meal.idMeal) ? "Remove from Favorites" : "Add to Favorites";
    const favClass = isFavorite(meal.idMeal) ? "fav-btn active" : "fav-btn";

    modalContent.innerHTML = `
      <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
      <h2>${meal.strMeal}</h2>
      <p><strong>Category:</strong> ${meal.strCategory} | <strong>Cuisine:</strong> ${meal.strArea}</p>
      <button class="${favClass}" id="favBtn">${favText}</button>
      <h3>Ingredients</h3>
      <ul>${ingredients}</ul>
      <h3>Instructions</h3>
      <p style="white-space: pre-line;">${meal.strInstructions}</p>
    `;

    // Heart button: add or remove favorite
    document.getElementById("favBtn").addEventListener("click", () => {
      if (isFavorite(meal.idMeal)) {
        removeFavorite(meal.idMeal);
      } else {
        saveFavorite(meal.idMeal);
      }
      showMeal(meal.idMeal); // refresh the popup button
      loadFavorites();       // refresh the favorites section
    });
  } catch (error) {
    modalContent.innerHTML = "<p>Could not load recipe. Check your internet.</p>";
    console.log(error);
  }
}

// Show saved favorites in the My Favorites section
async function loadFavorites() {
  const favs = getFavorites();

  if (favs.length === 0) {
    favoritesBox.innerHTML = "<p>No favorites yet. Open a recipe and add one!</p>";
    return;
  }

  favoritesBox.innerHTML = "<p>Loading...</p>";

  try {
    const meals = await Promise.all(
      favs.map(async (id) => {
        const res = await fetch(
          `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`
        );
        const data = await res.json();
        return data.meals[0];
      })
    );

    favoritesBox.innerHTML = meals
      .map(
        (meal) => `
        <div class="card" onclick="showMeal(${meal.idMeal})">
          <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
          <h3>${meal.strMeal}</h3>
        </div>`
      )
      .join("");
  } catch (error) {
    favoritesBox.innerHTML = "<p>Could not load favorites.</p>";
    console.log(error);
  }
}

// Close the popup (X button, clicking outside, or Escape key)
closeModal.addEventListener("click", () => {
  modal.classList.add("hidden");
});

modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.classList.add("hidden");
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    modal.classList.add("hidden");
  }
});

// Load favorites when the page opens
loadFavorites();