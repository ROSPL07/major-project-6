import { useState, useEffect } from 'react';
import { useNotificationContext } from '../store/NotificationContext';
import '../styles/components.css';

function NotificationSettings() {
  const { 
    notificationsEnabled, 
    permissionStatus, 
    toggleNotifications, 
    requestPermission,
    scheduledNotifications
  } = useNotificationContext();
  
  const [isExpanded, setIsExpanded] = useState(false);

  // Request permission when component mounts if not already granted
  useEffect(() => {
    if (permissionStatus === 'default') {
      // We'll wait for user interaction before requesting
    }
  }, [permissionStatus]);

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled && permissionStatus !== 'granted') {
      await requestPermission();
    } else {
      toggleNotifications(!notificationsEnabled);
    }
  };

  return (
    <div className="notification-settings">
      <div className="notification-header" onClick={() => setIsExpanded(!isExpanded)}>
        <h3>
          <span role="img" aria-label="notification">🔔</span> Medication Reminders
          <span className="toggle-icon">{isExpanded ? '▼' : '►'}</span>
        </h3>
      </div>
      
      {isExpanded && (
        <div className="notification-content">
          <div className="notification-status">
            <p>
              Status: {permissionStatus === 'granted' 
                ? '✅ Notifications allowed' 
                : permissionStatus === 'denied' 
                  ? '❌ Notifications blocked' 
                  : '⚠️ Permission not requested'}
            </p>
            
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={notificationsEnabled}
                onChange={handleToggleNotifications}
                disabled={permissionStatus === 'denied'}
              />
              <span className="toggle-slider"></span>
              <span className="toggle-label">
                {notificationsEnabled ? 'Reminders On' : 'Reminders Off'}
              </span>
            </label>
            
            {permissionStatus === 'denied' && (
              <p className="notification-help">
                Please enable notifications in your browser settings to receive medication reminders.
              </p>
            )}
          </div>
          
          {notificationsEnabled && scheduledNotifications.length > 0 && (
            <div className="scheduled-notifications">
              <h4>Scheduled Reminders</h4>
              <ul>
                {scheduledNotifications.map(notification => (
                  <li key={notification.id}>
                    {notification.medicineName} at {notification.time}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {notificationsEnabled && scheduledNotifications.length === 0 && (
            <p>No medication reminders scheduled. Add medicines with times to create reminders.</p>
          )}
          
          <div className="notification-info">
            <p>
              <strong>How it works:</strong> You'll receive notifications at your scheduled medication times.
              Notifications will appear even when the app is closed.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationSettings;