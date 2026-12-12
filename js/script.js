// Lab 10: обрано React 18, бо це найпоширеніша бібліотека для клієнтських інтерфейсів на ринку, а її компонентний підхід із JSX знадобиться в подальшій роботі
console.log('script.js підключено');
const API_URL = 'https://date.nager.at/api/v3/PublicHolidays/2026/UA';

// видаляє статичні картки, залишені в HTML як зразок
const staticCards = document.querySelectorAll('#events-list .card');
for(const card of staticCards) {
    card.remove();
}

const cityEvents = [
    { id: 1, title: 'Конференція для підприємців', category: 'Бізнес', date: '2026-12-26' },
    { id: 2, title: 'Воркшоп з тайм-менеджменту', category: 'Саморозвиток', date: '2027-01-06' },
    { id: 3, title: 'Хакатон', category: 'ІТ', date: '2027-02-07' },
    { id: 4, title: 'Нетворкінг-вечір', category: 'Бізнес', date: '2027-04-28' },
    { id: 5, title: 'Велопробіг містом', category: 'Спорт', date: '2027-06-17' },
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

eventForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const category = categorySelect.value;
    const date =  dateInput.value;

    const newEvent = { id: Date.now(), title: title, category: category, date: date };
    cityEvents.push(newEvent);
    updateEvents([...cityEvents]);
    eventsCount.textContent = `Кількість подій: ${cityEvents.length}`;
    eventForm.reset();
});

// перевірка довжини назви події під час введення
titleInput.addEventListener('input', () => {
    if (titleInput.value !== '' && titleInput.value.trim().length < 3) {
        titleInput.setCustomValidity('Назва має містити щонайменше 3 символи');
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

// завантаження свят України з Nager.Date API (https://date.nager.at) та виведення їх як подій
const loadingText = document.querySelector('#loading');
const errorText = document.querySelector('#error');
async function loadData() {
    loadingText.textContent = 'Завантаження подій…';
    errorText.textContent = '';
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`Сервер відповів кодом ${response.status}`);
        }
        const data = await response.json();
        const holidays = [];
        for (const item of data) {
            holidays.push({
                id: item.date + item.name,
                title: `${item.localName} (${item.name})`,
                category: 'Свято',
                date: item.date,
            });
        }
        updateEvents(holidays);
        eventsCount.textContent = `Кількість подій: ${holidays.length}`;
    } catch (error) {
        errorText.textContent = 'Дані про події не знайдено';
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

// компонент картки події: отримує дані лише через props
function EventCard({ title, category, date }) {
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

    return (
        <article className={`card ${categoryClasses[category] || ''}`}>
            <h3>{title}</h3>
            <p>{category}</p>
            {date && <p className="card__date">{date}</p>}
            {daysLeft !== null && (
                <p>
                    {daysLeft > 0 ? `До події: ${daysLeft} дн.` : daysLeft === 0 ? 'Подія сьогодні' : 'Подія вже минула'}
                </p>
            )}
        </article>
    );
}

// головний компонент: масив подій зберігається в реактивному стані React
function App() {
    const [events, setEvents] = React.useState(cityEvents);

    React.useEffect(() => {
        updateEvents = setEvents;
        loadData();
    }, []);

    console.log('Стан events:', events);
    return (
        <div className="cards">
            {events.map((event) => (
                <EventCard
                    key={event.id}
                    title={event.title}
                    category={event.category}
                    date={event.date}
                />
            ))}
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);