const SERVER_URL = 'http://localhost:3000';
const REVIEWS_INTERVAL_MS = 5 * 60 * 1000;

const DRINK_PRICES = {
    'Эспрессо': 120,
    'Американо': 140,
    'Капучино': 180,
    'Латте': 190,
    'Флэт уайт': 210,
    'Раф «Солёная карамель»': 240,
};

class CoffeeOrder {
    constructor(name, phone, email, drink, quantity, delivery, comment) {
        this.number    = Math.floor(Math.random() * 900) + 100;
        this.name      = name;
        this.phone     = phone;
        this.email     = email;
        this.drink     = drink;
        this.quantity  = Number(quantity);
        this.delivery  = delivery;
        this.comment   = comment;
        this.createdAt = new Date().toLocaleString('ru-RU');
        this.totalPrice = (DRINK_PRICES[drink] || 0) * this.quantity;
    }

    printToConsole() {
        const line = '='.repeat(46);

        console.log(line);
        console.log('  ЗАКАЗ №' + this.number + '  |  ' + this.createdAt);
        console.log(line);
        console.log('  Имя:             ' + this.name);
        console.log('  Телефон:         ' + this.phone);
        console.log('  E-mail:          ' + this.email);
        console.log('  Напиток:         ' + this.drink);
        console.log('  Количество:      ' + this.quantity + ' шт.');
        console.log('  Получение:       ' + this.delivery);
        console.log('  Комментарий:     ' + (this.comment || '—'));
        console.log(line);
        console.log('  ИТОГО К ОПЛАТЕ:  ' + this.totalPrice + ' руб.');
        console.log(line);

        console.table(this);
    }
}

/* --- форма предзаказа --- */

const validators = {
    name: value => value.trim().length < 2
        ? 'Имя должно быть не короче 2 букв'
        : '',

    phone: value => /^\+?[\d\s()-]{10,20}$/.test(value.trim())
        ? ''
        : 'Телефон в формате +7 (900) 123-45-67',

    email: value => value.trim() === '' || /^\S+@\S+\.\S+$/.test(value.trim())
        ? ''
        : 'В e-mail должен быть @ и точка после него',

    drink: value => value === ''
        ? 'Выберите напиток из списка'
        : '',

    quantity: value => {
        const n = Number(value);
        return Number.isInteger(n) && n >= 1 && n <= 20
            ? ''
            : 'Количество — целое число от 1 до 20';
    },

    delivery: value => value === ''
        ? 'Выберите способ получения'
        : '',

    consent: value => value
        ? ''
        : 'Без согласия нельзя отправить заказ',
};

const okMessages = {
    name: 'Так и запишем',
    phone: 'Телефон выглядит правильно',
    email: 'E-mail выглядит правильно',
    drink: 'Напиток выбран',
    quantity: 'Количество подходит',
    delivery: 'Способ получения выбран',
    consent: 'Согласие получено',
};

const orderForm    = document.querySelector('#order-form');
const successBlock = document.querySelector('#order-success');
const errorBlock   = document.querySelector('#order-error');
const submitButton = document.querySelector('#submit-button');

function setFieldState(name, error, value) {
    const hint  = document.getElementById(name + '-hint');
    const input = document.getElementById(name);
    if (!hint) return;

    if (error) {
        hint.textContent = error;
        hint.classList.add('form__hint--error');
        hint.classList.remove('form__hint--ok');
        if (input) input.classList.add('form__input--invalid');
    } else if (value) {
        hint.textContent = okMessages[name] || '';
        hint.classList.add('form__hint--ok');
        hint.classList.remove('form__hint--error');
        if (input) input.classList.remove('form__input--invalid');
    } else {
        hint.textContent = '';
        hint.className = 'form__hint';
        if (input) input.classList.remove('form__input--invalid');
    }
}

function checkField(field) {
    const name = field.name;
    if (!validators[name]) return;

    const value = field.type === 'checkbox'
        ? field.checked
        : orderForm.elements[name].value || '';

    setFieldState(name, validators[name](value), value);
}

function validateAll() {
    const data = new FormData(orderForm);
    let firstBad = null;

    for (const name of Object.keys(validators)) {
        const value = name === 'consent'
            ? orderForm.elements.consent.checked
            : data.get(name) || '';

        const error = validators[name](value);
        setFieldState(name, error, value);
        if (error && !firstBad) firstBad = name;
    }
    return firstBad;
}

function clearHints() {
    for (const name of Object.keys(validators)) setFieldState(name, '', '');
}

async function sendOrder(order) {
    const response = await fetch(SERVER_URL + '/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
    });
    if (!response.ok) throw new Error('сервер вернул статус ' + response.status);
    return response.json();
}

if (orderForm) {
    for (const field of orderForm.elements) {
        if (!field.name) continue;
        field.addEventListener('input', () => checkField(field));
        field.addEventListener('change', () => checkField(field));
    }

    orderForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        successBlock.hidden = true;
        errorBlock.hidden = true;

        const firstBad = validateAll();
        if (firstBad) {
            const badElement = document.querySelector('[name="' + firstBad + '"]');
            if (badElement) badElement.focus();
            return;
        }

        const data = new FormData(orderForm);
        const order = new CoffeeOrder(
            data.get('name'),
            data.get('phone'),
            data.get('email'),
            data.get('drink'),
            data.get('quantity'),
            data.get('delivery'),
            data.get('comment')
        );
        order.printToConsole();

        submitButton.disabled = true;
        try {
            const answer = await sendOrder(order);
            console.log('Ответ сервера:', answer);
            successBlock.textContent = 'Заказ №' + order.number + ' отправлен на сервер '
                + '(POST /orders, ответ: ' + JSON.stringify(answer) + '). '
                + 'Копия заказа — в консоли браузера (F12).';
            successBlock.hidden = false;
            orderForm.reset();
            clearHints();
        } catch (err) {
            console.error('Ошибка отправки заказа:', err);
            errorBlock.textContent = 'Заказ не отправлен: ' + err.message
                + '. Проверьте, запущен ли mock-json-server '
                + '(npx mock-json-server lab5/data.json --port=3000).';
            errorBlock.hidden = false;
        } finally {
            submitButton.disabled = false;
        }
    });
}

/* --- отзывы с сервера (главная страница) --- */

async function loadReviews() {
    const status = document.querySelector('#reviews-status');
    const table  = document.querySelector('#reviews-table');
    const body   = document.querySelector('#reviews-body');
    if (!status || !table || !body) return;

    try {
        const response = await fetch(SERVER_URL + '/reviews');
        if (!response.ok) throw new Error('сервер вернул статус ' + response.status);
        const json = await response.json();

        body.innerHTML = '';
        for (const review of json.data) {
            const row = document.createElement('tr');
            const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
            row.innerHTML =
                '<td class="table__cell">' + review.name + '</td>' +
                '<td class="table__cell table__cell--center table__stars">' + stars + '</td>' +
                '<td class="table__cell">' + review.text + '</td>' +
                '<td class="table__cell table__cell--center">' + review.date + '</td>';
            body.append(row);
        }

        table.hidden = false;
        status.textContent = 'Отзывы обновлены в ' + new Date().toLocaleTimeString('ru-RU');
        status.classList.remove('reviews__status--error');
    } catch (err) {
        console.error('Ошибка загрузки отзывов:', err);
        table.hidden = true;
        status.textContent = 'Отзывы не загрузились (' + err.message
            + '). Запустите mock-json-server: npx mock-json-server lab5/data.json --port=3000';
        status.classList.add('reviews__status--error');
    }
}

const refreshButton = document.querySelector('#reviews-refresh');
if (refreshButton) {
    loadReviews();
    refreshButton.addEventListener('click', loadReviews);
    setInterval(loadReviews, REVIEWS_INTERVAL_MS);
}
