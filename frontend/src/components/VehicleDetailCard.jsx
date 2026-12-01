import React from 'react';
import { styles } from '../styles';

const detailBox = {
  marginTop: '8px',
  paddingTop: '10px',
  borderTop: '1px solid rgba(255, 255, 255, 0.1)',
  fontSize: '0.86rem',
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '6px 12px',
};

const secBtn = {
  padding: '8px 12px',
  borderRadius: '8px',
  border: '1px solid rgba(148, 163, 184, 0.35)',
  background: 'rgba(148, 163, 184, 0.12)',
  color: '#e2e8f0',
  fontWeight: '600',
  cursor: 'pointer',
};

const delBtn = {
  padding: '8px 12px',
  borderRadius: '8px',
  border: '1px solid rgba(239, 68, 68, 0.45)',
  background: 'rgba(239, 68, 68, 0.14)',
  color: '#fca5a5',
  fontWeight: '600',
  cursor: 'pointer',
};

const cardStyle = (isActive) => ({
  padding: '14px',
  borderRadius: '12px',
  background: isActive ? 'rgba(59, 130, 246, 0.14)' : 'rgba(255, 255, 255, 0.03)',
  border: isActive ? '1px solid rgba(96, 165, 250, 0.6)' : '1px solid rgba(255, 255, 255, 0.08)',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
});

export default function VehicleDetailCard({
  vehicle: v,
  isActive,
  isExpanded,
  onSelect,
  onToggleDetail,
  onDelete,
}) {
  return (
    <div style={cardStyle(isActive)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <strong style={{ fontSize: '1.05rem' }}>{v.name}</strong>
        {isActive && <span style={styles.liveBadge}>Aktivní</span>}
      </div>

      <div style={{ ...styles.textMuted, fontSize: '0.88rem' }}>
        {v.license_plate ? `SPZ: ${v.license_plate} • ` : ''}
        {v.year ? `Rok: ${v.year}` : ''}
        {v.power_kw ? ` • ${v.power_kw} kW` : ''}
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
        {!isActive && (
          <button type="button" onClick={() => onSelect(v.id)} style={secBtn}>
            Vybrat
          </button>
        )}
        <button type="button" onClick={() => onToggleDetail(v.id)} style={secBtn}>
          {isExpanded ? '▲ Skrýt info' : '▼ Info z DB'}
        </button>
        <button type="button" onClick={() => onDelete(v.id, v.name)} style={delBtn}>
          🗑️ Smazat
        </button>
      </div>

      {isExpanded && (
        <div style={detailBox}>
          <div><span style={styles.textMuted}>ID:</span> {v.id}</div>
          <div><span style={styles.textMuted}>SPZ:</span> {v.license_plate || '—'}</div>
          <div><span style={styles.textMuted}>Značka:</span> {v.brand || '—'}</div>
          <div><span style={styles.textMuted}>Model:</span> {v.model || '—'}</div>
          <div><span style={styles.textMuted}>Rok:</span> {v.year || '—'}</div>
          <div><span style={styles.textMuted}>Výkon:</span> {v.power_kw ? `${v.power_kw} kW` : '—'}</div>
          {v.fuel_type && <div><span style={styles.textMuted}>Palivo:</span> {v.fuel_type}</div>}
          {v.color && <div><span style={styles.textMuted}>Barva:</span> {v.color}</div>}
          <div style={{ gridColumn: '1 / -1' }}><span style={styles.textMuted}>Motor:</span> {v.engine || '—'}</div>
          <div style={{ gridColumn: '1 / -1' }}><span style={styles.textMuted}>VIN:</span> {v.vin || '—'}</div>
          {v.stk_valid_to && <div style={{ gridColumn: '1 / -1' }}><span style={styles.textMuted}>STK platnost:</span> {v.stk_valid_to}</div>}
          {v.emissions_valid_to && <div style={{ gridColumn: '1 / -1' }}><span style={styles.textMuted}>Emise platnost:</span> {v.emissions_valid_to}</div>}
        </div>
      )}
    </div>
  );
}