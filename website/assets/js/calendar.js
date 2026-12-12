/* ========================================
   THE TREEHOUSE
   Interactive Calendar
   ======================================== */

"use strict";


/* ========================================
   ELEMENT REFERENCES
   ======================================== */

const calendarApp = document.getElementById("calendar-app");
const calendarGrid = document.getElementById("calendar");

const monthYear = document.getElementById("month-year");

const prevMonth = document.getElementById("prev-month");
const nextMonth = document.getElementById("next-month");
const todayButton = document.getElementById("today-button");

const agendaTitle = document.getElementById("agenda-title");
const agendaList = document.getElementById("agenda-list");

const showAllEvents = document.getElementById("show-all-events");
const calendarStatus = document.getElementById("calendar-status");


/* ========================================
   CALENDAR CONFIGURATION
   ======================================== */

const EVENT_SOURCE = "/assets/data/calendarEvents.json";

const CALENDAR_TIMEZONE = "America/Chicago";

const WEEKDAYS = [
    "SU", "MO", "TU", "WE", "TH", "FR", "SA"
];

const DAY_MS = 86400000;


/* ========================================
   DATE UTILITIES
   ======================================== */

function getToday() {

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: CALENDAR_TIMEZONE,
        year: "numeric",
        month: "numeric",
        day: "numeric"
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return new Date(
        Number(values.year),
        Number(values.month) - 1,
        Number(values.day)
    );

}


function dateKey(date) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function parseDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    if (dateKey(date) !== value) {
        return null;
    }

    return date;

}


function formatMonth(date) {

    return date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
    });

}


function formatFullDate(date) {

    return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });

}


function weekIndex(date) {

    const utcDay = Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    const sunday = utcDay - date.getDay() * DAY_MS;

    return Math.floor(sunday / (7 * DAY_MS));

}


/* ========================================
   CALENDAR STATE
   ======================================== */

let currentMonth = getToday();

currentMonth.setDate(1);

let selectedDate = null;

let rawEvents = [];
let monthEvents = [];

let eventsLoading = true;
let loadFailed = false;


/* ========================================
   EVENT LOADING
   ======================================== */

async function loadEvents() {

    eventsLoading = true;
    loadFailed = false;

    renderAgenda();

    try {

        const response = await fetch(EVENT_SOURCE);

        if (!response.ok) {

            throw new Error(
                `Event request failed: ${response.status}`
            );

        }

        const data = await response.json();

        if (!Array.isArray(data)) {

            throw new Error(
                "Calendar event data must be an array."
            );

        }

        rawEvents = data.filter(event => {

            return (
                event &&
                typeof event.text === "string" &&
                event.text.trim().length > 0
            );

        });

    } catch (error) {

        rawEvents = [];
        loadFailed = true;

        console.error(
            "Unable to load calendar events:",
            error
        );

    } finally {

        eventsLoading = false;

        renderCalendar();

    }

}


/* ========================================
   EVENT RECURRENCE
   ======================================== */

function expandEvents(events, viewStart, viewEnd) {

    const expanded = [];

    for (const event of events) {


        // One-time events

        if (event.date) {

            const date = parseDate(event.date);

            if (
                date &&
                date >= viewStart &&
                date <= viewEnd
            ) {

                expanded.push({
                    ...event,
                    date: dateKey(date)
                });

            }

            continue;

        }


        // Recurring events

        const recurrence = event.recurrence;

        if (!recurrence) {
            continue;
        }

        const frequency = String(
            recurrence.freq || "WEEKLY"
        ).toUpperCase();

        if (frequency !== "WEEKLY") {
            continue;
        }

        const start = parseDate(recurrence.start);

        const end = recurrence.end
            ? parseDate(recurrence.end)
            : viewEnd;

        if (!start || !end || end < start) {
            continue;
        }

        const requestedInterval = Number(
            recurrence.interval
        );

        const interval =
            Number.isSafeInteger(requestedInterval) &&
            requestedInterval > 0
                ? requestedInterval
                : 1;

        const days = Array.isArray(recurrence.byDay)
            && recurrence.byDay.length
                ? recurrence.byDay
                : ["MO"];

        const excluded = new Set(
            Array.isArray(recurrence.exclude)
                ? recurrence.exclude
                : []
        );

        const baseWeek = weekIndex(start);

        const cursor = new Date(
            Math.max(start.getTime(), viewStart.getTime())
        );

        const limit = new Date(
            Math.min(end.getTime(), viewEnd.getTime())
        );


        // Expand only the visible month's occurrences.

        while (cursor <= limit) {

            const key = dateKey(cursor);

            const weekday = WEEKDAYS[cursor.getDay()];

            const weeksElapsed =
                weekIndex(cursor) - baseWeek;

            const validInterval =
                weeksElapsed % interval === 0;

            if (
                validInterval &&
                days.includes(weekday) &&
                !excluded.has(key)
            ) {

                expanded.push({
                    ...event,
                    date: key
                });

            }

            cursor.setDate(cursor.getDate() + 1);

        }

    }

    return expanded.sort((a, b) => {

        return a.date.localeCompare(b.date);

    });

}


/* ========================================
   DOM UTILITIES
   ======================================== */

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = String(text);
    }

    return element;

}


/* ========================================
   CALENDAR RENDERING
   ======================================== */

function renderCalendar() {

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const viewStart = new Date(year, month, 1);

    const viewEnd = new Date(year, month + 1, 0);

    const firstWeekday = viewStart.getDay();

    const daysInMonth = viewEnd.getDate();

    const today = dateKey(getToday());

    monthEvents = expandEvents(
        rawEvents,
        viewStart,
        viewEnd
    );

    const eventCounts = new Map();

    for (const event of monthEvents) {

        const count = eventCounts.get(event.date) || 0;

        eventCounts.set(event.date, count + 1);

    }

    monthYear.textContent = formatMonth(currentMonth);

    const fragment = document.createDocumentFragment();


    // Leading empty cells

    for (let i = 0; i < firstWeekday; i++) {

        const empty = createElement(
            "div",
            "calendar-day empty"
        );

        empty.setAttribute("aria-hidden", "true");

        fragment.appendChild(empty);

    }


    // Calendar dates

    for (let day = 1; day <= daysInMonth; day++) {

        const date = new Date(year, month, day);

        const key = dateKey(date);

        const count = eventCounts.get(key) || 0;

        const button = createElement(
            "button",
            "calendar-day"
        );

        button.type = "button";

        button.dataset.date = key;

        button.setAttribute(
            "aria-label",
            `${formatFullDate(date)}, ${count} ${
                count === 1 ? "event" : "events"
            }`
        );

        button.setAttribute(
            "aria-pressed",
            String(selectedDate === key)
        );


        if (key === today) {

            button.classList.add("is-today");

            button.setAttribute(
                "aria-current",
                "date"
            );

        }

        if (key === selectedDate) {

            button.classList.add("is-selected");

        }

        if (count > 0) {

            button.classList.add("has-events");

        }


        const number = createElement(
            "span",
            "calendar-day-number",
            day
        );

        const indicator = createElement(
            "span",
            "calendar-event-dot"
        );

        indicator.setAttribute(
            "aria-hidden",
            "true"
        );

        button.append(number, indicator);

        fragment.appendChild(button);

    }


    // Trailing empty cells

    const usedCells = firstWeekday + daysInMonth;

    const trailingCells = (7 - usedCells % 7) % 7;

    for (let i = 0; i < trailingCells; i++) {

        const empty = createElement(
            "div",
            "calendar-day empty"
        );

        empty.setAttribute("aria-hidden", "true");

        fragment.appendChild(empty);

    }


    calendarGrid.replaceChildren(fragment);

    renderAgenda();

}


/* ========================================
   EVENT AGENDA RENDERING
   ======================================== */

function renderAgenda() {

    agendaList.replaceChildren();

    calendarStatus.textContent = "";

    calendarStatus.classList.remove("is-error");

    showAllEvents.hidden = selectedDate === null;


    // Agenda heading

    if (selectedDate) {

        const date = parseDate(selectedDate);

        agendaTitle.textContent = formatFullDate(date);

    } else {

        agendaTitle.textContent =
            `${formatMonth(currentMonth)} events`;

    }


    // Loading and error states

    if (eventsLoading) {

        calendarStatus.textContent =
            "Loading scheduled events...";

        return;

    }

    if (loadFailed) {

        calendarStatus.textContent =
            "Unable to load events. Please try refreshing the page.";

        calendarStatus.classList.add("is-error");

        return;

    }


    // Filter the visible events

    const visibleEvents = selectedDate
        ? monthEvents.filter(
            event => event.date === selectedDate
        )
        : monthEvents;


    // Empty state

    if (visibleEvents.length === 0) {

        calendarStatus.textContent = selectedDate
            ? "No events scheduled for this day."
            : "No events scheduled for this month. Check back soon!";

        return;

    }


    // Build agenda entries

    const fragment = document.createDocumentFragment();

    for (const event of visibleEvents) {

        const date = parseDate(event.date);

        if (!date) {
            continue;
        }

        const article = createElement(
            "article",
            "agenda-event"
        );


        // Date indicator

        const dateBadge = createElement(
            "div",
            "agenda-date"
        );

        dateBadge.setAttribute(
            "aria-label",
            formatFullDate(date)
        );

        const month = createElement(
            "span",
            "agenda-date-month",
            date.toLocaleDateString("en-US", {
                month: "short"
            })
        );

        const day = createElement(
            "span",
            "agenda-date-day",
            date.getDate()
        );

        dateBadge.append(month, day);


        // Event information

        const content = createElement(
            "div",
            "agenda-event-content"
        );

        const title = createElement(
            "h4",
            "agenda-event-title",
            event.text
        );

        const time = createElement(
            "p",
            "agenda-event-time",
            event.time || "Time to be announced"
        );

        content.append(title, time);


        if (event.description) {

            const description = createElement(
                "p",
                "agenda-event-description",
                event.description
            );

            content.appendChild(description);

        }


        article.append(dateBadge, content);

        fragment.appendChild(article);

    }

    agendaList.appendChild(fragment);

}


/* ========================================
   DATE SELECTION
   ======================================== */

function updateSelection() {

    calendarGrid
        .querySelectorAll("button[data-date]")
        .forEach(button => {

            const active =
                button.dataset.date === selectedDate;

            button.classList.toggle(
                "is-selected",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

    renderAgenda();

}


calendarGrid.addEventListener("click", event => {

    const button = event.target.closest(
        "button[data-date]"
    );

    if (!button) {
        return;
    }

    const date = button.dataset.date;

    selectedDate = selectedDate === date
        ? null
        : date;

    updateSelection();

});


showAllEvents.addEventListener("click", () => {

    selectedDate = null;

    updateSelection();

    calendarGrid.querySelector(
        "button[data-date]"
    )?.focus();

});


/* ========================================
   MONTH NAVIGATION
   ======================================== */

function changeMonth(offset) {

    currentMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + offset,
        1
    );

    selectedDate = null;

    renderCalendar();

}


prevMonth.addEventListener("click", () => {

    changeMonth(-1);

});


nextMonth.addEventListener("click", () => {

    changeMonth(1);

});


todayButton.addEventListener("click", () => {

    const today = getToday();

    currentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    selectedDate = dateKey(today);

    renderCalendar();

});


/* ========================================
   INITIALIZATION
   ======================================== */

calendarApp.hidden = false;

renderCalendar();

loadEvents();