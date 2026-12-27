# 3D Anatomical Models Attribution

The realistic 3D anatomical models in `human-atlas/models/` (`skeletal.glb`, `visceral.glb`, `cardiovascular.glb`, `nervous.glb`, `muscular.glb`, `joints.glb`, `lymphatic.glb`) and structural index (`za-systems.json`, `za-definitions.json`) are derived from open-source anatomical datasets for **non-commercial educational use**:

1. **Z-Anatomy** — Open-Source 3D Atlas of Human Anatomy by Gauthier Kervyn and Lluís Vinent (`https://www.z-anatomy.com/`), licensed under **CC BY-SA 4.0**.
2. **BodyParts3D** — Database Center for Life Science (DBCLS), Japan (`https://lifesciencedb.jp/bp3d/`), licensed under **CC BY-SA 2.1 Japan**.
3. **Web-optimized Draco GLB exports** — from `nqwrc/3d-anatomy` (`https://github.com/nqwrc/3d-anatomy`), licensed under **CC BY-NC-SA 4.0**.
4. **Human Reference Atlas (HuBMAP / CCF), Visible Human Female 3D reference organs** — by Kristen Browne and Heidi Schlehlein (`https://humanatlas.io/3d-reference-library`), licensed under **CC BY 4.0**. Used in `female-repro.glb`: uterus v1.2, fallopian tubes v1.2, ovaries v1.3, right mammary gland v1.1.
   Changes made: merged into one file, mammary gland decimated, Draco-compressed, recoloured and repositioned; mammary gland scaled to 78%; the left mammary gland is a mirror image of the right.
   Parts labelled `(schematic)` in the app (vagina, vulva, female urethra, and the ovarian, uterine, vaginal, perineal and clitoral vessels) are modelled in code from textbook proportions, not from scan data.
   `fat-male.glb`, `fat-female.glb` and `fat-visceral.glb` are modelled layers, not scan data: built in Blender by wrapping the Z-Anatomy muscles, bones, kidneys and vessels (1) and the HRA mammary gland fat (4) with approximate textbook thicknesses. As adaptations of (1) and (3) they carry the same licence terms.
   `skin-male.glb` and `skin-female.glb` (skin, nails, hair cap) are built the same way, also wrapping the superficial nerves and vessels; the ears are sculpted in code. Same licence terms.
5. **Google Draco 1.5.7 Decoder** (`human-atlas/draco/`) — Apache License 2.0.

Educational use only. Not certified for clinical diagnosis or medical treatment.

## Credits required with the Z-Anatomy files

These two lines must appear word for word wherever the models, or images made from them, are shared:

- BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan
- Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0

Work by other authors that Z-Anatomy includes and adapts:

- Cranial Nerves and Foramina - by University of Dundee, CAHID - CC-BY 4.0 (in `nervous.glb`)
- Anatomy of the Inner Ear - by University of Dundee School of Medicine - CC-BY-NC-SA 4.0 (cochlea and vestibule in `nervous.glb`)
- Kidney - by lissiecowley - CC-BY-NC 4.0 (in `visceral.glb`)
- "Brainder" and "White matter" from the University of Washington (no licence is stated upstream)
- Structure definitions in `za-definitions.json` - Wikipedia contributors - CC BY-SA 3.0 and GFDL (`https://en.wikipedia.org/wiki/Wikipedia:Copyrights`)

The inner ear and kidney models are the reason the body files may not be used commercially. Full upstream notice: `https://github.com/nqwrc/3d-anatomy/blob/master/NOTICE`.

## Humanoid Robotics 3D Models (`human-atlas/models/robots/`)

6. **Unitree G1 & Unitree H1-2 Official URDF / CAD Meshes** — by Unitree Robotics (`https://github.com/unitreerobotics/unitree_ros`), licensed under **BSD-3-Clause** (full text below). Converted from `g1_29dof_with_hand_rev_1_0.urdf` and `h1_2.urdf` into Draco-compressed GLB with real joint hierarchies preserved.
7. **NASA Valkyrie (R5) Official URDF / CAD Meshes & Textures** — by NASA Johnson Space Center (`val_description` via `https://github.com/gkjohnson/nasa-urdf-robots`), licensed under the **NASA Open Source Agreement 1.3** (full text in `robots/LICENSE-NASA-1.3.txt`, also at `https://opensource.org/license/NASA-1.3`). Converted from `valkyrie_A.urdf` into Draco-compressed GLB with original textures packed.
   Changes made: `nasa-valkyrie.glb` is a modification derived from the original NASA model, made for this site (Ratthai Kaona) on 25 December 2026. The URDF meshes and joints were combined into one Draco-compressed GLB and the textures are stored as WebP. The original source files are available from the repository above, which gives no separate copyright notice.

### Unitree licence text (BSD-3-Clause)

```text
BSD 3-Clause License

Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics")
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
