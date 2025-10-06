import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../store/AppContext';
import UploadDropzone from '../components/UploadDropzone';
import MedicineCard from '../components/MedicineCard';
import { useToast } from '../components/Toast';
import { ocrImage, ocrPdf } from '../utils/ocr';
import { parseMedicines } from '../utils/parser';
import { searchMedicineByName } from '../services/medicineApi';
import { v4 as uuidv4 } from 'uuid';

function Scan() {
  const navigate = useNavigate();
  const { addMedicine } = useAppContext();
  const { showToast, ToastContainer } = useToast();
  
  const [file, setFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrText, setOcrText] = useState('');
  const [showOcrText, setShowOcrText] = useState(false);
  const [medicines, setMedicines] = useState([]);
  const [acceptedMedicines, setAcceptedMedicines] = useState({});
  const [medicineDetails, setMedicineDetails] = useState({});
  
  // Initialize accepted state for all medicines
  useEffect(() => {
    const initialAcceptedState = {};
    medicines.forEach(med => {
      initialAcceptedState[med.id] = true;
    });
    setAcceptedMedicines(initialAcceptedState);
  }, [medicines]);
  
  const handleFileSelect = (selectedFile) => {
    setFile(selectedFile);
    // Reset states when a new file is selected
    setOcrText('');
    setShowOcrText(false);
    setMedicines([]);
    setMedicineDetails({});
  };
  
  const handleStartOcr = async (file) => {
    try {
      setIsProcessing(true);
      
      // Determine if it's an image or PDF and process accordingly
      let result;
      if (file.type.includes('image')) {
        result = await ocrImage(file);
      } else if (file.type === 'application/pdf') {
        result = await ocrPdf(file);
      } else {
        throw new Error('Unsupported file type');
      }
      
      setOcrText(result.text);
      setShowOcrText(true);
      
      // Parse medicines from OCR text
      const parsedMedicines = parseMedicines(result.text);
      setMedicines(parsedMedicines);
      
      if (parsedMedicines.length === 0) {
        showToast('No medicines detected. Try editing the OCR text or add manually.', 'error');
      } else {
        showToast(`Found ${parsedMedicines.length} potential medicines`, 'success');
        
        // Automatically fetch medicine info for each detected medicine
        await fetchMedicineInfoForAll(parsedMedicines);
      }
    } catch (error) {
      console.error('OCR processing error:', error);
      showToast('Could not extract text, please upload a clearer image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Fetch medicine information for all detected medicines
  const fetchMedicineInfoForAll = async (medicinesList) => {
    showToast('Fetching medicine information...', 'info');
    
    const detailsPromises = medicinesList.map(async (med) => {
      try {
        // Only fetch if we have a name
        if (med.name && med.name.trim()) {
          const info = await searchMedicineByName(med.name);
          
          // Handle string responses (usually error messages)
          if (typeof info === 'string') {
            return { id: med.id, details: null, error: info };
          }
          
          return { id: med.id, details: info, error: null };
        }
        return { id: med.id, details: null, error: null };
      } catch (error) {
        console.error(`Error fetching info for ${med.name}:`, error);
        return { id: med.id, details: null, error: 'Could not fetch medicine information' };
      }
    });
    
    const results = await Promise.all(detailsPromises);
    
    // Update medicine details with the fetched information
    const newDetails = {};
    results.forEach(result => {
      if (result.details) {
        newDetails[result.id] = result.details;
      }
    });
    
    setMedicineDetails(newDetails);
  };
  
  const handleOcrTextChange = (e) => {
    const newText = e.target.value;
    setOcrText(newText);
  };
  
  const handleReparse = async () => {
    const parsedMedicines = parseMedicines(ocrText);
    setMedicines(parsedMedicines);
    
    if (parsedMedicines.length === 0) {
      showToast('No medicines detected in the edited text. Try adding manually.', 'error');
    } else {
      showToast(`Found ${parsedMedicines.length} potential medicines`, 'success');
      
      // Automatically fetch medicine info for reparsed medicines
      await fetchMedicineInfoForAll(parsedMedicines);
    }
  };
  
  const handleMedicineUpdate = (updatedMedicine) => {
    setMedicines(prevMedicines => 
      prevMedicines.map(med => 
        med.id === updatedMedicine.id ? updatedMedicine : med
      )
    );
  };
  
  const handleAcceptToggle = (id, isAccepted) => {
    setAcceptedMedicines(prev => ({
      ...prev,
      [id]: isAccepted
    }));
  };
  
  const handleFetchInfo = async (medicineId, medicineInfo) => {
    // Update the medicine details state with the fetched information
    setMedicineDetails(prevDetails => ({
      ...prevDetails,
      [medicineId]: medicineInfo
    }));
  };
  
  const handleSaveToMedicines = () => {
    // Filter only accepted medicines
    const acceptedMeds = medicines.filter(med => acceptedMedicines[med.id]);
    
    if (acceptedMeds.length === 0) {
      showToast('No medicines selected to save', 'error');
      return;
    }
    
    // Add each accepted medicine to the global state
    acceptedMeds.forEach(med => {
      const details = medicineDetails[med.id] || null;
      
      // Generate a truly unique ID for each medicine
      // This ensures no duplicate keys when rendering in Dashboard
      const uniqueId = `medicine-${Date.now().toString()}-${uuidv4()}`;
      
      addMedicine({
        ...med,
        id: uniqueId, // Override the ID with our new unique one
        details
      });
    });
    
    showToast(`Saved ${acceptedMeds.length} medicines to your dashboard`, 'success');
    
    // Navigate to dashboard after short delay
    setTimeout(() => {
      navigate('/dashboard');
    }, 1500);
  };
  
  return (
    <div className="page">
      <h1>Scan Prescription</h1>
      
      {/* Upload Section */}
      <section>
        <h2>Upload Prescription</h2>
        <UploadDropzone 
          onFileSelect={handleFileSelect} 
          onStartProcessing={handleStartOcr}
          isProcessing={isProcessing}
          selectedFile={file}
        />
      </section>
      
      {/* OCR Results */}
      {showOcrText && (
        <section className="ocr-results-section">
          <h2>OCR Results</h2>
          <p>Review and edit the extracted text if needed</p>
          
          <textarea
            value={ocrText}
            onChange={handleOcrTextChange}
            className="ocr-textarea"
            rows={8}
            placeholder="OCR text will appear here..."
          />
          
          <button 
            onClick={handleReparse}
            className="button"
            disabled={!ocrText.trim()}
          >
            Re-parse Medicines
          </button>
        </section>
      )}
      
      {/* Detected Medicines */}
      {medicines.length > 0 && (
        <section className="medicines-section">
          <h2>Detected Medicines</h2>
          <p>Verify medicine details, fetch information, and select medicines to save</p>
          
          <div className="medicine-list">
            {medicines.map(medicine => (
              <MedicineCard
                key={medicine.id}
                medicine={medicine}
                onUpdate={handleMedicineUpdate}
                onAcceptToggle={handleAcceptToggle}
                onFetchInfo={handleFetchInfo}
                isAccepted={acceptedMedicines[medicine.id] || false}
                details={medicineDetails[medicine.id] || null}
              />
            ))}
          </div>
          
          <button 
            onClick={handleSaveToMedicines}
            className="button save-button"
            style={{ marginTop: '20px' }}
            disabled={medicines.filter(med => acceptedMedicines[med.id]).length === 0}
          >
            Save to My Medicines
          </button>
        </section>
      )}
      
      <ToastContainer />
    </div>
  );
}

export default Scan;