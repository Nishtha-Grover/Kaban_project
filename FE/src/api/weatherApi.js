import { publicHttp } from './http.js';

function weatherDescription(code) {
  if (code === 0) return 'Clear sky';
  if ([1, 2, 3].includes(code)) return 'Partly cloudy';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'Rainy';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snowy';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Mixed conditions';
}

export function weatherSuggestion(code) {
  if (code === 0) return 'Take a 5-minute walk after your sprint.';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'Perfect weather for deep work.';
  if ([95, 96, 99].includes(code)) return 'Save your work and stay cozy.';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Warm drink + one focused sprint.';
  return 'Settle in and tackle one priority task.';
}

export function getWeatherLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (error) =>
        reject(
          new Error(
            {
              1: 'Location permission was denied. Allow location access to use local weather.',
              2: 'Your location is unavailable. Please try again.',
              3: 'Finding your location timed out. Please try again.',
            }[error.code] || 'Could not find your location. Please retry.'
          )
        ),
      { timeout: 10000, maximumAge: 300000, enableHighAccuracy: false }
    );
  });
}

export async function fetchWeatherByLocation(latitude, longitude) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error('Your location is invalid. Please try again.');
  }
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    latitude
  )}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,weather_code&timezone=auto`;
  const { data } = await publicHttp.get(url, { label: 'Weather service' });
  const current = data?.current;
  if (!Number.isFinite(current?.temperature_2m) || !Number.isInteger(current?.weather_code)) {
    throw new Error('The weather service returned incomplete data. Please retry.');
  }
  return {
    temperature: Math.round(current.temperature_2m),
    code: current.weather_code,
    description: weatherDescription(current.weather_code),
    suggestion: weatherSuggestion(current.weather_code),
  };
}
