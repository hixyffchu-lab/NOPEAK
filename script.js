
console.log("NOPEAK запущен!");

// Создание карты Алматы
const map = L.map("map-container").setView([43.15, 77.05], 11);

// Подключение карты OpenStreetMap
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19
}).addTo(map);


// Горные локации
const locations = [
  {
    name: "Медеу",
    coords: [43.1579, 77.0586],
    description: "Высокогорный спортивный комплекс и популярное место отдыха.",
    difficulty: "Лёгкий",
    altitude: "1691 м",
    distance: "2 км",
    time: "1 час"
  },
  {
    name: "Шымбулак",
    coords: [43.12, 77.08],
    description: "Горнолыжный курорт в живописной местности Заилийского Алатау.",
    difficulty: "Средний",
    altitude: "2260 м",
    distance: "5 км",
    time: "2–3 часа"
  },
  {
    name: "Большое Алматинское озеро",
    coords: [43.05, 76.985],
    description: "Живописное высокогорное озеро недалеко от Алматы.",
    difficulty: "Сложный",
    altitude: "2511 м",
    distance: "8 км",
    time: "4–5 часов"
  },
  {
    name: "Кок-Жайляу",
    coords: [43.1422, 77.0041],
    description: "Живописное горное плато с альпийскими лугами и панорамными видами на горы Заилийского Алатау.",
    difficulty: "Средний",
    altitude: "2300 м",
    distance: "14,6 км",
    time: "5–6 часов"
  },
  {
    name: "Бутаковский водопад",
    coords: [43.1723139, 77.1140472],
    description: "Живописный водопад в Бутаковском ущелье, окружённый горными склонами и хвойным лесом.",
    difficulty: "Средний",
    altitude: "2159 м",
    distance: "2,1 км",
    time: "2–3 часа"
  }
];

// Добавление отметок на карту

const markers = {};


const locationImages = {
  "Медеу": "https://commons.wikimedia.org/w/index.php?title=Special:Redirect/file/Medeu%20Skating%20Rink%20in%20Almaty%20Kazakhstan.jpg&width=500",
  "Шымбулак": "https://commons.wikimedia.org/wiki/Special:FilePath/Shymbulak%2C%20Medeu%20District.jpg",
  "Большое Алматинское озеро": "https://commons.wikimedia.org/wiki/Special:FilePath/Big%20Almaty%20lake.jpg",
  "Кок-Жайляу": "https://commons.wikimedia.org/wiki/Special:FilePath/Kok%20zhailau.jpg",
  "Бутаковский водопад": "https://commons.wikimedia.org/wiki/Special:FilePath/%D0%91%D1%83%D1%82%D0%B0%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B8%D0%B9%20%D0%B2%D0%BE%D0%B4%D0%BE%D0%BF%D0%B0%D0%B4%2011.jpg"
};

locations.forEach(location => {
  const image = locationImages[location.name];

  const marker = L.marker(location.coords)
    .addTo(map)
    .bindPopup(`
      <div class="location-popup">
        <img
  src="${image}"
  alt="${location.name}"
  style="display:block;width:100%;max-width:280px;height:160px;object-fit:cover;border-radius:10px;margin-bottom:12px;"
  onerror="this.insertAdjacentHTML('afterend', '<p>Фотография не загрузилась</p>'); this.remove();"
>
        <h3>${location.name}</h3>
        <p>${location.description}</p>
        <p><strong>Сложность:</strong> ${location.difficulty}</p>
        <p><strong>Высота:</strong> ${location.altitude}</p>
        <p><strong>Расстояние:</strong> ${location.distance}</p>
        <p><strong>Время:</strong> ${location.time}</p>
      </div>
    `);

  markers[location.name] = marker;
});


// Связываем карточки с отметками на карте
document.querySelectorAll(".route-card").forEach((card, index) => {
  card.style.cursor = "pointer";

  card.addEventListener("click", () => {
    const location = locations[index];

    document.querySelector("#map").scrollIntoView({
      behavior: "smooth"
    });

    map.flyTo(location.coords, 14, {
      duration: 1.2
    });

    markers[location.name].openPopup();
    updateEquipment(location);
  });
});


console.log("Карта NOPEAK загружена!");

async function loadWeather() {
  const temp = document.getElementById("weather-temp");
  const description = document.getElementById("weather-description");
  const weatherAlert = document.getElementById("weather-alert");

  try {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=43.2389&longitude=76.945&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=Asia%2FAlmaty"
    );

    if (!response.ok) {
      throw new Error("Ошибка получения погоды");
    }

    const data = await response.json();
    const current = data.current;
    const alerts = [];
    let riskStatus = document.getElementById("risk-status");
let riskDescription = document.getElementById("risk-description");

let riskLevel = "low";
let riskMessages = [];

let alertLevel = "";

if (current.wind_speed_10m >= 60) {
  alerts.push("Очень сильный ветер! Возможны опасные условия.");
  alertLevel = "danger";
} else if (current.wind_speed_10m >= 40) {
  alerts.push("Сильный ветер. Будь осторожен в горах.");
  alertLevel = "warning";
}

if ([65, 75, 82, 95].includes(current.weather_code)) {
  alerts.push("Опасные погодные условия: сильные осадки или гроза.");
  alertLevel = "danger";
} else if ([61, 63, 71, 73, 80, 81].includes(current.weather_code)) {
  alerts.push("Осадки в районе Алматы. Учитывай состояние троп.");
  if (alertLevel !== "danger") alertLevel = "warning";
}

if (current.temperature_2m <= -15) {
  alerts.push("Очень низкая температура. Не забывай о тёплой одежде.");
  alertLevel = "danger";
}
// Оценка погодного риска
if (current.wind_speed_10m >= 60) {
  riskLevel = "high";
  riskMessages.push("Очень сильный ветер");
} else if (current.wind_speed_10m >= 40) {
  riskLevel = "medium";
  riskMessages.push("Сильный ветер");
}

if ([65, 75, 82, 95].includes(current.weather_code)) {
  riskLevel = "high";
  riskMessages.push("Сильные осадки или гроза");
} else if ([61, 63, 71, 73, 80, 81].includes(current.weather_code)) {
  if (riskLevel !== "high") riskLevel = "medium";
  riskMessages.push("Дождь или снег");
}

if (current.temperature_2m <= -15) {
  riskLevel = "high";
  riskMessages.push("Очень низкая температура");
} else if (current.temperature_2m <= 0) {
  if (riskLevel !== "high") riskLevel = "medium";
  riskMessages.push("Температура около нуля или ниже");
}

const riskSettings = {
  low: {
    title: "Низкий риск",
    description: "По текущим погодным данным опасных условий не обнаружено."
  },
  medium: {
    title: "Средний риск",
    description: "Будь осторожна. " + riskMessages.join(", ") + "."
  },
  high: {
    title: "Высокий риск",
    description: "Обнаружены потенциально опасные условия: " + riskMessages.join(", ") + ". Поход лучше отложить."
  }
};

riskStatus.textContent = riskSettings[riskLevel].title;
riskDescription.textContent = riskSettings[riskLevel].description;

riskStatus.className = "risk-" + riskLevel;
if (alerts.length === 0) {
  weatherAlert.textContent = "✓ Опасных погодных условий по текущим данным не обнаружено.";
  weatherAlert.className = "weather-alert";
} else {
  weatherAlert.textContent = "⚠ " + alerts.join(" ");
  weatherAlert.className = "weather-alert " + alertLevel;
}

    const weatherNames = {
      0: "Ясно",
      1: "Преимущественно ясно",
      2: "Переменная облачность",
      3: "Пасмурно",
      45: "Туман",
      48: "Изморозь",
      51: "Лёгкая морось",
      53: "Морось",
      55: "Сильная морось",
      61: "Небольшой дождь",
      63: "Дождь",
      65: "Сильный дождь",
      71: "Небольшой снег",
      73: "Снег",
      75: "Сильный снег",
      80: "Ливень",
      81: "Сильный ливень",
      82: "Очень сильный ливень",
      95: "Гроза"
    };

    temp.textContent = `${Math.round(current.temperature_2m)}°C`;

    description.textContent =
      weatherNames[current.weather_code] || "Погодные условия";

    document.getElementById("weather-wind").textContent =
      `${current.wind_speed_10m} км/ч`;

    document.getElementById("weather-humidity").textContent =
      `${current.relative_humidity_2m}%`;

  } catch (error) {
    temp.textContent = "Нет данных";
    description.textContent = "Не удалось загрузить погоду";
    console.error(error);
  }
}

loadWeather();

let trailsLayer = null;
let trailsVisible = false;

const trailsButton = document.getElementById("trails-button");
const trailsStatus = document.getElementById("trails-status");

trailsButton.addEventListener("click", async () => {

  // Если тропы уже загружены — переключаем их отображение
  if (trailsLayer) {
    if (trailsVisible) {
      map.removeLayer(trailsLayer);
      trailsVisible = false;
      trailsButton.textContent = "Показать горные тропы";
    } else {
      trailsLayer.addTo(map);
      trailsVisible = true;
      trailsButton.textContent = "Скрыть горные тропы";
    }
    return;
  }

  trailsButton.disabled = true;
  trailsStatus.textContent = "Загружаем геоданные...";

  try {
    const query = `
      [out:json][timeout:25];
      (
        way["highway"~"^(path|track|footway)$"]
        (43.00,76.85,43.23,77.20);
      );
      out geom;
    `;

    const url =
      "https://overpass-api.de/api/interpreter?data=" +
      encodeURIComponent(query);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Сервер геоданных недоступен");
    }

    const data = await response.json();

    const lines = data.elements
      .filter(element =>
        element.type === "way" &&
        element.geometry &&
        element.geometry.length > 1
      )
      .map(element =>
        element.geometry.map(point => [
          point.lat,
          point.lon
        ])
      );

    if (lines.length === 0) {
      throw new Error("Тропы не найдены");
    }

    trailsLayer = L.layerGroup(
      lines.map(line =>
        L.polyline(line, {
          color: "#a8c78c",
          weight: 3,
          opacity: 0.85
        })
      )
    );

    trailsLayer.addTo(map);
    trailsVisible = true;

    trailsButton.textContent = "Скрыть горные тропы";

    trailsStatus.textContent =
      `Загружено участков троп: ${lines.length}`;

  } catch (error) {
    console.error(error);

    trailsStatus.textContent =
      "Не удалось загрузить тропы. Попробуй позже.";

  } finally {
    trailsButton.disabled = false;
  }
});

const elevationResult = document.getElementById("elevation-result");

// Получение высоты выбранной точки
map.on("click", async function(event) {
  const lat = event.latlng.lat;
  const lon = event.latlng.lng;

  elevationResult.textContent = "Определяем высоту...";

  try {
    const url =
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Ошибка получения высоты");
    }

    const data = await response.json();
    const elevation = data.elevation[0];

    elevationResult.textContent =
      `Высота: ${Math.round(elevation)} м над уровнем моря`;

  } catch (error) {
    console.error(error);
    elevationResult.textContent =
      "Не удалось получить данные о высоте";
  }
});
let slopePoints = [];
let slopeMarkers = [];
let slopeLine = null;

const slopeResult = document.getElementById("slope-result");
const slopeReset = document.getElementById("slope-reset");

map.on("click", async function(event) {
  if (slopePoints.length >= 2) return;

  const point = event.latlng;
  slopePoints.push(point);

  const marker = L.marker(point)
    .addTo(map)
    .bindPopup(`Точка ${slopePoints.length}`)
    .openPopup();

  slopeMarkers.push(marker);

  if (slopePoints.length === 1) {
    slopeResult.textContent = "Первая точка выбрана. Выбери вторую.";
  }

  if (slopePoints.length === 2) {
    slopeResult.textContent = "Рассчитываем уклон...";

    try {
      const elevations = await Promise.all(
        slopePoints.map(async point => {
          const url = `https://api.open-meteo.com/v1/elevation?latitude=${point.lat}&longitude=${point.lng}`;
          const response = await fetch(url);

          if (!response.ok) {
            throw new Error("Ошибка получения высоты");
          }

          const data = await response.json();
          return data.elevation[0];
        })
      );

      const [first, second] = slopePoints;

      const toRadians = value => value * Math.PI / 180;

      const earthRadius = 6371000;
      const dLat = toRadians(second.lat - first.lat);
      const dLon = toRadians(second.lng - first.lng);

      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(first.lat)) *
        Math.cos(toRadians(second.lat)) *
        Math.sin(dLon / 2) ** 2;

      const distance = earthRadius * 2 *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      const heightDifference = elevations[1] - elevations[0];
      const slope = distance > 0
        ? Math.abs(heightDifference) / distance * 100
        : 0;

      slopeLine = L.polyline(slopePoints, {
        color: "#e5b96b",
        weight: 4
      }).addTo(map);

      slopeResult.innerHTML = `
        Расстояние: ${Math.round(distance)} м<br>
        Перепад высоты: ${Math.round(heightDifference)} м<br>
        Средний уклон: ${slope.toFixed(1)}%
      `;

    } catch (error) {
      console.error(error);
      slopeResult.textContent = "Не удалось рассчитать уклон. Попробуй ещё раз.";
    }
  }
});

slopeReset.addEventListener("click", function() {
  slopePoints = [];

  slopeMarkers.forEach(marker => map.removeLayer(marker));
  slopeMarkers = [];

  if (slopeLine) {
    map.removeLayer(slopeLine);
    slopeLine = null;
  }

  slopeResult.textContent = "Ожидаем выбор двух точек";
});const searchInput = document.getElementById("location-search");
const searchButton = document.getElementById("search-button");
const searchStatus = document.getElementById("search-status");

function searchLocation() {
  const query = searchInput.value.trim().toLowerCase();

  if (!query) {
    searchStatus.textContent = "Введи название места.";
    return;
  }

  const location = locations.find(item =>
    item.name.toLowerCase().includes(query)
  );

  if (!location) {
    searchStatus.textContent = "Место не найдено. Попробуй другое название.";
    return;
  }

  map.flyTo(location.coords, 14, { duration: 1.2 });
  markers[location.name].openPopup();
  updateEquipment(location);

  searchStatus.textContent = `Найдено: ${location.name}`;
}

searchButton.addEventListener("click", searchLocation);

searchInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    searchLocation();
  }
});let favorites = JSON.parse(localStorage.getItem("nopeak-favorites")) || [];

const favoritesList = document.getElementById("favorites-list");

function renderFavorites() {
  if (favorites.length === 0) {
    favoritesList.textContent = "Пока нет избранных мест";
    return;
  }

  favoritesList.innerHTML = "";

  favorites.forEach(name => {
    const item = document.createElement("div");
    item.className = "favorite-item";

    const title = document.createElement("span");
    title.textContent = name;
    title.style.cursor = "pointer";

    title.addEventListener("click", () => {
      const location = locations.find(place => place.name === name);
      map.flyTo(location.coords, 14);
      markers[name].openPopup();
    });

    const removeButton = document.createElement("button");
    removeButton.textContent = "✕";
    removeButton.addEventListener("click", () => {
      favorites = favorites.filter(place => place !== name);
      localStorage.setItem("nopeak-favorites", JSON.stringify(favorites));
      renderFavorites();
    });

    item.append(title, removeButton);
    favoritesList.appendChild(item);
  });
}

locations.forEach(location => {
  const button = document.createElement("button");
  button.className = "favorite-add";
  button.textContent = favorites.includes(location.name)
    ? "★ В избранном"
    : "☆ В избранное";

  button.addEventListener("click", () => {
    if (favorites.includes(location.name)) {
      favorites = favorites.filter(name => name !== location.name);
    } else {
      favorites.push(location.name);
    }

    localStorage.setItem("nopeak-favorites", JSON.stringify(favorites));
    renderFavorites();

    button.textContent = favorites.includes(location.name)
      ? "★ В избранном"
      : "☆ В избранное";
  });

  markers[location.name].bindPopup(`
    <h3>${location.name}</h3>
    <p>${location.description}</p>
  `);

  markers[location.name].on("popupopen", () => {
    button.textContent = favorites.includes(location.name)
      ? "★ В избранном"
      : "☆ В избранное";
  });

  const popupContent = `
    <h3>${location.name}</h3>
    <p>${location.description}</p>
  `;

  markers[location.name].bindPopup(popupContent);
  markers[location.name].on("click", () => {
    setTimeout(() => {
      const popup = markers[location.name].getPopup();
      if (popup && popup.isOpen()) {
        popup.setContent(`
          ${popupContent}
          <button
            onclick="toggleFavorite('${location.name}')"
            style="margin-top:10px;padding:8px;cursor:pointer;"
          >
            ${favorites.includes(location.name) ? "★ Убрать из избранного" : "☆ В избранное"}
          </button>
        `);
      }
    }, 0);
  });
});

function toggleFavorite(name) {
  if (favorites.includes(name)) {
    favorites = favorites.filter(place => place !== name);
  } else {
    favorites.push(name);
  }

  localStorage.setItem("nopeak-favorites", JSON.stringify(favorites));
  renderFavorites();

  const marker = markers[name];
  if (marker && marker.isPopupOpen()) {
    marker.getPopup().setContent(`
      <h3>${name}</h3>
      <p>${locations.find(place => place.name === name).description}</p>
      <button onclick="toggleFavorite('${name}')" style="margin-top:10px;padding:8px;cursor:pointer;">
        ${favorites.includes(name) ? "★ Убрать из избранного" : "☆ В избранное"}
      </button>
    `);
  }
}

renderFavorites();
const myLocationButton = document.getElementById("my-location-button");
const myLocationStatus = document.getElementById("my-location-status");

let myLocationMarker = null;

myLocationButton.addEventListener("click", function() {
  if (!navigator.geolocation) {
    myLocationStatus.textContent = "Твой браузер не поддерживает определение местоположения.";
    return;
  }

  myLocationStatus.textContent = "Определяем твоё местоположение...";

  navigator.geolocation.getCurrentPosition(
    function(position) {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      if (myLocationMarker) {
        map.removeLayer(myLocationMarker);
      }

      myLocationMarker = L.marker([lat, lon])
        .addTo(map)
        .bindPopup("Ты находишься здесь!")
        .openPopup();

      map.flyTo([lat, lon], 14);

      myLocationStatus.textContent = "Твоё местоположение найдено!";
    },
    function(error) {
      myLocationStatus.textContent =
        "Не удалось определить местоположение. Разреши доступ к геолокации в браузере.";
    },
    {
      enableHighAccuracy: true,
      timeout: 10000
    }
  );
});
const difficultyFilter = document.getElementById("difficulty-filter");

difficultyFilter.addEventListener("change", function() {
  const selectedDifficulty = difficultyFilter.value;

  document.querySelectorAll(".route-card").forEach(card => {
    const difficulty = card.querySelector(".route-info strong");

    if (!difficulty) return;

    if (
      selectedDifficulty === "all" ||
      difficulty.textContent === selectedDifficulty
    ) {
      card.style.display = "";
    } else {
      card.style.display = "none";
    }
  });
});
const sortFilter = document.getElementById("sort-filter");
const routeList = document.querySelector(".route-list");

sortFilter.addEventListener("change", function() {
  const cards = Array.from(routeList.querySelectorAll(".route-card"));

  cards.sort((a, b) => {
    if (sortFilter.value === "default") {
      const indexA = locations.findIndex(
        item => item.name === a.querySelector("h3").textContent
      );
      const indexB = locations.findIndex(
        item => item.name === b.querySelector("h3").textContent
      );

      return indexA - indexB;
    }

    const heightA = parseInt(
      locations.find(item => item.name === a.querySelector("h3").textContent).altitude
    );

    const heightB = parseInt(
      locations.find(item => item.name === b.querySelector("h3").textContent).altitude
    );

    return sortFilter.value === "asc"
      ? heightA - heightB
      : heightB - heightA;
  });

  cards.forEach(card => routeList.appendChild(card));
});
const refreshWeatherButton = document.getElementById("refresh-weather");
const weatherUpdateTime = document.getElementById("weather-update-time");

refreshWeatherButton.addEventListener("click", async function() {
  refreshWeatherButton.disabled = true;
  refreshWeatherButton.textContent = "Обновляем...";

  await loadWeather();

  weatherUpdateTime.textContent =
    "Последнее обновление: " +
    new Date().toLocaleTimeString("ru-RU");

  refreshWeatherButton.disabled = false;
  refreshWeatherButton.textContent = "↻ Обновить погоду";
});

// NOPEAK AI — тестовый интерфейс

const aiQuestion = document.getElementById("ai-question");
const aiSend = document.getElementById("ai-send");
const aiMessages = document.getElementById("ai-messages");


function addAIMessage(text, type) {
  const message = document.createElement("div");

  message.className = type === "user"
    ? "ai-message ai-user-message"
    : "ai-message";

  if (type === "user") {
    message.textContent = text;
  } else {
    const formattedText = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/^### (.*$)/gm, "<h4>$1</h4>")
      .replace(/^## (.*$)/gm, "<h3>$1</h3>")
      .replace(/^\* (.*$)/gm, "<li>$1</li>")
      .replace(/^- (.*$)/gm, "<li>$1</li>")
      .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>")
      .replace(/\n/g, "<br>");

    message.innerHTML = formattedText;
  }

  message.style.marginTop = "10px";

  aiMessages.appendChild(message);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}



async function sendAIMessage() {
  const question = aiQuestion.value.trim();

  if (!question) return;

  addAIMessage(question, "user");
  aiQuestion.value = "";

  const loadingMessage = document.createElement("div");
  loadingMessage.className = "ai-message";
  loadingMessage.textContent = "NOPEAK AI думает...";
  aiMessages.appendChild(loadingMessage);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: question
      })
    });

    const data = await response.json();

    loadingMessage.remove();

    if (!response.ok) {
      throw new Error(data.error || "Ошибка сервера");
    }

    addAIMessage(data.answer, "ai");

  } catch (error) {
    loadingMessage.remove();

    addAIMessage(
      "Не удалось связаться с NOPEAK AI. Проверь, запущен ли сервер.",
      "ai"
    );

    console.error("Ошибка чата:", error);
  }
}


aiSend.addEventListener("click", sendAIMessage);

aiQuestion.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    sendAIMessage();
  }
});

// Подбор снаряжения по сложности маршрута

function updateEquipment(location) {
  const equipmentList = document.getElementById("equipment-list");

  const equipment = [
    "🎒 Рюкзак",
    "🥾 Удобная трекинговая обувь",
    "💧 Запас воды",
    "🧥 Тёплая одежда и защита от ветра",
    "🔦 Фонарик",
    "🩹 Аптечка первой помощи",
    "🔋 Заряженный телефон и пауэрбанк"
  ];

  if (location.difficulty === "Средний") {
    equipment.push(
      "🥪 Дополнительный запас еды",
      "🧤 Перчатки и головной убор",
      "🗺️ Карта маршрута"
    );
  }

  if (location.difficulty === "Сложный") {
    equipment.push(
      "🥪 Дополнительный запас еды",
      "🧤 Тёплые перчатки и головной убор",
      "🗺️ Офлайн-карта маршрута",
      "🦯 Трекинговые палки",
      "🧥 Запасной комплект одежды",
      "🧰 Дополнительные средства первой помощи"
    );
  }

  equipmentList.innerHTML = "";

  const heading = document.createElement("p");
  heading.textContent =
    "Снаряжение для маршрута: " + location.name;
  heading.style.fontWeight = "bold";

  equipmentList.appendChild(heading);

  equipment.forEach(item => {
    const element = document.createElement("p");
    element.textContent = item;
    equipmentList.appendChild(element);
  });
}

// NOPEAK SOS — данные для спасателей

const rescueLocationButton = document.getElementById("get-rescue-location");
const rescueCoordinates = document.getElementById("rescue-coordinates");
const rescueMessage = document.getElementById("rescue-message");
const copyRescueButton = document.getElementById("copy-rescue-data");
const rescueStatus = document.getElementById("rescue-status");

let rescueCoords = null;

rescueLocationButton.addEventListener("click", function() {
  if (!navigator.geolocation) {
    rescueStatus.textContent = "Браузер не поддерживает геолокацию.";
    return;
  }

  rescueStatus.textContent = "Определяем координаты...";

  navigator.geolocation.getCurrentPosition(
    function(position) {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      rescueCoords = { lat, lon };

      rescueCoordinates.textContent =
        `Широта: ${lat.toFixed(6)}, долгота: ${lon.toFixed(6)}`;

      rescueStatus.textContent =
        "Координаты получены. Проверь их перед передачей спасателям.";
    },
    function(error) {
      rescueStatus.textContent =
        "Не удалось получить координаты. Разреши доступ к геолокации.";
    },
    {
      enableHighAccuracy: true,
      timeout: 15000
    }
  );
});

copyRescueButton.addEventListener("click", async function() {
  if (!rescueCoords) {
    rescueStatus.textContent =
      "Сначала определи координаты своего местоположения.";
    return;
  }

  const message =
    "ЭКСТРЕННАЯ СИТУАЦИЯ — NOPEAK\n" +
    `Координаты: ${rescueCoords.lat.toFixed(6)}, ${rescueCoords.lon.toFixed(6)}\n` +
    `Ссылка на карту: https://www.google.com/maps?q=${rescueCoords.lat},${rescueCoords.lon}\n` +
    "Описание происшествия: " +
    (rescueMessage.value.trim() || "Не указано");

  try {
    await navigator.clipboard.writeText(message);
    rescueStatus.textContent =
      "Данные скопированы. Передай их диспетчеру 112.";
  } catch (error) {
    rescueStatus.textContent =
      "Не удалось скопировать данные. Проверь разрешения браузера.";
  }
});
