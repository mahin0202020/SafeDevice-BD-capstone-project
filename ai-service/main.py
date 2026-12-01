from fastapi import FastAPI, UploadFile, File
from pypdf import PdfReader
import io
import re

app = FastAPI(title="SafeDevice BD - Online GD PDF Screener")

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "gd-pdf-screener"}

@app.post("/screen-gd")
async def screen_gd_pdf(file: UploadFile = File(...)):
    content = await file.read()
    extracted_text = ""
    try:
        reader = PdfReader(io.BytesIO(content))
        for page in reader.pages:
            extracted_text += page.extract_text() or ""
    except Exception:
        return {"valid": False, "reason": "Invalid or unreadable PDF document"}

    has_gd_keyword = bool(re.search(r"(general diary|gd\s*no|bangladesh police|thana|tracking)", extracted_text, re.I))
    imei_match = re.search(r"\b\d{15}\b", extracted_text)

    return {
        "valid": has_gd_keyword,
        "detected_imei": imei_match.group(0) if imei_match else None,
        "confidence": 0.92 if (has_gd_keyword and imei_match) else 0.65 if has_gd_keyword else 0.15
    }
