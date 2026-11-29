/**
 * Initializes the mobile hamburger navigation drawer.
 */
export function initMobileNav() {
    const navToggle = document.getElementById('nav-toggle');
    const mobileNavOverlay = document.getElementById('mobile-nav-overlay');
    if (!navToggle || !mobileNavOverlay) {
        return;
    }

    const closeMobileNav = () => {
        mobileNavOverlay.classList.add('hidden');
        mobileNavOverlay.setAttribute('aria-hidden', 'true');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = '☰';
        document.body.style.overflow = '';
    };

    navToggle.addEventListener('click', () => {
        const isOpen = !mobileNavOverlay.classList.contains('hidden');
        if (isOpen) {
            closeMobileNav();
            return;
        }
        mobileNavOverlay.classList.remove('hidden');
        mobileNavOverlay.setAttribute('aria-hidden', 'false');
        navToggle.setAttribute('aria-expanded', 'true');
        navToggle.textContent = '✕';
        document.body.style.overflow = 'hidden';
    });

    mobileNavOverlay.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMobileNav);
    });
}

/**
 * Reveals [data-reveal] sections smoothly on scroll.
 */
export function initScrollReveal() {
    const revealElements = document.querySelectorAll('[data-reveal]');
    if (revealElements.length === 0) {
        return;
    }

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08 }
        );
        revealElements.forEach((el) => observer.observe(el));
    } else {
        revealElements.forEach((el) => el.classList.add('is-visible'));
    }
}
