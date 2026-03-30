// storage.js

/**
 * Handles all interactions with localStorage.
 */

const STORAGE_KEYS = {
  USER: 'campus_user',
  ITEMS: 'campus_items',
  THEME: 'campus_theme'
};

const StorageService = {
  // --- User Authentication ---
  
  saveUser(email) {
    const user = {
      email,
      isLoggedIn: true,
      role: email === 'admin@vishnu.edu.in' ? 'admin' : 'user'
    };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  },

  getUser() {
    const user = localStorage.getItem(STORAGE_KEYS.USER);
    return user ? JSON.parse(user) : null;
  },

  removeUser() {
    localStorage.removeItem(STORAGE_KEYS.USER);
  },

  // --- Theme ---
  
  saveTheme(theme) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  },

  getTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  },

  // --- Items Management ---
  
  getItems() {
    let items = localStorage.getItem(STORAGE_KEYS.ITEMS);
    
    // Check if we need to force a re-seed (if images are missing from legacy data)
    let needsReseed = !items;
    
    if (items) {
      const parsed = JSON.parse(items);
      // If the first reference item has no image, it's the old version—force a reset!
      if (parsed.length > 0 && parsed[0].title === 'Blue Airpods Pro Case' && !parsed[0].image) {
        needsReseed = true;
      }
    }

    if (needsReseed) {
      this.seedInitialData();
      items = localStorage.getItem(STORAGE_KEYS.ITEMS);
    } else {
      // Data Migration: LocalStorage might have old "../assets/" paths from previous version
      const parsedItems = JSON.parse(items);
      let needsUpdate = false;
      const updatedItems = parsedItems.map(item => {
        if (item.image && item.image.startsWith('../assets/')) {
          item.image = item.image.replace('../assets/', 'assets/');
          needsUpdate = true;
        }
        return item;
      });
      if (needsUpdate) {
        localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(updatedItems));
        items = localStorage.getItem(STORAGE_KEYS.ITEMS);
      }
    }
    return items ? JSON.parse(items) : [];
  },

  seedInitialData() {
    const today = new Date();
    const formatDate = (daysAgo) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().split('T')[0];
    };

    const initialItems = [
      {
        id: (Date.now() - 1000).toString(),
        type: 'lost',
        title: 'Blue Airpods Pro Case',
        category: 'Electronics',
        date: formatDate(2),
        location: 'Main Library, 2nd Floor',
        description: 'Lost my blue silicone case for Airpods Pro. Contains the left earbud only. Please contact if found!',
        contact: 'student@vishnu.edu.in',
        image: 'assets/blue_airpods_case_1774500492763.png',
        status: 'open',
        postedBy: 'student@vishnu.edu.in'
      },
      {
        id: (Date.now() - 2000).toString(),
        type: 'found',
        title: 'Black Casio Watch',
        category: 'Clothing',
        date: formatDate(1),
        location: 'Canteen near Block B',
        description: 'Found a black digital watch on the table near the entrance.',
        contact: 'admin@vishnu.edu.in',
        image: 'assets/black_casio_watch_1774500509540.png',
        status: 'open',
        postedBy: 'admin@vishnu.edu.in'
      },
      {
        id: (Date.now() - 3000).toString(),
        type: 'lost',
        title: 'Physics Textbook',
        category: 'Other',
        date: formatDate(5),
        location: 'Classroom 302 Physics Block',
        description: 'Resnick Halliday Physics textbook. Has some highlighted notes in Chapter 4.',
        contact: 'student@vishnu.edu.in',
        image: 'assets/physics_textbook_1774500544792.png',
        status: 'resolved',
        postedBy: 'student@vishnu.edu.in'
      }
    ];
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(initialItems));
  },

  saveItem(item) {
    const items = this.getItems();
    // Add metadata
    item.id = Date.now().toString();
    item.status = 'open'; // or 'resolved'
    item.postedBy = this.getUser()?.email || 'unknown';
    
    items.unshift(item); // Add to beginning (newest first)
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
    return item;
  },

  updateItemStatus(id, newStatus) {
    const items = this.getItems();
    const itemIndex = items.findIndex(i => i.id === id);
    if (itemIndex > -1) {
      items[itemIndex].status = newStatus;
      localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
      return true;
    }
    return false;
  },

  deleteItem(id) {
    const items = this.getItems();
    const filteredItems = items.filter(i => i.id !== id);
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(filteredItems));
  },

  getItemById(id) {
    const items = this.getItems();
    return items.find(i => i.id === id);
  },

  getStats() {
    const items = this.getItems();
    return {
      totalLost: items.filter(i => i.type === 'lost').length,
      totalFound: items.filter(i => i.type === 'found').length,
      resolved: items.filter(i => i.status === 'resolved').length
    };
  }
};

window.StorageService = StorageService;
