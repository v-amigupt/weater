// ============================================================
// 🔑 Replace with your OpenWeatherMap API key
//    Get one free at: https://openweathermap.org/api
// ============================================================
const API_KEY = "YOUR_API_KEY_HERE";

// Set default date to today
document.addEventListener("DOMContentLoaded", () => {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("date").value = today;
});

async function getWeather() {
    const city = document.getElementById("city").value.trim();
    const date = document.getElementById("date").value;
    const time = document.getElementById("time").value;
    const errorEl = document.getElementById("error");
    const resultEl = document.getElementById("result");

    errorEl.classList.add("hidden");
    resultEl.classList.add("hidden");

    if (!city) {
        showError("Please enter a city name.");
        return;
    }

    if (!date) {
        showError("Please select a date.");
        return;
    }

    if (API_KEY === "YOUR_API_KEY_HERE") {
        showError("Please add your OpenWeatherMap API key in app.js");
        return;
    }

    const targetTimestamp = Math.floor(new Date(`${date}T${time || "12:00"}`).getTime() / 1000);
    const now = Math.floor(Date.now() / 1000);
    const diffHours = (targetTimestamp - now) / 3600;

    try {
        let weatherData;

        if (diffHours >= -3 && diffHours <= 3) {
            // Current weather
            weatherData = await fetchCurrentWeather(city);
        } else if (diffHours > 3 && diffHours <= 120) {
            // Forecast up to 5 days ahead
            weatherData = await fetchForecastWeather(city, targetTimestamp);
        } else {
            showError("Free API supports weather for today and up to 5 days ahead. Please choose a date within that range.");
            return;
        }

        displayWeather(weatherData, city, date, time);
    } catch (err) {
        showError(err.message || "Failed to fetch weather data. Please try again.");
    }
}

async function fetchCurrentWeather(city) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url);

    if (!res.ok) {
        if (res.status === 404) throw new Error("City not found. Please check the name.");
        if (res.status === 401) throw new Error("Invalid API key. Check your key in app.js.");
        throw new Error("Failed to fetch weather data.");
    }

    const data = await res.json();
    return {
        temp: Math.round(data.main.temp),
        feelsLike: Math.round(data.main.feels_like),
        humidity: data.main.humidity,
        wind: data.wind.speed,
        visibility: data.visibility,
        description: data.weather[0].description,
        icon: data.weather[0].icon,
    };
}

async function fetchForecastWeather(city, targetTimestamp) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url);

    if (!res.ok) {
        if (res.status === 404) throw new Error("City not found. Please check the name.");
        if (res.status === 401) throw new Error("Invalid API key. Check your key in app.js.");
        throw new Error("Failed to fetch forecast data.");
    }

    const data = await res.json();

    // Find the closest forecast entry to the target time
    let closest = data.list[0];
    let minDiff = Math.abs(data.list[0].dt - targetTimestamp);

    for (const entry of data.list) {
        const diff = Math.abs(entry.dt - targetTimestamp);
        if (diff < minDiff) {
            minDiff = diff;
            closest = entry;
        }
    }

    return {
        temp: Math.round(closest.main.temp),
        feelsLike: Math.round(closest.main.feels_like),
        humidity: closest.main.humidity,
        wind: closest.wind.speed,
        visibility: closest.visibility || 10000,
        description: closest.weather[0].description,
        icon: closest.weather[0].icon,
    };
}

function displayWeather(data, city, date, time) {
    document.getElementById("city-name").textContent = city;
    document.getElementById("date-time").textContent = formatDateTime(date, time);
    document.getElementById("temperature").textContent = `${data.temp}°C`;
    document.getElementById("description").textContent = data.description;
    document.getElementById("humidity").textContent = `${data.humidity}%`;
    document.getElementById("wind").textContent = `${data.wind} m/s`;
    document.getElementById("feels-like").textContent = `${data.feelsLike}°C`;
    document.getElementById("visibility").textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    document.getElementById("weather-icon").src = `https://openweathermap.org/img/wn/${data.icon}@2x.png`;

    document.getElementById("result").classList.remove("hidden");
}

function formatDateTime(date, time) {
    const d = new Date(`${date}T${time || "12:00"}`);
    return d.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    }) + ` at ${d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;
}

function showError(message) {
    const errorEl = document.getElementById("error");
    errorEl.textContent = message;
    errorEl.classList.remove("hidden");
}
