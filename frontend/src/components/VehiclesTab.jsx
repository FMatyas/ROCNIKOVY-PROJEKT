import React from 'react';
import { styles } from '../styles';
import VehicleDetailCard from './VehicleDetailCard';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' };
const stackStyle = { display: 'flex', flexDirection: 'column', gap: '16px' };
const vinBox = { display: 'grid', gridTemplateColumns: 'minmax(240px, 1fr) auto', gap: '12px', alignItems: 'end', padding: '14px', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)' };
const cardList = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginTop: '14px' };

export default function VehiclesTab({
  vehiclesList, activeVehicleId, expandedVehicleId, onToggleDetail,
  onSelectVehicle, onDeleteVehicle, newVehicle, setNewVehicle,
  onLookupVin, vinLoading, vinStatus, onAddVehicle,
}) {
  return (
    <div>
      <h2 style={styles.pageTitle}>Správa vozidel</h2>
      <div style={styles.cardGlass}>
        <h3 style={styles.subTitle}>➕ Přidat nové vozidlo</h3>
        <form onSubmit={onAddVehicle} style={stackStyle}>
          <div style={vinBox}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>VIN kód (17 znaků – automatické doplnění)</label>
              <input type="text" maxLength={17} placeholder="Např. WVWZZZ3CZ8E123456" value={newVehicle.vin} onChange={e => setNewVehicle({ ...newVehicle, vin: e.target.value.toUpperCase() })} style={styles.input} />
            </div>
            <button type="button" onClick={() => onLookupVin(newVehicle.vin)} disabled={vinLoading} style={{ ...styles.primaryButton, height: '42px', whiteSpace: 'nowrap' }} className="btn-glow">
              {vinLoading ? 'Načítám...' : '🔍 Načíst z VIN'}
            </button>
          </div>
          {vinStatus && <p style={{ ...styles.textMuted, margin: 0 }}>{vinStatus}</p>}
          <div style={gridStyle}>
            <div style={styles.inputGroup}><label style={styles.label}>Značka</label><input type="text" placeholder="Audi" value={newVehicle.brand} onChange={e => setNewVehicle({ ...newVehicle, brand: e.target.value })} style={styles.input} required /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Model</label><input type="text" placeholder="A4 Avant" value={newVehicle.model} onChange={e => setNewVehicle({ ...newVehicle, model: e.target.value })} style={styles.input} required /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Rok výroby</label><input type="number" placeholder="2001" value={newVehicle.year} onChange={e => setNewVehicle({ ...newVehicle, year: e.target.value })} style={styles.input} /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Motor</label><input type="text" placeholder="1.9 TDI" value={newVehicle.engine} onChange={e => setNewVehicle({ ...newVehicle, engine: e.target.value })} style={styles.input} /></div>
            <div style={styles.inputGroup}><label style={styles.label}>Výkon (kW)</label><input type="number" placeholder="96" value={newVehicle.power_kw} onChange={e => setNewVehicle({ ...newVehicle, power_kw: e.target.value })} style={styles.input} /></div>
            <div style={styles.inputGroup}><label style={styles.label}>SPZ</label><input type="text" placeholder="1AB 2345" value={newVehicle.license_plate} onChange={e => setNewVehicle({ ...newVehicle, license_plate: e.target.value.toUpperCase() })} style={styles.input} /></div>
          </div>
          <div><button type="submit" style={styles.primaryButton} className="btn-glow">Uložit vozidlo</button></div>
        </form>
      </div>

      <div style={{ ...styles.cardGlass, marginTop: '20px' }}>
        <h3 style={styles.subTitle}>🚗 Moje vozidla</h3>
        {vehiclesList.length > 0 ? (
          <div style={cardList}>
            {vehiclesList.map(v => (
              <VehicleDetailCard
                key={v.id}
                vehicle={v}
                isActive={v.id === activeVehicleId}
                isExpanded={expandedVehicleId === v.id}
                onSelect={onSelectVehicle}
                onToggleDetail={onToggleDetail}
                onDelete={onDeleteVehicle}
              />
            ))}
          </div>
        ) : <p style={styles.textMuted}>Zatím nemáš uložená žádná vozidla.</p>}
      </div>
    </div>
  );
}