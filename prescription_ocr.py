"""
Prescription OCR Module
Uses Google Gemini Vision API to extract medications from handwritten prescriptions
"""

import google.generativeai as genai
import base64
from PIL import Image
import io
import json

def extract_prescription_from_image(image_base64, api_key):
    """
    Extract medication information from a prescription image using Gemini Vision.
    
    Args:
        image_base64: Base64 encoded image string
        api_key: Google Gemini API key
    
    Returns:
        dict with medications list and schedule
    """
    try:
        # Configure Gemini
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        # Remove data URL prefix if present
        if ',' in image_base64:
            image_base64 = image_base64.split(',')[1]
        
        # Decode base64 to bytes
        image_bytes = base64.b64decode(image_base64)
        image = Image.open(io.BytesIO(image_bytes))
        
        # Create prompt for prescription extraction
        prompt = """You are a medical prescription reader AI. Analyze this prescription image carefully.

Extract ALL medications mentioned, even if handwriting is unclear. For each medication, provide:
1. Medication name (generic or brand name)
2. Dosage (e.g., 500mg, 10mg)
3. Frequency (e.g., twice daily, BD, TDS, once daily, OD)
4. Duration (if mentioned, e.g., 7 days, 1 month)

Return ONLY valid JSON in this exact format:
{
  "medications": [
    {
      "name": "Medication name",
      "dosage": "500mg",
      "frequency": "twice daily",
      "duration": "7 days",
      "timing": "after food"
    }
  ],
  "doctor_name": "Dr. Name if visible",
  "date": "Date if visible",
  "notes": "Any special instructions",
  "confidence": "high/medium/low"
}

If you cannot read certain parts, make your best guess based on common medical prescriptions.
Common Indian medications to look for: Metformin, Paracetamol, Azithromycin, Amoxicillin, Aspirin, Crocin, Dolo, etc.

Return ONLY the JSON, no markdown formatting or extra text."""

        # Generate response with image
        response = model.generate_content([prompt, image])
        raw_text = response.text.strip()
        
        # Clean response
        raw_text = raw_text.replace('```json', '').replace('```', '').strip()
        
        # Parse JSON
        result = json.loads(raw_text)
        
        return {
            "success": True,
            "medications": result.get("medications", []),
            "doctor_name": result.get("doctor_name", ""),
            "date": result.get("date", ""),
            "notes": result.get("notes", ""),
            "confidence": result.get("confidence", "medium"),
            "raw_response": raw_text
        }
        
    except json.JSONDecodeError as e:
        # Fallback: Extract medications from text response
        return {
            "success": False,
            "error": "Could not parse prescription clearly",
            "raw_response": raw_text if 'raw_text' in locals() else "",
            "medications": extract_medications_from_text(raw_text if 'raw_text' in locals() else ""),
            "confidence": "low"
        }
    
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "medications": [],
            "confidence": "none"
        }


def extract_medications_from_text(text):
    """
    Fallback: Extract medication names from unstructured text.
    """
    import re
    
    # Common Indian medication patterns
    medication_patterns = [
        r'\b(Metformin|Paracetamol|Azithromycin|Amoxicillin|Aspirin|Crocin|Dolo|'
        r'Augmentin|Cetrizine|Pantoprazole|Omeprazole|Amlodipine|Atenolol|'
        r'Atorvastatin|Rosuvastatin|Insulin|Glimepiride)\b',
    ]
    
    medications = []
    for pattern in medication_patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)
        for match in matches:
            if match not in [m.get('name', '') for m in medications]:
                medications.append({
                    "name": match,
                    "dosage": "Unknown",
                    "frequency": "As prescribed",
                    "confidence": "low"
                })
    
    return medications


def validate_prescription_result(result):
    """
    Validate and enhance prescription extraction result.
    """
    if not result.get("success"):
        return result
    
    medications = result.get("medications", [])
    
    # Validate each medication
    validated_meds = []
    for med in medications:
        if med.get("name") and med.get("name") != "Unknown":
            validated_meds.append(med)
    
    result["medications"] = validated_meds
    result["medication_count"] = len(validated_meds)
    
    return result


# Example usage for testing
if __name__ == "__main__":
    # Test with a sample image
    GEMINI_API_KEY = "AIzaSyD4kehA7cvs-o8BcPGOh_Jh4CuZtKtMEko"
    
    # You would load your prescription image here
    # with open("sample_prescription.jpg", "rb") as f:
    #     image_base64 = base64.b64encode(f.read()).decode()
    
    # result = extract_prescription_from_image(image_base64, GEMINI_API_KEY)
    # print(json.dumps(result, indent=2))
    
    print("Prescription OCR module ready!")
    print("Usage: extract_prescription_from_image(image_base64, api_key)")
