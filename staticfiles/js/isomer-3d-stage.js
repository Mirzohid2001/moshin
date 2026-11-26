/**
 * Isomer Oil — premium product stages (same craft as fuel-product)
 * scenes: nozzle | plant | contact | partners
 */
(function () {
    'use strict';
    const THREE = window.THREE;
    if (!THREE) {
        console.warn('[isomer] THREE missing');
        return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const Phys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

    function makeEnv() {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        const faces = [];
        [
            ['#1a2230', '#3a2818'],
            ['#121820', '#2a1a10'],
            ['#ffb060', '#6a3a18'],
            ['#0a0e14', '#1a1210'],
            ['#243040', '#4a3018'],
            ['#182028', '#3a2414'],
        ].forEach(([a, b], fi) => {
            const g = ctx.createLinearGradient(0, 0, 0, 512);
            g.addColorStop(0, a);
            g.addColorStop(1, b);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 512, 512);
            const rg = ctx.createRadialGradient(160, 120, 12, 200, 150, 260);
            rg.addColorStop(0, 'rgba(255,200,110,0.55)');
            rg.addColorStop(0.45, 'rgba(255,140,60,0.18)');
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg;
            ctx.fillRect(0, 0, 512, 512);
            ctx.fillStyle = 'rgba(255,245,220,0.14)';
            for (let i = 0; i < 7; i++) {
                const x = 48 + ((i * 67 + fi * 19) % 420);
                ctx.fillRect(x, 0, 5 + (i % 2), 512);
            }
            faces.push(c.toDataURL());
        });
        const tex = new THREE.CubeTextureLoader().load(faces);
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    function createMats(env) {
        const mk = (o) =>
            new Phys(
                Object.assign(
                    {
                        envMap: env,
                        envMapIntensity: 1.2,
                    },
                    o
                )
            );
        return {
            mk,
            steel: mk({
                color: '#9aa3b0',
                metalness: 0.95,
                roughness: 0.22,
                clearcoat: 0.35,
                clearcoatRoughness: 0.35,
            }),
            dark: mk({ color: '#232830', metalness: 0.9, roughness: 0.32 }),
            amber: mk({
                color: '#f0a040',
                metalness: 0.65,
                roughness: 0.18,
                emissive: '#ff6a1a',
                emissiveIntensity: 0.35,
                clearcoat: 0.6,
                clearcoatRoughness: 0.2,
            }),
            rubber: mk({ color: '#14161a', metalness: 0.08, roughness: 0.78, envMapIntensity: 0.35 }),
            chrome: mk({
                color: '#e8eef6',
                metalness: 1,
                roughness: 0.08,
                envMapIntensity: 1.6,
                clearcoat: 1,
                clearcoatRoughness: 0.08,
            }),
            white: mk({
                color: '#efeae2',
                metalness: 0.55,
                roughness: 0.28,
                clearcoat: 0.4,
                clearcoatRoughness: 0.3,
            }),
            glass: mk({
                color: '#5a7a9a',
                metalness: 0.7,
                roughness: 0.12,
                transparent: true,
                opacity: 0.8,
                envMapIntensity: 1.3,
            }),
        };
    }

    function clone(m) {
        return m.clone();
    }

    /* —— Premium builders (ported from fuel-product craft) —— */

    function buildNozzle(M) {
        const g = new THREE.Group();
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.58), clone(M.dark));
        handle.position.set(0, 0.15, 0);
        g.add(handle);
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.95, 28), clone(M.rubber));
        grip.rotation.z = Math.PI / 2;
        grip.position.set(-0.05, -0.15, 0.3);
        g.add(grip);
        const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.08), clone(M.steel));
        trigger.position.set(0.05, -0.2, 0.44);
        trigger.rotation.x = -0.25;
        g.add(trigger);
        const bodyBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.27, 0.9, 40), clone(M.chrome));
        bodyBarrel.rotation.z = Math.PI / 2;
        bodyBarrel.position.set(0.58, 0.55, 0);
        g.add(bodyBarrel);
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.145, 0.75, 32), clone(M.steel));
        tip.rotation.z = Math.PI / 2;
        tip.position.set(1.25, 0.55, 0);
        g.add(tip);
        const tipEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 24), clone(M.amber));
        tipEnd.rotation.z = Math.PI / 2;
        tipEnd.position.set(1.7, 0.55, 0);
        g.add(tipEnd);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 14, 40), clone(M.amber));
        ring.rotation.y = Math.PI / 2;
        ring.position.set(0.9, 0.55, 0);
        g.add(ring);
        const hoseCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.15, -0.55, 0.05),
            new THREE.Vector3(-0.6, -1.0, 0.25),
            new THREE.Vector3(-0.95, -0.65, 0.5),
            new THREE.Vector3(-1.2, -0.1, 0.35),
            new THREE.Vector3(-1.08, 0.5, 0.08),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 72, 0.08, 16, false), clone(M.rubber)));
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.9, 28), clone(M.steel));
        pipe.position.set(-1.08, 1.25, 0.05);
        g.add(pipe);
        const drop = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 28, 28),
            M.mk({
                color: '#2a1408',
                metalness: 0.45,
                roughness: 0.12,
                emissive: '#ff7a28',
                emissiveIntensity: 0.45,
                clearcoat: 1,
                clearcoatRoughness: 0.1,
            })
        );
        drop.position.set(2.0, 0.35, 0);
        drop.name = 'pulse';
        g.add(drop);
        g.position.set(0.55, -0.05, 0);
        g.scale.setScalar(0.92);
        return g;
    }

    function buildPlant(M) {
        const g = new THREE.Group();
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 3.4, 48), clone(M.steel));
        col.position.y = 0.45;
        g.add(col);
        for (let i = 0; i < 7; i++) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58 + i * 0.015, 0.028, 10, 40), clone(M.chrome));
            ring.rotation.x = Math.PI / 2;
            ring.position.y = -0.85 + i * 0.48;
            g.add(ring);
        }
        const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 40), clone(M.dark));
        platform.position.y = 0.9;
        g.add(platform);
        const rail = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.025, 8, 40), clone(M.amber));
        rail.rotation.x = Math.PI / 2;
        rail.position.y = 1.05;
        g.add(rail);
        for (let i = 0; i < 8; i++) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), clone(M.chrome));
            const a = (i / 8) * Math.PI * 2;
            post.position.set(Math.cos(a) * 0.9, 1.15, Math.sin(a) * 0.9);
            g.add(post);
        }
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.55, 24), clone(M.dark));
        top.position.y = 2.35;
        g.add(top);
        const flare = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 20, 20),
            M.mk({ color: '#ff8a30', emissive: '#ff6a1a', emissiveIntensity: 1.2, roughness: 0.3 })
        );
        flare.position.y = 2.75;
        flare.name = 'pulse';
        g.add(flare);

        // Companion tank for depth
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 40), clone(M.white));
        tank.position.set(1.55, -0.35, -0.35);
        g.add(tank);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.07, 40), clone(M.amber));
        band.position.copy(tank.position);
        g.add(band);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 16), clone(M.steel));
        pipe.rotation.z = 0.9;
        pipe.position.set(0.95, -0.45, -0.15);
        g.add(pipe);

        g.position.set(0.35, -0.35, 0);
        g.scale.setScalar(0.78);
        return g;
    }

    function buildContact(M) {
        // Loading arm — “reach out / connect”
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.15, 28), clone(M.dark));
        base.position.set(-0.4, -0.85, 0);
        g.add(base);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 28), clone(M.steel));
        post.position.set(-0.4, 0.4, 0);
        g.add(post);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.9, 20), clone(M.chrome));
        arm.rotation.z = Math.PI / 2;
        arm.position.set(0.45, 1.35, 0);
        g.add(arm);
        const joint = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), clone(M.amber));
        joint.position.set(-0.4, 1.35, 0);
        joint.name = 'pulse';
        g.add(joint);
        const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), clone(M.dark));
        elbow.position.set(1.35, 1.35, 0);
        g.add(elbow);
        const hoseCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(1.35, 1.25, 0),
            new THREE.Vector3(1.6, 0.75, 0.15),
            new THREE.Vector3(1.45, 0.2, 0.1),
            new THREE.Vector3(1.15, -0.4, 0),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 48, 0.065, 14, false), clone(M.rubber)));
        const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 28), clone(M.dark));
        hatch.position.set(1.15, -0.6, 0);
        g.add(hatch);
        const hatchRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 10, 28), clone(M.amber));
        hatchRing.rotation.x = Math.PI / 2;
        hatchRing.position.set(1.15, -0.52, 0);
        g.add(hatchRing);
        g.position.set(0.35, 0.05, 0);
        g.scale.setScalar(0.9);
        return g;
    }

    function buildPartners(M) {
        // Benzovoz — partnership as logistics network
        const g = new THREE.Group();
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 1.15), clone(M.dark));
        cab.position.set(-1.4, 0.2, 0);
        g.add(cab);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 1.0), clone(M.glass));
        glass.position.set(-1.22, 0.5, 0);
        g.add(glass);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 2.75, 48), clone(M.chrome));
        tank.rotation.z = Math.PI / 2;
        tank.position.set(0.55, 0.28, 0);
        g.add(tank);
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.2, 48), clone(M.amber));
        stripe.rotation.z = Math.PI / 2;
        stripe.position.set(0.55, 0.28, 0);
        stripe.name = 'pulse';
        g.add(stripe);
        [
            [-1.15, -0.42],
            [-0.3, -0.42],
            [0.75, -0.42],
            [1.55, -0.42],
        ].forEach(([x, y]) => {
            [-0.58, 0.58].forEach((z) => {
                const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 24), clone(M.rubber));
                tire.rotation.z = Math.PI / 2;
                tire.position.set(x, y, z);
                g.add(tire);
                const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 16), clone(M.chrome));
                rim.rotation.z = Math.PI / 2;
                rim.position.set(x, y, z);
                g.add(rim);
            });
        });
        g.position.set(0.4, 0.05, 0);
        g.scale.setScalar(0.88);
        return g;
    }

    // Aliases for older data-isomer-3d values
    const BUILDERS = {
        nozzle: buildNozzle,
        'fuel-can': buildNozzle,
        plant: buildPlant,
        contact: buildContact,
        partners: buildPartners,
    };

    function mountStage(root) {
        const canvas = root.querySelector('.i3d-canvas');
        if (!canvas) return;

        const sceneType = root.getAttribute('data-isomer-3d') || 'nozzle';
        const builder = BUILDERS[sceneType] || BUILDERS.nozzle;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({
                canvas,
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
            });
        } catch (err) {
            console.warn('[isomer] WebGL unavailable', err);
            root.classList.add('i3d-stage--fallback');
            return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setClearColor(0x000000, 0);
        if (renderer.outputColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;
        if (THREE.ACESFilmicToneMapping) {
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.3;
        }

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x0c1018, 0.04);
        const env = makeEnv();
        scene.environment = env;
        const M = createMats(env);

        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
        camera.position.set(0.35, 0.55, 5.4);

        scene.add(new THREE.AmbientLight(0x6a7a98, 0.42));
        scene.add(new THREE.HemisphereLight(0xffc090, 0x101820, 0.55));
        const key = new THREE.DirectionalLight(0xffe0b8, 2.7);
        key.position.set(4.2, 6.5, 3.5);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xff7a28, 1.5);
        rim.position.set(-4.5, 2.2, -3);
        scene.add(rim);
        const spot = new THREE.SpotLight(0xffb070, 2.0, 18, Math.PI / 5, 0.45, 1);
        spot.position.set(2.2, 5.2, 3.8);
        scene.add(spot);

        // Pedestal + contact shadow
        const plate = new THREE.Mesh(
            new THREE.CylinderGeometry(1.7, 1.8, 0.07, 56),
            M.mk({ color: '#1a2028', metalness: 0.85, roughness: 0.4 })
        );
        plate.position.y = -1.25;
        scene.add(plate);
        const ringA = new THREE.Mesh(
            new THREE.TorusGeometry(1.55, 0.018, 10, 56),
            M.mk({
                color: '#f0a040',
                emissive: '#ff6a1a',
                emissiveIntensity: 0.5,
                metalness: 0.7,
                roughness: 0.25,
            })
        );
        ringA.rotation.x = Math.PI / 2;
        ringA.position.y = -1.2;
        scene.add(ringA);
        const shadow = new THREE.Mesh(
            new THREE.CircleGeometry(1.4, 48),
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = -1.21;
        scene.add(shadow);

        // Sparks
        const sparks = [];
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.8 });
        for (let i = 0; i < 14; i++) {
            const s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), sparkMat.clone());
            s.userData = {
                phase: Math.random() * Math.PI * 2,
                r: 1.4 + Math.random() * 0.9,
                speed: 0.35 + Math.random() * 0.45,
                y: -0.2 + Math.random() * 1.6,
            };
            scene.add(s);
            sparks.push(s);
        }

        const product = builder(M);
        scene.add(product);

        const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
        const drag = { active: false, lx: 0, ly: 0, yaw: -0.5, pitch: 0.1, vx: 0, vy: 0 };

        canvas.addEventListener('pointerdown', (e) => {
            drag.active = true;
            drag.lx = e.clientX;
            drag.ly = e.clientY;
            drag.vx = 0;
            drag.vy = 0;
            canvas.classList.add('is-dragging');
            try {
                canvas.setPointerCapture(e.pointerId);
            } catch (_) { /* ignore */ }
        });
        const endDrag = (e) => {
            drag.active = false;
            canvas.classList.remove('is-dragging');
            try {
                canvas.releasePointerCapture(e.pointerId);
            } catch (_) { /* ignore */ }
        };
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);
        canvas.addEventListener(
            'pointermove',
            (e) => {
                const r = canvas.getBoundingClientRect();
                if (!r.width) return;
                pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
                pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
                if (drag.active) {
                    const dx = e.clientX - drag.lx;
                    const dy = e.clientY - drag.ly;
                    drag.lx = e.clientX;
                    drag.ly = e.clientY;
                    drag.vx = dx * 0.009;
                    drag.vy = dy * 0.0055;
                    drag.yaw += drag.vx;
                    drag.pitch = Math.max(-0.45, Math.min(0.45, drag.pitch + drag.vy));
                }
            },
            { passive: true }
        );

        const resize = () => {
            const w = Math.max(1, canvas.clientWidth || root.clientWidth || 640);
            const h = Math.max(1, canvas.clientHeight || root.clientHeight || 420);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        };
        resize();
        window.addEventListener('resize', resize, { passive: true });

        let visible = true;
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(
                (entries) => {
                    const e = entries[0];
                    visible = !!(e && (e.isIntersecting || e.intersectionRatio > 0));
                },
                { threshold: [0, 0.08], rootMargin: '120px 0px' }
            );
            io.observe(root);
        }

        const clock = new THREE.Clock();
        const baseY = product.position.y;
        const look = new THREE.Vector3(0.45, 0.15, 0);

        const tick = () => {
            requestAnimationFrame(tick);
            if (!visible && !drag.active) return;
            const t = clock.getElapsedTime();

            pointer.x += (pointer.tx - pointer.x) * 0.09;
            pointer.y += (pointer.ty - pointer.y) * 0.09;
            if (!drag.active) {
                drag.yaw += drag.vx;
                drag.pitch = Math.max(-0.45, Math.min(0.45, drag.pitch + drag.vy));
                drag.vx *= 0.93;
                drag.vy *= 0.91;
            }

            const auto = reduced ? 0 : Math.sin(t * 0.22) * 0.35 + t * 0.06;
            const ty = drag.yaw + pointer.x * 0.62 + auto;
            const tx = drag.pitch + pointer.y * 0.26;
            product.rotation.y += (ty - product.rotation.y) * 0.1;
            product.rotation.x += (tx - product.rotation.x) * 0.1;
            product.position.y = baseY + Math.sin(t * 1.1) * 0.04;

            const pulse = product.getObjectByName('pulse');
            if (pulse) {
                const s = 1 + Math.sin(t * 3.2) * 0.1;
                pulse.scale.setScalar(s);
                if (pulse.material && pulse.material.emissiveIntensity != null) {
                    pulse.material.emissiveIntensity = 0.55 + Math.sin(t * 4) * 0.35;
                }
            }

            sparks.forEach((s) => {
                const u = s.userData;
                const a = u.phase + t * u.speed;
                s.position.set(Math.cos(a) * u.r + 0.4, u.y + Math.sin(t * 1.5 + u.phase) * 0.08, Math.sin(a) * u.r);
                s.material.opacity = 0.35 + Math.sin(t * 3 + u.phase) * 0.35;
            });

            ringA.rotation.z = t * 0.15;
            camera.position.x = 0.35 + pointer.x * 0.18;
            camera.position.y = 0.55 - pointer.y * 0.12;
            camera.lookAt(look);
            renderer.render(scene, camera);
        };

        resize();
        renderer.render(scene, camera);
        tick();
    }

    function boot() {
        document.querySelectorAll('[data-isomer-3d]').forEach((el) => {
            try {
                mountStage(el);
            } catch (err) {
                console.warn('[isomer] stage failed', err);
                el.classList.add('i3d-stage--fallback');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
