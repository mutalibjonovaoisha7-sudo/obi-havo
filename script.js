const API = "https://api.open-meteo.com/v1/forecast";
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";

const $ = (id) => document.getElementById(id);
let isCelsius = true;
let latestWeather = null;
let latestPlace = null;

const weatherCodes = {
  0: ["Ochiq osmon", "☀️"], 1: ["Asosan ochiq", "🌤️"], 2: ["Qisman bulutli", "⛅"],
  3: ["Bulutli", "☁️"], 45: ["Tuman", "🌫️"], 48: ["Qirovli tuman", "🌫️"],
  51: ["Yengil shivalama", "🌦️"], 53: ["Shivalama", "🌦️"], 55: ["Kuchli shivalama", "🌧️"],
  56: ["Muzli shivalama", "🌧️"], 57: ["Kuchli muzli shivalama", "🌧️"],
  61: ["Yengil yomg'ir", "🌧️"], 63: ["Yomg'ir", "🌧️"], 65: ["Kuchli yomg'ir", "🌧️"],
  66: ["Muzli yomg'ir", "🌧️"], 67: ["Kuchli muzli yomg'ir", "🌧️"],
  71: ["Yengil qor", "🌨️"], 73: ["Qor", "❄️"], 75: ["Kuchli qor", "❄️"],
  77: ["Qor donalari", "🌨️"], 80: ["Yomg'ir yog'ishi", "🌦️"], 81: ["Jala", "🌧️"],
  82: ["Kuchli jala", "⛈️"], 85: ["Qor yog'ishi", "🌨️"], 86: ["Kuchli qor", "❄️"],
  95: ["Momaqaldiroq", "⛈️"], 96: ["Do'l bilan momaqaldiroq", "⛈️"], 99: ["Kuchli momaqaldiroq", "⛈️"]
};

function weatherInfo(code) {
  return weatherCodes[code] || ["Noma'lum ob-havo", "🌤️"];
}
function toFahrenheit(c) { return (c * 9 / 5) + 32; }
function displayTemp(value) {
  const n = isCelsius ? value : toFahrenheit(value);
  return `${Math.round(n)}°`;
}
function formatTime(value) {
  if (!value) return "--:--";
  return value.slice(11, 16);
}
function formatDate(dateString, options = { weekday: "short", day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("uz-UZ", options).format(new Date(`${dateString}T12:00:00`));
}
function setMessage(text, error = false) {
  $("message").textContent = text;
  $("message").classList.toggle("error", error);
}
function getTip(code, temp, wind) {
  if ([61,63,65,80,81,82,95,96,99].includes(code)) return "Yomg'ir yoki yog'ingarchilik kutilmoqda. Soyabon olishni unutmang.";
  if ([71,73,75,77,85,86].includes(code)) return "Havo sovuq bo'lishi mumkin. Issiqroq kiyinishni tavsiya qilamiz.";
  if (temp >= 30) return "Havo issiq. Suv ichib turish va quyoshdan himoyalanish foydali.";
  if (wind >= 30) return "Shamol ancha kuchli. Tashqarida ehtiyotkor bo'ling.";
  if (temp <= 5) return "Havo salqin. Ko'chaga chiqishda issiq kiyim tanlang.";
  return "Ob-havo sayr va kundalik rejalar uchun qulay ko'rinadi!";
}

function renderWeather(data, place) {
  latestWeather = data;
  latestPlace = place;
  const c = data.current;
  const info = weatherInfo(c.weather_code);
  $("cityName").textContent = [place.name, place.country].filter(Boolean).join(", ");
  $("currentDate").textContent = new Intl.DateTimeFormat("uz-UZ", {
    weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"
  }).format(new Date(c.time));
  $("temperature").textContent = Math.round(isCelsius ? c.temperature_2m : toFahrenheit(c.temperature_2m));
  $("degree").textContent = isCelsius ? "°C" : "°F";
  $("condition").textContent = info[0];
  $("weatherArt").textContent = info[1];
  $("feelsLike").textContent = displayTemp(c.apparent_temperature);
  $("humidity").textContent = `${c.relative_humidity_2m}%`;
  $("wind").textContent = `${Math.round(c.wind_speed_10m)} km/soat`;
  $("pressure").textContent = `${Math.round(c.surface_pressure)} hPa`;
  $("cloud").textContent = `${c.cloud_cover}%`;
  $("sunrise").textContent = formatTime(data.daily.sunrise[0]);
  $("sunset").textContent = formatTime(data.daily.sunset[0]);

  const rise = new Date(data.daily.sunrise[0]);
  const set = new Date(data.daily.sunset[0]);
  const hours = Math.floor((set - rise) / 3600000);
  const minutes = Math.floor(((set - rise) / 60000) % 60);
  $("dayLength").textContent = `Yorug' vaqt: ${hours} soat ${minutes} daqiqa`;
  const now = new Date(c.time);
  const progress = Math.max(0, Math.min(100, ((now - rise) / (set - rise)) * 100));
  $("sunProgress").style.width = `${progress}%`;
  $("weatherTip").textContent = getTip(c.weather_code, c.temperature_2m, c.wind_speed_10m);
  renderForecast(data.daily);
}

function renderForecast(daily) {
  const grid = $("forecastGrid");
  grid.innerHTML = "";
  daily.time.slice(1, 6).forEach((date, index) => {
    const i = index + 1;
    const info = weatherInfo(daily.weather_code[i]);
    const card = document.createElement("article");
    card.className = "forecast-card";
    const day = document.createElement("div");
    day.className = "forecast-day";
    day.textContent = formatDate(date, { weekday: "long" });
    const dateEl = document.createElement("div");
    dateEl.className = "forecast-date";
    dateEl.textContent = formatDate(date);
    const icon = document.createElement("div");
    icon.className = "forecast-icon";
    icon.textContent = info[1];
    const condition = document.createElement("div");
    condition.className = "forecast-condition";
    condition.textContent = info[0];
    const temps = document.createElement("div");
    temps.className = "forecast-temps";
    const max = document.createElement("span");
    max.textContent = displayTemp(daily.temperature_2m_max[i]);
    const min = document.createElement("span");
    min.textContent = displayTemp(daily.temperature_2m_min[i]);
    temps.append(max, min);
    card.append(day, dateEl, icon, condition, temps);
    grid.append(card);
  });
}

async function loadWeather(latitude, longitude, place) {
  setMessage("Ob-havo ma'lumotlari yuklanmoqda...");
  $("searchBtn").disabled = true;
  try {
    const params = new URLSearchParams({
      latitude, longitude,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,surface_pressure,cloud_cover",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
      timezone: "auto", forecast_days: "6"
    });
    const response = await fetch(`${API}?${params}`);
    if (!response.ok) throw new Error("Ob-havo xizmatidan javob kelmadi.");
    const data = await response.json();
    renderWeather(data, place);
    setMessage("Ma'lumotlar muvaffaqiyatli yangilandi.");
  } catch (error) {
    setMessage("Ma'lumotlarni yuklab bo'lmadi. Internet aloqasini tekshirib, qayta urinib ko'ring.", true);
    console.error(error);
  } finally {
    $("searchBtn").disabled = false;
  }
}

async function searchCity() {
  const query = $("cityInput").value.trim();
  if (!query) {
    setMessage("Iltimos, shahar nomini kiriting.", true);
    $("cityInput").focus();
    return;
  }
  setMessage("Shahar qidirilmoqda...");
  try {
    const response = await fetch(`${GEO_API}?name=${encodeURIComponent(query)}&count=1&language=uz&format=json`);
    if (!response.ok) throw new Error("Qidiruv xizmati bilan bog'lanib bo'lmadi.");
    const result = await response.json();
    if (!result.results || result.results.length === 0) {
      setMessage("Bu shahar topilmadi. Nomini tekshirib qayta kiriting.", true);
      return;
    }
    const place = result.results[0];
    await loadWeather(place.latitude, place.longitude, {
      name: place.name, country: place.country || ""
    });
  } catch (error) {
    setMessage("Qidiruvda xatolik yuz berdi. Internetni tekshiring.", true);
    console.error(error);
  }
}

function useMyLocation() {
  if (!navigator.geolocation) {
    setMessage("Brauzeringiz joylashuvni aniqlashni qo'llab-quvvatlamaydi.", true);
    return;
  }
  setMessage("Joylashuvingiz aniqlanmoqda...");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      loadWeather(latitude, longitude, { name: "Sizning joylashuvingiz", country: "" });
    },
    () => setMessage("Joylashuvga ruxsat berilmadi. Brauzer sozlamalarini tekshiring.", true),
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

$("searchBtn").addEventListener("click", searchCity);
$("cityInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") searchCity();
});
$("locationBtn").addEventListener("click", useMyLocation);
$("unitBtn").addEventListener("click", () => {
  isCelsius = !isCelsius;
  $("unitBtn").textContent = isCelsius ? "°C" : "°F";
  if (latestWeather && latestPlace) renderWeather(latestWeather, latestPlace);
});
$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  $("themeBtn").textContent = document.body.classList.contains("dark") ? "☀" : "☾";
});
$("year").textContent = new Date().getFullYear();

// Boshlang'ich shahar: Toshkent
loadWeather(41.2995, 69.2401, { name: "Toshkent", country: "O‘zbekiston" });
