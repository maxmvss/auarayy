// где пользователь: координаты, расстояние, разрешение

export function getPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(toPlace(pos)),
      (error) => reject(error),
      { timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

function toPlace(pos) {
  return {
    lat: Number(pos.coords.latitude.toFixed(2)),
    lon: Number(pos.coords.longitude.toFixed(2)),
    accuracy: Math.round(pos.coords.accuracy), // ± метров
  };
}
