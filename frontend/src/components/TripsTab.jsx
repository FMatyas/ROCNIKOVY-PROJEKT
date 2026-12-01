import React from 'react';
import { styles } from '../styles';
import RouteMapPlanner from './RouteMapPlanner';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' };
const stackStyle = { display: 'flex', flexDirection: 'column', gap: '16px' };

export default function TripsTab({
  vehiclesList, tripVehicleId, setTripVehicleId,
  newTrip, setNewTrip, onAddTrip, trips,
}) {
  return (
    <div>
      <h2 style={styles.pageTitle}>Výlety a kniha jízd</h2>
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
            <span style={styles.itemBadgeBlue}>{t.distance_km} km</span>
          </div>
        ))}
      </div>
    </div>
  );
}