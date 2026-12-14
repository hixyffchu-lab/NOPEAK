console.log("NOPEAK запущен");

let routes = [];
let selectedRiskRoute = null;

let locations = [
  {id:"medeu",name:"Медеу",coords:[43.1579,77.0586],altitude:1691,distance:2,time:"1 ч",difficulty:"Лёгкий",description:"Высокогорный спортивный комплекс и отправная точка для прогулок в горах."},
  {id:"shymbulak",name:"Шымбулак",coords:[43.12,77.08],altitude:2260,distance:5,time:"2–3 ч",difficulty:"Средний",description:"Горный курорт с маршрутами и панорамными видами. Уточняй доступность подъёмников и троп."},
  {id:"bao",name:"Большое Алматинское озеро",coords:[43.05,76.985],altitude:2511,distance:8,time:"4–5 ч",difficulty:"Сложный",description:"Высокогорное озеро. Учитывай высоту, погодные условия и действующие ограничения доступа."},
  {id:"kok",name:"Кок-Жайляу",coords:[43.1422,77.0041],altitude:2300,distance:14.6,time:"5–6 ч",difficulty:"Средний",description:"Популярное горное плато с открытыми панорамами. Продолжительность зависит от выбранного старта."},
  {id:"butakovka",name:"Бутаковский водопад",coords:[43.1723139,77.1140472],altitude:2159,distance:2.1,time:"2–3 ч",difficulty:"Средний",description:"Лесной маршрут к водопаду. После осадков тропа может быть скользкой."}
];


const equipmentTranslations = {
  ru: [
    ["🥾", "Треккинговая обувь", "Удобная обувь с нескользящей подошвой."],
    ["💧", "Вода", "Запас воды с учётом длительности маршрута."],
    ["🧥", "Тёплый слой", "Погода и температура меняются с высотой."],
    ["🌬️", "Ветровка", "Защита от ветра и осадков."],
    ["🩹", "Аптечка", "Личные лекарства и базовая аптечка."],
    ["🔦", "Фонарик", "Заряженный налобный фонарь."],
    ["📱", "Телефон", "Заряд, powerbank и офлайн-карта."],
    ["🕶️", "Защита от солнца", "Очки, крем и головной убор."],
    ["🧭", "Навигация", "Маршрут заранее и резервный план."]
  ],

  kk: [
    ["🥾", "Треккинг аяқ киімі", "Таймайтын табаны бар ыңғайлы аяқ киім."],
    ["💧", "Су", "Маршрут ұзақтығына сай су қоры."],
    ["🧥", "Жылы киім қабаты", "Биіктікке қарай ауа райы мен температура өзгереді."],
    ["🌬️", "Желден қорғайтын күрте", "Жел мен жауын-шашыннан қорғаныс."],
    ["🩹", "Алғашқы көмек қобдишасы", "Жеке дәрілер мен алғашқы көмек құралдары."],
    ["🔦", "Шам", "Зарядталған бас шамы."],
    ["📱", "Телефон", "Заряд, powerbank және офлайн карта."],
    ["🕶️", "Күннен қорғаныс", "Көзілдірік, күннен қорғайтын крем және бас киім."],
    ["🧭", "Навигация", "Маршрутты алдын ала жоспарлау және қосымша жоспар."]
  ],

  en: [
    ["🥾", "Hiking boots", "Comfortable footwear with non-slip soles."],
    ["💧", "Water", "Bring enough water for the length of your route."],
    ["🧥", "Warm layer", "Weather and temperature change with altitude."],
    ["🌬️", "Windbreaker", "Protection from wind and precipitation."],
    ["🩹", "First aid kit", "Personal medication and basic first aid supplies."],
    ["🔦", "Flashlight", "A fully charged headlamp."],
    ["📱", "Phone", "Charge, power bank and offline map."],
    ["🕶️", "Sun protection", "Sunglasses, sunscreen and a hat."],
    ["🧭", "Navigation", "Plan your route in advance and have a backup plan."]
  ]
};

function renderEquipment() {
  const language = localStorage.getItem("nopeak-language") || "ru";
  const items = equipmentTranslations[language] || equipmentTranslations.ru;

  $("equipment-list").innerHTML = items.map(x =>
    `<div class="equipment-item">
      <strong>${x[0]} ${escapeHtml(x[1])}</strong>
      <span>${escapeHtml(x[2])}</span>
    </div>`
  ).join("");
}


const $ = (id) => document.getElementById(id);
let favorites = [];

const FAVORITE_LOCATION_UUIDS = {
  medeu: "b5a1244a-001b-4fc6-a56a-20e58abda42c",
  shymbulak: "9c68de49-2fcd-4815-b7c5-36186f87e92f",
  bao: "39c2586e-5a5e-44dd-a166-addd88e2ac9e",
  kok: "f812ecad-c0da-4852-bc3f-5a7a092417e8",
  butakovka: "6582d21d-44db-4ab2-ad41-77c779d95588"
};

const FAVORITE_LOCATION_IDS = Object.fromEntries(
  Object.entries(FAVORITE_LOCATION_UUIDS).map(
    ([shortId, uuid]) => [uuid, shortId]
  )
);

let map, markers = {}, trailLayer = false, elevationPoints = [], rescueCoords = null;
// Построение пользовательских маршрутов
let routeSelectionMode = false;
let routeStart = null;
let routeEnd = null;
let routeStartMarker = null;
let routeEndMarker = null;
let routeLineCoordinates = null;
let selectionMarkers = [];
let mapLoaded = false;
let databaseLocationsLoaded = false;
let authMode = "login", currentUser = null;
let userLocationMarker = null;
const markerElements = {};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function saveFavorites() {
  renderFavorites();
  renderRoutes();
}
function isFavorite(id){ return favorites.includes(id); }

function initMap(){
  if(!window.maplibregl){
    $("search-status").textContent="Не удалось загрузить MapLibre. Проверь подключение к интернету.";
    return;
  }

  map = new maplibregl.Map({
    container: "map-container",
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: [77.05, 43.15],
    zoom: 10.7,
    pitch: 0,
    attributionControl: true
  });

  map.addControl(new maplibregl.NavigationControl({showCompass:true}), "top-right");
  map.addControl(new maplibregl.ScaleControl({unit:"metric"}), "bottom-left");

  map.on("load", () => {
    mapLoaded = true;
    renderMapMarkers();
    $("trails-status").textContent = databaseLocationsLoaded
      ? "Карта загружена. Локации получены из базы NOPEAK."
      : "Карта загружена. Загружаю локации из базы NOPEAK…";
    setTimeout(() => map.resize(), 150);
  });

  map.on("error", event => {
    console.warn("MapLibre error:", event.error || event);
  });

  
function setRoutePoint(type, coords) {
  const isStart = type === "start";
  const markerKey = isStart ? "routeStartMarker" : "routeEndMarker";

  if (isStart && routeStartMarker) routeStartMarker.remove();
  if (!isStart && routeEndMarker) routeEndMarker.remove();

  const el = document.createElement("div");
  el.className = "nopeak-map-marker";
  el.style.background = isStart ? "#367bd6" : "#d65b4b";

  const marker = new maplibregl.Marker({ element: el })
    .setLngLat([coords.lon, coords.lat])
    .setPopup(
      new maplibregl.Popup().setText(
        isStart ? "Начало маршрута" : "Конец маршрута"
      )
    )
    .addTo(map);

  if (isStart) {
    routeStartMarker = marker;
    routeStart = coords;
  } else {
    routeEndMarker = marker;
    routeEnd = coords;
  }
}

$("route-select-points").addEventListener("click", () => {
    $("route-select-points").classList.add("is-selected");
  $("route-from-location").classList.remove("is-selected");
  if (routeStartMarker) routeStartMarker.remove();
  if (routeEndMarker) routeEndMarker.remove();

  routeStartMarker = null;
  routeEndMarker = null;
  routeStart = null;
  routeEnd = null;

  routeSelectionMode = true;

  $("route-status").textContent =
    nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].selectStart;
});

map.on("click", async e => {
  if (routeSelectionMode) {
    const coords = {
      lat: e.lngLat.lat,
      lon: e.lngLat.lng
    };

    if (!routeStart) {
      setRoutePoint("start", coords);
      $("route-status").textContent =
        nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].selectEnd;
    } else {
      setRoutePoint("end", coords);
      routeSelectionMode = false;
      $("route-select-points").classList.remove("is-selected");
$("route-from-location").classList.remove("is-selected");
      $("route-status").textContent =
        nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].bothSelected;
    }

    return;
  }

  elevationPoints.push([e.lngLat.lat, e.lngLat.lng]);

  if (elevationPoints.length > 2) {
    elevationPoints = [elevationPoints[2]];
  }

  drawElevationPoints();

  await showElevation(e.lngLat.lat, e.lngLat.lng);

  if (elevationPoints.length === 2) {
    calculateSlope();
  } else {
    $("slope-result").textContent = nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].secondElevationPoint;
  }
});

$("route-build").addEventListener("click", async () => {

  $("route-swap").addEventListener("click", () => {
  if (!routeStart || !routeEnd) {
    $("route-status").textContent =
      nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].selectBoth;
    return;
  }

  const oldStart = routeStart;
  routeStart = routeEnd;
  routeEnd = oldStart;

  if (routeStartMarker) routeStartMarker.remove();
  if (routeEndMarker) routeEndMarker.remove();

  routeStartMarker = null;
  routeEndMarker = null;

  setRoutePoint("start", routeStart);
  setRoutePoint("end", routeEnd);

  $("route-status").textContent =
    nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].swapped;
});

$("route-clear").addEventListener("click", () => {
  
  // Удаляем метки начала и конца
  if (routeStartMarker) routeStartMarker.remove();
  if (routeEndMarker) routeEndMarker.remove();

  routeStartMarker = null;
  routeEndMarker = null;

  // Сбрасываем выбранные координаты
  routeStart = null;
  routeEnd = null;
  routeSelectionMode = false;
  $("route-select-points").classList.remove("is-selected");
$("route-from-location").classList.remove("is-selected");
  routeLineCoordinates = null;
  // Очищаем точки измерения высоты
elevationPoints = [];

selectionMarkers.forEach(marker => marker.remove());
selectionMarkers = [];

// Удаляем линию измерения уклона
if (map.getLayer("elevation-line")) {
  map.removeLayer("elevation-line");
}

if (map.getSource("elevation-line")) {
  map.removeSource("elevation-line");
}

// Сбрасываем результаты измерения
$("slope-result").textContent = nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].firstElevationPoint;

  // Удаляем обычный маршрут
  if (map.getLayer("user-route-line")) {
    map.removeLayer("user-route-line");
  }
  if (map.getSource("user-route-line")) {
    map.removeSource("user-route-line");
  }

  // Удаляем GPX-маршрут
  if (map.getLayer("kok-zhailau-line")) {
    map.removeLayer("kok-zhailau-line");
  }
  if (map.getSource("kok-zhailau-track")) {
    map.removeSource("kok-zhailau-track");
  }

  $("route-status").textContent =
    nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].cleared;
});


$("route-from-location").addEventListener("click", () => {
    $("route-from-location").classList.add("is-selected");
  $("route-select-points").classList.remove("is-selected");
  if (!navigator.geolocation) {
    $("route-status").textContent =
      nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].geoUnsupported;
    return;
  }

  $("route-status").textContent =
    nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].geoLoading;

  navigator.geolocation.getCurrentPosition(
    position => {
      const coords = {
        lat: position.coords.latitude,
        lon: position.coords.longitude
      };

      if (routeEndMarker) routeEndMarker.remove();

      routeEndMarker = null;
      routeEnd = null;
      routeSelectionMode = true;

      setRoutePoint("start", coords);

      map.flyTo({
        center: [coords.lon, coords.lat],
        zoom: 14,
        duration: 1000
      });

      $("route-status").textContent =
        nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].destinationPrompt;
    },
    error => {
      console.error("Ошибка геолокации:", error);
      $("route-status").textContent =
        nopeakTranslations[localStorage.getItem("nopeak-language") || "ru"].geoError;
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
});

  if (!routeStart || !routeEnd) {
    $("route-status").textContent =
      "Сначала выбери начальную и конечную точки.";
    return;
  }

    function distanceMeters(a, b) {
      const toRad = value => value * Math.PI / 180;
      const lat1 = toRad(a.lat);
      const lat2 = toRad(b.lat);
      const dLat = toRad(b.lat - a.lat);
      const dLon = toRad(b.lon - a.lon);

      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) *
        Math.sin(dLon / 2) ** 2;

      return 6371000 * 2 * Math.atan2(
        Math.sqrt(h),
        Math.sqrt(1 - h)
      );
    }

   
    $("route-status").textContent =
      "Проверяю наличие горного маршрута...";

    const gpxRouteFound = await showGpxRoute(routeStart, routeEnd);

    if (gpxRouteFound) {
      $("route-status").textContent =
        "Построен маршрут по GPX-треку Кок-Жайляу.";
      return;
    }



  $("route-status").textContent = "Строю пешеходный маршрут...";

  try {
    const requestData = {
  locations: [
    {
      lat: routeStart.lat,
      lon: routeStart.lon,
      radius: 100
    },
    {
      lat: routeEnd.lat,
      lon: routeEnd.lon,
      radius: 100
    }
  ],
  costing: "pedestrian",
  costing_options: {
    pedestrian: {
      walking_speed: 4.5
    }
  },
  units: "kilometers",
  language: "ru-RU",
  format: "osrm",
  shape_format: "geojson"
};

    const url =
      "https://valhalla1.openstreetmap.de/route?json=" +
      encodeURIComponent(JSON.stringify(requestData));

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Ошибка сервиса маршрутов: " + response.status);
    }

    const data = await response.json();

    if (!data.routes || !data.routes.length) {
      throw new Error("Маршрут не найден.");
    }

    const coordinates = data.routes[0].geometry.coordinates;

    if (map.getLayer("user-route-line")) {
      map.removeLayer("user-route-line");
    }

    if (map.getSource("user-route-line")) {
      map.removeSource("user-route-line");
    }

    map.addSource("user-route-line", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates
        }
      }
    });

    map.addLayer({
      id: "user-route-line",
      type: "line",
      source: "user-route-line",
      paint: {
        "line-color": "#a8c78c",
        "line-width": 5
      }
    });

    const bounds = coordinates.reduce(
      (bounds, point) => bounds.extend(point),
      new maplibregl.LngLatBounds(coordinates[0], coordinates[0])
    );

    map.fitBounds(bounds, {
      padding: 70,
      duration: 1000
    });

    const distance = data.routes[0].distance / 1000;
    const duration = data.routes[0].duration / 60;

    $("route-status").textContent =
      `Маршрут построен: ${distance.toFixed(2)} км, примерно ${Math.round(duration)} мин.`;

  } catch (error) {
    console.error("Ошибка построения маршрута:", error);
    $("route-status").textContent =
      "Не удалось построить маршрут. Возможно, между точками нет доступных пешеходных троп.";
  }
});


}

// Отображение выбранных точек и линии между ними
function drawElevationPoints() {
  selectionMarkers.forEach(marker => marker.remove());
  selectionMarkers = [];

  if (!map || !mapLoaded) return;

  elevationPoints.forEach((point, index) => {
    const el = document.createElement("div");

    el.style.width = "24px";
    el.style.height = "24px";
    el.style.borderRadius = "50%";
    el.style.background = index === 0 ? "#32a852" : "#e45b48";
    el.style.border = "3px solid white";
    el.style.boxShadow = "0 2px 8px rgba(0,0,0,0.4)";

    const marker = new maplibregl.Marker({
      element: el,
      anchor: "center"
    })
      .setLngLat([point[1], point[0]])
      .setPopup(
        new maplibregl.Popup({ offset: 15 })
          .setText(index === 0 ? "Точка 1" : "Точка 2")
      )
      .addTo(map);

    selectionMarkers.push(marker);
  });

  const coordinates = elevationPoints.map(point => [point[1], point[0]]);

  const geojson = {
    type: "Feature",
    properties: {},
    geometry: {
      type: "LineString",
      coordinates: coordinates
    }
  };

  if (map.getSource("elevation-line")) {
    map.getSource("elevation-line").setData(geojson);
  } else {
    map.addSource("elevation-line", {
      type: "geojson",
      data: geojson
    });

    map.addLayer({
      id: "elevation-line",
      type: "line",
      source: "elevation-line",
      paint: {
        "line-color": "#e45b48",
        "line-width": 4,
        "line-dasharray": [2, 2]
      }
    });
  }
}

function renderMapMarkers(){
  if(!map || !mapLoaded) return;
  Object.values(markers).forEach(marker => marker.remove());
  Object.keys(markers).forEach(id => delete markers[id]);
  Object.keys(markerElements).forEach(id => delete markerElements[id]);

  locations.forEach(loc => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "nopeak-map-marker";
    el.setAttribute("aria-label", loc.name);
    el.title = loc.name;

    const marker = new maplibregl.Marker({element:el, anchor:"center"})
      .setLngLat([loc.coords[1], loc.coords[0]])
      .setPopup(new maplibregl.Popup({offset:14, closeButton:true, maxWidth:"290px"}).setHTML(popupHtml(loc)))
      .addTo(map);

    markers[loc.id] = marker;
    markerElements[loc.id] = el;
    el.addEventListener("click", () => {
  startLocationNarration(loc);
});
  });
}

function makeLocationId(name){
  const known = {
    "Медеу":"medeu",
    "Шымбулак":"shymbulak",
    "Большое Алматинское озеро":"bao",
    "Кок-Жайляу":"kok",
    "Бутаковский водопад":"butakovka"
  };
  return known[name] || String(name).toLocaleLowerCase("ru").replace(/[^a-zа-я0-9]+/gi,"-").replace(/^-|-$/g,"");
}

async function loadLocationsFromDatabase(){
  try{
    const configResponse = await fetch("/api/config");
    if(!configResponse.ok) throw new Error("Не удалось получить настройки Supabase.");
    const config = await configResponse.json();
    const supabaseUrl = String(config.supabaseUrl || "").replace(/\/+$/, "");
    const supabaseKey = config.supabaseAnonKey || "";
    if(!supabaseUrl || !supabaseKey) throw new Error("Supabase не настроен на сервере.");

    const response = await fetch(`${supabaseUrl}/rest/v1/locations?select=*&order=name.asc`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
    });
    if(!response.ok) throw new Error(`Supabase вернул ошибку ${response.status}. Проверь доступ SELECT для таблицы locations.`);
    const rows = await response.json();
    if(!Array.isArray(rows) || rows.length === 0) throw new Error("В таблице locations пока нет локаций.");

    const previousLocations = locations;
    locations = rows.map(row => {
      const previous = previousLocations.find(item => item.name === row.name);
      return {
      id: makeLocationId(row.name),
      databaseId: row.id,
      name: row.name,
      coords: [Number(row.latitude), Number(row.longitude)],
      altitude: Number(row.altitude) || 0,
      distance: previous?.distance ?? null,
      time: previous?.time || "Не указано",
      difficulty: row.difficulty || "Не указана",
      description: row.description || "Описание пока не добавлено.",
      imageUrl: row.image_url || "",
      safetyInfo: row.safety_info || ""
    };
    }).filter(row => Number.isFinite(row.coords[0]) && Number.isFinite(row.coords[1]));

    
    // Загружаем маршруты из Supabase
    const routesResponse = await fetch(
      `${supabaseUrl}/rest/v1/routes?select=*&order=name.asc`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`
        }
      }
    );

    if (!routesResponse.ok) {
      throw new Error("Не удалось загрузить маршруты из Supabase: " + routesResponse.status);
    }

    routes = await routesResponse.json();

    console.log("Маршруты загружены из базы:", routes);

    databaseLocationsLoaded = true;
    if(mapLoaded) renderMapMarkers();
    renderFavorites();
    renderRoutes();
    const lang = localStorage.getItem("nopeak-language") || "ru";
    const t = nopeakTranslations[lang] || nopeakTranslations.ru;
    $("trails-status").textContent = t.mapLoaded.replace("{count}", locations.length);
    return true;
  }catch(error){
    console.error("Не удалось загрузить локации из Supabase:", error);
    $("trails-status").textContent = `Не удалось загрузить базу (${error.message}). Пока показан резервный список.`;
    return false;
  }
}


function popupHtml(loc) {
  const lang = document.getElementById("language-select")?.value || localStorage.getItem("nopeak-language") || "ru";

  const translations = {
    ru: {
      names: {
        medeu: "Медеу",
        shymbulak: "Шымбулак",
        bao: "Большое Алматинское озеро",
        kok: "Кок-Жайляу",
        butakovka: "Бутаковский водопад"
      },
      descriptions: {
        medeu: "Высокогорный спортивный комплекс и отправная точка для прогулок в горах.",
        shymbulak: "Горный курорт с маршрутами и панорамными видами. Уточняй доступность подъёмников и троп.",
        bao: "Высокогорное озеро. Учитывай высоту, погоду и ограничения доступа.",
        kok: "Популярное горное плато с открытыми панорамами.",
        butakovka: "Лесной маршрут к водопаду. После осадков тропа может быть скользкой."
      },
      altitude: "Высота",
      difficulty: "Сложность",
      easy: "Лёгкий",
      medium: "Средний",
      hard: "Сложный",
      distance: "расстояние не указано",
      favorite: "☆ В избранное",
      favorited: "★ В избранном"
    },
    kk: {
      names: {
        medeu: "Медеу",
        shymbulak: "Шымбұлақ",
        bao: "Үлкен Алматы көлі",
        kok: "Көк-Жайлау",
        butakovka: "Бутаков сарқырамасы"
      },
      descriptions: {
        medeu: "Тауда серуендеуге арналған бастапқы нүкте және биік таулы спорт кешені.",
        shymbulak: "Маршруттары мен панорамалық көріністері бар тау курорты.",
        bao: "Биік тауда орналасқан көл. Биіктікті, ауа райын және кіру шектеулерін ескер.",
        kok: "Кең панорамасы бар танымал тау жайлауы.",
        butakovka: "Сарқырамаға апаратын орман жолы. Жаңбырдан кейін соқпақ тайғақ болуы мүмкін."
      },
      altitude: "Биіктігі",
      difficulty: "Күрделілігі",
      easy: "Оңай",
      medium: "Орташа",
      hard: "Күрделі",
      distance: "Қашықтық көрсетілмеген",
      favorite: "☆ Таңдаулыларға қосу",
      favorited: "★ Таңдаулыларда"
    },
    en: {
      names: {
        medeu: "Medeu",
        shymbulak: "Shymbulak",
        bao: "Big Almaty Lake",
        kok: "Kok-Zhailau",
        butakovka: "Butakovsky Waterfall"
      },
      descriptions: {
        medeu: "A high-altitude sports complex and a starting point for mountain walks.",
        shymbulak: "A mountain resort with trails and panoramic views.",
        bao: "A high-altitude lake. Consider the altitude, weather and access restrictions.",
        kok: "A popular mountain plateau with open panoramic views.",
        butakovka: "A forest trail leading to a waterfall. The trail may be slippery after rain."
      },
      altitude: "Altitude",
      difficulty: "Difficulty",
      easy: "Easy",
      medium: "Moderate",
      hard: "Hard",
      distance: "Distance not specified",
      favorite: "☆ Add to favorites",
      favorited: "★ In favorites"
    }
  };

  const t = translations[lang] || translations.ru;
  const name = t.names[loc.id] || loc.name;
  const description = t.descriptions[loc.id] || loc.description;

  const difficulty = {
    "Лёгкий": t.easy,
    "Средний": t.medium,
    "Сложный": t.hard
  }[loc.difficulty] || loc.difficulty;

  return `
    <div class="nopeak-map-popup">
      <div class="popup-title">${escapeHtml(name)}</div>
      <div class="popup-meta">
        ${t.altitude}: ${loc.altitude} м ·
        ${loc.distance ? `${loc.distance} km` : t.distance} ·
        ${escapeHtml(loc.time || "—")}
        <br>${t.difficulty}: ${escapeHtml(difficulty)}
        <br>${escapeHtml(description)}
      </div>
      <button class="popup-fav" type="button"
        onclick="window.toggleFavorite('${loc.id}')">
        ${isFavorite(loc.id) ? t.favorited : t.favorite}
      </button>
    </div>
  `;
}


window.toggleFavorite = async function(id) {
  if (!currentUser) {
    alert("Войди в аккаунт, чтобы сохранять избранные места.");
    return;
  }

  const locationUUID = FAVORITE_LOCATION_UUIDS[id];

  if (!locationUUID) {
    console.error("Не найден UUID локации:", id);
    return;
  }

  const alreadyFavorite = isFavorite(id);

  try {
    const response = await fetch("/api/favorites", {
      method: alreadyFavorite ? "DELETE" : "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "same-origin",
      body: JSON.stringify({
        locationId: locationUUID
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось обновить избранное.");
    }

    favorites = alreadyFavorite
      ? favorites.filter(x => x !== id)
      : [...favorites, id];

    saveFavorites();

    const loc = locations.find(x => x.id === id);

    if (markers[id] && loc) {
      markers[id].getPopup().setHTML(popupHtml(loc));
    }

  } catch (error) {
    console.error("Ошибка избранного:", error);
    alert("Не удалось сохранить избранное. Попробуй ещё раз.");
  }
};


window.toggleFavorite = toggleFavorite;

function renderFavorites(){
  $("favorite-count").textContent=favorites.length;
  const chosen=locations.filter(x=>favorites.includes(x.id));
  $("favorites-list").innerHTML=chosen.length?chosen.map(x=>`<button class="favorite-item" data-location="${x.id}">★ ${escapeHtml(x.name)}</button>`).join(""):'<p class="muted">Пока нет сохранённых мест.</p>';
  $("favorites-list").querySelectorAll("[data-location]").forEach(b=>b.addEventListener("click",()=>focusLocation(b.dataset.location)));
}



async function showGpxRoute(startCoords = null, endCoords = null) {
  try {
    if (!map || !mapLoaded) {
      throw new Error("Карта ещё загружается.");
    }

    const response = await fetch("/kok-zhailau.gpx");

    if (!response.ok) {
      throw new Error("Файл GPX не найден.");
    }

    const gpxText = await response.text();
    const xml = new DOMParser().parseFromString(
      gpxText,
      "application/xml"
    );

    const points = Array.from(
      xml.getElementsByTagNameNS("*", "trkpt")
    ).map(point => [
      Number(point.getAttribute("lon")),
      Number(point.getAttribute("lat"))
    ]).filter(point =>
      Number.isFinite(point[0]) &&
      Number.isFinite(point[1])
    );

    if (points.length < 2) {
      throw new Error("В GPX недостаточно координат.");
    }

    let routePoints = points;

    // Если пользователь выбрал две точки,
    // ищем соответствующие участки GPX
    if (startCoords && endCoords) {
      function distance(a, b) {
        const rad = value => value * Math.PI / 180;

        const lat1 = rad(a.lat);
        const lat2 = rad(b[1]);
        const dLat = rad(b[1] - a.lat);
        const dLon = rad(b[0] - a.lon);

        const h =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) *
          Math.sin(dLon / 2) ** 2;

        return 6371000 * 2 * Math.atan2(
          Math.sqrt(h),
          Math.sqrt(1 - h)
        );
      }

      function nearestPointIndex(coords) {
        let bestIndex = -1;
        let bestDistance = Infinity;

        points.forEach((point, index) => {
          const currentDistance = distance(coords, point);

          if (currentDistance < bestDistance) {
            bestDistance = currentDistance;
            bestIndex = index;
          }
        });

        return { index: bestIndex, distance: bestDistance };
      }

      const startMatch = nearestPointIndex(startCoords);
      const endMatch = nearestPointIndex(endCoords);

      if (startMatch.distance > 250 || endMatch.distance > 250) {
        return false;
      }

      const first = Math.min(startMatch.index, endMatch.index);
      const last = Math.max(startMatch.index, endMatch.index);

      routePoints = points.slice(first, last + 1);

      if (startMatch.index > endMatch.index) {
        routePoints.reverse();
      }

      if (routePoints.length < 2) {
        return false;
      }
    }

    if (map.getLayer("kok-zhailau-line")) {
      map.removeLayer("kok-zhailau-line");
    }

    if (map.getSource("kok-zhailau-track")) {
      map.removeSource("kok-zhailau-track");
    }

    map.addSource("kok-zhailau-track", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: routePoints
        }
      }
    });

    map.addLayer({
      id: "kok-zhailau-line",
      type: "line",
      source: "kok-zhailau-track",
      layout: {
        "line-join": "round",
        "line-cap": "round"
      },
      paint: {
        "line-color": "#a8c78c",
        "line-width": 5
      }
    });

    const bounds = new maplibregl.LngLatBounds();

    routePoints.forEach(point => bounds.extend(point));

    map.fitBounds(bounds, {
      padding: 70,
      duration: 1200,
      maxZoom: 15
    });

    return true;

  } catch (error) {
    console.error("Ошибка загрузки GPX:", error);
    return false;
  }
}




function renderRoutes() {
  const lang = localStorage.getItem("nopeak-language") || "ru";
  const difficulty = $("difficulty-filter").value;
  const sort = $("sort-filter").value;

  const routeTranslations = {
    ru: {
      kok: {
        name: "Кок-Жайляу — маршрут от Ак-Булак",
        description: "Пеший маршрут к высокогорному плато Кок-Жайляу. Стандартный вариант предполагает подъём к плато и возвращение тем же путём.",
        safety: "Перед выходом проверь погоду и состояние тропы. Возьми воду, удобную обувь и тёплую одежду.",
        duration: "4–6 часов"
      },
      butak: {
        name: "Медеу — Бутаковское ущелье",
        description: "Пеший маршрут из района Медеу в сторону Бутаковского ущелья. Параметры соответствуют опубликованному описанию маршрута №104.",
        safety: "Проверь погоду и состояние тропы. Учитывай перепады высоты и не выходи на маршрут при опасных погодных условиях.",
        duration: "4–5 часов"
      },
      shym: {
        name: "Шымбулак — маршрут к высокогорным панорамам",
        description: "Пеший маршрут в районе горного курорта Шымбулак. Предусматривает прогулку по горной местности с панорамными видами.",
        safety: "Проверь погоду, доступность троп и режим работы подъёмников. Учитывай высоту и резкие изменения погоды.",
        duration: "2–3 часа"
      },
      lake: {
        name: "Большое Алматинское озеро — маршрут к озеру",
        description: "Пеший маршрут в районе Большого Алматинского озера с видами на высокогорное озеро и окружающие горы.",
        safety: "Проверь ограничения доступа и состояние дороги. Не приближайся к опасным участкам берега.",
        duration: "4–5 часов"
      },
      waterfall: {
        name: "Бутаковский водопад — пеший маршрут",
        description: "Пеший маршрут через Бутаковское ущелье к Бутаковскому водопаду.",
        safety: "После дождя тропа может быть скользкой. Возьми воду и удобную обувь.",
        duration: "2–3 часа"
      },
      medeu: {
        name: "Медеу — Бутаковское ущелье",
        description: "Пеший маршрут из района Медеу в сторону Бутаковского ущелья. Параметры соответствуют опубликованному описанию маршрута №104.",
        safety: "Проверь погоду и состояние тропы. Учитывай перепады высоты и опасные погодные условия.",
        duration: "4–5 часов"
      },

      easy: "Лёгкий", medium: "Средний", hard: "Сложный",
      unknown: "Не указано", noRoutes: "Маршрутов пока нет.",
      elevation: "Набор", difficultyLabel: "Сложность"
    },
    kk: {
      kok: {
        name: "Көк-Жайлау — Ақ-Бұлақтан басталатын маршрут",
        description: "Көк-Жайлау биік таулы үстіртіне апаратын жаяу маршрут. Әдеттегі бағыт үстіртке көтеріліп, сол жолмен кері қайтуды қамтиды.",
        safety: "Жолға шықпас бұрын ауа райы мен соқпақтың жағдайын тексер. Су, ыңғайлы аяқ киім және жылы киім ал.",
        duration: "4–6 сағат"
      },
      butak: {
        name: "Медеу — Бутаков шатқалы",
        description: "Медеу ауданынан Бутаков шатқалына қарай бағытталған жаяу маршрут. Параметрлері №104 маршруттың жарияланған сипаттамасына сәйкес келеді.",
        safety: "Ауа райы мен соқпақтың жағдайын тексер. Биіктік айырмасын ескер және қауіпті ауа райында жолға шықпа.",
        duration: "4–5 сағат"
      },
      shym: {
        name: "Шымбұлақ — биік таулы көріністер бағыты",
        description: "Шымбұлақ тау курорты маңындағы жаяу маршрут. Таулы аймақпен жүріп, панорамалық көріністерді тамашалауға мүмкіндік береді.",  safety: "Ауа райын, соқпақтардың қолжетімділігін және аспалы жолдардың жұмысын тексер. Биіктікті ескер.",
        duration: "2–3 сағат"
      },
      lake: {
        name: "Үлкен Алматы көліне бағыт",
        description: "Үлкен Алматы көлі маңындағы биік таулы көл мен айналадағы тауларды тамашалауға арналған жаяу маршрут.",
        safety: "Кіру шектеулері мен жол жағдайын тексер. Жағалаудағы қауіпті жерлерге жақындама.",
        duration: "4–5 сағат"
      },
      waterfall: {
       name: "Бутаков сарқырамасына жаяу маршрут",
       description: "Бутаков шатқалы арқылы Бутаков сарқырамасына апаратын жаяу маршрут.",
       safety: "Жаңбырдан кейін соқпақ тайғақ болуы мүмкін. Су мен ыңғайлы аяқ киім ал.",
       duration: "2–3 сағат"
      },
      medeu: {
        name: "Медеу — Бутаков шатқалы",
        description: "Медеу ауданынан Бутаков шатқалына қарай бағытталған жаяу маршрут. Параметрлері №104 маршруттың жарияланған сипаттамасына сәйкес келеді.",
        safety: "Ауа райы мен соқпақ жағдайын тексер. Биіктік айырмасын және қауіпті ауа райын ескер.",
        duration: "4–5 сағат"
      },
      easy: "Оңай", medium: "Орташа", hard: "Күрделі",
      unknown: "Көрсетілмеген", noRoutes: "Әзірге маршруттар жоқ.",
      elevation: "Биіктік жиынтығы", difficultyLabel: "Күрделілігі"
    },
    en: {
      kok: {
        name: "Kok-Zhailau — route from Ak-Bulak",
        description: "A hiking route to the high-altitude Kok-Zhailau plateau. The standard option involves climbing to the plateau and returning along the same path.",
        safety: "Check the weather and trail conditions before departure. Bring water, comfortable footwear and warm clothing.",
        duration: "4–6 hours"
      },
      butak: {
        name: "Medeu — Butakov Gorge",
        description: "A hiking route from the Medeu area towards Butakov Gorge. The parameters correspond to the published description of route No. 104.",
        safety: "Check the weather and trail conditions. Be aware of elevation changes and avoid the route in dangerous weather conditions.",
        duration: "4–5 hours"
      },
      shym: {
        name: "Shymbulak — high-mountain panoramic route",
        description: "A hiking route in the Shymbulak mountain resort area, offering walks through mountain terrain and panoramic views.",
        safety: "Check the weather, trail access and cable car operating hours. Be aware of the altitude and changing weather.",
        duration: "2–3 hours"
      },
      lake: {
        name: "Big Almaty Lake — hiking route",
        description: "A hiking route in the Big Almaty Lake area, offering views of the high-altitude lake and surrounding mountains.",
        safety: "Check access restrictions and road conditions. Stay away from dangerous sections of the shore.",
        duration: "4–5 hours"
      },
      waterfall: {
        name: "Butakovsky Waterfall — hiking route",
        description: "A hiking route through Butakov Gorge to Butakovsky Waterfall.",
        safety: "The trail may be slippery after rain. Bring water and comfortable footwear.",
        duration: "2–3 hours"
      },
      medeu: {
        name: "Medeu — Butakov Gorge",
        description: "A hiking route from the Medeu area towards Butakov Gorge. The parameters correspond to the published description of route No. 104.",
        safety: "Check the weather and trail conditions. Be aware of elevation changes and dangerous weather conditions.",
        duration: "4–5 hours"
      },
      easy: "Easy", medium: "Moderate", hard: "Hard",
      unknown: "Not specified", noRoutes: "No routes available yet.",
      elevation: "Elevation gain", difficultyLabel: "Difficulty"
    }
  };

  const t = routeTranslations[lang] || routeTranslations.ru;

  let items = [...routes];

  if (difficulty !== "all") {
    items = items.filter(route => route.difficulty === difficulty);
  }

  if (sort === "distance") {
    items.sort((a, b) => Number(a.distance_km) - Number(b.distance_km));
  }

  if (sort === "altitude") {
    items.sort((a, b) => Number(b.elevation_gain) - Number(a.elevation_gain));
  }

  $("routes-list").innerHTML = items.map((route, index) => {
    const locationIdByRoute = {
  "39c2586e-5a5e-44dd-a166-addd88e2ac9e": "bao",
  "6582d21d-44db-4ab2-ad41-77c779d95588": "butakovka",
  "f812ecad-c0da-4852-bc3f-5a7a092417e8": "kok",
  "b5a1244a-001b-4fc6-a56a-20e58abda42c": "medeu",
  "9c68de49-2fcd-4815-b7c5-36186f87e92f": "shymbulak"
};

const location = locations.find(
  loc => loc.id === locationIdByRoute[route.location_id] ||
         loc.name === route.locations?.name
);

    const routeKey = {
  "39c2586e-5a5e-44dd-a166-addd88e2ac9e": "lake",
  "6582d21d-44db-4ab2-ad41-77c779d95588": "waterfall",
  "f812ecad-c0da-4852-bc3f-5a7a092417e8": "kok",
  "b5a1244a-001b-4fc6-a56a-20e58abda42c": "medeu",
  "9c68de49-2fcd-4815-b7c5-36186f87e92f": "shym"
}[route.location_id];

const translated = routeKey ? t[routeKey] : null;

    const routeName = translated?.name || route.name;
    const routeDescription = translated?.description || route.description || "";
    const routeSafety = translated?.safety || route.safety_notes || "";

    const difficultyText = route.difficulty === "Лёгкий" ? t.easy :
      route.difficulty === "Средний" ? t.medium :
      route.difficulty === "Сложный" ? t.hard :
      route.difficulty || t.unknown;

    return `
      <article class="route-card"
        data-location="${location?.id || ""}"
        data-route-index="${index}">

        <div class="route-top">
          <span class="difficulty ${
            route.difficulty === "Сложный" ? "hard" :
            route.difficulty === "Средний" ? "medium" : ""
          }">${escapeHtml(difficultyText)}</span>
        </div>

        <h3>${escapeHtml(routeName)}</h3>
        <p>${escapeHtml(routeDescription)}</p>

        <div class="route-meta">
          <span>↗ ${t.elevation}: ${route.elevation_gain ?? "—"} м</span>
          <span>⌁ ${route.distance_km ?? "—"} км</span>
          <span>◷ ${escapeHtml(translated?.duration || route.duration || t.unknown)}</span>
        </div>

        ${routeSafety ? `
          <p class="muted">${escapeHtml(routeSafety)}</p>
        ` : ""}
      </article>
    `;
  }).join("") || `<p class="muted">${t.noRoutes}</p>`;

  $("routes-list").querySelectorAll("[data-route-index]").forEach(card => {
  card.addEventListener("click", () => {
    selectedRiskRoute = items[Number(card.dataset.routeIndex)] || null;
    renderRouteRiskIndicator();

    const locationId = card.dataset.location;
    if (locationId) {
      focusLocation(locationId);
    } else {
      console.warn("У карточки не найдена локация:", card);
    }
  });
});
}




function focusLocation(id) {
  const loc = locations.find(x => x.id === id);

  if (!loc || !map) {
    console.warn("Локация не найдена:", id);
    return;
  }

  map.flyTo({
    center: [loc.coords[1], loc.coords[0]],
    zoom: 14,
    duration: 1000
  });

  const marker = markers[id];

  if (marker) {
  marker.togglePopup();
} else {
  console.warn("Маркер не найден для локации:", loc.name);
}

  $("map-section").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function searchLocation(){
  const q=$("location-search").value.trim().toLocaleLowerCase("ru");
  if(!q){$("search-status").textContent="Введи название локации.";return;}
  const found=locations.find(x=>x.name.toLocaleLowerCase("ru").includes(q));
  if(found){focusLocation(found.id);$("search-status").textContent=`Найдено: ${found.name}`;}
  else $("search-status").textContent="В списке NOPEAK такого места нет.";
}

async function showElevation(lat, lon) {
  const lang = localStorage.getItem("nopeak-language") || "ru";

  const messages = {
    ru: { loading: "Загрузка…", noData: "Нет данных" },
    kk: { loading: "Жүктелуде…", noData: "Деректер жоқ" },
    en: { loading: "Loading…", noData: "No data" }
  };

  const t = messages[lang] || messages.ru;

  $("elevation-result").textContent = t.loading;

  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`
    );

    if (!r.ok) throw Error();

    const d = await r.json();
    const h = d.elevation?.[0];

    $("elevation-result").textContent = Number.isFinite(h)
      ? `${Math.round(h)} м`
      : t.noData;

  } catch {
    $("elevation-result").textContent = t.noData;
  }
}
async function calculateSlope(){
  const [a,b]=elevationPoints;
  try{
    const url=`https://api.open-meteo.com/v1/elevation?latitude=${a[0]},${b[0]}&longitude=${a[1]},${b[1]}`;
    const r=await fetch(url);if(!r.ok)throw Error();
    const d=await r.json(), hs=d.elevation;if(!hs||hs.length<2)throw Error();
    const delta=Math.round(hs[1]-hs[0]),rad=Math.PI/180,R=6371000;
    const dLat=(b[0]-a[0])*rad,dLon=(b[1]-a[1])*rad;
    const dist=2*R*Math.asin(Math.sqrt(Math.sin(dLat/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dLon/2)**2));
    $("slope-result").textContent=`${delta>0?"+":""}${delta} м · ${(Math.atan2(Math.abs(delta),dist)*180/Math.PI).toFixed(1)}°`;
  }catch{$("slope-result").textContent="Не удалось рассчитать";}
}
function resetSlope() {
  elevationPoints = [];

  selectionMarkers.forEach(marker => marker.remove());
  selectionMarkers = [];

  if (map && map.getSource("elevation-line")) {
    map.getSource("elevation-line").setData({
      type: "FeatureCollection",
      features: []
    });
  }

  $("slope-result").textContent = "Выбери две точки";
  $("elevation-result").textContent = "—";
}
async function loadTrails(){
  if(!map || !map.isStyleLoaded()){ $("trails-status").textContent="Карта ещё загружается. Попробуй через несколько секунд."; return; }
  $("trails-status").textContent="Загружаю данные троп…";
  const query='[out:json][timeout:25];(way["highway"~"path|track|footway"](43.00,76.85,43.23,77.20););out geom;';
  try{
    const r=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",body:query});
    if(!r.ok)throw Error();
    const data=await r.json();
    const features=(data.elements||[]).filter(x=>x.geometry?.length>1).map(x=>({
      type:"Feature",
      properties:{highway:x.tags?.highway||"path"},
      geometry:{type:"LineString",coordinates:x.geometry.map(p=>[p.lon,p.lat])}
    }));
    const geojson={type:"FeatureCollection",features};
    if(map.getLayer("nopeak-trails-line"))map.removeLayer("nopeak-trails-line");
    if(map.getSource("nopeak-trails"))map.removeSource("nopeak-trails");
    map.addSource("nopeak-trails",{type:"geojson",data:geojson});
    map.addLayer({
      id:"nopeak-trails-line",type:"line",source:"nopeak-trails",
      paint:{"line-color":"#d18a42","line-width":3,"line-opacity":0.85}
    });
    trailLayer=true;
    $("trails-status").textContent=`Загружено участков: ${features.length}. Данные OpenStreetMap могут быть неполными.`;
    $("trails-button").textContent="Обновить тропы";
  }catch{
    $("trails-status").textContent="Не удалось загрузить тропы. Попробуй позже.";
  }
}

const weatherCodes={0:"Ясно",1:"Преимущественно ясно",2:"Переменная облачность",3:"Пасмурно",45:"Туман",48:"Изморозь",51:"Морось",53:"Морось",55:"Сильная морось",61:"Небольшой дождь",63:"Дождь",65:"Сильный дождь",71:"Небольшой снег",73:"Снег",75:"Сильный снег",80:"Ливень",81:"Ливень",82:"Сильный ливень",95:"Гроза"};

let nopeakCurrentWeather = null;
async function loadWeather() {
  const lang = localStorage.getItem("nopeak-language") || "ru";
  const weatherText = {
    ru: { loading:"Загрузка…", noData:"Нет данных", unknown:"Условия уточняются", wind:"Сильный ветер", rain:"Осадки", cold:"Очень низкая температура", attention:"Обрати внимание", mountain:"Проверь горные условия.", updated:"Обновлено", windLabel:"Ветер", humidityLabel:"Влажность", error:"Не удалось получить прогноз. Проверь официальные источники." },
    kk: { loading:"Жүктелуде…", noData:"Деректер жоқ", unknown:"Жағдай нақтылануда", wind:"Қатты жел", rain:"Жауын-шашын", cold:"Өте төмен температура", attention:"Назар аудар", mountain:"Таудағы жағдайды тексер.", updated:"Жаңартылды", windLabel:"Жел", humidityLabel:"Ылғалдылық", error:"Болжам алынбады. Ресми дереккөздерді тексер." },
    en: { loading:"Loading…", noData:"No data", unknown:"Conditions unavailable", wind:"Strong wind", rain:"Precipitation", cold:"Very low temperature", attention:"Attention", mountain:"Check mountain conditions.", updated:"Updated", windLabel:"Wind", humidityLabel:"Humidity", error:"Could not retrieve the forecast. Check official sources." }
  };
  const descriptions = {
    ru: {0:"Ясно",1:"Преимущественно ясно",2:"Переменная облачность",3:"Пасмурно",45:"Туман",48:"Изморозь",51:"Лёгкая морось",53:"Морось",55:"Сильная морось",56:"Ледяная морось",57:"Сильная ледяная морось",61:"Небольшой дождь",63:"Дождь",65:"Сильный дождь",66:"Ледяной дождь",67:"Сильный ледяной дождь",71:"Небольшой снег",73:"Снег",75:"Сильный снег",77:"Снежные зёрна",80:"Ливень",81:"Сильный ливень",82:"Очень сильный ливень",85:"Снегопад",86:"Сильный снегопад",95:"Гроза",96:"Гроза с градом",99:"Сильная гроза с градом"},
    kk: {0:"Ашық",1:"Көбіне ашық",2:"Ала бұлтты",3:"Бұлтты",45:"Тұман",48:"Қырау",51:"Аздаған сіркіреме",53:"Сіркіреме",55:"Қатты сіркіреме",56:"Мұзды сіркіреме",57:"Қатты мұзды сіркіреме",61:"Аздаған жаңбыр",63:"Жаңбыр",65:"Қатты жаңбыр",66:"Мұзды жаңбыр",67:"Қатты мұзды жаңбыр",71:"Аздаған қар",73:"Қар",75:"Қатты қар",77:"Қар түйіршіктері",80:"Нөсер",81:"Қатты нөсер",82:"Өте қатты нөсер",85:"Қарлы боран",86:"Қатты қарлы боран",95:"Найзағай",96:"Бұршақ аралас найзағай",99:"Қатты найзағай"},
    en: {0:"Clear sky",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",48:"Rime fog",51:"Light drizzle",53:"Drizzle",55:"Heavy drizzle",56:"Freezing drizzle",57:"Heavy freezing drizzle",61:"Slight rain",63:"Rain",65:"Heavy rain",66:"Freezing rain",67:"Heavy freezing rain",71:"Slight snow",73:"Snow",75:"Heavy snow",77:"Snow grains",80:"Rain showers",81:"Heavy showers",82:"Violent showers",85:"Snow showers",86:"Heavy snow showers",95:"Thunderstorm",96:"Thunderstorm with hail",99:"Severe thunderstorm with hail"}
  };
  const t = weatherText[lang] || weatherText.ru;
  const weatherDescriptions = descriptions[lang] || descriptions.ru;

  $("weather-description").textContent = t.loading;
  $("weather-alert").classList.add("hidden");
  document.querySelector(".weather-details div:nth-child(1) span").textContent = t.windLabel;
  document.querySelector(".weather-details div:nth-child(2) span").textContent = t.humidityLabel;

  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=43.2389&longitude=76.945&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FAlmaty");
    if (!response.ok) throw new Error("Weather request failed");
    const data = await response.json();
    const c = data.current;

    nopeakCurrentWeather = {
      temperature: c.temperature_2m,
      feelsLike: c.apparent_temperature,
      wind: c.wind_speed_10m,
      humidity: c.relative_humidity_2m,
      precipitation: c.precipitation,
      weatherCode: c.weather_code,
      description: weatherDescriptions[c.weather_code] || t.unknown,
      updatedAt: new Date().toISOString(),
      source: "Open-Meteo",
      location: "Almaty"
    };

    $("weather-temp").textContent = `${Math.round(c.temperature_2m)}°`;
    $("weather-description").textContent = nopeakCurrentWeather.description;
    $("weather-wind").textContent = `${Math.round(c.wind_speed_10m)} km/h`;
    $("weather-humidity").textContent = `${c.relative_humidity_2m}%`;

    const warnings = [];
    if (c.wind_speed_10m >= 40) warnings.push(t.wind);
    if (c.precipitation > 0) warnings.push(t.rain);
    if (c.temperature_2m <= -15) warnings.push(t.cold);

    if (warnings.length) {
      $("weather-alert").textContent = `${t.attention}: ${warnings.join(", ")}. ${t.mountain}`;
      $("weather-alert").classList.remove("hidden");
    }

    const locale = lang === "kk" ? "kk-KZ" : lang === "en" ? "en-US" : "ru-RU";
    $("weather-update-time").textContent = `${t.updated}: ${new Date().toLocaleTimeString(locale, {hour:"2-digit", minute:"2-digit"})}`;

    renderRouteRiskIndicator();
  } catch (error) {
    console.error("Ошибка загрузки погоды:", error);
    nopeakCurrentWeather = null;
    $("weather-description").textContent = t.noData;
    $("weather-alert").textContent = t.error;
    $("weather-alert").classList.remove("hidden");
    renderRouteRiskIndicator();
  }
}

function renderRouteRiskIndicator() {
  const lang = localStorage.getItem("nopeak-language") || "ru";
  const copy = {
    ru: {
      choose:"Выбери маршрут для оценки", prompt:"Нажми на карточку маршрута — оценка учтёт его сложность, высоту, набор высоты и доступные погодные данные Алматы.",
      low:"Низкий", moderate:"Умеренный", high:"Высокий", extreme:"Критический",
      summary:["По доступным параметрам выраженные факторы риска не выявлены.","Есть факторы, требующие дополнительного внимания при подготовке.","Сочетание параметров может существенно усложнить маршрут.","Сочетание факторов указывает на повышенную опасность. Рассмотри отказ от выхода."],
      difficulty:["Сложность маршрута: лёгкая","Сложность маршрута: средняя","Сложность маршрута: высокая"],
      altitude:"Высота локации: около {value} м", gain:"Набор высоты: около {value} м",
      wind:"Сильный ветер в прогнозе Алматы", precip:"Осадки в прогнозе Алматы", cold:"Низкая температура в прогнозе Алматы", severe:"Неблагоприятное погодное явление в прогнозе Алматы",
      weatherMissing:"Нет актуальных погодных данных Алматы — погодная часть оценки не рассчитана.",
      disclaimer:"Ориентировочная модель по данным маршрута и погоде в городе Алматы. Не учитывает лавинную обстановку, состояние троп, закрытия, локальную погоду и реальные условия на высоте. Не является официальной оценкой безопасности."
    },
    kk: {
      choose:"Бағалау үшін маршрутты таңда", prompt:"Маршрут карточкасын бас — бағалау оның күрделілігін, биіктігін, биіктік өсімін және Алматының қолжетімді ауа райы деректерін ескереді.",
      low:"Төмен", moderate:"Орташа", high:"Жоғары", extreme:"Сыни",
      summary:["Қолжетімді параметрлер бойынша айқын қауіп факторлары анықталмады.","Дайындық кезінде назар аударуды қажет ететін факторлар бар.","Параметрлердің үйлесімі маршрутты едәуір қиындатуы мүмкін.","Факторлар қауіптіліктің жоғары екенін көрсетеді. Жорықтан бас тартуды қарастыр."],
      difficulty:["Маршрут күрделілігі: жеңіл","Маршрут күрделілігі: орташа","Маршрут күрделілігі: жоғары"],
      altitude:"Орын биіктігі: шамамен {value} м", gain:"Биіктік өсімі: шамамен {value} м",
      wind:"Алматы болжамында қатты жел", precip:"Алматы болжамында жауын-шашын", cold:"Алматы болжамында төмен температура", severe:"Алматы болжамында қолайсыз ауа райы құбылысы",
      weatherMissing:"Алматының өзекті ауа райы деректері жоқ — ауа райы бөлігі есептелмеді.",
      disclaimer:"Алматы қаласының ауа райы мен маршрут деректеріне негізделген шамамен модель. Қар көшкінін, соқпақ жағдайын, жабылуларды, жергілікті ауа райын және биіктіктегі нақты жағдайды қамтымайды. Ресми қауіпсіздік бағасы емес."
    },
    en: {
      choose:"Choose a route to assess", prompt:"Select a route card. The estimate will consider its difficulty, altitude, elevation gain and available Almaty city weather data.",
      low:"Low", moderate:"Moderate", high:"High", extreme:"Critical",
      summary:["No pronounced risk factors were identified in the available parameters.","Some factors require additional attention during preparation.","The combination of parameters may make the route substantially more difficult.","The combination of factors indicates elevated danger. Consider not setting out."],
      difficulty:["Route difficulty: easy","Route difficulty: moderate","Route difficulty: hard"],
      altitude:"Location altitude: about {value} m", gain:"Elevation gain: about {value} m",
      wind:"Strong wind in the Almaty forecast", precip:"Precipitation in the Almaty forecast", cold:"Low temperature in the Almaty forecast", severe:"Adverse weather event in the Almaty forecast",
      weatherMissing:"Current Almaty weather data is unavailable — the weather part was not calculated.",
      disclaimer:"An indicative model based on route data and Almaty city weather. It does not account for avalanche conditions, trail state, closures, local mountain weather or actual conditions at altitude. Not an official safety assessment."
    }
  };
  const t = copy[lang] || copy.ru;
  const route = selectedRiskRoute;

  if (!route) {
    $("risk-score").textContent = "—";
    $("risk-level").textContent = t.choose;
    $("risk-status").textContent = t.choose;
    $("risk-description").textContent = t.prompt;
    $("risk-factors").innerHTML = `<li>${escapeHtml(t.prompt)}</li>`;
    $("risk-meter-fill").style.width = "0%";
    const panel = document.querySelector(".risk-panel");
    if (panel) panel.dataset.risk = "unknown";
    const meter = document.querySelector(".risk-meter");
    if (meter) meter.setAttribute("aria-valuenow", "0");
    return;
  }

  const routeLocation = locations.find(loc =>
    loc.databaseId === route.location_id || loc.name === route.locations?.name
  );
  const altitude = Number(routeLocation?.altitude) || 0;
  const gain = Number(route.elevation_gain) || 0;
  const difficulty = String(route.difficulty || "").toLocaleLowerCase();
  let score = 0;
  const factors = [];

  if (difficulty.includes("слож") || difficulty.includes("hard") || difficulty.includes("күрделі")) {
    score += 20; factors.push(t.difficulty[2]);
  } else if (difficulty.includes("сред") || difficulty.includes("medium") || difficulty.includes("орташа")) {
    score += 12; factors.push(t.difficulty[1]);
  } else {
    score += 5; factors.push(t.difficulty[0]);
  }

  if (altitude >= 2500) { score += 15; factors.push(t.altitude.replace("{value}", altitude)); }
  else if (altitude >= 2200) { score += 10; factors.push(t.altitude.replace("{value}", altitude)); }
  else if (altitude >= 1800) { score += 5; factors.push(t.altitude.replace("{value}", altitude)); }

  if (gain >= 800) { score += 15; factors.push(t.gain.replace("{value}", gain)); }
  else if (gain >= 500) { score += 10; factors.push(t.gain.replace("{value}", gain)); }
  else if (gain >= 300) { score += 5; factors.push(t.gain.replace("{value}", gain)); }

  if (nopeakCurrentWeather) {
    const w = nopeakCurrentWeather;
    if (w.wind >= 40) { score += 20; factors.push(t.wind); }
    else if (w.wind >= 25) { score += 12; factors.push(t.wind); }
    if (w.precipitation > 5) { score += 15; factors.push(t.precip); }
    else if (w.precipitation > 0) { score += 8; factors.push(t.precip); }
    if (w.temperature <= -15) { score += 15; factors.push(t.cold); }
    else if (w.temperature <= -5) { score += 10; factors.push(t.cold); }
    if ([65,67,75,82,86,95,96,99].includes(w.weatherCode)) { score += 15; factors.push(t.severe); }
  } else {
    factors.push(t.weatherMissing);
  }

  score = Math.min(100, score);
  const level = score >= 75 ? "extreme" : score >= 50 ? "high" : score >= 25 ? "moderate" : "low";
  const labels = {low:t.low, moderate:t.moderate, high:t.high, extreme:t.extreme};
  const summaries = {low:t.summary[0], moderate:t.summary[1], high:t.summary[2], extreme:t.summary[3]};

  $("risk-score").textContent = String(score);
  $("risk-level").textContent = labels[level];
  $("risk-status").textContent = summaries[level];
  $("risk-description").textContent = t.disclaimer;
  $("risk-factors").innerHTML = (factors.length ? factors : [t.prompt]).map(item => `<li>${escapeHtml(item)}</li>`).join("");
  $("risk-meter-fill").style.width = `${score}%`;
  const panel = document.querySelector(".risk-panel");
  if (panel) panel.dataset.risk = level;
  const meter = document.querySelector(".risk-meter");
  if (meter) meter.setAttribute("aria-valuenow", String(score));
}

function renderEquipment() {
  const language = localStorage.getItem("nopeak-language") || "ru";
  const items = equipmentTranslations[language] || equipmentTranslations.ru;

  $("equipment-list").innerHTML = items.map(x =>
    `<div class="equipment-item">
      <strong>${x[0]} ${escapeHtml(x[1])}</strong>
      <span>${escapeHtml(x[2])}</span>
    </div>`
  ).join("");
}

function addMessage(text, type) {
  const div = document.createElement("div");

  div.className = `message ${type}-message`;
  div.dataset.originalText = text;
  div.dataset.originalLanguage =
    localStorage.getItem("nopeak-language") || "ru";

  const lines = String(text).split("\n");

  function formatInline(container, value) {
    const parts = value.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);

    parts.forEach(part => {
      if (part.startsWith("**") && part.endsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = part.slice(2, -2);
        container.appendChild(strong);

      } else if (part.startsWith("*") && part.endsWith("*")) {
        const em = document.createElement("em");
        em.textContent = part.slice(1, -1);
        container.appendChild(em);

      } else if (part.startsWith("`") && part.endsWith("`")) {
        const code = document.createElement("code");
        code.textContent = part.slice(1, -1);
        container.appendChild(code);

      } else {
        container.appendChild(document.createTextNode(part));
      }
    });
  }

  lines.forEach(line => {
    const trimmed = line.trim();

    if (!trimmed) return;

    // Заголовки Markdown: #, ##, ###
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);

    if (headingMatch) {
      const heading = document.createElement("h4");
      heading.className = "ai-message-heading";
      formatInline(heading, headingMatch[2]);
      div.appendChild(heading);
      return;
    }

    // Маркированные списки
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);

    if (bulletMatch) {
      const item = document.createElement("div");
      item.className = "ai-list-item";
      formatInline(item, bulletMatch[1]);
      div.appendChild(item);
      return;
    }

    // Нумерованные списки
    const numberMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);

    if (numberMatch) {
      const item = document.createElement("div");
      item.className = "ai-list-item";
      formatInline(item, trimmed);
      div.appendChild(item);
      return;
    }

    // Обычный текст
    const paragraph = document.createElement("div");
    paragraph.className = "ai-message-paragraph";
    formatInline(paragraph, trimmed);
    div.appendChild(paragraph);
  });

  $("ai-messages").appendChild(div);
  $("ai-messages").scrollTop = $("ai-messages").scrollHeight;
}

async function translateChatHistory(language) {
  const messages = [...$("ai-messages").children];

  if (!messages.length) return;

  const originalTexts = messages.map(message => {
    if (!message.dataset.originalText) {
      message.dataset.originalText = message.textContent;
      message.dataset.originalLanguage =
        localStorage.getItem("nopeak-language") || "ru";
    }

    return message.dataset.originalText;
  });

  const messagesToTranslate = [];
  const indexesToTranslate = [];

  messages.forEach((message, index) => {
    if (message.dataset.originalLanguage === language) {
      message.textContent = originalTexts[index];
    } else {
      messagesToTranslate.push(originalTexts[index]);
      indexesToTranslate.push(index);
    }
  });

  if (!messagesToTranslate.length) return;

  try {
    $("ai-status").textContent = "Перевод переписки…";

    const response = await fetch("/api/translate-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        weather: nopeakCurrentWeather,
        messages: messagesToTranslate,
        language
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Ошибка перевода.");
    }

    if (localStorage.getItem("nopeak-language") !== language) return;

    data.translations.forEach((translation, index) => {
      const message = messages[indexesToTranslate[index]];
      message.textContent = translation;
    });

    $("ai-messages").scrollTop = $("ai-messages").scrollHeight;

  } catch (error) {
    console.error("Ошибка перевода истории:", error);
    $("ai-status").textContent = "Не удалось перевести переписку.";
    return;
  }

  $("ai-status").textContent = "";
}
function openAIWindow() {
  const panel = document.querySelector(".ai-panel");
  panel.classList.remove("hidden", "ai-minimized");
  $("ai-launcher").classList.add("hidden");
  setTimeout(() => $("ai-question")?.focus(), 80);
}
function minimizeAIWindow(){
  document.querySelector(".ai-panel").classList.toggle("ai-minimized");
}
function closeAIWindow(){
  document.querySelector(".ai-panel").classList.add("hidden");
  $("ai-launcher").classList.remove("hidden");
}



function startLocationNarration(loc) {
  if (!loc) return;

  openAIWindow();

  const language = localStorage.getItem("nopeak-language") || "ru";
  const t = nopeakTranslations[language] || nopeakTranslations.ru;

  const loadingMessage = t.aiLocationLoading.replace("{name}", loc.name);

  const question = `Расскажи о локации ${loc.name}. Используй данные NOPEAK из базы: описание, высоту, сложность, маршруты и рекомендации по безопасности. Начни рассказ самостоятельно, не проси пользователя уточнять вопрос.`;

  addMessage(loadingMessage, "assistant");
  askAI(question, loc.name);
}


async function askAI(question, locationName = null) {
  const language = document.getElementById("language-select")?.value || "ru";

  $("ai-send").disabled = true;
  $("ai-status").textContent = "NOPEAK AI думает…";

  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
  message: question,
  language,
  weather: nopeakCurrentWeather,
  ...(locationName ? { locationName } : {}),
  ...(question.startsWith("[PREMIUM-ПЛАН]") ? {
    premiumFeature: "trip_plan"
  } : {})
})
    });

    const data = await r.json();

    if (!r.ok) throw Error(data.error || "Не удалось получить ответ.");

    addMessage(data.answer || "Не удалось получить ответ.", "assistant");
    $("ai-status").textContent = "";

  } catch (e) {
    addMessage(e.message || "NOPEAK AI временно недоступен. Попробуй позже.", "assistant");
    $("ai-status").textContent = "Проверь подключение к серверу.";

  } finally {
    $("ai-send").disabled = false;
  }
}



async function initAuth() {
  setUser(null);

  try {
    const response = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось проверить аккаунт.");
    }

    setUser(data.user || null);

  } catch (error) {
    console.error("Ошибка проверки аккаунта:", error);
    setUser(null);
  }
}



async function loadAccountFavorites() {
  if (!currentUser) return;

  const userId = currentUser.id;

  try {
    const response = await fetch("/api/favorites", {
      method: "GET",
      credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось загрузить избранное.");
    }

    if (!currentUser || currentUser.id !== userId) return;

    favorites = (data.favorites || [])
      .map(uuid => FAVORITE_LOCATION_IDS[uuid])
      .filter(Boolean);

    renderFavorites();
    renderRoutes();

  } catch (error) {
    console.error("Ошибка загрузки избранного:", error);
  }
}

function setUser(user) {
  currentUser = user;

  const lang = localStorage.getItem("nopeak-language") || "ru";

  const guestNames = {
    ru: "Гость",
    kk: "Қонақ",
    en: "Guest"
  };

  const guestProfileNames = {
    ru: "Гость NOPEAK",
    kk: "NOPEAK қонағы",
    en: "NOPEAK Guest"
  };

  $("account-label").textContent = user
    ? user.username
    : guestNames[lang];

  $("profile-name").textContent = user
    ? user.displayName
    : guestProfileNames[lang];

  const premiumActive =
    user &&
    user.plan === "premium" &&
    user.premiumExpiresAt &&
    new Date(user.premiumExpiresAt) > new Date();

  if (premiumActive) {
    const expiryDate = new Date(user.premiumExpiresAt)
      .toLocaleDateString(
        lang === "kk" ? "kk-KZ" : lang === "en" ? "en-US" : "ru-RU"
      );

    $("profile-plan").textContent =
      `NOPEAK Premium · до ${expiryDate}`;
  } else {
    $("profile-plan").textContent =
      lang === "kk" ? "Тегін қолжетімділік" :
      lang === "en" ? "Free access" :
      "Бесплатный доступ";
  }

  $("auth-open").classList.toggle("hidden", !!user);
  $("logout-button").classList.toggle("hidden", !user);

  if (user) {
    loadAccountFavorites();
  } else {
    favorites = [];
    renderFavorites();
    renderRoutes();
  }
}

async function activatePremium() {
  const button = $("premium-activate");
  const status = $("premium-status");

  if (!currentUser) {
    status.textContent = "Сначала войди в аккаунт.";
    openModal("auth-modal");
    return;
  }

  button.disabled = true;
  button.textContent = "Активируем...";
  status.textContent = "";

  try {
    const response = await fetch("/api/premium/activate", {
      method: "POST",
      credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось активировать Premium.");
    }

    currentUser = {
      ...currentUser,
      plan: data.plan,
      premiumExpiresAt: data.expiresAt
    };

    setUser(currentUser);

    status.textContent =
      "NOPEAK Premium активирован на 30 дней. Деньги не списывались.";

    button.textContent = "Premium активен";
    button.disabled = true;

  } catch (error) {
    console.error("Ошибка Premium:", error);
    status.textContent = error.message;
    button.disabled = false;
    button.textContent = "Попробовать снова";
  }
}



function openModal(id) {
  $(id).classList.remove("hidden");
}

function closeModal(id) {
  $(id).classList.add("hidden");
}

function setAuthMode(mode) {
  authMode = mode;

  $("login-tab").classList.toggle("active", mode === "login");
  $("signup-tab").classList.toggle("active", mode === "signup");

  $("auth-title").textContent =
    mode === "login" ? "Войти в NOPEAK" : "Создать аккаунт";

  $("auth-submit").textContent =
    mode === "login" ? "Войти" : "Зарегистрироваться";

  $("name-field").classList.toggle("hidden", mode === "login");

  $("auth-password").autocomplete =
    mode === "login" ? "current-password" : "new-password";

  $("auth-status").textContent = "";
}

async function handleAuth(e) {
  e.preventDefault();

  $("auth-submit").disabled = true;
  $("auth-status").textContent = "Подожди…";

  try {
    const displayName = $("auth-name").value.trim();
    const username = $("auth-email").value.trim().toLowerCase();
    const password = $("auth-password").value;

    const endpoint = authMode === "signup"
      ? "/api/auth/register"
      : "/api/auth/login";

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "same-origin",
      body: JSON.stringify({
        displayName,
        username,
        password
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось выполнить запрос.");
    }

    setUser(data.user);
    $("auth-status").textContent = data.message || "Готово.";

    closeModal("auth-modal");
    $("auth-form").reset();

  } catch (error) {
    $("auth-status").textContent =
      error.message || "Не удалось выполнить запрос.";
  } finally {
    $("auth-submit").disabled = false;
  }
}


async function logout() {
  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось выйти из аккаунта.");
    }

    setUser(null);

    favorites = [];
    renderFavorites();
    renderRoutes();

  } catch (error) {
    console.error("Ошибка выхода:", error);
    alert(error.message || "Не удалось выйти из аккаунта.");
  }
}



function initRescue() {
  $("get-rescue-location").addEventListener("click", () => {
    const lang = localStorage.getItem("nopeak-language") || "ru";
    const t = rescueTranslations[lang] || rescueTranslations.ru;

    if (!navigator.geolocation) {
      $("rescue-coordinates").textContent = t.unsupported;
      return;
    }

    $("rescue-coordinates").textContent = t.loading;

    navigator.geolocation.getCurrentPosition(
      pos => {
        rescueCoords = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        };

        $("rescue-coordinates").textContent =
          `${rescueCoords.lat.toFixed(6)}, ${rescueCoords.lon.toFixed(6)}`;
      },
      () => {
        $("rescue-coordinates").textContent = t.failed;
      },
      {
        enableHighAccuracy: true,
        timeout: 12000
      }
    );
  });

  $("copy-rescue-data").addEventListener("click", async () => {
    const lang = localStorage.getItem("nopeak-language") || "ru";
    const t = rescueTranslations[lang] || rescueTranslations.ru;

    const coords = rescueCoords
      ? `${rescueCoords.lat}, ${rescueCoords.lon}\nhttps://maps.google.com/?q=${rescueCoords.lat},${rescueCoords.lon}`
      : t.unknown;

    const value =
      `${t.emergency}\n${coords}\n${t.additional}: ${$("rescue-message").value}`;

    try {
      await navigator.clipboard.writeText(value);
      $("rescue-status").textContent = t.copied;
    } catch {
      $("rescue-status").textContent = t.copyFailed;
    }
  });
}

// ------------------------------
// НОВОСТНАЯ ЛЕНТА NOPEAK
// ------------------------------
async function loadNews() {
  const list = document.getElementById("news-list");
  const status = document.getElementById("news-status");
  if (!list || !status) return;
  const lang = localStorage.getItem("nopeak-language") || "ru";
  const labels = {
    ru: {loading:"Загружаем новости…", empty:"Пока не удалось получить публикации. Попробуй обновить позже.", error:"Не удалось загрузить новости. Проверь подключение и попробуй ещё раз.", read:"Читать первоисточник ↗", date:"Дата не указана"},
    kk: {loading:"Жаңалықтар жүктелуде…", empty:"Әзірге жарияланымдар алынбады. Кейінірек жаңартып көр.", error:"Жаңалықтарды жүктеу мүмкін болмады. Қосылымды тексер.", read:"Бастапқы дереккөзді оқу ↗", date:"Күні көрсетілмеген"},
    en: {loading:"Loading news…", empty:"No publications could be retrieved. Try refreshing later.", error:"Could not load news. Check your connection and try again.", read:"Read original source ↗", date:"Date unavailable"}
  };
  const t = labels[lang] || labels.ru;
  status.textContent = t.loading;
  try {
    const response = await fetch("/api/news", { headers: { "Accept": "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const items = Array.isArray(data.items) ? data.items : [];
    if (!items.length) { list.innerHTML = ""; status.textContent = t.empty; return; }
    list.innerHTML = items.map(item => {
      const title = escapeHtml(item.title || "NOPEAK News");
      const summary = escapeHtml(item.summary || "");
      const source = escapeHtml(item.source || "Источник");
      const date = escapeHtml(item.date || t.date);
      const url = /^https:\/\//i.test(item.url || "") ? item.url : "#";
      return `<article class="news-card"><div class="news-card-meta"><span class="news-card-source">${source}</span><time>${date}</time></div><h3>${title}</h3><p>${summary}</p><a href="${url}" target="_blank" rel="noopener noreferrer">${t.read}</a></article>`;
    }).join("");
    status.textContent = data.updatedAt ? `${lang === "en" ? "Updated" : lang === "kk" ? "Жаңартылды" : "Обновлено"}: ${new Date(data.updatedAt).toLocaleString(lang === "kk" ? "kk-KZ" : lang === "en" ? "en-US" : "ru-RU")}` : "";
  } catch (error) {
    console.error("Ошибка новостной ленты:", error);
    status.textContent = t.error;
  }
}

function initEvents(){
  $("search-button").addEventListener("click",searchLocation);
  $("location-search").addEventListener("keydown",e=>{if(e.key==="Enter")searchLocation();});
  $("my-location-button").addEventListener("click",()=>{
    if(!navigator.geolocation){$("my-location-status").textContent="Геолокация не поддерживается.";return;}
    $("my-location-status").textContent="Определяю местоположение…";
    navigator.geolocation.getCurrentPosition(p=>{
      const c=[p.coords.longitude,p.coords.latitude];
      map.flyTo({center:c,zoom:14,duration:1000});
      if(userLocationMarker)userLocationMarker.remove();
      const el=document.createElement("div");el.className="nopeak-map-marker";
      el.style.background="#367bd6";
      userLocationMarker=new maplibregl.Marker({element:el}).setLngLat(c).setPopup(new maplibregl.Popup().setText("Вы здесь")).addTo(map);
      $("my-location-status").textContent="Местоположение определено.";
    },()=>{$("my-location-status").textContent="Нет доступа к геолокации.";});
  });
  $("difficulty-filter").addEventListener("change",renderRoutes);
  $("sort-filter").addEventListener("change",renderRoutes);
  $("trails-button").addEventListener("click",loadTrails);
  $("slope-reset").addEventListener("click",resetSlope);
  $("refresh-weather").addEventListener("click",loadWeather);
  const newsRefresh = document.getElementById("refresh-news");
  if (newsRefresh) newsRefresh.addEventListener("click", loadNews);
  $("ai-form").addEventListener("submit",e=>{e.preventDefault();const q=$("ai-question").value.trim();if(!q)return;addMessage(q,"user");$("ai-question").value="";askAI(q);});
  $("ai-minimize").addEventListener("click",minimizeAIWindow);
  $("ai-close").addEventListener("click",closeAIWindow);
  $("ai-launcher").addEventListener("click",openAIWindow);
  $("auth-open").addEventListener("click",()=>openModal("auth-modal"));
  $("logout-button").addEventListener("click",logout);
  $("login-tab").addEventListener("click",()=>setAuthMode("login"));
  $("signup-tab").addEventListener("click",()=>setAuthMode("signup"));
  $("auth-form").addEventListener("submit",handleAuth);
  $("premium-open").addEventListener("click",()=>openModal("premium-modal"));
  $("premium-activate").addEventListener("click", activatePremium);
  $("premium-trip-plan").addEventListener("click", () => {
  const destination = $("ai-question").value.trim();

  if (!destination) {
    $("premium-trip-status").textContent =
      "Сначала напиши название маршрута или места в поле AI.";
    $("ai-question").focus();
    return;
  }

  const question =
    `[PREMIUM-ПЛАН] Составь подробный персональный план похода для маршрута: ${destination}. Включи подготовку, экипировку, оценку сложности, рекомендации по погоде и безопасности. Используй реальные данные NOPEAK и не выдумывай отсутствующую информацию.`;

  addMessage(`Создать персональный план похода: ${destination}`, "user");
  $("premium-trip-status").textContent = "Готовлю персональный план...";
  askAI(question);
});
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
  document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id);}));
}
document.addEventListener("DOMContentLoaded",()=>{
  initMap();
  renderFavorites();renderRoutes();renderEquipment();loadWeather();initAuth();initRescue();initEvents();setAuthMode("login");
  loadLocationsFromDatabase();
  loadNews();
});

// ===============================
// NOPEAK — СИСТЕМА ЯЗЫКОВ
// ===============================

const nopeakTranslations = {
  ru: {
    map: "Карта",
    routes: "Маршруты",
    ai: "NOPEAK AI",
    aiEyebrow: "ТВОЙ ПОМОЩНИК В ГОРАХ",
    aiTag: "AI-помощник",
    aiMinimize: "Свернуть",
    aiClose: "Скрыть",
    aiDescription: "Спроси о маршрутах, подготовке, снаряжении и безопасности. Помощник не заменяет официальные предупреждения и инструкции спасателей.",
    aiWelcome: "Привет! Я NOPEAK AI. Помогу разобраться с маршрутами Алматы, подготовкой к походу и безопасностью в горах. Что хочешь узнать?",
    aiPlaceholder: "Например: что взять на Кок-Жайляу?",
    aiSend: "Отправить",
    aiLocationLoading: "Открыта локация: {name}. NOPEAK AI готовит рассказ…",
    about: "О проекте",
    login: "Войти",
    logout: "Выйти",
    guest: "Гость",
    intro: "ИССЛЕДУЙ ГОРЫ АЛМАТЫ",
    title: "Ближе к вершинам.<br>Ближе к себе.",
    introText: "Планируй походы осознанно и проверяй важную информацию перед выходом.",
    find: "Найти место",
    search: "Например, Медеу",
    myLocation: "◎ Моё местоположение",
    favorites: "Избранное",
    noFavorites: "Пока нет сохранённых мест.",
    profile: "Профиль",
    free: "Бесплатный доступ",
    premium: "Узнать о Premium ↗",
    mapTitle: "Горные локации",
    routeTitle: "Построить маршрут",
    routeBuild: "Построить маршрут",
    routeSelect: "Выбрать две точки",
    routeSwap: "Поменять точки",
    routeClear: "Очистить",
    trails: "Показать тропы",
    routesTitle: "Маршруты и локации",
    equipment: "Снаряжение для похода",
    weather: "ПОГОДА В АЛМАТЫ",
    safety: "ПЕРЕД ВЫХОДОМ",
    emergency: "ЭКСТРЕННАЯ СИТУАЦИЯ",
    help: "Нужна помощь?",
    call: "SOS — ПОЗВОНИТЬ 112",
    refresh: "Обновить ↻",
    routeFrom: "От моего местоположения",
    routeSelectPoints: "Выбрать две точки",
    pedestrian: "Пешеходная навигация",
    mapEyebrow: "ИНТЕРАКТИВНАЯ КАРТА",
    mapAvailable: "Карта доступна",
    routeTest: "Показать тестовый маршрут Кок-Жайляу",
    mapLoaded: "Карта загружена. Локаций из базы NOPEAK: {count}.",
    selectStart: "Нажми на карту, чтобы выбрать начальную точку.",
    selectEnd: "Начало выбрано. Теперь выбери конечную точку.",
    bothSelected: "Обе точки выбраны. Можно строить маршрут.",
    selectBoth: "Сначала выбери начало и конец маршрута.",
    swapped: "Начало и конец маршрута поменялись местами. Нажми «Построить маршрут».",
    cleared: "Маршрут очищен. Можно построить новый.",
    geoUnsupported: "Геолокация не поддерживается.",
    geoLoading: "Определяю твоё местоположение...",
    destinationPrompt: "Начало маршрута установлено. Теперь нажми на карте, чтобы выбрать пункт назначения.",
    geoError: "Не удалось определить местоположение. Разреши доступ к геолокации в браузере.",
    firstElevationPoint: "Выбери первую точку",
    secondElevationPoint: "Выбери вторую точку",
    routesEyebrow: "ВЫБИРАЙ СВОЙ ПУТЬ",
    equipmentEyebrow: "ПОДГОТОВКА",
    difficultyLabel: "Сложность",
    anyDifficulty: "Любая сложность",
    easyOption: "Лёгкий",
    mediumOption: "Средний",
    hardOption: "Сложный",
    sortLabel: "Сортировка",
    sortDefault: "По умолчанию",
    sortAltitude: "По высоте",
    sortDistance: "По расстоянию",
    routeChooseMethod: "Выбери способ построения маршрута.",
    elevationLabel: "Высота точки",
    slopeLabel: "Перепад высот",
    slopeInitial: "Выбери две точки",
    slopeReset: "Сбросить",
    guestProfile: "Гость NOPEAK",
    safetyTitle: "ИНДИКАТОР РИСКА МАРШРУТА",
    riskStatus: "Выбери маршрут для оценки",
    riskDescription: "Оценка учитывает параметры выбранного маршрута и доступные погодные данные Алматы.",
    riskLow: "Низкий уровень",
    riskModerate: "Умеренный уровень",
    riskHigh: "Высокий уровень",
    riskExtreme: "Очень высокий уровень",
    riskUnavailable: "Нет данных",
    riskLowDescription: "Сейчас городские погодные показатели без выраженных сигналов риска.",
    riskModerateDescription: "Есть отдельные погодные факторы, требующие внимания.",
    riskHighDescription: "Несколько погодных факторов могут осложнить пребывание на улице.",
    riskExtremeDescription: "Выраженные неблагоприятные погодные факторы. Не полагайся на этот индекс при принятии решения о походе.",
    riskCityOnly: "Индекс рассчитан по погоде в Алматы, а не по условиям на горном маршруте.",
    riskNoFactors: "По используемым показателям выраженные факторы не выявлены.",
    riskNoData: "Погодные данные не получены.",
    riskUnavailableDescription: "Индекс не рассчитан: нет актуальных погодных данных.",
    riskWindHigh: "Сильный ветер (40 км/ч и выше)",
    riskWindModerate: "Заметный ветер (25–39 км/ч)",
    riskWindLight: "Умеренный ветер (15–24 км/ч)",
    riskPrecipHigh: "Интенсивные осадки",
    riskPrecip: "Осадки",
    riskColdHigh: "Очень низкая температура (−15 °C и ниже)",
    riskCold: "Низкая температура (−5 °C и ниже)",
    riskNearZero: "Температура около нуля или ниже",
    riskHumidity: "Высокая влажность (90% и выше)",
    riskSevereWeather: "Неблагоприятный погодный код (сильные осадки или гроза)",
    safetyTip1: "Сообщи близким свой маршрут",
    safetyTip2: "Проверь прогноз и предупреждения",
    safetyTip3: "Не выходи за пределы своих возможностей",
    emergencyTitle: "ЭКСТРЕННАЯ СИТУАЦИЯ",
    emergencyText: "При угрозе жизни или здоровью звони в экстренную службу.",
    call112: "SOS — ПОЗВОНИТЬ 112",
    getCoordinates: "Определить координаты",
    coordinatesUnknown: "Координаты не определены.",
    rescuePlaceholder: "Дополнительная информация для спасателей (необязательно)",
    copyRescue: "Скопировать данные",
    rescueDisclaimer: "NOPEAK не отправляет автоматический сигнал спасателям. Позвони 112 самостоятельно.",
    footerTagline: "Ближе к вершинам. Ближе к себе.",
    footerDisclaimer: "Информация носит справочный характер. Проверяй официальные предупреждения перед походом.",
  },

  kk: {
    map: "Карта",
    routes: "Маршруттар",
    ai: "NOPEAK AI",
    aiEyebrow: "СЕНІҢ ТАУДАҒЫ КӨМЕКШІҢ",
    aiTag: "AI-көмекші",
    aiMinimize: "Жинау",
    aiClose: "Жасыру",
    aiDescription: "Маршруттар, дайындық, жабдықтар және қауіпсіздік туралы сұра. Көмекші ресми ескертулер мен құтқарушылардың нұсқауларын алмастырмайды.",
    aiWelcome: "Сәлем! Мен NOPEAK AI-мын. Алматы маршруттары, жорыққа дайындық және таудағы қауіпсіздік туралы көмектесемін. Не білгің келеді?",
    aiPlaceholder: "Мысалы: Көк-Жайлауға не алу керек?",
    aiSend: "Жіберу",
    aiLocationLoading: "Орын ашылды: {name}. NOPEAK AI мәлімет дайындауда…",
    about: "Жоба туралы",
    login: "Кіру",
    logout: "Шығу",
    guest: "Қонақ",
    intro: "АЛМАТЫ ТАУЛАРЫН ЗЕРТТЕ",
    title: "Шыңдарға жақын.<br>Өзіңе жақын.",
    introText: "Жорықтарды жоспарлап, жолға шықпас бұрын маңызды ақпаратты тексер.",
    find: "Орынды табу",
    search: "Мысалы, Медеу",
    myLocation: "◎ Менің орналасқан жерім",
    favorites: "Таңдаулылар",
    noFavorites: "Әзірге сақталған орындар жоқ.",
    profile: "Профиль",
    free: "Тегін қолжетімділік",
    premium: "Premium туралы білу ↗",
    mapTitle: "Тау орындары",
    routeTitle: "Маршрут құру",
    routeBuild: "Маршрут құру",
    routeSelect: "Екі нүктені таңдау",
    routeSwap: "Нүктелерді ауыстыру",
    routeClear: "Тазалау",
    trails: "Соқпақтарды көрсету",
    routesTitle: "Маршруттар мен орындар",
    equipment: "Жорыққа арналған жабдық",
    weather: "АЛМАТЫДАҒЫ АУА РАЙЫ",
    safety: "ЖОЛҒА ШЫҚПАС БҰРЫН",
    emergency: "ТӨТЕНШЕ ЖАҒДАЙ",
    help: "Көмек қажет пе?",
    call: "SOS — 112 ҚОҢЫРАУ ШАЛУ",
    refresh: "Жаңарту ↻",
    routeFrom: "Менің орналасқан жерімнен",
    routeSelectPoints: "Екі нүктені таңдау",
    pedestrian: "Жаяу жүргіншілер навигациясы",
    mapEyebrow: "ИНТЕРАКТИВТІ КАРТА",
    mapAvailable: "Карта қолжетімді",
    routeTest: "Көк-Жайлау сынақ маршрутын көрсету",
    mapLoaded: "Карта жүктелді. NOPEAK дерекқорындағы орындар саны: {count}.",
    selectStart: "Бастапқы нүктені таңдау үшін картаға бас.",
    selectEnd: "Бастапқы нүкте таңдалды. Енді соңғы нүктені таңда.",
    bothSelected: "Екі нүкте де таңдалды. Маршрутты құруға болады.",
    selectBoth: "Алдымен маршруттың басталу және аяқталу нүктелерін таңда.",
    swapped: "Маршруттың басталу және аяқталу нүктелері ауыстырылды. «Маршрут құру» түймесін бас.",
    cleared: "Маршрут тазартылды. Жаңа маршрут құруға болады.",
    geoUnsupported: "Геолокацияға қолдау көрсетілмейді.",
    geoLoading: "Орналасқан жерің анықталуда...",
    destinationPrompt: "Маршруттың басталу нүктесі орнатылды. Енді межелі орынды таңдау үшін картаға бас.",
    geoError: "Орналасқан жерді анықтау мүмкін болмады. Браузерде геолокацияға рұқсат бер.",
    firstElevationPoint: "Бірінші нүктені таңда",
    secondElevationPoint: "Екінші нүктені таңда",
    routesEyebrow: "ӨЗ ЖОЛЫҢДЫ ТАҢДА",
    equipmentEyebrow: "ДАЙЫНДЫҚ",
    difficultyLabel: "Күрделілігі",
    anyDifficulty: "Кез келген күрделілік",
    easyOption: "Оңай",
    mediumOption: "Орташа",
    hardOption: "Күрделі",
    sortLabel: "Сұрыптау",
    sortDefault: "Әдепкі бойынша",
    sortAltitude: "Биіктігі бойынша",
    sortDistance: "Қашықтығы бойынша",
    routeChooseMethod: "Маршрут құру әдісін таңда.",
    elevationLabel: "Нүктенің биіктігі",
    slopeLabel: "Биіктік айырмасы",
    slopeInitial: "Екі нүктені таңда",
    slopeReset: "Тазарту",
    guestProfile: "NOPEAK қонағы",
    safetyTitle: "МАРШРУТ ҚАУПІ ИНДИКАТОРЫ",
    riskStatus: "Бағалау үшін маршрутты таңда",
    riskDescription: "Бағалау таңдалған маршрут параметрлері мен Алматының қолжетімді ауа райы деректерін ескереді.",
    riskLow: "Төмен деңгей",
    riskModerate: "Орташа деңгей",
    riskHigh: "Жоғары деңгей",
    riskExtreme: "Өте жоғары деңгей",
    riskUnavailable: "Деректер жоқ",
    riskLowDescription: "Қаладағы ауа райы көрсеткіштерінде айқын қауіп белгілері жоқ.",
    riskModerateDescription: "Назар аударуды қажет ететін жекелеген ауа райы факторлары бар.",
    riskHighDescription: "Бірнеше ауа райы факторы сыртта болуды қиындатуы мүмкін.",
    riskExtremeDescription: "Қолайсыз ауа райы факторлары айқын. Жорық туралы шешімде бұл индекске ғана сүйенбе.",
    riskCityOnly: "Индекс Алматы қаласының ауа райы бойынша есептелді, тау маршрутының жағдайын көрсетпейді.",
    riskNoFactors: "Қолданылған көрсеткіштер бойынша айқын факторлар анықталмады.",
    riskNoData: "Ауа райы деректері алынбады.",
    riskUnavailableDescription: "Ағымдағы ауа райы деректері жоқ болғандықтан индекс есептелмеді.",
    riskWindHigh: "Қатты жел (40 км/сағ және жоғары)",
    riskWindModerate: "Едәуір жел (25–39 км/сағ)",
    riskWindLight: "Қалыпты жел (15–24 км/сағ)",
    riskPrecipHigh: "Қарқынды жауын-шашын",
    riskPrecip: "Жауын-шашын",
    riskColdHigh: "Өте төмен температура (−15 °C және төмен)",
    riskCold: "Төмен температура (−5 °C және төмен)",
    riskNearZero: "Температура нөлге жақын немесе төмен",
    riskHumidity: "Жоғары ылғалдылық (90% және жоғары)",
    riskSevereWeather: "Қолайсыз ауа райы коды (қатты жауын-шашын немесе найзағай)",
    safetyTip1: "Маршрутыңды жақындарыңа хабарла",
    safetyTip2: "Ауа райы болжамы мен ескертулерді тексер",
    safetyTip3: "Мүмкіндіктеріңді асыра бағалама",
    emergencyTitle: "ТӨТЕНШЕ ЖАҒДАЙ",
    needHelp: "Көмек керек пе?",
    emergencyText: "Өмірге немесе денсаулыққа қауіп төнсе, жедел қызметке қоңырау шал.",
    call112: "SOS — 112 НӨМІРІНЕ ҚОҢЫРАУ",
    getCoordinates: "Координаттарды анықтау",
    coordinatesUnknown: "Координаттар анықталмаған.",
    rescuePlaceholder: "Құтқарушыларға арналған қосымша ақпарат (міндетті емес)",
    copyRescue: "Деректерді көшіру",
    rescueDisclaimer: "NOPEAK құтқарушыларға автоматты түрде хабарлама жібермейді. 112 нөміріне өзің қоңырау шал.",
    footerTagline: "Шыңдарға жақын. Өзіңе жақын.",
    footerDisclaimer: "Ақпарат анықтамалық сипатта. Жорыққа шықпас бұрын ресми ескертулерді тексер.",
  },

  en: {
    map: "Map",
    routes: "Routes",
    ai: "NOPEAK AI",
    aiEyebrow: "YOUR MOUNTAIN ASSISTANT",
    aiTag: "AI assistant",
    aiMinimize: "Minimize",
    aiClose: "Hide",
    aiDescription: "Ask about routes, preparation, equipment, and safety. The assistant does not replace official warnings or instructions from rescue services.",
    aiWelcome: "Hi! I'm NOPEAK AI. I can help you explore Almaty routes, prepare for hikes, and stay safe in the mountains. What would you like to know?",
    aiPlaceholder: "For example: What should I bring to Kok-Zhailau?",
    aiSend: "Send",
    aiLocationLoading: "Location opened: {name}. NOPEAK AI is preparing a description…",
    about: "About",
    login: "Log in",
    logout: "Log out",
    guest: "Guest",
    intro: "EXPLORE THE MOUNTAINS OF ALMATY",
    title: "Closer to the peaks.<br>Closer to yourself.",
    introText: "Plan your hikes mindfully and check important information before setting out.",
    find: "Find a location",
    search: "For example, Medeu",
    myLocation: "◎ My location",
    favorites: "Favorites",
    noFavorites: "No saved places yet.",
    profile: "Profile",
    free: "Free access",
    premium: "Discover Premium ↗",
    mapTitle: "Mountain locations",
    routeTitle: "Plan a route",
    routeBuild: "Build route",
    routeSelect: "Select two points",
    routeSwap: "Swap points",
    routeClear: "Clear",
    trails: "Show trails",
    routesTitle: "Routes and locations",
    equipment: "Hiking equipment",
    weather: "WEATHER IN ALMATY",
    safety: "BEFORE YOU GO",
    emergency: "EMERGENCY",
    help: "Need help?",
    call: "SOS — CALL 112",
    refresh: "Refresh ↻",
    routeFrom: "From my location",
    routeSelectPoints: "Select two points",
    pedestrian: "Pedestrian navigation",
    mapEyebrow: "INTERACTIVE MAP",
    mapAvailable: "Map available",
    routeTest: "Show Kok-Zhailau test route",
    mapLoaded: "Map loaded. Locations in NOPEAK database: {count}.",
    selectStart: "Click on the map to choose a starting point.",
    selectEnd: "Starting point selected. Now choose the destination.",
    bothSelected: "Both points are selected. You can build the route.",
    selectBoth: "Choose the start and end points of the route first.",
    swapped: "The route's start and end points have been swapped. Click “Build route”.",
    cleared: "Route cleared. You can build a new one.",
    geoUnsupported: "Geolocation is not supported.",
    geoLoading: "Finding your location...",
    destinationPrompt: "Starting point set. Now click on the map to choose your destination.",
    geoError: "Could not determine your location. Allow geolocation access in your browser.",
    firstElevationPoint: "Select the first point",
    secondElevationPoint: "Select the second point",
    routesEyebrow: "CHOOSE YOUR OWN PATH",
    equipmentEyebrow: "PREPARATION",
    difficultyLabel: "Difficulty",
    anyDifficulty: "Any difficulty",
    easyOption: "Easy",
    mediumOption: "Moderate",
    hardOption: "Hard",
    sortLabel: "Sort",
    sortDefault: "Default",
    sortAltitude: "By altitude",
    sortDistance: "By distance",
    routeChooseMethod: "Choose a route building method.",
    elevationLabel: "Point elevation",
    slopeLabel: "Elevation difference",
    slopeInitial: "Select two points",
    slopeReset: "Reset",
    guestProfile: "NOPEAK Guest",
    safetyTitle: "ROUTE RISK INDICATOR",
    riskStatus: "Choose a route to assess",
    riskDescription: "The estimate uses the selected route parameters and available Almaty weather data.",
    riskLow: "Low level",
    riskModerate: "Moderate level",
    riskHigh: "High level",
    riskExtreme: "Very high level",
    riskUnavailable: "No data",
    riskLowDescription: "Current city weather indicators show no pronounced risk signals.",
    riskModerateDescription: "Some weather factors require attention.",
    riskHighDescription: "Several weather factors may make being outdoors more difficult.",
    riskExtremeDescription: "Pronounced adverse weather factors. Do not rely on this index alone when deciding whether to hike.",
    riskCityOnly: "This index uses weather in Almaty city, not conditions on a mountain route.",
    riskNoFactors: "No pronounced factors were detected in the indicators used.",
    riskNoData: "Weather data was not received.",
    riskUnavailableDescription: "The index could not be calculated because current weather data is unavailable.",
    riskWindHigh: "Strong wind (40 km/h or higher)",
    riskWindModerate: "Notable wind (25–39 km/h)",
    riskWindLight: "Moderate wind (15–24 km/h)",
    riskPrecipHigh: "Heavy precipitation",
    riskPrecip: "Precipitation",
    riskColdHigh: "Very low temperature (−15 °C or lower)",
    riskCold: "Low temperature (−5 °C or lower)",
    riskNearZero: "Temperature near or below zero",
    riskHumidity: "High humidity (90% or higher)",
    riskSevereWeather: "Adverse weather code (heavy precipitation or thunderstorm)",
    safetyTip1: "Share your route with someone close to you",
    safetyTip2: "Check the forecast and warnings",
    safetyTip3: "Stay within your abilities",
    emergencyTitle: "EMERGENCY",
    needHelp: "Need help?",
    emergencyText: "If your life or health is in danger, call emergency services.",
    call112: "SOS — CALL 112",
    getCoordinates: "Get coordinates",
    coordinatesUnknown: "Coordinates not determined.",
    rescuePlaceholder: "Additional information for rescuers (optional)",
    copyRescue: "Copy information",
    rescueDisclaimer: "NOPEAK does not automatically alert rescuers. Call 112 yourself.",
    footerTagline: "Closer to the peaks. Closer to yourself.",
    footerDisclaimer: "This information is for reference only. Check official warnings before hiking.",
  }
};

function setNopeakLanguage(language) {
  const t = nopeakTranslations[language] || nopeakTranslations.ru;

  document.documentElement.lang =
    language === "kk" ? "kk" : language;

  const translations = {
    'nav a[href="#map-section"]': t.map,
    'nav a[href="#routes-section"]': t.routes,
    'nav a[href="#assistant-section"]': t.ai,
    'nav a[href="#about"]': t.about,
    'nav a[href="#news-section"]': t.news || (language === 'kk' ? 'Жаңалықтар' : language === 'en' ? 'News' : 'Новости'),
    '#auth-open': t.login,
    '#logout-button': t.logout,
    '#account-label': t.guest,
    '.sidebar-intro .eyebrow': t.intro,
    '.sidebar-intro h1': t.title,
    '.sidebar-intro > p:last-child': t.introText,
    '.side-section:nth-of-type(1) h2': t.find,
    '#location-search': t.search,
    '#my-location-button': t.myLocation,
    '.side-section:nth-of-type(2) h2': t.favorites,
    '#favorites-list .muted': t.noFavorites,
    '.side-section:nth-of-type(3) h2': t.profile,
    '#profile-plan': t.free,
    '#premium-open': t.premium,
    '#map-section .panel-heading h2': t.mapTitle,
    '.route-planner-heading h3': t.routeTitle,
    '#route-build': t.routeBuild,
    '#route-from-location': t.routeFrom,
    '#route-select-points': t.routeSelectPoints,
    '.route-planner-heading .small-note': t.pedestrian,
    '#map-section .eyebrow': t.mapEyebrow,
    '#map-section .live-label': t.mapAvailable,
    '#route-test-gpx': t.routeTest,
    '#route-select-points': t.routeSelect,
    '#route-swap': t.routeSwap,
    '#route-clear': t.routeClear,
    '#route-status': t.routeChooseMethod,
    '.terrain-results > div:first-child span': t.elevationLabel,
    '.terrain-results > div:nth-child(2) span': t.slopeLabel,
    '#slope-result': t.slopeInitial,
    '#slope-reset': t.slopeReset,
    '#trails-button': t.trails,
    '#routes-section .panel-heading h2': t.routesTitle,
    '#routes-section .panel-heading .eyebrow': t.routesEyebrow,
    '#equipment-section .panel-heading h2': t.equipment,
    '#equipment-section .eyebrow': t.equipmentEyebrow,
    '.weather-panel .eyebrow': t.weather,
    '.safety-panel .eyebrow': t.safety,
    '.rescue-panel .eyebrow': t.emergency,
    '.rescue-panel h2': t.help,
    '.rescue-panel a.button': t.call,
    '#refresh-weather': t.refresh,
    '.footer-tagline': t.footerTagline,
    '.footer-disclaimer': t.footerDisclaimer,
    '.safety-panel .eyebrow': t.safetyTitle,
    '#risk-status': t.riskStatus,
    '#risk-description': t.riskDescription,
    '.safety-list li:nth-child(1)': t.safetyTip1,
    '.safety-list li:nth-child(2)': t.safetyTip2,
    '.safety-list li:nth-child(3)': t.safetyTip3,
    '.rescue-panel .eyebrow': t.emergencyTitle,
    '.rescue-panel h2': t.needHelp,
    '.rescue-panel > p:not(.small-note):not(.disclaimer)': t.emergencyText,
    '.rescue-panel a.button': t.call112,
    '#get-rescue-location': t.getCoordinates,
    '#rescue-coordinates': t.coordinatesUnknown,
    '#rescue-message': t.rescuePlaceholder,
    '#copy-rescue-data': t.copyRescue,
    '.rescue-panel .disclaimer': t.rescueDisclaimer
  };
    // Перевод окна NOPEAK AI
  const aiEyebrow = document.querySelector(
    '#assistant-section .panel-heading .eyebrow'
  );
  const aiTag = document.querySelector('#assistant-section .ai-tag');
  const aiMinimize = document.querySelector('#ai-minimize');
  const aiClose = document.querySelector('#ai-close');
  const aiDescription = document.querySelector(
    '#assistant-section > p.muted'
  );
  const aiWelcome = document.querySelector(
    '#ai-messages .assistant-message'
  );
  const aiQuestion = document.querySelector('#ai-question');
  const aiSend = document.querySelector('#ai-send');

  if (aiEyebrow) aiEyebrow.textContent = t.aiEyebrow;
  if (aiTag) aiTag.textContent = t.aiTag;

  if (aiMinimize) {
    aiMinimize.title = t.aiMinimize;
    aiMinimize.setAttribute('aria-label', t.aiMinimize);
  }

  if (aiClose) {
    aiClose.title = t.aiClose;
    aiClose.setAttribute('aria-label', t.aiClose);
  }

  if (aiDescription) aiDescription.textContent = t.aiDescription;

  // Меняем приветствие, только если пользователь ещё не начал диалог
  const aiMessages = document.querySelector('#ai-messages');

  if (
    aiWelcome &&
    aiMessages &&
    aiMessages.children.length === 1
  ) {
    aiWelcome.textContent = t.aiWelcome;
  }

  if (aiQuestion) aiQuestion.placeholder = t.aiPlaceholder;
  if (aiSend) aiSend.textContent = t.aiSend;

  Object.entries(translations).forEach(([selector, value]) => {
    const element = document.querySelector(selector);
    if (!element) return;

    if (selector === '.sidebar-intro h1') {
      element.innerHTML = value;
    } else if (selector === '#location-search') {
      element.placeholder = value;
    } else {
      element.textContent = value;
    }
  });

  if (!currentUser) {
  $("profile-name").textContent = t.guestProfile;
}

  const difficultyFilter = $("difficulty-filter");
  difficultyFilter.setAttribute("aria-label", t.difficultyLabel);
  difficultyFilter.options[0].textContent = t.anyDifficulty;
  difficultyFilter.options[1].textContent = t.easyOption;
  difficultyFilter.options[2].textContent = t.mediumOption;
  difficultyFilter.options[3].textContent = t.hardOption;

  const sortFilter = $("sort-filter");
  sortFilter.setAttribute("aria-label", t.sortLabel);
  sortFilter.options[0].textContent = t.sortDefault;
  sortFilter.options[1].textContent = t.sortAltitude;
  sortFilter.options[2].textContent = t.sortDistance;

  const aboutContent = {
    ru: {
      eyebrow: "О ПРОЕКТЕ", title: "NOPEAK — цифровой помощник для гор Алматы",
      intro: "NOPEAK — интерактивная платформа для подготовки к пешим маршрутам в горах Алматы. Проект объединяет карту горных локаций, сведения о маршрутах, погодную информацию и AI-помощника в одном интерфейсе.",
      cards: [["Карта и локации","Поиск мест, просмотр точек на карте и изучение высоты."],["Маршруты","Просмотр доступных описаний, расстояний, продолжительности и набора высоты."],["Подготовка","Список базового снаряжения и ориентировочная оценка факторов риска маршрута."],["NOPEAK AI","Ответы на вопросы о маршрутах, экипировке и подготовке к походу."]],
      note: "NOPEAK носит информационный характер и не заменяет официальные прогнозы, предупреждения, сведения о закрытии маршрутов и инструкции спасательных служб."
    },
    kk: {
      eyebrow: "ЖОБА ТУРАЛЫ", title: "NOPEAK — Алматы тауларына арналған цифрлық көмекші",
      intro: "NOPEAK — Алматы тауларындағы жаяу маршруттарға дайындалуға арналған интерактивті платформа. Жоба тау орындарының картасын, маршруттар туралы мәліметтерді, ауа райы ақпаратын және AI көмекшісін біріктіреді.",
      cards: [["Карта және орындар","Орындарды іздеу, картадан нүктелерді көру және биіктікті зерттеу."],["Маршруттар","Маршрут сипаттамаларын, қашықтықты, ұзақтығын және биіктік өсімін қарау."],["Дайындық","Қажетті жабдықтар тізімі және маршрут қауіп факторларын шамамен бағалау."],["NOPEAK AI","Маршруттар, жабдықтар және жорыққа дайындық туралы жауаптар."]],
      note: "NOPEAK ақпараттық сипатта. Ол ресми болжамдарды, ескертулерді, маршруттардың жабылуы туралы мәліметтерді және құтқару қызметінің нұсқауларын алмастырмайды."
    },
    en: {
      eyebrow: "ABOUT THE PROJECT", title: "NOPEAK — a digital guide to the mountains of Almaty",
      intro: "NOPEAK is an interactive platform for preparing for hiking routes in the mountains around Almaty. It brings together a mountain location map, route information, weather data and an AI assistant.",
      cards: [["Map and locations","Find places, view map points and explore elevation."],["Routes","Review available route descriptions, distances, durations and elevation gain."],["Preparation","A basic equipment checklist and an indicative route risk assessment."],["NOPEAK AI","Answers about routes, equipment and hiking preparation."]],
      note: "NOPEAK is informational and does not replace official forecasts, warnings, route-closure information or instructions from rescue services."
    }
  };
  const about = aboutContent[language] || aboutContent.ru;
  const aboutSection = document.querySelector("#about");
  if (aboutSection) {
    aboutSection.querySelector(".eyebrow").textContent = about.eyebrow;
    aboutSection.querySelector("h2").textContent = about.title;
    aboutSection.querySelector(":scope > p:not(.eyebrow)").textContent = about.intro;
    aboutSection.querySelectorAll(".about-grid article").forEach((card, index) => {
      card.querySelector("strong").textContent = about.cards[index][0];
      card.querySelector("span").textContent = about.cards[index][1];
    });
    aboutSection.querySelector(".about-note").textContent = about.note;
  }
  translateChatHistory(language);
  renderEquipment();
  renderRoutes();
  loadWeather();
  if (databaseLocationsLoaded) {
  $("trails-status").textContent = t.mapLoaded.replace("{count}", locations.length);
}
  Object.entries(markers).forEach(([id, marker]) => {
  const loc = locations.find(x => x.id === id);

  if (loc && marker.getPopup()) {
    marker.getPopup().setHTML(popupHtml(loc));
  }
});
}

const languageSelect = document.getElementById("language-select");

if (languageSelect) {
  const savedLanguage =
    localStorage.getItem("nopeak-language") || "ru";

  languageSelect.value = savedLanguage;
  setNopeakLanguage(savedLanguage);

  languageSelect.addEventListener("change", () => {
  setNopeakLanguage(languageSelect.value);
  applyRescueLanguage(languageSelect.value);
});
}

const rescueTranslations = {
  ru: {
    title: "Нужна помощь?",
    description: "При угрозе жизни или здоровью звони в экстренную службу.",
    call: "SOS — ПОЗВОНИТЬ 112",
    location: "Определить координаты",
    coordinates: "Координаты не определены.",
    message: "Дополнительная информация для спасателей (необязательно)",
    copy: "Скопировать данные",
    disclaimer: "NOPEAK не отправляет автоматический сигнал спасателям. Позвони 112 самостоятельно.",
    unsupported: "Геолокация не поддерживается.",
    loading: "Определяю координаты…",
    failed: "Не удалось определить координаты. Проверь разрешение браузера.",
    copied: "Данные скопированы. Самостоятельно передай их службе 112.",
    copyFailed: "Не удалось скопировать. Выдели данные вручную.",
    emergency: "Данные для экстренного обращения",
    unknown: "Координаты не определены",
    additional: "Дополнительно"
  },
  kk: {
    title: "Көмек қажет пе?",
    description: "Өмірге немесе денсаулыққа қауіп төнсе, жедел қызметке қоңырау шал.",
    call: "SOS — 112 ҚОҢЫРАУ ШАЛУ",
    location: "Координаттарды анықтау",
    coordinates: "Координаттар анықталмаған.",
    message: "Құтқарушыларға арналған қосымша ақпарат (міндетті емес)",
    copy: "Деректерді көшіру",
    disclaimer: "NOPEAK құтқарушыларға автоматты түрде сигнал жібермейді. 112 нөміріне өзің қоңырау шал.",
    unsupported: "Геолокацияға қолдау көрсетілмейді.",
    loading: "Координаттар анықталуда…",
    failed: "Координаттарды анықтау мүмкін болмады. Браузер рұқсатын тексер.",
    copied: "Деректер көшірілді. Оларды 112 қызметіне өзің жібер.",
    copyFailed: "Көшіру мүмкін болмады. Деректерді қолмен белгіле.",
    emergency: "Төтенше жағдайға арналған деректер",
    unknown: "Координаттар анықталмаған",
    additional: "Қосымша"
  },
  en: {
    title: "Need help?",
    description: "If your life or health is in danger, call emergency services.",
    call: "SOS — CALL 112",
    location: "Get coordinates",
    coordinates: "Coordinates not determined.",
    message: "Additional information for rescuers (optional)",
    copy: "Copy information",
    disclaimer: "NOPEAK does not automatically alert rescue services. Call 112 yourself.",
    unsupported: "Geolocation is not supported.",
    loading: "Getting coordinates…",
    failed: "Could not determine coordinates. Check your browser permissions.",
    copied: "Information copied. Send it to emergency service 112 yourself.",
    copyFailed: "Could not copy. Select the information manually.",
    emergency: "Emergency information",
    unknown: "Coordinates not determined",
    additional: "Additional information"
  }
};

function applyRescueLanguage(language) {
  const t = rescueTranslations[language] || rescueTranslations.ru;

  document.querySelector(".rescue-panel h2").textContent = t.title;
  document.querySelector(".rescue-panel h2 + p").textContent = t.description;
  document.querySelector(".rescue-panel .button-danger").textContent = t.call;
  $("get-rescue-location").textContent = t.location;
  $("rescue-message").placeholder = t.message;
  $("copy-rescue-data").textContent = t.copy;
  document.querySelector(".rescue-panel .disclaimer").textContent = t.disclaimer;

  if (!rescueCoords) {
    $("rescue-coordinates").textContent = t.coordinates;
  }
}
const currentLanguage = localStorage.getItem("nopeak-language") || "ru";
applyRescueLanguage(currentLanguage);
// Переключение дневной и ночной темы NOPEAK
const themeToggle = document.getElementById("theme-toggle");

function applyNopeakTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");

  if (themeToggle) {
    themeToggle.textContent = theme === "light" ? "☀️" : "🌙";
    themeToggle.setAttribute(
      "aria-label",
      theme === "light" ? "Включить ночную тему" : "Включить дневную тему"
    );
  }

  localStorage.setItem("nopeak-theme", theme);
}

const savedTheme = localStorage.getItem("nopeak-theme") || "dark";
applyNopeakTheme(savedTheme);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("light-theme")
      ? "dark"
      : "light";

    applyNopeakTheme(nextTheme);
  });
}