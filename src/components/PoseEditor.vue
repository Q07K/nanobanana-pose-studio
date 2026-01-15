<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = ref<HTMLElement | null>(null);
let renderer: THREE.WebGLRenderer;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let orbit: OrbitControls;
let raycaster: THREE.Raycaster;
let mouse: THREE.Vector2;

// Interaction State
const selectedPartName = ref<string>('');
const debugMsg = ref<string>('READY');
const isDraggingPart = ref(false);
let previousMousePosition = { x: 0, y: 0 };

// Materials
let material: THREE.MeshStandardMaterial;
let selectedMaterial: THREE.MeshStandardMaterial;
let hoverMaterial: THREE.MeshStandardMaterial;

let hoveredObj: THREE.Object3D | null = null;
let selectedObj: THREE.Object3D | null = null;

const initScene = () => {
    if (!container.value) return;

    try {
        // 1. Setup Renderer
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setSize(container.value.clientWidth, container.value.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        container.value.appendChild(renderer.domElement);

        // 2. Setup Scene
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x131318); 

        // 3. Setup Camera
        camera = new THREE.PerspectiveCamera(45, container.value.clientWidth / container.value.clientHeight, 0.1, 1000);
        camera.position.set(0, 1.4, 5); // Moved back to fit entire figure

        // 4. Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);
        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(5, 10, 7);
        scene.add(dirLight);

        const gridHelper = new THREE.GridHelper(10, 10, 0x333333, 0x1a1a1a);
        scene.add(gridHelper);

        // 5. Materials
        material = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.4, metalness: 0.3 });
        selectedMaterial = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x2e1065 });
        hoverMaterial = new THREE.MeshStandardMaterial({ color: 0xa5b4fc });

        // 6. Build Model
        buildMannequin();

        // 7. Controls
        orbit = new OrbitControls(camera, renderer.domElement);
        orbit.enableDamping = true;
        orbit.dampingFactor = 0.1;
        orbit.target.set(0, 0.9, 0); // Focus on torso/hips area

        // 9. Input
        raycaster = new THREE.Raycaster();
        mouse = new THREE.Vector2();

        renderer.domElement.addEventListener('pointerdown', onPointerDown);
        renderer.domElement.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('keydown', onKeyDown);
        
        animate();
    } catch (e) {
        console.error("CRITICAL ERROR in initScene:", e);
    }
};

function createLimb(name: string, radiusTop: number, radiusBottom: number, length: number, yOffset: number) {
    const group = new THREE.Group();
    group.name = name;
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 16);
    geometry.translate(0, -length / 2, 0);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData = { isPart: true };
    mesh.name = name + '_mesh';
    group.add(mesh);
    group.position.y = yOffset;
    return group;
}

function createJoint(name: string, size: number) {
    const geometry = new THREE.SphereGeometry(size, 24, 24);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData = { isPart: true };
    mesh.name = name;
    return mesh;
}

const buildMannequin = () => {
    // Clean up existing
    const existing = scene.getObjectByName("Hips");
    if(existing) scene.remove(existing);

    const hips = new THREE.Group();
    hips.name = "Hips";
    hips.position.y = 1.0;
    scene.add(hips);
    
    // ... existing mannequin construction code remains same ...
    // To save context, I'll copy the exact build logic as before
    const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.15, 16), material);
    pelvisMesh.userData = { isPart: true, canTranslate: true };
    pelvisMesh.name = "Pelvis_Mesh";
    hips.add(pelvisMesh);

    const spineGroup = new THREE.Group();
    spineGroup.name = "Spine";
    spineGroup.position.y = 0.075;
    hips.add(spineGroup);
    
    const absMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), material);
    absMesh.position.y = 0.1;
    absMesh.userData = { isPart: true };
    spineGroup.add(absMesh);

    const chestGroup = new THREE.Group();
    chestGroup.name = "Chest";
    chestGroup.position.y = 0.2;
    spineGroup.add(chestGroup);

    const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.25, 16), material);
    chestMesh.position.set(0, 0.125, 0);
    chestMesh.userData = { isPart: true };
    chestGroup.add(chestMesh);

    const headGroup = new THREE.Group();
    headGroup.name = "Head";
    headGroup.position.y = 0.25;
    chestGroup.add(headGroup);
    
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), material);
    neckMesh.position.y = 0.05;
    neckMesh.userData = { isPart: true };
    headGroup.add(neckMesh);
    
    const headGeom = new THREE.SphereGeometry(0.13, 24, 24);
    headGeom.scale(0.85, 1.1, 0.9);
    const headMesh = new THREE.Mesh(headGeom, material);
    headMesh.position.y = 0.24;
    headMesh.userData = { isPart: true };
    headGroup.add(headMesh);

    const buildArm = (side: 'Left' | 'Right') => {
        const xDir = side === 'Left' ? 1 : -1;
        const shoulder = new THREE.Group();
        shoulder.name = `${side}Shoulder`;
        shoulder.position.set(xDir * 0.19, 0.2, 0);
        chestGroup.add(shoulder);

        shoulder.add(createJoint(`${side}ShoulderJoint`, 0.09));

        const upperArm = createLimb(`${side}UpperArm`, 0.08, 0.06, 0.32, 0);
        upperArm.rotation.z = xDir * Math.PI / 6;
        shoulder.add(upperArm);

        const elbow = new THREE.Group();
        elbow.name = `${side}Elbow`;
        elbow.position.y = -0.32;
        upperArm.add(elbow);

        elbow.add(createJoint(`${side}ElbowJoint`, 0.07));

        const forearm = createLimb(`${side}Forearm`, 0.065, 0.05, 0.28, 0);
        forearm.rotation.x = -0.2; 
        elbow.add(forearm);
        
        const hand = new THREE.Group();
        hand.name = `${side}Hand`;
        hand.position.y = -0.28;
        forearm.add(hand);

        hand.add(createJoint(`${side}Wrist`, 0.055));

        const handMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.04), material);
        handMesh.position.y = -0.06;
        handMesh.userData = { isPart: true };
        hand.add(handMesh);
    };
    buildArm('Left');
    buildArm('Right');

    const buildLeg = (side: 'Left' | 'Right') => {
        const xDir = side === 'Left' ? 1 : -1;
        const hipJoint = new THREE.Group();
        hipJoint.name = `${side}Hip`;
        hipJoint.position.set(xDir * 0.1, -0.08, 0);
        hips.add(hipJoint);
        
        hipJoint.add(createJoint(`${side}HipJoint`, 0.11));

        const thigh = createLimb(`${side}Thigh`, 0.11, 0.08, 0.45, 0);
        thigh.rotation.z = -xDir * 0.05;
        hipJoint.add(thigh);

        const knee = new THREE.Group();
        knee.name = `${side}Knee`;
        knee.position.y = -0.45;
        thigh.add(knee);

        knee.add(createJoint(`${side}KneeJoint`, 0.085));

        const shin = createLimb(`${side}Shin`, 0.08, 0.06, 0.45, 0);
        knee.add(shin);

        const foot = new THREE.Group();
        foot.name = `${side}Foot`;
        foot.position.y = -0.45;
        shin.add(foot);

        foot.add(createJoint(`${side}Ankle`, 0.065));

        const footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.22), material);
        footMesh.position.set(0, -0.03, 0.05);
        footMesh.userData = { isPart: true };
        foot.add(footMesh);
    };
    buildLeg('Left');
    buildLeg('Right');
};

const updateHover = () => {
    if (isDraggingPart.value) return; 

    if (hoveredObj && hoveredObj !== selectedObj) {
        if (hoveredObj instanceof THREE.Mesh) hoveredObj.material = material;
    }
    hoveredObj = null;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    
    const hit = intersects.find(i => i.object.userData.isPart && (i.object instanceof THREE.Mesh));

    if (hit && hit.object instanceof THREE.Mesh) {
        hoveredObj = hit.object;
        if (hoveredObj !== selectedObj) hoveredObj.material = hoverMaterial;
        container.value!.style.cursor = 'pointer';
    } else {
        container.value!.style.cursor = 'default';
    }
};

const onPointerMove = (event: PointerEvent) => {
    if (!renderer) return;
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    if (isDraggingPart.value && selectedObj) {
        const deltaX = event.clientX - previousMousePosition.x;
        const deltaY = event.clientY - previousMousePosition.y;
        
        const sensitivity = 0.01;
        const target = selectedObj.parent instanceof THREE.Group && selectedObj.parent.name !== 'Scene' ? selectedObj.parent : selectedObj;
        
        target.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), deltaX * sensitivity);
        target.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), deltaY * sensitivity);

        previousMousePosition = { x: event.clientX, y: event.clientY };
        container.value!.style.cursor = 'grabbing';
    } else {
        updateHover();
    }
};

const selectObject = (obj: THREE.Object3D) => {
    if (selectedObj && selectedObj instanceof THREE.Mesh) selectedObj.material = material;
    selectedObj = obj;
    if (selectedObj instanceof THREE.Mesh) selectedObj.material = selectedMaterial;

    const target = obj.parent instanceof THREE.Group && obj.parent.name !== 'Scene' ? obj.parent : obj;

    selectedPartName.value = target.name || 'Body Part';
    debugMsg.value = `SELECTED: ${target.name}`;
};

const onPointerDown = (event: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    const partHit = intersects.find(i => i.object.userData.isPart);

    if (partHit) {
        if (selectedObj && partHit.object === selectedObj) {
             isDraggingPart.value = true;
             orbit.enabled = false;
             previousMousePosition = { x: event.clientX, y: event.clientY };
             debugMsg.value = "DRAGGING";
             container.value!.style.cursor = 'grabbing';
             return;
        }
        selectObject(partHit.object);
    } else {
        if (selectedObj && selectedObj instanceof THREE.Mesh) selectedObj.material = material;
        selectedObj = null;
        selectedPartName.value = '';
        debugMsg.value = "READY";
        container.value!.style.cursor = 'default';
    }
};

const onPointerUp = () => {
    if (isDraggingPart.value) {
        isDraggingPart.value = false;
        orbit.enabled = true;
        debugMsg.value = selectedPartName.value ? `SELECTED: ${selectedPartName.value}` : 'READY';
        container.value!.style.cursor = 'default';
    }
};

const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'r') {
        resetPose();
    }
};

const animate = () => {
    requestAnimationFrame(animate);
    if (orbit) orbit.update();
    if (renderer && scene && camera) renderer.render(scene, camera);
};

const resetPose = () => {
    buildMannequin();
    if (selectedObj && selectedObj instanceof THREE.Mesh) selectedObj.material = material;
    selectedObj = null;
    selectedPartName.value = '';
    debugMsg.value = 'RESET COMPLETE';
};

onMounted(() => {
    initScene();
    const handleResize = () => {
        if (!container.value || !camera || !renderer) return;
        camera.aspect = container.value.clientWidth / container.value.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.value.clientWidth, container.value.clientHeight);
    };
    window.addEventListener('resize', handleResize);
    onUnmounted(() => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        if (renderer) renderer.dispose();
    });
});

const getSnapshot = () => {
    if (!renderer) return '';
    const grid = scene.children.find(c => c instanceof THREE.GridHelper);
    if (grid) grid.visible = false;
    
    const originalBg = scene.background;
    scene.background = new THREE.Color(0x000000); 
    
    const originalMaterials: Map<THREE.Object3D, THREE.Material | THREE.Material[]> = new Map();
    const whiteMat = new THREE.MeshStandardMaterial({ 
        color: 0xffffff,
        roughness: 0.5,
        metalness: 0.1
    });

    scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData.isPart) {
            originalMaterials.set(child, child.material);
            child.material = whiteMat;
        }
    });

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');

    scene.background = originalBg;
    scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData.isPart && originalMaterials.has(child)) {
            child.material = originalMaterials.get(child)!;
        }
    });

    if (grid) grid.visible = true;
    
    if (selectedObj && selectedObj instanceof THREE.Mesh) { 
        selectedObj.material = selectedMaterial; 
    }

    return dataUrl;
};

const getCameraState = () => {
    if (!camera || !orbit) return '';
    const pos = camera.position;
    const target = orbit.target;
    
    // 1. Calculate relative direction from Target to Camera
    const dx = pos.x - target.x;
    const dz = pos.z - target.z;
    
    // 2. Azimuth (Horizontal Angle)
    // Math.atan2(x, z) gives angle in radians from +Z axis (North).
    // In our scene:
    // +Z is Front (Camera default)
    // +X is Left (Left Arm is at +X)
    // -X is Right
    // -Z is Back
    const theta = Math.atan2(dx, dz); // -PI to PI
    const thetaDeg = theta * (180 / Math.PI);
    
    let horizontalView = 'Front View';
    if (thetaDeg >= -45 && thetaDeg < 45) {
        horizontalView = 'Front View';
    } else if (thetaDeg >= 45 && thetaDeg < 135) {
        horizontalView = 'Left Side View';
    } else if (thetaDeg >= -135 && thetaDeg < -45) {
        horizontalView = 'Right Side View';
    } else {
        horizontalView = 'Back View';
    }

    // 3. Polar (Vertical Angle)
    // 0 = Top, 90 = Side (Level), 180 = Bottom
    const phi = orbit.getPolarAngle(); // 0 to PI
    const phiDeg = phi * (180 / Math.PI);
    
    let verticalView = 'Eye Level';
    if (phiDeg < 45) {
        verticalView = 'Low Angle (Looking from Above/Top-Down)';
    } else if (phiDeg > 135) {
        verticalView = 'High Angle (Looking from Below/Bottom-Up)'; // Convention: Camera is low, looking up? No.
        // Wait. OrbitControl Polar Angle 0 is Top (Y+).
        // So Low phi (0-45) means Camera is HIGH, looking DOWN.
        // High phi (135-180) means Camera is LOW, looking UP.
        verticalView = 'Looking from Below (Low Camera)';
    } else if (phiDeg < 80) {
        verticalView = 'High Angle (Looking Down)';
    } else if (phiDeg > 100) {
        verticalView = 'Low Angle (Looking Up)';
    }

    return `
    SEMANTIC CAMERA DESCRIPTION:
    - Horizontal Orientation: ${horizontalView} (${thetaDeg.toFixed(1)} degrees)
    - Vertical Perspective: ${verticalView} (${phiDeg.toFixed(1)} degrees)
    
    TECHNICAL DATA:
    Camera Position (X,Y,Z): ${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}
    Camera Target (X,Y,Z): ${target.x.toFixed(2)}, ${target.y.toFixed(2)}, ${target.z.toFixed(2)}
    `;
};

defineExpose({
    getSnapshot,
    getCameraState
});
</script>

<template>
    <div class="pose-editor-wrapper">
        <!-- 3D Viewport Area -->
        <div class="viewport-area" ref="container">
            <!-- Floating Overlay for Tools -->
            <div class="viewport-overlay">
                <div class="overlay-controls">
                    <button class="hud-btn" @click="resetPose" title="Reset Pose (R)">
                       <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
                       RESET VIEW
                    </button>
                </div>
            </div>
        </div>

        <!-- CLI Status Panel -->
        <div class="cli-panel">
            <div class="cli-row">
                <span class="cli-prompt">root@studio:~/pose$</span>
                <span class="cli-cmd">status --watch</span>
            </div>
            <div class="cli-row output">
                <span class="cli-tag">[MODE: EDIT]</span>
                <span class="cli-sep">::</span>
                <span class="cli-val">{{ debugMsg }}</span>
            </div>
        </div>
    </div>
</template>

<style scoped>
.pose-editor-wrapper {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #000;
}

.viewport-area {
    flex: 1;
    position: relative;
    overflow: hidden;
    background: var(--bg-surface);
    min-height: 0; /* Important for flex child with drawingbuffer */
}

.viewport-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    padding: 20px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end; /* Align bottom */
    align-items: center;
}

.overlay-controls {
    pointer-events: auto;
    margin-bottom: 8px;
}

/* CLI Panel Styling */
.cli-panel {
    height: 48px;
    background: #0d0d12;
    border-top: 1px solid #333;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 16px;
    font-family: 'Consolas', 'Monaco', 'Courier New', monospace; /* Monospace is key */
    font-size: 11px;
    color: #a0a0a0;
    line-height: 1.4;
    box-shadow: 0 -4px 10px rgba(0,0,0,0.5);
    z-index: 10;
}

.cli-row {
    display: flex;
    align-items: center;
    gap: 8px;
}

.cli-row.output {
    color: #e0e0e0;
}

.cli-prompt {
    color: #4ade80; /* Green prompt */
    font-weight: 700;
}

.cli-cmd {
    color: #fff;
    opacity: 0.7;
}

.cli-tag {
    color: var(--accent, #8b5cf6);
    font-weight: 700;
}

.cli-sep {
    color: #555;
}

.cli-val {
    color: #fff;
}



/* Button Reuse */
.hud-btn {
    background: rgba(0, 0, 0, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.2);
    color: #eee;
    padding: 6px 14px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    backdrop-filter: blur(4px);
    transition: all 0.2s;
    display: flex;
    align-items: center;
    gap: 6px;
    text-transform: uppercase;
    letter-spacing: 1px;
}

.hud-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: var(--primary);
    color: white;
}
</style>
