import React from 'react';
import { getStyles, getThemePalette } from '../styles';
import VehicleDetailCard from './VehicleDetailCard';

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
  gap: '14px',
};

const stackStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
};

const cardList = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
  gap: '16px',
  marginTop: '14px',
};

export default function VehiclesTab({
  vehiclesList,
  activeVehicleId,
  expandedVehicleId,
  onToggleDetail,
  onSelectVehicle,
  onDeleteVehicle,
  onUpdateVehicle,
  newVehicle,
  setNewVehicle,
  onLookupVin,
  vinLoading,
  vinStatus,
  onAddVehicle,
  theme = 'dark',
  styles: externalStyles,
}) {
  const styles = externalStyles || getStyles(theme);
  const p = getThemePalette(theme);

  const vinBox = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '12px',
    alignItems: 'end',
    padding: '16px',
    borderRadius: '14px',
    backgroundColor: p.surfaceSubtle,
    border: `1px solid ${p.borderSoft}`,
  };

  const statusBanner = {
    margin: 0,
    padding: '10px 14px',
    borderRadius: '10px',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: p.badgeText,
    backgroundColor: p.badgeBg,
    border: `1px solid ${p.badgeBorder}`,
  };

  return (
    <div>
      <div style={styles.headerFlex}>
        <div>
          <h2 style={{ ...styles.pageTitle, margin: 0 }}>Správa vozidel</h2>
          <p style={{ ...styles.textMuted, margin: '6px 0 0' }}>
            Načtení dat podle VIN, úprava SPZ a kompletní eTechničák na jedno kliknutí.
          </p>
        </div>
        <span style={styles.liveBadge}>
          {vehiclesList.length} {vehiclesList.length === 1 ? 'vozidlo' : vehiclesList.length >= 2 && vehiclesList.length <= 4 ? 'vozidla' : 'vozidel'}
        </span>
      </div>

      <div style={styles.cardGlass} className="card-hover">
        <h3 style={styles.subTitle}>➕ Přidat nové vozidlo</h3>
        <form onSubmit={onAddVehicle} style={stackStyle}>
          <div style={vinBox}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>VIN kód (17 znaků – automatické doplnění z MDČR / VIN)</label>
              <input
                type="text"
                maxLength={17}
                placeholder="Např. WVWZZZ3CZ8E123456"
                value={newVehicle.vin}
                onChange={e => setNewVehicle({ ...newVehicle, vin: e.target.value.toUpperCase() })}
                style={styles.input}
              />
            </div>
            <button
              type="button"
              onClick={() => onLookupVin(newVehicle.vin)}
              disabled={vinLoading}
              style={{ ...styles.primaryButton, height: '46px', marginTop: 0, whiteSpace: 'nowrap', padding: '0 18px' }}
              className="btn-glow"
            >
              {vinLoading ? 'Načítám...' : '🔍 Načíst z VIN'}
            </button>
          </div>

          {vinStatus && <p style={statusBanner}>{vinStatus}</p>}

          <div style={gridStyle}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Značka</label>
              <input
                type="text"
                placeholder="Audi"
                value={newVehicle.brand}
                onChange={e => setNewVehicle({ ...newVehicle, brand: e.target.value })}
                style={styles.input}
                required
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Model</label>
              <input
                type="text"
                placeholder="A4 Avant"
                value={newVehicle.model}
                onChange={e => setNewVehicle({ ...newVehicle, model: e.target.value })}
                style={styles.input}
                required
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Rok výroby</label>
              <input
                type="number"
                placeholder="2001"
                value={newVehicle.year}
                onChange={e => setNewVehicle({ ...newVehicle, year: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Motor</label>
              <input
                type="text"
                placeholder="1.9 TDI"
                value={newVehicle.engine}
                onChange={e => setNewVehicle({ ...newVehicle, engine: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Výkon (kW)</label>
              <input
                type="number"
                placeholder="96"
                value={newVehicle.power_kw}
                onChange={e => setNewVehicle({ ...newVehicle, power_kw: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>SPZ</label>
              <input
                type="text"
                placeholder="1AB 2345"
                value={newVehicle.license_plate}
                onChange={e => setNewVehicle({ ...newVehicle, license_plate: e.target.value.toUpperCase() })}
                style={{ ...styles.input, fontWeight: '700', letterSpacing: '0.06em' }}
              />
            </div>
          </div>

          <div>
            <button type="submit" style={styles.primaryButtonInline} className="btn-glow">
              💾 Uložit vozidlo
            </button>
          </div>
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
                onUpdateVehicle={onUpdateVehicle}
                theme={theme}
                styles={styles}
              />
            ))}
          </div>
        ) : (
          <p style={{ ...styles.textMuted, margin: 0 }}>Zatím nemáš uložená žádná vozidla.</p>
        )}
      </div>
    </div>
  );
}