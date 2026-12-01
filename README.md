# 🚗 TrackMyRide
Chytrý správce tvého auta, spotřeby a provozních nákladů. Měj vše pod kontrolou – od nádrže až po servis.

## 🎯 Cíl projektu
Cílem projektu **TrackMyRide** je nabídnout řidičům přehledný, rychlý a snadno udržovatelný nástroj pro správu jednoho i více vozidel bez nutnosti zapisovat jízdy a výdaje do papírových sešitů nebo složitých tabulek.

Projekt je navržen s důrazem na:
- **Jednoduchý provoz:** možnost spustit aplikaci lokálně pro vývoj i jako sjednocený produkční build, případně v kontejnerech.
- **Přehlednou a modulární architekturu:** oddělené komponenty na frontendu a čisté API na backendu.
- **Chytré doplňování dat:** automatické načítání údajů podle VIN kódu (s fallbackem, pokud není dostupný externí zdroj nebo lokální Appwrite) a výpočet tras v mapě.

## 📸 O projektu
**TrackMyRide** je moderní full-stack webová aplikace určená pro všechny řidiče, kteří chtějí mít dokonalý přehled o svém vozidle. Kombinuje **FastAPI** backend s **React** rozhraním. Po zadání údajů o tankování, výletu, servisu nebo dokladech aplikace přehledně zobrazuje statistiky, náklady a důležité termíny.

## ✨ Hlavní funkce
- **⛽ Evidence tankování:** Záznam litrů, ceny a stavu tachometru s výpočtem spotřeby a přehledem nákladů.
- **🗺️ Kniha jízd a mapa:** Správa výletů, vzdáleností a účelů jízd včetně interaktivní mapy a výpočtu trasy autem.
- **🛠️ Servisní deník:** Přehledná historie oprav, údržby a servisních nákladů.
- **📄 Doklady a STK:** Sledování platnosti dokladů a termínů technické kontroly.
- **📊 Dashboard a statistiky:** Přehledné zobrazení celkových nákladů, průměrné spotřeby a grafů.
- **🚗 Správa vozidel a VIN:** Přidávání a mazání vozidel, přepínání aktivního auta, zobrazení detailů z databáze a dekódování podle VIN.

## 🛠️ Použité technologie (Tech Stack)

### Backend
- **Python & FastAPI** – RESTful API a produkční servírování statických souborů z jediné adresy.
- **SQLAlchemy & SQLite** – ORM a relační správa databáze.
- **Passlib & Starlette Sessions** – Bezpečné hashování hesel a správa uživatelských relací.
- **Requests** – Komunikace s externími API (např. dekódování VIN / MDČR / NHTSA).

### Frontend
- **React & Vite** – Moderní Single Page Application (SPA) s rychlým sestavením.
- **Leaflet, OpenStreetMap, Nominatim & OSRM** – Interaktivní mapa, vyhledávání míst a výpočet trasy autem.
- **Custom CSS / Glassmorphism** – Tmavé uživatelské rozhraní s plynulými přechody a animacemi.

### Infrastruktura a integrace
- **Appwrite** – Autentizace / konfigurace (lze provozovat odděleně přes Docker Compose).
- **Docker & Docker Compose** – Kontejnerizace služeb.

## 🗄️ Databázové schéma
Níže je znázorněna struktura relační databáze a vazby mezi tabulkami:

![Databázové schéma TrackMyRide](./docs/Databaze.png)

## 📦 Instalace

1. **Naklonuj repozitář:**
   ```bash
   git clone [https://github.com/FMatyas/ROCNIKOVY-PROJEKT.git](https://github.com/FMatyas/ROCNIKOVY-PROJEKT.git)
   cd ROCNIKOVY-PROJEKT
   python -m venv venv
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Linux / macOS:
source venv/bin/activate

2. **Instalace frontendu**
pip install -r requirements.txt
cd frontend
npm install
cd ..

## 🚀 Spuštění projektu



### 1. Vývojový režim (Development)

Pro živý náhled s HMR spusť zvlášť backend a frontend:

**Backend:** `uvicorn main:app --reload` (na portu `8000`)
**Frontend:** `npm run dev` ve složce `frontend` (na portu `5173`)


### 2. Produkční sjednocený režim (Production / Obhajoba)

Aplikace je navržena tak, aby běžela jako jeden celistvý servis přímo z FastAPI:

Přejdi do složky frontend: `cd frontend`
Vytvoř build: `npm run build`
Vrať se do kořene a spusť server: `uvicorn main:app --reload`
Otevři v prohlížeči: `http://127.0.0.1:8000`
a jeste přidej postup k instalaci tohoto projektu