/* =====================================================
   GEOportal moderno - lógica funcional
   Archivo: script.js
   ===================================================== */

// =====================================================
// CONFIGURACIÓN DE VISTA INICIAL
// =====================================================

const VISTA_INICIAL = [4.58950572, -74.10444805];
const ZOOM_INICIAL = 16;


// =====================================================
// CONFIGURACIÓN SUPABASE
// =====================================================

const SUPABASE_REST_URL = "https://jaczsrnblzbngzrdksqv.supabase.co/rest/v1/";

const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImphY3pzcm5ibHpibmd6cmRrc3F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTc4MTksImV4cCI6MjEwMjM5MzgxOX0.XjmE9j4tgmCUcE4045mN-Et096gP_vlm4iGTd5_mxm0";


// =====================================================
// MAPA
// =====================================================

const map = L.map("map", {
  zoomControl: true,
  preferCanvas: true
}).setView(VISTA_INICIAL, ZOOM_INICIAL);


// =====================================================
// MAPAS BASE
// OpenStreetMap carga siempre por defecto.
// =====================================================

const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxNativeZoom: 19,
  maxZoom: 22,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});

const esriSatelite = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    maxZoom: 22,
    attribution: "Tiles © Esri"
  }
);

const ortoBogota2025 = L.tileLayer.wms(
  "https://serviciosgis.catastrobogota.gov.co/image/services/imagenesfunciones/orthourbana2025funcion/ImageServer/WMSServer",
  {
    layers: "orthourbana2025funcion:Stretch_SD",
    format: "image/png",
    transparent: false,
    version: "1.3.0",
    attribution: "Ortofoto Bogotá 2025 - Catastro Bogotá"
  }
);

const mapasBase = {
  osm: osm,
  esri: esriSatelite,
  orto_bogota: ortoBogota2025
};

let mapaBaseActivo = osm;
mapaBaseActivo.addTo(map);

document.querySelectorAll("input[name='mapa_base']").forEach(radio => {
  radio.addEventListener("change", function() {
    cambiarMapaBase(this.value);
  });
});

function cambiarMapaBase(nombreMapa) {
  const nuevoMapa = mapasBase[nombreMapa];

  if (!nuevoMapa || mapaBaseActivo === nuevoMapa) return;

  map.removeLayer(mapaBaseActivo);

  mapaBaseActivo = nuevoMapa;
  mapaBaseActivo.addTo(map);

  traerCapasPrioritariasAlFrente();
}


// =====================================================
// PANES / JERARQUÍA DE CAPAS
// =====================================================

crearPane("prediosPane", 410, false);
crearPane("construccionesPane", 430, false);
crearPane("viasPane", 640, true);
crearPane("parquesPane", 750, true);
crearPane("manzanasPane", 450, false);
crearPane("redVialPane", 460, false);
crearPane("sectoresPane", 470, false);
crearPane("etiquetasSectoresPane", 690, false);
crearPane("localidadPane", 720, false);
crearPane("datosRecolectadosPane", 820, true);
crearPane("herramientasPane", 900, true);

/*
  Importante:
  Las capas que no tienen popup quedan con pointer-events none desde el pane.
  Así no bloquean el clic sobre los puntos de Datos recolectados ni el scroll del popup.
*/
function crearPane(nombre, zIndex, interactivo) {
  if (!map.getPane(nombre)) {
    map.createPane(nombre);
  }

  map.getPane(nombre).style.zIndex = zIndex;
  map.getPane(nombre).style.pointerEvents = interactivo ? "auto" : "none";
}


// =====================================================
// ÍCONOS
// =====================================================

const iconoDatosRecolectados = L.divIcon({
  className: "marker-pin",
  html: `
    <div class="marker-pin-shadow"></div>
    <div class="marker-pin-body"></div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 31],
  popupAnchor: [0, -28]
});

const iconoCoordenadas = L.divIcon({
  className: "coord-marker",
  html: "",
  iconSize: [26, 26],
  iconAnchor: [13, 13]
});

function iconoPuntoHerramienta(numero) {
  return L.divIcon({
    className: "tool-marker",
    html: numero,
    iconSize: [21, 21],
    iconAnchor: [10.5, 10.5]
  });
}


// =====================================================
// CAPAS DEL GEOPORTAL
// =====================================================

const capas = [
  {
    vista: "v_recoleccion_web",
    nombre: "Datos recolectados",
    tipo: "datos",
    visible: true,
    popup: true,
    pane: "datosRecolectadosPane",
    simbolo: "pin"
  },
  {
    vista: "v_localidad_web",
    nombre: "Localidad",
    tipo: "localidad",
    visible: true,
    popup: false,
    pane: "localidadPane",
    simbolo: "localidad"
  },
  {
    vista: "v_sectores_web",
    nombre: "Sectores",
    tipo: "sectores",
    visible: true,
    popup: false,
    pane: "sectoresPane",
    simbolo: "sectores",
    campoEtiqueta: "scanombre"
  },
  {
    vista: "v_manzanas_web",
    nombre: "Manzanas",
    tipo: "manzanas",
    visible: true,
    popup: false,
    pane: "manzanasPane",
    simbolo: "manzanas"
  },
  {
    vista: "v_red_vial_web",
    nombre: "Red vial",
    tipo: "red_vial",
    visible: true,
    popup: false,
    pane: "redVialPane",
    simbolo: "red_vial"
  },
  {
    vista: "vias", nombre: "Vías", tipo: "vias", simbolo: "vias",
    pane: "viasPane", visible: true, popup: true,
    subtitulo: "Tramo vial",
    camposPopup: [["eje_vial", "Eje vial"], ["desde", "Desde"], ["hasta", "Hasta"]]
  },
  {
    vista: "parques", nombre: "Parques", tipo: "parques", simbolo: "parques",
    pane: "parquesPane", visible: true, popup: true,
    subtitulo: "Información del parque",
    camposPopup: [["cod_parque", "Código del parque"], ["nombre", "Nombre"], ["ubicacion", "Ubicación"]]
  },
  {
    vista: "v_predios_web",
    nombre: "Predios",
    tipo: "predios",
    visible: false,
    popup: false,
    pane: "prediosPane",
    simbolo: "predios"
  },
  {
    vista: "v_construcciones_web",
    nombre: "Construcciones",
    tipo: "construcciones",
    visible: false,
    popup: false,
    pane: "construccionesPane",
    simbolo: "construcciones"
  }
];

let grupoTotal = L.featureGroup();
let capasCargadas = {};


// =====================================================
// HERRAMIENTAS
// =====================================================

let herramientaActiva = null;
let puntosDistancia = [];
let puntosArea = [];
let lineaDistancia = null;
let poligonoArea = null;
let marcadorCoordenadas = null;

const grupoHerramientas = L.layerGroup([], {
  pane: "herramientasPane"
}).addTo(map);

map.on("click", function(e) {
  if (!herramientaActiva) return;

  if (herramientaActiva === "distancia") {
    agregarPuntoDistancia(e.latlng);
  }

  if (herramientaActiva === "area") {
    agregarPuntoArea(e.latlng);
  }

  if (herramientaActiva === "coordenadas") {
    mostrarCoordenadas(e.latlng);
  }
});

function activarHerramienta(tipo) {
  if (herramientaActiva === tipo) {
    herramientaActiva = null;
    actualizarBotonesHerramientas();
    resultadoHerramienta("Herramienta desactivada.");
    return;
  }

  herramientaActiva = tipo;
  actualizarBotonesHerramientas();

  if (tipo === "distancia") {
    limpiarHerramientas(false);
    herramientaActiva = "distancia";
    actualizarBotonesHerramientas();
    resultadoHerramienta("Haz clic en el mapa para medir distancia. Cada clic agrega un vértice.");
  }

  if (tipo === "area") {
    limpiarHerramientas(false);
    herramientaActiva = "area";
    actualizarBotonesHerramientas();
    resultadoHerramienta("Haz clic en el mapa para medir área. Agrega mínimo 3 puntos.");
  }

  if (tipo === "coordenadas") {
    limpiarHerramientas(false);
    herramientaActiva = "coordenadas";
    actualizarBotonesHerramientas();
    resultadoHerramienta("Haz clic en el mapa para calcular coordenadas.");
  }
}

function actualizarBotonesHerramientas() {
  const botones = {
    distancia: document.getElementById("btn_distancia"),
    area: document.getElementById("btn_area"),
    coordenadas: document.getElementById("btn_coordenadas")
  };

  Object.keys(botones).forEach(key => {
    if (!botones[key]) return;
    botones[key].classList.toggle("active", herramientaActiva === key);
  });
}

function limpiarHerramientas(desactivar = true) {
  grupoHerramientas.clearLayers();

  puntosDistancia = [];
  puntosArea = [];
  lineaDistancia = null;
  poligonoArea = null;
  marcadorCoordenadas = null;

  if (desactivar) {
    herramientaActiva = null;
    actualizarBotonesHerramientas();
  }

  resultadoHerramienta("Herramientas limpias.");
}

function resultadoHerramienta(html) {
  document.getElementById("resultadoHerramienta").innerHTML = html;
}

function agregarPuntoDistancia(latlng) {
  puntosDistancia.push(latlng);

  const marcador = L.marker(latlng, {
    icon: iconoPuntoHerramienta(puntosDistancia.length),
    pane: "herramientasPane",
    interactive: false
  });

  grupoHerramientas.addLayer(marcador);

  if (lineaDistancia) {
    grupoHerramientas.removeLayer(lineaDistancia);
  }

  lineaDistancia = L.polyline(puntosDistancia, {
    pane: "herramientasPane",
    color: "#d80e2f",
    weight: 3,
    dashArray: "8 6",
    opacity: 0.95,
    interactive: false
  });

  grupoHerramientas.addLayer(lineaDistancia);

  const total = calcularDistanciaTotal(puntosDistancia);

  resultadoHerramienta(`
    <strong>Distancia:</strong> ${formatearDistancia(total)}<br>
    <span>${puntosDistancia.length} punto(s) marcado(s).</span>
  `);
}

function agregarPuntoArea(latlng) {
  puntosArea.push(latlng);

  const marcador = L.marker(latlng, {
    icon: iconoPuntoHerramienta(puntosArea.length),
    pane: "herramientasPane",
    interactive: false
  });

  grupoHerramientas.addLayer(marcador);

  if (poligonoArea) {
    grupoHerramientas.removeLayer(poligonoArea);
  }

  if (puntosArea.length >= 3) {
    poligonoArea = L.polygon(puntosArea, {
      pane: "herramientasPane",
      color: "#d80e2f",
      weight: 3,
      opacity: 0.95,
      fillColor: "#d80e2f",
      fillOpacity: 0.18,
      dashArray: "8 6",
      interactive: false
    });

    grupoHerramientas.addLayer(poligonoArea);

    const area = calcularAreaGeodesica(puntosArea);

    resultadoHerramienta(`
      <strong>Área:</strong> ${formatearArea(area)}<br>
      <span>${puntosArea.length} vértices marcados.</span>
    `);
  } else {
    resultadoHerramienta(`
      <strong>Área:</strong> agrega mínimo 3 puntos.<br>
      <span>${puntosArea.length} punto(s) marcado(s).</span>
    `);
  }
}

function mostrarCoordenadas(latlng) {
  if (marcadorCoordenadas) {
    grupoHerramientas.removeLayer(marcadorCoordenadas);
  }

  marcadorCoordenadas = L.marker(latlng, {
    icon: iconoCoordenadas,
    pane: "herramientasPane",
    interactive: false
  });

  grupoHerramientas.addLayer(marcadorCoordenadas);

  const lat = latlng.lat.toFixed(8);
  const lon = latlng.lng.toFixed(8);

  resultadoHerramienta(`
    <strong>Coordenadas WGS84</strong><br>
    Latitud: ${lat}<br>
    Longitud: ${lon}<br>
    <button class="copy-coord" onclick="copiarCoordenadas('${lat}', '${lon}')">Copiar coordenadas</button>
  `);
}

function copiarCoordenadas(lat, lon) {
  const texto = `${lat}, ${lon}`;

  navigator.clipboard.writeText(texto).then(() => {
    resultadoHerramienta(`
      <strong>Coordenadas copiadas</strong><br>
      ${texto}
    `);
  }).catch(() => {
    resultadoHerramienta(`
      <strong>Coordenadas:</strong><br>
      ${texto}
    `);
  });
}

function calcularDistanciaTotal(puntos) {
  let total = 0;

  for (let i = 1; i < puntos.length; i++) {
    total += map.distance(puntos[i - 1], puntos[i]);
  }

  return total;
}

function calcularAreaGeodesica(puntos) {
  if (puntos.length < 3) return 0;

  const radioTierra = 6378137;
  let area = 0;

  for (let i = 0; i < puntos.length; i++) {
    const p1 = puntos[i];
    const p2 = puntos[(i + 1) % puntos.length];

    const lon1 = gradosARadianes(p1.lng);
    const lon2 = gradosARadianes(p2.lng);
    const lat1 = gradosARadianes(p1.lat);
    const lat2 = gradosARadianes(p2.lat);

    area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  area = Math.abs(area * radioTierra * radioTierra / 2);

  return area;
}

function gradosARadianes(grados) {
  return grados * Math.PI / 180;
}

function formatearDistancia(metros) {
  if (metros >= 1000) {
    return `${(metros / 1000).toFixed(3)} km`;
  }

  return `${metros.toFixed(2)} m`;
}

function formatearArea(areaM2) {
  if (areaM2 >= 10000) {
    return `${(areaM2 / 10000).toFixed(4)} ha`;
  }

  return `${areaM2.toFixed(2)} m²`;
}


// =====================================================
// FUNCIONES DE INTERFAZ
// =====================================================

function estado(texto, tipo = "loading") {
  const div = document.getElementById("estado");

  div.innerHTML = texto;
  div.classList.remove("status-loading", "status-ok", "status-error");

  if (tipo === "ok") {
    div.classList.add("status-ok");
  } else if (tipo === "error") {
    div.classList.add("status-error");
  } else {
    div.classList.add("status-loading");
  }
}

function crearPanelCapas() {
  const contenedor = document.getElementById("listaCapas");

  contenedor.innerHTML = "";

  capas.forEach(capa => {
    const div = document.createElement("div");
    div.className = "item-capa";
    div.id = `item_${capa.vista}`;

    div.innerHTML = `
      <label title="${capa.nombre}">
        <input type="checkbox" id="check_${capa.vista}" ${capa.visible ? "checked" : ""}>
        ${crearSimboloLeyenda(capa)}
        <span>${capa.nombre}</span>
      </label>
      <span class="contador" id="count_${capa.vista}">-</span>
    `;

    contenedor.appendChild(div);
    if (capa.camposPopup) {
      const boton = document.createElement("button");
      boton.className = "ubicar-capa";
      boton.textContent = "Ubicar";
      boton.title = "Acercar a " + capa.nombre;
      boton.disabled = true;
      boton.id = "ubicar_" + capa.vista;
      boton.addEventListener("click", () => {
        const layer = capasCargadas[capa.vista];
        if (!layer || !layer.getBounds().isValid()) return;
        document.getElementById("check_" + capa.vista).checked = true;
        toggleCapa(capa.vista, true);
        map.fitBounds(layer.getBounds(), { padding: [36, 36], maxZoom: 18 });
      });
      div.insertBefore(boton, div.lastElementChild);
      div.classList.add("con-ubicacion");
    }

    setTimeout(() => {
      const check = document.getElementById(`check_${capa.vista}`);
      check.addEventListener("change", function() {
        if (capa.camposPopup && this.checked && !capasCargadas[capa.vista]) {
          cargarOpcional(capa, this).then(() => {
            if (Object.keys(capasCargadas).length === capas.length) {
              estado(`${capas.length} capas cargadas.`, "ok");
            }
          });
        } else {
          toggleCapa(capa.vista, this.checked);
        }
      });
    }, 0);
  });
}

function crearSimboloLeyenda(capa) {
  switch (capa.simbolo) {
    case "vias":
      return '<span class="legend-symbol"><span class="legend-line legend-vias"></span></span>';
    case "parques":
      return '<span class="legend-symbol"><span class="legend-parques"></span></span>';
    case "pin":
      return `<span class="legend-symbol legend-pin"></span>`;

    case "localidad":
      return `<span class="legend-symbol"><span class="legend-line dashed vinotinto"></span></span>`;

    case "sectores":
      return `<span class="legend-symbol"><span class="legend-line dashed gris thin"></span></span>`;

    case "manzanas":
      return `<span class="legend-symbol"><span class="legend-polygon"></span></span>`;

    case "red_vial":
      return `<span class="legend-symbol"><span class="legend-line dotted negro thin"></span></span>`;

    case "predios":
      return `<span class="legend-symbol"><span class="legend-polygon legend-predios"></span></span>`;

    case "construcciones":
      return `<span class="legend-symbol"><span class="legend-polygon legend-construcciones"></span></span>`;

    default:
      return `<span class="legend-symbol"><span class="legend-line negro"></span></span>`;
  }
}

function toggleCapa(vista, visible) {
  const layer = capasCargadas[vista];

  if (!layer) return;

  if (visible) {
    layer.addTo(map);
    traerCapasPrioritariasAlFrente();
  } else {
    map.removeLayer(layer);
  }
}

function zoomGeneral() {
  if (grupoTotal.getLayers().length > 0) {
    map.fitBounds(grupoTotal.getBounds(), {
      padding: [24, 24],
      maxZoom: 18
    });
  }
}

function volverVistaInicial() {
  map.setView(VISTA_INICIAL, ZOOM_INICIAL);
}

function traerCapasPrioritariasAlFrente() {
  const localidad = capasCargadas["v_localidad_web"];
  const datos = capasCargadas["v_recoleccion_web"];

  if (localidad && map.hasLayer(localidad)) {
    localidad.bringToFront();
  }

  if (datos && map.hasLayer(datos)) {
    datos.bringToFront();
  }
}

function escaparHTML(valor) {
  if (valor === null || valor === undefined) return "";

  return String(valor)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escaparAtributo(valor) {
  return escaparHTML(valor);
}

function esUrlImagen(url) {
  if (!url) return false;
  return String(url).startsWith("http");
}


// =====================================================
// FICHAS DE CONSULTA
// =====================================================

function crearPopup(capa, propiedades) {
  const camposMostrar = capa.camposPopup || [
    ["fecha", "Fecha"],
    ["responsable", "Responsable"],
    ["barrio", "Barrio"],
    ["direccion", "Dirección"],
    ["tipo_de_accion", "Tipo de acción"],
    ["descripcion", "Descripción"],
    ["prioridad", "Prioridad"],
    ["estado", "Estado"],
    ["dependencia_responsable", "Dependencia"],
    ["observacion", "Observación"],
    ["latitud", "Latitud"],
    ["longitud", "Longitud"]
  ];

  let html = `<div class="popup-datos">`;

  html += `
    <div class="popup-header">
      <h3>${escaparHTML(capa.nombre)}</h3>
      <span>${escaparHTML(capa.subtitulo || "Registro capturado desde formulario web")}</span>
    </div>
  `;

  html += `<div class="popup-body">`;
  html += `<table>`;

  camposMostrar.forEach(([campo, etiqueta]) => {
    const valor = propiedades[campo];

    const disponible = valor != null && String(valor).trim() !== "";
    if (disponible || capa.camposPopup) {
      html += `
        <tr>
          <td>${etiqueta}</td>
          <td>${disponible ? escaparHTML(valor) : "Sin información"}</td>
        </tr>
      `;
    }
  });

  html += `</table>`;
  if (capa.camposPopup && !capa.camposPopup.some(([campo]) => Object.hasOwn(propiedades, campo))) {
    html += "<small>Supabase solo devolvió la geometría. Revisa los permisos y nombres de los campos.</small>";
  }

  if (esUrlImagen(propiedades.foto_antes_url)) {
    const urlAntes = escaparAtributo(propiedades.foto_antes_url);

    html += `
      <div class="titulo-foto">Foto antes</div>
      <a href="${urlAntes}" target="_blank" rel="noopener noreferrer">
        <img class="foto-popup" src="${urlAntes}" alt="Foto antes">
      </a>
    `;
  }

  if (esUrlImagen(propiedades.foto_despues_url)) {
    const urlDespues = escaparAtributo(propiedades.foto_despues_url);

    html += `
      <div class="titulo-foto">Foto después</div>
      <a href="${urlDespues}" target="_blank" rel="noopener noreferrer">
        <img class="foto-popup" src="${urlDespues}" alt="Foto después">
      </a>
    `;
  }

  html += `</div>`;
  html += `</div>`;

  return html;
}

/*
  Corrección principal del popup:
  - Se desactiva la propagación de clic, scroll y rueda sobre el popup.
  - Así el usuario puede subir/bajar dentro del popup sin mover el mapa.
*/
map.on("popupopen", function(e) {
  const elementoPopup = e.popup.getElement();

  if (!elementoPopup) return;

  L.DomEvent.disableClickPropagation(elementoPopup);
  L.DomEvent.disableScrollPropagation(elementoPopup);

  elementoPopup.addEventListener("wheel", function(event) {
    event.stopPropagation();
  }, { passive: false });

  elementoPopup.addEventListener("touchmove", function(event) {
    event.stopPropagation();
  }, { passive: false });

  const contenido = elementoPopup.querySelector(".popup-datos");

  if (contenido) {
    L.DomEvent.disableClickPropagation(contenido);
    L.DomEvent.disableScrollPropagation(contenido);
  }
});


// =====================================================
// CONSULTA A SUPABASE CON PAGINACIÓN
// =====================================================

async function consultarSupabase(vista, campos = "*") {
  const registros = [];
  const tamanoBloque = 1000;
  let inicio = 0;
  let continuar = true;

  while (continuar) {
    const fin = inicio + tamanoBloque - 1;
    const endpoint = `${SUPABASE_REST_URL}${vista}?select=${campos}`;

    const respuesta = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Range-Unit": "items",
        "Range": `${inicio}-${fin}`,
        "Cache-Control": "no-cache"
      }
    });

    const texto = await respuesta.text();

    if (!respuesta.ok && respuesta.status !== 206) {
      throw new Error(`${vista}: ${respuesta.status} ${respuesta.statusText}<br>${texto}`);
    }

    const datos = JSON.parse(texto);

    registros.push(...datos);

    if (datos.length < tamanoBloque) {
      continuar = false;
    } else {
      inicio += tamanoBloque;
    }
  }

  return registros;
}


// =====================================================
// SIMBOLOGÍA DE CAPAS
// =====================================================

function estiloCapa(capa) {
  switch (capa.tipo) {
    case "vias":
      return { pane: capa.pane, color: "#e85b08", weight: 5, opacity: 1, fill: false, lineCap: "round" };
    case "parques":
      return { pane: capa.pane, radius: 9, color: "#064b29", weight: 2.5, fill: true, fillColor: "#43dc74", fillOpacity: 1 };
    case "localidad":
      return {
        pane: capa.pane,
        color: "#6f1025",
        weight: 3.2,
        opacity: 0.98,
        dashArray: "10 8",
        fill: false,
        fillOpacity: 0
      };

    case "sectores":
      return {
        pane: capa.pane,
        color: "#3f3f46",
        weight: 1.1,
        opacity: 0.9,
        dashArray: "6 5",
        fill: false,
        fillOpacity: 0
      };

    case "manzanas":
      return {
        pane: capa.pane,
        color: "#111111",
        weight: 1.15,
        opacity: 0.9,
        fill: false,
        fillOpacity: 0
      };

    case "red_vial":
      return {
        pane: capa.pane,
        color: "#111111",
        weight: 1.05,
        opacity: 0.88,
        dashArray: "2 6",
        lineCap: "round"
      };

    case "predios":
      return {
        pane: capa.pane,
        color: "#a8adb5",
        weight: 0.75,
        opacity: 0.78,
        fillColor: "#9ca3af",
        fillOpacity: 0.22
      };

    case "construcciones":
      return {
        pane: capa.pane,
        color: "#e31c33",
        weight: 0.85,
        opacity: 0.92,
        fillColor: "#e31c33",
        fillOpacity: 0.16
      };

    default:
      return {
        pane: capa.pane || "overlayPane",
        color: "#e31c33",
        weight: 2,
        opacity: 0.9,
        fillOpacity: 0.22
      };
  }
}


// =====================================================
// CARGA DE CAPAS
// =====================================================

async function cargarOpcional(capa, check) {
  const contador = document.getElementById(`count_${capa.vista}`);
  check.disabled = true;
  contador.textContent = "…";
  contador.title = "";
  try {
    const layer = await cargarUnaCapa(capa);
    document.getElementById("ubicar_" + capa.vista).disabled = !layer;
    if (!layer) {
      check.checked = false;
      contador.title = "Sin registros visibles con la clave pública";
    }
  } catch (error) {
    check.checked = false;
    contador.textContent = "Error";
    contador.title = error.message.split("<br>")[0];
    console.warn(capa.nombre, error);
  } finally {
    check.disabled = false;
  }
}

// Las tablas PostGIS pueden entregar geom en hexadecimal (WKB/EWKB).
function leerGeometriaPostGIS(valor) {
  if (typeof valor !== "string") return valor;
  const texto = valor.trim().replace(/^\\x/i, "");
  if (!/^(?:01|00)(?:[a-f0-9]{2})+$/i.test(texto)) return JSON.parse(texto);
  const datos = new DataView(Uint8Array.from(texto.match(/../g), h => parseInt(h, 16)).buffer);
  let pos = 0;
  function leer(tipoEsperado) {
    const little = datos.getUint8(pos++) === 1;
    const entero = () => { const n = datos.getUint32(pos, little); pos += 4; return n; };
    const codigo = entero();
    const base = codigo & 0xffff;
    const tipo = base % 1000;
    const dim = Math.floor(base / 1000);
    const z = (codigo & 0x80000000) || dim === 1 || dim === 3;
    const m = (codigo & 0x40000000) || dim === 2 || dim === 3;
    if (codigo & 0x20000000) entero();
    if (tipoEsperado && tipo !== tipoEsperado) throw new Error("Geometría compuesta inválida");
    function punto() {
      const xy = [datos.getFloat64(pos, little), datos.getFloat64(pos + 8, little)];
      pos += 16 + (z ? 8 : 0) + (m ? 8 : 0);
      return xy;
    }
    if (tipo === 1) return {type: "Point", coordinates: punto()};
    const nombres = {2: "LineString", 4: "MultiPoint", 5: "MultiLineString"};
    if (!nombres[tipo]) throw new Error("Tipo PostGIS inesperado");
    const cantidad = entero();
    if (cantidad > (datos.byteLength - pos) / 9) throw new Error("Geometría incompleta");
    return {type: nombres[tipo], coordinates: Array.from({length: cantidad},
      () => tipo === 2 ? punto() : leer(tipo - 3).coordinates)};
  }
  return leer();
}

async function cargarUnaCapa(capa) {
  let datos;
  if (capa.camposPopup) {
    const campos = ["geom", ...capa.camposPopup.map(([campo]) => campo)];
    try {
      datos = await consultarSupabase(capa.vista, campos.join(","));
    } catch (error) {
      console.warn("No se pudieron consultar los atributos de " + capa.nombre, error);
      datos = await consultarSupabase(capa.vista, "geom");
    }
  } else {
    datos = await consultarSupabase(capa.vista);
  }

  if (!datos || datos.length === 0) {
    document.getElementById(`count_${capa.vista}`).innerHTML = "0";
    console.warn(`La capa ${capa.nombre} no tiene registros.`);
    return null;
  }

  const features = [];

  datos.forEach(row => {
    try {
      let geom = row.geom;

      if (!geom) {
        console.warn("Registro sin geometría:", row);
        return;
      }

      if (typeof geom === "string") {
        geom = capa.camposPopup ? leerGeometriaPostGIS(geom) : JSON.parse(geom);
      }

      if (!geom.type || !geom.coordinates) {
        console.warn("Geometría no válida:", row);
        return;
      }

      if (capa.camposPopup) {
        let punto = geom.coordinates;
        while (Array.isArray(punto[0])) punto = punto[0];
        if (!Number.isFinite(punto[0]) || !Number.isFinite(punto[1]) ||
            Math.abs(punto[0]) > 180 || Math.abs(punto[1]) > 90) return;
      }

      features.push({
        type: "Feature",
        geometry: geom,
        properties: row
      });

    } catch (error) {
      console.warn("Error procesando registro:", row, error);
    }
  });

  if (capa.camposPopup && !features.length) {
    throw new Error("Se requiere geom en GeoJSON con longitud y latitud (EPSG:4326)");
  }
  if (features.length === 0) {
    document.getElementById(`count_${capa.vista}`).innerHTML = "0";
    return null;
  }

  const geojson = {
    type: "FeatureCollection",
    features: features
  };

  // SVG permite pulsar las líneas bajo los espacios vacíos de la capa de puntos.
  const renderer = capa.camposPopup ? L.svg({pane: capa.pane}) : undefined;
  const layer = L.geoJSON(geojson, {
    renderer,
    pane: capa.pane || "overlayPane",
    style: estiloCapa(capa),
    interactive: capa.popup === true,

    pointToLayer: function(feature, latlng) {
      if (capa.tipo === "parques") {
        return L.circleMarker(latlng, { ...estiloCapa(capa), renderer, interactive: true });
      }
      if (capa.tipo === "datos") {
        const marker = L.marker(latlng, {
          icon: iconoDatosRecolectados,
          pane: capa.pane,
          interactive: true,
          bubblingMouseEvents: false,
          zIndexOffset: 10000
        });

        return marker;
      }

      return L.circleMarker(latlng, {
        pane: capa.pane || "markerPane",
        radius: 6,
        color: "#ffffff",
        weight: 1.5,
        fillColor: "#e31c33",
        fillOpacity: 0.9,
        interactive: false
      });
    },

    onEachFeature: function(feature, layerFeature) {
      if (capa.popup === true) {
        const contenidoPopup = crearPopup(capa, feature.properties);

        layerFeature.bindPopup(contenidoPopup, {
          maxWidth: 350,
          autoPan: true,
          keepInView: true,
          closeButton: true,
          closeOnClick: false,
          autoClose: true,
          className: "popup-contenedor"
        });

        // Leaflet abre la ficha en el punto exacto del clic sobre el tramo.
      }

      if (capa.tipo === "sectores") {
        const etiqueta = feature.properties?.[capa.campoEtiqueta];

        if (etiqueta !== null && etiqueta !== undefined && etiqueta !== "") {
          layerFeature.bindTooltip(escaparHTML(etiqueta), {
            permanent: true,
            direction: "center",
            className: "etiqueta-sector",
            opacity: 1,
            pane: "etiquetasSectoresPane",
            interactive: false
          });
        }
      }
    }
  });

  capasCargadas[capa.vista] = layer;

  layer.eachLayer(l => grupoTotal.addLayer(l));

  document.getElementById(`count_${capa.vista}`).textContent = features.length;

  const checkbox = document.getElementById(`check_${capa.vista}`);

  if (checkbox && checkbox.checked) {
    layer.addTo(map);
  }

  traerCapasPrioritariasAlFrente();

  console.log(`Capa cargada: ${capa.nombre}`, datos.length, "registros");

  return layer;
}

async function cargarTodasLasCapas() {
  try {
    estado("Cargando capas desde Supabase...", "loading");

    Object.values(capasCargadas).forEach(layer => {
      map.removeLayer(layer);
    });

    capasCargadas = {};
    grupoTotal = L.featureGroup();

    const nuevas = capas.filter(capa => capa.camposPopup);
    const cargaNuevas = Promise.all(nuevas.map(capa =>
      cargarOpcional(capa, document.getElementById(`check_${capa.vista}`))
    ));
    let cargadas = 0;

    for (const capa of capas) {
      if (capa.camposPopup) continue;
      estado(`Cargando ${capa.nombre}...`, "loading");

      const layer = await cargarUnaCapa(capa);

      if (layer) {
        cargadas++;
      }
    }

    traerCapasPrioritariasAlFrente();

    // Se conserva siempre la vista inicial definida por el usuario.
    // No se ejecuta zoomGeneral() automáticamente.
    volverVistaInicial();

    await cargaNuevas;
    const pendientes = nuevas.filter(capa => !capasCargadas[capa.vista]);
    cargadas += nuevas.length - pendientes.length;
    if (pendientes.length) {
      estado(`${cargadas} capas cargadas. Sin datos visibles en ${pendientes.map(c => c.nombre).join(", ")}. Marca la capa para reintentar.`, "error");
    } else {
      estado(`${cargadas} capa(s) cargada(s) automáticamente.`, "ok");
    }

  } catch (error) {
    console.error(error);
    estado(error.message, "error");
  }
}


// =====================================================
// INICIAR AUTOMÁTICAMENTE
// =====================================================

window.addEventListener("load", async function() {
  crearPanelCapas();
  volverVistaInicial();
  await cargarTodasLasCapas();
});
