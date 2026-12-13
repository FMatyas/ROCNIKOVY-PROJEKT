import React from 'react';
import { styles } from '../styles';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' };
const stackStyle = { display: 'flex', flexDirection: 'column', gap: '16px' };

export function getExpiryBadgeInfo(expiryDateStr) {
  if (!expiryDateStr) return { text: 'Nezadáno', bg: 'rgba(148,163,184,0.15)', color: '#94a3b8' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr + 'T00:00:00');
  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `Prošlé (${Math.abs(diffDays)} dní)`, bg: 'rgba(239,68,68,0.2)', color: '#f87171', days: diffDays };
  }
  if (diffDays <= 30) {
    return { text: `Zbývá ${diffDays} dní`, bg: 'rgba(245,158,11,0.2)', color: '#fbbf24', days: diffDays };
  }
  if (diffDays <= 60) {
    return { text: `Zbývá ${diffDays} dní`, bg: 'rgba(59,130,246,0.2)', color: '#60a5fa', days: diffDays };
  }
  return { text: `Platné (${diffDays} dní)`, bg: 'rgba(16,185,129,0.2)', color: '#34d399', days: diffDays };
}

export function computeServiceIntervals(refuelings, services) {
  const maxRefOdo = refuelings.reduce((max, r) => Math.max(max, Number(r.odometer) || 0), 0);
  const maxSrvOdo = services.reduce((max, s) => Math.max(max, Number(s.mileage) || 0), 0);
  const currentOdo = Math.max(maxRefOdo, maxSrvOdo);

  const rules = [
    { key: 'oil', label: 'Výměna oleje', keywords: ['olej', 'oil'], kmInterval: 15000, daysInterval: 365 },
    { key: 'timing', label: 'Rozvody', keywords: ['rozvod'], kmInterval: 90000, daysInterval: 1825 },
  ];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return rules.map(rule => {
    const matched = services
      .filter(s => rule.keywords.some(kw => (s.title || '').toLowerCase().includes(kw)))
      .sort((a, b) => (Number(b.mileage) || 0) - (Number(a.mileage) || 0));

    const last = matched[0];
    if (!last) {
      return { ...rule, found: false, currentOdo };
    }

    const lastKm = Number(last.mileage) || 0;
    const nextKm = lastKm + rule.kmInterval;
    const kmLeft = currentOdo > 0 ? nextKm - currentOdo : null;

    let daysLeft = null;
    if (last.date) {
      const nextDate = new Date(last.date + 'T00:00:00');
      nextDate.setDate(nextDate.getDate() + rule.daysInterval);
      daysLeft = Math.ceil((nextDate - today) / (1000 * 60 * 60 * 24));
    }

    return { ...rule, found: true, lastTitle: last.title, lastDate: last.date, lastKm, nextKm, kmLeft, daysLeft, currentOdo };
  });
}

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

export default function VehicleLogsTabs({
  activeTab,
  activeVehicleId,
  refuelings,
  services,
  documents,
  newRefueling,
  setNewRefueling,
  onAddRefueling,
  onDeleteRefueling,
  newService,
  setNewService,
  onAddService,
  onDeleteService,
  newDocument,
  setNewDocument,
  onAddDocument,
  onDeleteDocument,
}) {
  const exportQuery = activeVehicleId ? `?vehicle_id=${encodeURIComponent(activeVehicleId)}` : '';

  if (activeTab === 'refuelings') {
    return (
      <div>
        <div style={styles.headerFlex}>
          <h2 style={styles.pageTitle}>Evidence tankování</h2>
          <a href={`/api/export/costs.csv${exportQuery}`} style={exportBtnStyle}>📥 Export nákladů (CSV)</a>
        </div>
        <div style={styles.cardGlass}>
          <form onSubmit={onAddRefueling} style={stackStyle}>
            <div style={gridStyle}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Datum</label>
                <input type="date" value={newRefueling.date} onChange={e => setNewRefueling({ ...newRefueling, date: e.target.value })} style={styles.input} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Objem (litry)</label>
                <input type="number" step="0.01" placeholder="45.5" value={newRefueling.liters} onChange={e => setNewRefueling({ ...newRefueling, liters: e.target.value })} style={styles.input} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Celková cena (Kč)</label>
                <input type="number" step="0.01" placeholder="1650" value={newRefueling.price_total} onChange={e => setNewRefueling({ ...newRefueling, price_total: e.target.value })} style={styles.input} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Stav tachometru (km)</label>
                <input type="number" placeholder="185000" value={newRefueling.odometer} onChange={e => setNewRefueling({ ...newRefueling, odometer: e.target.value })} style={styles.input} required />
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#e2e8f0', cursor: 'pointer', fontSize: '0.92rem' }}>
                <input
                  type="checkbox"
                  checked={newRefueling.is_full_tank ?? true}
                  onChange={e => setNewRefueling({ ...newRefueling, is_full_tank: e.target.checked })}
                  style={{ width: '17px', height: '17px', accentColor: '#10b981' }}
                />
                <span>Plná nádrž (přesný výpočet spotřeby mezi plnými nádržemi)</span>
              </label>
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Poznámka</label>
              <input type="text" placeholder="Verva Diesel, Benzina..." value={newRefueling.note} onChange={e => setNewRefueling({ ...newRefueling, note: e.target.value })} style={styles.input} />
            </div>
            <div>
              <button type="submit" style={styles.primaryButton} className="btn-glow">Zaznamenat tankování</button>
            </div>
          </form>
        </div>

        <div style={styles.listSection}>
          {refuelings.map(r => (
            <div key={r.id} style={styles.listItemCard} className="card-hover">
              <div>
                <strong style={styles.itemTitle}>⛽ {r.liters} l</strong>
                <span style={styles.itemMeta}> • {r.date} • {r.odometer} km • {r.is_full_tank === false ? 'Částečné' : 'Plná nádrž'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={styles.itemBadgeEmerald}>{r.price_total} Kč</span>
                <button type="button" onClick={() => onDeleteRefueling(r.id)} style={deleteBtnStyle} title="Smazat záznam">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'services') {
    const intervals = computeServiceIntervals(refuelings, services);
    return (
      <div>
        <div style={styles.headerFlex}>
          <h2 style={styles.pageTitle}>Servis a údržba</h2>
          <a href={`/api/export/costs.csv${exportQuery}`} style={exportBtnStyle}>📥 Export nákladů (CSV)</a>
        </div>

        <div style={{ ...gridStyle, marginBottom: '18px' }}>
          {intervals.map(item => {
            const isWarning = item.found && ((item.kmLeft !== null && item.kmLeft <= 1500) || (item.daysLeft !== null && item.daysLeft <= 30));
            const isOverdue = item.found && ((item.kmLeft !== null && item.kmLeft < 0) || (item.daysLeft !== null && item.daysLeft < 0));
            const accent = !item.found ? '#94a3b8' : isOverdue ? '#f87171' : isWarning ? '#fbbf24' : '#34d399';
            return (
              <div key={item.key} style={{ ...styles.cardGlass, borderLeft: `4px solid ${accent}` }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>⏱️ Servisní interval: {item.label}</div>
                {item.found ? (
                  <>
                    <div style={{ fontWeight: '700', color: accent, fontSize: '1.05rem' }}>
                      {item.kmLeft !== null ? (item.kmLeft >= 0 ? `Zbývá ${item.kmLeft.toLocaleString('cs-CZ')} km` : `Přetaženo o ${Math.abs(item.kmLeft).toLocaleString('cs-CZ')} km`) : `Příští v ${item.nextKm.toLocaleString('cs-CZ')} km`}
                      {item.daysLeft !== null ? ` • ${item.daysLeft >= 0 ? `${item.daysLeft} dní` : `${Math.abs(item.daysLeft)} dní po termínu`}` : ''}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
                      Naposledy: {item.lastTitle} ({item.lastDate}, {item.lastKm.toLocaleString('cs-CZ')} km)
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: '0.88rem', color: '#cbd5e1' }}>
                    Zatím bez záznamu (přidej servis obsahující slovo „{item.keywords[0]}“).
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={styles.cardGlass}>
          <form onSubmit={onAddService} style={stackStyle}>
            <div style={gridStyle}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Co se dělalo</label>
                <input type="text" placeholder="Výměna oleje a filtrů" value={newService.title} onChange={e => setNewService({ ...newService, title: e.target.value })} style={styles.input} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Datum</label>
                <input type="date" value={newService.date} onChange={e => setNewService({ ...newService, date: e.target.value })} style={styles.input} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Cena (Kč)</label>
                <input type="number" step="0.01" placeholder="3200" value={newService.cost} onChange={e => setNewService({ ...newService, cost: e.target.value })} style={styles.input} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Najeto (km)</label>
                <input type="number" placeholder="184500" value={newService.mileage} onChange={e => setNewService({ ...newService, mileage: e.target.value })} style={styles.input} required />
              </div>
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Poznámka</label>
              <input type="text" placeholder="Castrol 5W-40..." value={newService.note} onChange={e => setNewService({ ...newService, note: e.target.value })} style={styles.input} />
            </div>
            <div>
              <button type="submit" style={styles.primaryButton} className="btn-glow">Přidat záznam</button>
            </div>
          </form>
        </div>

        <div style={styles.listSection}>
          {services.map(s => (
            <div key={s.id} style={styles.listItemCard} className="card-hover">
              <div>
                <strong style={styles.itemTitle}>🛠️ {s.title}</strong>
                <span style={styles.itemMeta}> • {s.date} • {s.mileage} km</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={styles.itemBadgeAmber}>{s.cost} Kč</span>
                <button type="button" onClick={() => onDeleteService(s.id)} style={deleteBtnStyle} title="Smazat záznam">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 style={styles.pageTitle}>Doklady, STK a pojištění</h2>
      <div style={styles.cardGlass}>
        <form onSubmit={onAddDocument} style={stackStyle}>
          <div style={gridStyle}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Typ dokladu</label>
              <select value={newDocument.doc_type} onChange={e => setNewDocument({ ...newDocument, doc_type: e.target.value })} style={styles.input}>
                <option value="STK">STK + Emise</option>
                <option value="Povinné ručení">Povinné ručení</option>
                <option value="Havarijní pojištění">Havarijní pojištění</option>
                <option value="Dálniční známka">Dálniční známka</option>
              </select>
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Platnost do</label>
              <input type="date" value={newDocument.expiry_date} onChange={e => setNewDocument({ ...newDocument, expiry_date: e.target.value })} style={styles.input} required />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Poznámka</label>
              <input type="text" placeholder="Číslo smlouvy, pojišťovna..." value={newDocument.note} onChange={e => setNewDocument({ ...newDocument, note: e.target.value })} style={styles.input} />
            </div>
          </div>
          <div>
            <button type="submit" style={styles.primaryButton} className="btn-glow">Uložit doklad</button>
          </div>
        </form>
      </div>

      <div style={styles.listSection}>
        {documents.map(d => {
          const badge = getExpiryBadgeInfo(d.expiry_date);
          return (
            <div key={d.id} style={styles.listItemCard} className="card-hover">
              <div>
                <strong style={styles.itemTitle}>📄 {d.doc_type}</strong>
                <span style={styles.itemMeta}> • do {d.expiry_date} • {d.note || 'Bez poznámky'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '0.82rem', fontWeight: '600', background: badge.bg, color: badge.color }}>
                  {badge.text}
                </span>
                <button type="button" onClick={() => onDeleteDocument(d.id)} style={deleteBtnStyle} title="Smazat doklad">🗑️</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}