import { CITIES, describe } from "./data.js";
import { getWeather, searchPlaces, getForecast } from "./api.js";
import {
  FAV_KEY,
  loadFavorites,
  saveFavorites,
  isFavorite,
  saveLastPlace,
  loadLastPlace,
} from "./storage.js";
import { el, show, message, retryButton, view } from "./ui.js";
import { toDays, forecastList, warmestDay, umbrella } from "./days.js";
import { getPosition, nearest, permissionState, watchPlace } from "./geo.js";

console.log("main.js подключен - это модуль");

// ===== Элементы =====

const nav = document.querySelector("#nav");

// ===== Помощники вывода — готово =====

// Подсветить пункт меню: data-page у ссылки совпадает с экраном
function setActive(page) {
  let current = page;
  if (page === "city") {
    current = "cities"; // город — часть раздела «Города»
  }
  if (page === "place") {
    current = "search"; // место — часть раздела «Поиск»
  }
  for (const a of nav.querySelectorAll("a")) {
    a.classList.toggle("is-active", a.dataset.page === current);
  }
}

// ===== Маршрут из адреса: #/city/almaty → { page, param } =====
function parseHash() {
  const hash = location.hash.slice(2);
  const parts = hash.split("/");

  return {
    page: parts[0] || "home",
    param: parts[1] || "",
    params: parts.slice(1),
  };
}

window.addEventListener("hashchange", () => {
  const route = parseHash();
  console.log(`адрес: ${location.hash}, экран: ${route.page}`);
});

// ===== Экраны: пока простые =====
function showHome() {
  show("Главная", message("Скоро здесь будет погода"));
}

// ===== О проекте: ссылки на экраны — для README и защиты =====
const TOUR = [
  ["Погода в Астане", "#/city/astana"],
  ["Астана на 7 дней", "#/city/astana/week"],
  ["Погода рядом со мной", "#/here"],
  ["Избранное", "#/favorites"],
];

function showAbout() {
  const site = location.origin + location.pathname;
  const list = el("ul", "tour");
  for (const [name, hash] of TOUR) {
    const link = el("a", "city-link", name);
    link.href = hash;
    const li = el("li");
    li.append(link, el("code", "tour-url", site + hash));
    list.append(li);
  }
  console.log(`ссылок на экраны: ${TOUR.length}, сайт: ${site}`);
  show("О проекте", message("Погода в городах Казахстана. Данные — Open-Meteo."), list);
}

function showNotFound() {
  show("Страница не найдена", message("Такого адреса нет.", "error"));
}

// ===== Роутер: адрес → экран =====
const ROUTES = {
  home: showHome,
  about: showAbout,
};

function router() {
  const route = parseHash();
  const screen = ROUTES[route.page];
  if (screen === undefined) {
    showNotFound();
  } else {
    screen(...route.params);
  }
  setActive(route.page);
}

window.addEventListener("hashchange", router);

// ===== Список городов: ссылки на #/city/slug =====
function showCities() {
  const list = el("ul", "city-list");
  for (const city of CITIES) {
    const link = el("a", "city-link", city.name);
    link.href = `#/city/${city.slug}`;
    const li = el("li");
    li.append(link);
    list.append(li);
  }
  show("Города", list);
}

ROUTES.cities = showCities;

// ===== Экран =====
function weatherCard(data) {
  const now = data.current;
  const units = data.current_units;
  const card = el("div", "weather");
  card.append(
    el("p", "temp", `${Math.round(now.temperature_2m)}${units.temperature_2m}`),
    el("p", "sky", describe(now.weather_code)),
    el("p", "meta", `Ветер: ${now.wind_speed_10m} ${units.wind_speed_10m}`),
    el("p", "meta", `Влажность: ${now.relative_humidity_2m}${units.relative_humidity_2m}`),
    el("p", "time", `Обновлено: ${now.time.replace("T", " ")}`),
  );
  return card;
}

async function showCity(slug) {
  const city = CITIES.find((c) => c.slug === slug);
  if (city === undefined) {
    showNotFound();
    return;
  }
  const top = tabs(`#/city/${city.slug}`, "now", city);
  const myHash = location.hash;
  show(city.name, top, message("Загружаем погоду...", "loading"));
  try {
    const data = await getWeather(city);
    if (location.hash !== myHash) {
      return;
    }
    show(city.name, top, weatherCard(data));
  } catch (error) {
    const text = `Не удалось загрузить погоду: ${error.message}`;
    show(city.name, top, message(text, "error"), retryButton());
  }
}

// ===== Главная: последний открытый город =====
window.addEventListener("hashchange", () => {
  const route = parseHash();
  const known = CITIES.some((c) => c.slug === route.param);
  if (route.page === "city" && known) {
    localStorage.setItem("lastCity", route.param);
  }
});

function showLastCity() {
  const slug = localStorage.getItem("lastCity") || "almaty";
  console.log(`главная: ${slug}`);
  showCity(slug);
}

ROUTES.home = showLastCity;

// ===== Сравнить города =====
async function showCompare() {
  const myHash = location.hash;
  show("Сравнить города", message("Загружаем 8 городов…", "loading"));
  try {
    const all = await Promise.all(CITIES.map((c) => getWeather(c)));
    if (location.hash !== myHash) {
      return;
    }
    const rows = CITIES.map((c, i) => ({ city: c, now: all[i].current }));
    rows.sort((a, b) => b.now.temperature_2m - a.now.temperature_2m);

    const table = el("table", "compare");
    for (const row of rows) {
      const tr = el("tr");
      tr.append(
        el("td", "", row.city.name),
        el("td", "num", `${Math.round(row.now.temperature_2m)}°C`),
        el("td", "", describe(row.now.weather_code)),
      );
      table.append(tr);
    }
    show("Сравнить города", table);
    console.log(`теплее всего: ${rows[0].city.name}`);
  } catch (error) {
    const text = `Не удалось загрузить погоду: ${error.message}`;
    show("Сравнить города", message(text, "error"), retryButton());
  }
}

ROUTES.compare = showCompare;

// ===== Бонус: самый холодный город — ссылкой =====
function addColdest() {
  const rows = view.querySelectorAll(".compare tr");
  if (rows.length === 0) {
    return;
  }
  const name = rows[rows.length - 1].firstChild.textContent;
  const city = CITIES.find((c) => c.name === name);
  const link = el("a", "city-link", `Холоднее всего: ${name} →`);
  link.href = `#/city/${city.slug}`;
  view.append(link);
}

const baseCompare = ROUTES.compare;
ROUTES.compare = async () => {
  await baseCompare();
  addColdest();
};

// ===== Поиск: форма → адрес #/search/запрос =====
function searchForm(value) {
  const form = el("form", "search");
  const input = el("input", "search-input");
  input.name = "q";
  input.placeholder = "Город, например Париж";
  input.autocomplete = "off";
  input.value = value;
  const btn = el("button", "btn", "Найти");
  const hints = el("ul", "hints");
  form.append(input, btn, hints);
  input.addEventListener("input", () => {
    clearTimeout(hintTimer); // прошлый таймер больше не нужен
    hintTimer = setTimeout(() => showHints(input, hints), 400);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(hintTimer);
    const query = input.value.trim();
    console.log(`поиск: ${query}`);
    location.hash = `#/search/${encodeURIComponent(query)}`;
  });
  return form;
}

async function showSearch(text) {
  const query = decodeURIComponent(text || "");
  const form = searchForm(query);
  if (query === "") {
    show("Поиск места", form, message("Введите название города и нажмите «Найти»."));
    return;
  }
  if (query.length < 2) {
    show("Поиск места", form, message("Нужно хотя бы 2 буквы.", "error"));
    return;
  }
  const myHash = location.hash;
  show("Поиск места", form, message(`Ищем «${query}»…`, "loading"));
  try {
    const data = await searchPlaces(query);
    if (location.hash !== myHash) {
      return;
    }
    const places = data.results ?? [];
    sortByPopulation(places);
    console.log(`найдено: ${places.length}`);
    if (places.length === 0) {
      show("Поиск места", form, message(`По запросу «${query}» ничего не найдено.`));
      return;
    }
    const list = el("ul", "city-list");
    const links = [];
    for (const p of places) {
      const li = el("li");
      const link = placeLink(p);
      li.append(link);
      list.append(li);
      links.push(link);
    }
    show("Поиск места", form, list);
    await addTemps(places, links);
  } catch (error) {
    show(
      "Поиск места",
      form,
      message(`Не удалось найти: ${error.message}`, "error"),
      retryButton(),
    );
  }
}
ROUTES.search = showSearch;

// ===== Экран места: #/place/широта/долгота/имя =====
async function showPlace(lat, lon, name) {
  const place = {
    slug: "place",
    name: decodeURIComponent(name || "Место"),
    lat: Number(lat),
    lon: Number(lon),
  };
  if (Number.isNaN(place.lat) || Number.isNaN(place.lon)) {
    showNotFound();
    return;
  }
  const top = tabs(`#/place/${lat}/${lon}/${name}`, "now", place);
  const myHash = location.hash;
  show(place.name, top, message("Загружаем погоду…", "loading"));
  try {
    const data = await getWeather(place);
    if (location.hash !== myHash) {
      return;
    }
    show(place.name, top, weatherCard(data));
  } catch (error) {
    const text = `Не удалось загрузить погоду: ${error.message}`;
    show(place.name, top, message(text, "error"), retryButton());
  }
}

// ===== Подсказки при вводе: запрос после паузы =====
let hintTimer = null;

async function showHints(input, box) {
  const query = input.value.trim();
  box.innerHTML = "";
  if (query.length < 3) {
    return; // по 1–2 буквам подсказок не просим
  }
  console.log(`подсказки: ${query}`);
  try {
    const data = await searchPlaces(query);
    if (input.value.trim() !== query) {
      return; // пока ждали, текст уже другой
    }
    for (const p of (data.results ?? []).slice(0, 3)) {
      const li = el("li");
      li.append(placeLink(p));
      box.append(li);
    }
  } catch (error) {
    console.log(`подсказки не загрузились: ${error.message}`);
  }
}

// ===== Погода во всех найденных местах =====
function placeCity(p) {
  return {
    slug: "place",
    name: p.name,
    lat: p.latitude,
    lon: p.longitude,
  };
}

async function addTemps(places, links) {
  const myHash = location.hash;
  // поиск уже закончился — теперь все прогнозы сразу
  const requests = places.map((p) => getWeather(placeCity(p)));
  const all = await Promise.all(requests);
  if (location.hash !== myHash) {
    return;
  }
  const temps = all.map((d) => Math.round(d.current.temperature_2m));
  links.forEach((link, i) => {
    link.prepend(el("span", "place-temp", `${temps[i]}°C`));
  });
  console.log(`температуры: ${temps.join(", ")}`);
}

function placeLink(p) {
  const text = `${p.name}, ${p.country ?? "страна не указана"}`;
  const link = el("a", "city-link", text);
  const name = encodeURIComponent(p.name);
  link.href = `#/place/${p.latitude}/${p.longitude}/${name}`;
  link.append(el("span", "place-meta", p.admin1 ?? "регион не указан"));
  return link;
}

// ===== Бонус: крупные города — выше, население — в подписи =====
function sortByPopulation(places) {
  places.sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  for (const p of places) {
    const people = p.population?.toLocaleString("ru-RU") ?? "нет данных";
    p.admin1 = `${p.admin1 ?? "регион не указан"} · население ${people}`;
  }
  console.log(`порядок: ${places.map((p) => p.country).join(", ")}`);
}

// ===== Вкладки: «Сейчас» и «7 дней» =====
function tabs(base, active, place) {
  const box = el("nav", "tabs");
  const now = el("a", "tab", "Сейчас");
  now.href = base;
  const week = el("a", "tab", "7 дней");
  week.href = `${base}/week`;
  if (active === "week") {
    week.classList.add("is-active");
  } else {
    now.classList.add("is-active");
  }
  box.append(now, week);
  if (place !== undefined) {
    box.append(favButton(base, place));
  }
  return box;
}

async function showWeek(slug) {
  const city = CITIES.find((c) => c.slug === slug);
  if (city === undefined) {
    showNotFound();
    return;
  }
  const top = tabs(`#/city/${slug}`, "week", city);
  const myHash = location.hash;
  show(city.name, top, message("Загружаем прогноз…", "loading"));
  try {
    const data = await getForecast(city);
    if (location.hash !== myHash) {
      return;
    }
    const days = toDays(data);
    show(city.name, top, forecastList(days), message(umbrella(days)));
  } catch (error) {
    const text = `Не удалось загрузить прогноз: ${error.message}`;
    show(city.name, top, message(text, "error"), retryButton());
  }
}

function showCityTab(slug, view) {
  if (view === "week") {
    showWeek(slug);
  } else {
    showCity(slug);
  }
}

ROUTES.city = showCityTab;

// ===== Общая практика: неделя найденного места =====

async function showPlaceWeek(lat, lon, name) {
  const place = {
    slug: "place",
    name: decodeURIComponent(name || "Место"),
    lat: Number(lat),
    lon: Number(lon),
  };
  if (Number.isNaN(place.lat) || Number.isNaN(place.lon)) {
    showNotFound();
    return;
  }
  const top = tabs(`#/place/${lat}/${lon}/${name}`, "week", place);
  const myHash = location.hash;
  show(place.name, top, message("Загружаем прогноз…", "loading"));
  try {
    const days = toDays(await getForecast(place));
    if (location.hash !== myHash) {
      return;
    }
    console.log(warmestDay(days));
    show(place.name, top, forecastList(days), message(warmestDay(days)));
  } catch (error) {
    const text = `Не удалось загрузить прогноз: ${error.message}`;
    show(place.name, top, message(text, "error"), retryButton());
  }
}

function showPlaceTab(lat, lon, name, view) {
  if (view === "week") {
    showPlaceWeek(lat, lon, name);
  } else {
    showPlace(lat, lon, name);
  }
}

ROUTES.place = showPlaceTab;

function favButton(hash, place) {
  const btn = el("button", "fav-btn");
  function paint() {
    const on = isFavorite(hash);
    btn.textContent = on ? "★ В избранном" : "☆ В избранное";
    btn.setAttribute("aria-pressed", String(on));
  }
  btn.addEventListener("click", () => {
    let list = loadFavorites();
    if (isFavorite(hash)) {
      list = list.filter((f) => f.hash !== hash);
    } else {
      list.push({ hash: hash, name: place.name, lat: place.lat, lon: place.lon });
    }
    saveFavorites(list);
    paint();
  });
  paint();
  return btn;
}

// ===== Экран избранного =====
function favCity(f) {
  return { slug: "place", name: f.name, lat: f.lat, lon: f.lon };
}

// ===== Общая практика: убрать и вернуть =====
let lastRemoved = null; // { item, index } — что убрали последним

function removeButton(index) {
  const btn = el("button", "btn btn-small", "Убрать");
  btn.addEventListener("click", () => {
    const list = loadFavorites();
    lastRemoved = { item: list[index], index: index };
    list.splice(index, 1); // убрали один элемент с этого места
    saveFavorites(list);
    showFavorites(true);
  });
  return btn;
}

function undoBar() {
  const bar = el("p", "message", `Убрали: ${lastRemoved.item.name}. `);
  const btn = el("button", "btn btn-small", "Вернуть");
  btn.addEventListener("click", () => {
    const list = loadFavorites();
    list.splice(lastRemoved.index, 0, lastRemoved.item); // на старое место
    lastRemoved = null;
    saveFavorites(list);
    showFavorites(true);
  });
  bar.append(btn);
  return bar;
}

async function showFavorites(keepUndo) {
  if (keepUndo !== true) {
    lastRemoved = null; // открыли экран заново — отмена уже не нужна
  }
  const top = lastRemoved ? [undoBar()] : [];
  const list = loadFavorites();
  if (list.length === 0) {
    show("Избранное", ...top, message("Пока пусто. Откройте город или место и нажмите ☆."));
    return;
  }
  const myHash = location.hash;
  const ul = el("ul", "city-list fav-list");
  const links = list.map((f, i) => {
    const link = el("a", "city-link", f.name);
    link.href = f.hash;
    const li = el("li", "fav-row");
    li.append(link, removeButton(i));
    ul.append(li);
    return link;
  });
  show("Избранное", ...top, ul);
  const requests = list.map((f) => getWeather(favCity(f)));
  const results = await Promise.allSettled(requests);
  if (location.hash !== myHash) {
    return;
  }
  let ok = 0;
  results.forEach((r, i) => {
    let text = "нет данных";
    if (r.status === "fulfilled") {
      text = `${Math.round(r.value.current.temperature_2m)}°C`;
      ok = ok + 1;
    }
    links[i].prepend(el("span", "place-temp", text));
  });
  console.log(`избранное: ${ok} из ${list.length} с погодой`);
}

ROUTES.favorites = showFavorites;

// ===== Нет интернета: полоса над экраном =====
const OFFLINE_TEXT = "Нет интернета — новые данные не загрузятся";
const offline = el("p", "offline", OFFLINE_TEXT);
offline.hidden = navigator.onLine;
document.body.prepend(offline);

window.addEventListener("offline", () => {
  offline.hidden = false;
  console.log("сеть: нет");
});

window.addEventListener("online", () => {
  offline.hidden = true;
  console.log("сеть: есть");
  router();
});

// ===== Бонус: избранное в другой вкладке браузера =====
window.addEventListener("storage", (event) => {
  // storage приходит, когда localStorage меняет ДРУГАЯ вкладка
  if (event.key !== FAV_KEY) {
    return;
  }
  console.log("избранное изменили в другой вкладке");
  router(); // перерисовать экран: кнопка ☆ и список обновятся
});

// ===== Экран «Рядом»: #/here — погода там, где вы сейчас =====
const HTTPS_TEXT =
  "Место можно узнать только на https или localhost. " + "Откройте сайт по адресу github.io.";

const DENIED_TEXT =
  "Доступ к месту запрещен. Нажмите значок слева от адреса → " +
  "Местоположение → «Разрешить» и обновите страницу.";

async function showHere() {
  if (!window.isSecureContext) {
    console.log("не безопасный контекст: геолокации нет");
    show("Рядом со мной", message(HTTPS_TEXT, "error"));
    return;
  }
  const state = await permissionState();
  console.log(`разрешение: ${state}`);
  if (state === "granted") {
    locate(); // уже разрешили раньше — сразу определяем
    return;
  }
  const btn = el("button", "btn", "📍 Определить, где я");
  btn.addEventListener("click", () => locate());
  let text = "Нажмите кнопку — браузер спросит разрешение.";
  if (state === "denied") {
    text = DENIED_TEXT;
  }
  show("Рядом со мной", message(text), btn);
}

async function locate() {
  const myHash = location.hash;
  show("Рядом со мной", message("Определяем место…", "loading"));
  try {
    const pos = await getPosition();
    if (location.hash !== myHash) {
      return; // пока ждали, ушли на другой экран
    }
    console.log(`вы здесь: ${pos.lat}, ${pos.lon} (±${pos.accuracy} м)`);
    saveLastPlace(pos);
    await showWeatherAt(pos, `Точность: ±${pos.accuracy} м`);
  } catch (error) {
    const extra = [];
    const last = loadLastPlace();
    if (last !== null) {
      extra.push(lastPlaceButton(last));
    }
    show(
      "Рядом со мной",
      message(`Не получилось: ${error.message}`, "error"),
      retryButton(),
      ...extra,
    );
  }
}

// Общая практика: место не определилось — показать последнее известное
function lastPlaceButton(last) {
  const minutes = Math.round((Date.now() - last.time) / 60000);
  const btn = el("button", "btn btn-small", `Показать последнее место (${minutes} мин назад)`);
  btn.addEventListener("click", async () => {
    try {
      await showWeatherAt(last, `Последнее место — ${minutes} мин назад`);
    } catch (error) {
      show("Рядом со мной", message(`Не получилось: ${error.message}`, "error"), retryButton());
    }
  });
  return btn;
}

// Погода в точке pos: пояснение и карточка
async function showWeatherAt(pos, note) {
  const place = { slug: "place", name: "Рядом со мной", lat: pos.lat, lon: pos.lon };
  const data = await getWeather(place);
  const line = nearLink(pos);
  show(
    "Рядом со мной",
    el("p", "here-note", note),
    weatherCard(data),
    line,
    followButton(line),
    placeLinkHere(pos),
  );
  console.log(`рядом: ${data.current.temperature_2m}°C`);
}

// Ссылка на ближайший город из списка CITIES
function nearLink(pos) {
  const near = nearest(pos, CITIES);
  const link = el(
    "a",
    "city-link near",
    `Ближайший город из списка: ${near.city.name} — ${near.km} км`,
  );
  link.href = `#/city/${near.city.slug}`;
  return link;
}

// ===== Бонус: «7 дней и ☆» для своего места — экран места из урока 53 =====
function placeLinkHere(pos) {
  const link = el("a", "btn btn-small", "7 дней и ☆ →");
  const name = encodeURIComponent("Рядом со мной");
  link.href = `#/place/${pos.lat}/${pos.lon}/${name}`;
  return link;
}

// ===== Следить: строка с городом обновляется сама =====
let stopWatch = null; // функция «перестать следить» или null

function followButton(line) {
  const btn = el("button", "btn btn-small", "Следить");
  btn.addEventListener("click", () => {
    btn.disabled = true;
    stopWatch = watchPlace(
      (pos) => {
        const near = nearest(pos, CITIES);
        line.textContent = `До города ${near.city.name}: ${near.km} км`;
        line.href = `#/city/${near.city.slug}`;
        console.log(`переместились: ${pos.lat}, ${pos.lon} → ${near.km} км`);
      },
      (error) => {
        line.textContent = error.message;
      },
    );
  });
  return btn;
}

// Ушли с экрана — перестаем следить, чтобы не тратить батарею
window.addEventListener("hashchange", () => {
  if (stopWatch !== null) {
    stopWatch();
    stopWatch = null;
    console.log("слежение остановлено");
  }
});

ROUTES.here = showHere;

// ===== Запуск =====
router();
