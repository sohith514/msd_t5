const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const BOOKS_FILE = path.join(__dirname, 'books.json');

app.use(express.json());

// Read books from file, return [] if file missing/invalid
function readBooks() {
  try {
    if (!fs.existsSync(BOOKS_FILE)) return [];
    const data = fs.readFileSync(BOOKS_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    console.error('readBooks error:', err);
    return [];
  }
}

// Write books to file (pretty-printed)
function writeBooks(books) {
  try {
    fs.writeFileSync(BOOKS_FILE, JSON.stringify(books, null, 2), 'utf8');
  } catch (err) {
    console.error('writeBooks error:', err);
    throw err;
  }
}

// GET /books - return all books
app.get('/books', (req, res) => {
  const books = readBooks();
  res.json(books);
});

// BONUS: GET /books/available - only available books
app.get('/books/available', (req, res) => {
  const books = readBooks();
  res.json(books.filter(b => b.available));
});

// POST /books - add a new book with auto-increment id
app.post('/books', (req, res) => {
  const { title, author, available } = req.body;
  if (!title || !author || available === undefined) {
    return res.status(400).json({ error: 'title, author, and available are required' });
  }

  const books = readBooks();
  const maxId = books.reduce((mx, b) => Math.max(mx, b.id || 0), 0);
  const newBook = { id: maxId + 1, title, author, available: !!available };

  books.push(newBook);
  try {
    writeBooks(books);
    res.status(201).json(newBook);
  } catch {
    res.status(500).json({ error: 'Failed to save book' });
  }
});

// PUT /books/:id - update a book
app.put('/books/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });

  const books = readBooks();
  const idx = books.findIndex(b => b.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Book not found' });

  const updated = { ...books[idx], ...req.body, id };
  books[idx] = updated;

  try {
    writeBooks(books);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update book' });
  }
});

// DELETE /books/:id - delete a book
app.delete('/books/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });

  const books = readBooks();
  const idx = books.findIndex(b => b.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Book not found' });

  const [deleted] = books.splice(idx, 1);
  try {
    writeBooks(books);
    res.json({ message: 'Book deleted', deletedBook: deleted });
  } catch {
    res.status(500).json({ error: 'Failed to delete book' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
