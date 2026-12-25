// Dark Mode Management
// A browser that blocks site storage throws on any access. The theme then
// follows the system setting and a manual choice lasts for one page.
let pageTheme = null;

function readTheme() {
    try {
        return localStorage.getItem('theme') || pageTheme;
    } catch {
        return pageTheme;
    }
}

function saveTheme(theme) {
    pageTheme = theme;
    try {
        localStorage.setItem('theme', theme);
    } catch {
        // Nothing to save to; the page keeps the choice until it is left.
    }
}

function initDarkMode() {
    const currentTheme = readTheme();
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    if (currentTheme === 'dark' || (!currentTheme && prefersDarkScheme.matches)) {
        document.body.classList.add('dark-mode');
        updateDarkModeToggle(true);
    } else {
        updateDarkModeToggle(false);
    }
    
    // Wait for DOM and add toggle if missing (now handles mobile too)
    function addToggleIfNeeded() {
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu && !document.querySelector('.dark-mode-toggle')) {
            const toggleLi = document.createElement('li');
            toggleLi.innerHTML = '<button class="dark-mode-toggle" aria-label="Dark mode"><i class="fas fa-moon dark-mode-icon"></i></button>';
            navMenu.appendChild(toggleLi);
            document.querySelector('.dark-mode-toggle').addEventListener('click', toggleDarkMode);
            // The theme class is set before this button exists, so sync it now.
            updateDarkModeToggle(document.body.classList.contains('dark-mode'));
        }
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addToggleIfNeeded);
    } else {
        addToggleIfNeeded();
    }
    
    updateNavbarBackground(); // Initial navbar update
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    saveTheme(isDarkMode ? 'dark' : 'light');
    updateDarkModeToggle(isDarkMode);
    updateNavbarBackground(); // Ensure immediate theme update on nav
}

function updateDarkModeToggle(isDarkMode) {
    const icon = document.querySelector('.dark-mode-icon');
    if (icon) {
        icon.className = `fas ${isDarkMode ? 'fa-sun' : 'fa-moon'} dark-mode-icon`;
    }
    const toggle = document.querySelector('.dark-mode-toggle');
    if (toggle) {
        toggle.setAttribute('aria-pressed', String(isDarkMode));
    }
}

// Mobile Menu Toggle
function initMobileMenu() {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-menu a');

    if (!menuToggle || !navMenu) return;

    function setMenuOpen(open) {
        navMenu.classList.toggle('active', open);
        menuToggle.classList.toggle('active', open);
        menuToggle.setAttribute('aria-expanded', String(open));
    }

    menuToggle.addEventListener('click', (e) => {
        e.stopPropagation();  // Prevent bubbling to document click handler
        setMenuOpen(!navMenu.classList.contains('active'));
    });

    // Close menu on link click
    navLinks.forEach(link => {
        link.addEventListener('click', () => setMenuOpen(false));
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
        if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
            setMenuOpen(false);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('active')) {
            setMenuOpen(false);
            menuToggle.focus();
        }
    });
}

// Navbar Scroll Effect (Theme-Aware)
function updateNavbarBackground() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    const scrollTop = window.pageYOffset;
    if (scrollTop > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
}

window.addEventListener('scroll', updateNavbarBackground);

// EmailJS Form Handling
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    if (!contactForm) return;

    const submitButton = contactForm.querySelector('button[type="submit"]');
    const requiredFields = contactForm.querySelectorAll('[required]');
    const SEND_TIMEOUT_MS = 15000;

    // "required" accepts a field holding only spaces, so check the trimmed text.
    requiredFields.forEach(field => {
        field.addEventListener('input', () => field.setCustomValidity(''));
    });

    contactForm.addEventListener('submit', function(event) {
        event.preventDefault();

        requiredFields.forEach(field => {
            field.setCustomValidity(field.value.trim() ? '' : 'Please fill out this field.');
        });
        if (!contactForm.reportValidity()) return;

        // The EmailJS script loads on its own and can be blocked by school
        // filters or ad blockers, so look for it only when a message is sent.
        if (typeof emailjs === 'undefined') {
            showSuccessMessage('Message not sent: the email service did not load. Please reach me on LinkedIn instead.', true);
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = 'Sending...';
        let timer;
        let timedOut = false;
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => {
                timedOut = true;
                reject(new Error('send timed out'));
            }, SEND_TIMEOUT_MS);
        });
        // Called inside a promise so that a throw from the service's script
        // also ends in the failure notice.
        const send = Promise.resolve().then(() => emailjs.sendForm('service_mdo0jec', 'template_2vv226u', this, 'H0eVtHxxPc_vQJUP2'));

        Promise.race([send, timeout])
            .then(() => {
                showSuccessMessage('Message sent. Thanks for reaching out!');
                contactForm.reset();
            })
            .catch((error) => {
                console.error('EmailJS send failed:', error);
                // A send that got no answer cannot be cancelled and may still
                // arrive, so the notice does not say it failed.
                showSuccessMessage(timedOut
                    ? 'No answer from the email service, so your message may not have been sent. Please reach me on LinkedIn.'
                    : 'Message not sent. Please try again, or reach me on LinkedIn.', true);
            })
            .finally(() => {
                clearTimeout(timer);
                submitButton.disabled = false;
                submitButton.textContent = 'Send Message';
            });
    });

    // The button starts disabled in the page, so a form whose script never
    // ran cannot submit the visitor's text into the address bar.
    submitButton.disabled = false;
}

// Existing Discord Popup (Enhanced for Social Button)
function showDiscordPopup(username) {
    if (document.querySelector('.discord-popup-overlay')) return;

    const opener = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'discord-popup-overlay';
    const popup = document.createElement('div');
    popup.className = 'discord-popup';
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    popup.setAttribute('aria-labelledby', 'discord-title');
    popup.innerHTML = `
        <h3 id="discord-title">My Discord</h3>
        <p>Username: ${username}</p>
        <button id="copy-discord">Copy Username</button>
        <button id="close-popup">Close</button>
    `;
    overlay.appendChild(popup);
    document.body.appendChild(overlay);
    // Shown at once: a hidden box cannot take focus, and the popup has no fade.
    overlay.classList.add('show');

    const copyButton = popup.querySelector('#copy-discord');
    const closeButton = popup.querySelector('#close-popup');

    function closePopup() {
        document.removeEventListener('keydown', onKeydown);
        overlay.remove();
        if (opener instanceof HTMLElement) opener.focus();
    }

    // The popup has two controls; Tab moves between them and never reaches
    // the page behind.
    function onKeydown(e) {
        if (e.key === 'Escape') {
            closePopup();
        } else if (e.key === 'Tab') {
            e.preventDefault();
            (document.activeElement === copyButton ? closeButton : copyButton).focus();
        }
    }

    // A page that is not served over https has no clipboard, and a browser
    // can refuse the write; both end in the same message.
    copyButton.addEventListener('click', () => {
        Promise.resolve()
            .then(() => navigator.clipboard.writeText(username))
            .then(() => {
                copyButton.textContent = 'Copied!';
                setTimeout(() => copyButton.textContent = 'Copy Username', 2000);
            })
            .catch(() => {
                copyButton.textContent = 'Copy failed. Select the name above.';
            });
    });

    closeButton.addEventListener('click', closePopup);

    // Close on overlay click
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closePopup();
    });

    document.addEventListener('keydown', onKeydown);
    copyButton.focus();
}

function showSuccessMessage(message = 'Message sent.', isError = false) {
    // Remove existing message if any
    const existing = document.querySelector('.success-message');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = isError ? 'success-message error-message' : 'success-message';
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.textContent = message;
    document.body.appendChild(toast);

    // Show animation
    requestAnimationFrame(() => toast.classList.add('show'));

    // Auto-hide; errors stay up longer so they can be read
    setTimeout(() => {
        toast.classList.add('slideOutRight');
        setTimeout(() => toast.remove(), 300);
    }, isError ? 6000 : 3000);
}

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    initDarkMode();
    initMobileMenu();
    updateNavbarBackground(); // New: Init mobile menu
    initContactForm();
    // Listen for theme changes from system
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!readTheme()) {
            document.body.classList.toggle('dark-mode', e.matches);
            updateDarkModeToggle(e.matches);
            updateNavbarBackground();
        }
    });
});