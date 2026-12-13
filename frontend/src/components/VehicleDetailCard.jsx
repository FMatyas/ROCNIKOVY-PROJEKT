import React, { useMemo, useState } from 'react';
import { getStyles, getThemePalette } from '../styles';

const FIELD_LABELS = {
  Vin: 'VIN',
  TovarniZnacka: 'Tovární značka',
  ObchodniOznaceni: 'Obchodní označení',
  Typ: 'Typ vozidla',
  Varianta: 'Varianta',
  Verze: 'Verze',
  Kategorie: 'Kategorie vozidla',
  DruhVozidla: 'Druh vozidla',
  Karoserie: 'Karoserie',
  Barva: 'Barva',
  PocetMist: 'Počet míst',
  DatumPrvniRegistrace: 'Datum první registrace',
  DatumPrvniRegistraceVCr: 'Datum první registrace v ČR',
  CisloTp: 'Číslo TP',
  CisloOrv: 'Číslo ORV',
  PravidelnaTechnickaProhlidkaDo: 'STK platná do',
  MotorTyp: 'Typ motoru',
  MotorZdvihObjem: 'Zdvihový objem (cm³)',
  MotorMaxVykon: 'Max. výkon (kW)',
  Palivo: 'Palivo',
  Prevodovka: 'Převodovka',
  EmisniNorma: 'Emisní norma',
  Delka: 'Délka (mm)',
  Sirka: 'Šířka (mm)',
  Vyska: 'Výška (mm)',
  Rozvor: 'Rozvor (mm)',
  ProvozniHmotnost: 'Provozní hmotnost (kg)',
  NejvetsiPovolenaHmotnost: 'Největší povolená hmotnost (kg)',
  HmotnostBrzdenehoPripojnehoVozidla: 'Brzděný přívěs (kg)',
  HmotnostNebrzdenehoPripojnehoVozidla: 'Nebrzděný přívěs (kg)',
  KolaAPneumatiky: 'Kola a pneumatiky',
  BrzdovaSoustava: 'Brzdová soustava',
};

const SECTION_MAP = {
  Vin: 'Identifikace a registrace',
  TovarniZnacka: 'Identifikace a registrace',
  ObchodniOznaceni: 'Identifikace a registrace',
  Typ: 'Identifikace a registrace',
  Varianta: 'Identifikace a registrace',
  Verze: 'Identifikace a registrace',
  Kategorie: 'Identifikace a registrace',
  DruhVozidla: 'Identifikace a registrace',
  Karoserie: 'Identifikace a registrace',
  Barva: 'Identifikace a registrace',
  PocetMist: 'Identifikace a registrace',
  DatumPrvniRegistrace: 'Doklady a STK',
  DatumPrvniRegistraceVCr: 'Doklady a STK',
  CisloTp: 'Doklady a STK',
  CisloOrv: 'Doklady a STK',
  PravidelnaTechnickaProhlidkaDo: 'Doklady a STK',
  MotorTyp: 'Motor a pohon',
  MotorZdvihObjem: 'Motor a pohon',
  MotorMaxVykon: 'Motor a pohon',
  Palivo: 'Motor a pohon',
  Prevodovka: 'Motor a pohon',
  EmisniNorma: 'Motor a pohon',
  Delka: 'Rozměry a hmotnosti',
  Sirka: 'Rozměry a hmotnosti',
  Vyska: 'Rozměry a hmotnosti',
  Rozvor: 'Rozměry a hmotnosti',
  ProvozniHmotnost: 'Rozměry a hmotnosti',
  NejvetsiPovolenaHmotnost: 'Rozměry a hmotnosti',
  HmotnostBrzdenehoPripojnehoVozidla: 'Rozměry a hmotnosti',
  HmotnostNebrzdenehoPripojnehoVozidla: 'Rozměry a hmotnosti',
  KolaAPneumatiky: 'Kola a brzdy',
  BrzdovaSoustava: 'Kola a brzdy',
};

const SECTION_ORDER = [
  'Identifikace a registrace',
  'Doklady a STK',
  'Motor a pohon',
  'Rozměry a hmotnosti',
  'Kola a brzdy',
  'Ostatní údaje',
];

function formatLabel(key) {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
}

function formatValue(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'boolean') return val ? 'Ano' : 'Ne';
  if (Array.isArray(val)) {
    const parts = val.map(formatValue).filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  }
  if (typeof val === 'object') {
    const pairs = Object.entries(val)
      .map(([k, v]) => {
        const fv = formatValue(v);
        return fv ? `${formatLabel(k)}: ${fv}` : null;
      })
      .filter(Boolean);
    return pairs.length ? pairs.join('; ') : null;
  }
  const str = String(val).trim();
  if (!str || ['-', '—', 'N/A', 'null', 'None'].includes(str)) return null;
  return str;
}

export default function VehicleDetailCard({
  vehicle,
  isActive,
  isExpanded,
  onSelect,
  onToggleDetail,
  onDelete,
  onUpdateVehicle,
  theme = 'dark',
  styles: externalStyles,
}) {
  const styles = externalStyles || getStyles(theme);
  const p = getThemePalette(theme);

  const [editingPlate, setEditingPlate] = useState(false);
  const [plateValue, setPlateValue] = useState(vehicle.license_plate || '');
  const [savingPlate, setSavingPlate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const items = useMemo(() => {
    if (Array.isArray(vehicle.technical_items) && vehicle.technical_items.length > 0) {
      return vehicle.technical_items;
    }

    let raw = vehicle.raw_mdcr ?? vehicle.mdcr_raw_json;
    if (typeof raw === 'string') {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = null;
      }
    }
    if (!raw || typeof raw !== 'object') return [];

    return Object.entries(raw)
      .map(([key, val]) => {
        const formatted = formatValue(val);
        if (!formatted) return null;
        return {
          key,
          label: formatLabel(key),
          value: formatted,
          section: SECTION_MAP[key] || 'Ostatní údaje',
        };
      })
      .filter(Boolean);
  }, [vehicle.technical_items, vehicle.raw_mdcr, vehicle.mdcr_raw_json]);

  const groupedSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          i =>
            i.label.toLowerCase().includes(q) ||
            i.value.toLowerCase().includes(q) ||
            i.key.toLowerCase().includes(q) ||
            i.section.toLowerCase().includes(q)
        )
      : items;

    const map = new Map();
    for (const sec of SECTION_ORDER) map.set(sec, []);
    for (const item of filtered) {
      if (!map.has(item.section)) map.set(item.section, []);
      map.get(item.section).push(item);
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [items, searchQuery]);

  const handlePlateSave = async (e) => {
    e.preventDefault();
    if (!onUpdateVehicle) return;
    setSavingPlate(true);
    try {
      const ok = await onUpdateVehicle(vehicle.id, { license_plate: plateValue.trim().toUpperCase() });
      if (ok) setEditingPlate(false);
    } finally {
      setSavingPlate(false);
    }
  };

  const plateBadgeStyle = {
    padding: '4px 10px',
    borderRadius: '8px',
    background: p.isLight
      ? 'linear-gradient(135deg, #6f4224 0%, #4a2a14 100%)'
      : 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
    color: '#ffffff',
    fontWeight: '800',
    fontSize: '0.8rem',
    letterSpacing: '0.08em',
  };

  const secondaryBtnStyle = {
    padding: '8px 12px',
    borderRadius: '10px',
    border: `1px solid ${p.inputBorder}`,
    backgroundColor: p.surfaceSubtle,
    color: p.textMain,
    fontWeight: '700',
    fontSize: '0.8rem',
    cursor: 'pointer',
  };

  const primaryActionBtnStyle = {
    padding: '8px 12px',
    borderRadius: '10px',
    border: `1px solid ${p.borderSoft}`,
    background: p.isLight
      ? 'linear-gradient(135deg, #6f4224 0%, #4a2a14 100%)'
      : 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: '0.8rem',
    cursor: 'pointer',
  };

  const deleteActionBtnStyle = {
    padding: '8px 12px',
    borderRadius: '10px',
    border: p.isLight ? '1px solid rgba(153, 27, 27, 0.3)' : '1px solid rgba(248, 113, 113, 0.32)',
    backgroundColor: p.isLight ? 'rgba(153, 27, 27, 0.12)' : 'rgba(239, 68, 68, 0.14)',
    color: p.isLight ? '#991b1b' : '#fca5a5',
    fontWeight: '700',
    fontSize: '0.8rem',
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        ...styles.cardGlass,
        gridColumn: isExpanded ? '1 / -1' : undefined,
        borderColor: isActive ? p.focusBorder : p.borderSoft,
        boxShadow: isActive ? `0 14px 32px -8px ${p.focusRing}` : styles.cardGlass.boxShadow,
      }}
      className="card-hover"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={plateBadgeStyle}>
              {vehicle.license_plate || 'BEZ SPZ'}
            </span>
            {isActive && (
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  backgroundColor: p.isLight ? 'rgba(22, 101, 52, 0.14)' : 'rgba(45, 212, 191, 0.16)',
                  color: p.isLight ? '#166534' : '#5eead4',
                }}
              >
                ✓ Aktivní
              </span>
            )}
            {items.length > 0 && (
              <span style={styles.liveBadge}>
                {items.length} údajů v eTechničáku
              </span>
            )}
          </div>

          <h4 style={{ margin: '10px 0 4px', fontSize: '1.2rem', fontWeight: '800', color: p.textMain }}>
            {vehicle.name || `${vehicle.brand} ${vehicle.model}`}
          </h4>
          <p style={{ margin: 0, fontSize: '0.875rem', color: p.textMuted }}>
            {vehicle.brand} {vehicle.model} {vehicle.year ? `(${vehicle.year})` : ''}
            {vehicle.vin ? ` · VIN: ${vehicle.vin}` : ''}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {!isActive && (
            <button type="button" onClick={() => onSelect(vehicle.id)} style={secondaryBtnStyle}>
              Vybrat
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPlateValue(vehicle.license_plate || '');
              setEditingPlate(prev => !prev);
            }}
            style={secondaryBtnStyle}
          >
            {editingPlate ? 'Zrušit SPZ' : '✏️ Upravit SPZ'}
          </button>
          <button
            type="button"
            onClick={() => onToggleDetail(vehicle.id)}
            style={primaryActionBtnStyle}
            className="btn-glow"
          >
            {isExpanded ? 'Skrýt eTechničák' : '📋 eTechničák'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(vehicle.id, vehicle.name || `${vehicle.brand} ${vehicle.model}`)}
            style={deleteActionBtnStyle}
          >
            Smazat
          </button>
        </div>
      </div>

      {editingPlate && (
        <form
          onSubmit={handlePlateSave}
          style={{
            marginTop: '14px',
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: p.surfaceSubtle,
            border: `1px solid ${p.borderSoft}`,
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <label style={{ ...styles.label, margin: 0 }}>Nová SPZ:</label>
          <input
            type="text"
            value={plateValue}
            onChange={e => setPlateValue(e.target.value.toUpperCase())}
            placeholder="Např. 4AB 1234"
            style={{ ...styles.input, width: '180px', padding: '8px 12px', fontWeight: '700', letterSpacing: '0.08em' }}
          />
          <button
            type="submit"
            disabled={savingPlate}
            style={primaryActionBtnStyle}
          >
            {savingPlate ? 'Ukládám...' : 'Uložit SPZ'}
          </button>
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginTop: '16px', paddingTop: '14px', borderTop: `1px solid ${p.borderSoft}`, fontSize: '0.875rem' }}>
        <div>
          <span style={{ color: p.textMuted, fontSize: '0.75rem', fontWeight: '700', display: 'block' }}>Motor</span>
          <strong style={{ color: p.textMain }}>{vehicle.engine || '—'}</strong>
        </div>
        <div>
          <span style={{ color: p.textMuted, fontSize: '0.75rem', fontWeight: '700', display: 'block' }}>Výkon</span>
          <strong style={{ color: p.textMain }}>{vehicle.power_kw ? `${vehicle.power_kw} kW` : '—'}</strong>
        </div>
        <div>
          <span style={{ color: p.textMuted, fontSize: '0.75rem', fontWeight: '700', display: 'block' }}>STK platná do</span>
          <strong style={{ color: p.textMain }}>{vehicle.stk_valid_to || '—'}</strong>
        </div>
      </div>

      {isExpanded && (
        <div
          style={{
            marginTop: '18px',
            padding: '16px',
            borderRadius: '14px',
            backgroundColor: p.surfaceSubtle,
            border: `1px solid ${p.borderSoft}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <div>
              <h5 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: p.textMain }}>
                eTechničák – kompletní přehled ({items.length} položek)
              </h5>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: p.textMuted }}>
                Všechny neprázdné technické údaje seřazené po sekcích
              </p>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Hledat v údajích..."
              style={{ ...styles.input, width: '240px', padding: '8px 12px', fontSize: '0.85rem' }}
            />
          </div>

          {groupedSections.length === 0 ? (
            <p style={{ ...styles.textMuted, margin: 0 }}>
              {items.length === 0 ? 'Pro toto vozidlo nejsou uložena žádná podrobná data z eTechničáku.' : 'Hledanému výrazu neodpovídá žádná položka.'}
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
              {groupedSections.map(([sectionName, sectionItems]) => (
                <div
                  key={sectionName}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: p.inputBg,
                    border: `1px solid ${p.borderSoft}`,
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: p.accentGold,
                      marginBottom: '10px',
                      paddingBottom: '6px',
                      borderBottom: `1px solid ${p.borderSoft}`,
                    }}
                  >
                    {sectionName} ({sectionItems.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {sectionItems.map(item => (
                      <div
                        key={item.key}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          gap: '12px',
                          fontSize: '0.85rem',
                          paddingBottom: '6px',
                          borderBottom: `1px dashed ${p.borderSoft}`,
                        }}
                      >
                        <span style={{ color: p.textMuted }} title={item.key}>{item.label}</span>
                        <span style={{ color: p.textMain, fontWeight: '700', textAlign: 'right' }}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}