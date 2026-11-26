/**
 * Isomer Oil — cinematic homepage
 * 1) Gates open → enter factory (timed)
 * 2) Scroll-cinema: production → reservoir → loading → АЗС
 */
(function () {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compactMobile = window.matchMedia('(max-width: 991.98px)').matches;
    const body = document.body;

    /* ---------- Entrance ---------- */
    (function initEntrance() {
        const hero = document.getElementById('cinematic-hero');
        if (!hero) return;

        const skipBtn = document.getElementById('cine-skip');
        const SESSION_KEY = 'isomer_cine_seen';

        const finish = () => {
            hero.classList.remove('is-playing');
            hero.classList.add('is-entered');
            body.classList.remove('cine-locked');
            body.classList.add('cine-ready');
            if (skipBtn) skipBtn.hidden = true;
            try {
                sessionStorage.setItem(SESSION_KEY, '1');
            } catch (_) { /* ignore */ }
        };

        const play = () => {
            body.classList.add('cine-locked');
            hero.classList.add('is-playing');
            if (skipBtn) skipBtn.hidden = false;

            const steps = [
                { t: 80, cls: 'shot-approach' },
                { t: 900, cls: 'shot-gates' },
                { t: 2200, cls: 'shot-clear' },
                { t: 3400, cls: 'shot-brand' },
                { t: 4600, cls: 'shot-cta' },
                { t: 5200, done: true },
            ];

            const timers = [];
            steps.forEach((step) => {
                timers.push(
                    window.setTimeout(() => {
                        if (step.cls) hero.classList.add(step.cls);
                        if (step.done) finish();
                    }, step.t)
                );
            });

            hero._cineTimers = timers;
        };

        const cancelTimers = () => {
            (hero._cineTimers || []).forEach((id) => clearTimeout(id));
            hero._cineTimers = [];
        };

        const skip = () => {
            cancelTimers();
            ['shot-approach', 'shot-gates', 'shot-clear', 'shot-brand', 'shot-cta'].forEach((c) =>
                hero.classList.add(c)
            );
            finish();
        };

        if (skipBtn) skipBtn.addEventListener('click', skip);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && hero.classList.contains('is-playing')) skip();
        });

        let seen = false;
        try {
            seen = sessionStorage.getItem(SESSION_KEY) === '1';
        } catch (_) {
            seen = false;
        }

        if (reduced || seen) {
            hero.classList.add(
                'shot-approach',
                'shot-gates',
                'shot-clear',
                'shot-brand',
                'shot-cta',
                'is-entered'
            );
            body.classList.add('cine-ready');
            return;
        }

        requestAnimationFrame(() => requestAnimationFrame(play));

        window.setTimeout(() => {
            if (!body.classList.contains('cine-ready')) skip();
        }, 8000);
    })();

    /* ---------- Scroll cinema (video scrub + ambient) ---------- */
    (function initOilFilm() {
        const root = document.getElementById('plant-story');
        const stage = document.getElementById('oil-film-stage');
        if (!root || !stage) return;

        const shots = Array.from(stage.querySelectorAll('[data-film-shot]'));
        const videos = shots.map((s) => s.querySelector('video'));
        const beats = Array.from(stage.querySelectorAll('[data-film-beat]'));
        const copyEl = document.getElementById('oil-film-copy');
        const eyebrowEl = document.getElementById('oil-film-eyebrow');
        const titleEl = document.getElementById('oil-film-title');
        const lineEl = document.getElementById('oil-film-line');
        const numEl = document.getElementById('oil-film-num');
        const phaseEl = document.getElementById('oil-film-phase');
        const factsEl = document.getElementById('oil-film-facts');
        const barEl = document.getElementById('oil-film-progress-bar');
        const soundBtn = document.getElementById('oil-film-sound');

        const CARDS = [
            {
                eyebrow: 'Шаг 01 · Приём',
                phase: 'Вы у приёмного узла',
                title: 'Вы у приёмного узла',
                line: 'Перед вами коллектор: нефть уже в трубах. Давление, объём и качество снимаются здесь — до входа в цех.',
                facts: ['Контроль объёма', 'Проба качества', 'Подача в цех'],
                num: '01',
            },
            {
                eyebrow: 'Шаг 02 · Переработка',
                phase: 'У колонны переработки',
                title: 'Вы у колонны',
                line: 'Сырьё поднимается по технологической схеме. Здесь фракции разделяются — бензин рождается над вами.',
                facts: ['Дистилляция', 'Фракции', 'Режим колонны'],
                num: '02',
            },
            {
                eyebrow: 'Шаг 03 · Резервуар',
                phase: 'У стенки резервуара',
                title: 'Закачка в резервуар',
                line: 'Готовый продукт идёт по магистрали прямо в ёмкость. Вы стоите у точки входа — топливо накапливается.',
                facts: ['Трубопровод', 'Закачка', 'Учёт остатка'],
                num: '03',
            },
            {
                eyebrow: 'Шаг 04 · Налив',
                phase: 'На эстакаде налива',
                title: 'Рукав на люке',
                line: 'Из резервуара поток выходит на эстакаду. Рукав стыкуется с цистерной — бензовоз принимает объём.',
                facts: ['Стыковка', 'Налив', 'Пломба'],
                num: '04',
            },
            {
                eyebrow: 'Шаг 05 · Доставка',
                phase: 'В пути с грузом',
                title: 'Вы едете с топливом',
                line: 'Цистерна заполнена. Маршрут открыт — продукт уходит с завода к сети АЗС и партнёрам.',
                facts: ['Маршрут', 'Контроль груза', 'Срок'],
                num: '05',
            },
            {
                eyebrow: 'Шаг 06 · АЗС',
                phase: 'На территории АЗС',
                title: 'Прибытие на АЗС',
                line: 'Бензовоз сдаёт продукт в ёмкости станции. Отсюда топливо идёт в колонку — к конечному потребителю.',
                facts: ['Слив', 'Резерв АЗС', 'В колонку'],
                num: '06',
            },
        ];

        const N = Math.max(shots.length, 1);
        let current = -1;
        let ticking = false;
        let inView = false;
        let soundOn = false;
        let audioCtx = null;
        let masterGain = null;
        let noiseNode = null;
        let oscillators = [];

        const clamp01 = (n) => Math.min(1, Math.max(0, n));

        const renderFacts = (facts) => {
            if (!factsEl) return;
            factsEl.innerHTML = '';
            (facts || []).forEach((f) => {
                const li = document.createElement('li');
                li.textContent = f;
                factsEl.appendChild(li);
            });
        };

        const scrubVideo = (index, local) => {
            videos.forEach((vid, i) => {
                if (!vid) return;
                if (i !== index) {
                    if (!vid.paused) vid.pause();
                    return;
                }
                const apply = () => {
                    const d = vid.duration;
                    if (!d || !isFinite(d)) return;
                    const t = clamp01(local) * Math.max(0, d - 0.05);
                    if (Math.abs(vid.currentTime - t) > 0.04) {
                        try {
                            vid.currentTime = t;
                        } catch (_) { /* ignore seek race */ }
                    }
                };
                if (vid.readyState >= 1) apply();
                else vid.addEventListener('loadedmetadata', apply, { once: true });
            });
        };

        const setShot = (index, local) => {
            root.style.setProperty('--film-shot-local', String(local));
            scrubVideo(index, local);

            if (index === current) return;
            current = index;

            shots.forEach((shot, i) => {
                const on = i === index;
                shot.classList.toggle('is-active', on);
                shot.classList.toggle('is-leaving', !on && Math.abs(i - index) === 1);
            });

            // Preload neighbours
            [index - 1, index, index + 1].forEach((i) => {
                const v = videos[i];
                if (v && v.preload !== 'auto') v.preload = 'auto';
            });

            beats.forEach((m) => {
                const i = Number(m.getAttribute('data-film-beat'));
                m.classList.toggle('is-active', i === index);
                m.classList.toggle('is-done', i < index);
            });

            const card = CARDS[index] || CARDS[0];
            const apply = () => {
                if (eyebrowEl) eyebrowEl.textContent = card.eyebrow;
                if (titleEl) titleEl.textContent = card.title;
                if (lineEl) lineEl.textContent = card.line;
                if (numEl) numEl.textContent = card.num;
                if (phaseEl) phaseEl.textContent = card.phase;
                renderFacts(card.facts);
                if (copyEl) copyEl.classList.remove('is-updating');
            };

            if (reduced) {
                apply();
                return;
            }

            if (copyEl) copyEl.classList.add('is-updating');
            window.setTimeout(apply, 160);
        };

        const ensureAudio = () => {
            if (audioCtx) return;
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            audioCtx = new AC();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = 0;
            masterGain.connect(audioCtx.destination);

            // Soft industrial bed: filtered noise + low drones
            const bufferSize = audioCtx.sampleRate * 2;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
            noiseNode = audioCtx.createBufferSource();
            noiseNode.buffer = buffer;
            noiseNode.loop = true;
            const noiseFilter = audioCtx.createBiquadFilter();
            noiseFilter.type = 'lowpass';
            noiseFilter.frequency.value = 420;
            const noiseGain = audioCtx.createGain();
            noiseGain.gain.value = 0.045;
            noiseNode.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(masterGain);
            noiseNode.start();

            [55, 82.5, 110].forEach((freq, i) => {
                const osc = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                osc.type = i === 0 ? 'sine' : 'triangle';
                osc.frequency.value = freq;
                g.gain.value = i === 0 ? 0.028 : 0.012;
                osc.connect(g);
                g.connect(masterGain);
                osc.start();
                oscillators.push(osc);
            });
        };

        const setSound = (on) => {
            soundOn = on;
            if (soundBtn) {
                soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
                const label = soundBtn.querySelector('.oil-film-sound-label');
                if (label) label.textContent = on ? 'Звук вкл' : 'Звук';
            }
            if (!on) {
                if (masterGain && audioCtx) {
                    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
                    masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.35);
                }
                return;
            }
            ensureAudio();
            if (!audioCtx || !masterGain) return;
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const target = inView ? 1 : 0;
            masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
            masterGain.gain.linearRampToValueAtTime(target * 0.85, audioCtx.currentTime + 0.45);
        };

        const updateAmbientLevel = () => {
            if (!soundOn || !masterGain || !audioCtx) return;
            const target = inView ? 0.85 : 0;
            masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
            masterGain.gain.linearRampToValueAtTime(target, audioCtx.currentTime + 0.4);
        };

        if (soundBtn) {
            soundBtn.addEventListener('click', () => setSound(!soundOn));
        }

        const update = () => {
            ticking = false;
            const rect = root.getBoundingClientRect();
            const total = root.offsetHeight - window.innerHeight;
            let p = 0;
            if (total > 0) {
                p = clamp01(Math.min(Math.max(-rect.top, 0), total) / total);
            } else {
                p = 1;
            }

            const wasInView = inView;
            inView = rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.15;
            if (wasInView !== inView) updateAmbientLevel();

            root.style.setProperty('--film-progress', String(p));
            if (barEl) barEl.style.width = `${(p * 100).toFixed(2)}%`;

            const scaled = p * N;
            let index = Math.min(N - 1, Math.floor(scaled));
            let local = scaled - index;
            if (p >= 0.999) {
                index = N - 1;
                local = 1;
            }

            setShot(index, local);
        };

        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        };

        if (reduced || compactMobile) {
            root.style.setProperty('--film-progress', '1');
            root.style.setProperty('--film-shot-local', '1');
            if (barEl) barEl.style.width = '100%';
            shots.forEach((s) => s.classList.add('is-active'));
            // Show posters as a compact stacked gallery on phones.
            videos.forEach((vid) => {
                if (!vid) return;
                vid.pause();
                vid.removeAttribute('autoplay');
                if (compactMobile) {
                    vid.preload = 'none';
                    try {
                        vid.load();
                    } catch (_) { /* ignore */ }
                }
            });
            setShot(0, 1);
            if (soundBtn) soundBtn.hidden = true;
            return;
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        update();
    })();
})();
