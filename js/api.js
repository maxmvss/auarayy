// все запросы к Open-Meteo: адреса, кэш, таймаут

// ===== Настройки =====
// DEMO = true — запасной режим без интернета: ответы из папки demo
const DEMO = false;
const API = "https://api.open-meteo.com/v1/forecast";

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

export async function getForecast(city) {
  let url = buildForecastUrl(city);
  if (DEMO) {
    url = `demo/week-${city.slug}.json`;
  }
  return getJson(url);
}

// ===== Поиск места по названию: Geocoding API =====
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";

export async function searchPlaces(name) {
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

export async function getWeather(city) {
  let url = buildUrl(city);
  if (DEMO) {
    url = `demo/${city.slug}.json`;
  }
  return getJson(url);
}
