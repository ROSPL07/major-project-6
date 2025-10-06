import { useState, useEffect } from 'react';
import '../styles/components.css';

function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    // Handler for beforeinstallprompt event
    const beforeInstallPromptHandler = (e) => {
      // Prevent Chrome 67 and earlier from automatically showing the prompt
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      // Update UI to show the install button
      setIsInstallable(true);
      console.log('App can be installed, showing install button');
    };

    // Handler for appinstalled event
    const appInstalledHandler = () => {
      // Hide the install button when the app is installed
      setIsInstallable(false);
      // Clear the deferredPrompt
      setDeferredPrompt(null);
      // Log the installation to analytics
      console.log('PWA was installed');
    };

    // Add event listeners
    window.addEventListener('beforeinstallprompt', beforeInstallPromptHandler);
    window.addEventListener('appinstalled', appInstalledHandler);

    // Check if the app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstallable(false);
      console.log('App is already installed');
    }

    return () => {
      // Remove event listeners with the same handler references
      window.removeEventListener('beforeinstallprompt', beforeInstallPromptHandler);
      window.removeEventListener('appinstalled', appInstalledHandler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      console.log('No installation prompt available');
      // Fallback for when deferredPrompt is not available
      alert('Installation not available. Try using your browser menu to "Add to Home Screen"');
      return;
    }
    
    try {
      // Show the install prompt
      deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      
      // We've used the prompt, and can't use it again, throw it away
      setDeferredPrompt(null);
      
      // Update UI based on outcome
      if (outcome === 'accepted') {
        setIsInstallable(false);
        console.log('User accepted the installation');
      } else {
        console.log('User dismissed the installation');
      }
    } catch (error) {
      console.error('Error during installation:', error);
      alert('There was a problem with the installation. Please try again later.');
    }
  };

  // Only show the button if the app is installable
  if (!isInstallable) {
    return null;
  }

  return (
    <button 
      className="pwa-install-button" 
      onClick={handleInstallClick}
      aria-label="Install CuraLens app"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
      Install App
    </button>
  );
}

export default PWAInstallButton;