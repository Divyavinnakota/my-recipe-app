const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const FAVORITES_FILE = path.join(__dirname, 'favorites.json');

// Load existing favorites from file or initialize empty array
let favoritesData = [];
try {
  const data = fs.readFileSync(FAVORITES_FILE, 'utf-8');
  favoritesData = JSON.parse(data);
} catch {
  favoritesData = [];
}

// Helper: save favoritesData to file
function saveFavorites() {
  fs.writeFileSync(FAVORITES_FILE, JSON.stringify(favoritesData, null, 2));
}

router.get('/', (req, res) => {
  res.json(favoritesData);
});

router.post('/', (req, res) => {
  const { recipeId } = req.body;
  if (!recipeId || typeof recipeId !== 'string' || recipeId.trim() === '') {
    return res.status(400).json({ error: 'Invalid recipeId' });
  }
  
  const exists = favoritesData.find(fav => fav.recipeId === recipeId);
  if (!exists) {
    favoritesData.push({ recipeId, addedAt: new Date().toISOString() });
    saveFavorites();
    return res.status(201).json({ message: 'Favorite added' });
  } else {
    return res.status(409).json({ error: 'Recipe already in favorites' });
  }
});

router.delete('/:recipeId', (req, res) => {
  const { recipeId } = req.params;
  const beforeLength = favoritesData.length;
  favoritesData = favoritesData.filter(fav => fav.recipeId !== recipeId);
  
  if (favoritesData.length === beforeLength) {
    return res.status(404).json({ error: 'Favorite not found' });
  }
  
  saveFavorites();
  res.json({ message: 'Favorite removed' });
});

module.exports = router;