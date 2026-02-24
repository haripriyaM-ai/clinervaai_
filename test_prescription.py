"""
Test script for prescription OCR
"""

import requests
import base64
import json

API_URL = "http://localhost:5000"

def test_prescription_ocr(image_path):
    """Test prescription extraction with a local image file."""
    
    # Read and encode image
    with open(image_path, 'rb') as f:
        image_base64 = base64.b64encode(f.read()).decode()
    
    # Add data URL prefix (as frontend would send)
    data_url = f"data:image/jpeg;base64,{image_base64}"
    
    # Call API
    response = requests.post(
        f"{API_URL}/api/extract-prescription",
        json={"image_base64": data_url}
    )
    
    # Print results
    print("=" * 60)
    print("PRESCRIPTION EXTRACTION RESULTS:")
    print("=" * 60)
    
    if response.status_code == 200:
        result = response.json()
        
        if result.get("success"):
            print(f"\n✅ SUCCESS (Confidence: {result.get('confidence', 'unknown')})")
            
            if result.get("doctor_name"):
                print(f"Doctor: {result['doctor_name']}")
            if result.get("patient_name"):
                print(f"Patient: {result['patient_name']}")
            if result.get("date"):
                print(f"Date: {result['date']}")
            
            print(f"\n📋 MEDICATIONS FOUND ({len(result.get('medications', []))}):")
            for i, med in enumerate(result.get("medications", []), 1):
                print(f"\n{i}. {med.get('name', 'Unknown')}")
                print(f"   Dosage: {med.get('dosage', 'Not specified')}")
                print(f"   Frequency: {med.get('frequency', 'Not specified')}")
                if med.get('duration'):
                    print(f"   Duration: {med['duration']}")
                if med.get('instructions'):
                    print(f"   Instructions: {med['instructions']}")
            
            if result.get("notes"):
                print(f"\n💡 Notes: {result['notes']}")
        
        else:
            print(f"\n❌ FAILED: {result.get('error', 'Unknown error')}")
            if result.get('medications'):
                print(f"\nPartial extraction ({len(result['medications'])} medications):")
                for med in result['medications']:
                    print(f"  - {med.get('name')}")
    
    else:
        print(f"\n❌ API ERROR ({response.status_code})")
        print(response.text)
    
    print("\n" + "=" * 60)
    
    return response.json() if response.status_code == 200 else None


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python test_prescription.py <image_path>")
        print("Example: python test_prescription.py sample_prescription.jpg")
        sys.exit(1)
    
    image_path = sys.argv[1]
    test_prescription_ocr(image_path)
