// Lab 14: локальний сервер Express для застосунку «Афіша подій міста»
const express = require('express');
const events = require('./events.json');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Extra-1: прибрано заголовок X-Powered-By, щоб не розкривати технологію сервера
app.disable('x-powered-by');

// Extra-1: заголовки безпеки для всіх відповідей; CSP дозволяє лише власні файли, unpkg (React) і Google Fonts, без 'unsafe-eval'
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', [
        "default-src 'self'",
        "script-src 'self' https://unpkg.com",
        "style-src 'self' https://fonts.googleapis.com",
        "font-src https://fonts.gstatic.com",
        "img-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ].join('; '));
    next();
});

// Extra-1: розбір JSON-тіла запитів (для POST), розмір тіла обмежено 10 КБ
app.use(express.json({ limit: '10kb' }));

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

// Extra-1: ті самі правила, що й у формі додавання події: назва від 3 символів, категорія зі списку, коректна дата
const CATEGORIES = ['Бізнес', 'Саморозвиток', 'ІТ', 'Спорт'];

function validateEvent(body) {
    const errors = [];
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3) {
        errors.push('Назва має містити щонайменше 3 символи');
    }
    // Extra-1: HTML-розмітка в назві події заборонена — небезпечний рядок не потрапляє ні в events.json, ні в IndexedDB
    if (/[<>]/.test(title)) {
        errors.push('Назва не може містити символи < і >');
    }
    if (!CATEGORIES.includes(body.category)) {
        errors.push('Оберіть категорію зі списку');
    }
    if (typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date) || Number.isNaN(Date.parse(body.date))) {
        errors.push('Вкажіть коректну дату заходу');
    }
    return errors;
}

// Extra-1: запис нової події — POST /api/events; некоректні дані — 400 з JSON-переліком помилок, успіх — 201 і створена подія
app.post('/api/events', (req, res) => {
    const body = req.body || {};
    const errors = validateEvent(body);
    if (errors.length > 0) {
        return res.status(400).json({ error: 'Некоректні дані події', details: errors });
    }
    const newEvent = {
        id: Date.now(),
        title: body.title.trim(),
        category: body.category,
        date: body.date,
        location: 'м. Київ',
    };
    events.push(newEvent);
    fs.writeFile(path.join(__dirname, 'events.json'), JSON.stringify(events, null, 2), (error) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ error: 'Не вдалося зберегти подію' });
        }
        res.status(201).json(newEvent);
    });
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

// Extra-1: будь-який інший невідомий шлях — 404 у форматі JSON замість HTML-сторінки «Cannot GET»
app.use((req, res) => {
    res.status(404).json({ error: 'Не знайдено' });
});

// Extra-1: обробник помилок (зокрема некоректного JSON у тілі запиту) — відповідає JSON без деталей реалізації
app.use((err, req, res, next) => {
    console.error(err);
    const status = err.status || err.statusCode || 500;
    res.status(status).json({ error: status >= 500 ? 'Внутрішня помилка сервера' : 'Некоректний запит' });
});

app.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));