// js/storage.js — избранное и последнее место в localStorage.

// ===== Избранное: массив в localStorage =====
export const FAV_KEY = "favorites";

export function loadFavorites() {
  try {
    const list = JSON.parse(localStorage.getItem(FAV_KEY));
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

export function saveFavorites(list) {
  localStorage.setItem(FAV_KEY, JSON.stringify(list));
  console.log(`в избранном: ${list.length}`);
}

// ===== Кнопка звезды =====
export function isFavorite(hash) {
  return loadFavorites().some((f) => f.hash === hash);
}

// ===== Общая практика урока 57: последнее определенное место =====
const LAST_KEY = "last-place";

export function saveLastPlace(pos) {
  const item = { lat: pos.lat, lon: pos.lon, time: Date.now() };
  localStorage.setItem(LAST_KEY, JSON.stringify(item));
}

export function loadLastPlace() {
  try {
    const item = JSON.parse(localStorage.getItem(LAST_KEY));
    return item && typeof item.lat === "number" ? item : null;
  } catch (error) {
    return null; // в хранилище мусор
  }
}
