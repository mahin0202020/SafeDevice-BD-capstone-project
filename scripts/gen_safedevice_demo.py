"""Reproducible DEMO / SYNTHETIC dataset generator for SafeDevice BD.
Generates CSV + JSON files under docs/demo-data/:
- 100 synthetic users
- 150 synthetic mobile phones + 40 synthetic laptops (190 devices)
- 30 synthetic lost/stolen reports (including Tongi verified, Uttara pending laptop, Mirpur recovered, Dhanmondi suspicious GD)
- 20 synthetic GD screening records
- 100 synthetic IMEI search activities
- 15 synthetic ownership transfer records
All records use fictional names, fictional phones (+880 1700-00XXXX), fictional GDs, and valid Luhn synthetic IMEIs.
"""
import csv
import json
import os
import random
from datetime import date, datetime, timedelta

R = random.Random(20261124)
BASE_DATE = date(2026, 11, 20)

FIRST = ["Tanvir", "Sabbir", "Nusrat", "Farhana", "Imran", "Mahmud", "Tasnim", "Arif", "Sadia", "Shakil", "Rafiq", "Mim", "Faisal", "Jannat", "Nayeem", "Lamia", "Rubel", "Sumaiya", "Ashik", "Rima"]
LAST = ["Ahmed", "Hossain", "Islam", "Rahman", "Chowdhury", "Khan", "Akter", "Sarker", "Mia", "Talukder", "Uddin", "Begum", "Sheikh", "Hasan", "Roy"]

LOCATIONS = [
    ("Tongi", "Gazipur", "Tongi West Thana"),
    ("Uttara", "Dhaka", "Uttara West Thana"),
    ("Mirpur", "Dhaka", "Mirpur Model Thana"),
    ("Dhanmondi", "Dhaka", "Dhanmondi Thana"),
    ("Narayanganj Sadar", "Narayanganj", "Narayanganj Sadar Thana"),
    ("Kotwali", "Chattogram", "Chattogram Kotwali Thana"),
    ("Kotwali", "Sylhet", "Sylhet Kotwali Thana"),
]

PHONES = [
    ("Samsung", "Galaxy A15"), ("Samsung", "Galaxy A34"), ("Xiaomi", "Redmi Note 13"),
    ("Apple", "iPhone 13"), ("Walton", "Primo R9"), ("Realme", "C55"),
    ("Oppo", "A58"), ("Vivo", "Y27"), ("Infinix", "Hot 40"), ("Tecno", "Spark 20"),
]
LAPTOPS = [
    ("Lenovo", "ThinkPad E14"), ("HP", "ProBook 450 G9"), ("Dell", "Latitude 5430"),
    ("Asus", "VivoBook 15"), ("Apple", "MacBook Air M2"), ("Acer", "Aspire 5"),
]
TACS = ["35678912", "35402311", "86452105", "35175605", "35829406", "86934705"]


def luhn_digit(body14: str) -> str:
    s = 0
    for i, ch in enumerate(body14):
        d = int(ch)
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        s += d
    return str((10 - (s % 10)) % 10)


def make_imei() -> str:
    body = R.choice(TACS) + "".join(str(R.randint(0, 9)) for _ in range(6))
    return body + luhn_digit(body)


def save_both(out_dir: str, stem: str, rows: list[dict]):
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, f"{stem}.json"), "w", encoding="utf-8") as jf:
        json.dump({"dataset": stem, "synthetic_notice": "DEMO / SYNTHETIC DATA ONLY — NOT REAL RECORDS", "count": len(rows), "records": rows}, jf, indent=2)
    if rows:
        with open(os.path.join(out_dir, f"{stem}.csv"), "w", newline="", encoding="utf-8") as cf:
            w = csv.DictWriter(cf, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)


def generate(out_dir: str):
    # 1. 100 synthetic users
    users = []
    for i in range(1, 101):
        name = f"{R.choice(FIRST)} {R.choice(LAST)}"
        reg = BASE_DATE - timedelta(days=R.randint(1, 180))
        users.append({
            "user_id": f"DEMO-USR-{i:04d}",
            "full_name": f"{name} (DEMO)",
            "email": f"demo.user{i:03d}@safedevice-demo.invalid",
            "phone": f"+880 1700-00{i:04d}",
            "role": "admin" if i <= 2 else "user",
            "registered_at": reg.isoformat(),
            "label": "DEMO / SYNTHETIC",
        })

    # 2. 150 synthetic mobile phones + 40 synthetic laptops = 190 devices
    devices = []
    used_imeis = {"356789123456780", "351756051523142", "354023118842917", "864521057731200", "490154203237518"}
    for i in range(1, 151):
        if i == 1:
            imei, brand, model = "356789123456780", "Samsung", "Galaxy A15"
        elif i == 2:
            imei, brand, model = "354023118842917", "Xiaomi", "Redmi Note 13"
        elif i == 3:
            imei, brand, model = "864521057731200", "Apple", "iPhone 13"
        elif i == 4:
            imei, brand, model = "490154203237518", "Samsung", "Galaxy A34"
        else:
            imei = make_imei()
            while imei in used_imeis:
                imei = make_imei()
            used_imeis.add(imei)
            brand, model = R.choice(PHONES)
        devices.append({
            "device_id": f"DEMO-DEV-M{i:03d}",
            "owner_user_id": users[(i - 1) % 100]["user_id"],
            "device_category": "mobile",
            "brand": brand,
            "model": model,
            "imei_or_serial": imei,
            "label": "DEMO / SYNTHETIC",
        })

    for j in range(1, 41):
        if j == 1:
            serial, brand, model = "351756051523142", "Lenovo", "ThinkPad E14"
        else:
            brand, model = R.choice(LAPTOPS)
            serial = f"DEMO-SN-{brand[:3].upper()}-{R.randint(100000, 999999)}"
        devices.append({
            "device_id": f"DEMO-DEV-L{j:03d}",
            "owner_user_id": users[(j + 20) % 100]["user_id"],
            "device_category": "laptop",
            "brand": brand,
            "model": model,
            "imei_or_serial": serial,
            "label": "DEMO / SYNTHETIC",
        })

    # 3. 30 synthetic lost/stolen reports (first 4 are flagship showcase scenarios)
    reports = [
        {
            "report_id": "DEMO-REP-001", "device_id": "DEMO-DEV-M001", "imei_or_serial": "356789123456780",
            "device_category": "mobile", "report_type": "lost", "incident_area": "Tongi", "incident_district": "Gazipur",
            "police_station": "Tongi West Thana (DEMO)", "gd_number": "DEMO-TONGI-125", "incident_date": "2026-11-10",
            "status": "verified", "scenario": "Verified lost phone in Tongi, Gazipur", "label": "DEMO / SYNTHETIC",
        },
        {
            "report_id": "DEMO-REP-002", "device_id": "DEMO-DEV-L001", "imei_or_serial": "351756051523142",
            "device_category": "laptop", "report_type": "stolen", "incident_area": "Uttara", "incident_district": "Dhaka",
            "police_station": "Uttara West Thana (DEMO)", "gd_number": "DEMO-UTTARA-248", "incident_date": "2026-11-12",
            "status": "pending", "scenario": "Pending laptop report in Uttara, Dhaka", "label": "DEMO / SYNTHETIC",
        },
        {
            "report_id": "DEMO-REP-003", "device_id": "DEMO-DEV-M002", "imei_or_serial": "354023118842917",
            "device_category": "mobile", "report_type": "lost", "incident_area": "Mirpur", "incident_district": "Dhaka",
            "police_station": "Mirpur Model Thana (DEMO)", "gd_number": "DEMO-MIRPUR-309", "incident_date": "2026-10-22",
            "status": "recovered", "scenario": "Recovered phone in Mirpur, Dhaka", "label": "DEMO / SYNTHETIC",
        },
        {
            "report_id": "DEMO-REP-004", "device_id": "DEMO-DEV-M003", "imei_or_serial": "864521057731200",
            "device_category": "mobile", "report_type": "stolen", "incident_area": "Dhanmondi", "incident_district": "Dhaka",
            "police_station": "Dhanmondi Thana (DEMO)", "gd_number": "DEMO-DHANMONDI-411", "incident_date": "2026-11-14",
            "status": "under_review", "scenario": "Suspicious GD document awaiting manual review", "label": "DEMO / SYNTHETIC",
        },
    ]
    statuses = ["verified", "verified", "pending", "under_review", "recovered", "rejected"]
    for k in range(5, 31):
        dev = devices[k + 4] if k <= 24 else devices[150 + (k - 24)]
        area, dist, thana = LOCATIONS[k % len(LOCATIONS)]
        dt = BASE_DATE - timedelta(days=R.randint(1, 60))
        reports.append({
            "report_id": f"DEMO-REP-{k:03d}",
            "device_id": dev["device_id"],
            "imei_or_serial": dev["imei_or_serial"],
            "device_category": dev["device_category"],
            "report_type": R.choice(["lost", "stolen"]),
            "incident_area": area,
            "incident_district": dist,
            "police_station": f"{thana} (DEMO)",
            "gd_number": f"DEMO-GD-{1000 + k}",
            "incident_date": dt.isoformat(),
            "status": R.choice(statuses),
            "scenario": f"Synthetic {area} report",
            "label": "DEMO / SYNTHETIC",
        })

    # 4. 20 synthetic GD document screening records
    screen_labels = [
        ("format_recognized", "No obvious issue detected", 0.94, 0.0),
        ("uncertain", "Missing information", 0.63, 0.15),
        ("possible_tampering", "Possible text alteration", 0.72, 0.75),
        ("uncertain", "Possible layout inconsistency", 0.78, 0.25),
        ("unsupported", "Low-quality document", 0.10, 0.0),
        ("uncertain", "Manual verification required", 0.70, 0.20),
    ]
    gd_records = []
    for g in range(1, 21):
        rep = reports[g - 1]
        if g == 4:
            res, lbl, fm, ts = "possible_tampering", "Possible text alteration", 0.75, 0.75
        else:
            res, lbl, fm, ts = screen_labels[g % len(screen_labels)]
        gd_records.append({
            "gd_doc_id": f"DEMO-GDOC-{g:03d}",
            "report_id": rep["report_id"],
            "gd_number": rep["gd_number"],
            "tracking_no": f"DEMO{100 + g}",
            "police_station": rep["police_station"],
            "result": res,
            "screening_label": lbl,
            "format_match_score": fm,
            "tamper_score": ts,
            "needs_admin_review": True,
            "label": "DEMO / SYNTHETIC",
        })

    # 5. 100 synthetic IMEI search activities
    searches = []
    for s in range(1, 101):
        u = R.choice(users)
        if s % 3 == 0:
            rep = R.choice(reports)
            imei_val = rep["imei_or_serial"]
            dev_type = rep["device_category"]
            area, dist = rep["incident_area"], rep["incident_district"]
            res_map = {"verified": "lost_device_reported", "pending": "under_verification", "under_review": "suspicious_report", "recovered": "recovered_device", "rejected": "no_report_found"}
            res_status = res_map.get(rep["status"], "no_report_found")
        else:
            dev = R.choice(devices)
            imei_val = dev["imei_or_serial"]
            dev_type = dev["device_category"]
            area, dist, _ = R.choice(LOCATIONS)
            res_status = "no_report_found"
        ts = datetime(2026, 11, 20, 18, 0) - timedelta(hours=R.randint(1, 168))
        searches.append({
            "search_id": f"DEMO-SRCH-{s:03d}",
            "user_id": u["user_id"],
            "user_name": u["full_name"],
            "checked_imei_or_serial": imei_val,
            "device_type": dev_type,
            "search_datetime": ts.isoformat() + "Z",
            "location_label": f"{area}, {dist}",
            "location_source": R.choice(["approximate", "approximate", "gps", "none"]),
            "search_result": res_status,
            "session_id": f"DEMO-SESS-{s:04d}",
            "label": "DEMO / SYNTHETIC",
        })

    # 6. 15 synthetic ownership transfer records
    transfers = []
    t_statuses = ["completed", "accepted", "pending", "rejected"]
    for t in range(1, 16):
        dev = devices[50 + t]
        seller = users[(t * 2) % 100]
        buyer = users[(t * 2 + 5) % 100]
        transfers.append({
            "transfer_id": f"DEMO-TRF-{t:03d}",
            "device_id": dev["device_id"],
            "imei_or_serial": dev["imei_or_serial"],
            "previous_owner": seller["full_name"],
            "new_owner": buyer["full_name"],
            "transfer_date": (BASE_DATE - timedelta(days=R.randint(1, 45))).isoformat(),
            "seller_consent": True,
            "buyer_consent": t % 4 != 2,
            "status": t_statuses[t % len(t_statuses)],
            "admin_review_status": "approved" if t % 4 == 0 else "pending_review",
            "label": "DEMO / SYNTHETIC",
        })

    save_both(out_dir, "demo_users_100", users)
    save_both(out_dir, "demo_devices_190", devices)
    save_both(out_dir, "demo_reports_30", reports)
    save_both(out_dir, "demo_gd_screenings_20", gd_records)
    save_both(out_dir, "demo_imei_searches_100", searches)
    save_both(out_dir, "demo_transfers_15", transfers)
    print(f"Generated full DEMO / SYNTHETIC datasets in {out_dir}")


if __name__ == "__main__":
    generate(os.path.join(os.path.dirname(__file__), "..", "docs", "demo-data"))
