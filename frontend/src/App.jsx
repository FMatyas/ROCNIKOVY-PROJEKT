import React, { useState, useEffect } from 'react';
import { styles, ANIMATION_CSS } from './styles';
import { account } from './appwrite';
import AuthView from './components/AuthView';
import StatsCharts from './components/StatsCharts';
import VehiclesTab from './components/VehiclesTab';
import TripsTab from './components/TripsTab';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' };
const stackStyle = { display: 'flex', flexDirection: 'column', gap: '16px' };
const emptyVehicle = { brand: '', model: '', year: '', vin: '', license_plate: '', engine: '', power_kw: '' };
const emptyTrip = { title: '', date: '', distance_km: '', start_location: '', destination: '', note: '' };

export default function App() {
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

  const [newTrip, setNewTrip] = useState(emptyTrip);
  const [newVehicle, setNewVehicle] = useState(emptyVehicle);
  const [vinLoading, setVinLoading] = useState(false);
  const [vinStatus, setVinStatus] = useState('');
  const [lastFetchedVin, setLastFetchedVin] = useState('');

  const [newRefueling, setNewRefueling] = useState({ date: '', liters: '', price_total: '', odometer: '', note: '' });
  const [newService, setNewService] = useState({ title: '', date: '', cost: '', mileage: '', note: '' });
  const [newDocument, setNewDocument] = useState({ doc_type: 'STK', expiry_date: '', note: '' });

  const activeVehicleId = selectedVehicleId ?? dashboardData?.selected_vehicle?.id ?? null;

  const loadAllData = async (preferredVehicleId = selectedVehicleId) => {
    try {
      const q = preferredVehicleId ? `?vehicle_id=${encodeURIComponent(preferredVehicleId)}` : '';
      const dashJson = await (await fetch(`/api/dashboard${q}`, { credentials: 'include' })).json();
      if (dashJson.success) {
        setDashboardData(dashJson);
        const activeId = dashJson.selected_vehicle?.id ?? dashJson.vehicles?.[0]?.id ?? null;
        setSelectedVehicleId(activeId);
        if (activeId) setTripVehicleId(prev => prev || activeId);
      }
    } catch {}

    for (const [url, setter] of [
      ['/api/trips', setTrips],
      ['/api/refuelings', setRefuelings],
      ['/api/services', setServices],
      ['/api/documents', setDocuments],
    ]) {
      fetch(url, { credentials: 'include' }).then(r => r.json()).then(d => d.success && setter(d[url.slice(5)])).catch(() => {});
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
      setNewVehicle(prev => ({ ...prev, vin: cleanVin, brand: data.brand || prev.brand, model: data.model || prev.model, year: data.year ? String(data.year) : prev.year, engine: data.engine || prev.engine, power_kw: data.power_kw ? String(data.power_kw) : prev.power_kw }));
      setLastFetchedVin(cleanVin);
      if (data.stk_valid_to) setNewDocument(prev => ({ ...prev, doc_type: 'STK', expiry_date: prev.expiry_date || data.stk_valid_to }));
      setVinStatus(`Doplněno ze zdroje: ${(data.source || 'api').toUpperCase()}`);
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
    });
    if (res.ok) {
      const created = await res.json().catch(() => ({}));
      setNewVehicle(emptyVehicle); setLastFetchedVin(''); setVinStatus('');
      await loadAllData(created.vehicle_id || selectedVehicleId);
      alert('Vozidlo úspěšně přidáno!');
    } else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit vozidlo.');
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
    if (res.ok) { setNewTrip(emptyTrip); await loadAllData(activeVehicleId); alert('Výlet přidán!'); }
  };

  const handleAddRefueling = async (e) => {
    e.preventDefault();
    if (!ensureVehicle()) return;
    const res = await postJson('/api/refuelings/add', { vehicle_id: activeVehicleId, date: newRefueling.date, liters: parseFloat(newRefueling.liters), price_total: parseFloat(newRefueling.price_total), odometer: parseInt(newRefueling.odometer, 10), note: newRefueling.note || null });
    if (res.ok) { setNewRefueling({ date: '', liters: '', price_total: '', odometer: '', note: '' }); await loadAllData(activeVehicleId); alert('Tankování přidáno!'); }
    else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit tankování.');
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!ensureVehicle()) return;
    const res = await postJson('/api/services/add', { vehicle_id: activeVehicleId, title: newService.title, date: newService.date, cost: parseFloat(newService.cost), mileage: parseInt(newService.mileage, 10), note: newService.note || null });
    if (res.ok) { setNewService({ title: '', date: '', cost: '', mileage: '', note: '' }); await loadAllData(activeVehicleId); alert('Servis přidán!'); }
    else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit servis.');
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (!ensureVehicle()) return;
    const res = await postJson('/api/documents/add', { vehicle_id: activeVehicleId, doc_type: newDocument.doc_type, expiry_date: newDocument.expiry_date, note: newDocument.note || null });
    if (res.ok) { setNewDocument({ doc_type: 'STK', expiry_date: '', note: '' }); await loadAllData(activeVehicleId); alert('Doklad přidán!'); }
    else alert((await res.json().catch(() => ({}))).detail || 'Nepodařilo se uložit doklad.');
  };

  if (loading) {
    return <div style={styles.loadingContainer}><div style={styles.spinner} /><p style={{ color: '#94a3b8', fontWeight: '500' }}>Načítám TrackMyRide...</p><style>{ANIMATION_CSS}</style></div>;
  }

  if (!user) {
    return (
      <>
        <AuthView
          isLoginView={isLoginView} setIsLoginView={setIsLoginView} email={email} setEmail={setEmail}
          password={password} setPassword={setPassword} fullName={fullName} setFullName={setFullName}
          confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} errorMsg={errorMsg}
          onLogin={handleAuthSubmit} onRegister={handleAuthSubmit} onGoogleLogin={handleGoogleLogin}
        />
        <style>{ANIMATION_CSS}</style>
      </>
    );
  }

  const displayName = user.name || user.full_name || user.email || 'Uživatel';
  const vehiclesList = dashboardData?.vehicles || [];
  const tabs = [
    ['dashboard', '📊 Přehled'], ['vehicles', '🚘 Vozidla'], ['refuelings', '⛽ Tankování'],
    ['trips', '🗺️ Výlety'], ['services', '🛠️ Servis'], ['documents', '📄 Doklady & STK'],
  ];

  return (
    <div style={styles.appContainer}>
      <aside style={styles.sidebar}>
        <div>
          <div style={styles.logoArea}><span style={styles.logoIcon}>🚗</span><h2 style={styles.logoText}>TrackMyRide</h2></div>
          {vehiclesList.length > 0 && (
            <div style={{ padding: '0 14px 14px' }}>
              <label style={{ ...styles.label, display: 'block', marginBottom: '6px' }}>Aktivní vozidlo</label>
              <select value={activeVehicleId || ''} onChange={e => handleVehicleChange(e.target.value)} style={{ ...styles.input, width: '100%' }}>
                {vehiclesList.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
          )}
          <nav style={styles.nav}>
            {tabs.map(([id, label]) => (
              <button key={id} onClick={() => setActiveTab(id)} style={{ ...styles.navButton, ...(activeTab === id ? styles.navActive : {}) }} className="nav-item">{label}</button>
            ))}
          </nav>
        </div>
        <div style={styles.userSection}>
          <div style={styles.userAvatar}>{displayName.charAt(0).toUpperCase()}</div>
          <div style={{ flex: 1, overflow: 'hidden' }}><p style={styles.userName}>{displayName}</p><button onClick={handleLogout} style={styles.logoutButton}>Odhlásit se</button></div>
        </div>
      </aside>

      <main style={styles.mainContent} className="animate-fade">
        {activeTab === 'dashboard' && (
          <div>
            <div style={styles.headerFlex}><h2 style={styles.pageTitle}>Statistiky a přehled</h2><span style={styles.liveBadge}>● Systém aktivní</span></div>
            {vehiclesList.length > 0 ? (
              <>
                <div style={styles.statsGrid}>
                  <div style={styles.cardGlass} className="card-hover"><div style={styles.cardHeader}><span style={styles.cardIconBlue}>⚡</span><h3 style={styles.cardTitle}>Průměrná spotřeba</h3></div><p style={styles.cardValueBlue}>{dashboardData.avg_consumption} <span style={styles.unit}>l/100km</span></p></div>
                  <div style={styles.cardGlass} className="card-hover"><div style={styles.cardHeader}><span style={styles.cardIconEmerald}>💰</span><h3 style={styles.cardTitle}>Celkové náklady</h3></div><p style={styles.cardValueEmerald}>{dashboardData.total_cost} <span style={styles.unit}>Kč</span></p></div>
                  <div style={styles.cardGlass} className="card-hover"><div style={styles.cardHeader}><span style={styles.cardIconPurple}>🚗</span><h3 style={styles.cardTitle}>Aktivní vozidlo</h3></div><p style={styles.cardValueWhite}>{dashboardData.selected_vehicle ? dashboardData.selected_vehicle.name : 'Žádné'}</p></div>
                </div>
                <StatsCharts refuelings={refuelings} services={services} trips={trips} />
              </>
            ) : (
              <div style={styles.cardCenter}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚘</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>Zatím zde nejsou žádná vozidla</h3>
                <p style={styles.textMuted}>Pro zobrazení statistik musíte nejprve přidat své vozidlo.</p>
                <button onClick={() => setActiveTab('vehicles')} style={styles.primaryButtonInline} className="btn-glow">Přidat vozidlo</button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'vehicles' && (
          <VehiclesTab
            vehiclesList={vehiclesList} activeVehicleId={activeVehicleId} expandedVehicleId={expandedVehicleId}
            onToggleDetail={id => setExpandedVehicleId(prev => (prev === id ? null : id))}
            onSelectVehicle={handleVehicleChange} onDeleteVehicle={handleDeleteVehicle}
            newVehicle={newVehicle} setNewVehicle={setNewVehicle} onLookupVin={lookupVin}
            vinLoading={vinLoading} vinStatus={vinStatus} onAddVehicle={handleAddVehicle}
          />
        )}

        {activeTab === 'trips' && (
          <TripsTab
            vehiclesList={vehiclesList} tripVehicleId={tripVehicleId} setTripVehicleId={setTripVehicleId}
            newTrip={newTrip} setNewTrip={setNewTrip} onAddTrip={handleAddTrip} trips={trips}
          />
        )}

        {activeTab === 'refuelings' && (
          <div>
            <h2 style={styles.pageTitle}>Evidence tankování</h2>
            <div style={styles.cardGlass}>
              <form onSubmit={handleAddRefueling} style={stackStyle}>
                <div style={gridStyle}>
                  <div style={styles.inputGroup}><label style={styles.label}>Datum</label><input type="date" value={newRefueling.date} onChange={e => setNewRefueling({ ...newRefueling, date: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Objem (litry)</label><input type="number" step="0.01" placeholder="45.5" value={newRefueling.liters} onChange={e => setNewRefueling({ ...newRefueling, liters: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Celková cena (Kč)</label><input type="number" step="0.01" placeholder="1650" value={newRefueling.price_total} onChange={e => setNewRefueling({ ...newRefueling, price_total: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Stav tachometru (km)</label><input type="number" placeholder="185000" value={newRefueling.odometer} onChange={e => setNewRefueling({ ...newRefueling, odometer: e.target.value })} style={styles.input} required /></div>
                </div>
                <div style={styles.inputGroup}><label style={styles.label}>Poznámka</label><input type="text" placeholder="Plná nádrž, Verva Diesel..." value={newRefueling.note} onChange={e => setNewRefueling({ ...newRefueling, note: e.target.value })} style={styles.input} /></div>
                <div><button type="submit" style={styles.primaryButton} className="btn-glow">Zaznamenat tankování</button></div>
              </form>
            </div>
            <div style={styles.listSection}>
              {refuelings.map(r => (
                <div key={r.id} style={styles.listItemCard} className="card-hover">
                  <div><strong style={styles.itemTitle}>⛽ {r.liters} l</strong><span style={styles.itemMeta}> • {r.date} • {r.odometer} km</span></div>
                  <span style={styles.itemBadgeEmerald}>{r.price_total} Kč</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div>
            <h2 style={styles.pageTitle}>Servis a údržba</h2>
            <div style={styles.cardGlass}>
              <form onSubmit={handleAddService} style={stackStyle}>
                <div style={gridStyle}>
                  <div style={styles.inputGroup}><label style={styles.label}>Co se dělalo</label><input type="text" placeholder="Výměna oleje a filtrů" value={newService.title} onChange={e => setNewService({ ...newService, title: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Datum</label><input type="date" value={newService.date} onChange={e => setNewService({ ...newService, date: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Cena (Kč)</label><input type="number" step="0.01" placeholder="3200" value={newService.cost} onChange={e => setNewService({ ...newService, cost: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Najeto (km)</label><input type="number" placeholder="184500" value={newService.mileage} onChange={e => setNewService({ ...newService, mileage: e.target.value })} style={styles.input} required /></div>
                </div>
                <div style={styles.inputGroup}><label style={styles.label}>Poznámka</label><input type="text" placeholder="Castrol 5W-40..." value={newService.note} onChange={e => setNewService({ ...newService, note: e.target.value })} style={styles.input} /></div>
                <div><button type="submit" style={styles.primaryButton} className="btn-glow">Přidat záznam</button></div>
              </form>
            </div>
            <div style={styles.listSection}>
              {services.map(s => (
                <div key={s.id} style={styles.listItemCard} className="card-hover">
                  <div><strong style={styles.itemTitle}>🛠️ {s.title}</strong><span style={styles.itemMeta}> • {s.date} • {s.mileage} km</span></div>
                  <span style={styles.itemBadgeAmber}>{s.cost} Kč</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div>
            <h2 style={styles.pageTitle}>Doklady, STK a pojištění</h2>
            <div style={styles.cardGlass}>
              <form onSubmit={handleAddDocument} style={stackStyle}>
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
                  <div style={styles.inputGroup}><label style={styles.label}>Platnost do</label><input type="date" value={newDocument.expiry_date} onChange={e => setNewDocument({ ...newDocument, expiry_date: e.target.value })} style={styles.input} required /></div>
                  <div style={styles.inputGroup}><label style={styles.label}>Poznámka</label><input type="text" placeholder="Číslo smlouvy, pojišťovna..." value={newDocument.note} onChange={e => setNewDocument({ ...newDocument, note: e.target.value })} style={styles.input} /></div>
                </div>
                <div><button type="submit" style={styles.primaryButton} className="btn-glow">Uložit doklad</button></div>
              </form>
            </div>
            <div style={styles.listSection}>
              {documents.map(d => (
                <div key={d.id} style={styles.listItemCard} className="card-hover">
                  <div><strong style={styles.itemTitle}>📄 {d.doc_type}</strong><span style={styles.itemMeta}> • {d.note || 'Bez poznámky'}</span></div>
                  <span style={styles.itemBadgePurple}>Platné do: {d.expiry_date}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
      <style>{ANIMATION_CSS}</style>
    </div>
  );
}