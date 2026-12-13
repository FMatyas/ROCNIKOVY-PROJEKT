import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { getStyles, getThemePalette } from '../styles';

export default function RouteMapPlanner({
  startText,
  destinationText,
  onStartChange,
  onDestinationChange,
  onRouteCalculated,
  theme = 'dark',
  styles: externalStyles,
}) {
  const styles = externalStyles || getStyles(theme);
  const p = getThemePalette(theme);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const clickStepRef = useRef('start');

  const [clickMode, setClickMode] = useState('start');
  const [startCoords, setStartCoords] = useState(null);
  const [endCoords, setEndCoords] = useState(null);
  const [routeSummary, setRouteSummary] = useState(null);
  const [routeGeoJson, setRouteGeoJson] = useState(null);
  const [mapStatus, setMapStatus] = useState('Kliknutím do mapy nastavíš Start (A) a Cíl (B), nebo zadej názvy míst.');
  const [calculating, setCalculating] = useState(false);

  useEffect(() => { clickStepRef.current = clickMode; }, [clickMode]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const map = L.map(mapContainerRef.current).setView([49.8175, 15.473], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map);
    const group = L.layerGroup().addTo(map);
    layerGroupRef.current = group;

    map.on('click', (e) => {
      const pt = { lat: e.latlng.lat, lng: e.latlng.lng };
      const label = `${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`;
      if (clickStepRef.current === 'start') {
        setStartCoords(pt);
        onStartChange(label);
        setClickMode('end');
        setMapStatus('Start (A) nastaven. Teď klikni do mapy na Cíl (B).');
      } else {
        setEndCoords(pt);
        onDestinationChange(label);
        setClickMode('start');
        setMapStatus('Cíl (B) nastaven. Počítám trasu autem...');
      }
    });

    mapInstanceRef.current = map;
    return () => { map.remove(); mapInstanceRef.current = null; layerGroupRef.current = null; };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;
    group.clearLayers();
    const boundsPoints = [];
    const routeColor = p.isLight ? '#6f4224' : '#38bdf8';

    if (startCoords) {
      L.circleMarker([startCoords.lat, startCoords.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#0d9488', fillOpacity: 1 }).bindTooltip('Start (A)').addTo(group);
      boundsPoints.push([startCoords.lat, startCoords.lng]);
    }
    if (endCoords) {
      L.circleMarker([endCoords.lat, endCoords.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#dc2626', fillOpacity: 1 }).bindTooltip('Cíl (B)').addTo(group);
      boundsPoints.push([endCoords.lat, endCoords.lng]);
    }
    if (routeGeoJson) {
      const line = L.geoJSON(routeGeoJson, { style: { color: routeColor, weight: 5, opacity: 0.92 } }).addTo(group);
      if (line.getBounds().isValid()) { map.fitBounds(line.getBounds(), { padding: [30, 30] }); return; }
    }
    if (boundsPoints.length === 1) map.setView(boundsPoints[0], 12);
    else if (boundsPoints.length > 1) map.fitBounds(boundsPoints, { padding: [30, 30] });
  }, [startCoords, endCoords, routeGeoJson, p.isLight]);

  const geocodePlace = async (query) => {
    const trimmed = (query || '').trim();
    if (!trimmed) return null;
    const coordMatch = trimmed.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (coordMatch) return { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]) };
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`, { headers: { Accept: 'application/json' } });
    const list = await res.json();
    return Array.isArray(list) && list.length ? { lat: parseFloat(list[0].lat), lng: parseFloat(list[0].lon) } : null;
  };

  const calculateDrivingRoute = async (overrideStart = startCoords, overrideEnd = endCoords) => {
    setCalculating(true);
    setMapStatus('Hledám souřadnice a počítám trasu autem...');
    try {
      let a = overrideStart || (startText ? await geocodePlace(startText) : null);
      let b = overrideEnd || (destinationText ? await geocodePlace(destinationText) : null);
      if (!overrideStart && a) setStartCoords({ lat: a.lat, lng: a.lng });
      if (!overrideEnd && b) setEndCoords({ lat: b.lat, lng: b.lng });
      if (!a || !b) { setMapStatus('Nepodařilo se najít start nebo cíl.'); setCalculating(false); return; }

      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`);
      const data = await res.json();
      if (data.code !== 'Ok' || !data.routes?.length) { setMapStatus('Trasu se nepodařilo spočítat.'); setCalculating(false); return; }

      const route = data.routes[0];
      const distanceKm = (route.distance / 1000).toFixed(1);
      const durationMin = Math.round(route.duration / 60);
      setRouteGeoJson(route.geometry);
      setRouteSummary({ distanceKm, durationMin });
      setMapStatus(`Trasa vypočítána: ${distanceKm} km (cca ${durationMin} min autem).`);
      onRouteCalculated?.({
        distanceKm,
        durationMin,
        startLabel: startText || `${a.lat.toFixed(5)}, ${a.lng.toFixed(5)}`,
        destinationLabel: destinationText || `${b.lat.toFixed(5)}, ${b.lng.toFixed(5)}`,
      });
    } catch { setMapStatus('Chyba při výpočtu trasy.'); }
    finally { setCalculating(false); }
  };

  useEffect(() => { if (startCoords && endCoords) calculateDrivingRoute(startCoords, endCoords); }, [startCoords, endCoords]);

  const clearRoute = () => {
    setStartCoords(null); setEndCoords(null); setRouteGeoJson(null); setRouteSummary(null);
    setClickMode('start'); onStartChange(''); onDestinationChange('');
    setMapStatus('Mapa vyčištěna. Klikni na Start (A) nebo zadej místa.');
  };

  const boxStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px',
    borderRadius: '14px',
    backgroundColor: p.surfaceSubtle,
    border: `1px solid ${p.borderSoft}`,
  };

  const secBtn = {
    padding: '8px 12px',
    borderRadius: '8px',
    border: `1px solid ${p.inputBorder}`,
    backgroundColor: p.inputBg,
    color: p.textMain,
    fontWeight: '700',
    fontSize: '0.84rem',
    cursor: 'pointer',
  };

  const activeModeBtn = {
    ...styles.primaryButtonInline,
    padding: '8px 14px',
    fontSize: '0.84rem',
  };

  return (
    <div style={boxStyle}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: p.textMain }}>
            🗺️ Interaktivní mapa a výpočet trasy autem
          </h4>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: p.textMuted, fontWeight: '500' }}>
            {mapStatus}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setClickMode('start')} style={clickMode === 'start' ? activeModeBtn : secBtn}>
            Klik: Start (A)
          </button>
          <button type="button" onClick={() => setClickMode('end')} style={clickMode === 'end' ? activeModeBtn : secBtn}>
            Klik: Cíl (B)
          </button>
          <button type="button" onClick={() => calculateDrivingRoute(null, null)} disabled={calculating} style={activeModeBtn} className="btn-glow">
            {calculating ? 'Počítám...' : '📏 Vypočítat trasu autem'}
          </button>
          <button type="button" onClick={clearRoute} style={secBtn}>
            Vymazat mapu
          </button>
        </div>
      </div>

      <div
        ref={mapContainerRef}
        style={{
          height: '320px',
          width: '100%',
          borderRadius: '10px',
          overflow: 'hidden',
          border: `1px solid ${p.borderSoft}`,
          zIndex: 1,
        }}
      />

      {routeSummary && (
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.92rem', color: p.textMain }}>
          <span><strong>Vzdálenost autem:</strong> {routeSummary.distanceKm} km</span>
          <span><strong>Odhadovaný čas:</strong> ~{routeSummary.durationMin} min</span>
        </div>
      )}
    </div>
  );
}