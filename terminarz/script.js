let currentDate = new Date();

const daysGrid = document.getElementById('daysGrid');
const monthTitle = document.getElementById('monthTitle');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const closeModalBtn = document.getElementById('closeModal');

let allEvents = [];

// Pobieranie wydarzeń na miesiąc
async function loadEvents() {
    try {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;
        
        const res = await fetch(`api.php?action=get_month&year=${year}&month=${month}`);
        allEvents = await res.json();
        renderCalendar();
    } catch (err) {
        console.error(err);
    }
}

// Render kalendarza
function renderCalendar() {
    daysGrid.innerHTML = '';

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthTitle.textContent = currentDate.toLocaleString('pl-PL', { 
        month: 'long', 
        year: 'numeric' 
    }).replace(/^\w/, c => c.toUpperCase());

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Puste pola na początku
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'day empty';
        daysGrid.appendChild(empty);
    }

    // Dni bieżącego miesiąca
    for (let day = 1; day <= daysInMonth; day++) {
        createDayElement(day, month, year);
    }
}

function createDayElement(day, month, year) {
    const div = document.createElement('div');
    div.className = 'day';

    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    div.dataset.date = dateStr;

    const numDiv = document.createElement('div');
    numDiv.className = 'day-number';
    numDiv.textContent = day;
    div.appendChild(numDiv);

    const dayEvents = allEvents.filter(e => e.event_date.startsWith(dateStr));
    if (dayEvents.length > 0) {
        const dots = document.createElement('div');
        dayEvents.slice(0, 4).forEach(() => {
            const dot = document.createElement('span');
            dot.className = 'event-dot meeting-dot';
            dots.appendChild(dot);
        });
        div.appendChild(dots);
    }

    div.addEventListener('click', () => showDayModal(dateStr));
    daysGrid.appendChild(div);
}

// Modal dnia
async function showDayModal(dateStr) {
    await loadDayEvents(dateStr);
}

async function loadDayEvents(dateStr) {
    try {
        const res = await fetch(`api.php?action=get_day&date=${dateStr}`);
        const events = await res.json();

        modalBody.innerHTML = '';
        modalTitle.textContent = `Wydarzenia - ${dateStr}`;

        const container = document.createElement('div');

        if (events.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.textContent = 'Brak wydarzeń w tym dniu.';
            emptyMsg.style.textAlign = 'center';
            emptyMsg.style.color = '#777';
            container.appendChild(emptyMsg);
        } else {
            events.forEach(event => {
                const item = document.createElement('div');
                item.className = 'event-item';

                const time = new Date(event.event_date).toLocaleTimeString('pl-PL', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                });

                const timeEl = document.createElement('div');
                timeEl.className = 'event-time';
                timeEl.textContent = `${time} • Wydarzenie`;
                item.appendChild(timeEl);

                const titleEl = document.createElement('strong');
                titleEl.textContent = event.title;
                item.appendChild(titleEl);

                if (event.description) {
                    const desc = document.createElement('p');
                    desc.textContent = event.description;
                    item.appendChild(desc);
                }

                // Przycisk Usuń - teraz bez potwierdzenia
                const delBtn = document.createElement('button');
                delBtn.textContent = 'Usuń';
                delBtn.style.background = '#e74c3c';
                delBtn.style.marginTop = '10px';
                delBtn.onclick = () => deleteEvent(event.id, dateStr);
                item.appendChild(delBtn);

                container.appendChild(item);
            });
        }

        const addBtn = document.createElement('button');
        addBtn.className = 'btn-primary';
        addBtn.textContent = '+ Nowe wydarzenie';
        addBtn.onclick = () => showCreateForm(dateStr);
        container.appendChild(addBtn);

        modalBody.appendChild(container);
        modal.style.display = 'flex';

    } catch (err) {
        console.error(err);
    }
}

// Formularz dodawania
function showCreateForm(dateStr) {
    modalTitle.textContent = 'Nowe wydarzenie';
    modalBody.innerHTML = '';

    const form = document.createElement('form');

    const titleGroup = createFormGroup('Tytuł:', 'input');
    const titleInput = titleGroup.querySelector('input');
    titleInput.required = true;

    const descGroup = createFormGroup('Opis (opcjonalnie):', 'textarea');
    const descTextarea = descGroup.querySelector('textarea');

    form.appendChild(titleGroup);
    form.appendChild(descGroup);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn-primary';
    submitBtn.textContent = 'Zapisz wydarzenie';
    form.appendChild(submitBtn);

    form.onsubmit = async (e) => {
        e.preventDefault();

        submitBtn.disabled = true;
        submitBtn.textContent = 'Zapisywanie...';

        try {
            const data = {
                type: 'meeting',
                title: titleInput.value.trim(),
                event_date: dateStr + 'T09:00',
                description: descTextarea.value.trim()
            };

            const res = await fetch('api.php?action=create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await res.json();

            if (result.success) {
                await loadDayEvents(dateStr);
                await loadEvents();
            } else {
                alert('Nie udało się dodać wydarzenia.');
            }
        } catch (err) {
            console.error(err);
            alert('Błąd połączenia z serwerem');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Zapisz wydarzenie';
        }
    };

    modalBody.appendChild(form);
}

function createFormGroup(labelText, type) {
    const group = document.createElement('div');
    group.className = 'form-group';

    const label = document.createElement('label');
    label.textContent = labelText;
    group.appendChild(label);

    let input = type === 'textarea' ? 
        document.createElement('textarea') : 
        document.createElement('input');

    group.appendChild(input);
    return group;
}

// Usuwanie — BEZ potwierdzenia
async function deleteEvent(id, dateStr) {
    try {
        await fetch(`api.php?action=delete&id=${id}`);
        await loadDayEvents(dateStr);   // odświeżenie listy
        await loadEvents();             // odświeżenie kalendarza
    } catch (err) {
        console.error(err);
        alert('Nie udało się usunąć wydarzenia');
    }
}

// Nawigacja miesięcy
document.getElementById('prevMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    loadEvents();
});

document.getElementById('nextMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    loadEvents();
});

closeModalBtn.addEventListener('click', () => {
    modal.style.display = 'none';
});

// Start aplikacji
loadEvents();