/**
 * Isomer Oil — premium Oryzo-style 3D fuel path (6 products)
 * Reflections · pedestal · drag inertia · stage camera · sparks
 */
(function () {
    'use strict';

    const THREE = window.THREE;
    const root = document.getElementById('fuel-product');
    const canvas = document.getElementById('fuel-product-canvas');
    if (!root || !canvas || !THREE) {
        if (!THREE) console.warn('[isomer] THREE missing for fuel-product');
        return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compactMobile = window.matchMedia('(max-width: 991.98px)').matches;
    const lineEl = document.getElementById('fuel-product-line');
    const titleEl = document.getElementById('fuel-product-title');
    const eyebrowEl = document.getElementById('fuel-product-eyebrow');
    const numEl = document.getElementById('fuel-product-num');
    const barEl = document.getElementById('fuel-product-progress-bar');
    const factsEl = document.getElementById('fuel-product-facts');
    const beats = Array.from(document.querySelectorAll('[data-fuel-beat]'));
    const uiEl = document.querySelector('.fuel-product-ui');

    const STAGES = [
        {
            eyebrow: 'ШАГ 01 · ПРИЁМ',
            title: 'Сырьё входит в систему',
            line: 'Клапан и трубопровод — первая точка контроля на входе.',
            facts: ['Клапан', 'Давление', 'Поток'],
            cam: { x: 0.15, y: 0.35, z: 4.55, lookY: 0.05, fov: 32 },
        },
        {
            eyebrow: 'ШАГ 02 · ПЕРЕРАБОТКА',
            title: 'Колонна в работе',
            line: 'Температура и фракции — здесь рождается товарный продукт.',
            facts: ['Колонна', 'Тепло', 'Фракции'],
            cam: { x: 0.75, y: 1.05, z: 5.35, lookY: 0.55, fov: 28 },
        },
        {
            eyebrow: 'ШАГ 03 · РЕЗЕРВУАР',
            title: 'Запас под контролем',
            line: 'Готовый продукт ждёт отгрузки в стальном объёме.',
            facts: ['Объём', 'Уровень', 'Безопасность'],
            cam: { x: 0.55, y: 0.8, z: 5.15, lookY: 0.2, fov: 30 },
        },
        {
            eyebrow: 'ШАГ 04 · НАЛИВ',
            title: 'Налив на эстакаде',
            line: 'Рукав и стояк соединяют завод с автоцистерной.',
            facts: ['Стояк', 'Рукав', 'Учёт'],
            cam: { x: -0.05, y: 0.65, z: 4.7, lookY: 0.25, fov: 31 },
        },
        {
            eyebrow: 'ШАГ 05 · ДОСТАВКА',
            title: 'Бензовоз в пути',
            line: 'Цистерна уходит с площадки к сети АЗС и партнёрам.',
            facts: ['Маршрут', 'Груз', 'Срок'],
            cam: { x: 0.05, y: 0.55, z: 5.55, lookY: 0.1, fov: 34 },
        },
        {
            eyebrow: 'ШАГ 06 · АЗС',
            title: 'Точка выдачи топлива',
            line: 'Пистолет, шланг, клапан — финал пути в привычном жесте.',
            facts: ['АИ-92 / 95', 'Дизель', 'Сеть АЗС'],
            cam: { x: 0.4, y: 0.42, z: 4.35, lookY: 0.05, fov: 29 },
        },
    ];

    /* ---------- Env map (warm industrial reflections) ---------- */
    function makeEnvMap(renderer) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        const faces = [];
        const paints = [
            ['#1a2230', '#3a2818'], // px
            ['#121820', '#2a1a10'], // nx
            ['#ffb060', '#6a3a18'], // py warm
            ['#0a0e14', '#1a1210'], // ny
            ['#243040', '#4a3018'], // pz
            ['#182028', '#3a2414'], // nz
        ];
        paints.forEach(([a, b], fi) => {
            const g = ctx.createLinearGradient(0, 0, 0, 512);
            g.addColorStop(0, a);
            g.addColorStop(1, b);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 512, 512);
            // warm key lobe
            const rg = ctx.createRadialGradient(160, 120, 12, 200, 150, 260);
            rg.addColorStop(0, 'rgba(255,200,110,0.55)');
            rg.addColorStop(0.45, 'rgba(255,140,60,0.18)');
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg;
            ctx.fillRect(0, 0, 512, 512);
            // industrial window streaks for sharper chrome
            ctx.fillStyle = 'rgba(255,245,220,0.14)';
            for (let i = 0; i < 7; i++) {
                const x = 48 + ((i * 67 + fi * 19) % 420);
                ctx.fillRect(x, 0, 5 + (i % 2), 512);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(0, 70 + (fi % 3) * 40, 512, 18);
            faces.push(c.toDataURL());
        });
        const loader = new THREE.CubeTextureLoader();
        const tex = loader.load(faces);
        tex.colorSpace = THREE.SRGBColorSpace || undefined;
        return tex;
    }

    /* ---------- Materials ---------- */
    const Phys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const mk = (opts) => new Phys(opts);

    const steel = mk({
        color: '#a8b2c0',
        metalness: 0.98,
        roughness: 0.16,
        envMapIntensity: 1.55,
        clearcoat: 0.45,
        clearcoatRoughness: 0.28,
    });
    const steelDark = mk({
        color: '#1c222c',
        metalness: 0.94,
        roughness: 0.26,
        envMapIntensity: 1.3,
    });
    const amber = mk({
        color: '#f0a040',
        metalness: 0.7,
        roughness: 0.14,
        emissive: '#ff6a1a',
        emissiveIntensity: 0.55,
        envMapIntensity: 1.45,
        clearcoat: 0.75,
        clearcoatRoughness: 0.15,
    });
    const rubber = mk({
        color: '#14161a',
        metalness: 0.08,
        roughness: 0.78,
        envMapIntensity: 0.35,
    });
    const chrome = mk({
        color: '#f2f6fc',
        metalness: 1,
        roughness: 0.045,
        envMapIntensity: 2.05,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
    });
    const whiteTank = mk({
        color: '#f3eee6',
        metalness: 0.62,
        roughness: 0.22,
        envMapIntensity: 1.4,
        clearcoat: 0.5,
        clearcoatRoughness: 0.22,
    });

    const cloneMat = (m) => m.clone();

    /* ---------- Builders (higher detail) ---------- */
    function buildPipeValve() {
        const g = new THREE.Group();
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.8, 48), cloneMat(steel));
        pipe.rotation.z = Math.PI / 2;
        g.add(pipe);
        [-1.3, 1.3].forEach((x) => {
            const f = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 36), cloneMat(chrome));
            f.rotation.z = Math.PI / 2;
            f.position.x = x;
            g.add(f);
            const bolts = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 10, 24), cloneMat(amber));
            bolts.rotation.y = Math.PI / 2;
            bolts.position.x = x;
            g.add(bolts);
        });
        const valveBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.5), cloneMat(steelDark));
        g.add(valveBody);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.6, 20), cloneMat(chrome));
        stem.position.y = 0.52;
        g.add(stem);
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 14, 40), cloneMat(amber));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.y = 0.86;
        g.add(wheel);
        for (let i = 0; i < 6; i++) {
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.035, 0.035), cloneMat(amber));
            spoke.position.y = 0.86;
            spoke.rotation.y = (i * Math.PI) / 6;
            g.add(spoke);
        }
        const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24), cloneMat(chrome));
        gauge.rotation.x = Math.PI / 2;
        gauge.position.set(0.35, 0.35, 0.28);
        g.add(gauge);
        g.position.set(0.75, 0.05, 0);
        return g;
    }

    function buildColumn() {
        const g = new THREE.Group();
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 3.4, 48), cloneMat(steel));
        col.position.y = 0.45;
        g.add(col);
        for (let i = 0; i < 7; i++) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58 + i * 0.015, 0.028, 10, 40), cloneMat(chrome));
            ring.rotation.x = Math.PI / 2;
            ring.position.y = -0.85 + i * 0.48;
            g.add(ring);
        }
        const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 40), cloneMat(steelDark));
        platform.position.y = 0.9;
        g.add(platform);
        const rail = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.025, 8, 40), cloneMat(amber));
        rail.rotation.x = Math.PI / 2;
        rail.position.y = 1.05;
        g.add(rail);
        for (let i = 0; i < 8; i++) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), cloneMat(chrome));
            const a = (i / 8) * Math.PI * 2;
            post.position.set(Math.cos(a) * 0.9, 1.15, Math.sin(a) * 0.9);
            g.add(post);
        }
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.55, 24), cloneMat(steelDark));
        top.position.y = 2.35;
        g.add(top);
        const flare = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 20, 20),
            mk({ color: '#ff8a30', emissive: '#ff6a1a', emissiveIntensity: 1.2, roughness: 0.3 })
        );
        flare.position.y = 2.75;
        flare.name = 'flare';
        g.add(flare);
        g.position.set(0.85, -0.25, 0);
        return g;
    }

    function buildTank() {
        const g = new THREE.Group();
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.7, 64), cloneMat(whiteTank));
        tank.position.y = 0.2;
        g.add(tank);
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.1, 64), cloneMat(steelDark));
        roof.position.y = 1.1;
        g.add(roof);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.115, 1.115, 0.08, 64), cloneMat(amber));
        band.position.y = 0.2;
        g.add(band);
        for (let i = 0; i < 10; i++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.08), cloneMat(chrome));
            const a = -0.2 + i * 0.28;
            step.position.set(Math.cos(a) * 1.12, -0.5 + i * 0.18, Math.sin(a) * 1.12);
            step.rotation.y = -a;
            g.add(step);
        }
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 20), cloneMat(steel));
        pipe.position.set(1.25, -0.25, 0.25);
        pipe.rotation.z = 0.45;
        g.add(pipe);
        const valve = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 10, 20), cloneMat(amber));
        valve.position.set(1.55, -0.55, 0.35);
        g.add(valve);
        g.position.set(0.75, -0.1, 0);
        return g;
    }

    function buildLoading() {
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.15, 28), cloneMat(steelDark));
        base.position.set(-0.4, -0.85, 0);
        g.add(base);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 28), cloneMat(steel));
        post.position.set(-0.4, 0.4, 0);
        g.add(post);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.9, 20), cloneMat(chrome));
        arm.rotation.z = Math.PI / 2;
        arm.position.set(0.45, 1.35, 0);
        g.add(arm);
        const joint = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), cloneMat(amber));
        joint.position.set(-0.4, 1.35, 0);
        g.add(joint);
        const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), cloneMat(steelDark));
        elbow.position.set(1.35, 1.35, 0);
        g.add(elbow);
        const hoseCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(1.35, 1.25, 0),
            new THREE.Vector3(1.6, 0.75, 0.15),
            new THREE.Vector3(1.45, 0.2, 0.1),
            new THREE.Vector3(1.15, -0.4, 0),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 48, 0.065, 14, false), cloneMat(rubber)));
        const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 28), cloneMat(steelDark));
        hatch.position.set(1.15, -0.6, 0);
        g.add(hatch);
        const hatchRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 10, 28), cloneMat(amber));
        hatchRing.rotation.x = Math.PI / 2;
        hatchRing.position.set(1.15, -0.52, 0);
        g.add(hatchRing);
        g.position.set(0.55, 0.1, 0);
        return g;
    }

    function buildTanker() {
        const g = new THREE.Group();
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 1.15), cloneMat(steelDark));
        cab.position.set(-1.4, 0.2, 0);
        g.add(cab);
        const glass = new THREE.Mesh(
            new THREE.BoxGeometry(0.52, 0.38, 1.0),
            mk({ color: '#5a7a9a', metalness: 0.7, roughness: 0.12, transparent: true, opacity: 0.8, envMapIntensity: 1.3 })
        );
        glass.position.set(-1.22, 0.5, 0);
        g.add(glass);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 2.75, 48), cloneMat(chrome));
        tank.rotation.z = Math.PI / 2;
        tank.position.set(0.55, 0.28, 0);
        g.add(tank);
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.2, 48), cloneMat(amber));
        stripe.rotation.z = Math.PI / 2;
        stripe.position.set(0.55, 0.28, 0);
        g.add(stripe);
        [[-1.15, -0.42], [-0.3, -0.42], [0.75, -0.42], [1.55, -0.42]].forEach(([x, y]) => {
            [-0.58, 0.58].forEach((z) => {
                const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 24), cloneMat(rubber));
                tire.rotation.z = Math.PI / 2;
                tire.position.set(x, y, z);
                g.add(tire);
                const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 16), cloneMat(chrome));
                rim.rotation.z = Math.PI / 2;
                rim.position.set(x, y, z);
                g.add(rim);
            });
        });
        g.position.set(0.55, 0.08, 0);
        return g;
    }

    function buildNozzle() {
        const g = new THREE.Group();
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.58), cloneMat(steelDark));
        handle.position.set(0, 0.15, 0);
        g.add(handle);
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.95, 28), cloneMat(rubber));
        grip.rotation.z = Math.PI / 2;
        grip.position.set(-0.05, -0.15, 0.3);
        g.add(grip);
        const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.08), cloneMat(steel));
        trigger.position.set(0.05, -0.2, 0.44);
        trigger.rotation.x = -0.25;
        g.add(trigger);
        const bodyBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.27, 0.9, 40), cloneMat(chrome));
        bodyBarrel.rotation.z = Math.PI / 2;
        bodyBarrel.position.set(0.58, 0.55, 0);
        g.add(bodyBarrel);
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.145, 0.75, 32), cloneMat(steel));
        tip.rotation.z = Math.PI / 2;
        tip.position.set(1.25, 0.55, 0);
        g.add(tip);
        const tipEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 24), cloneMat(amber));
        tipEnd.rotation.z = Math.PI / 2;
        tipEnd.position.set(1.7, 0.55, 0);
        g.add(tipEnd);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 14, 40), cloneMat(amber));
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
        g.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 72, 0.08, 16, false), cloneMat(rubber)));
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.9, 28), cloneMat(steel));
        pipe.position.set(-1.08, 1.25, 0.05);
        g.add(pipe);
        const drop = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 28, 28),
            mk({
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
        drop.name = 'drop';
        g.add(drop);
        g.position.set(0.85, -0.12, 0);
        return g;
    }

    /* ---------- Scene ---------- */
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    if (renderer.outputColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (THREE.ACESFilmicToneMapping) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.32;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0e14, 0.038);

    const envMap = makeEnvMap(renderer);
    scene.environment = envMap;
    [steel, steelDark, amber, rubber, chrome, whiteTank].forEach((m) => {
        m.envMap = envMap;
    });

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(0.35, 0.55, 5.3);
    const camLook = { x: 0.75, y: 0.15, z: 0 };
    const camFov = { current: 30, target: 30 };

    scene.add(new THREE.AmbientLight(0x7a8aa8, 0.32));
    scene.add(new THREE.HemisphereLight(0xffd0a0, 0x0c121c, 0.7));
    const key = new THREE.DirectionalLight(0xffe8c8, 3.2);
    key.position.set(4.8, 7.5, 3.8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff7a28, 2.1);
    rim.position.set(-5.5, 2.8, -3.8);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0x88aacc, 0.55);
    fill.position.set(-2, 3, 5);
    scene.add(fill);
    const spot = new THREE.SpotLight(0xffc090, 2.8, 20, Math.PI / 5.5, 0.4, 1);
    spot.position.set(2.8, 5.8, 4.2);
    scene.add(spot);
    scene.add(spot.target);

    // Pedestal
    const pedestal = new THREE.Group();
    const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(1.85, 1.95, 0.08, 64),
        mk({ color: '#1a2028', metalness: 0.8, roughness: 0.4, envMap, envMapIntensity: 0.9 })
    );
    plate.position.y = -1.28;
    pedestal.add(plate);
    const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(1.7, 0.02, 10, 64),
        mk({ color: '#f0a040', emissive: '#ff6a1a', emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.25 })
    );
    ringA.rotation.x = Math.PI / 2;
    ringA.position.y = -1.22;
    pedestal.add(ringA);
    const ringB = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.012, 8, 56),
        mk({ color: '#8a94a3', metalness: 0.9, roughness: 0.3, envMap, envMapIntensity: 1 })
    );
    ringB.rotation.x = Math.PI / 2;
    ringB.position.y = -1.22;
    pedestal.add(ringB);
    scene.add(pedestal);

    const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.55, 48),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.23;
    scene.add(shadow);

    // Sparks
    const sparks = [];
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 22; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), sparkMat.clone());
        s.userData = {
            a: Math.random() * Math.PI * 2,
            r: 1.5 + Math.random() * 0.7,
            speed: 0.25 + Math.random() * 0.55,
            y: -0.4 + Math.random() * 1.6,
            phase: Math.random() * Math.PI * 2,
        };
        scene.add(s);
        sparks.push(s);
    }

    const products = [
        buildPipeValve(),
        buildColumn(),
        buildTank(),
        buildLoading(),
        buildTanker(),
        buildNozzle(),
    ];
    products.forEach((p, i) => {
        p.userData.opacity = i === 0 ? 1 : 0;
        p.userData.baseY = p.position.y;
        p.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach((m) => {
                m.userData.baseOpacity = m.opacity != null ? m.opacity : 1;
                if (envMap && !m.envMap) m.envMap = envMap;
            });
        });
        scene.add(p);
    });

    /* ---------- Interaction ---------- */
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const drag = { active: false, lx: 0, ly: 0, yaw: -0.55, pitch: 0.1, vx: 0, vy: 0 };
    let scrollP = 0;
    let stageIndex = 0;
    const camTarget = { x: 0.35, y: 0.55, z: 5.3 };

    const setStageWeight = (group, weight) => {
        const w = Math.max(0, Math.min(1, weight));
        group.visible = w > 0.03;
        group.userData.opacity = w;
        group.scale.setScalar(0.88 + w * 0.14);
        // Keep PBR solid — no transparent metals
        group.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach((m) => {
                if (m.userData && m.userData.keepTransparent) return;
                m.transparent = false;
                m.opacity = 1;
                m.depthWrite = true;
            });
        });
    };

    const applyStageCopy = (idx) => {
        const s = STAGES[idx];
        if (uiEl) uiEl.classList.add('is-swap');
        window.setTimeout(() => {
            if (eyebrowEl) eyebrowEl.textContent = s.eyebrow;
            if (titleEl) titleEl.textContent = s.title;
            if (lineEl) lineEl.textContent = s.line;
            if (numEl) numEl.textContent = String(idx + 1).padStart(2, '0');
            if (factsEl) factsEl.innerHTML = s.facts.map((f) => `<li>${f}</li>`).join('');
            if (uiEl) uiEl.classList.remove('is-swap');
        }, 200);
        beats.forEach((b) => {
            const i = Number(b.getAttribute('data-fuel-beat'));
            b.classList.toggle('is-active', i === idx);
            b.classList.toggle('is-done', i < idx);
        });
        camTarget.x = s.cam.x;
        camTarget.y = s.cam.y;
        camTarget.z = s.cam.z;
        camLook.y = s.cam.lookY != null ? s.cam.lookY : 0.15;
        camFov.target = s.cam.fov != null ? s.cam.fov : 30;
    };

    canvas.addEventListener('pointerdown', (e) => {
        drag.active = true;
        drag.lx = e.clientX;
        drag.ly = e.clientY;
        drag.vx = 0;
        drag.vy = 0;
        canvas.classList.add('is-dragging');
        canvas.setPointerCapture(e.pointerId);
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
            const rect = canvas.getBoundingClientRect();
            pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            if (drag.active) {
                const dx = e.clientX - drag.lx;
                const dy = e.clientY - drag.ly;
                drag.lx = e.clientX;
                drag.ly = e.clientY;
                drag.vx = dx * 0.01;
                drag.vy = dy * 0.006;
                drag.yaw += drag.vx;
                drag.pitch = Math.max(-0.5, Math.min(0.5, drag.pitch + drag.vy));
            }
        },
        { passive: true }
    );

    const resize = () => {
        const w = canvas.clientWidth || window.innerWidth;
        const h = canvas.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const readProgress = () => {
        const rect = root.getBoundingClientRect();
        const total = Math.max(1, root.offsetHeight - window.innerHeight);
        return Math.min(1, Math.max(0, -rect.top / total));
    };

    const updateScroll = () => {
        scrollP = readProgress();
        if (barEl) barEl.style.width = `${(scrollP * 100).toFixed(2)}%`;
        const N = STAGES.length;
        let idx = Math.min(N - 1, Math.floor(scrollP * N));
        if (scrollP >= 0.999) idx = N - 1;
        if (idx !== stageIndex) {
            stageIndex = idx;
            applyStageCopy(idx);
        }
    };
    const goStage = (idx) => {
        const next = Math.max(0, Math.min(STAGES.length - 1, idx));
        stageIndex = next;
        scrollP = (next + 0.5) / STAGES.length;
        if (barEl) barEl.style.width = `${(((next + 1) / STAGES.length) * 100).toFixed(2)}%`;
        applyStageCopy(next);
    };

    beats.forEach((b) => {
        b.style.cursor = 'pointer';
        b.addEventListener('click', () => {
            const i = Number(b.getAttribute('data-fuel-beat'));
            if (!Number.isNaN(i)) goStage(i);
        });
    });

    if (compactMobile || reduced) {
        goStage(0);
    } else {
        window.addEventListener('scroll', updateScroll, { passive: true });
        updateScroll();
        applyStageCopy(0);
    }

    const clock = new THREE.Clock();
    console.info('[isomer] premium 3D fuel path ready');

    const animate = () => {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        const dt = Math.min(0.05, clock.getDelta());

        pointer.x += (pointer.tx - pointer.x) * 0.09;
        pointer.y += (pointer.ty - pointer.y) * 0.09;

        // Inertia
        if (!drag.active) {
            drag.yaw += drag.vx;
            drag.pitch = Math.max(-0.5, Math.min(0.5, drag.pitch + drag.vy));
            drag.vx *= 0.92;
            drag.vy *= 0.9;
        }

        const N = products.length;
        const scaled = scrollP * N;
        const idx = Math.min(N - 1, Math.floor(scaled));
        const local = Math.min(1, Math.max(0, scaled - idx));

        products.forEach((g, i) => {
            let op = 0;
            if (compactMobile || reduced) {
                op = i === stageIndex ? 1 : 0;
            } else {
                if (i === idx) op = local < 0.82 ? 1 : 1 - (local - 0.82) / 0.18;
                if (i === idx + 1) op = local > 0.18 ? (local - 0.18) / 0.82 : 0;
                if (scrollP >= 0.999 && i === N - 1) op = 1;
            }
            const smoothed = (g.userData.opacity || 0) + (op - (g.userData.opacity || 0)) * 0.16;
            setStageWeight(g, smoothed);

            const hoverYaw = pointer.x * 0.65;
            const hoverPitch = pointer.y * 0.28;
            const scrollYaw = scrollP * Math.PI * 1.35 + i * 0.12;
            const auto = reduced ? 0 : Math.sin(t * 0.28 + i) * 0.05;
            const ty = drag.yaw + hoverYaw + scrollYaw + auto;
            const tx = drag.pitch + hoverPitch * 0.55;
            g.rotation.y += (ty - g.rotation.y) * 0.12;
            g.rotation.x += (tx - g.rotation.x) * 0.12;
            const w = g.userData.opacity || 0;
            const baseY = g.userData.baseY || 0;
            g.position.y =
                baseY +
                (1 - w) * 0.42 +
                (g.visible ? Math.sin(t * 1.05 + i) * 0.025 * w : 0);
        });

        const active = products[stageIndex];
        if (active) {
            const d = active.getObjectByName('drop');
            if (d) {
                d.position.y = 0.35 + Math.sin(t * 2.4) * 0.06;
                d.scale.setScalar(1 + Math.sin(t * 3.2) * 0.1);
            }
            const fl = active.getObjectByName('flare');
            if (fl && fl.material) {
                fl.material.emissiveIntensity = 0.8 + Math.sin(t * 5) * 0.4;
                fl.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
            }
            spot.target.position.lerp(active.position, 0.08);
        }

        // Sparks orbit
        sparks.forEach((s) => {
            const u = s.userData;
            const ang = u.a + t * u.speed;
            const pulse = 0.45 + 0.55 * Math.sin(t * 3 + u.phase);
            s.position.set(
                0.75 + Math.cos(ang) * u.r,
                u.y + Math.sin(t * 1.4 + u.phase) * 0.12,
                Math.sin(ang) * u.r * 0.7
            );
            s.scale.setScalar(0.5 + pulse);
            s.material.opacity = 0.15 + pulse * 0.55 * (0.4 + products[stageIndex].userData.opacity * 0.6);
        });

        // Pedestal spin accent
        ringA.rotation.z = t * 0.15;
        ringB.rotation.z = -t * 0.1;

        camera.position.x += (camTarget.x + pointer.x * 0.22 - camera.position.x) * 0.075;
        camera.position.y += (camTarget.y - pointer.y * 0.12 - camera.position.y) * 0.075;
        camera.position.z += (camTarget.z - camera.position.z) * 0.075;
        camFov.current += (camFov.target - camFov.current) * 0.06;
        if (Math.abs(camera.fov - camFov.current) > 0.05) {
            camera.fov = camFov.current;
            camera.updateProjectionMatrix();
        }
        camera.lookAt(camLook.x, camLook.y + pointer.y * -0.05, camLook.z);

        shadow.material.opacity = 0.36 + Math.abs(Math.sin(t * 0.4)) * 0.1;
        renderer.render(scene, camera);
    };
    animate();
})();
