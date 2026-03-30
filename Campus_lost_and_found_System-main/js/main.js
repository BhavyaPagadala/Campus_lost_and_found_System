// main.js

/**
 * Main Application execution
 */

const App = {
  currentUser: null,
  cachedItems: [],

  init() {
    // 1. App-wide initializations
    window.AuthService.init();
    this.currentUser = window.AuthService.getCurrentUser();
    
    // UI Init (Theme, Nav) only needed if not login page (already handled)
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (currentPage !== 'login.html') {
      window.UI.init();
    }

    // 2. Page specific initializations
    if (currentPage === 'report.html') {
      this.initReportPage();
    } else if (currentPage === 'view.html') {
      this.initViewPage();
    }
  },

  /**
   * REPORT PAGE LOGIC
   */
  initReportPage() {
    const reportForm = document.getElementById('report-form');
    if (!reportForm) return;

    // Type Toggle
    const typeBtns = document.querySelectorAll('.type-btn');
    const typeInput = document.getElementById('item-type');
    
    // Set initial toggle based on URL query
    const urlParams = new URLSearchParams(window.location.search);
    const typeQuery = urlParams.get('type');
    if (typeQuery === 'found') {
      typeBtns[0].classList.remove('active');
      typeBtns[1].classList.add('active');
      typeInput.value = 'found';
    }

    typeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        typeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        typeInput.value = btn.dataset.type;
      });
    });

    // Image Upload & Preview
    const fileInput = document.getElementById('file-input');
    const previewImg = document.getElementById('image-preview');
    const placeholder = document.getElementById('image-preview-placeholder');
    const base64Input = document.getElementById('base64-image');

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Validate size (limit to ~1MB)
      if (file.size > 1024 * 1024) {
        window.UI.showToast('Image size should be less than 1MB', 'warning');
        fileInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        previewImg.src = event.target.result;
        base64Input.value = event.target.result;
        
        previewImg.style.display = 'block';
        placeholder.style.display = 'none';
      };
      reader.readAsDataURL(file);
    });

    // Form Validation helper
    const validateField = (id, condition) => {
      const el = document.getElementById(id);
      const err = el.nextElementSibling;
      if (condition) {
        el.classList.add('invalid');
        err.style.display = 'block';
        return false;
      } else {
        el.classList.remove('invalid');
        err.style.display = 'none';
        return true;
      }
    };

    // Form Submission
    reportForm.addEventListener('submit', (e) => {
      e.preventDefault();

      let isValid = true;
      isValid &= validateField('title', document.getElementById('title').value.trim() === '');
      isValid &= validateField('category', document.getElementById('category').value === '');
      isValid &= validateField('date', document.getElementById('date').value === '');
      isValid &= validateField('location', document.getElementById('location').value.trim() === '');
      isValid &= validateField('contact', document.getElementById('contact').value.trim() === '');

      if (!isValid) {
        window.UI.showToast('Please fill all required fields correctly.', 'error');
        return;
      }

      const itemData = {
        type: document.getElementById('item-type').value,
        title: document.getElementById('title').value.trim(),
        category: document.getElementById('category').value,
        date: document.getElementById('date').value,
        location: document.getElementById('location').value.trim(),
        description: document.getElementById('description').value.trim(),
        contact: document.getElementById('contact').value.trim(),
        image: document.getElementById('base64-image').value
      };

      try {
        window.StorageService.saveItem(itemData);
        window.UI.showToast(`${itemData.type.toUpperCase()} item reported successfully!`);
        
        // Reset Form
        reportForm.reset();
        previewImg.style.display = 'none';
        placeholder.style.display = 'block';
        previewImg.src = '';
        base64Input.value = '';
        
        // Redirect to view page after short delay
        setTimeout(() => {
          window.location.href = 'view.html';
        }, 1500);
      } catch (err) {
        console.error('Storage error:', err);
        // Possible LocalStorage Quota Exceeded
        window.UI.showToast('Failed to save. Storage might be full due to large images.', 'error');
      }
    });
  },

  /**
   * VIEW PAGE LOGIC
   */
  initViewPage() {
    this.cachedItems = window.StorageService.getItems();
    this.renderItems();

    // Event Listeners for Filters
    const searchInput = document.getElementById('search-input');
    const filterType = document.getElementById('filter-type');
    const filterCat = document.getElementById('filter-category');
    const filterStatus = document.getElementById('filter-status');
    const sortOrder = document.getElementById('sort-order');

    [filterType, filterCat, filterStatus, sortOrder].forEach(el => {
      if(el) el.addEventListener('change', () => this.renderItems());
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => this.renderItems());
    }
  },

  renderItems() {
    const grid = document.getElementById('items-grid');
    if (!grid) return;

    let items = [...this.cachedItems];

    // Filter Type
    const type = document.getElementById('filter-type').value;
    if (type !== 'all') items = items.filter(i => i.type === type);

    // Filter Category
    const category = document.getElementById('filter-category').value;
    if (category !== 'all') items = items.filter(i => i.category === category);

    // Filter Status
    const status = document.getElementById('filter-status').value;
    if (status !== 'all') items = items.filter(i => i.status === status);

    // Search
    const search = document.getElementById('search-input').value.toLowerCase();
    if (search) {
      items = items.filter(i => 
        i.title.toLowerCase().includes(search) || 
        i.location.toLowerCase().includes(search) ||
        (i.description && i.description.toLowerCase().includes(search))
      );
    }

    // Sort
    const sort = document.getElementById('sort-order').value;
    if (sort === 'oldest') {
      items.reverse(); // Default is newest first (based on storage insertion)
    }

    // Render
    if (items.length === 0) {
      grid.innerHTML = `
        <div class="no-results">
          <i class="ph ph-magnifying-glass"></i>
          <h2>No items found.</h2>
          <p>Try adjusting your filters or search terms.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = items.map(item => window.UI.createItemCardHTML(item)).join('');
  },

  /**
   * Modal Interactivity Handlers (Exposed on window.App)
   */
  viewDetails(id) {
    const item = window.StorageService.getItemById(id);
    if (!item) return;

    // Populate Modal
    document.getElementById('modal-title').textContent = item.title;
    const badgeClass = item.status === 'resolved' ? 'badge-resolved' : (item.type === 'lost' ? 'badge-lost' : 'badge-found');
    document.getElementById('modal-badge').className = `badge ${badgeClass}`;
    document.getElementById('modal-badge').textContent = item.status === 'resolved' ? 'Resolved' : item.type.toUpperCase();
    
    document.getElementById('modal-date').innerHTML = `<i class="ph ph-calendar-blank"></i> ${window.UI.formatDate(item.date)}`;
    document.getElementById('modal-desc').textContent = item.description || 'No description provided.';
    
    document.getElementById('modal-category').textContent = item.category;
    document.getElementById('modal-location').textContent = item.location;
    document.getElementById('modal-poster').textContent = item.postedBy;
    document.getElementById('modal-status').textContent = item.status;

    const imgEl = document.getElementById('modal-img');
    if (item.image) {
      imgEl.src = item.image;
      imgEl.style.display = 'block';
    } else {
      imgEl.style.display = 'none';
    }

    // Owner Actions
    const ownerActions = document.getElementById('modal-owner-actions');
    const isAdmin = this.currentUser && this.currentUser.role === 'admin';
    const isOwner = this.currentUser && this.currentUser.email === item.postedBy;

    if (isOwner || isAdmin) {
      ownerActions.style.display = 'flex';
      
      // Update Resolve Button State
      const btnResolve = document.getElementById('btn-resolve');
      if (item.status === 'resolved') {
        btnResolve.textContent = 'Reopen Case';
        btnResolve.className = 'btn btn-outline';
        btnResolve.onclick = () => this.toggleStatus(id, 'open');
      } else {
        btnResolve.textContent = 'Mark as Resolved';
        btnResolve.className = 'btn btn-primary';
        btnResolve.onclick = () => this.toggleStatus(id, 'resolved');
      }
      
      // Delete Button
      document.getElementById('btn-delete').onclick = () => this.deleteItem(id);

    } else {
      ownerActions.style.display = 'none';
    }

    window.UI.openModal('modal-details');
  },

  viewContact(id) {
    const item = window.StorageService.getItemById(id);
    if (!item) return;

    document.getElementById('contact-info-display').textContent = item.contact;
    window.UI.openModal('modal-contact');
  },

  toggleStatus(id, newStatus) {
    if (confirm(`Are you sure you want to mark this item as ${newStatus}?`)) {
      window.StorageService.updateItemStatus(id, newStatus);
      window.UI.showToast(`Item marked as ${newStatus}.`, 'success');
      window.UI.closeModal();
      this.cachedItems = window.StorageService.getItems();
      this.renderItems();
    }
  },

  deleteItem(id) {
    if (confirm('Are you sure you want to delete this item? This action cannot be undone.')) {
      window.StorageService.deleteItem(id);
      window.UI.showToast('Item deleted safely.', 'success');
      window.UI.closeModal();
      this.cachedItems = window.StorageService.getItems();
      this.renderItems();
    }
  }

};

// Expose and Init
window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
