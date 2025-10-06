import { useState, useEffect } from 'react';
import { searchMedicineByName } from '../services/medicineApi';
import { generateSimplifiedExplanation } from '../services/aiService';
import useAuthContext from '../hooks/useAuthContext';

// Icons for medicine details sections
const Icons = {
  name: '💊',
  purpose: '📌',
  howToUse: '💧',
  dosage: '⚖️',
  sideEffects: '⚠️',
  whenNotToUse: '🚫',
  precautions: '🔒'
};

function MedicineCard({ medicine, onUpdate, onAcceptToggle, onFetchInfo, details = null, isAccepted: initialIsAccepted }) {
  const { isAuthenticated, checkMedicineSafety } = useAuthContext();
  const [isAccepted, setIsAccepted] = useState(true);
  const [name, setName] = useState(medicine.name);
  const [dose, setDose] = useState(medicine.dose);
  const [timesText, setTimesText] = useState(medicine.times?.join(', ') || '');
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [safetyInfo, setSafetyInfo] = useState({ safe: true, warnings: [] });
  
  // Initialize from props
  useEffect(() => {
    setIsAccepted(initialIsAccepted !== undefined ? initialIsAccepted : (medicine.isAccepted !== undefined ? medicine.isAccepted : true));
    setName(medicine.name || '');
    setDose(medicine.dose || '');
    setTimesText(medicine.times?.join(', ') || '');
    
    // Check medicine safety based on user's medical history
    if (isAuthenticated && medicine.details && typeof checkMedicineSafety === 'function') {
      try {
        const safety = checkMedicineSafety(medicine.details);
        setSafetyInfo(safety);
      } catch (err) {
        console.error('Error checking medicine safety:', err);
        setSafetyInfo({ safe: true, warnings: [] });
      }
    }
  }, [medicine, initialIsAccepted, isAuthenticated, checkMedicineSafety]);
  
  const handleAcceptToggle = () => {
    const newAcceptedState = !isAccepted;
    setIsAccepted(newAcceptedState);
    if (onAcceptToggle) {
      onAcceptToggle(medicine.id, newAcceptedState);
    }
  };
  
  const handleUpdate = () => {
    // Parse times from comma-separated string
    const times = timesText.split(',').map(time => time.trim()).filter(time => time !== '');
    
    const updatedMedicine = {
      ...medicine,
      name,
      dose,
      times,
      reminderTimes: times // Pass the parsed times for notifications
    };
    onUpdate(updatedMedicine);
  };
  
  const handleShowDetails = async () => {
    // Validate medicine name before fetching
    if (!name.trim()) {
      setError('Please enter a valid medicine name');
      return;
    }
    
    try {
      setIsFetching(true);
      setError(null);
      
      // If details are already provided, use them
      if (details || medicine.details) {
        // Expand the card to show details
        setIsExpanded(!isExpanded);
        setIsFetching(false);
        return;
      }
      
      // Fetch medicine information from API
      const medicineInfo = await searchMedicineByName(name);
      
      // Check if the result is an error message
      if (typeof medicineInfo === 'string' && medicineInfo.startsWith('❌')) {
        setError(medicineInfo);
        return;
      }
      
      // Call the onFetchInfo callback with the information
      if (onFetchInfo) {
        onFetchInfo(medicine.id, medicineInfo);
      }
      
      // Auto-expand details when info is fetched
      setIsExpanded(true);
    } catch (err) {
      console.error('Error fetching medicine info:', err);
      setError(err.message || 'Failed to fetch medicine information. Please try again.');
    } finally {
      setIsFetching(false);
    }
  };
  
  // Removed toggleExpand function as it's now handled by handleShowDetails
  
  return (
    <div className={`medicine-card ${isAccepted ? 'accepted' : 'rejected'}`}>
      <div className="medicine-card-header">
        <div className="medicine-summary">
          <div className="medicine-basic-info">
            <div className="field">
              <label htmlFor={`name-${medicine.id}`}>Name:</label>
              <input
                id={`name-${medicine.id}`}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={handleUpdate}
                className="input"
              />
            </div>
            
            <div className="field">
              <label htmlFor={`dose-${medicine.id}`}>Dose:</label>
              <input
                id={`dose-${medicine.id}`}
                type="text"
                value={dose}
                onChange={(e) => setDose(e.target.value)}
                onBlur={handleUpdate}
                className="input"
              />
            </div>
            
            <div className="field">
            <label htmlFor={`times-${medicine.id}`}>Times:</label>
            <input
              id={`times-${medicine.id}`}
              type="text"
              value={timesText}
              onChange={(e) => setTimesText(e.target.value)}
              onBlur={handleUpdate}
              placeholder="e.g., morning, 2pm, night"
              className="input"
            />
          </div>
        </div>
        
        </div>
        <div className="card-actions">
          <button 
            className={`button toggle-details-button ${isExpanded ? 'expanded' : ''}`}
            onClick={handleShowDetails}
            disabled={isFetching}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Hide details' : 'Show details'}
          >
            {isFetching ? 'Fetching...' : isExpanded ? 'Hide Details' : 'Show Details'}
          </button>
          
          {onAcceptToggle && (
            <button 
              className={`toggle-button ${isAccepted ? 'accepted' : 'rejected'}`}
              onClick={handleAcceptToggle}
              aria-pressed={isAccepted}
              aria-label={isAccepted ? 'Medicine accepted' : 'Medicine rejected'}
            >
              {isAccepted ? 'Accepted' : 'Rejected'}
            </button>
          )}
        </div>
      </div>
      
      {error && <div className="error-message">{error}</div>}
      
      {/* Medicine details section (shown conditionally) */}
      {isExpanded && (medicine.details || details) && (
        <div className="medicine-details">
          {typeof (medicine.details || details) === 'string' ? (
            // Display pre-formatted string from API
            <div className="detail-content">
              <p className="info-message">Basic information only. Please consult your doctor for complete details.</p>
              <div dangerouslySetInnerHTML={{ __html: (medicine.details || details).replace(/\n/g, '<br>') }} />
            </div>
          ) : (
            // Display structured data with icons
            <>
              <p className="info-message">Basic information only. Please consult your doctor for complete details.</p>
              
              <div className="detail-section medicine-title">
                <h3>{Icons.name} {name}</h3>
                
                {/* Display personalized safety warnings if user is authenticated */}
                {isAuthenticated && !safetyInfo.safe && (
                  <div className="safety-warning">
                    <h4>⚠️ Personal Health Warning</h4>
                    <ul>
                      {safetyInfo.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {isAuthenticated && safetyInfo.safe && (
                  <div className="safety-safe">
                    <p>✅ This medicine appears safe based on your medical history</p>
                  </div>
                )}
              </div>
              
              <div className="detail-section">
                <h3>{Icons.purpose} Why it's Prescribed</h3>
                <div className="detail-content">
                  {(medicine.details || details)?.simplifiedPurpose ? (
                    <div dangerouslySetInnerHTML={{ 
                      __html: (medicine.details || details).simplifiedPurpose.replace(/\n/g, '<br>') 
                    }} />
                  ) : (
                    <p>{(medicine.details || details)?.purpose || 'This medication is used to treat specific conditions related to your diagnosis. Please consult your healthcare provider for detailed information.'}</p>
                  )}
                </div>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.howToUse} How to Take</h3>
                <div className="detail-content">
                  {(medicine.details || details)?.simplifiedHowToUse ? (
                    <div dangerouslySetInnerHTML={{ 
                      __html: (medicine.details || details).simplifiedHowToUse.replace(/\n/g, '<br>') 
                    }} />
                  ) : (
                    <p>{(medicine.details || details)?.howToUse || 'Take this medication exactly as prescribed by your doctor. Follow the dosage schedule carefully and complete the full course of treatment even if symptoms improve.'}</p>
                  )}
                </div>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.dosage} Dosage</h3>
                <p>{dose || (medicine.details || details)?.simplifiedDosage || (medicine.details || details)?.dosage || 'Take as directed by your healthcare provider. Dosage is based on your medical condition and response to treatment.'}</p>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.sideEffects} Side Effects</h3>
                <div className="detail-content">
                  {(medicine.details || details)?.simplifiedSideEffects ? (
                    <div dangerouslySetInnerHTML={{ 
                      __html: (medicine.details || details).simplifiedSideEffects.replace(/\n/g, '<br>') 
                    }} />
                  ) : (
                    <p>{(medicine.details || details)?.sideEffects || 'Common side effects may include nausea, dizziness, headache, or drowsiness. Contact your doctor immediately if you experience severe side effects such as allergic reactions, difficulty breathing, or unusual symptoms.'}</p>
                  )}
                </div>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.precautions} Precautions</h3>
                <div className="detail-content">
                  {(medicine.details || details)?.simplifiedPrecautions ? (
                    <div dangerouslySetInnerHTML={{ 
                      __html: (medicine.details || details).simplifiedPrecautions.replace(/\n/g, '<br>') 
                    }} />
                  ) : (
                    <p>{(medicine.details || details)?.precautions || 'Before taking this medication, inform your doctor about your medical history, especially of: allergies, kidney/liver problems, heart conditions, or other ongoing health issues. This medication may cause dizziness or drowsiness; avoid driving or using machinery until you know how it affects you.'}</p>
                  )}
                </div>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.whenNotToUse} When Not to Use</h3>
                <div className="detail-content">
                  {(medicine.details || details)?.simplifiedWhenNotToUse ? (
                    <div dangerouslySetInnerHTML={{ 
                      __html: (medicine.details || details).simplifiedWhenNotToUse.replace(/\n/g, '<br>') 
                    }} />
                  ) : (
                    <p>{(medicine.details || details)?.whenNotToUse || 'Do not use this medication if you have a known allergy to it or similar drugs. Avoid use during pregnancy or breastfeeding without consulting your doctor. Do not combine with alcohol or other medications that may interact negatively.'}</p>
                  )}
                </div>
              </div>
              
              <div className="detail-section">
                <h3>💊 Interactions</h3>
                <div className="detail-content">
                  <p>{(medicine.details || details)?.interactions || 'This medication may interact with other drugs, including over-the-counter medicines and herbal products. Inform your doctor about all medications you currently take to avoid potentially dangerous interactions.'}</p>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default MedicineCard;