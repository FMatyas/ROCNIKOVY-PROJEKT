import React from 'react';
import { styles } from '../styles';
import RouteMapPlanner from './RouteMapPlanner';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' };
const stackStyle = { display: 'flex', flexDirection: 'column', gap: '16px' };

const deleteBtnStyle = {
  background: 'rgba(239, 68, 68, 0.15)',
  color: '#f87171',
  border: '1px solid rgba(239, 68, 68, 0.35)',
  borderRadius: '8px',
  padding: '5px 10px',
  cursor: 'pointer',
  fontSize: '0.8rem',
  fontWeight: '600',
};

const exportBtnStyle = {
  background: 'rgba(59, 130, 246, 0.16)',
  color: '#60a5fa',
  border: '1px solid rgba(59, 130, 246, 0.35)',
  borderRadius: '10px',
  padding: '8px 14px',
  textDecoration: 'none',
  fontSize: '0.85rem',
  fontWeight: '600',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
};

export default function TripsTab({
  vehiclesList,
  tripVehicleId,
  setTripVehicleId,
  newTrip,
  setNewTrip,
  onAddTrip,
  onDeleteTrip,
  activeVehicleId,
  trips,
}) {
  const targetVehicleId = activeVehicleId || tripVehicleId || '';
  const exportUrl = targetVehicleId
    ? `/api/export/trips.csv?vehicle_id=${encodeURIComponent(targetVehicleId)}`
    : '/api/export/trips.csv';

  return (
    <div>
      <div style={styles.headerFlex}>
        <h2 style={styles.pageTitle}>Výlety a kniha jízd</h2>
        <a href={exportUrl} style={exportBtnStyle}>📥 Export knihy jízd (CSV)</a>
      </div>

      <div style={styles.cardGlass}>
        <form onSubmit={onAddTrip} style={stackStyle}>
          <RouteMapPlanner
            startText={newTrip.start_location}
            destinationText={newTrip.destination}
            onStartChange={val => setNewTrip(prev => ({ ...prev, start_location: val }))}
            onDestinationChange={val => setNewTrip(prev => ({ ...prev, destination: val }))}
            onRouteCalculated={({ distanceKm, durationMin, startLabel, destinationLabel }) => {
              setNewTrip(prev => ({
                ...prev,
                distance_km: String(distanceKm),
                title: prev.title || `${startLabel} → ${destinationLabel}`,
                note: prev.note || `Odhadovaný čas autem: ~${durationMin} min`,
              }));
            }}
          />

          <div style={gridStyle}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Vozidlo</label>
              <select value={tripVehicleId || ''} onChange={e => setTripVehicleId(e.target.value ? Number(e.target.value) : '')} style={styles.input} required>
                <option value="">— Vyber vozidlo —</option>
                {vehiclesList.map(v => <option key={v.id} value={v.id}>{v.name}{v.license_plate ? ` (${v.license_plate})` : ''}</option>)}
              </select>
            </div>
            <div style={styles.inputGroup}><label style={styles.label}>Název výletu</label><input type="text" placeholder="Cesta do Prahy" value={newTrip.title} onChange={e => setNewTrip({ ...newTrip, title: e.target.value })} style={styles.input} required /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Datum</label><input type="date" value={newTrip.date} onChange={e => setNewTrip({ ...newTrip, date: e.target.value })} style={styles.input} required /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Vzdálenost (km)</label><input type="number" step="0.1" placeholder="210.5" value={newTrip.distance_km} onChange={e => setNewTrip({ ...newTrip, distance_km: e.target.value })} style={styles.input} required /></div>
          </div>

          <div style={gridStyle}>
            <div style={styles.inputGroup}><label style={styles.label}>Odkud</label><input type="text" placeholder="Brno nebo klikni do mapy" value={newTrip.start_location} onChange={e => setNewTrip({ ...newTrip, start_location: e.target.value })} style={styles.input} /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Kam</label><input type="text" placeholder="Praha nebo klikni do mapy" value={newTrip.destination} onChange={e => setNewTrip({ ...newTrip, destination: e.target.value })} style={styles.input} /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Poznámka</label><input type="text" placeholder="Dálnice D1..." value={newTrip.note} onChange={e => setNewTrip({ ...newTrip, note: e.target.value })} style={styles.input} /></div>
          </div>

          <div><button type="submit" style={styles.primaryButton} className="btn-glow">Uložit výlet</button></div>
        </form>
      </div>

      <div style={styles.listSection}>
        {trips.map(t => (
          <div key={t.id} style={styles.listItemCard} className="card-hover">
            <div>
              <strong style={styles.itemTitle}>🗺️ {t.title}</strong>
              <p style={styles.itemSub}>{t.start_location || '—'} → {t.destination || '—'} <span style={styles.itemMeta}>({t.date})</span></p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={styles.itemBadgeBlue}>{t.distance_km} km</span>
              {onDeleteTrip && (
                <button type="button" onClick={() => onDeleteTrip(t.id)} style={deleteBtnStyle} title="Smazat výlet">🗑️</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}