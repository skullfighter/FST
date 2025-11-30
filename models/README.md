# 3D Models Directory

Place your `.glb` or `.gltf` 3D model files here!

## Supported Formats

- **GLB** (`.glb`) - Binary GLTF (recommended, smaller file size)
- **GLTF** (`.gltf`) - Text-based GLTF with separate textures

## Where to Find Free 3D Models

### Popular Sources:
1. **Sketchfab** - https://sketchfab.com/
   - Filter by "Downloadable" and "Free"
   - Download as GLTF format

2. **Three.js Examples** - https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf
   - Official Three.js sample models

3. **Poly Haven** - https://polyhaven.com/models
   - Free high-quality models

4. **Quaternius** - http://quaternius.com/
   - Free low-poly models

5. **Kenney** - https://www.kenney.nl/assets
   - Game assets and 3D models

6. **glTF Sample Models** - https://github.com/KhronosGroup/glTF-Sample-Models
   - Reference models for testing

## Using Your Models

### Option 1: Online URL
Use the direct URL to any `.glb` or `.gltf` file:
```
https://example.com/models/chair.glb
```

### Option 2: Local Files (Advanced)
To serve local models:

1. Place your `.glb` files in this `models/` folder

2. Start a local file server in the FST directory:
   ```bash
   # Using Python
   python -m http.server 8080
   
   # Or using Node.js
   npx serve -p 8080
   ```

3. Use the URL in your product:
   ```
   http://localhost:8080/models/yourmodel.glb
   ```

## Example URLs from Three.js

Try these free sample models:

- **Robot**: `https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb`
- **Flamingo**: `https://threejs.org/examples/models/gltf/Flamingo.glb`
- **Parrot**: `https://threejs.org/examples/models/gltf/Parrot.glb`
- **Horse**: `https://threejs.org/examples/models/gltf/Horse.glb`
- **Stork**: `https://threejs.org/examples/models/gltf/Stork.glb`

## Tips

- Keep models under 10MB for good performance
- Use GLB format (binary) for smaller file sizes
- Models should be properly centered and scaled
- The app will auto-scale models to fit the scene
- You can apply color tints to models using the color picker

## Creating Your Own Models

Use these free tools to create 3D models:

- **Blender** (Free) - https://www.blender.org/
- **SketchUp Free** - https://www.sketchup.com/plans-and-pricing/sketchup-free
- **Tinkercad** (Browser-based) - https://www.tinkercad.com/

Export as GLTF/GLB format when saving.
