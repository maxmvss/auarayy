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
