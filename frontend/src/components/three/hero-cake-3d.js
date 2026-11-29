import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sanitizeUrl } from '../../utils/sanitize.js';

/**
 * Pastel presets matching DESIGN-figma.md palette tokens.
 */
export const CAKE_PRESETS = {
    berry: {
        label: 'Клубничный мусс',
        tier1: 0xf4ecd6,
        tier2: 0xc8e6cd,
        tier3: 0xefd4d4,
        glaze: 0xefd4d4,
        accent: 0xff3d8b
    },
    lilac: {
        label: 'Лаванда и черника',
        tier1: 0xf4ecd6,
        tier2: 0xc5b0f4,
        tier3: 0xefd4d4,
        glaze: 0xc5b0f4,
        accent: 0x1f1d3d
    },
    pistachio: {
        label: 'Фисташка и лайм',
        tier1: 0xf4ecd6,
        tier2: 0xdceeb1,
        tier3: 0xc8e6cd,
        glaze: 0xdceeb1,
        accent: 0xff3d8b
    },
    coral: {
        label: 'Персик и малина',
        tier1: 0xf4ecd6,
        tier2: 0xf3c9b6,
        tier3: 0xefd4d4,
        glaze: 0xf3c9b6,
        accent: 0xff3d8b
    }
};

let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let containerEl = null;
let resizeObserver = null;
let animationFrameId = null;
let envTexture = null;
let heroSectionEl = null;
let loadGeneration = 0;

const stageGroup = new THREE.Group();
const tiltGroup = new THREE.Group();
const currentModelGroup = new THREE.Group();
const flameMeshes = [];

let isUserDragging = false;
let targetTiltX = 0;
let targetTiltZ = 0;
let activePresetKey = 'berry';

const gltfLoader = new GLTFLoader();
const clock = new THREE.Clock();

function disposeGroup(group) {
    const disposedGeos = new Set();
    const disposedMats = new Set();

    while (group.children.length > 0) {
        const obj = group.children[0];
        obj.traverse((child) => {
            if (child.geometry && !disposedGeos.has(child.geometry)) {
                child.geometry.dispose();
                disposedGeos.add(child.geometry);
            }
            if (child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((m) => {
                    if (m && !disposedMats.has(m)) {
                        m.dispose();
                        disposedMats.add(m);
                    }
                });
            }
        });
        group.remove(obj);
    }
    flameMeshes.length = 0;
}

function addBeadRing(parent, radius, yPos, count, beadRadius, material) {
    const geo = new THREE.SphereGeometry(beadRadius, 18, 18);
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const bead = new THREE.Mesh(geo, material);
        bead.position.set(Math.cos(angle) * radius, yPos, Math.sin(angle) * radius);
        bead.scale.set(1, 0.85, 1);
        bead.castShadow = true;
        parent.add(bead);
    }
}

function addDripRing(parent, radius, topY, count, material) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 16, 64), material);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = topY;
    rim.castShadow = true;
    parent.add(rim);

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.08;
        const dripLen = 0.14 + ((i * 7) % 5) * 0.045;
        const dripGeo = new THREE.CapsuleGeometry(0.036, dripLen, 8, 14);
        const drip = new THREE.Mesh(dripGeo, material);
        drip.position.set(
            Math.cos(angle) * (radius + 0.01),
            topY - dripLen * 0.55,
            Math.sin(angle) * (radius + 0.01)
        );
        drip.castShadow = true;
        parent.add(drip);
    }
}

function addMacaron(parent, x, y, z, rotY, colorHex, creamHex = 0xffffff) {
    const macaron = new THREE.Group();
    const shellMat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness: 0.35,
        clearcoat: 0.35
    });
    const creamMat = new THREE.MeshPhysicalMaterial({
        color: creamHex,
        roughness: 0.4
    });

    const shellGeo = new THREE.CylinderGeometry(0.16, 0.17, 0.06, 28);
    const bottomShell = new THREE.Mesh(shellGeo, shellMat);
    bottomShell.position.y = -0.04;
    const filling = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.035, 28), creamMat);
    const topShell = new THREE.Mesh(shellGeo, shellMat);
    topShell.position.y = 0.04;

    bottomShell.castShadow = true;
    topShell.castShadow = true;
    macaron.add(bottomShell, filling, topShell);

    macaron.position.set(x, y, z);
    macaron.rotation.set(0.22, rotY, -0.15);
    parent.add(macaron);
}

function addCandle(parent, x, y, z, stripeColorHex) {
    const candleGroup = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.44, 20),
        new THREE.MeshPhysicalMaterial({
            color: stripeColorHex,
            roughness: 0.28,
            clearcoat: 0.6
        })
    );
    body.position.y = 0.22;
    body.castShadow = true;
    candleGroup.add(body);

    const wick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8),
        new THREE.MeshStandardMaterial({ color: 0x111111 })
    );
    wick.position.y = 0.46;
    candleGroup.add(wick);

    const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.034, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    flame.scale.set(0.75, 1.55, 0.75);
    flame.position.y = 0.53;
    flame.userData.phase = x * 5 + z * 3;
    flameMeshes.push(flame);
    candleGroup.add(flame);

    candleGroup.position.set(x, y, z);
    parent.add(candleGroup);
}

/**
 * Builds an artisanal 3-tier pastel procedural cake aligned with DESIGN-figma.md.
 */
export function buildProceduralCake(customGlazeHex = null, presetKey = activePresetKey) {
    disposeGroup(currentModelGroup);
    activePresetKey = CAKE_PRESETS[presetKey] ? presetKey : 'berry';
    const palette = CAKE_PRESETS[activePresetKey];
    const glazeColor = customGlazeHex ?? palette.glaze;

    const shadowPlane = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 64),
        new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.32;
    shadowPlane.receiveShadow = true;
    currentModelGroup.add(shadowPlane);

    const standMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.14,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08
    });

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.82, 0.12, 64), standMat);
    plate.position.y = -0.92;
    plate.castShadow = true;
    plate.receiveShadow = true;
    currentModelGroup.add(plate);

    const standRim = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.03, 16, 64),
        new THREE.MeshStandardMaterial({ color: 0xe6e6e6, roughness: 0.35 })
    );
    standRim.rotation.x = Math.PI / 2;
    standRim.position.y = -0.86;
    currentModelGroup.add(standRim);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.34, 48), standMat);
    stem.position.y = -1.14;
    stem.castShadow = true;
    currentModelGroup.add(stem);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.96, 0.07, 48), standMat);
    foot.position.y = -1.29;
    foot.castShadow = true;
    foot.receiveShadow = true;
    currentModelGroup.add(foot);

    const tier1Mat = new THREE.MeshPhysicalMaterial({
        color: palette.tier1,
        roughness: 0.58,
        sheen: 0.65,
        sheenColor: new THREE.Color(0xffffff)
    });
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.5, 0.86, 64), tier1Mat);
    tier1.position.y = -0.43;
    tier1.castShadow = true;
    tier1.receiveShadow = true;
    currentModelGroup.add(tier1);

    const pearlCreamMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.32,
        clearcoat: 0.4
    });
    addBeadRing(currentModelGroup, 1.5, -0.82, 32, 0.065, pearlCreamMat);

    const middleTierMaterial = new THREE.MeshPhysicalMaterial({
        color: palette.tier2,
        roughness: 0.38,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16
    });
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.14, 0.72, 64), middleTierMaterial);
    tier2.position.y = 0.36;
    tier2.castShadow = true;
    tier2.receiveShadow = true;
    currentModelGroup.add(tier2);
    addBeadRing(currentModelGroup, 1.14, 0.03, 24, 0.055, pearlCreamMat);

    const icingMaterial = new THREE.MeshPhysicalMaterial({
        color: glazeColor,
        roughness: 0.14,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06
    });
    const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.58, 64), icingMaterial);
    tier3.position.y = 1.01;
    tier3.castShadow = true;
    tier3.receiveShadow = true;
    currentModelGroup.add(tier3);

    const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.08, 64), icingMaterial);
    crownCap.position.y = 1.3;
    crownCap.castShadow = true;
    currentModelGroup.add(crownCap);
    addDripRing(currentModelGroup, 0.77, 1.29, 14, icingMaterial);

    const berryMat = new THREE.MeshPhysicalMaterial({
        color: palette.accent,
        roughness: 0.22,
        clearcoat: 0.85
    });
    const blueberryMat = new THREE.MeshPhysicalMaterial({
        color: 0x1f1d3d,
        roughness: 0.28,
        clearcoat: 0.75
    });

    for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 24), i % 2 === 0 ? berryMat : blueberryMat);
        b.position.set(Math.cos(angle) * 0.5, 1.39, Math.sin(angle) * 0.5);
        b.castShadow = true;
        currentModelGroup.add(b);
    }

    addMacaron(currentModelGroup, 1.26, 0.1, 0.35, 0.4, 0xc5b0f4);
    addMacaron(currentModelGroup, -1.24, 0.1, -0.32, -0.6, 0xdceeb1);
    addMacaron(currentModelGroup, 0.28, 0.81, -0.92, 0.9, 0xf3c9b6);

    const sprinkleColors = [0xdceeb1, 0xc5b0f4, 0xc8e6cd, 0xff3d8b, 0xf4ecd6];
    const sprinkleGeo = new THREE.CapsuleGeometry(0.015, 0.055, 4, 8);
    for (let i = 0; i < 24; i++) {
        const r = 0.14 + ((i * 19) % 52) * 0.01;
        const a = i * 2.39996;
        const sp = new THREE.Mesh(
            sprinkleGeo,
            new THREE.MeshStandardMaterial({
                color: sprinkleColors[i % sprinkleColors.length],
                roughness: 0.3
            })
        );
        sp.position.set(Math.cos(a) * r, 1.345, Math.sin(a) * r);
        sp.rotation.set(Math.PI / 2, a, (i % 4) * 0.5);
        currentModelGroup.add(sp);
    }

    addCandle(currentModelGroup, -0.18, 1.32, 0.06, 0xc5b0f4);
    addCandle(currentModelGroup, 0.04, 1.32, -0.14, 0xdceeb1);
    addCandle(currentModelGroup, 0.18, 1.32, 0.12, 0xf3c9b6);

    const candleLight = new THREE.PointLight(0xffdfb0, 0.65, 3.5);
    candleLight.position.set(0, 1.95, 0);
    currentModelGroup.add(candleLight);
}

/**
 * Loads a custom .glb/.gltf model or falls back to the procedural pastel cake.
 */
export function loadProduct3DModel(modelUrl, fallbackColorHex) {
    if (!scene) {
        return;
    }

    const requestGen = ++loadGeneration;
    const safeModelUrl = sanitizeUrl(modelUrl, '');
    if (!safeModelUrl) {
        buildProceduralCake(fallbackColorHex, activePresetKey);
        return;
    }

    gltfLoader.load(
        safeModelUrl,
        (gltf) => {
            if (requestGen !== loadGeneration) {
                return;
            }
            disposeGroup(currentModelGroup);
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.6 / maxDim;
            model.scale.setScalar(scale);
            model.position.sub(center.multiplyScalar(scale));

            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            currentModelGroup.add(model);
        },
        undefined,
        () => {
            if (requestGen === loadGeneration) {
                buildProceduralCake(fallbackColorHex, activePresetKey);
            }
        }
    );
}

export function setCakePreset(presetKey) {
    if (!CAKE_PRESETS[presetKey]) {
        return;
    }
    loadGeneration++;
    activePresetKey = presetKey;
    buildProceduralCake(null, presetKey);
}

function updateResponsiveCakeFraming() {
    if (!containerEl || !camera || !renderer || !controls) {
        return;
    }
    const width = containerEl.clientWidth || window.innerWidth;
    const height = containerEl.clientHeight || window.innerHeight;

    camera.aspect = width / height;

    if (width > 960) {
        stageGroup.position.set(1.55, -0.12, 0);
        camera.position.set(0, 1.85, 5.9);
        controls.target.set(0.35, 0.05, 0);
    } else {
        stageGroup.position.set(0, -0.18, 0);
        camera.position.set(0, 1.9, 6.2);
        controls.target.set(0, 0.05, 0);
    }

    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function handlePointerMove(e) {
    if (!heroSectionEl) {
        return;
    }
    const rect = heroSectionEl.getBoundingClientRect();
    if (!rect.width || !rect.height) {
        return;
    }
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetTiltX = ny * 0.075;
    targetTiltZ = -nx * 0.075;
}

function handlePointerLeave() {
    targetTiltX = 0;
    targetTiltZ = 0;
}

export function destroyHeroCake3D() {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    window.removeEventListener('resize', updateResponsiveCakeFraming);
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    if (heroSectionEl) {
        heroSectionEl.removeEventListener('pointermove', handlePointerMove);
        heroSectionEl.removeEventListener('pointerleave', handlePointerLeave);
        heroSectionEl = null;
    }
    disposeGroup(currentModelGroup);
    if (envTexture) {
        envTexture.dispose();
        envTexture = null;
    }
    if (controls) {
        controls.dispose();
        controls = null;
    }
    if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
        renderer = null;
    }
    scene = null;
    camera = null;
    containerEl = null;
}

export function initHeroCake3D(containerId = 'canvas-container') {
    containerEl = document.getElementById(containerId);
    if (!containerEl) {
        return;
    }

    destroyHeroCake3D();
    containerEl = document.getElementById(containerId);

    scene = new THREE.Scene();

    const width = containerEl.clientWidth || window.innerWidth;
    const height = containerEl.clientHeight || window.innerHeight;

    camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.85, 5.9);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTexture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xf4ecd6, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf4, 1.85);
    keyLight.position.set(4.5, 7.5, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    scene.add(keyLight);

    const lilacRim = new THREE.DirectionalLight(0xc5b0f4, 0.75);
    lilacRim.position.set(-4.5, 3.2, -3.5);
    scene.add(lilacRim);

    const pinkFill = new THREE.DirectionalLight(0xefd4d4, 0.6);
    pinkFill.position.set(3.5, 1.5, -4);
    scene.add(pinkFill);

    tiltGroup.add(currentModelGroup);
    stageGroup.add(tiltGroup);
    scene.add(stageGroup);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.52;

    controls.addEventListener('start', () => {
        isUserDragging = true;
    });
    controls.addEventListener('end', () => {
        isUserDragging = false;
    });

    buildProceduralCake(null, 'berry');
    updateResponsiveCakeFraming();

    heroSectionEl = containerEl.closest('.hero') || containerEl;
    heroSectionEl.addEventListener('pointermove', handlePointerMove);
    heroSectionEl.addEventListener('pointerleave', handlePointerLeave);

    if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => updateResponsiveCakeFraming());
        resizeObserver.observe(containerEl);
    }
    window.addEventListener('resize', updateResponsiveCakeFraming);
    window.addEventListener('pagehide', destroyHeroCake3D, { once: true });

    function animate() {
        if (!renderer || !scene || !camera) {
            return;
        }
        animationFrameId = requestAnimationFrame(animate);
        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        if (!isUserDragging) {
            currentModelGroup.rotation.y += delta * 0.3;
        }

        tiltGroup.rotation.x += (targetTiltX - tiltGroup.rotation.x) * 0.06;
        tiltGroup.rotation.z += (targetTiltZ - tiltGroup.rotation.z) * 0.06;

        for (const flame of flameMeshes) {
            const flicker = 1 + Math.sin(elapsed * 9 + flame.userData.phase) * 0.09;
            flame.scale.set(0.75 * flicker, 1.55 * flicker, 0.75 * flicker);
        }

        controls.update();
        renderer.render(scene, camera);
    }

    animate();
}
