const ingredientsInput = document.getElementById("ingredients");
const categorySelect = document.getElementById("category");
const areaSelect = document.getElementById("area");

const searchBtn = document.getElementById("searchBtn");
const viewFavoritesBtn = document.getElementById("viewFavoritesBtn");
const backToSearchBtn = document.getElementById("backToSearchBtn");
const backBtn = document.getElementById("backBtn");

const loadingDiv = document.getElementById("loading");
const resultsDiv = document.getElementById("results");
const recipeDetailsDiv = document.getElementById("recipeDetails");
const detailContentDiv = document.getElementById("detailContent");

// Spoonacular API key (replace with your actual key)
const SPOONACULAR_API_KEY = "ee3f9eee859742fda077540d3bbf126d";

let currentRecipeId = null;

// ====== Event Listeners ======
searchBtn.addEventListener("click", searchRecipes);
viewFavoritesBtn.addEventListener("click", showFavorites);
backToSearchBtn.addEventListener("click", backToSearch);
backBtn.addEventListener("click", () => {
  recipeDetailsDiv.classList.add("hidden");
  resultsDiv.classList.remove("hidden");
  backToSearchBtn.classList.add("hidden");
});

// ====== Helper: Show loading spinner ======
function showLoading(show) {
  if (show) loadingDiv.classList.remove("hidden");
  else loadingDiv.classList.add("hidden");
}

// ====== Fetch favorites from backend ======
async function getFavorites() {
  try {
    const res = await fetch("/api/favorites");
    if (!res.ok) throw new Error("Failed to fetch favorites");
    return await res.json(); // Expected to return array of recipe IDs as strings
  } catch (e) {
    alert("Error loading favorites");
    return [];
  }
}

// ====== Toggle favorite status for a recipe ======
async function toggleFavorite(idMeal) {
  try {
    const favorites = await getFavorites();
    if (favorites.includes(idMeal.toString())) {
      // Remove favorite
      await fetch(`/api/favorites/${idMeal}`, { method: "DELETE" });
    } else {
      // Add favorite
      await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: idMeal }),
      });
    }
  } catch {
    alert("Error updating favorites");
  }
}

// ====== Search recipes via Spoonacular API ======
async function searchRecipes() {
  const ingredients = ingredientsInput.value.trim();
  const category = categorySelect.value;
  const area = areaSelect.value;

  resultsDiv.innerHTML = "";
  showLoading(true);

  if (!ingredients) {
    showLoading(false);
    resultsDiv.innerHTML = "<p>Please enter ingredients to search.</p>";
    return;
  }

  try {
    const params = new URLSearchParams({
      apiKey: SPOONACULAR_API_KEY,
      includeIngredients: ingredients,
      number: 20,
      addRecipeInformation: "true",
      fillIngredients: "true",
    });

    if (category) {
      params.append("type", category.toLowerCase());
    }
    if (area) {
      params.append("cuisine", area);
    }

    const url = `https://api.spoonacular.com/recipes/complexSearch?${params.toString()}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Spoonacular API error: ${res.statusText}`);
    const data = await res.json();

    const meals = data.results;
    if (!meals || meals.length === 0) {
      resultsDiv.innerHTML = "<p>No recipes found with those ingredients and filters.</p>";
      return;
    }

    const favorites = await getFavorites();

    meals.forEach((meal) => {
      const div = document.createElement("div");
      div.classList.add("recipe-card");
      div.innerHTML = `
        <h3>${meal.title}</h3>
        <img src="${meal.image}" alt="${meal.title}" />
        <br/>
        <button class="view-recipe-btn" data-id="${meal.id}">📖 View Recipe</button>
        <button class="toggle-fav-btn" data-id="${meal.id}">
          ${favorites.includes(meal.id.toString()) ? "❌ Remove Favorite" : "⭐ Save Favorite"}
        </button>
      `;
      resultsDiv.appendChild(div);
    });

    // Add event listeners for newly added buttons
    document.querySelectorAll(".view-recipe-btn").forEach((btn) => {
      btn.addEventListener("click", () => showRecipeDetails(btn.dataset.id));
    });

    document.querySelectorAll(".toggle-fav-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await toggleFavorite(btn.dataset.id);
        await searchRecipes(); // refresh the search results to update favorite buttons
      });
    });
  } catch (error) {
    resultsDiv.innerHTML = `<p>Error loading recipes: ${error.message}</p>`;
  } finally {
    showLoading(false);
  }
}

// ====== Show recipe details ======
async function showRecipeDetails(id) {
  try {
    showLoading(true);
    const url = `https://api.spoonacular.com/recipes/${id}/information?apiKey=${SPOONACULAR_API_KEY}&includeNutrition=false`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch recipe details");
    const meal = await res.json();

    const ingredients = meal.extendedIngredients.map((ing) => ing.original);

    detailContentDiv.innerHTML = `
      <h2>${meal.title}</h2>
      <img src="${meal.image}" alt="${meal.title}" />
      <h3>Ingredients:</h3>
      <ul>${ingredients.map((ing) => `<li>${ing}</li>`).join("")}</ul>
      <h3>Instructions:</h3>
      <p>${meal.instructions || "No instructions available."}</p>
    `;

    addSocialButtons(id);

    detailContentDiv.insertAdjacentHTML(
      "beforeend",
      `
      <div id="commentsSection">
        <h3>Comments</h3>
        <textarea id="commentInput" placeholder="Leave a comment..."></textarea>
        <button id="addCommentBtn">Add Comment</button>
        <ul id="commentsList"></ul>
      </div>
    `
    );

    await loadComments(id);

    currentRecipeId = id;

    document.getElementById("addCommentBtn").onclick = async () => {
      const commentInput = document.getElementById("commentInput");
      const comment = commentInput.value.trim();
      if (!comment) return alert("Please write a comment.");

      await addComment(currentRecipeId, comment);
      commentInput.value = "";
      await loadComments(currentRecipeId);
    };

    resultsDiv.classList.add("hidden");
    recipeDetailsDiv.classList.remove("hidden");
    backToSearchBtn.classList.remove("hidden");
  } catch (error) {
    alert(`Error loading recipe details: ${error.message}`);
  } finally {
    showLoading(false);
  }
}

// ====== Show favorites view ======
async function showFavorites() {
  resultsDiv.innerHTML = "";
  showLoading(true);

  const favorites = await getFavorites();

  if (favorites.length === 0) {
    resultsDiv.innerHTML = "<p>No favorites saved yet.</p>";
    showLoading(false);
    return;
  }

  for (const id of favorites) {
    try {
      const url = `https://api.spoonacular.com/recipes/${id}/information?apiKey=${SPOONACULAR_API_KEY}&includeNutrition=false`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const meal = await res.json();

      const div = document.createElement("div");
      div.classList.add("recipe-card");
      div.innerHTML = `
        <h3>${meal.title}</h3>
        <img src="${meal.image}" alt="${meal.title}" />
        <br/>
        <button class="view-recipe-btn" data-id="${meal.id}">📖 View Recipe</button>
        <button class="toggle-fav-btn" data-id="${meal.id}">❌ Remove Favorite</button>
      `;
      resultsDiv.appendChild(div);
    } catch {
      // skip failed fetch silently
    }
  }

  // Add event listeners for buttons
  document.querySelectorAll(".view-recipe-btn").forEach((btn) => {
    btn.addEventListener("click", () => showRecipeDetails(btn.dataset.id));
  });
  document.querySelectorAll(".toggle-fav-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await toggleFavorite(btn.dataset.id);
      await showFavorites();
    });
  });

  backToSearchBtn.classList.remove("hidden");
  showLoading(false);
  resultsDiv.classList.remove("hidden");
  recipeDetailsDiv.classList.add("hidden");
}

// ====== Back to search results ======
function backToSearch() {
  resultsDiv.innerHTML = "";
  backToSearchBtn.classList.add("hidden");
  recipeDetailsDiv.classList.add("hidden");
  resultsDiv.classList.remove("hidden");
}

// ====== Social Sharing Buttons ======
function addSocialButtons(id) {
  const shareHTML = `
    <div class="social-share">
      <button onclick="shareFacebook('${id}')">Share on Facebook</button>
      <button onclick="shareTwitter('${id}')">Share on Twitter</button>
      <button onclick="shareWhatsApp('${id}')">Share on WhatsApp</button>
      <button onclick="copyLink()">Copy Link</button>
    </div>
  `;
  detailContentDiv.insertAdjacentHTML("beforeend", shareHTML);
}

function shareFacebook(id) {
  const url = encodeURIComponent(window.location.href + "#recipe-" + id);
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, "_blank");
}

function shareTwitter(id) {
  const text = encodeURIComponent("Check out this recipe!");
  const url = encodeURIComponent(window.location.href + "#recipe-" + id);
  window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank");
}

function shareWhatsApp(id) {
  const text = encodeURIComponent("Check out this recipe: " + window.location.href + "#recipe-" + id);
  window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
}

function copyLink() {
  navigator.clipboard.writeText(window.location.href).then(() => {
    alert("Link copied to clipboard!");
  });
}

// ====== Comments API ======
async function addComment(recipeId, comment) {
  try {
    await fetch(`/api/comments/${recipeId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comment }),
    });
  } catch {
    alert("Failed to add comment");
  }
}

async function loadComments(recipeId) {
  try {
    const res = await fetch(`/api/comments/${recipeId}`);
    if (!res.ok) throw new Error("Failed to load comments");
    const comments = await res.json();

    const commentsList = document.getElementById("commentsList");
    if (!commentsList) return;

    commentsList.innerHTML = "";
    comments.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = c;
      commentsList.appendChild(li);
    });
  } catch {
    // silently ignore errors
  }
}