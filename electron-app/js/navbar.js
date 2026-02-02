document.addEventListener('DOMContentLoaded', function() {
  const navHTML = `
    <style>
      .nav-menu {
        position: fixed;
        bottom: 24px;
        left: 24px;
        display: flex;
        gap: 2px;
        padding: 6px 8px;
        background-color: rgba(36, 36, 36, 0.9);
        backdrop-filter: blur(10px);
        border-radius: 50px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        z-index: 999999;
      }

      .nav-link {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 6px;
        color: #fff;
        text-decoration: none;
        border-radius: 50%;
        transition: all 0.3s ease;
        background: transparent;
        cursor: pointer;
      }

      .nav-link:hover {
        background-color: rgba(255, 255, 255, 0.1);
      }

      .nav-link.active {
        background-color: rgba(102, 126, 234, 0.3);
      }

      .nav-link svg {
        width: 16px;
        height: 16px;
        transition: transform 0.3s ease;
      }

      @media (max-width: 768px) {
        .nav-menu {
          bottom: 16px;
          left: 16px;
        }
      }
    </style>
    <nav class="nav-menu">
      <a href="homeKiosk.html" class="nav-link" title="Home">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
          <polyline points="9 22 9 12 15 12 15 22"></polyline>
        </svg>
      </a>
      <a href="about.html" class="nav-link" title="About">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      </a>
      <a href="contact.html" class="nav-link" title="Contact">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
          <polyline points="22,6 12,13 2,6"></polyline>
        </svg>
      </a>
      <a href="printTicket.html" class="nav-link" title="Print Ticket">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 6 2 18 2 18 9"></polyline>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
          <rect x="6" y="14" width="12" height="8"></rect>
        </svg>
      </a>
      <a href="adminOnly.html" class="nav-link" title="Admin">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
      </a>
      
    </nav>
  `;
  
  document.head.insertAdjacentHTML('beforeend', navHTML.split('</style>')[0] + '</style>');
  document.body.insertAdjacentHTML('afterbegin', navHTML.split('</style>')[1]);
  
  // Highlight active page
  const currentPage = window.location.pathname.split('/').pop();
  const links = document.querySelectorAll('.nav-link');
  links.forEach(link => {
    if (link.getAttribute('href') === currentPage) {
      link.classList.add('active');
    }
  });
});
