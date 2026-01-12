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
const debugMsg = ref<string>('Ready');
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
        scene.background = new THREE.Color(0x2a2a35);

        // 3. Setup Camera
        camera = new THREE.PerspectiveCamera(45, container.value.clientWidth / container.value.clientHeight, 0.1, 1000);
        camera.position.set(0, 1.5, 4);

        // 4. Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);
        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(5, 10, 7);
        scene.add(dirLight);

        const gridHelper = new THREE.GridHelper(10, 10, 0x444444, 0x222222);
        scene.add(gridHelper);

        // 5. Materials
        material = new THREE.MeshStandardMaterial({ color: 0xE3C099, roughness: 0.5, metalness: 0.1 });
        selectedMaterial = new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x222222 });
        hoverMaterial = new THREE.MeshStandardMaterial({ color: 0xa5b4fc });

        // 6. Build Model
        buildMannequin();

        // 7. Controls
        orbit = new OrbitControls(camera, renderer.domElement);
        orbit.enableDamping = true;
        orbit.dampingFactor = 0.1;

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
    if (isDraggingPart.value) return; // Don't update hover while dragging

    if (hoveredObj && hoveredObj !== selectedObj) {
        if (hoveredObj instanceof THREE.Mesh) hoveredObj.material = material;
    }
    hoveredObj = null;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    
    // Filter to parts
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
        
        // Apply Rotation
        // Horizontal Drag -> Rotate around Y (Global or Local?)
        // Vertical Drag -> Rotate around X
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
    debugMsg.value = `Selected: ${target.name}. Drag to Rotate.`;
};

const onPointerDown = (event: PointerEvent) => {
    // Get fresh rect to handle any layout shifts/scrolls
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    const partHit = intersects.find(i => i.object.userData.isPart);

    if (partHit) {
        // If clicking the ALREADY selected part, start dragging
        if (selectedObj && partHit.object === selectedObj) {
             isDraggingPart.value = true;
             orbit.enabled = false;
             previousMousePosition = { x: event.clientX, y: event.clientY };
             debugMsg.value = "Dragging...";
             container.value!.style.cursor = 'grabbing';
             return;
        }

        // Otherwise select it
        selectObject(partHit.object);
    } else {
        // Deselect
        if (selectedObj && selectedObj instanceof THREE.Mesh) selectedObj.material = material;
        selectedObj = null;
        selectedPartName.value = '';
        debugMsg.value = "Ready";
        container.value!.style.cursor = 'default';
    }
};

const onPointerUp = () => {
    if (isDraggingPart.value) {
        isDraggingPart.value = false;
        orbit.enabled = true;
        debugMsg.value = `Selected: ${selectedPartName.value}`;
        container.value!.style.cursor = 'default'; // Reset cursor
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
    debugMsg.value = 'Pose Reset';
};

onMounted(() => {
    initScene();
    
    // Resize handler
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
    
    // Detach any active controls (not applicable with custom drag, but good practice)
    // transformControl.detach(); 

    const originalBg = scene.background;
    scene.background = new THREE.Color(0x000000); 
    
    const originalMaterials: Map<THREE.Object3D, THREE.Material | THREE.Material[]> = new Map();
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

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
    
    // No activeMode or transformControl to re-attach
    if (selectedObj && selectedObj instanceof THREE.Mesh) { 
        selectedObj.material = selectedMaterial; // Re-apply selected material if still selected
    }

    return dataUrl;
};

defineExpose({
    getSnapshot
});
</script>

<template>
    <div class="pose-editor glass-panel" ref="container">
        <div class="pose-overlay">
            <div class="info-panel">
                <h3>3D Pose Reference</h3>
                <p class="hint">Click parts to select. Drag Selected Part to Rotate.</p>
                <div class="status">
                    <span v-if="selectedPartName">Selected: {{ selectedPartName }}</span>
                    <span v-else>State: {{ debugMsg }}</span>
                </div>
            </div>
            
            <div class="controls-overlay">
                <div class="mode-toggles">
                    <!-- Only Rotate mode is usually needed for drag interaction, but could keep for semantic future use -->
                    <button class="tool-btn active" title="Drag to Rotate">
                        <i class="fas fa-sync-alt"></i> Rotate
                    </button>
                </div>
                <button class="tool-btn" @click="buildMannequin" title="Reset Pose">
                    <i class="fas fa-undo"></i> Reset
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.pose-editor {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  background: var(--bg-secondary);
}

.help-overlay {
    position: absolute;
    top: 20px;
    left: 20px;
    background: rgba(0, 0, 0, 0.7);
    padding: 15px;
    border-radius: 12px;
    color: var(--text-primary);
    pointer-events: none;
    max-width: 250px;
    z-index: 10;
    backdrop-filter: blur(4px);
    border: 1px solid rgba(255,255,255,0.1);
}

.help-overlay h3 {
    margin: 0 0 10px 0;
    font-size: 14px;
    color: var(--accent-primary);
}

.help-overlay ul {
    margin: 0;
    padding-left: 20px;
    font-size: 13px;
    line-height: 1.6;
}

.overlay-ui {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    pointer-events: none; 
    z-index: 10;
}

.controls-bar {
    display: flex;
    gap: 10px;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(10px);
    padding: 8px;
    border-radius: 20px;
    pointer-events: auto;
}

.icon-btn {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 6px 12px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    transition: all 0.2s;
    font-size: 13px;
}

.icon-btn:hover {
    background: rgba(255,255,255,0.1);
    color: white;
}

.icon-btn.active {
    background: var(--accent-primary);
    color: white;
}

.info-tag {
    background: rgba(0,0,0,0.5);
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
}
</style>
