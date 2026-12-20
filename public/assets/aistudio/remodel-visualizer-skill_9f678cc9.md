________________


name: remodel-visualizer description: Analyze user-provided photos of rooms, buildings, or outdoor spaces and generate structured visual redesign plans, material specifications, and palette graphics for remodel projects. Trigger when a user provides a photo of a space and asks to remodel, renovate, redesign, restyle, or visualize changes (or requests inspirational design ideas).
Remodel Visualizer
Analyze user-provided photos of homes, rooms, yards, or commercial spaces and create clear, comprehensive visual redesign concepts, material specifications, and visual color palette artifacts.
When to Use
* User provides or references a photo of a room, building exterior, or outdoor space and asks for remodel or renovation ideas.
* User wants to visualize specific changes (e.g., paint colors, flooring swaps, wall removal, cabinetry, countertop updates, hardware finishes, lighting).
* User provides a photo of a space without specific instructions and wants inspirational design concepts.
Core Workflow
Step 1: Spatial & Architectural Analysis
1. Identify Space Type & Purpose: Determine room category (e.g., primary bathroom, kitchen, open living area, exterior façade, outdoor patio).
2. Catalog Existing Key Features:
   * Fixed Architecture: Windows, door placements, ceiling height, structural columns, wall angles.
   * Finishes & Surfaces: Wall treatments (paint, wallpaper, paneling), flooring type/condition, countertops, backsplashes, cabinetry style.
   * Fixtures & Hardware: Plumbing fixtures, lighting styles, cabinet pulls, trim/molding.
   * Lighting & Spatial Flow: Natural light direction, existing artificial lighting, focal points, traffic paths.
Step 2: Determine Remodel Objectives
* Explicit User Directions:
   * Extract all concrete requested modifications (e.g., "remove wallpaper border", "dark charcoal walls", "quartz counter", "matte black hardware").
   * Fill in implicit design gaps with cohesive choices matching the overall style direction (e.g., complementary tile patterns or accent lighting).
* Inspiration Mode (No Description Provided):
   * Select a distinct, trending design direction (e.g., Modern Organic, Moody Minimalist, Warm Transitional, or Industrial Chic).
   * Develop a high-impact redesign concept that maximizes natural light, functional layout, and aesthetic value.
Step 3: Deliver Structured Redesign Plan
1. Visual Atmosphere & Narrative: A vivid description of the updated room mood, contrast, lighting, and overarching aesthetic transformation.
2. Material & Finish Specifications:
   * Walls & Ceiling: Paint color names/hex tones, wall paneling, tile backsplashes, trim finishes.
   * Flooring: Wood species/stains, tile materials/patterns, carpet textures.
   * Cabinetry & Surfaces: Cabinet style, finish, countertop material, edge profiles.
   * Fixtures & Hardware: Faucet styles, towel bars, cabinet hardware, light fixtures, shower enclosure finishes.
3. Scope & Execution Roadmap:
   * Distinguish cosmetic updates (e.g., painting, hardware replacement) from major structural work (e.g., moving plumbing, removing load-bearing walls).
   * Outline logical renovation sequence (Demo -> Mechanical/Plumbing -> Surfaces/Paint -> Flooring -> Fixtures/Hardware).
Step 4: Generate Visual Palette Artifact (PNG Graphic)
* Execute a Python script using PIL/Pillow or Matplotlib to generate a high-resolution Color Swatch & Material Moodboard Image (PNG).
* Include labeled color blocks representing:
   * Primary Wall Color
   * Accent / Trim Color
   * Cabinet Finish
   * Countertop & Tile Tone
   * Hardware / Fixture Finish (e.g., Matte Black #1A1A1A)
* Save the image in the workspace and provide the inline image/file link to the user.
Step 5: Iteration & Next Steps
* Offer tailored variations (e.g., alternate paint tones, budget-friendly material substitutes, or vanity configurations).
* Offer to generate a detailed material quantity estimator or project checklist.
Guidelines & Constraints
* Preserve Spatial Scale: Recommendations must respect the actual dimensions, lighting sources, and structural constraints of the photo.
* Maintain Clear Finish Distinction: Explicitly specify metal finishes (matte black, brushed brass, polished nickel) and finish sheen (matte, eggshell, satin).
* Actionable Precision: Provide specific paint shade names/families and tile formats (e.g., 12"x24" porcelain, 3"x6" subway) to make concepts immediately usable for contractor planning.