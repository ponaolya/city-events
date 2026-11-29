console.log('script.js підключено');

const cityEvents = [
    { title: 'Конференція для підприємців', category: 'Бізнес' },
    { title: 'Воркшоп з тайм-менеджменту', category: 'Саморозвиток' },
    { title: 'Хакатон', category: 'ІТ' },
    { title: 'Нетворкінг-вечір', category: 'Бізнес' },
    { title: 'Велопробіг містом', category: 'Спорт' },
];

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