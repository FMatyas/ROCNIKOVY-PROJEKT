import React, { useState, useEffect } from 'react';
import { getStyles, ANIMATION_CSS } from './styles';
import { account } from './appwrite';
import AuthView from './components/AuthView';
import StatsCharts from './components/StatsCharts';
import VehiclesTab from './components/VehiclesTab';
import TripsTab from './components/TripsTab';
import VehicleLogsTabs, { getExpiryBadgeInfo, computeServiceIntervals } from './components/VehicleLogsTabs';

const getTodayStr = () => new Date().toISOString().split('T')[0];
const emptyVehicle = {
  brand: '',
  model: '',
  year: '',
  vin: '',
  license_plate: '',
  engine: '',
  power_kw: '',
  stk_valid_to: '',
  emissions_valid_to: '',
  raw_mdcr: null,
  technical_items: [],
};
const makeEmptyTrip = () => ({ title: '', date: getTodayStr(), distance_km: '', start_location: '', destination: '', note: '' });
const makeEmptyRefueling = () => ({ date: getTodayStr(), liters: '', price_total: '', odometer: '', is_full_tank: true, note: '' });
const makeEmptyService = () => ({ title: '', date: getTodayStr(), cost: '', mileage: '', note: '' });

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('tmr_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const styles = getStyles(theme);

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [tripVehicleId, setTripVehicleId] = useState('');
  const [expandedVehicleId, setExpandedVehicleId] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [trips, setTrips] = useState([]);
  const [refuelings, setRefuelings] = useState([]);
  const [services, setServices] = useState([]);
  const [documents, setDocuments] = useState([]);

  const [isLoginView, setIsLoginView] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [newTrip, setNewTrip] = useState(makeEmptyTrip);
  const [newVehicle, setNewVehicle] = useState(emptyVehicle);
  const [vinLoading, setVinLoading] = useState(false);
  const [vinStatus, setVinStatus] = useState('');
  const [lastFetchedVin, setLastFetchedVin] = useState('');

  const [newRefueling, setNewRefueling] = useState(makeEmptyRefueling);
  const [newService, setNewService] = useState(makeEmptyService);
  const [newDocument, setNewDocument] = useState({ doc_type: 'STK', expiry_date: '', note: '' });

  const activeVehicleId = selectedVehicleId ?? dashboardData?.selected_vehicle?.id ?? null;

  useEffect(() => {
    try {
      localStorage.setItem('tmr_theme', theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  const loadAllData = async (preferredVehicleId = selectedVehicleId) => {
    let resolvedId = preferredVehicleId;
    try {
      const q = preferredVehicleId ? `?vehicle_id=${encodeURIComponent(preferredVehicleId)}` : '';
      const dashJson = await (await fetch(`/api/dashboard${q}`, { credentials: 'include' })).json();
      if (dashJson.success) {
        setDashboardData(dashJson);
        resolvedId = dashJson.selected_vehicle?.id ?? dashJson.vehicles?.[0]?.id ?? null;
        setSelectedVehicleId(resolvedId);
        if (resolvedId) setTripVehicleId(prev => prev || resolvedId);
      }
    } catch {}

    const filterQuery = resolvedId ? `?vehicle_id=${encodeURIComponent(resolvedId)}` : '';
    for (const [key, setter] of [
      ['trips', setTrips],
      ['refuelings', setRefuelings],
      ['services', setServices],
      ['documents', setDocuments],
    ]) {
      fetch(`/api/${key}${filterQuery}`, { credentials: 'include' })
        .then(r => r.json())
        .then(d => d.success && setter(d[key]))
        .catch(() => {});
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const appwriteUser = await account.get();
        const jwtRes = await account.createJWT().catch(() => null);
        const data = await (await fetch('/api/auth/appwrite-google', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
          body: JSON.stringify({ email: appwriteUser.email, full_name: appwriteUser.name || appwriteUser.email, appwrite_id: appwriteUser.$id, jwt: jwtRes?.jwt || null }),
        })).json();
        if (data.success) { setUser(data.user); await loadAllData(); setLoading(false); return; }
      } catch {}

      try {
        const data = await (await fetch('/api/auth/me', { credentials: 'include' })).json();
        if (data.success) { setUser(data.user); await loadAllData(); }
      } catch {} finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (activeVehicleId && !tripVehicleId) setTripVehicleId(activeVehicleId); }, [activeVehicleId, tripVehicleId]);

  const postJson = async (url, payload) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload),
  });

  const patchJson = async (url, payload) => fetch(url, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload),
  });

  const deleteItem = async (url, label) => {
    if (!window.confirm(`Opravdu chceš smazat ${label}?`)) return;
    const res = await fetch(url, { method: 'DELETE', credentials: 'include' });
    if (res.ok) await loadAllData(activeVehicleId);
    else alert((await res.json().catch(() => ({}))).detail || 'Záznam se nepodařilo smazat.');
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault(); setErrorMsg('');
    const data = await (await postJson(isLoginView ? '/api/login' : '/api/register', isLoginView ? { email, password } : { email, full_name: fullName, password, confirm_password: confirmPassword })).json();
    if (data.success) { setUser(data.user); await loadAllData(); }
    else setErrorMsg(data.detail || (isLoginView ? 'Chyba při přihlášení' : 'Chyba při registraci'));
  };

  const handleGoogleLogin = () => { setErrorMsg(''); account.createOAuth2Session('google', 'http://localhost:8000', 'http://localhost:8000'); };
  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'include' });
    await account.deleteSession('current').catch(() => {});
    setUser(null); setDashboardData(null); setSelectedVehicleId(null); setTripVehicleId(''); setExpandedVehicleId(null);
  };

  const handleVehicleChange = async (nextId) => {
    const parsed = nextId ? Number(nextId) : null;
    setSelectedVehicleId(parsed);
    if (parsed) setTripVehicleId(parsed);
    await loadAllData(parsed);
  };

  const lookupVin = async (rawVin) => {
    const cleanVin = (rawVin || '').trim().toUpperCase();
    if (cleanVin.length !== 17) { setVinStatus('VIN musí mít přesně 17 znaků.'); return; }
    setVinLoading(true); setVinStatus('Načítám data podle VIN...');
    try {
      const res = await fetch(`/api/etechnicak/${encodeURIComponent(cleanVin)}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok || !data.success) { setVinStatus(data.detail || 'VIN se nepodařilo dekódovat.'); return; }
      setNewVehicle(prev => ({
        ...prev,
        vin: cleanVin,
        brand: data.brand || prev.brand,
        model: data.model || prev.model,
        year: data.year ? String(data.year) : prev.year,
        engine: data.engine || prev.engine,
        power_kw: data.power_kw ? String(data.power_kw) : prev.power_kw,
        stk_valid_to: data.stk_valid_to || prev.stk_valid_to,
        emissions_valid_to: data.emissions_valid_to || prev.emissions_valid_to,
        raw_mdcr: data.raw_mdcr ?? prev.raw_mdcr,
        technical_items: Array.isArray(data.technical_items) ? data.technical_items : prev.technical_items,
      }));
      setLastFetchedVin(cleanVin);
      if (data.stk_valid_to) setNewDocument(prev => ({ ...prev, doc_type: 'STK', expiry_date: prev.expiry_date || data.stk_valid_to }));
      setVinStatus(`Doplněno ze zdroje: ${(data.source || 'api').toUpperCase()} (${data.technical_items?.length || 0} údajů v eTechničáku)`);
    } catch { setVinStatus('Chyba při komunikaci se serverem.'); }
    finally { setVinLoading(false); }
  };

  useEffect(() => {
    const cleanVin = (newVehicle.vin || '').trim().toUpperCase();
    if (cleanVin.length === 17 && cleanVin !== lastFetchedVin && !vinLoading) lookupVin(cleanVin);
  }, [newVehicle.vin]);

  const ensureVehicle = (id = activeVehicleId) => {
    if (!id) { alert('Nejprve vyber nebo přidej vozidlo!'); return false; }
    return true;
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    const res = await postJson('/api/vehicles/add', {
      ...newVehicle,
      vin: newVehicle.vin ? newVehicle.vin.trim().toUpperCase() : null,
      year: newVehicle.year ? parseInt(newVehicle.year, 10) : null,
      power_kw: newVehicle.power_kw ? parseInt(newVehicle.power_kw, 10) : null,
      engine: newVehicle.engine || null,
      license_plate: newVehicle.license_plate ? newVehicle.license_plate.trim().toUpperCase() : null,
      stk_valid_to: newVehicle.stk_valid_to || null,
      emissions_valid_to: newVehicle.emissions_valid_to || null,
      raw_mdcr: newVehicle.raw_mdcr || null,
      technical_items: newVehicle.technical_items?.length ? newVehicle.technical_items : null,
    });
    if (res.ok) {
      const created = await res.json().catch(() => ({}));
      setNewVehicle(emptyVehicle); setLastFetchedVin(''); setVinStatus('');
      await loadAllData(created.vehicle_id || selectedVehicleId);
      alert('Vozidlo úspěšně přidáno!');
    } else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit vozidlo.');
  };

  const handleUpdateVehicle = async (vehicleId, patchData) => {
    const payload = { ...patchData };
    if ('license_plate' in payload) {
      payload.license_plate = payload.license_plate ? String(payload.license_plate).trim().toUpperCase() : null;
    }
    if ('year' in payload) {
      payload.year = payload.year !== '' && payload.year !== null && payload.year !== undefined ? parseInt(payload.year, 10) : null;
    }
    if ('power_kw' in payload) {
      payload.power_kw = payload.power_kw !== '' && payload.power_kw !== null && payload.power_kw !== undefined ? parseInt(payload.power_kw, 10) : null;
    }

    const res = await patchJson(`/api/vehicles/${vehicleId}`, payload);
    if (res.ok) {
      await loadAllData(activeVehicleId);
      return true;
    }
    alert((await res.json().catch(() => ({}))).detail || 'Úpravu vozidla se nepodařilo uložit.');
    return false;
  };

  const handleDeleteVehicle = async (vehicleId, vehicleName) => {
    if (!window.confirm(`Opravdu chceš smazat vozidlo "${vehicleName}" včetně jeho záznamů?`)) return;
    const res = await fetch(`/api/vehicles/${vehicleId}`, { method: 'DELETE', credentials: 'include' });
    if (res.ok) {
      const remaining = (dashboardData?.vehicles || []).filter(v => v.id !== vehicleId);
      const nextId = selectedVehicleId === vehicleId ? (remaining[0]?.id ?? null) : selectedVehicleId;
      if (expandedVehicleId === vehicleId) setExpandedVehicleId(null);
      if (Number(tripVehicleId) === vehicleId) setTripVehicleId(nextId || '');
      setSelectedVehicleId(nextId);
      await loadAllData(nextId);
      alert('Vozidlo bylo smazáno.');
    } else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se smazat vozidlo.');
  };

  const handleAddTrip = async (e) => {
    e.preventDefault();
    const chosenId = tripVehicleId ? Number(tripVehicleId) : activeVehicleId;
    if (!ensureVehicle(chosenId)) return;
    const res = await postJson('/api/trips/add', { ...newTrip, vehicle_id: chosenId, distance_km: parseFloat(newTrip.distance_km) });
    if (res.ok) { setNewTrip(makeEmptyTrip()); await loadAllData(activeVehicleId); alert('Výlet přidán!'); }
  };

  const handleAddRefueling = async (e) => {
    e.preventDefault();
    if (!ensureVehicle()) return;
    const res = await postJson('/api/refuelings/add', {
      vehicle_id: activeVehicleId,
      date: newRefueling.date,
      liters: parseFloat(newRefueling.liters),
      price_total: parseFloat(newRefueling.price_total),
      odometer: parseInt(newRefueling.odometer, 10),
      is_full_tank: newRefueling.is_full_tank ?? true,
    });
    if (res.ok) { setNewRefueling(makeEmptyRefueling()); await loadAllData(activeVehicleId); alert('Tankování přidáno!'); }
    else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit tankování.');
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!ensureVehicle()) return;
    const res = await postJson('/api/services/add', { vehicle_id: activeVehicleId, title: newService.title, date: newService.date, cost: parseFloat(newService.cost), mileage: parseInt(newService.mileage, 10), note: newService.note || null });
    if (res.ok) { setNewService(makeEmptyService()); await loadAllData(activeVehicleId); alert('Servis přidán!'); }
    else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit servis.');
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (!ensureVehicle()) return;
    const res = await postJson('/api/documents/add', { vehicle_id: activeVehicleId, doc_type: newDocument.doc_type, expiry_date: newDocument.expiry_date, note: newDocument.note || null });
    if (res.ok) { setNewDocument({ doc_type: 'STK', expiry_date: '', note: '' }); await loadAllData(activeVehicleId); alert('Doklad přidán!'); }
    else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit doklad.');
  };

  const isLight = theme === 'light';
  const textPrimary = isLight ? '#29180c' : '#f1f5f9';
  const textSecondary = isLight ? '#5e422c' : '#94a3b8';
  const intervalBadgeBg = isLight ? '#e2cba7' : 'rgba(56, 189, 248, 0.15)';
  const intervalBadgeColor = isLight ? '#3b210e' : '#7dd3fc';

  if (loading) {
    return (
      <div style={styles.loadingContainer} data-theme={theme}>
        <div style={styles.spinner} />
        <p style={{ color: textSecondary, fontWeight: '600' }}>Načítám TrackMyRide...</p>
        <style>{ANIMATION_CSS}</style>
      </div>
    );
  }

  if (!user) {
    return (
      <div data-theme={theme}>
        <AuthView
          isLoginView={isLoginView} setIsLoginView={setIsLoginView} email={email} setEmail={setEmail}
          password={password} setPassword={setPassword} fullName={fullName} setFullName={setFullName}
          confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} errorMsg={errorMsg}
          onLogin={handleAuthSubmit} onRegister={handleAuthSubmit} onGoogleLogin={handleGoogleLogin}
          theme={theme} onToggleTheme={toggleTheme} styles={styles}
        />
        <style>{ANIMATION_CSS}</style>
      </div>
    );
  }

  const displayName = user.name || user.full_name || user.email || 'Uživatel';
  const vehiclesList = dashboardData?.vehicles || [];
  const tabs = [
    ['dashboard', '📊 Přehled'], ['vehicles', '🚘 Vozidla'], ['refuelings', '⛽ Tankování'],
    ['trips', '🗺️ Výlety'], ['services', '🛠️ Servis'], ['documents', '📄 Doklady & STK'],
  ];

  const activeVehicleObj = vehiclesList.find(v => v.id === activeVehicleId);
  const allDocsForOverview = [
    ...(activeVehicleObj?.stk_valid_to ? [{ id: 'veh-stk', doc_type: 'STK (z karty vozu)', expiry_date: activeVehicleObj.stk_valid_to }] : []),
    ...documents,
  ];
  const serviceIntervals = computeServiceIntervals(refuelings, services);
  const exportQuery = activeVehicleId ? `?vehicle_id=${encodeURIComponent(activeVehicleId)}` : '';

  return (
    <div style={styles.appContainer} data-theme={theme}>
      <aside style={styles.sidebar}>
        <div>
          <div style={styles.logoArea}>
            <span style={styles.logoIcon}>🚗</span>
            <h2 style={styles.logoText}>TrackMyRide</h2>
          </div>
          {vehiclesList.length > 0 && (
            <div style={{ padding: '0 4px 14px' }}>
              <label style={{ ...styles.label, display: 'block', marginBottom: '6px' }}>Aktivní vozidlo</label>
              <select value={activeVehicleId || ''} onChange={e => handleVehicleChange(e.target.value)} style={{ ...styles.input, width: '100%' }}>
                {vehiclesList.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
          )}
          <nav style={styles.nav}>
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                style={{ ...styles.navButton, ...(activeTab === id ? styles.navActive : {}) }}
                className={`nav-item ${activeTab === id ? 'nav-active-btn' : ''}`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
        <div style={styles.userSection}>
          <div style={styles.userAvatar}>{displayName.charAt(0).toUpperCase()}</div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <p style={styles.userName}>{displayName}</p>
            <button type="button" onClick={handleLogout} style={styles.logoutButton}>Odhlásit se</button>
          </div>
        </div>
      </aside>

      <main style={styles.mainContent} className="animate-fade">
        {activeTab === 'dashboard' && (
          <div>
            <div style={styles.headerFlex}>
              <h2 style={styles.pageTitle}>Statistiky a přehled</h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                {vehiclesList.length > 0 && (
                  <>
                    <a href={`/api/export/trips.csv${exportQuery}`} style={{ ...styles.liveBadge, textDecoration: 'none' }}>📥 Kniha jízd CSV</a>
                    <a href={`/api/export/costs.csv${exportQuery}`} style={{ ...styles.liveBadge, textDecoration: 'none' }}>📥 Náklady CSV</a>
                  </>
                )}
                <button type="button" onClick={toggleTheme} style={styles.themeToggleBtn}>
                  {theme === 'dark' ? '☀️ Denní pozadí' : '🌙 Noční pozadí'}
                </button>
                <span style={styles.liveBadge}>● Systém aktivní</span>
              </div>
            </div>

            {vehiclesList.length > 0 ? (
              <>
                <div style={styles.statsGrid}>
                  <div style={styles.cardGlass} className="card-hover">
                    <div style={styles.cardHeader}><span style={styles.cardIconBlue}>⚡</span><h3 style={styles.cardTitle}>Průměrná spotřeba</h3></div>
                    <p style={styles.cardValueBlue}>{dashboardData.avg_consumption} <span style={styles.unit}>l/100km</span></p>
                  </div>
                  <div style={styles.cardGlass} className="card-hover">
                    <div style={styles.cardHeader}><span style={styles.cardIconEmerald}>💰</span><h3 style={styles.cardTitle}>Celkové náklady</h3></div>
                    <p style={styles.cardValueEmerald}>{dashboardData.total_cost} <span style={styles.unit}>Kč</span></p>
                  </div>
                  <div style={styles.cardGlass} className="card-hover">
                    <div style={styles.cardHeader}><span style={styles.cardIconPurple}>🚗</span><h3 style={styles.cardTitle}>Aktivní vozidlo</h3></div>
                    <p style={styles.cardValueWhite}>{dashboardData.selected_vehicle ? dashboardData.selected_vehicle.name : 'Žádné'}</p>
                  </div>
                </div>

                {(allDocsForOverview.length > 0 || serviceIntervals.some(i => i.found)) && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '20px' }}>
                    {allDocsForOverview.map(d => {
                      const badge = getExpiryBadgeInfo(d.expiry_date);
                      return (
                        <div key={d.id} style={{ ...styles.cardGlass, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px' }}>
                          <div>
                            <div style={{ fontWeight: '700', color: textPrimary }}>📄 {d.doc_type}</div>
                            <div style={{ fontSize: '0.8rem', color: textSecondary }}>Platnost do {d.expiry_date}</div>
                          </div>
                          <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: '700', background: badge.bg, color: badge.color }}>{badge.text}</span>
                        </div>
                      );
                    })}
                    {serviceIntervals.filter(i => i.found).map(item => (
                      <div key={item.key} style={{ ...styles.cardGlass, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px' }}>
                        <div>
                          <div style={{ fontWeight: '700', color: textPrimary }}>🛠️ {item.label}</div>
                          <div style={{ fontSize: '0.8rem', color: textSecondary }}>Příští při {item.nextKm.toLocaleString('cs-CZ')} km</div>
                        </div>
                        <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: '700', background: intervalBadgeBg, color: intervalBadgeColor }}>
                          {item.kmLeft !== null ? `${item.kmLeft.toLocaleString('cs-CZ')} km` : `${item.daysLeft} dní`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <StatsCharts refuelings={refuelings} services={services} trips={trips} theme={theme} styles={styles} />
              </>
            ) : (
              <div style={styles.cardCenter}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚘</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.5rem', color: textPrimary }}>Zatím zde nejsou žádná vozidla</h3>
                <p style={styles.textMuted}>Pro zobrazení statistik musíte nejprve přidat své vozidlo.</p>
                <button type="button" onClick={() => setActiveTab('vehicles')} style={styles.primaryButtonInline} className="btn-glow">Přidat vozidlo</button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'vehicles' && (
          <VehiclesTab
            vehiclesList={vehiclesList} activeVehicleId={activeVehicleId} expandedVehicleId={expandedVehicleId}
            onToggleDetail={id => setExpandedVehicleId(prev => (prev === id ? null : id))}
            onSelectVehicle={handleVehicleChange} onDeleteVehicle={handleDeleteVehicle}
            onUpdateVehicle={handleUpdateVehicle}
            newVehicle={newVehicle} setNewVehicle={setNewVehicle} onLookupVin={lookupVin}
            vinLoading={vinLoading} vinStatus={vinStatus} onAddVehicle={handleAddVehicle}
            theme={theme} onToggleTheme={toggleTheme} styles={styles}
          />
        )}

        {activeTab === 'trips' && (
          <TripsTab
            vehiclesList={vehiclesList} tripVehicleId={tripVehicleId} setTripVehicleId={setTripVehicleId}
            newTrip={newTrip} setNewTrip={setNewTrip} onAddTrip={handleAddTrip} trips={trips}
            onDeleteTrip={id => deleteItem(`/api/trips/${id}`, 'tento výlet')}
            activeVehicleId={activeVehicleId}
            theme={theme} onToggleTheme={toggleTheme} styles={styles}
          />
        )}

        {(activeTab === 'refuelings' || activeTab === 'services' || activeTab === 'documents') && (
          <VehicleLogsTabs
            activeTab={activeTab}
            activeVehicleId={activeVehicleId}
            refuelings={refuelings}
            services={services}
            documents={documents}
            newRefueling={newRefueling}
            setNewRefueling={setNewRefueling}
            onAddRefueling={handleAddRefueling}
            onDeleteRefueling={id => deleteItem(`/api/refuelings/${id}`, 'tento záznam tankování')}
            newService={newService}
            setNewService={setNewService}
            onAddService={handleAddService}
            onDeleteService={id => deleteItem(`/api/services/${id}`, 'tento servisní záznam')}
            newDocument={newDocument}
            setNewDocument={setNewDocument}
            onAddDocument={handleAddDocument}
            onDeleteDocument={id => deleteItem(`/api/documents/${id}`, 'tento doklad')}
            theme={theme} onToggleTheme={toggleTheme} styles={styles}
          />
        )}
      </main>
      <style>{ANIMATION_CSS}</style>
    </div>
  );
}