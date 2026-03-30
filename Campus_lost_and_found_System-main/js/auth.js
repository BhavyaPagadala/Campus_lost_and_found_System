// auth.js

/**
 * Handles authentication logic, login validation, and page protection.
 */

const VALID_DOMAIN = '@vishnu.edu.in';
const LOGIN_PAGE = 'login.html';
const DASHBOARD_PAGE = 'index.html';

const AuthService = {
  
  /**
   * Initializes auth state for a page. Checks if user is logged in.
   * If on a protected page and not logged in, redirects to login.
   * If on login page and logged in, redirects to dashboard.
   */
  init() {
    const user = window.StorageService.getUser();
    const pathParts = window.location.pathname.split('/');
    let currentPage = pathParts.pop() || 'index.html';
    
    // Support for Vercel Clean URLs (where .html is dropped)
    if (!currentPage.includes('.') && currentPage !== '') {
      currentPage = currentPage + '.html';
    }
    if (currentPage === '') currentPage = 'index.html';

    const isLoginPage = currentPage === LOGIN_PAGE;

    if (!user || !user.isLoggedIn) {
      if (!isLoginPage) {
        window.location.href = LOGIN_PAGE;
      }
    } else {
      if (isLoginPage) {
        window.location.href = DASHBOARD_PAGE;
      } else {
        // Render user email in UI if element exists
        const emailElements = document.querySelectorAll('.user-email-display');
        emailElements.forEach(el => {
          el.textContent = user.email;
        });
      }
    }
  },

  /**
   * Validates email format and domain.
   */
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { isValid: false, message: 'Invalid email format.' };
    }
    
    if (!email.toLowerCase().endsWith(VALID_DOMAIN)) {
      return { isValid: false, message: `Access restricted to ${VALID_DOMAIN} domains only.` };
    }

    return { isValid: true };
  },

  /**
   * Attempts to log in a user.
   */
  login(email) {
    const validation = this.validateEmail(email);
    if (validation.isValid) {
      window.StorageService.saveUser(email.toLowerCase());
      window.location.href = DASHBOARD_PAGE;
      return true;
    }
    return validation;
  },

  /**
   * Logs out the user.
   */
  logout() {
    window.StorageService.removeUser();
    window.location.href = LOGIN_PAGE;
  },

  /**
   * Returns current user
   */
  getCurrentUser() {
    return window.StorageService.getUser();
  }
};

window.AuthService = AuthService;
