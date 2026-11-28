"""Rule-based screening of Bangladesh Online GD PDFs (printed from gd.police.gov.bd).

Calibrated against the Bangladesh Police Online GD print format (gd.police.gov.bd).
NEVER labels a GD as officially genuine or fake; all outputs go to Admin manual review.
Automatically redacts applicant NID, email, and personal phone numbers from extracted text.
"""
from __future__ import annotations
import re
from datetime import datetime, timedelta
from typing import Any
import numpy as np
import pymupdf as fitz

BN = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
EXPECTED_FONTS = ("nirmalaui", "timesnewroman", "kalpurush", "arial")
KNOWN_EDITORS = (
    "acrobat", "ilovepdf", "smallpdf", "sejda", "pdfescape", "foxit", "nitro",
    "pdf-xchange", "canva", "photoshop", "illustrator", "wps", "microsoft",
    "word", "libreoffice", "pdfelement", "pymupdf", "reportlab", "fpdf",
)


def _f(level: str, code: str, message: str, weight: float = 0.0, **extra: Any) -> dict:
    return {"level": level, "code": code, "message": message, "weight": weight, **extra}


def _mask_pii(text: str) -> str:
    """Redact BD phone numbers, emails, and 10-17 digit NID numbers."""
    masked = re.sub(r"\b01[3-9]\d{8}\b", "01XXXXXXXXX", text)
    masked = re.sub(r"\b\d{10,17}\b", "[REDACTED-ID]", masked)
    masked = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "[REDACTED-EMAIL]", masked)
    return masked


def _mask_name(name: str | None) -> str | None:
    if not name:
        return None
    parts = [p for p in name.strip().split() if p]
    return " ".join(p[0] + "***" if len(p) > 1 else p for p in parts)


def _luhn(v: str) -> bool:
    s = 0
    for i, ch in enumerate(v):
        d = int(ch)
        if i % 2 == 1:
            d = d * 2 - 9 if d * 2 > 9 else d * 2
        s += d
    return s % 10 == 0


def _pdf_date(s: str | None) -> datetime | None:
    m = re.match(r"D:(\d{14})", s or "")
    return datetime.strptime(m.group(1), "%Y%m%d%H%M%S") if m else None


def _decode_qr(doc: fitz.Document) -> str | None:
    import cv2
    det = cv2.QRCodeDetector()
    for page in doc:
        for img in page.get_images(full=True):
            if img[2] > 800 or img[3] > 800 or img[2] < 60:
                continue
            try:
                pm = fitz.Pixmap(doc, img[0])
                if pm.n > 3:
                    pm = fitz.Pixmap(fitz.csRGB, pm)
                a = np.frombuffer(pm.samples, np.uint8).reshape(pm.h, pm.w, pm.n)
                a = cv2.copyMakeBorder(a, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=(255, 255, 255))
                a = cv2.resize(a, None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
                val, _, _ = det.detectAndDecode(a)
                if val:
                    return val
            except Exception:
                continue
    return None


def analyze(pdf: bytes, expected_imei: str | None = None) -> dict:
    out: dict[str, Any] = {
        "result": "unsupported",
        "screening_label": "Manual verification required",
        "format_match_score": 0.0,
        "tamper_score": 0.0,
        "findings": [],
        "extracted": {},
        "needs_admin_review": True,
        "disclaimer": (
            "Automated screening checks structural consistency and metadata signals only. "
            "It cannot verify whether a GD is officially genuine or fake with Bangladesh Police."
        ),
        "model_version": "rules-0.2-bd-online-gd",
        "supported": "Online GD PDF printed from gd.police.gov.bd. Scanned/image GDs require manual review.",
    }
    F: list[dict] = out["findings"]

    if not pdf.startswith(b"%PDF"):
        out["screening_label"] = "Low-quality document"
        F.append(_f("bad", "not_pdf", "File is not a digital PDF. Image/scanned documents require manual admin review."))
        return out

    try:
        doc = fitz.open(stream=pdf, filetype="pdf")
    except Exception:
        out["screening_label"] = "Low-quality document"
        F.append(_f("bad", "unreadable", "The PDF could not be opened or is corrupted."))
        return out

    text = "\n".join(p.get_text() for p in doc)
    norm = text.translate(BN)
    flat = norm.replace(" ", "")
    if len(norm.strip()) < 80:
        out["screening_label"] = "Low-quality document"
        F.append(_f("bad", "no_text", "No readable text layer found (looks like a low-quality scan or photo). Send to manual review."))
        return out

    # ---- Format anchors calibrated to Bangladesh Police Online GD ----
    ex = out["extracted"]
    anchors = 0
    total = 8

    has_url = "gd.police.gov.bd/LostFound" in flat
    anchors += int(has_url)
    F.append(_f("ok" if has_url else "warn", "footer_url",
                "Footer shows a gd.police.gov.bd address." if has_url else "Footer gd.police.gov.bd address not found."))

    m_track = re.search(r"জি\s*ডি\s*ট্র্যাকিং\s*নং\s*[:：]?\s*([A-Z0-9]{4,12})", norm) or re.search(r"\b([A-Z]{3,6}\d{1,4})\b", norm)
    ex["tracking_no"] = m_track.group(1) if m_track else None
    anchors += int(bool(m_track))
    F.append(_f("ok" if m_track else "warn", "tracking_no",
                "GD tracking number extracted." if m_track else "GD tracking number missing."))

    m_gd = re.search(r"জি\s*ডি\s*নং\s*[:：]?\s*(\d{1,8})", norm)
    ex["gd_no"] = m_gd.group(1) if m_gd else None
    anchors += int(bool(m_gd))
    F.append(_f("ok" if m_gd else "warn", "gd_no",
                "GD number extracted." if m_gd else "GD number missing."))

    m_date = re.search(r"(\d{2})/(\d{2})/(\d{4})", norm)
    gd_date = None
    if m_date:
        try:
            gd_date = datetime(int(m_date.group(3)), int(m_date.group(2)), int(m_date.group(1)))
        except ValueError:
            pass
    ex["gd_date"] = gd_date.date().isoformat() if gd_date else None
    anchors += int(bool(gd_date))
    F.append(_f("ok" if gd_date else "warn", "gd_date",
                "GD date extracted." if gd_date else "Valid GD date missing."))

    m_thana = re.search(r"([^\n,।]{2,35}থানা)", norm)
    ex["police_station"] = m_thana.group(1).strip() if m_thana else None
    anchors += int(bool(m_thana))
    F.append(_f("ok" if m_thana else "warn", "police_station",
                f"Police station detected ({ex['police_station']})." if m_thana else "Police station name not found."))

    bp_nums = re.findall(r"বিপি[-\s]*(\d[\d-]{6,14})", norm)
    ex["bp_officer_count"] = len(bp_nums)
    has_footer_note = "কম্পিউটার কর্তৃক প্রস্তুতকৃত" in norm
    ex["has_computer_generated_footer"] = has_footer_note
    anchors += int(has_footer_note or len(bp_nums) > 0)
    F.append(_f("ok" if (has_footer_note or bp_nums) else "warn", "official_footer",
                "Standard Online GD officer BP / computer-generated footer detected." if (has_footer_note or bp_nums)
                else "Standard Online GD officer BP / computer-generated footer missing."))

    m_app = re.search(r"নিম্নস্বাক্ষরকারী\s+([^\(\n,]{3,45})", norm)
    ex["applicant_name_masked"] = _mask_name(m_app.group(1)) if m_app else None

    m_desc = re.search(r"ঘটনার বিবরণ\s*[:：]?\s*(.+?)(?:অতএব|বিনীত|$)", norm, flags=re.S)
    if m_desc:
        snippet = re.sub(r"\s+", " ", m_desc.group(1)).strip()[:240]
        ex["incident_snippet"] = _mask_pii(snippet)
    else:
        ex["incident_snippet"] = None

    qr = _decode_qr(doc)
    ex["qr_url"] = qr
    qr_ok = bool(qr and re.match(r"https://gd\.police\.gov\.bd/", qr))
    anchors += int(qr_ok)
    if qr is None:
        F.append(_f("warn", "qr", "QR code could not be read."))
    elif qr_ok:
        F.append(_f("ok", "qr", "QR code points to gd.police.gov.bd (consistency check only; not verified with police)."))
    else:
        F.append(_f("bad", "qr_host", "QR code points outside gd.police.gov.bd.", 0.5))

    hdr = re.search(r"(\d{1,2})/(\d{1,2})/(\d{2}), (\d{1,2}):(\d{2}) (AM|PM)", norm)
    anchors += int(bool(hdr))
    F.append(_f("ok" if hdr else "warn", "print_header",
                "Browser print header found." if hdr else "Browser print header (date/time) not found."))

    out["format_match_score"] = round(anchors / total, 2)

    if not has_url and not ex["tracking_no"]:
        out["screening_label"] = "Manual verification required"
        F.append(_f("bad", "not_online_gd", "Does not match Bangladesh Police Online GD print format."))
        return out

    # ---- Tamper & layout consistency signals ----
    meta = doc.metadata or {}
    prod, creator = (meta.get("producer") or ""), (meta.get("creator") or "")
    ex["producer"], ex["creator"] = prod, creator
    pl = (prod + " " + creator).lower()

    if "skia/pdf" in pl and "chrome" in pl:
        F.append(_f("ok", "producer", "Created by Chromium browser print, consistent with reference print."))
    elif any(k in pl for k in KNOWN_EDITORS):
        F.append(_f("bad", "editor", f"PDF was produced or re-saved with an editor ({prod or creator}).", 0.5))
    else:
        F.append(_f("warn", "producer_other", f"Non-Chrome producer ({prod or creator or 'unknown'}). Can happen on other browsers/phones.", 0.2))

    c, mo = _pdf_date(meta.get("creationDate")), _pdf_date(meta.get("modDate"))
    if c and mo and abs((mo - c).total_seconds()) > 2:
        F.append(_f("bad", "modified", "PDF modification timestamp differs from creation timestamp.", 0.3))
    if pdf.count(b"%%EOF") > 1:
        F.append(_f("bad", "incremental", "PDF contains incremental saves (edited after initial creation).", 0.4))

    fonts = {re.sub(r"^[A-Z]{6}\+", "", f[3]).lower().replace("-", "").replace(" ", "") for p in doc for f in p.get_fonts()}
    odd = sorted(f for f in fonts if not any(f.startswith(e) for e in EXPECTED_FONTS))
    if odd:
        generic = any(f.startswith(("helvetica", "courier", "symbol", "zapf", "timesroman", "times-roman")) for f in odd)
        F.append(_f(
            "bad" if generic else "warn",
            "fonts_edit" if generic else "fonts",
            f"Unexpected font(s): {', '.join(odd)}." + (" Standard editor fonts often indicate post-print text edits." if generic else ""),
            0.4,
        ))

    regions = []
    for pno, page in enumerate(doc):
        words = page.get_text("words")
        for d in page.get_drawings():
            fill = d.get("fill")
            if fill and all(v > 0.97 for v in fill) and d["rect"].width > 8 and d["rect"].height > 5:
                if any(d["rect"].intersects(fitz.Rect(w[:4])) for w in words):
                    regions.append({"page": pno + 1, "bbox": [round(v, 1) for v in d["rect"]]})
    if regions:
        F.append(_f("bad", "cover_boxes", f"{len(regions)} white overlay box(es) detected over existing text.", 0.4, regions=regions))

    if hdr and c:
        try:
            hd = datetime(2000 + int(hdr.group(3)), int(hdr.group(1)), int(hdr.group(2)))
            if abs((hd.date() - c.date()).days) > 1:
                F.append(_f("bad", "header_date", "Browser print date does not match PDF creation date.", 0.25))
        except ValueError:
            pass
    if gd_date and c and gd_date.date() > (c + timedelta(days=1)).date():
        F.append(_f("bad", "future_date", "GD date is later than the PDF creation date.", 0.5))

    imeis = [i for i in re.findall(r"(?<!\d)\d{15}(?!\d)", flat) if _luhn(i)]
    ex["imei_in_gd"] = imeis[0] if imeis else None
    if expected_imei:
        if not imeis:
            F.append(_f("warn", "imei_absent", "No 15-digit IMEI found in this GD (e.g., SIM/document GD). Manual check required.", 0.15))
        elif expected_imei in imeis:
            F.append(_f("ok", "imei_match", "IMEI in the GD matches the reported IMEI."))
        else:
            F.append(_f("bad", "imei_mismatch", "IMEI in the GD does NOT match the reported IMEI.", 0.5))

    out["tamper_score"] = round(min(1.0, sum(f["weight"] for f in F)), 2)

    text_alteration_codes = {"editor", "incremental", "cover_boxes", "fonts_edit", "qr_host", "future_date", "imei_mismatch"}
    has_text_alteration = any(f["code"] in text_alteration_codes for f in F)
    has_layout_issue = any(f["code"] in {"fonts", "header_date", "producer_other"} for f in F)
    missing_core = not all([ex.get("gd_no"), ex.get("tracking_no"), ex.get("gd_date"), ex.get("police_station")])

    if has_text_alteration or out["tamper_score"] >= 0.5:
        out["result"] = "possible_tampering"
        out["screening_label"] = "Possible text alteration"
    elif has_layout_issue:
        out["result"] = "uncertain"
        out["screening_label"] = "Possible layout inconsistency"
    elif missing_core:
        out["result"] = "uncertain"
        out["screening_label"] = "Missing information"
    elif out["format_match_score"] < 0.85:
        out["result"] = "uncertain"
        out["screening_label"] = "Manual verification required"
    else:
        out["result"] = "format_recognized"
        out["screening_label"] = "No obvious issue detected"

    return out
