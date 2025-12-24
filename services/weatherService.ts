
import { WeatherData } from '../types';

const API_KEY = "062d92a2646152d39eb7845a608226cb";

export const getLocalWeather = async (): Promise<string> => {
  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
    });
    const { latitude, longitude } = pos.coords;
    const data = await fetchRawWeatherByCoords(latitude, longitude);
    return formatWeatherMarkdown(data);
  } catch (e) {
    return await getWeatherMarkdown("Hà Nội");
  }
};

const fetchRawWeatherByCoords = async (lat: number, lon: number): Promise<any> => {
  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&lang=vi&appid=${API_KEY}`
  );
  if (!response.ok) throw new Error("Weather API error");
  return await response.json();
};

export const getWeatherMarkdown = async (city: string): Promise<string> => {
  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&lang=vi&appid=${API_KEY}`
  );
  if (!response.ok) throw new Error("City not found");
  const data = await response.json();
  return formatWeatherMarkdown(data);
};

export const fetchWeatherData = async (city: string): Promise<WeatherData> => {
  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&lang=vi&appid=${API_KEY}`
  );
  if (!response.ok) throw new Error("Không tìm thấy thành phố này.");
  const data = await response.json();
  return {
    city: data.name,
    temp: Math.round(data.main.temp),
    description: data.weather[0].description,
    humidity: data.main.humidity,
    windSpeed: data.wind.speed,
    icon: data.weather[0].icon,
    feelsLike: Math.round(data.main.feels_like)
  };
};

const formatWeatherMarkdown = (data: any) => {
  const { name, main, weather, wind } = data;
  return `### 🌤️ Thời tiết tại **${name}**
*   **Trạng thái:** ${weather[0].description}
*   **Nhiệt độ:** ${Math.round(main.temp)}°C
*   **Độ ẩm:** ${main.humidity}%
*   **Tốc độ gió:** ${wind.speed} m/s`;
};
