import csv
from decimal import Decimal
import io
import json
import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from starlette.middleware.sessions import SessionMiddleware

from backend.auth_utils import get_password_hash, get_session_user, set_user_session, verify_password
import core.models as models
from core import crud, schemas
from backend.database import Base, engine, get_db
from backend.vin_service import build_technical_items, decode_vin, load_mdcr_config

load_dotenv()
Base.metadata.create_all(bind=engine)

app = FastAPI(title="TrackMyRide API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv("SECRET_KEY", "trackmyride-super-secret-key-2026"),
    max_age=30 * 24 * 60 * 60,
)


def _parse_raw_mdcr(raw_json: Optional[str]) -> Optional[dict]:
    if not raw_json:
        return None
    try:
        parsed = json.loads(raw_json)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


def _serialize_vehicle(v: models.Vehicle) -> dict:
    raw_json = getattr(v, "mdcr_raw_json", None)
    parsed_raw = _parse_raw_mdcr(raw_json)
    technical_items = build_technical_items(parsed_raw) if parsed_raw else []

    return {
        "id": v.id,
        "name": v.name,
        "brand": v.brand,
        "model": v.model,
        "generation": getattr(v, "generation", None),
        "vin": getattr(v, "vin", None),
        "year": getattr(v, "year", None),
        "engine": getattr(v, "engine", None),
        "power_kw": getattr(v, "power_kw", None),
        "license_plate": getattr(v, "license_plate", None),
        "fuel_type": getattr(v, "fuel_type", None) or getattr(v, "fuel", None),
        "color": getattr(v, "color", None),
        "stk_valid_to": str(getattr(v, "stk_valid_to", "") or "") or None,
        "emissions_valid_to": str(getattr(v, "emissions_valid_to", "") or "") or None,
        "mdcr_raw_json": raw_json,
        "raw_mdcr": parsed_raw,
        "technical_items": technical_items,
    }


def _verify_vehicle_owner(db: Session, vehicle_id: int, user_id: int) -> models.Vehicle:
    vehicle = (
        db.query(models.Vehicle)
        .filter(models.Vehicle.id == vehicle_id, models.Vehicle.owner_id == user_id)
        .first()
    )
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vozidlo nenalezeno.")
    return vehicle


@app.on_event("startup")
def create_admin_user():
    load_mdcr_config(force_refresh=True)
    db = next(get_db())
    try:
        if not db.query(models.User).filter(models.User.email == "admin@trackmyride.cz").first():
            db.add(
                models.User(
                    email="admin@trackmyride.cz",
                    full_name="Super Admin",
                    hashed_password=get_password_hash("admin123"),
                    is_admin=True,
                )
            )
            db.commit()
    finally:
        db.close()


# 🔍 VIN DEKODÉR
@app.get("/api/etechnicak/{vin}")
def fetch_vin_data(vin: str):
    clean_vin = vin.strip().upper()
    if len(clean_vin) != 17:
        raise HTTPException(status_code=400, detail="VIN kód musí mít přesně 17 znaků.")
    return decode_vin(clean_vin)


# 🔐 AUTENTIZACE
@app.get("/api/auth/me")
def get_current_user(request: Request):
    return {"success": True, "user": get_session_user(request)}


@app.post("/api/register")
def register_user(user_in: schemas.UserRegister, request: Request, db: Session = Depends(get_db)):
    if user_in.password != user_in.confirm_password:
        raise HTTPException(status_code=400, detail="Zadaná hesla se neshodují.")
    if db.query(models.User).filter(models.User.email == user_in.email).first():
        raise HTTPException(status_code=400, detail="Tento e-mail je již zaregistrován.")
    new_user = models.User(
        email=user_in.email,
        full_name=user_in.full_name,
        hashed_password=get_password_hash(user_in.password),
        is_admin=False,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"success": True, "user": set_user_session(request, new_user)}


@app.post("/api/login")
def login_user(credentials: schemas.UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Nesprávný e-mail nebo heslo.")
    return {"success": True, "user": set_user_session(request, user)}


@app.post("/api/auth/appwrite-google")
async def auth_appwrite_google(request: Request, db: Session = Depends(get_db)):
    data = await request.json()
    email = (data.get("email") or "").strip().lower()
    full_name = (data.get("full_name") or email or "Google User").strip()
    if not email:
        raise HTTPException(status_code=400, detail="Chybí e-mailová adresa z Appwrite účtu.")
    db_user = db.query(models.User).filter(models.User.email == email).first()
    if not db_user:
        db_user = models.User(
            email=email,
            full_name=full_name,
            hashed_password=get_password_hash(os.urandom(16).hex()),
            is_admin=False,
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
    return {"success": True, "user": set_user_session(request, db_user)}


@app.post("/api/logout")
def logout(request: Request):
    request.session.clear()
    return {"success": True}


# 📊 DASHBOARD
@app.get("/api/dashboard")
def dashboard_data(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    vehicles = crud.get_user_vehicles(db, user_id=user["id"])
    selected = next((v for v in vehicles if v.id == vehicle_id), None) or (vehicles[0] if vehicles else None)

    avg_consumption, total_cost, chart_dates, chart_consumptions = 0.0, 0.0, [], []
    if selected:
        stats = crud.calculate_vehicle_statistics(db, selected.id)
        avg_consumption = stats["avg_consumption"]
        total_cost = stats["total_costs"]
        refuelings = (
            db.query(models.Refueling)
            .filter(models.Refueling.vehicle_id == selected.id)
            .order_by(models.Refueling.date.asc())
            .all()
        )
        chart_dates = [r.date.strftime("%d.%m.%Y") for r in refuelings]
        chart_consumptions = [getattr(r, "calculated_consumption", 0.0) or 0.0 for r in refuelings]

    return {
        "success": True,
        "vehicles": [_serialize_vehicle(v) for v in vehicles],
        "selected_vehicle": {"id": selected.id, "name": selected.name} if selected else None,
        "avg_consumption": avg_consumption,
        "total_cost": total_cost,
        "chart_dates": chart_dates,
        "chart_consumptions": chart_consumptions,
    }


# 🚗 VOZIDLA
@app.get("/api/vehicles")
def get_vehicles(request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    return {
        "success": True,
        "vehicles": [_serialize_vehicle(v) for v in crud.get_user_vehicles(db, user_id=user["id"])],
    }


@app.post("/api/vehicles/add")
def add_vehicle(vehicle_in: schemas.VehicleCreate, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    if not vehicle_in.name:
        vehicle_in.name = f"{vehicle_in.brand} {vehicle_in.model}".strip()
    if vehicle_in.vin:
        vehicle_in.vin = vehicle_in.vin.strip().upper() or None
    if vehicle_in.license_plate:
        vehicle_in.license_plate = vehicle_in.license_plate.strip().upper() or None
    new_vehicle = crud.create_vehicle(db, vehicle_in, user_id=user["id"])
    return {
        "success": True,
        "vehicle_id": new_vehicle.id,
        "vehicle": _serialize_vehicle(new_vehicle),
    }


@app.patch("/api/vehicles/{vehicle_id}")
@app.put("/api/vehicles/{vehicle_id}")
def update_vehicle(
    vehicle_id: int,
    vehicle_in: schemas.VehicleUpdate,
    request: Request,
    db: Session = Depends(get_db),
):
    user = get_session_user(request)
    vehicle = _verify_vehicle_owner(db, vehicle_id, user["id"])
    updated = crud.update_vehicle(db, vehicle, vehicle_in)
    return {"success": True, "vehicle": _serialize_vehicle(updated)}


@app.delete("/api/vehicles/{vehicle_id}")
def delete_vehicle(vehicle_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    vehicle = _verify_vehicle_owner(db, vehicle_id, user["id"])
    for model_cls in (models.Trip, models.Refueling, models.ServiceRecord, models.Document):
        db.query(model_cls).filter(model_cls.vehicle_id == vehicle.id).delete()
    db.delete(vehicle)
    db.commit()
    return {"success": True}


# 🗺️ VÝLETY
@app.get("/api/trips")
def get_trips(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    q = db.query(models.Trip).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    if vehicle_id:
        q = q.filter(models.Trip.vehicle_id == vehicle_id)
    trips = q.order_by(models.Trip.date.desc()).all()
    return {
        "success": True,
        "trips": [
            {
                "id": t.id,
                "vehicle_id": t.vehicle_id,
                "title": t.title,
                "date": str(t.date),
                "start_location": t.start_location,
                "destination": t.destination,
                "distance_km": float(t.distance_km),
            }
            for t in trips
        ],
    }


@app.post("/api/trips/add")
def add_trip(trip_in: schemas.TripCreate, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    _verify_vehicle_owner(db, trip_in.vehicle_id, user["id"])
    db.add(
        models.Trip(
            vehicle_id=trip_in.vehicle_id,
            title=trip_in.title,
            date=trip_in.date,
            start_location=trip_in.start_location,
            destination=trip_in.destination,
            distance_km=Decimal(str(trip_in.distance_km)),
            avg_consumption=Decimal(str(trip_in.avg_consumption)) if trip_in.avg_consumption else None,
            note=trip_in.note,
        )
    )
    db.commit()
    return {"success": True}


@app.delete("/api/trips/{trip_id}")
def delete_trip(trip_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    trip = (
        db.query(models.Trip)
        .join(models.Vehicle)
        .filter(models.Trip.id == trip_id, models.Vehicle.owner_id == user["id"])
        .first()
    )
    if not trip:
        raise HTTPException(status_code=404, detail="Výlet nenalezen.")
    db.delete(trip)
    db.commit()
    return {"success": True}


# ⛽ TANKOVÁNÍ
@app.get("/api/refuelings")
def get_refuelings(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    q = db.query(models.Refueling).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    if vehicle_id:
        q = q.filter(models.Refueling.vehicle_id == vehicle_id)
    refuelings = q.order_by(models.Refueling.date.desc()).all()
    return {
        "success": True,
        "refuelings": [
            {
                "id": r.id,
                "vehicle_id": r.vehicle_id,
                "date": str(r.date),
                "liters": float(r.liters),
                "price_total": float(r.price_total),
                "odometer": r.odometer,
                "is_full_tank": getattr(r, "is_full_tank", True),
            }
            for r in refuelings
        ],
    }


@app.post("/api/refuelings/add")
def add_refueling(refueling_in: schemas.RefuelingCreate, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    _verify_vehicle_owner(db, refueling_in.vehicle_id, user["id"])
    crud.create_refueling(db, refueling_in)
    return {"success": True}


@app.delete("/api/refuelings/{refueling_id}")
def delete_refueling(refueling_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    ref = (
        db.query(models.Refueling)
        .join(models.Vehicle)
        .filter(models.Refueling.id == refueling_id, models.Vehicle.owner_id == user["id"])
        .first()
    )
    if not ref:
        raise HTTPException(status_code=404, detail="Záznam tankování nenalezen.")
    db.delete(ref)
    db.commit()
    return {"success": True}


# 🛠️ SERVIS
@app.get("/api/services")
def get_services(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    q = db.query(models.ServiceRecord).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    if vehicle_id:
        q = q.filter(models.ServiceRecord.vehicle_id == vehicle_id)
    services = q.order_by(models.ServiceRecord.date.desc()).all()
    return {
        "success": True,
        "services": [
            {
                "id": s.id,
                "vehicle_id": s.vehicle_id,
                "title": s.title,
                "date": str(s.date),
                "cost": float(s.cost),
                "mileage": s.mileage,
            }
            for s in services
        ],
    }


@app.post("/api/services/add")
def add_service(service_in: schemas.ServiceCreate, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    _verify_vehicle_owner(db, service_in.vehicle_id, user["id"])
    db.add(
        models.ServiceRecord(
            vehicle_id=service_in.vehicle_id,
            title=service_in.title,
            date=service_in.date,
            cost=Decimal(str(service_in.cost)),
            mileage=service_in.mileage,
            note=service_in.note,
        )
    )
    db.commit()
    return {"success": True}


@app.delete("/api/services/{service_id}")
def delete_service(service_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    srv = (
        db.query(models.ServiceRecord)
        .join(models.Vehicle)
        .filter(models.ServiceRecord.id == service_id, models.Vehicle.owner_id == user["id"])
        .first()
    )
    if not srv:
        raise HTTPException(status_code=404, detail="Servisní záznam nenalezen.")
    db.delete(srv)
    db.commit()
    return {"success": True}


# 📄 DOKLADY & STK
@app.get("/api/documents")
def get_documents(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    q = db.query(models.Document).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    if vehicle_id:
        q = q.filter(models.Document.vehicle_id == vehicle_id)
    documents = q.order_by(models.Document.expiry_date.asc()).all()
    return {
        "success": True,
        "documents": [
            {
                "id": d.id,
                "vehicle_id": d.vehicle_id,
                "doc_type": d.doc_type,
                "expiry_date": str(d.expiry_date),
                "note": d.note,
            }
            for d in documents
        ],
    }


@app.post("/api/documents/add")
def add_document(doc_in: schemas.DocumentCreate, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    _verify_vehicle_owner(db, doc_in.vehicle_id, user["id"])
    db.add(
        models.Document(
            vehicle_id=doc_in.vehicle_id,
            doc_type=doc_in.doc_type,
            expiry_date=doc_in.expiry_date,
            note=doc_in.note,
        )
    )
    db.commit()
    return {"success": True}


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_session_user(request)
    doc = (
        db.query(models.Document)
        .join(models.Vehicle)
        .filter(models.Document.id == doc_id, models.Vehicle.owner_id == user["id"])
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Doklad nenalezen.")
    db.delete(doc)
    db.commit()
    return {"success": True}


# 📥 CSV EXPORTY
@app.get("/api/export/trips.csv")
def export_trips_csv(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    q = db.query(models.Trip).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    if vehicle_id:
        q = q.filter(models.Trip.vehicle_id == vehicle_id)
    trips = q.order_by(models.Trip.date.desc()).all()

    buf = io.StringIO()
    writer = csv.writer(buf, delimiter=";")
    writer.writerow(["Datum", "Název", "Start", "Cíl", "Vzdálenost (km)", "Poznámka"])
    for t in trips:
        writer.writerow([t.date, t.title, t.start_location or "", t.destination or "", float(t.distance_km), t.note or ""])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue().encode("utf-8-sig")]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=kniha_jizd.csv"},
    )


@app.get("/api/export/costs.csv")
def export_costs_csv(request: Request, vehicle_id: Optional[int] = None, db: Session = Depends(get_db)):
    user = get_session_user(request)
    q_ref = db.query(models.Refueling).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    q_srv = db.query(models.ServiceRecord).join(models.Vehicle).filter(models.Vehicle.owner_id == user["id"])
    if vehicle_id:
        q_ref = q_ref.filter(models.Refueling.vehicle_id == vehicle_id)
        q_srv = q_srv.filter(models.ServiceRecord.vehicle_id == vehicle_id)

    buf = io.StringIO()
    writer = csv.writer(buf, delimiter=";")
    writer.writerow(["Typ", "Datum", "Popis", "Částka (Kč)", "Tachometr (km)"])
    for r in q_ref.order_by(models.Refueling.date.desc()).all():
        writer.writerow(["Tankování", r.date, f"{float(r.liters)} l", float(r.price_total), r.odometer])
    for s in q_srv.order_by(models.ServiceRecord.date.desc()).all():
        writer.writerow(["Servis", s.date, s.title, float(s.cost), s.mileage or ""])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue().encode("utf-8-sig")]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=naklady_vozidla.csv"},
    )


# 🌐 SERVÍROVÁNÍ REACT FRONTENDU
frontend_dist = os.path.join("frontend", "dist")
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    def serve_index():
        return FileResponse(os.path.join(frontend_dist, "index.html"))

    @app.get("/{full_path:path}")
    def serve_react(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint nenalezen")
        target_file = os.path.abspath(os.path.join(frontend_dist, full_path))
        if target_file.startswith(os.path.abspath(frontend_dist) + os.sep) and os.path.isfile(target_file):
            return FileResponse(target_file)
        return FileResponse(os.path.join(frontend_dist, "index.html"))