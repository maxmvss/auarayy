// прогноз по дням: из столбцов в строки и в список
import { el } from "./ui.js";
import { describe } from "./data.js";

// ===== Из столбцов — в строки: один объект на день =====
export function toDays(data) {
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

export function forecastList(days) {
  const low = Math.min(...days.map((d) => d.min));
  const high = Math.max(...days.map((d) => d.max));
  const list = el("ul", "week");
  days.forEach((day, i) => {
    list.append(dayRow(day, i, low, high));
  });
  console.log(`неделя: от ${low}° до ${high}°`);
  return list;
}

export function warmestDay(days) {
  let best = 0;
  days.forEach((d, i) => {
    if (d.max > days[best].max) {
      best = i;
    }
  });
  const name = dayName(days[best].date, best);
  return `Теплее всего: ${name}, ${Math.round(days[best].max)}°`;
}

// ===== Бонус: нужен ли зонт на неделе =====
export function umbrella(days) {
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
