import React from 'react';
import { getStyles, getThemePalette } from '../styles';

export default function StatsCharts({ refuelings = [], services = [], trips = [], theme = 'dark', styles: externalStyles }) {
  const styles = externalStyles || getStyles(theme);
  const p = getThemePalette(theme);

  const fuelTotal = refuelings.reduce((sum, r) => sum + (parseFloat(r.price_total) || 0), 0);
  const serviceTotal = services.reduce((sum, s) => sum + (parseFloat(s.cost) || 0), 0);
  const maxCost = Math.max(fuelTotal, serviceTotal, 1);

  const fuelHeight = Math.round((fuelTotal / maxCost) * 135);
  const serviceHeight = Math.round((serviceTotal / maxCost) * 135);

  const tripPointsData = trips.slice(-6);
  const maxKm = Math.max(...tripPointsData.map(t => parseFloat(t.distance_km) || 0), 1);

  const points = tripPointsData
    .map((t, idx) => {
      const x = tripPointsData.length === 1 ? 160 : (idx / (tripPointsData.length - 1)) * 280 + 20;
      const y = 148 - ((parseFloat(t.distance_km) || 0) / maxKm) * 115;
      return `${x},${y}`;
    })
    .join(' ');

  const fuelTopColor = p.isLight ? '#b45309' : '#facc15';
  const fuelBottomColor = p.isLight ? '#78350f' : '#b45309';

  const serviceTopColor = p.isLight ? '#eab308' : '#fde047';
  const serviceBottomColor = p.isLight ? '#ca8a04' : '#92400e';

  const lineStroke = p.isLight ? '#6f4224' : '#facc15';
  const dotFill = p.isLight ? '#b45309' : '#fde047';
  const pointLabelFill = p.isLight ? '#3b2314' : '#fef3c7';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginTop: '1.75rem' }}>
      <div style={styles.cardGlass} className="card-hover">
        <h3 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.25rem', color: p.textMain }}>
          ☕ Náklady: Palivo vs. Servis
        </h3>
        <p style={{ fontSize: '0.82rem', color: p.textMuted, marginBottom: '1rem' }}>
          Porovnání celkových výdajů v Kč
        </p>

        <svg viewBox="0 0 320 180" style={{ width: '100%', height: '190px', overflow: 'visible' }}>
          <line x1="20" y1="155" x2="300" y2="155" stroke={p.chartGrid} strokeWidth="1.5" />

          <rect
            x="65"
            y={155 - fuelHeight}
            width="65"
            height={fuelHeight}
            rx="8"
            fill="url(#coffeeFuelGrad)"
            style={{ transition: 'y 0.45s ease, height 0.45s ease' }}
          />
          <text
            x="97"
            y={Math.max(155 - fuelHeight - 8, 18)}
            textAnchor="middle"
            fill={p.isLight ? '#5c3820' : '#facc15'}
            fontSize="12"
            fontWeight="700"
          >
            {fuelTotal.toFixed(0)} Kč
          </text>
          <text x="97" y="173" textAnchor="middle" fill={p.textMuted} fontSize="12" fontWeight="600">
            Palivo
          </text>

          <rect
            x="190"
            y={155 - serviceHeight}
            width="65"
            height={serviceHeight}
            rx="8"
            fill="url(#coffeeServiceGrad)"
            style={{ transition: 'y 0.45s ease, height 0.45s ease' }}
          />
          <text
            x="222"
            y={Math.max(155 - serviceHeight - 8, 18)}
            textAnchor="middle"
            fill={p.isLight ? '#854d0e' : '#fde047'}
            fontSize="12"
            fontWeight="700"
          >
            {serviceTotal.toFixed(0)} Kč
          </text>
          <text x="222" y="173" textAnchor="middle" fill={p.textMuted} fontSize="12" fontWeight="600">
            Servis
          </text>

          <defs>
            <linearGradient id="coffeeFuelGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={fuelTopColor} />
              <stop offset="100%" stopColor={fuelBottomColor} />
            </linearGradient>
            <linearGradient id="coffeeServiceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={serviceTopColor} />
              <stop offset="100%" stopColor={serviceBottomColor} />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div style={styles.cardGlass} className="card-hover">
        <h3 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.25rem', color: p.textMain }}>
          🗺️ Poslední zaznamenané jízdy
        </h3>
        <p style={{ fontSize: '0.82rem', color: p.textMuted, marginBottom: '1rem' }}>
          Délka posledních až 6 jízd v kilometrech
        </p>

        {tripPointsData.length > 0 ? (
          <svg viewBox="0 0 320 180" style={{ width: '100%', height: '190px', overflow: 'visible' }}>
            <line x1="20" y1="155" x2="300" y2="155" stroke={p.chartGrid} strokeWidth="1.5" />
            <polyline
              fill="none"
              stroke={lineStroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
            {tripPointsData.map((t, idx) => {
              const x = tripPointsData.length === 1 ? 160 : (idx / (tripPointsData.length - 1)) * 280 + 20;
              const y = 148 - ((parseFloat(t.distance_km) || 0) / maxKm) * 115;
              return (
                <g key={t.id || idx}>
                  <circle cx={x} cy={y} r="5" fill={dotFill} />
                  <text
                    x={x}
                    y={Math.max(y - 10, 16)}
                    textAnchor="middle"
                    fill={pointLabelFill}
                    fontSize="11"
                    fontWeight="700"
                  >
                    {t.distance_km} km
                  </text>
                  <text x={x} y="173" textAnchor="middle" fill={p.textMuted} fontSize="10" fontWeight="600">
                    {t.date ? t.date.slice(5) : `#${idx + 1}`}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : (
          <div
            style={{
              height: '160px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: p.textMuted,
              fontSize: '0.9rem',
            }}
          >
            Zatím nejsou zadané žádné jízdy pro vykreslení grafu.
          </div>
        )}
      </div>
    </div>
  );
}