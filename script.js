/* Himalayan Carbon Labs — one script for map, estimator, charts and PDF report.
   Replaces script.js, map-chart.js and calculator-report.js. */

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-IN');
const FACTOR = 5;            // tCO2e per hectare per year
const YEARS = 10;
const PILOT_CENTRE = [30.74, 78.43];
const TOWN = [30.7268, 78.4354];
const POOLS = [
  ['Above-ground biomass', 0.43, '#2f4a3a'],
  ['Below-ground biomass', 0.15, '#5c7a5f'],
  ['Soil organic carbon', 0.33, '#8fa88c'],
  ['Deadwood & litter', 0.09, '#c9cfba']
];

/* ---------------- Model ---------------- */
function model() {
  const num = (id, fallback) => { const v = parseFloat($(id).value); return isNaN(v) || v < 0 ? fallback : v; };
  const ha = num('in-ha', 0), price = num('in-price', 0);
  const buf = Math.min(num('in-buffer', 0), 90), share = Math.min(num('in-share', 0), 100);
  const gross = ha * FACTOR, net = gross * (1 - buf / 100), rev = net * price;
  return { ha, price, buf, share, gross, net, rev, comm: rev * share / 100, cum: net * YEARS, rev10: net * YEARS * price };
}

/* ---------------- Maps ---------------- */
const osm = () => L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  { maxZoom: 18, crossOrigin: true, attribution: '&copy; OpenStreetMap contributors' });
const sat = () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  { maxZoom: 18, crossOrigin: true, attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics' });

/* A square whose area equals the entered hectares (1 km x 1 km = 100 ha). */
function pilotCoords(ha) {
  const side = Math.sqrt(Math.max(ha, 0.01) / 100);       // km
  const dLat = side / 2 / 111, dLng = side / 2 / 95.5;    // ~km per degree at 30.7° N
  const [la, lo] = PILOT_CENTRE;
  return [[la + dLat, lo - dLng], [la + dLat, lo + dLng], [la - dLat, lo + dLng], [la - dLat, lo - dLng]];
}

/* Approximate fallback if the boundary request fails. */
const FALLBACK = { type: 'Polygon', coordinates: [[[78.45, 31.08], [78.80, 31.02], [78.98, 30.85], [79.02, 30.60],
  [78.80, 30.42], [78.42, 30.40], [78.10, 30.55], [77.95, 30.80], [78.12, 31.00], [78.45, 31.08]]] };

/* Real district boundary from OpenStreetMap (Nominatim), fetched once. */
const boundaryPromise = fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&polygon_geojson=1&limit=5&countrycodes=in&q=Uttarkashi+district')
  .then(r => r.json())
  .then(list => {
    const hit = list.find(x => x.category === 'boundary' && x.geojson && /Polygon/.test(x.geojson.type));
    return hit ? { geo: hit.geojson, real: true } : { geo: FALLBACK, real: false };
  })
  .catch(() => ({ geo: FALLBACK, real: false }));

const pilotLayers = [];
const pilotStyle = { color: '#96704f', weight: 2, dashArray: '4 3', fillColor: '#b58f6c', fillOpacity: 0.4 };

function initMainMap() {
  const street = osm(), sky = sat();
  const map = L.map('map', { scrollWheelZoom: false, layers: [sky] }).setView([30.95, 78.5], 9);
  L.control.layers({ 'Satellite': sky, 'Street map': street }).addTo(map);
  L.control.scale({ imperial: false }).addTo(map);

  const pilot = L.polygon(pilotCoords(model().ha), pilotStyle).addTo(map)
    .bindPopup('<strong>Pilot area</strong><br>Indicative project extent');
  pilotLayers.push(pilot);

  const place = (ll, name, note) => L.circleMarker(ll, { radius: 6, color: '#fff', weight: 2, fillColor: '#2f4a3a', fillOpacity: 1 })
    .addTo(map).bindPopup('<strong>' + name + '</strong><br>' + note);
  place(TOWN, 'Uttarkashi', 'District headquarters and field office');
  place([31.0386, 78.7403], 'Harsil', 'Bhagirathi valley');
  place([30.9947, 78.9398], 'Gangotri', 'Source region of the Ganga');
  place([31.0130, 78.4500], 'Yamunotri', 'Yamuna valley');

  boundaryPromise.then(({ geo, real }) => {
    const layer = L.geoJSON(geo, { style: { color: '#f2efe4', weight: 2.5, fillColor: '#6e8f74', fillOpacity: 0.12 } }).addTo(map);
    layer.bindTooltip('Uttarkashi District' + (real ? '' : ' (approximate outline)'), { sticky: true });
    map.fitBounds(layer.getBounds(), { padding: [12, 12] });
    pilot.bringToFront();
  });
}

let reportMap;
function initReportMap() {
  reportMap = L.map('reportMap', { scrollWheelZoom: false, zoomControl: false, attributionControl: true, layers: [sat()] });
  const pilot = L.polygon(pilotCoords(model().ha), { ...pilotStyle, color: '#f2efe4', fillColor: '#b58f6c', fillOpacity: 0.3, weight: 2.5 }).addTo(reportMap);
  pilotLayers.push(pilot);
  L.circleMarker(TOWN, { radius: 5, color: '#fff', weight: 2, fillColor: '#2f4a3a', fillOpacity: 1 }).addTo(reportMap)
    .bindTooltip('Uttarkashi town', { permanent: true, direction: 'right' });
  reportMap.fitBounds(L.latLngBounds([TOWN, ...pilotCoords(model().ha)]), { padding: [30, 30], maxZoom: 14 });
  L.control.scale({ imperial: false }).addTo(reportMap);
}

/* ---------------- Charts ---------------- */
let poolChart, projChart;
function initCharts() {
  const base = { responsive: true, maintainAspectRatio: false, animation: false };
  poolChart = new Chart($('poolChart'), {
    type: 'doughnut',
    data: { labels: POOLS.map(p => p[0]), datasets: [{ data: [], backgroundColor: POOLS.map(p => p[2]), borderColor: '#fff', borderWidth: 2 }] },
    options: { ...base, cutout: '58%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, color: '#4a4b44', font: { size: 11 } } } } }
  });
  projChart = new Chart($('projChart'), {
    type: 'bar',
    data: { labels: Array.from({ length: YEARS }, (_, i) => 'Year ' + (i + 1)), datasets: [{ label: 'Cumulative net credits (tCO2e)', data: [], backgroundColor: '#5c7a5f', borderRadius: 3 }] },
    options: { ...base, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, title: { display: true, text: 'tCO2e', color: '#6c6e64' } }, x: { grid: { display: false } } } }
  });
}

/* ---------------- Update everything ---------------- */
const today = new Date();
const REPORT_DATE = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const REPORT_ID = 'HCL-UTK-' + today.toISOString().slice(0, 10).replace(/-/g, '');

function update() {
  const m = model();
  const vals = {
    ha: fmt(m.ha), gross: fmt(m.gross), buf: m.buf, net: fmt(m.net), price: m.price, rev: fmt(m.rev),
    share: m.share, comm: fmt(m.comm), cum: fmt(m.cum), rev10: fmt(m.rev10), date: REPORT_DATE, rid: REPORT_ID
  };
  document.querySelectorAll('[data-k]').forEach(el => { el.textContent = vals[el.dataset.k] ?? ''; });

  $('poolRows').innerHTML = POOLS.map(p =>
    `<tr><td><span class="sw" style="background:${p[2]}"></span>${p[0]}</td><td class="r">${Math.round(p[1] * 100)}%</td><td class="r">${fmt(m.net * p[1])}</td></tr>`).join('') +
    `<tr class="total"><td>Total</td><td class="r">100%</td><td class="r">${fmt(m.net)}</td></tr>`;

  $('sensRows').innerHTML = [5, 10, 15, 20].map(p =>
    `<tr><td>$${p}</td><td class="r">$${fmt(m.net * p)}</td><td class="r">$${fmt(m.net * p * YEARS)}</td></tr>`).join('');

  poolChart.data.datasets[0].data = POOLS.map(p => Math.round(m.net * p[1]));
  poolChart.update();
  projChart.data.datasets[0].data = Array.from({ length: YEARS }, (_, i) => Math.round(m.net * (i + 1)));
  projChart.update();

  if (m.ha > 0) {
    pilotLayers.forEach(l => l.setLatLngs(pilotCoords(m.ha)));
    if (reportMap) reportMap.fitBounds(L.latLngBounds([TOWN, ...pilotCoords(m.ha)]), { padding: [30, 30], maxZoom: 14 });
  }
}

/* ---------------- Report chrome (header/footer on pages 2–5) ---------------- */
function addPageChrome() {
  const pages = document.querySelectorAll('.rpage');
  pages.forEach((page, i) => {
    if (page.hasAttribute('data-nochrome')) return;
    page.insertAdjacentHTML('afterbegin', `<div class="rhead"><span>Himalayan Carbon Labs</span><span>Carbon credit assessment · ${REPORT_ID}</span></div>`);
    page.insertAdjacentHTML('beforeend', `<div class="rfoot"><span>Draft v0.1 · estimate before verification</span><span>Page ${i + 1} of ${pages.length}</span></div>`);
  });
}

/* ---------------- PDF ---------------- */
function downloadPDF() {
  const btn = $('pdf-btn'), report = $('report');
  btn.disabled = true; btn.textContent = 'Preparing PDF…';
  report.classList.add('exporting');
  reportMap.invalidateSize();
  setTimeout(() => {   // let map tiles settle before capture
    html2pdf().set({
      margin: 0,
      filename: 'Himalayan-Carbon-Labs-Report.pdf',
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0 },
      jsPDF: { unit: 'px', format: [794, 1123], orientation: 'portrait', hotfixes: ['px_scaling'] },
      pagebreak: { mode: 'css' }
    }).from(report).save().finally(() => {
      report.classList.remove('exporting');
      btn.disabled = false; btn.textContent = 'Download report (PDF)';
    });
  }, 900);
}

/* ---------------- Start ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  addPageChrome();
  initMainMap();
  initReportMap();
  initCharts();
  update();
  ['in-ha', 'in-price', 'in-buffer', 'in-share'].forEach(id => $(id).addEventListener('input', update));
  $('pdf-btn').addEventListener('click', downloadPDF);
});
