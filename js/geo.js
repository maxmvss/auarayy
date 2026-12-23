// js/geo.js — где пользователь: координаты, расстояние, разрешение

// Понятный текст для кода ошибки геолокации
const GEO_TEXT = {
  1: "вы не разрешили доступ к местоположению",
  2: "не удалось определить место — проверьте GPS или Wi-Fi",
  3: "место определялось слишком долго — попробуйте еще раз",
};

// Колбэки getCurrentPosition → промис: можно писать await
export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("браузер не умеет определять место"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(toPlace(pos)),
      (error) => reject(new Error(GEO_TEXT[error.code] || error.message)),
      { timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

// Координаты до сотых (~1 км): для погоды хватит
function toPlace(pos) {
  return {
    lat: Number(pos.coords.latitude.toFixed(2)),
    lon: Number(pos.coords.longitude.toFixed(2)),
    accuracy: Math.round(pos.coords.accuracy), // ± метров
  };
}

// ===== Расстояние по поверхности Земли — формула гаверсинусов, км =====
export function distanceKm(a, b) {
  const R = 6371; // радиус Земли, км
  const rad = (deg) => (deg * Math.PI) / 180;
  const sq = (x) => x * x;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = sq(Math.sin(dLat / 2)) +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * sq(Math.sin(dLon / 2));
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Ближайший город из списка: { city, km } — поиск минимума (урок 46)
export function nearest(pos, list) {
  let best = list[0];
  for (const c of list) {
    if (distanceKm(pos, c) < distanceKm(pos, best)) {
      best = c;
    }
  }
  return { city: best, km: Math.round(distanceKm(pos, best)) };
}

// ===== Что браузер уже знает о разрешении: granted, prompt или denied =====
export async function permissionState() {
  if (!navigator.permissions) {
    return "prompt"; // старый браузер — просто спросим
  }
  const query = { name: "geolocation" };
  const status = await navigator.permissions.query(query);
  return status.state;
}

// ===== Следить за перемещением; возвращает функцию «перестать следить» =====
export function watchPlace(onPlace, onError) {
  const id = navigator.geolocation.watchPosition(
    (pos) => onPlace(toPlace(pos)),
    (error) => onError(new Error(GEO_TEXT[error.code] || error.message)),
  );
  return () => navigator.geolocation.clearWatch(id);
}
