import { useState, useEffect } from 'react';

function TimeSelector({ selectedTimes = [], onChange }) {
  const [times, setTimes] = useState(selectedTimes);
  const [newTime, setNewTime] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (onChange) {
      onChange(times);
    }
  }, [times, onChange]);

  const addTime = () => {
    if (!newTime) {
      setError('Please select a time');
      return;
    }

    // Check if time already exists
    if (times.includes(newTime)) {
      setError('This time is already added');
      return;
    }

    setTimes([...times, newTime]);
    setNewTime('');
    setError('');
  };

  const removeTime = (timeToRemove) => {
    setTimes(times.filter(time => time !== timeToRemove));
  };

  // Format time for display (12-hour format with AM/PM)
  const formatTimeForDisplay = (timeString) => {
    try {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours, 10);
      const minute = parseInt(minutes, 10);
      
      const period = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      
      return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`;
    } catch (error) {
      return timeString;
    }
  };

  return (
    <div className="time-selector">
      <div className="time-input-container">
        <input
          type="time"
          className="time-input"
          value={newTime}
          onChange={(e) => {
            setNewTime(e.target.value);
            setError('');
          }}
          aria-label="Select medication time"
        />
        <button 
          type="button" 
          className="add-time-btn"
          onClick={addTime}
          aria-label="Add time"
        >
          Add
        </button>
      </div>
      
      {error && <p className="time-error">{error}</p>}
      
      {times.length > 0 && (
        <div className="selected-times">
          <h4>Reminder Times:</h4>
          <ul className="time-chips">
            {times.map((time, index) => (
              <li key={index} className="time-chip">
                <span>{formatTimeForDisplay(time)}</span>
                <button 
                  type="button" 
                  className="remove-time-btn"
                  onClick={() => removeTime(time)}
                  aria-label={`Remove ${formatTimeForDisplay(time)}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default TimeSelector;