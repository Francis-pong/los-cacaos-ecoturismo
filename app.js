// Edit this value with the guide's official WhatsApp number in international format,
// digits only (example format: 18095551234). The demo intentionally ships without a fake contact.
const GUIDE_WHATSAPP = '';
const DATA_URL = './rivers.json';
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

const list = document.querySelector('#river-list');
let rivers = [];
let activeDifficulty = 'Todos';
let activeRiverId = null;
let map;
const markers = new Map();

function cardMarkup(river) {
  return `<button class="river-card ${river.id === activeRiverId ? 'is-selected' : ''}" data-river="${esc(river.id)}" type="button">
    <img src="${esc(river.photos[0])}" alt="Foto de ${esc(river.name)}" loading="lazy">
    <span class="river-card-text"><span class="river-card-kicker">${esc(river.category)}</span><b>${esc(river.name)}</b><small>◌ ${esc(river.difficulty)} <i>·</i> ◷ ${esc(river.duration)}</small></span><span class="card-arrow">↗</span>
  </button>`;
}

function visibleRivers() {
  const query = (document.querySelector('#river-search')?.value || '').trim().toLowerCase();
  return rivers.filter(r => {
    const matchesText = `${r.name} ${r.aka} ${r.category} ${r.description}`.toLowerCase().includes(query);
    const matchesDifficulty = activeDifficulty === 'Todos' || r.tags.includes(activeDifficulty);
    return matchesText && matchesDifficulty;
  });
}

function renderList() {
  const items = visibleRivers();
  if (list) {
    list.innerHTML = items.length ? items.map(cardMarkup).join('') : '<p class="empty-state">No encontramos esa ruta. Prueba otra búsqueda.</p>';
    document.querySelector('#river-count').textContent = `${items.length} ${items.length === 1 ? 'ruta' : 'rutas'}`;
    list.querySelectorAll('[data-river]').forEach(button => button.addEventListener('click', () => selectRiver(button.dataset.river)));
  }
  rivers.forEach(r => {
    const marker = markers.get(r.id);
    if (!marker) return;
    const show = items.some(item => item.id === r.id);
    if (show && !map.hasLayer(marker)) marker.addTo(map);
    if (!show && map.hasLayer(marker)) map.removeLayer(marker);
  });
}

function iconFor(river, active = false) {
  return L.divIcon({
    className: `river-pin-wrap ${active ? 'pin-active' : ''}`,
    html: `<span class="river-pin"><img src="${esc(river.photos[0])}" alt=""><b>${esc(river.name)}</b></span>`,
    iconSize: [88, 98], iconAnchor: [44, 48]
  });
}

function initMap() {
  if (!window.L || !document.querySelector('#real-map')) return;
  map = L.map('real-map', { scrollWheelZoom: true, zoomControl: false, preferCanvas: true });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  // OpenStreetMap's standard raster tiles do not require a private API key.
  // Keep the visible attribution and the browser's default Referer behavior.
  const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  const terrain = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17,
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: OpenTopoMap'
  });
  const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri'
  });
  streets.addTo(map);
  L.control.layers({ 'Calles': streets, 'Relieve 3D': terrain, 'Satélite': satellite }, null, { position: 'topright', collapsed: false }).addTo(map);
  rivers.forEach(river => {
    const marker = L.marker(river.coordinates, { icon: iconFor(river) }).addTo(map);
    marker.on('click', () => selectRiver(river.id));
    markers.set(river.id, marker);
  });
  const routeBounds = L.latLngBounds(rivers.map(river => river.coordinates));
  requestAnimationFrame(() => {
    map.invalidateSize({ pan: false });
    if (routeBounds.isValid()) map.fitBounds(routeBounds, {
      paddingTopLeft: [38, 35], paddingBottomRight: [38, 35], maxZoom: 13, animate: false
    });
  });
}

function selectRiver(id) {
  const river = rivers.find(item => item.id === id);
  if (!river) return;
  activeRiverId = river.id;
  renderList();
  markers.forEach((marker, markerId) => {
    const found = rivers.find(item => item.id === markerId);
    marker.setIcon(iconFor(found, markerId === id));
  });
  map.flyTo(river.coordinates, Math.max(map.getZoom(), 14), { duration: 1.1 });
  showDetails(river);
}

function showDetails(river) {
  const dialog = document.querySelector('#river-dialog');
  const detail = document.querySelector('#river-detail');
  detail.innerHTML = `<div class="detail-gallery">${river.photos.slice(0, 3).map((src, index) => `<img src="${esc(src)}" alt="${esc(river.name)} — foto ${index + 1}" class="${index === 0 ? 'gallery-main' : ''}">`).join('')}</div>
    <div class="detail-heading"><span class="river-card-kicker">${esc(river.category)} · ${esc(river.aka)}</span><h2>${esc(river.name)}</h2><p>${esc(river.description)}</p></div>
    <div class="detail-facts"><div><small>DIFICULTAD</small><b>${esc(river.difficulty)}</b></div><div><small>DURACIÓN</small><b>${esc(river.duration)}</b></div><div><small>VEHÍCULO</small><b>${esc(river.vehicle)}</b></div></div>
    <p class="coords-note">${esc(river.coordinatesNote)}</p>
    <section class="route-steps"><h3>Cómo llegar</h3><ol>${river.accessSteps.map(step => `<li>${esc(step)}</li>`).join('')}</ol></section>
    <form class="guide-form" id="guide-form"><h3>Solicita un guía local</h3><p>Completa tus datos y prepara el mensaje para coordinar por WhatsApp.</p>
      <div class="form-grid"><label>Tu nombre<input name="name" autocomplete="name" required placeholder="Nombre y apellido"></label><label>Fecha de visita<input name="date" type="date" required></label><label>Cantidad de personas<input name="people" type="number" min="1" max="30" value="2" required></label></div>
      <button class="guide-submit" type="submit">Preparar solicitud por WhatsApp ↗</button><small class="whatsapp-note">${GUIDE_WHATSAPP ? 'Se abrirá WhatsApp con los datos listos para enviar.' : 'Demo: configura GUIDE_WHATSAPP en app.js con el número oficial antes de enviar solicitudes.'}</small>
    </form>`;
  dialog.showModal();
  detail.querySelector('#guide-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!GUIDE_WHATSAPP) { detail.querySelector('.whatsapp-note').textContent = 'Falta configurar el WhatsApp oficial del guía en app.js.'; return; }
    const message = `Hola, quiero solicitar un guía local en Los Cacaos.\nLugar: ${river.name}\nNombre: ${form.get('name')}\nFecha: ${form.get('date')}\nPersonas: ${form.get('people')}`;
    window.open(`https://wa.me/${GUIDE_WHATSAPP}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  });
}

document.querySelector('.dialog-x')?.addEventListener('click', () => document.querySelector('#river-dialog').close());
document.querySelector('#river-search')?.addEventListener('input', renderList);
document.querySelectorAll('[data-difficulty]').forEach(button => button.addEventListener('click', () => {
  activeDifficulty = button.dataset.difficulty;
  document.querySelectorAll('[data-difficulty]').forEach(item => item.classList.toggle('active', item === button));
  renderList();
}));
document.querySelectorAll('[data-mobile-view]').forEach(button => button.addEventListener('click', () => {
  const showList = button.dataset.mobileView === 'list';
  const explorer = document.querySelector('.explorer-shell');
  explorer.classList.toggle('mobile-map', !showList);
  document.querySelectorAll('[data-mobile-view]').forEach(item => item.classList.toggle('active', item === button));
  const isMobile = window.matchMedia('(max-width: 680px)').matches;
  if (isMobile) {
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }
  if (!showList && map) setTimeout(() => {
    map.invalidateSize({ pan: false });
    if (isMobile) requestAnimationFrame(() => window.scrollTo(0, 0));
  }, 220);
}));
document.querySelector('.mobile-menu')?.addEventListener('click', () => document.querySelector('.navlinks')?.classList.toggle('open'));

fetch(DATA_URL).then(response => { if (!response.ok) throw new Error('No se pudo cargar rivers.json'); return response.json(); })
  .then(data => { rivers = data; initMap(); renderList(); })
  .catch(error => { if (list) list.innerHTML = `<p class="empty-state">No se pudo cargar el catálogo. ${esc(error.message)}</p>`; });

// Supporting directories for the separate lodging and food pages.
const demoStays=[
 ['Lechuza River Camp','Calderón · estancia de naturaleza','Proyecto local mencionado en prensa. Consulta fechas, servicios y acceso.','https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=700&q=80','RD$3,200–5,500 / noche'],
 ['Cabaña entre montañas','Ficha demo · ubicación por validar','Ejemplo de cabaña ecológica; el nombre y los datos son ilustrativos.','https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=700&q=80','RD$2,800–4,200 / noche'],
 ['Casa de huéspedes La Cumbre','Ficha demo · ubicación por validar','Hospedaje familiar de ejemplo. Consulta precio, comidas y señal.','https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=700&q=80','RD$2,200–3,800 / noche'],
 ['Refugio del Arroyo','Ficha demo · ubicación por validar','Estancia demostrativa para mostrar el futuro directorio local.','https://images.unsplash.com/photo-1449247709967-d4461a6a6103?auto=format&fit=crop&w=700&q=80','RD$2,500–4,000 / noche'],
 ['Posada Los Cacaítos','Ficha demo · ubicación por validar','Ejemplo de alojamiento comunitario, pendiente de validar.','https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=700&q=80','RD$1,800–3,200 / noche'],
 ['Glamping Mirador Verde','Ficha demo · ubicación por validar','Estancia al aire libre de ejemplo, no es un negocio confirmado.','https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=80','RD$3,500–6,000 / noche']
];
const demoFoods=[
 ['Cocina de la Montaña','Comedor familiar · ficha demo','Platos del día y cocina criolla. Llama para conocer menú y horarios.','https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=700&q=80','RD$350–800 / persona'],
 ['Café de Los Cacaos','Café local · ficha demo','Una parada para probar café cultivado en las montañas de la zona.','https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=700&q=80','RD$100–250 / consumo'],
 ['Parador del Río','Comida casera · ficha demo','Ejemplo de parada para almorzar después de la ruta.','https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80','RD$300–750 / persona'],
 ['La Cocina de Doña Ana','Cocina criolla · ficha demo','Perfil ilustrativo para mostrar comida hecha en casa.','https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=80','RD$250–650 / persona'],
 ['Dulces y jugos de temporada','Productos locales · ficha demo','Ideas para descubrir frutas y sabores de temporada.','https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=700&q=80','RD$100–300 / compra'],
 ['Almuerzo de camino','Comedor familiar · ficha demo','Consulta con tu guía por opciones abiertas cerca de tu ruta.','https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=700&q=80','RD$350–900 / persona']
];
function renderDirectory(targetId, items, title) {
 const target=document.getElementById(targetId); if(!target)return;
 target.innerHTML=items.map((item,i)=>`<article class="listing-card" tabindex="0"><img src="${item[3]}" alt="${esc(item[0])}" loading="lazy"><div class="listing-body"><span class="badge">${esc(item[1])}</span><h3>${esc(item[0])}</h3><p>${esc(item[2])}</p><div class="listing-foot"><span class="demo-tag">PRECIO DEMO</span><b>${esc(item[4])}</b></div><button class="card-link" data-business="${i}">Ver detalles y comparar ↗</button></div></article>`).join('');
 const compare=document.createElement('section');compare.className='price-compare';compare.innerHTML=`<div><span class="badge">COMPARADOR DE DEMO</span><h2>${title}</h2><p>Rangos ilustrativos en pesos dominicanos; confirma tarifas con cada establecimiento.</p></div><div class="price-list">${items.map(x=>`<div><span>${esc(x[0])}</span><b>${esc(x[4])}</b></div>`).join('')}</div>`;target.after(compare);
 target.querySelectorAll('[data-business]').forEach(button=>button.addEventListener('click',()=>{const item=items[Number(button.dataset.business)];alert(`${item[0]}\n${item[2]}\nPrecio de demo: ${item[4]}\nConfirma disponibilidad, servicios y tarifas con el negocio.`)}));
}
renderDirectory('stay-directory',demoStays,'Compara por noche');
renderDirectory('food-directory',demoFoods,'Compara por persona o consumo');
const riverDirectory=document.querySelector('#river-directory');
if(riverDirectory) fetch(DATA_URL).then(r=>r.json()).then(data=>{riverDirectory.innerHTML=data.map(r=>`<article class="river-card"><img src="${esc(r.photos[0])}" alt="${esc(r.name)}" loading="lazy"><div class="river-body"><span class="badge">${esc(r.category)}</span><h3>${esc(r.name)}</h3><p>${esc(r.description)}</p><div class="river-meta">◌ ${esc(r.difficulty)} · ${esc(r.duration)}</div><p>${esc(r.accessSteps[0])}</p></div></article>`).join('')});

