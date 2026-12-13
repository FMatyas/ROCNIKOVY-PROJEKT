import { useMemo, useState } from "react";

const FIELD_LABELS = {
  Vin: "VIN",
  TovarniZnacka: "Tovární značka",
  ObchodniOznaceni: "Obchodní označení",
  Typ: "Typ vozidla",
  Varianta: "Varianta",
  Verze: "Verze",
  Kategorie: "Kategorie vozidla",
  DruhVozidla: "Druh vozidla",
  Karoserie: "Karoserie",
  Barva: "Barva",
  PocetMist: "Počet míst",
  DatumPrvniRegistrace: "Datum první registrace",
  DatumPrvniRegistraceVCr: "Datum první registrace v ČR",
  CisloTp: "Číslo TP",
  CisloOrv: "Číslo ORV",
  PravidelnaTechnickaProhlidkaDo: "STK platná do",
  MotorTyp: "Typ motoru",
  MotorZdvihObjem: "Zdvihový objem (cm³)",
  MotorMaxVykon: "Max. výkon (kW)",
  Palivo: "Palivo",
  Prevodovka: "Převodovka",
  EmisniNorma: "Emisní norma",
  Delka: "Délka (mm)",
  Sirka: "Šířka (mm)",
  Vyska: "Výška (mm)",
  Rozvor: "Rozvor (mm)",
  ProvozniHmotnost: "Provozní hmotnost (kg)",
  NejvetsiPovolenaHmotnost: "Největší povolená hmotnost (kg)",
  HmotnostBrzdenehoPripojnehoVozidla: "Brzděný přívěs (kg)",
  HmotnostNebrzdenehoPripojnehoVozidla: "Nebrzděný přívěs (kg)",
  KolaAPneumatiky: "Kola a pneumatiky",
  BrzdovaSoustava: "Brzdová soustava",
};

const SECTION_MAP = {
  Vin: "Identifikace a registrace",
  TovarniZnacka: "Identifikace a registrace",
  ObchodniOznaceni: "Identifikace a registrace",
  Typ: "Identifikace a registrace",
  Varianta: "Identifikace a registrace",
  Verze: "Identifikace a registrace",
  Kategorie: "Identifikace a registrace",
  DruhVozidla: "Identifikace a registrace",
  Karoserie: "Identifikace a registrace",
  Barva: "Identifikace a registrace",
  PocetMist: "Identifikace a registrace",
  DatumPrvniRegistrace: "Doklady a STK",
  DatumPrvniRegistraceVCr: "Doklady a STK",
  CisloTp: "Doklady a STK",
  CisloOrv: "Doklady a STK",
  PravidelnaTechnickaProhlidkaDo: "Doklady a STK",
  MotorTyp: "Motor a pohon",
  MotorZdvihObjem: "Motor a pohon",
  MotorMaxVykon: "Motor a pohon",
  Palivo: "Motor a pohon",
  Prevodovka: "Motor a pohon",
  EmisniNorma: "Motor a pohon",
  Delka: "Rozměry a hmotnosti",
  Sirka: "Rozměry a hmotnosti",
  Vyska: "Rozměry a hmotnosti",
  Rozvor: "Rozměry a hmotnosti",
  ProvozniHmotnost: "Rozměry a hmotnosti",
  NejvetsiPovolenaHmotnost: "Rozměry a hmotnosti",
  HmotnostBrzdenehoPripojnehoVozidla: "Rozměry a hmotnosti",
  HmotnostNebrzdenehoPripojnehoVozidla: "Rozměry a hmotnosti",
  KolaAPneumatiky: "Kola a brzdy",
  BrzdovaSoustava: "Kola a brzdy",
};

const SECTION_ORDER = [
  "Identifikace a registrace",
  "Doklady a STK",
  "Motor a pohon",
  "Rozměry a hmotnosti",
  "Kola a brzdy",
  "Ostatní údaje",
];

function formatLabel(key) {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
}

function formatValue(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === "boolean") return val ? "Ano" : "Ne";
  if (Array.isArray(val)) {
    const parts = val.map(formatValue).filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  }
  if (typeof val === "object") {
    const pairs = Object.entries(val)
      .map(([k, v]) => {
        const fv = formatValue(v);
        return fv ? `${formatLabel(k)}: ${fv}` : null;
      })
      .filter(Boolean);
    return pairs.length ? pairs.join("; ") : null;
  }
  const str = String(val).trim();
  if (!str || ["-", "—", "N/A", "null", "None"].includes(str)) return null;
  return str;
}

export default function ETechnicakPanel({ technicalItems, rawMdcr, mdcrRawJson }) {
  const [query, setQuery] = useState("");

  const allItems = useMemo(() => {
    if (Array.isArray(technicalItems) && technicalItems.length > 0) {
      return technicalItems;
    }

    let parsed = rawMdcr ?? mdcrRawJson;
    if (typeof parsed === "string") {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        parsed = null;
      }
    }

    if (Array.isArray(parsed)) {
      return parsed;
    }

    if (!parsed || typeof parsed !== "object") return [];

    return Object.entries(parsed)
      .map(([key, rawVal]) => {
        const value = formatValue(rawVal);
        if (!value) return null;
        return {
          key,
          label: formatLabel(key),
          value,
          section: SECTION_MAP[key] || "Ostatní údaje",
        };
      })
      .filter(Boolean);
  }, [technicalItems, rawMdcr, mdcrRawJson]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? allItems.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.value.toLowerCase().includes(q) ||
            item.key.toLowerCase().includes(q) ||
            item.section.toLowerCase().includes(q)
        )
      : allItems;

    const map = new Map();
    for (const sec of SECTION_ORDER) map.set(sec, []);
    for (const item of filtered) {
      if (!map.has(item.section)) map.set(item.section, []);
      map.get(item.section).push(item);
    }

    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [allItems, query]);

  if (!allItems.length) {
    return (
      <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
        Pro toto vozidlo nejsou zatím uložena žádná podrobná data v eTechničáku.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-slate-50 via-white to-cyan-50/30 p-4 shadow-inner dark:from-slate-950 dark:via-slate-900 dark:to-cyan-950/20 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
            eTechničák · {allItems.length} údajů
          </span>
          <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
            Kompletní technické informace
          </h4>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrovat (např. hmotnost, pneu, motor)..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:w-72"
        />
      </div>

      {grouped.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          Pro výraz „{query}“ se nenašel žádný údaj.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
          {grouped.map(([sectionName, items]) => (
            <div
              key={sectionName}
              className="rounded-xl border border-slate-200/90 bg-white/95 p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900/85"
            >
              <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {sectionName}
                </h5>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {items.length}
                </span>
              </div>

              <dl className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col gap-0.5 py-2 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                  >
                    <dt className="text-slate-500 dark:text-slate-400" title={item.key}>
                      {item.label}
                    </dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100 sm:text-right">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}