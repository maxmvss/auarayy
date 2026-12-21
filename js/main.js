console.log("main.js подключен - это модуль");

// ===== Настройки =====
// DEMO = true — запасной режим без интернета: ответы из папки demo
const DEMO = false;
const API = "https://api.open-meteo.com/v1/forecast";

// ===== Данные: города Казахстана — готовы =====
// slug — короткое имя для адреса: #/city/almaty
const CITIES = [
  { slug: "almaty", name: "Алматы", lat: 43.25, lon: 76.92 },
  { slug: "astana", name: "Астана", lat: 51.17, lon: 71.43 },
  { slug: "shymkent", name: "Шымкент", lat: 42.32, lon: 69.59 },
  { slug: "karaganda", name: "Караганда", lat: 49.8, lon: 73.1 },
  { slug: "aktobe", name: "Актобе", lat: 50.28, lon: 57.17 },
  { slug: "aktau", name: "Актау", lat: 43.65, lon: 51.17 },
  { slug: "oskemen", name: "Усть-Каменогорск", lat: 49.95, lon: 82.61 },
  { slug: "turkestan", name: "Туркестан", lat: 43.3, lon: 68.25 },
];

// ===== Коды погоды WMO → описание и значок — готово =====
const WEATHER = {
  0: ["Ясно", "☀️"],
  1: ["Почти ясно", "🌤️"],
  2: ["Переменная облачность", "⛅"],
  3: ["Пасмурно", "☁️"],
  45: ["Туман", "🌫️"],
  48: ["Изморозь", "🌫️"],
  51: ["Морось", "🌦️"],
  53: ["Морось", "🌦️"],
  55: ["Сильная морось", "🌦️"],
  61: ["Небольшой дождь", "🌧️"],
  63: ["Дождь", "🌧️"],
  65: ["Сильный дождь", "🌧️"],
  71: ["Небольшой снег", "🌨️"],
  73: ["Снег", "🌨️"],
  75: ["Сильный снег", "❄️"],
  80: ["Ливень", "🌦️"],
  85: ["Снегопад", "🌨️"],
  95: ["Гроза", "⛈️"],
};

function describe(code) {
  const w = WEATHER[code];
  if (w === undefined) {
    return `код погоды ${code}`;
  }
  return `${w[1]} ${w[0]}`;
}

// ===== Элементы =====
const view = document.querySelector("#view");
const nav = document.querySelector("#nav");

// ===== Помощники вывода — готово =====
// el('p', 'note', 'Текст') — новый элемент с классом и текстом
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

// show('Заголовок', узел1, узел2…) — заменить экран целиком
function show(title, ...nodes) {
  view.innerHTML = "";
  view.append(el("h2", "view-title", title), ...nodes);
}

function message(text, kind) {
  return el("p", `message ${kind || ""}`, text);
}

// Кнопка «Повторить» — заново открывает текущий экран
function retryButton() {
  const btn = el("button", "btn", "Повторить");
  btn.addEventListener("click", () => router());
  return btn;
}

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

function showAbout() {
  show("О проекте", message("Погода в городах Казахстана. Данные — Open-Meteo."));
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

// ===== Запрос к Open-Meteo =====
const FIELDS = ["temperature_2m", "relative_humidity_2m", "weather_code", "wind_speed_10m"];

function buildUrl(city) {
  const params = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    current: FIELDS.join(","),
    timezone: "auto",
  });
  return `${API}?${params}`;
}

async function getWeather(city) {
  let url = buildUrl(city);
  if (DEMO) {
    url = `demo/${city.slug}.json`;
  }
  return getJson(url);
}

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

// ===== Поиск места по названию: Geocoding API =====
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";

async function searchPlaces(name) {
  const params = new URLSearchParams({
    name: name,
    count: 5,
    language: "ru",
    format: "json",
  });
  let url = `${GEO_API}?${params}`;
  if (DEMO) {
    url = "demo/search.json";
  }
  console.log(`Запрос: ${url}`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Сервер ответил ${response.status}`);
  }
  const data = await response.json();
  if (DEMO) {
    return data[name.toLowerCase()] || {};
  }
  return data;
}

function placeLink(p) {
  const text = `${p.name}, ${p.country ?? "страна не указана"}`;
  const link = el("a", "city-link", text);
  const name = encodeURIComponent(p.name);
  link.href = `#/place/${p.latitude}/${p.longitude}/${name}`;
  link.append(el("span", "place-meta", p.admin1 ?? "регион не указан"));
  return link;
}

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

// ===== Бонус: крупные города — выше, население — в подписи =====
function sortByPopulation(places) {
  places.sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  for (const p of places) {
    const people = p.population?.toLocaleString("ru-RU") ?? "нет данных";
    p.admin1 = `${p.admin1 ?? "регион не указан"} · население ${people}`;
  }
  console.log(`порядок: ${places.map((p) => p.country).join(", ")}`);
}

// ===== Прогноз на 7 дней: параметр daily =====
const DAILY = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_probability_max",
];

function buildForecastUrl(city) {
  const params = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    daily: DAILY.join(","),
    forecast_days: 7,
    timezone: "auto",
  });
  return `${API}?${params}`;
}

async function getForecast(city) {
  let url = buildForecastUrl(city);
  if (DEMO) {
    url = `demo/week-${city.slug}.json`;
  }
  return getJson(url);
}

// ===== Из столбцов — в строки: один объект на день =====
function toDays(data) {
  const d = data.daily;
  return d.time.map((date, i) => ({
    date: date,
    code: d.weather_code[i],
    max: d.temperature_2m_max[i],
    min: d.temperature_2m_min[i],
    rain: d.precipitation_probability_max[i],
  }));
}

// ===== Название дня: «Сегодня», «пт, 18 дек.» =====
function dayName(date, i) {
  if (i === 0) {
    return "Сегодня";
  }
  const d = new Date(`${date}T00:00`);
  return d.toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// ===== Строка дня и список недели =====
function dayRow(day, i, low, high) {
  const row = el("li", "day");
  const bar = el("span", "bar");
  const fill = el("span", "bar-fill");
  const span = high - low || 1;
  fill.style.left = `${((day.min - low) / span) * 100}%`;
  fill.style.width = `${((day.max - day.min) / span) * 100}%`;
  bar.append(fill);
  row.append(
    el("span", "day-name", dayName(day.date, i)),
    el("span", "day-sky", describe(day.code)),
    el("span", "day-min", `${Math.round(day.min)}°`),
    bar,
    el("span", "day-max", `${Math.round(day.max)}°`),
  );
  return row;
}

function forecastList(days) {
  const low = Math.min(...days.map((d) => d.min));
  const high = Math.max(...days.map((d) => d.max));
  const list = el("ul", "week");
  days.forEach((day, i) => {
    list.append(dayRow(day, i, low, high));
  });
  console.log(`неделя: от ${low}° до ${high}°`);
  return list;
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

// ===== Кэш ответов: один адрес — один запрос за 10 минут =====
const cache = new Map();
const TEN_MINUTES = 10 * 60 * 1000;
const TIMEOUT = 5000;

async function getJson(url) {
  const saved = cache.get(url);
  if (saved !== undefined && Date.now() - saved.time < TEN_MINUTES) {
    console.log(`из кэша: ${url}`);
    return saved.data;
  }
  console.log(`запрос: ${url}`);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(`сервер не ответил за ${TIMEOUT / 1000} секунд`);
    }
    throw new Error("нет связи с сервером — проверьте интернет");
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new Error(`сервер ответил ${response.status}`);
  }
  const data = await response.json();
  cache.set(url, { time: Date.now(), data: data });
  return data;
}

// ===== Общая практика: неделя найденного места =====
function warmestDay(days) {
  let best = 0;
  days.forEach((d, i) => {
    if (d.max > days[best].max) {
      best = i;
    }
  });
  const name = dayName(days[best].date, best);
  return `Теплее всего: ${name}, ${Math.round(days[best].max)}°`;
}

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

// ===== Бонус: нужен ли зонт на неделе =====
function umbrella(days) {
  const wet = [];
  days.forEach((d, i) => {
    if (d.rain >= 50) {
      wet.push(dayName(d.date, i));
    }
  });
  if (wet.length === 0) {
    return "Зонт на этой неделе не нужен";
  }
  return `Зонт пригодится: ${wet.join("; ")}`;
}

// ===== Избранное: массив в localStorage =====
const FAV_KEY = "favorites";

function loadFavorites() {
  try {
    const list = JSON.parse(localStorage.getItem(FAV_KEY));
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function saveFavorites(list) {
  localStorage.setItem(FAV_KEY, JSON.stringify(list));
  console.log(`в избранном: ${list.length}`);
}

// ===== Кнопка звезды =====
function isFavorite(hash) {
  return loadFavorites().some((f) => f.hash === hash);
}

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

// ===== Запуск =====
router();
