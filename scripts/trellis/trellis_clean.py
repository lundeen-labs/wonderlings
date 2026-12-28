"""First Blender pass on a TRELLIS mesh (GPU brief §4.4 via §4.1 step 2-3): import, stand it on the ground 1 m
tall, decimate under the skin's share of the triangle budget, give it the brief's material (Principled BSDF,
subsurface 0.1, coat 0.5, 1024 colour + roughness images), and render 8 level orthographic views with the exact
pixel-to-world mapping of each, for the landmark step (landmarks/<id>.json) and for checking the shape.

  blender -b --factory-startup -P scripts/blender/characters/trellis_clean.py -- --id nell

Reads E:/tmp/trellis/<id>/raw.glb, writes E:/tmp/trellis/<id>/clean.blend and views/ (az_000.png ... az_315.png,
views.json). Knows no animal.
"""

from __future__ import annotations  # type hints may name classes before they exist

import json  # the view mapping
import math  # angles
import sys  # argument parsing after Blender's "--"
from pathlib import Path  # file paths

import bpy  # Blender's Python API
from mathutils import Vector  # vectors

sys.path.insert(0, str(Path(__file__).resolve().parent))  # so the kit modules import
import chibi_kit as kit  # noqa: E402  reset, decimate, triangle count
import chibi_render as rnd  # noqa: E402  studio light and render
import land_light  # noqa: E402  camera axes (shared with the land relight)

WORK = Path(r"E:\tmp\trellis")  # TRELLIS outputs and the working files (outside git)
SKIN_BUDGET = 12500  # the skin's share of 15k: eyes and lids take the rest
VIEW_PX = 640  # landmark view size in pixels
VIEW_SPAN = 1.5  # metres covered by each view: a 1 m animal plus room on every side
ROUGHNESS = 0.4  # the glossy-but-soft chibi finish, as a flat 1024 roughness image


def import_mesh(path: Path) -> bpy.types.Object:
    """Import the TRELLIS GLB, join its meshes into one object named 'skin' and return it."""
    bpy.ops.import_scene.gltf(filepath=str(path))  # glTF is Y-up; the importer turns it Z-up
    meshes = [ob for ob in bpy.context.scene.objects if ob.type == "MESH"]  # everything imported
    bpy.ops.object.select_all(action="DESELECT")  # clear the selection
    for ob in meshes:  # select all parts
        ob.select_set(True)  # selected
    bpy.context.view_layer.objects.active = meshes[0]  # the join target
    if len(meshes) > 1:  # several parts
        bpy.ops.object.join()  # one object
    skin = bpy.context.view_layer.objects.active  # the joined mesh
    skin.parent = None  # drop any importer empty
    for ob in [o for o in bpy.context.scene.objects if o.type == "EMPTY"]:  # importer helper objects
        bpy.data.objects.remove(ob)  # not needed
    skin.name = skin.data.name = "skin"  # a stable name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)  # bake the import transform
    return skin  # the mesh


def stand(skin: bpy.types.Object) -> None:
    """Scale `skin` to 1 m tall, feet on Z = 0, centred on X and Y."""
    vs = [skin.matrix_world @ v.co for v in skin.data.vertices]  # world positions
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))  # box minimum
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))  # box maximum
    k = 1.0 / (hi.z - lo.z)  # scale to 1 m tall
    skin.location = Vector((-(lo.x + hi.x) / 2 * k, -(lo.y + hi.y) / 2 * k, -lo.z * k))  # centre and ground
    skin.scale = (k, k, k)  # 1 m tall
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)  # bake it


def clean(skin: bpy.types.Object) -> int:
    """Weld duplicate vertices, smooth-shade and decimate under SKIN_BUDGET; returns the triangle count."""
    bpy.context.view_layer.objects.active = skin  # operate on the skin
    bpy.ops.object.mode_set(mode="EDIT")  # edit mode
    bpy.ops.mesh.select_all(action="SELECT")  # everything
    bpy.ops.mesh.remove_doubles(threshold=0.0005)  # weld seams TRELLIS leaves split (UVs are kept)
    bpy.ops.object.mode_set(mode="OBJECT")  # back
    for p in skin.data.polygons:  # smooth shading
        p.use_smooth = True  # on every face
    if kit.triangles(skin) > SKIN_BUDGET:  # over the skin's share
        mod = skin.modifiers.new("decimate", "DECIMATE")  # collapse decimation keeps UVs
        mod.ratio = SKIN_BUDGET * 0.98 / kit.triangles(skin)  # just under budget
        bpy.ops.object.modifier_apply(modifier=mod.name)  # bake it
    return kit.triangles(skin)  # what is left


def material(skin: bpy.types.Object, aid: str) -> None:
    """Swap TRELLIS's material for the brief's: Principled BSDF reading its baked 1024 colour image, a 1024
    roughness image, subsurface 0.1, coat 0.5. No procedural nodes, so the glTF export carries it whole."""
    old = skin.data.materials[0] if skin.data.materials else None  # TRELLIS's material
    colour = None  # its base colour image
    if old and old.use_nodes:  # find the image feeding Base Color
        for n in old.node_tree.nodes:  # every node
            if n.type == "TEX_IMAGE" and n.image:  # an image texture
                colour = n.image  # the baked colour
                break  # TRELLIS writes one
    if colour is None:  # no texture came with it
        raise RuntimeError(f"{aid}: TRELLIS mesh has no colour texture")  # fail loudly
    if max(colour.size) > 1024:  # brief: textures 1024 at most
        colour.scale(1024, 1024)  # shrink
    colour.name = f"{aid}_basecolor"  # a clear name in the GLB
    rough = bpy.data.images.new(f"{aid}_roughness", 1024, 1024)  # the roughness image
    rough.generated_color = (ROUGHNESS, ROUGHNESS, ROUGHNESS, 1.0)  # one soft-gloss value everywhere
    rough.pack()  # store it in the .blend
    mat = bpy.data.materials.new(f"{aid} skin")  # the new material
    mat.use_nodes = True  # node based
    nt = mat.node_tree  # its nodes
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")  # the Principled BSDF
    tc = nt.nodes.new("ShaderNodeTexImage")  # colour image node
    tc.image = colour  # the baked colour
    tr = nt.nodes.new("ShaderNodeTexImage")  # roughness image node
    tr.image = rough  # the roughness
    tr.image.colorspace_settings.name = "Non-Color"  # data, not colour
    nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])  # colour in
    nt.links.new(tc.outputs["Color"], bsdf.inputs["Subsurface Radius"])  # scatter tinted by the skin colour
    nt.links.new(tr.outputs["Color"], bsdf.inputs["Roughness"])  # roughness in
    bsdf.inputs["Subsurface Weight"].default_value = 0.1  # a little soft light through the skin (brief)
    bsdf.inputs["Subsurface Scale"].default_value = 0.02  # metres: thin, so details stay crisp
    bsdf.inputs["Coat Weight"].default_value = 0.5  # glossy coat (brief)
    bsdf.inputs["Coat Roughness"].default_value = 0.15  # a smooth coat
    bsdf.inputs["Metallic"].default_value = 0.0  # never metal
    skin.data.materials.clear()  # drop TRELLIS's
    skin.data.materials.append(mat)  # use ours


def views(scene: bpy.types.Scene, skin: bpy.types.Object, out: Path) -> None:
    """Render 8 level orthographic views around the animal and write views.json: for each view the camera's
    right and up vectors, the centre and the span, so pixel (u, v) maps to world centre + right*(u/px - 0.5)*span
    + up*(0.5 - v/px)*span (plus an unknown depth along the view)."""
    out.mkdir(parents=True, exist_ok=True)  # the views folder
    rnd.studio(scene)  # neutral light
    centre = Vector((0.0, 0.0, 0.5))  # the middle of a 1 m animal standing at the origin
    meta = {"px": VIEW_PX, "span": VIEW_SPAN, "centre": list(centre), "views": {}}  # the mapping
    for az in range(0, 360, 45):  # 8 views
        right, up, toward = land_light.picture_axes(az, 0.0)  # level camera frame
        cam = bpy.data.cameras.new(f"view {az}")  # camera data
        cam.type = "ORTHO"  # orthographic: pixels map linearly to metres
        cam.ortho_scale = VIEW_SPAN  # metres across
        ob = bpy.data.objects.new(f"view {az}", cam)  # its object
        scene.collection.objects.link(ob)  # into the scene
        ob.location = centre + toward * 6.0  # in front, far enough
        ob.rotation_euler = (-toward).to_track_quat("-Z", "Y").to_euler()  # look at the centre, Z up
        cam.clip_end = 20.0  # see everything
        scene.camera = ob  # render from it
        rnd.render(scene, out / f"az_{az:03d}.png", px=VIEW_PX, samples=32)  # the view
        meta["views"][f"{az:03d}"] = {"right": list(right), "up": list(up), "toward": list(toward)}  # its frame
        bpy.data.objects.remove(ob)  # next view gets its own camera
    (out / "views.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")  # the mapping


def main() -> None:
    """Import, stand, clean, re-material, save and render the views for one animal."""
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []  # arguments after "--"
    aid = argv[argv.index("--id") + 1]  # the animal
    work = WORK / aid  # its working folder
    scene = kit.reset()  # empty file, Cycles on the GPU
    skin = import_mesh(work / "raw.glb")  # TRELLIS's mesh
    stand(skin)  # 1 m, on the ground
    tris = clean(skin)  # welded and decimated
    material(skin, aid)  # the brief's material
    print(f"[trellis_clean] {aid}: skin {tris} triangles", flush=True)  # report
    bpy.ops.file.pack_all()  # keep the images inside the .blend
    bpy.ops.wm.save_as_mainfile(filepath=str(work / "clean.blend"), compress=True)  # the cleaned model
    views(scene, skin, work / "views")  # the landmark views
    print(f"[trellis_clean] {aid}: views -> {work / 'views'}", flush=True)  # report


if __name__ == "__main__":  # run under Blender
    main()  # go
