// Lab 10: обрано React 18, бо це найпоширеніша бібліотека для клієнтських інтерфейсів на ринку, а її компонентний підхід із JSX знадобиться в подальшій роботі
// Lab 12: обрано CSS-анімацію (transition і @keyframes), бо анімуються готові DOM-елементи — смуга «днів до події» і поява карток; Canvas для цього не потрібен
// Lab 13: обрано hash-роутинг (location.hash і hashchange), бо він працює на сервері WebStorm без налаштувань і не ламається після оновлення сторінки
console.log('script.js підключено');
// Lab 14: дані подій беруться з власного сервера (server/server.js) замість зовнішнього Nager.Date API
const API_URL = '/api/events';

// Extra-1: спільна функція запитів до сервера — обмеження часу очікування 5 с і окремі повідомлення для кожного типу помилки
const REQUEST_TIMEOUT = 5000;

async function requestJson(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    let response;
    try {
        response = await fetch(url, { ...options, signal: controller.signal });
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('Сервер не відповідає: час очікування (5 с) вичерпано.');
        }
        throw new Error("Немає з'єднання з сервером. Перевірте мережу та спробуйте ще раз.");
    } finally {
        clearTimeout(timer);
    }
    let data = null;
    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }
    if (response.ok) {
        return data;
    }
    if (response.status === 404) {
        throw new Error('Запис не знайдено.');
    }
    if (response.status === 400) {
        throw new Error(data && data.details ? data.details.join('. ') : 'Некоректні дані.');
    }
    throw new Error('Помилка сервера. Спробуйте пізніше.');
}

// видаляє статичні картки, залишені в HTML як зразок
const staticCards = document.querySelectorAll('#events-list .card');
for(const card of staticCards) {
    card.remove();
}

// Lab 11, модель даних запису обраної події (сховище savedEvents):
// { id: число або рядок, date: 'РРРР-ММ-ДД', name: рядок, location: рядок }
const cityEvents = [
    { id: 1, title: 'Конференція для підприємців', category: 'Бізнес', date: '2026-12-26', location: 'м. Київ, Мистецький Арсенал' },
    { id: 2, title: 'Воркшоп з тайм-менеджменту', category: 'Саморозвиток', date: '2027-01-06', location: 'м. Київ, Український дім' },
    { id: 3, title: 'Хакатон', category: 'ІТ', date: '2027-02-07', location: 'м. Київ, UNIT.City' },
    { id: 4, title: 'Нетворкінг-вечір', category: 'Бізнес', date: '2027-04-28', location: 'м. Київ, Арт-завод «Платформа»' },
    { id: 5, title: 'Велопробіг містом', category: 'Спорт', date: '2027-06-17', location: 'м. Київ, Труханів острів' },
];

// оновлює абзац #events-count: показує кількість подій
const eventsCount = document.querySelector('#events-count');
eventsCount.textContent = `Кількість подій: ${cityEvents.length}`;

// Lab 10: ручний рендер renderEvents (практикум 7) замінено компонентами App та EventCard —
// тепер список подій перемальовує React автоматично при зміні стану
/*
const listContainer = document.querySelector('#events-list');

function renderEvents(events) {
    listContainer.innerHTML = '';
    for (const event of events) {
        const card = document.createElement('article');
        card.classList.add('card');

        card.dataset.category = event.category;

        if (event.category === 'Бізнес') {
            card.classList.add('card--business');
        } else if (event.category === 'Саморозвиток') {
            card.classList.add('card--selfdevelopment');
        } else if (event.category === 'ІТ') {
            card.classList.add('card--it');
        } else if (event.category === 'Спорт') {
            card.classList.add('card--sport');
        }

        const title = document.createElement('h3');
        title.textContent = event.title;

        const category = document.createElement('p');
        category.textContent = event.category;

        card.append(title, category);
        if (event.date) {
            const date = document.createElement('p');
            date.classList.add('card__date');
            date.textContent = event.date;
            card.append(date);
        }
        listContainer.append(card);
    }
}

renderEvents(cityEvents);
*/

// зв'язок звичайного коду (форма, фільтри, fetch) зі станом React; App підставляє сюди setEvents
let updateEvents = () => {};

// Lab 11: збереження списку обраних подій у localStorage
function saveToLocalStorage(items) {
    localStorage.setItem('savedEvents', JSON.stringify(items));
}

// Lab 11: читання списку обраних подій з localStorage, пошкоджені дані дають порожній список
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem('savedEvents');
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// Lab 11: схема IndexedDB — база CityEventsDB, версія 1, об'єктне сховище savedEvents з ключем id
const DB_NAME = 'CityEventsDB';
const DB_VERSION = 1;
const STORE_NAME = 'savedEvents';
const KEY_PATH = 'id';

// Lab 11: відкриття бази IndexedDB; при першому запуску створює сховище savedEvents
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: KEY_PATH });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Lab 11: створення запису в savedEvents (put додає новий або замінює запис з тим самим id)
async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Lab 11: оновлення наявного запису — put з тим самим id не створює дубліката
async function updateItem(item) {
    return addItem(item);
}

// Lab 11: читання всіх записів зі сховища savedEvents
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Lab 11: видалення запису зі сховища savedEvents за id
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Lab 11: одноразове перенесення обраних подій з localStorage в IndexedDB;
// прапорець migrated=true не дає повторити перенесення при наступних запусках
async function migrateFromLocalStorage() {
    if (localStorage.getItem('migrated') === 'true') {
        console.log('Міграція вже виконана раніше');
        return;
    }
    const existing = await getAllItems();
    const oldItems = loadFromLocalStorage();
    if (existing.length === 0 && oldItems.length > 0) {
        for (const item of oldItems) {
            await addItem(item);
        }
        console.log(`Перенесено записів з localStorage: ${oldItems.length}`);
    }
    localStorage.setItem('migrated', 'true');
}

// функція виводить назви подій заданої категорії та їх кількість
function showEventsByCategory(category) {
    console.log(`Події категорії "${category}":`);
    let count = 0;
    for (const event of cityEvents) {
        if (event.category === category) {
            console.log(event.title);
            count++;
        }
    }
    console.log(`Знайдено: ${count}`);
}

showEventsByCategory('Бізнес');

// функція показує за категорією для кого ця подія
function classifyEvent(event) {
    if (event.category === 'Бізнес') {
        return 'для підприємців';
    } else if (event.category === 'Саморозвиток') {
        return 'для всіх охочих';
    } else if (event.category === 'ІТ') {
        return 'для айтівців';
    } else if (event.category === 'Спорт') {
        return 'для активних';
    } else {
        return 'для всіх';
    }
}

console.log('Класифікація заходів:');
for (const event of cityEvents) {
    console.log(`${event.title} - ${classifyEvent(event)}`);
}

// стрілкова функція скорочує текст до заданої кількості символів і дописує в кінець " … "
const shorten = (text, n) => text.length > n ? text.slice(0, n) + '…': text;

// функція виводить назви всіх подій, скорочені до 13 символів
function shortenTitle() {
    console.log('Скорочені назви:');
    for (const event of cityEvents) {
        console.log(shorten(event.title, 13));
    }
}
shortenTitle();

// форма додавання нової події та обробник її надсилання
const eventForm = document.querySelector('#event-form');
const titleInput = document.querySelector('#event-title');
const categorySelect = document.querySelector('#event-category');
const dateInput = document.querySelector('#event-date');
const formMessage = document.querySelector('#form-message');

// Extra-1: нова подія надсилається на сервер (POST /api/events); після збереження список оновлюється з сервера
eventForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const category = categorySelect.value;
    const date = dateInput.value;

    formMessage.textContent = 'Збереження…';
    try {
        const newEvent = await requestJson(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, category, date }),
        });
        // Lab 15 (ПІСЛЯ виправлення): textContent завжди вставляє рядок як текст, а не як HTML — XSS неможливий
        document.querySelector('#selected-event p').textContent = `Додано подію: ${newEvent.title}`;
        formMessage.textContent = 'Подію збережено на сервері.';
        eventForm.reset();
        await loadData();
    } catch (error) {
        formMessage.textContent = error.message;
    }
});

// перевірка довжини назви події під час введення
titleInput.addEventListener('input', () => {
    if (titleInput.value !== '' && titleInput.value.trim().length < 3) {
        titleInput.setCustomValidity('Назва має містити щонайменше 3 символи');
    } else if (/[<>]/.test(titleInput.value)) {
        // Extra-1: те саме правило, що й на сервері
        titleInput.setCustomValidity('Назва не може містити символи < і >');
    } else {
        titleInput.setCustomValidity('');
    }
});

// фільтр подій за категорією (делегування на контейнер кнопок)
const categoryFilters = document.querySelector('#category-filters');

categoryFilters.addEventListener('click', (event) => {
    const category = event.target.dataset.category;
    if (!category) return;

    if (category === 'all') {
        updateEvents([...cityEvents]);
    } else {
        updateEvents(cityEvents.filter((item) => item.category === category));
    }
});

// завантаження подій з локального сервера (GET /api/events) та виведення їх у стрічці
const loadingText = document.querySelector('#loading');
const errorText = document.querySelector('#error');
// Extra-1: завантаження через requestJson — з тайм-аутом і окремими повідомленнями про помилки
async function loadData() {
    loadingText.textContent = 'Завантаження подій…';
    errorText.textContent = '';
    try {
        const data = await requestJson(API_URL);
        updateEvents(data);
        eventsCount.textContent = `Кількість подій: ${data.length}`;
    } catch (error) {
        errorText.textContent = error.message;
        console.error(error);
    } finally {
        loadingText.textContent = '';
    }
}

// кнопка повторного завантаження даних після збою
const reloadButton = document.querySelector('#reload-btn');

reloadButton.addEventListener('click', () => {
    loadData();
});

// Lab 12: відсоток заповнення смуги «днів до події»: 0 % — подія через рік і більше, 100 % — подія сьогодні
const PROGRESS_DAYS = 365;
function getProgressPercent(daysLeft) {
    const percent = 100 - (daysLeft / PROGRESS_DAYS) * 100;
    return Math.max(0, Math.min(100, Math.round(percent)));
}

// Lab 12: подія вважається найближчою, якщо до неї не більше 30 днів
const SOON_DAYS = 30;

// компонент картки події: отримує дані лише через props
function EventCard({ id, title, category, date, location, isSaved, onSave }) {
    const categoryClasses = {
        'Бізнес': 'card--business',
        'Саморозвиток': 'card--selfdevelopment',
        'ІТ': 'card--it',
        'Спорт': 'card--sport',
    };

    // похідне значення: кількість днів до події, обчислюється з props date
    let daysLeft = null;
    if (date) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        daysLeft = Math.round((new Date(date + 'T00:00') - today) / (1000 * 60 * 60 * 24));
    }

    // Lab 12: найближчі події з'являються в стрічці з анімацією card-appear
    const isSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= SOON_DAYS;

    // Lab 12: смуга стартує з 0 і після появи картки плавно росте до потрібної ширини (transition)
    const percent = daysLeft !== null ? getProgressPercent(daysLeft) : 0;
    const [fill, setFill] = React.useState(0);
    React.useEffect(() => {
        const timer = setTimeout(() => setFill(percent), 50);
        return () => clearTimeout(timer);
    }, [percent]);

    return (
        <article className={`card ${categoryClasses[category] || ''} ${isSoon ? 'card--soon' : ''}`}>
            <h3>{title}</h3>
            <p>{category}</p>
            {location && <p>{location}</p>}
            {date && <p className="card__date">{date}</p>}
            {daysLeft !== null && (
                <p>
                    {daysLeft > 0 ? `До події: ${daysLeft} дн.` : daysLeft === 0 ? 'Подія сьогодні' : 'Подія вже минула'}
                </p>
            )}
            {daysLeft !== null && daysLeft >= 0 && (
                <div className="progress">
                    <div className="progress__fill" style={{ width: `${fill}%` }}></div>
                </div>
            )}
            <a href={`#/events/${encodeURIComponent(id)}`} data-link>Детальніше</a>
            <button type="button" onClick={onSave} disabled={isSaved}>
                {isSaved ? 'В обраному' : 'В обране'}
            </button>
        </article>
    );
}

// Lab 13: сторінка «/» — найближчі події (дані з fetch), картки малює вже наявний компонент EventCard
function HomePage({ events, saved, onSave, animationsOn, onToggleAnimations }) {
    return (
        <>
            <h2>Найближчі події</h2>
            <button type="button" onClick={onToggleAnimations}>
                {animationsOn ? 'Вимкнути анімацію' : 'Увімкнути анімацію'}
            </button>
            <div className={animationsOn ? 'cards' : 'cards cards--static'}>
                {events.map((event) => (
                    <EventCard
                        key={event.id}
                        id={event.id}
                        title={event.title}
                        category={event.category}
                        date={event.date}
                        location={event.location}
                        isSaved={saved.some((item) => item.id === event.id)}
                        onSave={() => onSave(event)}
                    />
                ))}
            </div>
        </>
    );
}

// Lab 13: сторінка «/events/:id» — шукає подію за id серед уже отриманих даних (без нового fetch) і показує лише її
function EventDetailsPage({ params, events, saved, onSave }) {
    const id = decodeURIComponent(params.id);
    const event = [...events, ...cityEvents].find((item) => String(item.id) === id);
    if (!event) {
        return (
            <>
                <h2>Подію не знайдено</h2>
                <a href="#/" data-link>← До всіх подій</a>
            </>
        );
    }
    return (
        <>
            <h2>Деталі події</h2>
            <a href="#/" data-link>← До всіх подій</a>
            <div className="cards">
                <EventCard
                    id={event.id}
                    title={event.title}
                    category={event.category}
                    date={event.date}
                    location={event.location}
                    isSaved={saved.some((item) => item.id === event.id)}
                    onSave={() => onSave(event)}
                />
            </div>
            <p>Для кого: {classifyEvent(event)}</p>
        </>
    );
}

// Lab 13: сторінка «/saved» — збережені події з IndexedDB (стан saved з практикуму 11)
function SavedPage({ saved, dbError, onRemove }) {
    return (
        <>
            <h2>Обрані події</h2>
            {dbError && <p>{dbError}</p>}
            {saved.length === 0 && <p>Поки що немає обраних подій</p>}
            <ul>
                {saved.map((item) => (
                    <li key={item.id}>
                        {item.date} — {item.name} ({item.location}){' '}
                        <button type="button" onClick={() => onRemove(item.id)}>Видалити</button>
                    </li>
                ))}
            </ul>
        </>
    );
}

// Lab 13: сторінка для неіснуючого маршруту (matchRoute повернув null)
function NotFoundPage() {
    return (
        <>
            <h2>Сторінку не знайдено</h2>
            <p>Такої адреси в застосунку немає.</p>
            <a href="#/" data-link>← На головну</a>
        </>
    );
}

// Lab 13: таблиця маршрутів SPA: шаблон шляху → view-функція, що рендерить «сторінку» в контейнер #app
const routes = [
    { path: '/', view: HomePage },
    { path: '/events/:id', view: EventDetailsPage },
    { path: '/saved', view: SavedPage },
];

// Lab 13: пошук маршруту для шляху: порівнює сегменти шляху з шаблонами й витягує параметри (:id)
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);
    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;
        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });
        if (isMatch) return { view: route.view, params };
    }
    return null;
}

// Lab 13: клієнтська навігація: клік по посиланню з data-link змінює лише hash, без запиту нової сторінки
function navigate(path) {
    location.hash = path;
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    event.preventDefault();
    navigate(link.getAttribute('href').slice(1));
});

// головний компонент: масив подій зберігається в реактивному стані React
function App() {
    const [events, setEvents] = React.useState(cityEvents);
    // Lab 11: список обраних подій, дані читаються з IndexedDB
    const [saved, setSaved] = React.useState([]);
    // Lab 11: текст помилки для користувача, якщо IndexedDB недоступна
    const [dbError, setDbError] = React.useState('');
    // Lab 12: керування анімацією — користувач може вимкнути рух карток і смуг
    const [animationsOn, setAnimationsOn] = React.useState(true);

    React.useEffect(() => {
        updateEvents = setEvents;
        loadData();
        loadSaved();
    }, []);

    // Lab 11: міграція (одноразово) і читання обраних подій з IndexedDB
    async function loadSaved() {
        try {
            await migrateFromLocalStorage();
            setSaved(await getAllItems());
            setDbError('');
        } catch (error) {
            console.error('Помилка IndexedDB:', error);
            setDbError('Не вдалося відкрити сховище обраних подій. Можливо, браузер не підтримує IndexedDB або увімкнено приватний режим перегляду.');
        }
    }

    // Lab 11: додавання події в обране — запис у IndexedDB і оновлення списку
    async function addToSaved(event) {
        try {
            const record = { id: event.id, date: event.date, name: event.title, location: event.location };
            await addItem(record);
            setSaved(await getAllItems());
        } catch (error) {
            console.error('Помилка IndexedDB:', error);
            setDbError('Не вдалося зберегти подію в обране. Спробуйте пізніше.');
        }
    }

    // Lab 11: видалення події з обраного — видалення з IndexedDB і оновлення списку
    async function removeFromSaved(id) {
        try {
            await deleteItem(id);
            setSaved(await getAllItems());
        } catch (error) {
            console.error('Помилка IndexedDB:', error);
            setDbError('Не вдалося видалити подію з обраного. Спробуйте пізніше.');
        }
    }

    // Lab 13: поточний шлях зберігається в стані й оновлюється подією hashchange (клік по посиланню, кнопки «назад»/«вперед»)
    const [path, setPath] = React.useState(location.hash.slice(1) || '/');
    React.useEffect(() => {
        const onHashChange = () => setPath(location.hash.slice(1) || '/');
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);
    const match = matchRoute(path);
    const Page = match ? match.view : NotFoundPage;

    console.log('Стан events:', events);
    return (
        <>
            {Page && (
                <Page
                    params={match ? match.params : {}}
                    events={events}
                    saved={saved}
                    dbError={dbError}
                    onSave={addToSaved}
                    onRemove={removeFromSaved}
                    animationsOn={animationsOn}
                    onToggleAnimations={() => setAnimationsOn(!animationsOn)}
                />
            )}
        </>
    );
}

const root = ReactDOM.createRoot(document.getElementById('app'));
root.render(<App />);