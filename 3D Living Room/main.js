import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Global Variables ---
let scene, camera, renderer, controls;
let raycaster, mouse;
let floorPlane;
let furnitureObjects = []; // Objects that can be selected/moved
let selectedObject = null;
let isDragging = false;
let dragOffset = new THREE.Vector3();
let hoverObject = null;

// UI Elements
const uiPropertiesPanel = document.getElementById('properties-panel');
const colorPicker = document.getElementById('color-picker');
const deleteBtn = document.getElementById('delete-btn');
const resetBtn = document.getElementById('reset-btn');

// --- Initialization ---
function init() {
    // 1. Scene Setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x121212); // Very dark grey background, almost black
    scene.fog = new THREE.Fog(0x121212, 10, 50);

    // 2. Camera
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(8, 8, 8);
    camera.lookAt(0, 0, 0);

    // 3. Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);

    // 4. Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.1; // Don't go below ground
    controls.minDistance = 2;
    controls.maxDistance = 20;

    // 5. Lighting
    setupLights();

    // 6. Environment (Room)
    createRoom('medium');

    // 7. Raycaster & Interaction
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    setupUI();

    // Loop
    renderer.setAnimationLoop(animate);
}

function setupLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);
}

let roomGroup;

function createRoom(sizeType) {
    if (roomGroup) {
        scene.remove(roomGroup);
    }
    roomGroup = new THREE.Group();
    scene.add(roomGroup);

    let size = 20;
    if (sizeType === 'small') size = 10;
    if (sizeType === 'large') size = 30;

    // Floor
    const floorGeometry = new THREE.PlaneGeometry(size, size);
    const floorMaterial = new THREE.MeshStandardMaterial({
        color: 0xeeeeee,
        roughness: 0.8,
        metalness: 0.1
    });
    // Add grid helper for better visualization
    const gridHelper = new THREE.GridHelper(size, size, 0xcccccc, 0xeeeeee);
    gridHelper.position.y = 0.01;
    roomGroup.add(gridHelper);

    floorPlane = new THREE.Mesh(floorGeometry, floorMaterial);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.receiveShadow = true;
    roomGroup.add(floorPlane);

    // Walls
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xf0f0f0 });
    const wallHeight = 5;

    // Back Wall
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(size, wallHeight), wallMaterial);
    backWall.position.set(0, wallHeight / 2, -size / 2);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Left Wall
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(size, wallHeight), wallMaterial);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-size / 2, wallHeight / 2, 0);
    leftWall.receiveShadow = true;
    roomGroup.add(leftWall);
}

// --- Furniture Creation ---

// Helper to create a Mesh with shadow props
function createMesh(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function createSofa() {
    const group = new THREE.Group();
    group.userData.type = 'sofa';

    const color = 0x3b82f6; // Blue default
    const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.9 });

    // Base
    const base = createMesh(new THREE.BoxGeometry(2.2, 0.5, 1), mat);
    base.position.y = 0.25;
    group.add(base);

    // Backrest
    const back = createMesh(new THREE.BoxGeometry(2.2, 0.8, 0.3), mat);
    back.position.set(0, 0.65, -0.35);
    group.add(back);

    // Armrests
    const armL = createMesh(new THREE.BoxGeometry(0.3, 0.8, 1), mat);
    armL.position.set(-0.95, 0.4, 0);
    group.add(armL);

    const armR = createMesh(new THREE.BoxGeometry(0.3, 0.8, 1), mat);
    armR.position.set(0.95, 0.4, 0);
    group.add(armR);

    // Initial position
    group.position.set(0, 0, 0);

    addToScene(group);
}

function createTable() {
    const group = new THREE.Group();
    group.userData.type = 'table';

    const mat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.6 });

    // Top
    const top = createMesh(new THREE.CylinderGeometry(1, 1, 0.1, 32), mat);
    top.position.y = 0.8;
    group.add(top);

    // Leg
    const leg = createMesh(new THREE.CylinderGeometry(0.1, 0.2, 0.8, 16), mat);
    leg.position.y = 0.4;
    group.add(leg);

    // Base
    const base = createMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), mat);
    base.position.y = 0.025;
    group.add(base);

    group.position.set(0, 0, 0);
    addToScene(group);
}

function createChair() {
    const group = new THREE.Group();
    group.userData.type = 'chair';

    const mat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 });

    // Seat
    const seat = createMesh(new THREE.BoxGeometry(0.6, 0.1, 0.6), mat);
    seat.position.y = 0.5;
    group.add(seat);

    // Back
    const back = createMesh(new THREE.BoxGeometry(0.6, 0.6, 0.1), mat);
    back.position.set(0, 0.85, -0.25);
    group.add(back);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.05, 0.04, 0.5);
    const legFL = createMesh(legGeo, mat); legFL.position.set(-0.25, 0.25, 0.25);
    const legFR = createMesh(legGeo, mat); legFR.position.set(0.25, 0.25, 0.25);
    const legBL = createMesh(legGeo, mat); legBL.position.set(-0.25, 0.25, -0.25);
    const legBR = createMesh(legGeo, mat); legBR.position.set(0.25, 0.25, -0.25);

    group.add(legFL, legFR, legBL, legBR);

    group.position.set(0, 0, 0);
    addToScene(group);
}

function addToScene(object) {
    // Basic spawning logic to avoid direct overlap? 
    // For now just spawn at center.
    scene.add(object);
    furnitureObjects.push(object);
    selectObject(object);
}

// --- Interaction Logic ---

function onPointerMove(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    if (isDragging && selectedObject) {
        // Intersect with floor plane to drag
        const intersects = raycaster.intersectObject(floorPlane);
        if (intersects.length > 0) {
            const point = intersects[0].point;
            // Snap to grid (0.5 unit)
            const snap = 0.5;
            selectedObject.position.x = Math.round(point.x / snap) * snap;
            selectedObject.position.z = Math.round(point.z / snap) * snap;
        }
        return; // Skip hover logic while dragging
    }

    // Hover logic
    const intersects = raycaster.intersectObjects(furnitureObjects, true);
    if (intersects.length > 0) {
        // Normalize to the group
        let obj = intersects[0].object;
        while (obj.parent && obj.parent !== scene) {
            obj = obj.parent;
        }

        if (hoverObject !== obj) {
            if (hoverObject) {
                // Reset cursor
                document.body.style.cursor = 'default';
            }
            hoverObject = obj;
            document.body.style.cursor = 'pointer';
        }
    } else {
        if (hoverObject) {
            document.body.style.cursor = 'default';
            hoverObject = null;
        }
    }
}

function onPointerDown(event) {
    if (event.button !== 0) return; // Only left click

    // Check if clicked on UI
    if (event.target.closest('#ui-container')) return;

    if (hoverObject) {
        selectObject(hoverObject);
        isDragging = true;
        controls.enabled = false; // Disable camera orbit while dragging
    } else {
        deselectObject();
    }
}

function onPointerUp() {
    isDragging = false;
    controls.enabled = true;
}

function selectObject(obj) {
    if (selectedObject && selectedObject !== obj) {
        // clear previous selection visual
        setSelectionEffect(selectedObject, false);
    }
    selectedObject = obj;
    setSelectionEffect(selectedObject, true);

    // Update UI
    uiPropertiesPanel.classList.remove('hidden');

    // Get color from first mesh child (assuming uniform color for simplification)
    const mesh = obj.children.find(c => c.isMesh);
    if (mesh) {
        colorPicker.value = '#' + mesh.material.color.getHexString();
    }
}

function deselectObject() {
    if (selectedObject) {
        setSelectionEffect(selectedObject, false);
        selectedObject = null;
    }
    uiPropertiesPanel.classList.add('hidden');
}

function setSelectionEffect(obj, isSelected) {
    // Simple visual feedback: BoxHelper or Emissive
    // Let's use a box helper attached to the scene so it doesn't scale with the object weirdly
    // Actually, simple emissive bump is premium
    obj.traverse((child) => {
        if (child.isMesh) {
            if (isSelected) {
                child.material.emissive.setHex(0x333333);
            } else {
                child.material.emissive.setHex(0x000000);
            }
        }
    });
}

function updateSelectedColor(hexColor) {
    if (!selectedObject) return;
    selectedObject.traverse((child) => {
        if (child.isMesh) {
            child.material.color.set(hexColor);
        }
    });
}

function deleteSelected() {
    if (!selectedObject) return;
    scene.remove(selectedObject);
    furnitureObjects = furnitureObjects.filter(o => o !== selectedObject);
    deselectObject();
}

function resetRoom() {
    // Remove all furniture
    furnitureObjects.forEach(obj => scene.remove(obj));
    furnitureObjects = [];
    deselectObject();
}

// --- UI Event Listeners ---
function setupUI() {
    document.getElementById('add-sofa-btn').addEventListener('click', createSofa);
    document.getElementById('add-table-btn').addEventListener('click', createTable);
    document.getElementById('add-chair-btn').addEventListener('click', createChair);

    colorPicker.addEventListener('input', (e) => {
        updateSelectedColor(e.target.value);
    });

    deleteBtn.addEventListener('click', deleteSelected);
    resetBtn.addEventListener('click', resetRoom);

    document.getElementById('room-size-select').addEventListener('change', (e) => {
        createRoom(e.target.value);
    });
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    controls.update();
    renderer.render(scene, camera);
}

// Start
init();
