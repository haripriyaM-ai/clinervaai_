from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import json
import google.generativeai as genai
import base64
from datetime import datetime
import PyPDF2
import io

app = Flask(__name__)
CORS(app)

# ── AI CONFIGURATION ─────────────────────────────────────
GEMINI_API_KEY = "AIzaSyCnPrQtTdo6znMl-jbHhay6cnkjW7D3iJQ"
genai.configure(api_key=GEMINI_API_KEY)

vision_model = genai.GenerativeModel("gemini-2.0-flash")
text_model = genai.GenerativeModel("gemini-2.5-flash-lite")

DB_PATH = "medibridge.db"

# ── DATABASE SETUP ───────────────────────────────────────

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    c.execute('''CREATE TABLE IF NOT EXISTS patients (
        id TEXT PRIMARY KEY, name TEXT, age INTEGER,
        gender TEXT, mobile TEXT, created_at TEXT)''')

    # summaries table now includes medications column
    c.execute('''CREATE TABLE IF NOT EXISTS summaries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id TEXT, clinical_findings TEXT,
        patient_summary TEXT, medications TEXT,
        approved INTEGER DEFAULT 0, created_at TEXT)''')

    c.execute('''CREATE TABLE IF NOT EXISTS vitals_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id TEXT, bp TEXT, sugar TEXT,
        weight TEXT, recorded_at TEXT)''')

    # Migrate existing summaries table if medications column missing
    try:
        c.execute("ALTER TABLE summaries ADD COLUMN medications TEXT")
    except:
        pass  # Column already exists

    demo_patients = [
        ("PT-001", "Arjun Sharma",    45, "Male",   "9876543210", "2024-01-15"),
        ("PT-002", "Priya Menon",     32, "Female", "9876543211", "2024-01-16"),
        ("PT-003", "Ravi Kumar",      58, "Male",   "9876543212", "2024-01-17"),
        ("PT-004", "Ananya Iyer",     28, "Female", "9876543213", "2024-01-18"),
        ("PT-005", "Mohammed Khalid", 67, "Male",   "9876543214", "2024-01-19"),
    ]
    c.executemany("INSERT OR IGNORE INTO patients VALUES (?,?,?,?,?,?)", demo_patients)

    demo_vitals = [
        ("PT-001", "148/92", "210", "82", "2024-10-01"),
        ("PT-001", "142/88", "185", "80", "2024-11-01"),
        ("PT-001", "138/85", "165", "79", "2024-12-01"),
        ("PT-001", "135/82", "148", "78", "2025-01-01"),
        ("PT-001", "130/80", "142", "77", "2025-02-01"),
    ]
    for v in demo_vitals:
        existing = c.execute(
            "SELECT id FROM vitals_history WHERE patient_id=? AND recorded_at=?",
            (v[0], v[4])).fetchone()
        if not existing:
            c.execute("INSERT INTO vitals_history VALUES (NULL,?,?,?,?,?)", v)

    conn.commit()
    conn.close()

init_db()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# ── PDF & IMAGE EXTRACTION ───────────────────────────────

def extract_pdf_text(pdf_base64):
    """Extract text from a digital PDF using PyPDF2."""
    try:
        pdf_bytes = base64.b64decode(pdf_base64)
        reader = PyPDF2.PdfReader(io.BytesIO(pdf_bytes))
        text = ""
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        return text.strip() if text.strip() else None
    except:
        return None

def analyze_image_gemini(image_base64, mime_type="image/jpeg"):
    """Use Gemini Vision to read handwritten prescriptions or image-based reports."""
    prompt = """You are an expert Indian medical prescription OCR specialist.

HOW TO READ INDIAN HANDWRITTEN PRESCRIPTIONS (examples):
- "T. Oflox CU 200mg ⑥"     = Tablet Ofloxacin-CU 200mg, 6 tablets
- "T. Albrose SP 1.1.1 ⑧"   = Tablet Albrose SP, three times daily, 8 tablets
- "T. Breezy 0 0 1 ⑤"       = Tablet Breezy, bedtime only, 5 tablets
- "T. Chypen-D 40mg ⑩"      = Tablet Chypen-D 40mg, 10 tablets
- Circled numbers = quantity | 1-0-1 or 1.0.1 = morning-afternoon-night frequency
- BP/HR/SPO2/Temp on right side = patient vitals
- "BAD x 1 day" style = symptoms/diagnosis
- "Dehydration" written = patient condition

Extract and clearly label everything:
CLINIC: [name]
DOCTOR: [name and qualification]
PATIENT: [name, age, sex, date]
VITALS: [BP, HR, SPO2, Temp, Weight — all values]
SYMPTOMS/DIAGNOSIS: [anything written as reason for visit]
MEDICATIONS:
1. [clean medicine name] [dosage] — [frequency] — [quantity]
2. [clean medicine name] [dosage] — [frequency] — [quantity]
(every single medication, no skipping)
SPECIAL INSTRUCTIONS: [anything else written]

Make your best guess for unclear handwriting using medical knowledge."""
    image_part = {"mime_type": mime_type, "data": image_base64}
    response = vision_model.generate_content([prompt, image_part])
    return response.text.strip()

def extract_medications_from_image(image_base64, mime_type="image/jpeg"):
    """Directly extract structured medication JSON from prescription image using Vision model.
    Two-step approach: first get raw text list, then convert to JSON for maximum reliability."""

    # STEP 1: Get raw medication list as plain text using few-shot prompting
    step1_prompt = """Look at this Indian doctor's handwritten prescription carefully.

HERE IS HOW TO READ THIS STYLE OF INDIAN PRESCRIPTION (few-shot examples):
- "T. Oflox CU 200mg  ⑥"      → MEDICINE: Ofloxacin-CU | DOSE: 200mg | FREQ: As directed | QTY: 6 tablets
- "T. Albrose SP  1.1.1  ⑧"   → MEDICINE: Albrose SP | DOSE: As prescribed | FREQ: 1-1-1 (three times daily) | QTY: 8 tablets
- "T. Breezy  0 0 1  ⑤"       → MEDICINE: Breezy | DOSE: As prescribed | FREQ: 0-0-1 (bedtime only) | QTY: 5 tablets
- "T. Chypen-D 40mg  ⑩ 15/P"  → MEDICINE: Chypen-D | DOSE: 40mg | FREQ: As directed | QTY: 10 tablets
- "T. Paracetamol 500mg 1-0-1" → MEDICINE: Paracetamol | DOSE: 500mg | FREQ: 1-0-1 (morning and night) | QTY: As directed

DECODING RULES you must apply:
- T. or Tab. prefix = Tablet (remove from medicine name)
- Circled numbers ①②③④⑤⑥⑦⑧⑨⑩ OR plain numbers in brackets (6)(8)(10) = QUANTITY of tablets
- Dots between numbers like 1.1.1 or 1.0.1 = FREQUENCY (same as 1-1-1 or 1-0-1)
- 1-0-1 = morning and night only | 1-1-1 = three times daily | 0-0-1 = bedtime only | 1-0-0 = morning only
- 10P or 15/P or 10 tabs = quantity
- If a number appears after the medicine name without frequency context = it is QUANTITY
- Dehydration or BAGX1day = diagnosis/symptoms context (not a medicine)
- BP, HR, SPO2, Temp on right side = vitals (not medicines)

Now extract EVERY medication line from this prescription:
MEDICINE: [name without T./Tab. prefix] | DOSE: [mg or As prescribed] | FREQ: [pattern like 1-0-1 or Twice daily] | QTY: [X tablets or As directed]

IMPORTANT: Include every single medicine line. Never skip. Make your best guess for unclear writing."""

    image_part = {"mime_type": mime_type, "data": image_base64}
    step1_response = vision_model.generate_content([step1_prompt, image_part])
    raw_med_text = step1_response.text.strip()

    # Log for debugging
    print("[VISION RAW OUTPUT]:", raw_med_text)

    # STEP 2: Convert plain text to clean JSON using text model
    step2_prompt = f"""Convert this medication extraction into clean JSON for a patient portal.

EXTRACTED MEDICATION TEXT:
{raw_med_text}

Convert each MEDICINE line into a JSON object.

Output ONLY raw JSON, no backticks, no markdown, no explanation:
{{"medications": [
  {{"name": "Ofloxacin-CU", "dosage": "200mg", "frequency": "1-0-1", "duration": "6 tablets"}},
  {{"name": "Albrose SP", "dosage": "As prescribed", "frequency": "1-1-1", "duration": "8 tablets"}}
]}}

Strict rules:
- name: medicine name only, NO T. or Tab. prefix, clean readable name
- dosage: mg value if present, else "As prescribed"
- frequency: use pattern like "1-0-1", "1-1-1", "0-0-1", "Twice daily", "As directed"
- duration: quantity like "6 tablets", "10 tablets", or days like "5 days"
- Include EVERY medicine from the input above
- If input has nothing useful, still return empty array: {{"medications": []}}"""

    step2_response = text_model.generate_content(step2_prompt)
    
    try:
        raw = step2_response.text.strip()
        # Strip markdown code blocks if present
        if "```" in raw:
            parts = raw.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    raw = part
                    break
        result = json.loads(raw.strip())
        meds = result.get("medications", [])
        print("[MEDICATIONS EXTRACTED]:", meds)
        return result
    except Exception as e:
        print("[MEDICATION JSON PARSE ERROR]:", e)
        print("[RAW RESPONSE]:", step2_response.text)
        # Last resort: return medications from raw text manually
        return {"medications": []}

# ── JSON PARSER ──────────────────────────────────────────

def safe_parse_gemini(raw):
    raw = raw.strip()
    if "```" in raw:
        parts = raw.split("```")
        for part in parts:
            part = part.strip()
            if part.startswith("json"):
                part = part[4:].strip()
            if part.startswith("{"):
                raw = part
                break
    raw = raw.strip()
    parsed = json.loads(raw)

    def to_string(val):
        if isinstance(val, str):
            return val
        elif isinstance(val, dict):
            lines = []
            for k, v in val.items():
                if isinstance(v, list):
                    lines.append(f"• {k.replace('_',' ').title()}:")
                    for item in v:
                        if isinstance(item, dict):
                            lines.append("  - " + ", ".join([f"{ik}: {iv}" for ik, iv in item.items()]))
                        else:
                            lines.append(f"  - {item}")
                else:
                    lines.append(f"• {k.replace('_',' ').title()}: {v}")
            return "\n".join(lines)
        elif isinstance(val, list):
            return "\n".join([f"• {str(i)}" for i in val])
        return str(val)

    return {
        "clinical_findings": to_string(parsed.get("clinical_findings", "")),
        "patient_summary": to_string(parsed.get("patient_summary", ""))
    }

# ── MULTI-AGENT ORCHESTRATION ────────────────────────────

def agent_a_clinical_examiner(report_text):
    """Agent A: Extracts and flags abnormal clinical values."""
    prompt = f"""You are Agent A — Clinical Examiner. Extract and flag abnormal lab values only.
List each abnormal value: "Parameter: Value (Normal: X-Y) — SEVERITY"
Severity: CRITICAL/HIGH/MODERATE/LOW. Max 80 words. Plain text only.

If this is a prescription with no lab values, write:
"No lab values found. Prescription document — medications listed for Agent B review."

Patient Data:
{report_text}"""
    response = text_model.generate_content(prompt)
    return response.text.strip()

def agent_b_safety_officer(report_text, agent_a_output):
    """Agent B: Checks drug interactions and calculates risk score."""
    prompt = f"""You are Agent B — Safety Officer. Check drug interactions and calculate risk score.

Agent A findings:
{agent_a_output}

Patient Data:
{report_text}

For EACH medication pair write: "DrugA + DrugB: [interaction] — Severity: LOW/MODERATE/HIGH"
If no meds: write "No medications listed."
Then write ONE risk score: "Risk Score: X% [type] based on [reason]"
Max 80 words. Plain text only."""
    response = text_model.generate_content(prompt)
    return response.text.strip()

def agent_c_communicator(agent_a_output, agent_b_output, language="English"):
    """Agent C: Creates the final dual-output structured report."""
    lang_map = {
        "Tamil":     "Write the patient_summary value in Tamil script (தமிழ்). Keep clinical_findings in English.",
        "Hindi":     "Write the patient_summary value in Hindi (हिंदी). Keep clinical_findings in English.",
        "Telugu":    "Write the patient_summary value in Telugu script (తెలుగు). Keep clinical_findings in English.",
        "Malayalam": "Write the patient_summary value in Malayalam script (മലയാളം). Keep clinical_findings in English.",
        "English":   ""
    }
    lang_instruction = lang_map.get(language, "")

    prompt = f"""You are Agent C — Patient Communicator. Create final structured report from agent findings.

Agent A (Clinical):
{agent_a_output}

Agent B (Safety & Risk):
{agent_b_output}

{lang_instruction}

Return ONLY raw JSON (no backticks, no markdown, no extra text):
{{"clinical_findings": "CLINICAL SNAPSHOT:\\n• Key Findings: [abnormal values from Agent A, or 'Prescription document — see medications list']\\n• Risk Level: [Low/Moderate/High] — [reason]\\n• Risk Score: [from Agent B]\\n• Drug Interactions: [each pair from Agent B on separate line]\\n• Clinical Considerations:\\n  - [action 1]\\n  - [action 2]\\n  - [action 3]","patient_summary": "PATIENT SUMMARY:\\n[3-4 warm clear sentences: what is the problem or what the prescription is for, what values or medications are relevant, why it matters to daily life, what to watch out for]\\n\\nWhat you should do:\\n• [specific tip 1]\\n• [specific tip 2]\\n• [specific tip 3]"}}"""
    response = text_model.generate_content(prompt)
    return safe_parse_gemini(response.text)

def agent_prescription_extractor(report_text):
    """Agent D: Extracts structured medication list from prescription or report."""
    prompt = f"""You are a Medical Prescription Digitizer.
From the text below, extract ONLY the medications prescribed.

Return ONLY raw JSON — no backticks, no markdown, no extra text:
{{"medications": [
    {{"name": "Paracetamol", "dosage": "500mg", "frequency": "1-0-1", "duration": "5 days"}},
    {{"name": "Amoxicillin", "dosage": "250mg", "frequency": "1-1-1", "duration": "7 days"}}
]}}

Rules:
- frequency format: use "1-0-1" style (morning-afternoon-night) if possible, else plain text like "twice daily"
- If duration not mentioned, write "As directed"
- If no medications found, return: {{"medications": []}}
- Do NOT include vitamins or supplements unless explicitly prescribed

Document:
{report_text}"""
    response = text_model.generate_content(prompt)
    try:
        raw = response.text.strip()
        if "```" in raw:
            parts = raw.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    raw = part
                    break
        return json.loads(raw.strip())
    except:
        return {"medications": []}

def extract_medications_from_image(image_base64, mime_type="image/jpeg"):
    """Directly extract structured medication JSON from prescription image using Vision model."""
    prompt = """You are an expert Indian medical prescription digitizer.
Look at this handwritten prescription image carefully.

Indian prescriptions typically list medications like:
- T. Ofloxacin 200mg  (6) or 10 tabs
- T. Albrose SP  1-1-1  (8) or 10 tabs
- T. Breezy  0-0-1  (5)
- T. Chypen-D 40mg  (10) or 15/P

T. = Tablet, numbers in circles or brackets = quantity
Frequency: 1-0-1 means morning-afternoon-night

Return ONLY this raw JSON, no backticks, no explanation:
{"medications": [
  {"name": "medication name", "dosage": "dose like 200mg", "frequency": "1-0-1 or as written", "duration": "5 days or 10 tablets"},
  {"name": "medication name", "dosage": "dose", "frequency": "frequency", "duration": "duration"}
]}

Rules:
- Include EVERY medication line you can see
- Make your BEST GUESS for unclear handwriting using medical context
- If dosage not visible write "As prescribed"
- If frequency not clear write "As directed"
- NEVER return empty medications array if you can see any medication lines"""
    image_part = {"mime_type": mime_type, "data": image_base64}
    response = vision_model.generate_content([prompt, image_part])
    try:
        raw = response.text.strip()
        if "```" in raw:
            parts = raw.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    raw = part
                    break
        return json.loads(raw.strip())
    except:
        return {"medications": []}

def run_multi_agent(report_text, language="English"):
    """Runs all agents and returns combined result."""
    agent_a = agent_a_clinical_examiner(report_text)
    agent_b = agent_b_safety_officer(report_text, agent_a)
    result  = agent_c_communicator(agent_a, agent_b, language)
    return result

# ── PATIENT ROUTES ───────────────────────────────────────

@app.route("/api/patients", methods=["GET"])
def get_patients():
    search = request.args.get("search", "").strip()
    conn = get_db()
    if search:
        rows = conn.execute(
            "SELECT * FROM patients WHERE id LIKE ? OR name LIKE ?",
            (f"%{search}%", f"%{search}%")).fetchall()
    else:
        rows = conn.execute("SELECT * FROM patients").fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

@app.route("/api/patients/<patient_id>", methods=["GET"])
def get_patient(patient_id):
    conn = get_db()
    patient = conn.execute("SELECT * FROM patients WHERE id=?", (patient_id,)).fetchone()
    summaries = conn.execute(
        "SELECT * FROM summaries WHERE patient_id=? ORDER BY created_at DESC",
        (patient_id,)).fetchall()
    conn.close()
    if not patient:
        return jsonify({"error": "Patient not found"}), 404

    summaries_list = []
    for s in summaries:
        s_dict = dict(s)
        # Parse medications JSON string back to list for frontend
        try:
            s_dict["medications"] = json.loads(s_dict.get("medications") or "[]")
        except:
            s_dict["medications"] = []
        summaries_list.append(s_dict)

    return jsonify({"patient": dict(patient), "summaries": summaries_list})

@app.route("/api/patients", methods=["POST"])
def create_patient():
    data = request.json
    conn = get_db()
    count = conn.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
    new_id = f"PT-{str(count + 1).zfill(3)}"
    conn.execute("INSERT INTO patients VALUES (?,?,?,?,?,?)",
        (new_id, data["name"], data["age"], data["gender"],
         data["mobile"], datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "patient_id": new_id})

@app.route("/api/patients/<patient_id>/vitals", methods=["GET"])
def get_vitals_history(patient_id):
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM vitals_history WHERE patient_id=? ORDER BY recorded_at ASC",
        (patient_id,)).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

# ── AI ANALYSIS ──────────────────────────────────────────

@app.route("/api/analyze", methods=["POST"])
def analyze():
    data          = request.json
    patient_id    = data.get("patient_id")
    report_text   = data.get("report_text", "")
    pdf_base64    = data.get("pdf_base64", "")
    image_base64  = data.get("image_base64", "")
    image_mime    = data.get("image_mime", "image/jpeg")
    filename      = data.get("filename", "")
    language      = data.get("language", "English")

    direct_image_medications = []

    # IMAGE (handwritten prescription or scanned report) → Gemini Vision
    if image_base64:
        try:
            # Step 1: Extract full text for clinical summary
            report_text = analyze_image_gemini(image_base64, image_mime)
            # Step 2: Extract medications directly from image (Vision sees image — more accurate for handwriting)
            direct_med_result = extract_medications_from_image(image_base64, image_mime)
            direct_image_medications = direct_med_result.get("medications", [])
        except Exception as e:
            report_text = f"[Image analysis failed: {str(e)}]"

    # PDF (digital report) → PyPDF2 text extraction
    elif pdf_base64:
        extracted = extract_pdf_text(pdf_base64)
        report_text = extracted if extracted else f"[PDF: {filename}. Partial: {report_text}]"

    if not report_text.strip():
        return jsonify({"error": "No report content found"}), 400

    # Run clinical multi-agent analysis
    try:
        result = run_multi_agent(report_text, language)
    except Exception as e:
        result = {
            "clinical_findings": f"Analysis error: {str(e)}",
            "patient_summary": "We were unable to process this report. Please consult your doctor."
        }

    # For images: use direct Vision extraction (more reliable for handwriting)
    # For PDFs: use text-based agent extraction
    if direct_image_medications:
        medications = direct_image_medications
    else:
        try:
            med_result = agent_prescription_extractor(report_text)
            medications = med_result.get("medications", [])
        except:
            medications = []

    medications_json = json.dumps(medications)

    # Save to database (unapproved draft)
    conn = get_db()
    conn.execute(
        "INSERT INTO summaries (patient_id, clinical_findings, patient_summary, medications, approved, created_at) VALUES (?,?,?,?,0,?)",
        (patient_id, result["clinical_findings"], result["patient_summary"],
         medications_json, datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
    conn.commit()
    summary_id = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    conn.close()

    return jsonify({
        "summary_id":        summary_id,
        "clinical_findings": result["clinical_findings"],
        "patient_summary":   result["patient_summary"],
        "medications":       medications
    })

@app.route("/api/approve/<int:summary_id>", methods=["POST"])
def approve_summary(summary_id):
    data = request.json or {}
    edited_summary = data.get("edited_summary")
    edited_medications = data.get("medications")  # doctor can edit medication list too

    conn = get_db()

    if edited_summary and edited_medications is not None:
        conn.execute(
            "UPDATE summaries SET approved=1, patient_summary=?, medications=? WHERE id=?",
            (edited_summary, json.dumps(edited_medications), summary_id))
    elif edited_summary:
        conn.execute(
            "UPDATE summaries SET approved=1, patient_summary=? WHERE id=?",
            (edited_summary, summary_id))
    elif edited_medications is not None:
        conn.execute(
            "UPDATE summaries SET approved=1, medications=? WHERE id=?",
            (json.dumps(edited_medications), summary_id))
    else:
        conn.execute("UPDATE summaries SET approved=1 WHERE id=?", (summary_id,))

    conn.commit()
    summary = conn.execute("SELECT * FROM summaries WHERE id=?", (summary_id,)).fetchone()
    patient = conn.execute("SELECT * FROM patients WHERE id=?", (summary["patient_id"],)).fetchone()
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Summary approved and sent to {patient['name']}'s portal."
    })

# ── PATIENT CHATBOT (SafeGuard) ───────────────────────────

@app.route("/api/patient/chat", methods=["POST"])
def patient_chat():
    """Restricted chatbot — ONLY answers based on doctor-approved summary."""
    data             = request.json
    user_message     = data.get("message", "").strip()
    approved_summary = data.get("approved_summary", "").strip()
    patient_name     = data.get("patient_name", "Patient")
    chat_history     = data.get("history", [])

    if not approved_summary:
        return jsonify({"reply": "Your medical summary is not available yet. Please wait for your doctor to send it."})

    history_text = ""
    for h in chat_history[-4:]:
        history_text += f"{h['role'].upper()}: {h['text']}\n"

    prompt = f"""You are ClinervaAI SafeGuard — a restricted patient assistant for {patient_name}.

YOUR STRICT RULES:
1. You can ONLY answer using information from the APPROVED SUMMARY below
2. If asked anything NOT covered in the summary → say exactly: "I can't answer that based on your summary. Please ask your doctor directly."
3. NEVER give new medical advice or diagnoses
4. Be warm, supportive, and use simple language
5. Keep replies under 60 words
6. For greetings like "hello", "hi" → respond warmly and ask how you can help with their summary
7. If patient seems worried → reassure them and suggest contacting their doctor

APPROVED SUMMARY:
{approved_summary}

CONVERSATION HISTORY:
{history_text}

PATIENT SAYS: {user_message}

YOUR REPLY (warm, simple, under 60 words):"""

    try:
        response = text_model.generate_content(prompt)
        reply = response.text.strip()
        for prefix in ["MY REPLY:", "REPLY:", "SafeGuard:", "ClinervaAI:"]:
            if reply.startswith(prefix):
                reply = reply[len(prefix):].strip()
    except Exception as e:
        reply = "I'm having a technical issue. Please contact your doctor directly for any medical questions."

    return jsonify({"reply": reply})

# ── EHR SIMULATION ───────────────────────────────────────

EHR_MOCK_DATA = {
    "EHR-101": {
        "id": "EHR-101", "name": "Deepa Nair", "age": 52, "gender": "Female",
        "diagnosis": "Type 2 Diabetes, Hypertension",
        "medications": ["Metformin 500mg", "Amlodipine 5mg", "Aspirin 75mg"],
        "vitals": {"bp": "148/92", "sugar": "210 mg/dL", "weight": "78kg", "temp": "98.6F"},
        "lab_results": {"HbA1c": "8.4%", "Creatinine": "1.1 mg/dL", "LDL": "145 mg/dL", "HDL": "38 mg/dL"}
    },
    "EHR-102": {
        "id": "EHR-102", "name": "Suresh Babu", "age": 38, "gender": "Male",
        "diagnosis": "Acute Bronchitis",
        "medications": ["Azithromycin 500mg", "Salbutamol inhaler", "Prednisolone 10mg"],
        "vitals": {"bp": "120/80", "spo2": "94%", "weight": "72kg", "temp": "101.2F"},
        "lab_results": {"WBC": "12,400/uL (elevated)", "CRP": "18 mg/L (elevated)", "Chest X-Ray": "Mild infiltrates in right lower lobe"}
    },
    "EHR-103": {
        "id": "EHR-103", "name": "Kavitha Reddy", "age": 29, "gender": "Female",
        "diagnosis": "Iron Deficiency Anemia",
        "medications": ["Ferrous Sulfate 325mg", "Folic Acid 5mg", "Vitamin C 500mg"],
        "vitals": {"bp": "110/70", "weight": "55kg", "temp": "98.2F"},
        "lab_results": {"Hemoglobin": "8.2 g/dL (low)", "Serum Ferritin": "6 ng/mL (low)", "MCV": "72 fL (low)", "TIBC": "420 ug/dL (high)"}
    }
}

@app.route("/api/ehr/patients", methods=["GET"])
def get_ehr_patients():
    search = request.args.get("search", "").strip().lower()
    patients = [{"id": k, "name": v["name"], "age": v["age"], "diagnosis": v["diagnosis"]}
                for k, v in EHR_MOCK_DATA.items()]
    if search:
        patients = [p for p in patients if
                    search in p["id"].lower() or
                    search in p["name"].lower() or
                    search in p["diagnosis"].lower()]
    return jsonify(patients)

@app.route("/api/ehr/patient/<ehr_id>", methods=["GET"])
def get_ehr_patient(ehr_id):
    patient = EHR_MOCK_DATA.get(ehr_id)
    if not patient:
        return jsonify({"error": "Patient not found in EHR"}), 404
    return jsonify(patient)

@app.route("/api/ehr/analyze/<ehr_id>", methods=["POST"])
def ehr_analyze(ehr_id):
    patient = EHR_MOCK_DATA.get(ehr_id)
    if not patient:
        return jsonify({"error": "Patient not found"}), 404

    data     = request.json or {}
    language = data.get("language", "English")

    report_text = f"""Patient: {patient['name']}, Age: {patient['age']}, Gender: {patient['gender']}
Diagnosis: {patient['diagnosis']}
Current Medications: {', '.join(patient['medications'])}
Vitals: {json.dumps(patient['vitals'])}
Lab Results: {json.dumps(patient['lab_results'])}"""

    try:
        result = run_multi_agent(report_text, language)
        med_result = agent_prescription_extractor(report_text)
        medications = med_result.get("medications", [])
    except Exception as e:
        result = {
            "clinical_findings": f"EHR Analysis error: {str(e)}",
            "patient_summary": "Unable to process automatically."
        }
        medications = []

    return jsonify({
        "patient":           patient,
        "clinical_findings": result["clinical_findings"],
        "patient_summary":   result["patient_summary"],
        "medications":       medications,
        "ehr_id":            ehr_id
    })

@app.route("/api/ehr/approve/<ehr_id>", methods=["POST"])
def ehr_approve(ehr_id):
    data = request.json or {}
    medications = data.get("medications", [])
    conn = get_db()
    conn.execute(
        "INSERT INTO summaries (patient_id, clinical_findings, patient_summary, medications, approved, created_at) VALUES (?,?,?,?,1,?)",
        (ehr_id, data.get("clinical_findings", ""), data.get("edited_summary", ""),
         json.dumps(medications), datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
    conn.commit()
    conn.close()
    return jsonify({
        "success": True,
        "message": f"Summary approved and sent to EHR record {ehr_id} and patient portal.",
        "simulated_ehr_response": {"status": "200 OK", "record_updated": True, "notification_sent": True}
    })

@app.route("/api/ehr/send-summary/<ehr_id>", methods=["POST"])
def ehr_send_summary(ehr_id):
    data = request.json
    medications = data.get("medications", [])
    conn = get_db()
    conn.execute(
        "INSERT INTO summaries (patient_id, clinical_findings, patient_summary, medications, approved, created_at) VALUES (?,?,?,?,1,?)",
        (ehr_id, data.get("clinical_findings", ""), data.get("patient_summary", ""),
         json.dumps(medications), datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
    conn.commit()
    conn.close()
    return jsonify({
        "success": True,
        "message": f"Summary added to EHR record {ehr_id} and sent to patient portal.",
        "simulated_ehr_response": {"status": "200 OK", "record_updated": True, "notification_sent": True}
    })

# ── PATIENT PORTAL ───────────────────────────────────────

@app.route("/api/patient-portal/login", methods=["POST"])
def patient_login():
    mobile = request.json.get("mobile", "").strip()
    conn   = get_db()
    patient = conn.execute("SELECT * FROM patients WHERE mobile=?", (mobile,)).fetchone()
    if not patient:
        conn.close()
        return jsonify({"error": "No account found with this mobile number."}), 404

    summaries = conn.execute(
        "SELECT * FROM summaries WHERE patient_id=? AND approved=1 ORDER BY created_at DESC",
        (patient["id"],)).fetchall()
    vitals = conn.execute(
        "SELECT * FROM vitals_history WHERE patient_id=? ORDER BY recorded_at ASC",
        (patient["id"],)).fetchall()
    conn.close()

    summaries_list = []
    for s in summaries:
        s_dict = dict(s)
        try:
            s_dict["medications"] = json.loads(s_dict.get("medications") or "[]")
        except:
            s_dict["medications"] = []
        summaries_list.append(s_dict)

    return jsonify({
        "patient":         dict(patient),
        "summaries":       summaries_list,
        "vitals_history":  [dict(v) for v in vitals]
    })

@app.route("/api/patient-portal/login-ehr", methods=["POST"])
def patient_login_ehr():
    ehr_id  = request.json.get("ehr_id", "").strip().upper()
    patient = EHR_MOCK_DATA.get(ehr_id)
    if not patient:
        return jsonify({"error": "No EHR record found."}), 404

    conn = get_db()
    summaries = conn.execute(
        "SELECT * FROM summaries WHERE patient_id=? AND approved=1 ORDER BY created_at DESC",
        (ehr_id,)).fetchall()
    conn.close()

    summaries_list = []
    for s in summaries:
        s_dict = dict(s)
        try:
            s_dict["medications"] = json.loads(s_dict.get("medications") or "[]")
        except:
            s_dict["medications"] = []
        summaries_list.append(s_dict)

    return jsonify({
        "patient":        {"id": patient["id"], "name": patient["name"],
                           "age": patient["age"], "gender": patient["gender"],
                           "mobile": "EHR Patient"},
        "summaries":      summaries_list,
        "vitals_history": []
    })

# ── RUN ──────────────────────────────────────────────────

if __name__ == "__main__":
    app.run(debug=True, port=5000)
