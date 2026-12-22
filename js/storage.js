// js/storage.js — избранное в localStorage.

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
