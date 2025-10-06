import React, { useState, useEffect, useRef } from 'react';
import drugInteractionApi from '../services/drugInteractionApi';
import { useToast } from '../components/Toast';
import '../styles/pages.css';
import '../styles/drug-interaction.css';
import { ErrorBoundary } from 'react-error-boundary';

// Error Fallback component for ErrorBoundary
const ErrorFallback = ({ error, resetErrorBoundary }) => {
  return (
    <div className="error-boundary-fallback">
      <h2>Something went wrong</h2>
      <p>We encountered an error while processing your request.</p>
      <pre>{error.message}</pre>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
};

function DrugInteraction() {
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [medications, setMedications] = useState([]);
  const [interactions, setInteractions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysisPerformed, setAnalysisPerformed] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [networkStatus, setNetworkStatus] = useState(navigator.onLine ? 'online' : 'offline');
  const { showToast } = useToast();
  const suggestionsRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchDebounceRef = useRef(null);
  
  // Fallback medication database (used if API fails)
  const fallbackMedicationDatabase = [
    { id: 1, name: 'Paracetamol', generic: 'acetaminophen', category: 'Analgesic' },
    { id: 2, name: 'Crocin', generic: 'paracetamol', category: 'Analgesic' },
    { id: 3, name: 'Dolo-650', generic: 'paracetamol', category: 'Analgesic' },
    { id: 4, name: 'Combiflam', generic: 'ibuprofen + paracetamol', category: 'NSAID + Analgesic' },
    { id: 5, name: 'Brufen', generic: 'ibuprofen', category: 'NSAID' },
    { id: 6, name: 'Ecosprin', generic: 'aspirin', category: 'NSAID' },
    { id: 7, name: 'Disprin', generic: 'aspirin', category: 'NSAID' },
    { id: 8, name: 'Atorva', generic: 'atorvastatin', category: 'Statin' },
    { id: 9, name: 'Rozucor', generic: 'rosuvastatin', category: 'Statin' },
    { id: 10, name: 'Metformin', generic: 'metformin', category: 'Antidiabetic' },
    { id: 11, name: 'Glycomet', generic: 'metformin', category: 'Antidiabetic' },
    { id: 12, name: 'Amaryl', generic: 'glimepiride', category: 'Antidiabetic' },
    { id: 13, name: 'Telma', generic: 'telmisartan', category: 'Antihypertensive' },
    { id: 14, name: 'Amlong', generic: 'amlodipine', category: 'Antihypertensive' },
    { id: 15, name: 'Stamlo', generic: 'amlodipine', category: 'Antihypertensive' },
    { id: 16, name: 'Aten', generic: 'atenolol', category: 'Beta-blocker' },
    { id: 17, name: 'Ciplar', generic: 'propranolol', category: 'Beta-blocker' },
    { id: 18, name: 'Azithral', generic: 'azithromycin', category: 'Antibiotic' },
    { id: 19, name: 'Augmentin', generic: 'amoxicillin + clavulanic acid', category: 'Antibiotic' },
    { id: 20, name: 'Mox', generic: 'amoxicillin', category: 'Antibiotic' }
  ];

  // Fallback interaction database (used if API fails)
  const fallbackInteractionDatabase = [
    { 
      medications: ['Warfarin', 'Ecosprin', 'Disprin', 'Aspirin'], 
      severity: 'high', 
      status: 'Unsafe',
      description: 'Increased risk of serious bleeding. These medications are both blood thinners and their combination significantly increases bleeding risk.' 
    },
    { 
      medications: ['Atorva', 'Rozucor', 'Fluconazole', 'Itraconazole', 'Ketoconazole'], 
      severity: 'medium', 
      status: 'Use Caution',
      description: 'Azole antifungals may increase statin levels, increasing risk of muscle damage (myopathy) and rhabdomyolysis. Dose adjustment or alternative therapy may be needed.' 
    },
    { 
      medications: ['Paracetamol', 'Crocin', 'Dolo-650', 'Calpol', 'Brufen', 'Ibuprofen'], 
      severity: 'low', 
      status: 'Use Caution',
      description: 'Generally safe to use together when following recommended dosages, but may increase risk of kidney damage with prolonged use. Do not exceed recommended doses.' 
    }
  ];

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => {
      setNetworkStatus('online');
      showToast('You are now online. Full functionality available.', 'success');
    };

    const handleOffline = () => {
      setNetworkStatus('offline');
      showToast('You are offline. Limited functionality available using local database.', 'error');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  // Handle search input changes with debouncing
  useEffect(() => {
    if (searchTerm.length > 1) {
      setIsLoading(true);
      setValidationError('');
      
      // Clear previous timeout
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
      
      // Set new timeout for debouncing
      searchDebounceRef.current = setTimeout(() => {
        try {
          // First try local database for faster response
          const localResults = fallbackMedicationDatabase.filter(med => 
            med.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            med.generic.toLowerCase().includes(searchTerm.toLowerCase())
          );
          
          // If we have local results, use them immediately for better UX
          if (localResults.length > 0) {
            // Sort results: exact matches first, then starts with, then contains
            const sortedResults = localResults.sort((a, b) => {
              const aNameLower = a.name.toLowerCase();
              const bNameLower = b.name.toLowerCase();
              const searchTermLower = searchTerm.toLowerCase();
              
              // Exact match gets highest priority
              if (aNameLower === searchTermLower && bNameLower !== searchTermLower) return -1;
              if (bNameLower === searchTermLower && aNameLower !== searchTermLower) return 1;
              
              // Starts with gets second priority
              if (aNameLower.startsWith(searchTermLower) && !bNameLower.startsWith(searchTermLower)) return -1;
              if (bNameLower.startsWith(searchTermLower) && !aNameLower.startsWith(searchTermLower)) return 1;
              
              // Alphabetical order for the rest
              return aNameLower.localeCompare(bNameLower);
            });
            
            setSuggestions(sortedResults.slice(0, 6)); // Limit to 6 for better UX
            setIsLoading(false);
          }
          
          // Still try API for more comprehensive results if online
          if (networkStatus === 'online') {
            drugInteractionApi.searchMedications(searchTerm)
              .then(results => {
                // Only update if we got better results than local
                if (results.length > 0) {
                  // Simplify results to make selection easier
                  const simplifiedResults = results.map(med => ({
                    ...med,
                    name: med.name.split(' ')[0], // Take only first word of name for simplicity
                    displayName: med.name // Keep full name for display
                  }));
                  
                  // Sort and deduplicate results
                  const uniqueResults = [];
                  const seenNames = new Set();
                  
                  for (const med of simplifiedResults) {
                    if (!seenNames.has(med.name.toLowerCase())) {
                      seenNames.add(med.name.toLowerCase());
                      uniqueResults.push(med);
                    }
                  }
                  
                  setSuggestions(uniqueResults.slice(0, 6)); // Limit to 6 for better UX
                }
                setIsLoading(false);
              })
              .catch(err => {
                console.error("API search failed, using fallback:", err);
                // We already have local results, so just log the error
                setIsLoading(false);
              });
          }
        } catch (err) {
          setSuggestions([]);
          setIsLoading(false);
          setError('Error searching medications');
        }
      }, 200); // Reduced to 200ms for faster response
    } else {
      setSuggestions([]);
    }
    
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchTerm, networkStatus]);

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setSuggestions([]);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Add medication to the list
  const addMedication = (medication) => {
    if (medications.some(med => med.id === medication.id)) {
      showToast('This medication is already in your list', 'error');
      return;
    }
    
    setMedications([...medications, medication]);
    setSearchTerm('');
    setSuggestions([]);
    setAnalysisPerformed(false); // Reset analysis state when medication list changes
    showToast(`Added ${medication.name} to your list`, 'success');
    
    // Focus back on search input for better UX
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };
  
  // Handle suggestion click
  const handleSuggestionClick = async (suggestion) => {
    try {
      // If we have a suggestion with just a name, try to get more details from API
      if (!suggestion.id && suggestion.name) {
        setIsLoading(true);
        const rxcui = await drugInteractionApi.getRxCui(suggestion.name);
        if (rxcui) {
          suggestion.id = rxcui;
        }
        setIsLoading(false);
      }
      
      addMedication(suggestion);
    } catch (err) {
      console.error("Error getting medication details:", err);
      // Add medication anyway with available information
      addMedication(suggestion);
    }
  };

  // Remove medication from the list
  const removeMedication = (id) => {
    setMedications(medications.filter(med => med.id !== id));
    setAnalysisPerformed(false); // Reset analysis state when medication list changes
    showToast('Medication removed from your list', 'success');
  };

  // Check for interactions between medications
  const checkInteractions = async () => {
    // Validate that we have at least 2 medications
    if (medications.length < 2) {
      setValidationError('Please add at least 2 medications to check for interactions');
      showToast('At least 2 medications are required', 'error');
      return;
    }
    
    setIsLoading(true);
    setError('');
    setValidationError('');
    
    try {
      // Get RxCUIs for all medications
      const rxcuis = [];
      const unidentifiedMeds = [];
      
      for (const med of medications) {
        // If we already have an id that's an RxCUI, use it
        if (med.id && !isNaN(med.id)) {
          rxcuis.push(med.id);
        } else {
          // Otherwise get RxCUI from API
          try {
            const rxcui = await drugInteractionApi.getRxCui(med.name);
            if (rxcui) {
              rxcuis.push(rxcui);
            } else {
              // Try to match with common medications in our local database
              const matchedMed = fallbackMedicationDatabase.find(
                m => m.name.toLowerCase() === med.name.toLowerCase() || 
                     m.generic.toLowerCase() === med.name.toLowerCase() ||
                     m.generic.toLowerCase().includes(med.name.toLowerCase())
              );
              
              if (matchedMed) {
                // Map common medications to known RxCUIs
                const rxcuiMap = {
                  'paracetamol': '161',
                  'acetaminophen': '161',
                  'ibuprofen': '5640',
                  'aspirin': '1191',
                  'atorvastatin': '83367',
                  'rosuvastatin': '301542',
                  'metformin': '6809',
                  'glimepiride': '25789',
                  'telmisartan': '73494',
                  'amlodipine': '17767',
                  'atenolol': '1202',
                  'propranolol': '8886',
                  'azithromycin': '18631',
                  'amoxicillin': '723',
                  'warfarin': '11289'
                };
                
                const genericLower = matchedMed.generic.toLowerCase();
                // Try to find RxCUI for the generic name
                for (const [key, value] of Object.entries(rxcuiMap)) {
                  if (genericLower === key || genericLower.includes(key)) {
                    rxcuis.push(value);
                    console.log(`Found fallback RxCUI ${value} for ${med.name} via generic ${key}`);
                    break;
                  }
                }
                
                if (!rxcuis.includes(med.id)) {
                  unidentifiedMeds.push(med.name);
                }
              } else {
                unidentifiedMeds.push(med.name);
              }
            }
          } catch (err) {
            console.error(`Error getting RxCUI for ${med.name}:`, err);
            unidentifiedMeds.push(med.name);
          }
        }
      }
      
      // Notify user about medications that couldn't be identified
      if (unidentifiedMeds.length > 0) {
        showToast(`Could not identify: ${unidentifiedMeds.join(', ')}. Using available medications for analysis.`, 'error');
      }
      
      if (rxcuis.length < 2) {
        throw new Error('Could not find enough medication identifiers to check interactions. Please try different medications.');
      }
      
      // Check interactions using API
      let result;
      try {
        result = await drugInteractionApi.checkInteractions(rxcuis);
      } catch (err) {
        console.error("API interaction check failed, using fallback:", err);
        // Use fallback interaction database if API fails
        const medNames = medications.map(med => med.name.toLowerCase());
        
        // Find interactions in fallback database
        const fallbackResults = fallbackInteractionDatabase.filter(interaction => {
          const interactionMeds = interaction.medications.map(med => med.toLowerCase());
          // Check if at least 2 medications from the user's list are in this interaction
          let matchCount = 0;
          for (const med of medNames) {
            if (interactionMeds.some(iMed => iMed.includes(med) || med.includes(iMed))) {
              matchCount++;
            }
          }
          return matchCount >= 2;
        });
        
        result = { interactions: fallbackResults };
        
        showToast('Could not connect to interaction database. Using local data instead.', 'error');
      }
      
      if (result.interactions && result.interactions.length > 0) {
        // Enhance interaction data with recommendations
        const enhancedInteractions = result.interactions.map(interaction => {
          let recommendation = '';
          
          // Generate recommendations based on severity
          if (interaction.severity === 'high') {
            recommendation = 'Avoid this combination. Consult your healthcare provider immediately before taking these medications together.';
          } else if (interaction.severity === 'medium') {
            recommendation = 'Monitor for side effects and consult your healthcare provider if you experience any adverse reactions. Your provider may need to adjust dosages.';
          } else {
            recommendation = 'Generally safe to use together, but monitor for any unusual symptoms and report them to your healthcare provider.';
          }
          
          return {
            ...interaction,
            recommendation
          };
        });
        
        setInteractions(enhancedInteractions);
        setAnalysisPerformed(true);
        showToast({
          title: 'Interactions found',
          description: `Found ${enhancedInteractions.length} potential interaction${enhancedInteractions.length !== 1 ? 's' : ''}`,
          status: 'warning',
          duration: 5000,
        });
      } else {
        // If no interactions found via API, use fallback
        checkFallbackInteractions();
      }
    } catch (err) {
      console.error('Error checking interactions:', err);
      // Use fallback method if API fails
      checkFallbackInteractions();
    } finally {
      setIsLoading(false);
    }
  };

  // Check for interactions using fallback database
  const checkFallbackInteractions = () => {
    const medicationNames = medications.map(med => med.name);
    const medicationGenerics = medications.map(med => med.generic);
    const foundInteractions = [];
    
    fallbackInteractionDatabase.forEach(interaction => {
      const hasInteraction = medicationNames.some(medName => 
        interaction.medications.includes(medName)
      ) || medicationGenerics.some(generic => 
        interaction.medications.includes(generic)
      );
      
      if (hasInteraction) {
        const matchingMeds = medicationNames.filter(medName => 
          interaction.medications.includes(medName)
        );
        
        const matchingGenerics = medicationGenerics.filter(generic => 
          interaction.medications.includes(generic)
        );
        
        if ((matchingMeds.length + matchingGenerics.length) >= 2) {
          // Add professional recommendation based on severity
          let recommendation = '';
          if (interaction.severity === 'high') {
            recommendation = 'Avoid this combination. Consult your healthcare provider immediately if you are currently taking these medications together.';
          } else if (interaction.severity === 'medium') {
            recommendation = 'Monitor for side effects. Your healthcare provider may need to adjust dosages or timing of administration.';
          } else {
            recommendation = 'Be aware of potential interaction. Monitor for minor changes in effectiveness or side effects.';
          }
          interaction.recommendation = recommendation;
          
          foundInteractions.push(interaction);
        }
      }
    });
    
    setInteractions(foundInteractions);
    setAnalysisPerformed(true);
    
    if (foundInteractions.length > 0) {
      showToast({
        title: 'Interactions found (local data)',
        description: `Found ${foundInteractions.length} potential interaction${foundInteractions.length !== 1 ? 's' : ''} using local database`,
        status: 'warning',
        duration: 5000,
      });
    } else {
      showToast({
        title: 'No interactions found',
        description: 'No interactions found between your medications',
        status: 'success',
        duration: 3000,
      });
    }
  };

  // Get severity class for styling
  const getSeverityClass = (severity) => {
    switch (severity) {
      case 'high': return 'severity-high';
      case 'moderate':
      case 'medium': return 'severity-medium';
      case 'low': return 'severity-low';
      default: return '';
    }
  };

  // Get status class for styling
  const getStatusClass = (status) => {
    switch (status) {
      case 'Unsafe': return 'status-unsafe';
      case 'Use Caution': return 'status-caution';
      case 'Safe': return 'status-safe';
      default: return '';
    }
  };

  // Handle retry when API fails
  const handleRetry = () => {
    setError(null);
    checkInteractions();
  };

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback} onReset={() => window.location.reload()}>
      <div className="page-container">
        <div className="section drug-interaction-container">
          <h1 className="page-title">Drug Interaction Checker</h1>
          <p className="subtitle">Check for potential interactions between your medications</p>
          
          {networkStatus === 'offline' && (
            <div className="network-warning">
              <p>You are currently offline. Limited functionality available using local database.</p>
            </div>
          )}
          
          <div className="disclaimer-box">
            <h3>Important Medical Disclaimer</h3>
            <p>
              This tool is for informational purposes only and is not a substitute for professional medical advice.
              Always consult with a qualified healthcare provider before making any changes to your medication regimen.
            </p>
            <p>
              <strong>In case of emergency:</strong> Call 108 (National Emergency Number) or 1800-180-1104 (National Poison Control Helpline) or visit the nearest emergency department.
            </p>
          </div>
          
          <div className="medication-search">
            <h2>Add Your Medications</h2>
            <div className="search-container">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search for a medication by brand or generic name..."
                aria-label="Search for a medication"
                className="search-input"
                ref={searchInputRef}
              />
              
              {isLoading && searchTerm.length > 1 && (
                <div className="search-loading">
                  <span className="spinner-small"></span>
                  <span>Searching...</span>
                </div>
              )}
              
              {suggestions.length > 0 && (
                <ul className="suggestions-list" ref={suggestionsRef}>
                  {suggestions.map(med => (
                    <li key={med.id || med.name} onClick={() => handleSuggestionClick(med)}>
                      <strong>{med.name}</strong> <span className="generic-name">({med.generic})</span>
                      <span className="category-tag">{med.category}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          
          <div className="medications-list">
            <h2>Your Medications</h2>
            {medications.length === 0 ? (
              <p className="empty-list">No medications added yet. Search and add medications above.</p>
            ) : (
              <>
                <ul className="med-list">
                  {medications.map(med => (
                    <li key={med.id || med.name} className="med-item">
                      <div className="med-info">
                        <strong>{med.name}</strong>
                        <span className="generic-name">{med.generic}</span>
                        <span className="category-tag">{med.category}</span>
                      </div>
                      <button 
                        onClick={() => removeMedication(med.id || med.name)}
                        className="remove-med-btn"
                        aria-label={`Remove ${med.name}`}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
                
                {validationError && (
                  <div className="validation-error">
                    {validationError}
                  </div>
                )}
                
                <button 
                  className="check-interactions-btn"
                  onClick={checkInteractions}
                  disabled={isLoading || medications.length < 2}
                >
                  {isLoading ? 'Checking...' : 'Check Interactions'}
                </button>
                
                <p className="minimum-requirement">
                  <small>* At least 2 medications are required to check interactions</small>
                </p>
              </>
            )}
          </div>
          
          {analysisPerformed && medications.length > 1 && (
            <div className="interaction-results">
              <h2>Interaction Analysis</h2>
              
              {isLoading ? (
                <div className="loading-spinner">
                  <span className="spinner"></span>
                  <p>Checking for interactions...</p>
                </div>
              ) : error ? (
                <div className="error-message">
                  <p>{error}</p>
                  <button 
                    onClick={handleRetry}
                    className="retry-btn"
                  >
                    Retry
                  </button>
                </div>
              ) : interactions.length > 0 ? (
                <div className="interactions-found">
                  <p className="interaction-summary">
                    Found {interactions.length} potential interaction{interactions.length !== 1 ? 's' : ''} between your medications.
                  </p>
                  
                  <ul className="interactions-list">
                    {interactions.map((interaction, index) => (
                      <li key={index} className={`interaction-item ${getStatusClass(interaction.status)}`}>
                        <div className="interaction-header">
                          <span className={`interaction-status ${getStatusClass(interaction.status)}`}>
                            {interaction.status}
                          </span>
                          <span className={`interaction-severity ${getSeverityClass(interaction.severity)}`}>
                            {interaction.severity.charAt(0).toUpperCase() + interaction.severity.slice(1)} Severity
                          </span>
                        </div>
                        <div className="interaction-medications">
                          <strong>Between:</strong> {interaction.medications.join(' and ')}
                        </div>
                        <p className="interaction-description">{interaction.description}</p>
                        {interaction.recommendation && (
                          <div className="interaction-recommendation">
                            <strong>Recommendation:</strong> {interaction.recommendation}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  
                  <div className="interaction-disclaimer">
                    <p>
                      <strong>Note:</strong> This information is based on medical literature and drug databases. 
                      Individual responses to drug combinations may vary. Always consult with your healthcare provider.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="no-interactions">
                  <p className="safe-message">No interactions found between your current medications.</p>
                  <p className="disclaimer-small">
                    Note: This tool may not detect all possible interactions. Always consult with your healthcare provider.
                  </p>
                </div>
              )}
            </div>
          )}
          
          <div className="additional-info">
            <h3>About Drug Interactions</h3>
            <p>
              Drug interactions occur when a drug's effect changes when taken with another substance.
              This can increase or decrease the effectiveness of one or both drugs, or cause unexpected side effects.
            </p>
            <p>
              Interactions can occur with:
            </p>
            <ul>
              <li>Prescription medications</li>
              <li>Over-the-counter drugs</li>
              <li>Herbal supplements and vitamins</li>
              <li>Food and beverages</li>
              <li>Medical conditions</li>
            </ul>
            <p>
              Always keep an updated list of all medications you take and share it with your healthcare providers.
            </p>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default DrugInteraction;