
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const results = document.getElementById("results");
const message = document.getElementById("message");

// Search for meals by name
async function searchMeals(query) {      // async means it can wait for the slow loading process , query is a parameter passed in this function
  query = query.trim();                  // .trim() function removes extra spaces from user entered text.   

  if (query === "") {
    message.textContent = "Please type a recipe name.";
    results.innerHTML = "";
    return;
  }

  message.textContent = "Loading...";
  results.innerHTML = "";

  const q = encodeURIComponent(query);

  try {                                                               // try and catch are keywords.
    // Search by name AND by main ingredient at the same time. 
    const [nameRes, ingRes] = await Promise.all([
      fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${q}`), // searches by name.
      fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${q}`), // searches by ingredients.
    ]);

    const nameData = await nameRes.json();
    const ingData = await ingRes.json();

    const nameMeals = nameData.meals || [];
    const ingMeals = ingData.meals || [];

    // Combine and remove duplicates
    const all = [...nameMeals];
    ingMeals.forEach((meal) => {
      if (!all.some((m) => m.idMeal === meal.idMeal)) {
        all.push(meal);
      }
    });

    if (all.length === 0) {
      message.textContent = "No recipes found. Try another name or ingredient.";
      return;
    }

    message.textContent = "";
    showCards(all);
  } catch (error) {
    message.textContent = "Something went wrong. Check your internet.";
    console.log(error);
  }
}

// Turn the list of meals into cards on the page
function showCards(meals) {
  results.innerHTML = meals
    .map(
      (meal) => `
      <div class="card" onclick="showMeal(${meal.idMeal})">
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
        <h3>${meal.strMeal}</h3>
      </div>`
    )
    .join("");
}

// Click the Search button
searchBtn.addEventListener("click", () => {
  searchMeals(searchInput.value);
});

// Press Enter in the search box
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    searchMeals(searchInput.value);
  }
});