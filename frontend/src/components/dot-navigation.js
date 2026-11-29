import { escapeHtml } from '../utils/sanitize.js';

const NAV_ITEMS = [
    { id: 'hero', label: 'ГЛАВНАЯ' },
    { id: 'catalog-section', label: 'ТОРТЫ' },
    { id: 'about-section', label: 'О НАС' },
    { id: 'fillings-section', label: 'НАЧИНКИ' },
    { id: 'reviews-section', label: 'ОТЗЫВЫ' },
    { id: 'order-section', label: 'ЗАКАЗ' }
];

/**
 * Vertical dot-navigation module for index page sections.
 */
export function initDotNavigation() {
    const sections = NAV_ITEMS
        .map((item) => ({
            ...item,
            el: document.getElementById(item.id)
        }))
        .filter((item) => item.el !== null);

    if (sections.length === 0) {
        return;
    }

    document.body.classList.add('has-dot-nav');

    const nav = document.createElement('nav');
    nav.className = 'dot-navigation';
    nav.setAttribute('aria-label', 'Навигация по секциям');

    const list = document.createElement('ul');
    list.className = 'dot-navigation__list';

    const itemLinks = new Map();
    let activeId = null;

    function setActiveSection(id) {
        if (activeId === id) {
            return;
        }
        activeId = id;

        itemLinks.forEach((link, key) => {
            const isActive = key === id;
            link.classList.toggle('is-active', isActive);
            if (isActive) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    sections.forEach((section) => {
        const li = document.createElement('li');
        li.className = 'dot-navigation__item';

        const link = document.createElement('a');
        link.href = `#${section.id}`;
        link.className = 'dot-navigation__link';
        link.dataset.target = section.id;
        link.setAttribute('aria-label', section.label);

        link.innerHTML = `
            <span class="dot-navigation__dot" aria-hidden="true">
                <span class="dot-navigation__dot-core"></span>
            </span>
            <span class="dot-navigation__label">${escapeHtml(section.label)}</span>
        `;

        link.addEventListener('click', (e) => {
            e.preventDefault();
            setActiveSection(section.id);
            section.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        li.appendChild(link);
        list.appendChild(li);
        itemLinks.set(section.id, link);
    });

    nav.appendChild(list);
    document.body.appendChild(nav);

    const visibleRatios = new Map();

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        visibleRatios.set(entry.target.id, entry.intersectionRatio);
                    } else {
                        visibleRatios.delete(entry.target.id);
                    }
                });

                if (visibleRatios.size > 0) {
                    let bestId = null;
                    let bestRatio = -1;
                    visibleRatios.forEach((ratio, id) => {
                        if (ratio > bestRatio) {
                            bestRatio = ratio;
                            bestId = id;
                        }
                    });
                    if (bestId) {
                        setActiveSection(bestId);
                    }
                }
            },
            {
                root: null,
                rootMargin: '-20% 0px -30% 0px',
                threshold: [0, 0.15, 0.35, 0.6, 0.85]
            }
        );

        sections.forEach((section) => observer.observe(section.el));
    }

    let scrollTicking = false;
    window.addEventListener(
        'scroll',
        () => {
            if (scrollTicking) {
                return;
            }
            scrollTicking = true;
            requestAnimationFrame(() => {
                scrollTicking = false;
                const firstTop = sections[0].el.getBoundingClientRect().top;
                if (firstTop > window.innerHeight * 0.72) {
                    setActiveSection(null);
                }
            });
        },
        { passive: true }
    );
}
