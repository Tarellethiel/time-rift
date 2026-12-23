/* Mapa (Leaflet + OpenStreetMap), GPS, udaljenost i simulirano kretanje. */
const GameMap = (() => {
  let map, me, line, pins = [], watchId = null, position = null, simulated = false, centered = false, solo = false, active = 0;
  let onMove = () => {}, onPin = () => {}, onGpsError = () => {};

  /* Haversine: udaljenost u metrima */
  function distance(a, b) {
    const R = 6371000, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  /* Ugao od severa, u radijanima (za tačku na radaru) */
  function bearing(a, b) {
    return Math.atan2((b.lng - a.lng) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat);
  }

  function init(handlers) {
    ({ onMove, onPin, onGpsError } = handlers);
    if (map) return;
    map = L.map('map', { zoomControl: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    map.fitBounds(CONFIG.stations.map(s => [s.lat, s.lng]), { padding: [60, 60] });

    line = L.polyline([], { weight: 3, dashArray: '4 9', interactive: false }).addTo(map);
    pins = CONFIG.stations.map((s, i) =>
      L.marker([s.lat, s.lng], { icon: pinIcon(i, 'locked'), title: s.name, alt: s.name }).addTo(map).on('click', () => onPin(i)));

    map.on('click', e => {
      if (!simulated) return;
      setPosition(e.latlng);
      App.toast(`${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`);
    });
  }

  function pinIcon(i, state) {
    return L.divIcon({ className: '', iconSize: [48, 48], iconAnchor: [24, 24],
      html: `<div class="pin ${state}" style="--c:${CONFIG.stations[i].color}"><span>${state === 'done' ? '✓' : i + 1}</span></div>` });
  }
  function drawPins(solved) {
    active = solved;
    pins.forEach((pin, i) => pin.setIcon(pinIcon(i, i < solved ? 'done' : i === solved ? 'active' : 'locked')));
  }

  function setPosition(p) {
    position = { lat: p.lat, lng: p.lng };
    const icon = L.divIcon({ className: '', iconSize: [20, 20], html: `<div class="me ${simulated ? 'sim' : ''}"></div>` });
    if (!me) me = L.marker(position, { interactive: false, zIndexOffset: 500 }).addTo(map);
    me.setLatLng(position).setIcon(icon);
    onMove(position);
  }

  /* Test Mode: klizi do stanice umesto pravog hodanja */
  function walkTo(target, done) {
    const from = position, start = performance.now();
    (function step(now) {
      if (!simulated) return;
      const k = Math.min(1, Math.max(0, (now - start) / 700));
      setPosition({ lat: from.lat + (target.lat - from.lat) * k, lng: from.lng + (target.lng - from.lng) * k });
      k < 1 ? requestAnimationFrame(step) : done();
    })(start);
  }

  function startGps() {
    if (watchId !== null) return;
    if (!navigator.geolocation) return onGpsError('Ovaj pregledač nema GPS.');
    watchId = navigator.geolocation.watchPosition(
      p => {
        if (simulated) return;
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude });
        if (!centered) { centered = true; fit(); }
      },
      e => { if (!simulated) onGpsError(e.code === 1 ? 'Lokacija je blokirana. Dozvoli je u podešavanjima pregledača.' : 'Tražim GPS signal. Izađi na otvoreno.');
             if (e.code === 1) stopGps(); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  }
  /* Pregledač u džepu ne prati lokaciju: kad se igrač vrati u igru, odmah je osveži */
  function wake() {
    if (simulated || document.hidden || watchId === null) return;
    stopGps(); startGps();
  }
  document.addEventListener('visibilitychange', wake);
  function stopGps() { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; }

  function setSimulated(on) {
    simulated = on;
    if (on) { stopGps(); setPosition(CONFIG.testStart); fit(); }
    else {
      position = null; centered = false;
      if (me) { me.remove(); me = null; }
      line.setLatLngs([]); onMove(null); startGps();
    }
  }

  function drawLine(target, color) {
    line.setLatLngs(position && target ? [position, target] : []).setStyle({ color });
  }
  /* solo = prolog: gledaj samo igrača, stanice se još ne vide */
  function setSolo(on) {
    solo = on;
    pins.forEach(pin => { pin.setOpacity(on ? 0 : 1); });
    pins.forEach((pin, i) => pin.setZIndexOffset(i === active ? 400 : 0)); // porta i trg su blizu: aktivna stanica je uvek gore
  }

  /* Duhovi lete od igrača, svaki na svoju stanicu */
  function flyGhosts(done) {
    const stations = CONFIG.stations, from = position || map.getCenter();
    map.fitBounds([[from.lat, from.lng], ...stations.map(s => [s.lat, s.lng])], { padding: [50, 50], maxZoom: 18, animate: false });
    let landed = 0;
    const flyers = stations.filter(s => !s.finale);
    pins[stations.length - 1].setOpacity(1);
    flyers.forEach(s => {
      const i = stations.indexOf(s);
      const icon = L.divIcon({ className: '', iconSize: [56, 56], html: `<div class="flying-ghost">${Ghost.portrait(s)}</div>` });
      const ghost = L.marker(from, { icon, interactive: false, zIndexOffset: 1000 }).addTo(map);
      // Blagi luk, svaki duh skreće na svoju stranu
      const bend = (i % 2 ? -0.22 : 0.22), dLat = s.lat - from.lat, dLng = s.lng - from.lng;
      const start = performance.now() + 300 + i * 650;
      requestAnimationFrame(function step(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 1700)), k = t * t * (3 - 2 * t), arc = Math.sin(Math.PI * k) * bend;
        ghost.setLatLng([from.lat + dLat * k + dLng * arc, from.lng + dLng * k - dLat * arc]);
        if (t < 1) return requestAnimationFrame(step);
        ghost.remove(); pins[i].setOpacity(1); Sound.tone(330 + i * 110, 0, 0.4, 'triangle');
        if (++landed === flyers.length) setTimeout(done, 500);
      });
    });
  }

  function fit() {
    if (solo && position) return map.setView(position, 17);
    const points = CONFIG.stations.map(s => [s.lat, s.lng]);
    // Ako je igrač daleko od centra, ne zumiraj mapu na pola Vojvodine.
    if (position && distance(position, CONFIG.stations[0]) < 5000) points.push([position.lat, position.lng]);
    map.fitBounds(points, { padding: [50, 50], maxZoom: 18 });
  }
  function centerOnMe() { position ? map.setView(position, 18) : fit(); }
  const refresh = () => map && map.invalidateSize();

  return { init, drawPins, drawLine, walkTo, setSolo, flyGhosts, startGps, setSimulated, centerOnMe, fit, refresh, distance, bearing, get position() { return position; } };
})();
