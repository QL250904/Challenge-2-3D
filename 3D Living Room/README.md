# 3D Living Room Design App

A web-based 3D application for designing living room layouts. Built with **Three.js** and **Vanilla JavaScript**.

## Features

- **3D Environment**: Interactive room with realistic lighting and shadows.
- **Furniture Customization**:
  - Add Sofas, Tables, and Chairs.
  - Move furniture with drag-and-drop (Grid Snapping enabled).
  - Change colors dynamically.
  - Delete items.
- **Camera Controls**: Orbit, Zoom, and Pan to explore the design.
- **UI**: Modern, glassmorphism-style interface.

## Quick Start

Since this project uses ES Modules, it requires a local web server to run correctly (due to browser security policies blocking `file://` imports).

### Method 1: Using VS Code (Recommended)
1. Open this folder in **VS Code**.
2. Install the **Live Server** extension.
3. Right-click `index.html` and select **"Open with Live Server"**.

### Method 2: Python
If you have Python installed:
```bash
# Run in the project directory
python -m http.server
# Open http://localhost:8000 in your browser
```

### Method 3: Node.js (If available)
```bash
npx vite
# or
npx http-server
```

## Controls

- **Left Click**: Select object.
- **Click & Drag**: Move selected object (snaps to grid).
- **Orbit**: Click & Drag background (or Right Click & Drag).
- **Zoom**: Mouse Wheel.
- **Pan**: Right Click & Drag (or Shift + Left Click).

## Technology Stack

- **Three.js** (v0.160.0): 3D Rendering Engine.
- **HTML5/CSS3**: UI and structure.
- **Vite** (Optional): Build tool (configured but dependencies not installed due to environment limits).

## Assets
- No external assets (textures/models) are used. All geometry is procedurally generated using Three.js Primitives.
