// ───────────────────────────────────────────────────────────────
// WeathARRR ☠️
// Vanilla JS + Tailwind + OpenWeatherMap + City/State Support
// ───────────────────────────────────────────────────────────────

const API_KEY = "8bec9f9e77ea8fdd7cabc5b8be301438"; // <-- Paste yours here
const BASE_URL = "https://api.openweathermap.org/data/2.5";
const COUNTRY_CODE = "US"; // Default country for state support

const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const stateInput = document.getElementById("state-input");
const statusEl = document.getElementById("status");
const currentEl = document.getElementById("current-weather");
const forecastSection = document.getElementById("forecast");
const forecastGrid = document.getElementById("forecast-grid");

// UI helpers
const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");
const setStatus = (msg, type = "info") => {
  statusEl.textContent = msg;
  statusEl.className =
    "mt-4 text-sm rounded-md px-3 py-2 " +
    (type === "error"
      ? "bg-red-500/20 text-red-300 border border-red-500/40"
      : type === "success"
      ? "bg-green-500/20 text-green-300 border border-green-500/40"
      : "bg-pirate-700/50 text-gray-200 border border-pirate-600");
  show(statusEl);
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const city = cityInput.value.trim();
  const state = stateInput.value;

  if (!city || !state) {
    setStatus("Ye must enter a city and choose a state!", "error");
    return;
  }

  const query = `${city},${state},${COUNTRY_CODE}`;
  setStatus(`Hoisting the sails... fetching weather for ${query}`, "info");

  try {
    // Fetch current conditions
    const current = await fetchJSON(
      `${BASE_URL}/weather?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=imperial`
    );
    renderCurrent(current);

    // Fetch 5-day forecast
    const forecast = await fetchJSON(
      `${BASE_URL}/forecast?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=imperial`
    );
    const byDay = rollupForecastByDay(forecast.list);
    renderForecast(byDay);

    setStatus("All clear, captain. Forecast secured. ☠️", "success");
  } catch (err) {
    console.error(err);
    setStatus(err.message || "Blimey! Something went wrong.", "error");
    hide(currentEl);
    hide(forecastSection);
  }
});

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

function renderCurrent(data) {
  const {
    name,
    sys: { country },
    main: { temp, feels_like, humidity },
    weather,
    wind: { speed },
  } = data;

  const description = weather?.[0]?.description ?? "N/A";
  const icon = weather?.[0]?.icon;

  currentEl.innerHTML = `
    <h2 class="text-2xl font-bold mb-4">Current Conditions in ${name}, ${country}</h2>
    <div class="flex items-center gap-6">
      <div class="flex items-center gap-4">
        ${
          icon
            ? `<img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${description}" class="w-20 h-20" />`
            : ""
        }
        <div>
          <p class="text-4xl font-extrabold">${Math.round(temp)}°F</p>
          <p class="text-sm text-gray-300 capitalize">${description}</p>
        </div>
      </div>
      <div class="ml-auto text-sm space-y-1 text-gray-300">
        <p>Feels like: <span class="text-gray-100">${Math.round(feels_like)}°F</span></p>
        <p>Humidity: <span class="text-gray-100">${humidity}%</span></p>
        <p>Wind: <span class="text-gray-100">${Math.round(speed)} mph</span></p>
      </div>
    </div>
  `;
  show(currentEl);
}

function rollupForecastByDay(list) {
  const map = new Map();

  list.forEach((entry) => {
    const dt = entry.dt * 1000;
    const dateStr = new Date(dt).toISOString().split("T")[0];
    const temp = entry.main.temp;
    const icon = entry.weather?.[0]?.icon;
    const description = entry.weather?.[0]?.description ?? "";

    if (!map.has(dateStr)) {
      map.set(dateStr, {
        dateStr,
        min: temp,
        max: temp,
        icon,
        description,
      });
    } else {
      const d = map.get(dateStr);
      d.min = Math.min(d.min, temp);
      d.max = Math.max(d.max, temp);
    }
  });

  return Array.from(map.values()).slice(0, 5);
}

function renderForecast(days) {
  forecastGrid.innerHTML = days
    .map((d) => {
      const dayLabel = formatDateLabel(d.dateStr);
      return `
        <div class="bg-pirate-800/60 rounded-lg p-4 shadow border border-pirate-700">
          <h3 class="font-semibold mb-2">${dayLabel}</h3>
          ${
            d.icon
              ? `<img src="https://openweathermap.org/img/wn/${d.icon}.png" class="w-12 h-12" alt="${d.description}" />`
              : ""
          }
          <p class="text-gray-300 text-sm capitalize mb-1">${d.description}</p>
          <p class="text-lg font-bold">${Math.round(d.max)}° / ${Math.round(d.min)}°F</p>
        </div>
      `;
    })
    .join("");

  show(forecastSection);
}

function formatDateLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
