// Lab 14: локальний сервер Express для застосунку «Афіша подій міста»
const express = require('express');
const events = require('./events.json');
const path = require('path');

const app = express();
const PORT = 3000;

// Lab 14: ендпоінт списку — GET /api/events повертає всі події як JSON (Content-Type: application/json)
app.get('/api/events', (req, res) => {
    res.json(events);
});

// Lab 14: ендпоінт деталей — GET /api/events/:id повертає одну подію або 404 з JSON-повідомленням
app.get('/api/events/:id', (req, res) => {
    const event = events.find((item) => String(item.id) === req.params.id);
    if (!event) {
        return res.status(404).json({ error: 'Подію не знайдено' });
    }
    res.json(event);
});

// Lab 14: будь-який інший шлях /api/... — 404 з JSON-повідомленням замість стандартної HTML-сторінки Express
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Ендпоінт не знайдено' });
});

// Lab 14: роздача статичних файлів клієнтської частини (HTML/CSS/JS) з тієї самої адреси, що й API; теку server назовні не віддаємо
const CLIENT_DIR = path.join(__dirname, '..');
app.use('/css', express.static(path.join(CLIENT_DIR, 'css')));
app.use('/js', express.static(path.join(CLIENT_DIR, 'js')));
app.use('/assets', express.static(path.join(CLIENT_DIR, 'assets')));
app.get('/', (req, res) => {
    res.sendFile(path.join(CLIENT_DIR, 'index.html'));
});

app.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));