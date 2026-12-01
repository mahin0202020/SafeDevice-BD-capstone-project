from datetime import date
import re
from typing import Literal, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="SafeDevice BD - GD Screening Service",
    version="1.0.0",
    description="Screens General Diary (GD) metadata and narrative text for lost/stolen IMEI reports.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def is_valid_luhn_imei(imei: str) -> bool:
    digits = re.sub(r"\D", "", imei)
    if len(digits) != 15:
        return False
    total = 0
    for idx, ch in enumerate(digits):
        n = int(ch)
        # Double every second digit from the right (index 13, 11, ... -> odd index in 0..14)
        if idx % 2 == 1:
            n *= 2
            if n > 9:
                n -= 9
        total += n
    return total % 10 == 0


class GdScreeningRequest(BaseModel):
    imei: str = Field(..., min_length=14, max_length=20)
    report_type: Literal["lost", "stolen"]
    area_name: str = Field(..., min_length=2, max_length=120)
    gd_number: Optional[str] = Field(default=None, max_length=60)
    gd_station: Optional[str] = Field(default=None, max_length=120)
    gd_date: Optional[date] = None
    gd_summary: Optional[str] = Field(default="", max_length=2000)


class GdScreeningResponse(BaseModel):
    imei_normalized: str
    imei_luhn_valid: bool
    risk_score: float
    risk_level: Literal["low", "medium", "high", "critical"]
    recommended_status: Literal["pending_review", "verified", "rejected"]
    flags: list[str]
    rationale: str


HIGH_RISK_KEYWORDS = {
    "snatch": 0.25,
    "snatched": 0.25,
    "robbery": 0.35,
    "mugged": 0.35,
    "gunpoint": 0.45,
    "knife": 0.30,
    "rickshaw": 0.15,
    "bus": 0.15,
    "crowded": 0.10,
}

HIGH_INCIDENT_AREAS = {
    "ashulia",
    "savar",
    "farmgate",
    "motijheel",
    "gulistan",
    "uttara",
    "mirpur",
    "dhanmondi",
}


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "gd-screening"}


@app.post("/api/v1/gd/screen", response_model=GdScreeningResponse)
def screen_gd_report(payload: GdScreeningRequest) -> GdScreeningResponse:
    normalized_imei = re.sub(r"\D", "", payload.imei)
    luhn_ok = is_valid_luhn_imei(normalized_imei)
    summary_lower = (payload.gd_summary or "").lower()
    area_lower = payload.area_name.strip().lower()

    score = 0.35 if payload.report_type == "stolen" else 0.20
    flags: list[str] = []

    if not luhn_ok:
        score += 0.25
        flags.append("INVALID_IMEI_LUHN_OR_LENGTH")

    if not payload.gd_number or not payload.gd_number.strip():
        score += 0.20
        flags.append("MISSING_GD_REFERENCE_NUMBER")

    if not payload.gd_station or not payload.gd_station.strip():
        score += 0.10
        flags.append("MISSING_POLICE_STATION")

    if payload.gd_date and payload.gd_date > date.today():
        score += 0.20
        flags.append("FUTURE_GD_DATE")

    for keyword, weight in HIGH_RISK_KEYWORDS.items():
        if re.search(rf"\b{re.escape(keyword)}\b", summary_lower):
            score += weight
            flags.append(f"KEYWORD_{keyword.upper()}")

    if any(area_key in area_lower for area_key in HIGH_INCIDENT_AREAS):
        score += 0.10
        flags.append("ELEVATED_AREA_ACTIVITY")

    score = round(min(max(score, 0.05), 0.99), 2)

    if score >= 0.80:
        level: Literal["low", "medium", "high", "critical"] = "critical"
    elif score >= 0.60:
        level = "high"
    elif score >= 0.35:
        level = "medium"
    else:
        level = "low"

    if not luhn_ok and not payload.gd_number:
        recommended_status: Literal["pending_review", "verified", "rejected"] = "rejected"
    elif luhn_ok and payload.gd_number and payload.gd_station and score < 0.75:
        recommended_status = "pending_review"
    else:
        recommended_status = "pending_review"

    rationale = (
        f"Screened {payload.report_type} report in '{payload.area_name.strip()}' "
        f"with score {score:.2f} ({level}). "
        f"Flags: {', '.join(flags) if flags else 'NONE'}."
    )

    return GdScreeningResponse(
        imei_normalized=normalized_imei,
        imei_luhn_valid=luhn_ok,
        risk_score=score,
        risk_level=level,
        recommended_status=recommended_status,
        flags=flags,
        rationale=rationale,
    )
