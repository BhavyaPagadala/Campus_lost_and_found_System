// ui.js

/**
 * Handles DOM manipulation, Toasts, Modals, and shared UI components
 */

const UI = {
  /**
   * Initialize Global UI elements (Theme, Nav, Toasts)
   */
  init() {
    this.initTheme();
    this.initNavbar();
    this.setupToastContainer();
  },

  /**
   * Theme Toggling
   */
  initTheme() {
    const savedTheme = window.StorageService.getTheme();
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      this.updateThemeIcon(themeBtn, savedTheme);
      themeBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        window.StorageService.saveTheme(newTheme);
        this.updateThemeIcon(themeBtn, newTheme);
      });
    }
  },

  updateThemeIcon(btn, theme) {
    if (theme === 'dark') {
      btn.innerHTML = '<i class="ph ph-sun"></i>';
    } else {
      btn.innerHTML = '<i class="ph ph-moon"></i>';
    }
  },

  /**
   * Navbar Initialization
   */
  initNavbar() {
    // Logout listener
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.AuthService.logout();
      });
    }

    // Mobile Hamburger
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const navMenu = document.getElementById('nav-menu');
    
    if (hamburgerBtn && navMenu) {
      hamburgerBtn.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        hamburgerBtn.classList.toggle('active');
      });
    }

    // Set active nav link
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      // basic matching
      if (href && href.includes(currentPath)) {
        link.classList.add('active');
      }
    });
  },

  /**
   * Toast Notifications
   */
  setupToastContainer() {
    if (!document.getElementById('toast-container')) {
      const container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
  },

  showToast(message, type = 'success', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'ph-check-circle';
    if (type === 'error') icon = 'ph-warning-circle';
    if (type === 'warning') icon = 'ph-info';

    toast.innerHTML = `
      <i class="ph ${icon}" style="font-size: 1.25rem;"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hiding');
      toast.addEventListener('animationend', () => {
        toast.remove();
      });
    }, duration);
  },

  /**
   * Modal Management
   */
  openModal(modalId) {
    const backdrop = document.getElementById('modal-backdrop');
    const modals = document.querySelectorAll('.modal');
    
    if (!backdrop) return;
    
    // Hide all modals
    modals.forEach(m => m.style.display = 'none');
    
    // Show target modal
    const targetModal = document.getElementById(modalId);
    if (targetModal) {
      targetModal.style.display = 'block';
      backdrop.classList.add('active');
    }

    // Setup close listeners if not already setup (delegate to document to avoid multiple binds)
    if (!backdrop.dataset.initialized) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('.modal-close')) {
          this.closeModal();
        }
      });
      backdrop.dataset.initialized = 'true';
    }
  },

  closeModal() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) {
      backdrop.classList.remove('active');
    }
  },

  /**
   * Formats Date to human-readable string
   */
  formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  },

  /**
   * HTML Generator for Item Cards
   */
  createItemCardHTML(item) {
    const placeholderImg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25'%3E%3Crect width='100%25' height='100%25' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='50%25' font-family='sans-serif' font-size='16' text-anchor='middle' alignment-baseline='middle' fill='%2394a3b8'%3ENo Image%3C/text%3E%3C/svg%3E`;
    const imageSrc = item.image ? item.image : placeholderImg;
    
    const badgeClass = item.status === 'resolved' ? 'badge-resolved' : (item.type === 'lost' ? 'badge-lost' : 'badge-found');
    const badgeText = item.status === 'resolved' ? 'Resolved' : item.type.toUpperCase();

    return `
      <div class="card item-card" data-id="${item.id}">
        <div class="item-img-container" style="height: 180px; overflow: hidden; border-radius: var(--radius-md); margin-bottom: 1rem;">
          <img src="${imageSrc}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;">
        </div>
        <div class="item-meta flex justify-between items-center mb-1">
          <span class="badge ${badgeClass}">${badgeText}</span>
          <span class="text-muted" style="font-size: 0.8rem;"><i class="ph ph-calendar-blank"></i> ${this.formatDate(item.date)}</span>
        </div>
        <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${item.title}">${item.title}</h3>
        <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 1rem;"><i class="ph ph-map-pin"></i> ${item.location}</p>
        
        <div class="item-actions flex gap-1">
          <button class="btn btn-outline flex-1 btn-sm" onclick="window.App.viewDetails('${item.id}')">Details</button>
          <button class="btn btn-primary flex-1 btn-sm" onclick="window.App.viewContact('${item.id}')">Contact</button>
        </div>
      </div>
    `;
  }
};

window.UI = UI;
