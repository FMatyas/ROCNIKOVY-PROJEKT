from decimal import Decimal
from sqlalchemy.orm import Session
from . import models, schemas
import json


def get_user_vehicles(db: Session, user_id: int):
    return (
        db.query(models.Vehicle)
        .filter(models.Vehicle.owner_id == user_id)
        .all()
    )


def create_vehicle(db: Session, vehicle: schemas.VehicleCreate, user_id: int):
    raw_json = vehicle.mdcr_raw_json
    if not raw_json:
        if vehicle.raw_mdcr is not None:
            raw_json = json.dumps(vehicle.raw_mdcr, ensure_ascii=False)
        elif vehicle.technical_items is not None:
            raw_json = json.dumps(vehicle.technical_items, ensure_ascii=False)

    db_vehicle = models.Vehicle(
        owner_id=user_id,
        name=vehicle.name,
        brand=vehicle.brand,
        model=vehicle.model,
        generation=vehicle.generation,
        engine=vehicle.engine,
        power_kw=vehicle.power_kw,
        year=vehicle.year,
        vin=vehicle.vin,
        license_plate=vehicle.license_plate,
        stk_valid_to=vehicle.stk_valid_to,
        emissions_valid_to=vehicle.emissions_valid_to,
        mdcr_raw_json=raw_json,
    )
    db.add(db_vehicle)
    db.commit()
    db.refresh(db_vehicle)
    return db_vehicle


def update_vehicle(db: Session, db_vehicle: models.Vehicle, vehicle_in: schemas.VehicleUpdate):
    updates = vehicle_in.model_dump(exclude_unset=True)
    if "license_plate" in updates and updates["license_plate"] is not None:
        updates["license_plate"] = updates["license_plate"].strip().upper() or None
    if "vin" in updates and updates["vin"] is not None:
        updates["vin"] = updates["vin"].strip().upper() or None

    for field, value in updates.items():
        setattr(db_vehicle, field, value)

    db.commit()
    db.refresh(db_vehicle)
    return db_vehicle


def recalculate_fuel_consumptions(db: Session, vehicle_id: int):
    refuelings = (
        db.query(models.Refueling)
        .filter(models.Refueling.vehicle_id == vehicle_id)
        .order_by(models.Refueling.odometer.asc(), models.Refueling.id.asc())
        .all()
    )
    if not refuelings:
        return

    last_full_odometer = None
    pending_liters = Decimal("0")

    for idx, r in enumerate(refuelings):
        is_full = getattr(r, "is_full_tank", True)
        liters_dec = Decimal(str(r.liters))

        if idx == 0:
            r.calculated_consumption = None
            if is_full:
                last_full_odometer = r.odometer
                pending_liters = Decimal("0")
            else:
                pending_liters = liters_dec
            continue

        if is_full:
            total_segment_liters = pending_liters + liters_dec
            if last_full_odometer is not None and r.odometer > last_full_odometer:
                km_diff = r.odometer - last_full_odometer
                cons = (total_segment_liters * Decimal("100")) / Decimal(str(km_diff))
                r.calculated_consumption = round(cons, 2)
            else:
                r.calculated_consumption = None

            last_full_odometer = r.odometer
            pending_liters = Decimal("0")
        else:
            pending_liters += liters_dec
            r.calculated_consumption = None

    db.commit()


def create_refueling(db: Session, refueling: schemas.RefuelingCreate):
    db_refueling = models.Refueling(**refueling.dict())
    db.add(db_refueling)
    db.commit()
    recalculate_fuel_consumptions(db, db_refueling.vehicle_id)
    db.refresh(db_refueling)
    return db_refueling


def calculate_vehicle_statistics(db: Session, vehicle_id: int):
    recalculate_fuel_consumptions(db, vehicle_id)

    refuelings = (
        db.query(models.Refueling)
        .filter(models.Refueling.vehicle_id == vehicle_id)
        .order_by(models.Refueling.odometer.asc(), models.Refueling.id.asc())
        .all()
    )
    services = (
        db.query(models.ServiceRecord)
        .filter(models.ServiceRecord.vehicle_id == vehicle_id)
        .all()
    )
    trips = (
        db.query(models.Trip).filter(models.Trip.vehicle_id == vehicle_id).all()
    )

    total_fuel_cost = sum((r.price_total for r in refuelings), Decimal("0"))
    total_service_cost = sum((s.cost for s in services), Decimal("0"))
    total_km_trips = sum((t.distance_km for t in trips), Decimal("0"))

    # Vážený průměr napříč všemi uzavřenými úseky mezi plnými nádržemi
    avg_consumption = 0.0
    last_full_odometer = None
    pending_liters = Decimal("0")
    weighted_liters = Decimal("0")
    weighted_km = 0

    for idx, r in enumerate(refuelings):
        is_full = getattr(r, "is_full_tank", True)
        liters_dec = Decimal(str(r.liters))

        if idx == 0:
            if is_full:
                last_full_odometer = r.odometer
            else:
                pending_liters = liters_dec
            continue

        if is_full:
            seg_liters = pending_liters + liters_dec
            if last_full_odometer is not None and r.odometer > last_full_odometer:
                weighted_liters += seg_liters
                weighted_km += r.odometer - last_full_odometer
            last_full_odometer = r.odometer
            pending_liters = Decimal("0")
        else:
            pending_liters += liters_dec

    if weighted_km > 0:
        avg_consumption = float(
            round((weighted_liters * Decimal("100")) / Decimal(str(weighted_km)), 2)
        )

    return {
        "total_fuel_cost": float(total_fuel_cost),
        "total_service_cost": float(total_service_cost),
        "total_costs": float(total_fuel_cost + total_service_cost),
        "total_km": float(total_km_trips),
        "avg_consumption": avg_consumption,
    }