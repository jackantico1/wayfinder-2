import type { WeatherForecast, WeatherProvider, WeatherSearchParams } from "@wayfinder/shared";

const CONDITIONS = ["Sunny", "Partly Cloudy", "Clear", "Light Rain", "Overcast"];

export class MockWeatherProvider implements WeatherProvider {
  async forecast(params: WeatherSearchParams): Promise<WeatherForecast[]> {
    const seed = hashSeed(params.destination + params.startDate);
    const start = new Date(params.startDate);
    return Array.from({ length: params.days }, (_, i) => {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      const base = 55 + ((seed + i * 7) % 35);
      return {
        date: date.toISOString().slice(0, 10),
        highF: base + 8,
        lowF: base - 10,
        condition: CONDITIONS[(seed + i) % CONDITIONS.length],
      };
    });
  }
}

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function createWeatherProvider(): WeatherProvider {
  return new MockWeatherProvider();
}
