import os
import re
import time
from typing import Optional
import requests

DEFAULT_MDCR_API_URL = "https://api.dataovozidlech.cz/api/vehicletechnicaldata/v2"
DEFAULT_MDCR_API_KEY = "UL48f06jWdtL6rlTEcVx9Mgehx8DoGY5"

_CONFIG_CACHE: dict = {"expires_at": 0.0, "data": None}
CONFIG_TTL_SECONDS = 30.0

FIELD_LABELS: dict[str, str] = {
    "Vin": "VIN",
    "TovarniZnacka": "Tovární značka",
    "ObchodniOznaceni": "Obchodní označení",
    "Typ": "Typ vozidla",
    "Varianta": "Varianta",
    "Verze": "Verze",
    "Kategorie": "Kategorie vozidla",
    "DruhVozidla": "Druh vozidla",
    "Karoserie": "Karoserie",
    "Barva": "Barva",
    "PocetMist": "Počet míst",
    "DatumPrvniRegistrace": "Datum první registrace",
    "DatumPrvniRegistraceVCr": "Datum první registrace v ČR",
    "CisloTp": "Číslo TP",
    "CisloOrv": "Číslo ORV",
    "PravidelnaTechnickaProhlidkaDo": "STK platná do",
    "MotorTyp": "Typ motoru",
    "MotorZdvihObjem": "Zdvihový objem (cm³)",
    "MotorMaxVykon": "Max. výkon (kW)",
    "Palivo": "Palivo",
    "Prevodovka": "Převodovka",
    "EmisniNorma": "Emisní norma",
    "Delka": "Délka (mm)",
    "Sirka": "Šířka (mm)",
    "Vyska": "Výška (mm)",
    "Rozvor": "Rozvor (mm)",
    "ProvozniHmotnost": "Provozní hmotnost (kg)",
    "NejvetsiPovolenaHmotnost": "Největší povolená hmotnost (kg)",
    "HmotnostBrzdenehoPripojnehoVozidla": "Brzděný přívěs (kg)",
    "HmotnostNebrzdenehoPripojnehoVozidla": "Nebrzděný přívěs (kg)",
    "KolaAPneumatiky": "Kola a pneumatiky",
    "BrzdovaSoustava": "Brzdová soustava",
}

SECTION_MAP: dict[str, str] = {
    "Vin": "Identifikace a registrace",
    "TovarniZnacka": "Identifikace a registrace",
    "ObchodniOznaceni": "Identifikace a registrace",
    "Typ": "Identifikace a registrace",
    "Varianta": "Identifikace a registrace",
    "Verze": "Identifikace a registrace",
    "Kategorie": "Identifikace a registrace",
    "DruhVozidla": "Identifikace a registrace",
    "Karoserie": "Identifikace a registrace",
    "Barva": "Identifikace a registrace",
    "PocetMist": "Identifikace a registrace",
    "DatumPrvniRegistrace": "Doklady a STK",
    "DatumPrvniRegistraceVCr": "Doklady a STK",
    "CisloTp": "Doklady a STK",
    "CisloOrv": "Doklady a STK",
    "PravidelnaTechnickaProhlidkaDo": "Doklady a STK",
    "MotorTyp": "Motor a pohon",
    "MotorZdvihObjem": "Motor a pohon",
    "MotorMaxVykon": "Motor a pohon",
    "Palivo": "Motor a pohon",
    "Prevodovka": "Motor a pohon",
    "EmisniNorma": "Motor a pohon",
    "Delka": "Rozměry a hmotnosti",
    "Sirka": "Rozměry a hmotnosti",
    "Vyska": "Rozměry a hmotnosti",
    "Rozvor": "Rozměry a hmotnosti",
    "ProvozniHmotnost": "Rozměry a hmotnosti",
    "NejvetsiPovolenaHmotnost": "Rozměry a hmotnosti",
    "HmotnostBrzdenehoPripojnehoVozidla": "Rozměry a hmotnosti",
    "HmotnostNebrzdenehoPripojnehoVozidla": "Rozměry a hmotnosti",
    "KolaAPneumatiky": "Kola a brzdy",
    "BrzdovaSoustava": "Kola a brzdy",
}


def _get_appwrite_settings() -> dict:
    return {
        "endpoint": os.getenv("APPWRITE_ENDPOINT", "http://localhost/v1").rstrip("/"),
        "project_id": os.getenv("APPWRITE_PROJECT_ID", "6ad8a52c00186563c091").strip(),
        "database_id": os.getenv("APPWRITE_DATABASE_ID", "6ad8ad050001934d73fb").strip(),
        "collection_id": os.getenv("APPWRITE_COLLECTION_ID", "6b05f96e002be9bb345a").strip(),
        "document_id": os.getenv("APPWRITE_DOCUMENT_ID", "mdcr").strip(),
        "api_key": (
            os.getenv("APPWRITE_SERVER_KEY") or os.getenv("APPWRITE_API_KEY") or ""
        ).strip(),
    }


def load_mdcr_config(force_refresh: bool = False) -> dict:
    """Načte konfiguraci MDČR z Appwrite dokumentu; při chybě použije .env / fallback."""
    now = time.monotonic()
    if not force_refresh and _CONFIG_CACHE["data"] is not None and now < _CONFIG_CACHE["expires_at"]:
        return _CONFIG_CACHE["data"]

    fallback = {
        "mdcr_api_url": os.getenv("MDCR_API_URL", DEFAULT_MDCR_API_URL).strip(),
        "mdcr_api_key": os.getenv("MDCR_API_KEY", DEFAULT_MDCR_API_KEY).strip(),
        "mdcr_api_header": os.getenv("MDCR_API_HEADER", "API_KEY").strip() or "API_KEY",
    }

    aw = _get_appwrite_settings()
    if all([aw["endpoint"], aw["project_id"], aw["database_id"], aw["collection_id"], aw["document_id"]]):
        url = (
            f"{aw['endpoint']}/databases/{aw['database_id']}"
            f"/collections/{aw['collection_id']}/documents/{aw['document_id']}"
        )
        headers = {"Accept": "application/json", "X-Appwrite-Project": aw["project_id"]}
        if aw["api_key"]:
            headers["X-Appwrite-Key"] = aw["api_key"]

        try:
            resp = requests.get(url, headers=headers, timeout=4)
            if resp.status_code == 200:
                doc = resp.json()
                cfg = {
                    "mdcr_api_url": str(doc.get("mdcr_api_url") or fallback["mdcr_api_url"]).strip(),
                    "mdcr_api_key": str(doc.get("mdcr_api_key") or fallback["mdcr_api_key"]).strip(),
                    "mdcr_api_header": str(doc.get("mdcr_api_header") or fallback["mdcr_api_header"]).strip() or "API_KEY",
                }
                _CONFIG_CACHE.update({"data": cfg, "expires_at": now + CONFIG_TTL_SECONDS})
                return cfg
            print(f"Appwrite config ({url}) vrátilo status {resp.status_code}: {resp.text[:200]}")
        except Exception as e:
            print(f"Chyba při čtení konfigurace z Appwrite ({url}): {e}")

    _CONFIG_CACHE.update({"data": fallback, "expires_at": now + 5.0})
    return fallback


def _extract_first(data: dict, keys: list[str], default=None):
    for key in keys:
        if key in data and data[key] not in (None, ""):
            return data[key]
    return default


def _parse_power_kw(power_raw) -> Optional[int]:
    if power_raw is None:
        return None
    if isinstance(power_raw, (int, float)):
        return int(power_raw)
    match = re.search(r"(\d+(?:[.,]\d+)?)", str(power_raw))
    return int(float(match.group(1).replace(",", "."))) if match else None


def _parse_year(year_raw) -> Optional[int]:
    if year_raw is None:
        return None
    match = re.search(r"\b(19\d{2}|20\d{2})\b", str(year_raw))
    if match:
        return int(match.group(1))
    digits = "".join(ch for ch in str(year_raw)[:4] if ch.isdigit())
    return int(digits) if len(digits) == 4 else None


def _format_date_only(date_raw) -> Optional[str]:
    if not date_raw:
        return None
    text = str(date_raw).strip()
    return text[:10] if len(text) >= 10 and text[4] == "-" and text[7] == "-" else text


def _build_engine_label(item: dict) -> str:
    motor_code = str(item.get("MotorTyp") or item.get("motorTyp") or "").strip()
    fuel = str(item.get("Palivo") or item.get("palivo") or "").strip()
    volume_raw = item.get("MotorZdvihObjem") or item.get("motorZdvihObjem")

    volume_str = ""
    if volume_raw not in (None, ""):
        try:
            ccm = float(str(volume_raw).replace(",", "."))
            if ccm > 0:
                volume_str = f"{round(ccm / 1000.0, 1):g}L"
        except ValueError:
            pass

    parts = [p for p in (volume_str, fuel, f"({motor_code})" if motor_code else "") if p]
    if parts:
        return " ".join(parts)
    return str(_extract_first(item, ["engine", "motor", "palivo", "druhPaliva", "zdvihovyObjem"], "")).strip()


def _humanize_key(key: str) -> str:
    if key in FIELD_LABELS:
        return FIELD_LABELS[key]
    spaced = re.sub(r"([a-z])([A-Z])", r"\1 \2", key).replace("_", " ").strip()
    return spaced[:1].upper() + spaced[1:] if spaced else key


def _format_item_value(val) -> Optional[str]:
    if val is None:
        return None
    if isinstance(val, bool):
        return "Ano" if val else "Ne"
    if isinstance(val, (list, dict)):
        if not val:
            return None
        if isinstance(val, list):
            parts = [_format_item_value(x) for x in val]
            cleaned = [p for p in parts if p]
            return ", ".join(cleaned) if cleaned else None
        pairs = []
        for k, v in val.items():
            fv = _format_item_value(v)
            if fv:
                pairs.append(f"{_humanize_key(str(k))}: {fv}")
        return "; ".join(pairs) if pairs else None

    text = str(val).strip()
    if not text or text in ("-", "—", "N/A", "null", "None"):
        return None
    return text


def build_technical_items(raw_data: Optional[dict]) -> list[dict]:
    """Vytvoří přehledný seznam neprázdných položek pro rozbalovací eTechničák."""
    if not isinstance(raw_data, dict) or not raw_data:
        return []

    items: list[dict] = []
    for key, raw_val in raw_data.items():
        formatted = _format_item_value(raw_val)
        if formatted is None:
            continue
        key_str = str(key)
        items.append({
            "key": key_str,
            "label": _humanize_key(key_str),
            "value": formatted,
            "section": SECTION_MAP.get(key_str, "Ostatní údaje"),
        })
    return items


def fetch_mdcr_vin(vin: str) -> Optional[dict]:
    cfg = load_mdcr_config()
    if not cfg["mdcr_api_url"] or not cfg["mdcr_api_key"]:
        return None

    headers = {"Accept": "application/json", cfg["mdcr_api_header"]: cfg["mdcr_api_key"]}
    try:
        if "{vin}" in cfg["mdcr_api_url"]:
            resp = requests.get(cfg["mdcr_api_url"].format(vin=vin), headers=headers, timeout=8)
        else:
            resp = requests.get(cfg["mdcr_api_url"], params={"vin": vin}, headers=headers, timeout=8)

        if resp.status_code != 200:
            print(f"MDČR API vrátilo status {resp.status_code}: {resp.text[:200]}")
            return None

        payload = resp.json()
        if isinstance(payload, dict) and payload.get("Status") not in (None, 1):
            print(f"MDČR API vrátilo Status {payload.get('Status')}: {str(payload)[:200]}")
            return None

        item = payload
        if isinstance(payload, dict):
            for key in ("Data", "data", "result", "vehicle", "vozidlo"):
                if isinstance(payload.get(key), dict):
                    item = payload[key]
                    break
                if isinstance(payload.get(key), list) and payload[key]:
                    item = payload[key][0]
                    break

        if not isinstance(item, dict) or not item:
            return None

        brand = _extract_first(item, ["TovarniZnacka", "tovarniZnacka", "brand", "make", "znacka", "vyrobce"], "")
        model = _extract_first(item, ["ObchodniOznaceni", "obchodniOznaceni", "model", "typ"], "")
        engine = _build_engine_label(item)
        power_kw = _parse_power_kw(_extract_first(item, ["MotorMaxVykon", "motorMaxVykon", "power_kw", "vykonKw", "maxVykonKw", "kw"]))
        year = _parse_year(_extract_first(item, ["DatumPrvniRegistrace", "datumPrvniRegistrace", "DatumPrvniRegistraceVCr", "year", "rokVyroby"]))
        stk = _format_date_only(_extract_first(item, ["PravidelnaTechnickaProhlidkaDo", "pravidelnaTechnickaProhlidkaDo", "stk_valid_to", "stkDo", "platnostStk", "platnostTechnickeProhlidky", "tpDo"]))
        emissions = _format_date_only(_extract_first(item, ["emissions_valid_to", "emiseDo", "platnostEmisi", "smeDo"]))

        if not any([brand, model, engine, power_kw, year, stk, emissions]):
            return None

        return {
            "success": True,
            "source": "mdcr",
            "brand": str(brand).strip().title() if brand else "",
            "model": str(model).strip().title() if model else "",
            "engine": engine,
            "power_kw": power_kw,
            "year": year,
            "license_plate": "",
            "stk_valid_to": stk,
            "emissions_valid_to": emissions,
            "raw_mdcr": item,
            "technical_items": build_technical_items(item),
        }
    except Exception as e:
        print(f"Chyba při volání MDČR API: {e}")
        return None


def fetch_nhtsa_vin(vin: str) -> dict:
    try:
        resp = requests.get(f"https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/{vin}?format=json", timeout=5)
        if resp.status_code == 200:
            results = resp.json().get("Results", [])
            if results:
                car = results[0]
                brand, model, year = car.get("Make"), car.get("Model"), car.get("ModelYear")
                engine_parts = [f"{car['DisplacementL']}L" if car.get("DisplacementL") else "", car.get("FuelTypePrimary") or ""]
                if brand or model:
                    return {
                        "success": True,
                        "source": "nhtsa",
                        "brand": brand.title() if brand else "",
                        "model": model or "",
                        "engine": " ".join(p for p in engine_parts if p).strip(),
                        "power_kw": None,
                        "year": int(year) if year and str(year).isdigit() else None,
                        "license_plate": "",
                        "stk_valid_to": None,
                        "emissions_valid_to": None,
                        "raw_mdcr": None,
                        "technical_items": build_technical_items(car),
                    }
    except Exception as e:
        print(f"Chyba při dekódování VIN přes NHTSA: {e}")

    return {
        "success": True,
        "source": "none",
        "brand": "",
        "model": "",
        "engine": "",
        "power_kw": None,
        "year": None,
        "license_plate": "",
        "stk_valid_to": None,
        "emissions_valid_to": None,
        "raw_mdcr": None,
        "technical_items": [],
    }


def decode_vin(vin: str) -> dict:
    return fetch_mdcr_vin(vin) or fetch_nhtsa_vin(vin)