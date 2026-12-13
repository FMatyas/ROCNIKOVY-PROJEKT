import { useEffect, useState } from "react";
import ETechnicakPanel from "./ETechnicakPanel";

export default function VehiclesSection({ onVehiclesChanged }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  // Formulář nového vozidla + VIN dekódování
  const [vin, setVin] = useState("");
  const [decoding, setDecoding] = useState(false);
  const [decodedPreview, setDecodedPreview] = useState(null);

  const [form, setForm] = useState({
    name: "",
    brand: "",
    model: "",
    generation: "",
    engine: "",
    power_kw: "",
    year: "",
    license_plate: "",
    stk_valid_to: "",
    emissions_valid_to: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Stav rozbaleného eTechničáku a úpravy SPZ u jednotlivých aut
  const [openTechIds, setOpenTechIds] = useState({});
  const [editingPlateId, setEditingPlateId] = useState(null);
  const [plateDraft, setPlateDraft] = useState("");
  const [savingPlateId, setSavingPlateId] = useState(null);

  async function loadVehicles() {
    setLoading(true);
    try {
      const res = await fetch("/api/vehicles", { credentials: "include" });
      const data = await res.json();
      if (res.ok && data.success) {
        setVehicles(data.vehicles || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVehicles();
  }, []);

  async function handleDecodeVin() {
    const cleanVin = vin.trim().toUpperCase();
    setMessage(null);
    if (cleanVin.length !== 17) {
      setMessage({ type: "error", text: "VIN kód musí mít přesně 17 znaků." });
      return;
    }

    setDecoding(true);
    try {
      const res = await fetch(`/api/etechnicak/${encodeURIComponent(cleanVin)}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: "error", text: data.detail || "Nepodařilo se načíst údaje podle VIN." });
        return;
      }

      setDecodedPreview(data);
      setForm((prev) => ({
        ...prev,
        brand: data.brand || prev.brand,
        model: data.model || prev.model,
        engine: data.engine || prev.engine,
        power_kw: data.power_kw ?? prev.power_kw,
        year: data.year ?? prev.year,
        stk_valid_to: data.stk_valid_to || prev.stk_valid_to,
        emissions_valid_to: data.emissions_valid_to || prev.emissions_valid_to,
      }));
      setMessage({
        type: "success",
        text: `Načteno (${data.source?.toUpperCase() || "VIN"}). Můžeš doplnit SPZ a uložit vozidlo.`,
      });
    } catch {
      setMessage({ type: "error", text: "Chyba při komunikaci se serverem." });
    } finally {
      setDecoding(false);
    }
  }

  async function handleAddVehicle(e) {
    e.preventDefault();
    setMessage(null);
    if (!form.brand.trim() || !form.model.trim()) {
      setMessage({ type: "error", text: "Vyplň alespoň značku a model vozidla." });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim() || `${form.brand.trim()} ${form.model.trim()}`,
        brand: form.brand.trim(),
        model: form.model.trim(),
        generation: form.generation.trim() || null,
        engine: form.engine.trim() || null,
        power_kw: form.power_kw !== "" ? Number(form.power_kw) : null,
        year: form.year !== "" ? Number(form.year) : null,
        vin: vin.trim().toUpperCase() || null,
        license_plate: form.license_plate.trim().toUpperCase() || null,
        stk_valid_to: form.stk_valid_to.trim() || null,
        emissions_valid_to: form.emissions_valid_to.trim() || null,
        raw_mdcr: decodedPreview?.raw_mdcr || null,
        technical_items: decodedPreview?.technical_items || null,
      };

      const res = await fetch("/api/vehicles/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: "error", text: data.detail || "Vozidlo se nepodařilo uložit." });
        return;
      }

      setVin("");
      setDecodedPreview(null);
      setForm({
        name: "",
        brand: "",
        model: "",
        generation: "",
        engine: "",
        power_kw: "",
        year: "",
        license_plate: "",
        stk_valid_to: "",
        emissions_valid_to: "",
      });
      await loadVehicles();
      onVehiclesChanged?.();
      setMessage({ type: "success", text: "Vozidlo bylo uloženo včetně dat pro eTechničák." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSavePlate(vehicleId) {
    setSavingPlateId(vehicleId);
    setMessage(null);
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ license_plate: plateDraft.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: "error", text: data.detail || "SPZ se nepodařilo uložit." });
        return;
      }

      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicleId ? { ...v, ...data.vehicle } : v))
      );
      setEditingPlateId(null);
      onVehiclesChanged?.();
      setMessage({ type: "success", text: "SPZ byla aktualizována." });
    } finally {
      setSavingPlateId(null);
    }
  }

  async function handleDeleteVehicle(vehicleId) {
    const res = await fetch(`/api/vehicles/${vehicleId}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      setVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
      onVehiclesChanged?.();
    }
  }

  return (
    <div className="space-y-6">
      {/* Horní banner */}
      <div className="rounded-3xl border border-indigo-500/20 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 p-6 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              Garáž & eTechničák
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Moje vozidla
            </h2>
            <p className="mt-1 text-sm text-indigo-100">
              Přidej auto podle VIN, uprav SPZ kdykoliv potřebuješ a rozklikni kompletní technická data.
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-3 text-right backdrop-blur-xs">
            <div className="text-xs uppercase tracking-wider text-indigo-100">V garáži</div>
            <div className="text-2xl font-extrabold">{vehicles.length}</div>
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            message.type === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Formulář přidání auta podle VIN */}
      <form
        onSubmit={handleAddVehicle}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Přidat vozidlo (VIN dekodér)
        </h3>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            maxLength={17}
            value={vin}
            onChange={(e) => setVin(e.target.value.toUpperCase())}
            placeholder="Zadej 17místný VIN kód..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 font-mono text-sm uppercase tracking-wider text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="button"
            onClick={handleDecodeVin}
            disabled={decoding}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {decoding ? "Načítám VIN..." : "Načíst podle VIN"}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Značka *
            </label>
            <input
              type="text"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="např. Audi"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Model *
            </label>
            <input
              type="text"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="např. A4 Avant"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              SPZ
            </label>
            <input
              type="text"
              value={form.license_plate}
              onChange={(e) => setForm({ ...form, license_plate: e.target.value.toUpperCase() })}
              placeholder="např. 2AB 3456"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold uppercase tracking-wider dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Vlastní název
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="např. Víkenďák"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Motor
            </label>
            <input
              type="text"
              value={form.engine}
              onChange={(e) => setForm({ ...form, engine: e.target.value })}
              placeholder="např. 1.9L Nafta (AVF)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Výkon (kW)
            </label>
            <input
              type="number"
              value={form.power_kw}
              onChange={(e) => setForm({ ...form, power_kw: e.target.value })}
              placeholder="např. 96"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Rok
            </label>
            <input
              type="number"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              placeholder="např. 2001"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              STK platná do
            </label>
            <input
              type="text"
              value={form.stk_valid_to}
              onChange={(e) => setForm({ ...form, stk_valid_to: e.target.value })}
              placeholder="RRRR-MM-DD"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        {decodedPreview?.technical_items?.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Náhled dat z eTechničáku před uložením ({decodedPreview.technical_items.length} položek)
            </div>
            <ETechnicakPanel technicalItems={decodedPreview.technical_items} />
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? "Ukládám..." : "Uložit vozidlo"}
          </button>
        </div>
      </form>

      {/* Seznam uložených vozidel */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Načítám vozidla...
        </div>
      ) : (
        <div className="space-y-4">
          {vehicles.map((v) => {
            const isOpen = !!openTechIds[v.id];
            const isEditingPlate = editingPlateId === v.id;

            return (
              <article
                key={v.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-indigo-400/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-extrabold tracking-widest text-white dark:bg-indigo-600">
                        {v.license_plate || "BEZ SPZ"}
                      </span>
                      {v.year && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {v.year}
                        </span>
                      )}
                      {v.technical_items?.length > 0 && (
                        <span className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                          {v.technical_items.length} údajů v eTechničáku
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-xl font-bold text-slate-900 dark:text-white">
                      {v.name || `${v.brand} ${v.model}`}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {v.brand} {v.model}
                      {v.vin ? ` · VIN: ${v.vin}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingPlate) {
                          setEditingPlateId(null);
                        } else {
                          setEditingPlateId(v.id);
                          setPlateDraft(v.license_plate || "");
                        }
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {isEditingPlate ? "Zrušit" : "Upravit SPZ"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenTechIds((prev) => ({ ...prev, [v.id]: !prev[v.id] }))
                      }
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-500"
                    >
                      {isOpen ? "Skrýt eTechničák" : "Otevřít eTechničák"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteVehicle(v.id)}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
                    >
                      Smazat
                    </button>
                  </div>
                </div>

                {isEditingPlate && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Nová SPZ:
                    </span>
                    <input
                      type="text"
                      value={plateDraft}
                      onChange={(e) => setPlateDraft(e.target.value.toUpperCase())}
                      placeholder="např. 4AB 1234"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold uppercase tracking-wider text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={savingPlateId === v.id}
                      onClick={() => handleSavePlate(v.id)}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {savingPlateId === v.id ? "Ukládám..." : "Uložit SPZ"}
                    </button>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-4">
                  <div>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">Motor</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {v.engine || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">Výkon</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {v.power_kw ? `${v.power_kw} kW` : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">STK do</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {v.stk_valid_to || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">Emise do</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {v.emissions_valid_to || "—"}
                    </span>
                  </div>
                </div>

                {isOpen && (
                  <ETechnicakPanel
                    technicalItems={v.technical_items}
                    rawMdcr={v.raw_mdcr}
                    mdcrRawJson={v.mdcr_raw_json}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}