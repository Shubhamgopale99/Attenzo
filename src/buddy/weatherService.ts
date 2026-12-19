import type { WeatherData, WeatherMode } from './types';

// Fallback coordinates: Pune, India
const PUNE_LAT = 18.5204;
const PUNE_LON = 73.8567;

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    weather_code?: number;
  };
}

export function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code >= 1 && code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair';
}

export function isRainyWeatherCode(code: number, precipitationMm: number): boolean {
  if (precipitationMm > 0.05) return true;
  return (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  );
}

export function resolveWeatherModeFromMetrics(
  temperatureC: number,
  weatherCode: number,
  precipitationMm: number,
): WeatherMode {
  if (isRainyWeatherCode(weatherCode, precipitationMm)) return 'rainy';
  if (temperatureC > 30) return 'summer';
  if (temperatureC < 18) return 'winter';
  return 'clear';
}

function getBrowserCoords(): Promise<{ lat: number; lon: number; isFallback: boolean }> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ lat: PUNE_LAT, lon: PUNE_LON, isFallback: true });
      return;
    }

    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ lat: PUNE_LAT, lon: PUNE_LON, isFallback: true });
      }
    }, 3500);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            isFallback: false,
          });
        }
      },
      () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve({ lat: PUNE_LAT, lon: PUNE_LON, isFallback: true });
        }
      },
      { enableHighAccuracy: false, timeout: 3000, maximumAge: 600_000 },
    );
  });
}

export async function fetchLocalWeather(): Promise<WeatherData> {
  const { lat, lon, isFallback } = await getBrowserCoords();
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,precipitation,weather_code&timezone=auto`;

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenMeteoResponse;
    const temp = typeof data.current?.temperature_2m === 'number' ? data.current.temperature_2m : 27;
    const precip = typeof data.current?.precipitation === 'number' ? data.current.precipitation : 0;
    const code = typeof data.current?.weather_code === 'number' ? data.current.weather_code : 0;

    return {
      temperatureC: Math.round(temp * 10) / 10,
      weatherCode: code,
      precipitationMm: precip,
      locationLabel: isFallback ? 'Pune, IN' : 'Local',
      mode: resolveWeatherModeFromMetrics(temp, code, precip),
      conditionText: describeWeatherCode(code),
      isFallback,
      fetchedAt: Date.now(),
    };
  } catch {
    return {
      temperatureC: 27,
      weatherCode: 1,
      precipitationMm: 0,
      locationLabel: 'Pune, IN',
      mode: 'clear',
      conditionText: 'Partly Cloudy',
      isFallback: true,
      fetchedAt: Date.now(),
    };
  }
}
