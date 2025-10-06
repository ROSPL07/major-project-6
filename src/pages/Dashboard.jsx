import { useState, useEffect } from 'react'
import { useAppContext } from '../store/AppContext'
import MedicineCard from '../components/MedicineCard'
import NotificationSettings from '../components/NotificationSettings'
import TimeSelector from '../components/TimeSelector'
import { useToast } from '../components/Toast'

function Dashboard() {
  const { medicines, addMedicine, removeMedicine, updateMedicineDetails } = useAppContext();
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [selectedTimes, setSelectedTimes] = useState([]);
  const { showToast } = useToast();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!name.trim()) {
      return;
    }

    if (!selectedTimes || selectedTimes.length === 0) {
      showToast('Please add at least one reminder time', 'error');
      return;
    }
    
    // Format times for storage
    const timesText = selectedTimes.map(time => {
      const [hours, minutes] = time.split(':');
      const hour = parseInt(hours, 10);
      const minute = parseInt(minutes, 10);
      const period = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`;
    }).join(', ');
    
    try {
      const result = await addMedicine({ name, dose, timesText, reminderTimes: selectedTimes });
      
      // Clear form
      setName('');
      setDose('');
      setSelectedTimes([]);
      showToast('Medicine added with reminders', 'success');
    } catch (error) {
      console.error('Error adding medicine:', error);
      showToast('Failed to add medicine', 'error');
    }
  };
  
  const handleMedicineUpdate = (updatedMedicine) => {
    // This would need to be implemented in AppContext
    // For now, we'll just log it
    console.log('Medicine updated:', updatedMedicine);
  };
  
  const handleFetchInfo = async (medicineId, medicineInfo) => {
    // Update the medicine with the fetched details
    updateMedicineDetails(medicineId, medicineInfo);
  };
  
  return (
    <div className="page">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <NotificationSettings />
        <button onClick={() => {
          const medicinesData = medicines.map(med => {
            return `Medicine: ${med.name}\nDose: ${med.dose}\nTimes: ${med.times.join(', ')}\n\n`;
          }).join('');
          
          const dataBlob = new Blob([`CuraLens Medicines List\n\n${medicinesData}`], { type: 'text/plain' });
          const url = URL.createObjectURL(dataBlob);
          
          const link = document.createElement('a');
          link.href = url;
          link.download = 'curalens-medicines.txt';
          document.body.appendChild(link);
          link.click();
          
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }} className="dashboard-download-button">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
            <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
            <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
          </svg>
          Download Medicines List
        </button>
      </div>
      
      {/* Section A: Add Medicine Form */}
      <section>
        <h2>Add Medicine</h2>
        <form className="form" onSubmit={handleSubmit}>
          <div style={{ marginBottom: '10px' }}>
            <input
              type="text"
              className="input"
              placeholder="Medicine name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              aria-label="Medicine name"
            />
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <input
              type="text"
              className="input"
              placeholder="Dose (e.g., 10mg)"
              value={dose}
              onChange={(e) => setDose(e.target.value)}
              required
              aria-label="Medicine dose"
            />
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <label className="input-label">Reminder Times</label>
            <TimeSelector 
              selectedTimes={selectedTimes}
              onChange={setSelectedTimes}
            />
          </div>
          
          <button 
            type="submit" 
            className="button"
            disabled={!name.trim() || !dose.trim() || selectedTimes.length === 0}
            aria-label="Add medicine"
          >
            Add
          </button>
        </form>
      </section>
      
      {/* Section B: Medicines List */}
      <section style={{ marginTop: '20px' }}>
        <h2>Your Medicines</h2>
        
        {medicines.length === 0 ? (
          <p className="no-medicines">
            No medicines added yet. Add your first medicine above or scan a prescription.
          </p>
        ) : (
          <div className="medicine-dashboard-list">
            {medicines.map((medicine) => (
              <div key={medicine.id} className="medicine-dashboard-item">
                <div className="medicine-card-container">
                  <MedicineCard
                    medicine={medicine}
                    onUpdate={handleMedicineUpdate}
                    onFetchInfo={handleFetchInfo}
                  />
                  <button 
                    className="remove-button" 
                    onClick={() => removeMedicine(medicine.id)}
                    aria-label={`Remove ${medicine.name}`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard