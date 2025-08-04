const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const COMMENTS_FILE = path.join(__dirname, 'comments.json');

// Load existing comments from file or initialize empty object
let commentsData = {};
try {
  const data = fs.readFileSync(COMMENTS_FILE, 'utf-8');
  commentsData = JSON.parse(data);
} catch {
  commentsData = {};
}

// Helper: save commentsData to file
function saveComments() {
  fs.writeFileSync(COMMENTS_FILE, JSON.stringify(commentsData, null, 2));
}

// Sanitize comment (basic)
function sanitizeComment(comment) {
  return comment.trim().replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

router.get('/:recipeId', (req, res) => {
  const { recipeId } = req.params;
  const comments = commentsData[recipeId] || [];
  res.json(comments);
});

router.post('/:recipeId', (req, res) => {
  const { recipeId } = req.params;
  let { comment } = req.body;

  if (!comment || typeof comment !== 'string' || comment.trim() === '') {
    return res.status(400).json({ error: 'Invalid comment' });
  }

  comment = sanitizeComment(comment);

  if (!commentsData[recipeId]) {
    commentsData[recipeId] = [];
  }

  const newComment = {
    id: Date.now().toString(),
    text: comment,
    createdAt: new Date().toISOString()
  };

  commentsData[recipeId].push(newComment);
  saveComments();

  res.status(201).json({ message: 'Comment added', comment: newComment });
});

module.exports = router;