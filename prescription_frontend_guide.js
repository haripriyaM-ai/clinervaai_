/**
 * Frontend Integration for Prescription OCR
 * 
 * How to integrate the prescription extraction API in your React/JavaScript frontend
 */

// Example 1: Basic prescription upload and extraction
async function extractPrescription(imageFile) {
    // Convert image to base64
    const reader = new FileReader();
    
    return new Promise((resolve, reject) => {
        reader.onload = async () => {
            const imageBase64 = reader.result; // This includes data:image/jpeg;base64, prefix
            
            try {
                const response = await fetch('http://localhost:5000/api/extract-prescription', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        image_base64: imageBase64
                    })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    console.log('Extraction successful!');
                    console.log('Medications found:', result.medications);
                    resolve(result);
                } else {
                    console.error('Extraction failed:', result.error);
                    reject(result);
                }
            } catch (error) {
                console.error('API error:', error);
                reject(error);
            }
        };
        
        reader.onerror = reject;
        reader.readAsDataURL(imageFile);
    });
}

// Example 2: React component for prescription upload
function PrescriptionUploader() {
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    
    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
            setError('Please upload an image file (JPG, PNG, WEBP)');
            return;
        }
        
        setUploading(true);
        setError(null);
        
        try {
            const result = await extractPrescription(file);
            setResult(result);
            
            // Display medications to user
            if (result.medications && result.medications.length > 0) {
                console.log('Extracted medications:', result.medications);
                // Update your UI to show medications
            } else {
                setError('Could not read prescription clearly. Please try a clearer photo.');
            }
            
        } catch (err) {
            setError(err.error || 'Failed to extract prescription. Please try again.');
        } finally {
            setUploading(false);
        }
    };
    
    return (
        <div className="prescription-uploader">
            <h3>📋 Upload Your Prescription</h3>
            <p>Got a handwritten prescription? Upload a photo — we'll extract your medications automatically.</p>
            
            <input 
                type="file" 
                accept="image/*"
                onChange={handleFileUpload}
                disabled={uploading}
            />
            
            {uploading && <p>🔍 Reading prescription...</p>}
            
            {error && (
                <div className="error-message">
                    ❌ {error}
                </div>
            )}
            
            {result && result.success && (
                <div className="extraction-result">
                    <h4>✅ Extracted Medications ({result.medications.length})</h4>
                    
                    {result.confidence && (
                        <p className="confidence">
                            Confidence: {result.confidence}
                        </p>
                    )}
                    
                    <div className="medications-list">
                        {result.medications.map((med, index) => (
                            <div key={index} className="medication-card">
                                <h5>{med.name}</h5>
                                <p>Dosage: {med.dosage}</p>
                                <p>Frequency: {med.frequency}</p>
                                {med.duration && <p>Duration: {med.duration}</p>}
                                {med.instructions && <p>Instructions: {med.instructions}</p>}
                            </div>
                        ))}
                    </div>
                    
                    {result.notes && (
                        <div className="notes">
                            💡 <strong>Notes:</strong> {result.notes}
                        </div>
                    )}
                    
                    {result.confidence === 'low' && (
                        <div className="warning">
                            ⚠️ Some parts were unclear. Please verify with your doctor.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// Example 3: Tips for better extraction accuracy
const PRESCRIPTION_TIPS = {
    imageQuality: [
        "📸 Take photo in good lighting",
        "🔍 Ensure text is in focus",
        "📏 Capture entire prescription (don't crop too tight)",
        "🔆 Avoid shadows or glare",
        "📱 Hold phone steady (not blurry)"
    ],
    
    troubleshooting: {
        "couldn't read": "Try taking photo again with better lighting",
        "low confidence": "Photo may be blurry - retake in better light",
        "no medications found": "Ensure prescription is fully visible in frame",
        "partial extraction": "Some text unclear - verify with doctor"
    }
};

// Example 4: Handling different confidence levels
function handleExtractionResult(result) {
    switch(result.confidence) {
        case 'high':
            // All medications extracted clearly
            return {
                message: "✅ Prescription read successfully!",
                action: "proceed"
            };
        
        case 'medium':
            // Some uncertainty, ask user to verify
            return {
                message: "⚠️ Please verify these medications with your prescription",
                action: "verify"
            };
        
        case 'low':
            // Low confidence, manual entry recommended
            return {
                message: "❌ Could not read clearly. Please enter medications manually or retake photo.",
                action: "retry_or_manual"
            };
        
        default:
            return {
                message: "Unable to process. Please try again.",
                action: "retry"
            };
    }
}

// Example 5: Integration with drug interaction checker
async function checkPrescriptionInteractions(medications) {
    // After extracting medications, check for interactions
    const medicationNames = medications.map(m => m.name);
    
    const response = await fetch('http://localhost:5000/api/check-interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            medications: medicationNames
        })
    });
    
    const interactions = await response.json();
    
    // Show any warnings to user
    if (interactions.length > 0) {
        alert(`⚠️ Found ${interactions.length} potential drug interactions. Please consult your doctor.`);
    }
    
    return interactions;
}

export {
    extractPrescription,
    PrescriptionUploader,
    PRESCRIPTION_TIPS,
    handleExtractionResult,
    checkPrescriptionInteractions
};
