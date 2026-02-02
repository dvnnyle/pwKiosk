console.log('Kiosk home page loaded');

document.addEventListener('DOMContentLoaded', function() {
  // Kiosk mode functionality
  console.log('Kiosk mode active with parallax stars');
  
  // Navigate to print ticket page when START button is clicked
  const startButton = document.querySelector('.start-button');
  if (startButton) {
    startButton.addEventListener('click', function() {
      window.location.href = 'printTicket.html';
    });
  }
});