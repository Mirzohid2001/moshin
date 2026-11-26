/**
 * Isomer Oil — light motion layer (no covering 3D blob)
 * Lenis + kinetic type only, until we pick the real Oryzo direction.
 */
(function () {
    'use strict';
    const body = document.body;
    if (!body.classList.contains('cine-home')) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compactMobile = window.matchMedia('(max-width: 991.98px)').matches;
    const LenisCtor = window.Lenis;

    if (!reduced && !compactMobile && typeof LenisCtor === 'function') {
        const lenis = new LenisCtor({
            duration: 1.15,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
        });
        const raf = (time) => {
            lenis.raf(time);
            requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
        body.classList.add('has-lenis');
    }

    const splitLetters = (el) => {
        if (!el || el.dataset.split === '1') return;
        const text = el.textContent.trim();
        if (!text) return;
        el.textContent = '';
        el.classList.add('oil-kinetic');
        Array.from(text).forEach((ch, i) => {
            const span = document.createElement('span');
            span.className = 'oil-kinetic-char';
            span.style.setProperty('--i', String(i));
            span.textContent = ch === ' ' ? '\u00a0' : ch;
            el.appendChild(span);
        });
        el.dataset.split = '1';
    };

    const playKinetic = (el) => {
        if (!el) return;
        el.classList.remove('is-in');
        void el.offsetWidth;
        el.classList.add('is-in');
    };

    document.querySelectorAll('.cine-brand-line').forEach(splitLetters);

    const hero = document.getElementById('cinematic-hero');
    if (hero) {
        const kick = () => {
            if (hero.classList.contains('shot-brand') || hero.classList.contains('is-entered')) {
                document.querySelectorAll('.cine-brand .oil-kinetic').forEach(playKinetic);
            }
        };
        new MutationObserver(kick).observe(hero, { attributes: true, attributeFilter: ['class'] });
        kick();
        window.setTimeout(kick, 800);
    }

    const titleEl = document.getElementById('oil-film-title');
    let last = '';
    const syncTitle = () => {
        if (!titleEl) return;
        const t = titleEl.textContent.trim();
        if (!t || t === last) return;
        last = t;
        titleEl.dataset.split = '';
        splitLetters(titleEl);
        playKinetic(titleEl);
    };
    window.addEventListener('scroll', syncTitle, { passive: true });
    const film = document.getElementById('plant-story');
    if (film) {
        new MutationObserver(syncTitle).observe(film, {
            attributes: true,
            subtree: true,
            attributeFilter: ['class'],
        });
    }
})();
