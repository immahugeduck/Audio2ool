# LiDAR Map Survey Skill

**Skill Name**: `lidar-map-survey`  
**Type**: Workflow  
**Created**: 2026-12-09  
**Status**: Active / Validated

## Description

Survey locations using LiDAR point clouds and map layers from USGS LidarExplorer, ArcGIS Scene Viewer, and compatible web viewers. Use when given coordinates, address, or place to identify features like buildings, terrain, vegetation, and structures with LiDAR accuracy.

Enable accurate feature identification and reporting for a given location. Focuses on efficient LiDAR interpretation (classification, elevation, intensity) combined with imagery and terrain layers.

**Important Note**: ArcGIS Earth is a desktop/mobile application. This skill uses equivalent web-based viewers that support browser automation:
- **USGS LidarExplorer** for LiDAR point clouds (3DEP)
- **ArcGIS Scene Viewer** for layered 3D/2D content

## Directory Structure

```
lidar-map-survey/
├── SKILL.md                          # Core instructions and workflow
├── CHANGELOG.md                      # Version history
├── evals/
│   ├── evals.json                    # Test cases (3+)
│   └── triggers.json                 # Trigger phrases
└── references/
    ├── viewers-and-layers.md         # URL patterns, viewers, layers, classification codes
    └── lidar-interpretation.md       # Feature identification guidelines
```

## Core Workflow

1. **Parse location**
   - Extract coordinates (decimal degrees preferred: lat, lon) or place name.
   - Resolve place names to coordinates if needed.
   - Note if location is in the US (3DEP LiDAR coverage) or elsewhere.

2. **Primary LiDAR survey (US locations)**
   - Navigate to: https://apps.nationalmap.gov/lidar-explorer/
   - Search by place name or coordinates.
   - Enable "Show where Lidar is available".
   - Define a small Area of Interest (AOI).
   - Open 3D point cloud visualization.
   - Interpret using classification, elevation, and intensity coloring.
   - Note quality level (QL), collection date, and point density.

3. **Layered context with ArcGIS Scene Viewer**
   - Construct viewpoint URL:
     `https://www.arcgis.com/home/webscene/viewer.html?viewpoint=cam:{lon},{lat},{alt};{heading},{tilt}`
   - Add useful layers (World Imagery, Terrain, 3D Buildings, Hydrography, etc.).
   - Cross-reference visual features with LiDAR observations.

4. **Interpretation and reporting**
   - Describe features with confidence levels based on data source.
   - Report buildings, canopy, terrain slope, water, roads, clearings, anomalies.
   - Always state data source, approximate date, and quality.
   - Note limitations (coverage gaps, data age, resolution).

5. **Fallbacks**
   - Non-US locations or no LiDAR coverage → Scene Viewer imagery + terrain only.

## Key Resources

- **USGS LidarExplorer**: https://apps.nationalmap.gov/lidar-explorer/
- **ArcGIS Scene Viewer**: https://www.arcgis.com/home/webscene/viewer.html
- **OpenLiDARViewer** (alternative): https://app.openlidarviewer.org/

### LiDAR Classification Codes (ASPRS / 3DEP)
| Code | Class              |
|------|--------------------|
| 1    | Unclassified       |
| 2    | Ground             |
| 3    | Low vegetation     |
| 4    | Medium vegetation  |
| 5    | High vegetation    |
| 6    | Building           |
| 7    | Low point (noise)  |
| 9    | Water              |
| 10   | Rail               |
| 11   | Road surface       |
| 17   | Bridge deck        |
| 18   | High noise         |

## Example Triggers

- "Survey this location with LiDAR and map layers"
- "Interpret features at these coordinates using LiDAR viewers"
- "Analyze the site with LiDAR point clouds for buildings and terrain"

## Example Use Cases

- Survey features at specific coordinates (e.g., 39.7684, -86.1581)
- Analyze a place name (e.g., Greencastle, Indiana) for structures and canopy
- Non-US location fallback to imagery/terrain

## Reporting Standards

- Always cite source: e.g., "From USGS 3DEP LiDAR (approx. [year], QL[x]) + World Imagery"
- Prefer relative descriptions when exact measurements aren't available
- High confidence for presence/absence of major features in covered areas
- Explicitly note gaps or limitations

---

**Ready for testing.** Provide coordinates, an address, or a place name to survey features using LiDAR and map layers.
