# 3D Anatomical Models Attribution

The realistic 3D anatomical models in `human-atlas/models/` (`skeletal.glb`, `visceral.glb`, `cardiovascular.glb`, `nervous.glb`, `muscular.glb`, `joints.glb`, `lymphatic.glb`) and structural index (`za-systems.json`, `za-definitions.json`) are derived from open-source anatomical datasets for **non-commercial educational use**:

1. **Z-Anatomy** — Open-Source 3D Atlas of Human Anatomy by Gauthier Kervyn and Lluís Vinent (`https://www.z-anatomy.com/`), licensed under **CC BY-SA 4.0**.
2. **BodyParts3D** — Database Center for Life Science (DBCLS), Japan (`https://lifesciencedb.jp/bp3d/`), licensed under **CC BY-SA 2.1 Japan**.
3. **Web-optimized Draco GLB exports** — from `nqwrc/3d-anatomy` (`https://github.com/nqwrc/3d-anatomy`), licensed under **CC BY-NC-SA 4.0**.
4. **Human Reference Atlas (HuBMAP / CCF), Visible Human Female 3D reference organs** — by Kristen Browne and Heidi Schlehlein (`https://humanatlas.io/3d-reference-library`), licensed under **CC BY 4.0**. Used in `female-repro.glb`: uterus v1.2, fallopian tubes v1.2, ovaries v1.3, right mammary gland v1.1.
   Changes made: merged into one file, mammary gland decimated, Draco-compressed, recoloured and repositioned; mammary gland scaled to 78%; the left mammary gland is a mirror image of the right.
   Parts labelled `(schematic)` in the app (vagina, vulva, female urethra, and the ovarian, uterine, vaginal, perineal and clitoral vessels) are modelled in code from textbook proportions, not from scan data.
   `fat-male.glb`, `fat-female.glb` and `fat-visceral.glb` are modelled layers, not scan data: built in Blender by wrapping the Z-Anatomy muscles, bones, kidneys and vessels (1) and the HRA mammary gland fat (4) with approximate textbook thicknesses. As adaptations of (1) and (3) they carry the same licence terms.
5. **Google Draco 1.5.7 Decoder** (`human-atlas/draco/`) — Apache License 2.0.

Educational use only. Not certified for clinical diagnosis or medical treatment.

## Humanoid Robotics 3D Models (`human-atlas/models/robots/`)

6. **Unitree G1 & Unitree H1-2 Official URDF / CAD Meshes** — by Unitree Robotics (`https://github.com/unitreerobotics/unitree_ros`), licensed under **BSD-3-Clause**. Converted from `g1_29dof_with_hand_rev_1_0.urdf` and `h1_2.urdf` into Draco-compressed GLB with real joint hierarchies preserved.
7. **NASA Valkyrie (R5) Official URDF / CAD Meshes & Textures** — by NASA Johnson Space Center (`val_description` via `https://github.com/gkjohnson/nasa-urdf-robots`). Converted from `valkyrie_A.urdf` into Draco-compressed GLB with original textures packed.
