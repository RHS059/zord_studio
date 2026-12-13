"""Set the master hip's material finish and independent local rotations."""

import math
import bpy


def rgba(hex_color):
    def linear(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(linear(c / 255.0) for c in bytes.fromhex(hex_color.lstrip("#"))) + (1.0,)


def set_look(name="graphite"):
    if name not in ("graphite", "diagram"):
        raise ValueError(name)
    root = bpy.data.objects.get("Hip")
    if root and "Diagram" in root:
        root["Diagram"] = name == "diagram"
        root.update_tag()
        bpy.context.view_layer.update()
        return
    for mat in bpy.data.materials:
        if "hipColor" not in mat:
            continue
        color = rgba(mat["hipColor"] if name == "diagram" else mat["hipGraphite"])
        mat.diffuse_color = color
        mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = color
    bpy.context.view_layer.update()


def pose(left=(0, -10, 0), right=(0, 10, 0)):
    """Blender XYZ degrees. Positive X is the machine's left."""
    root = bpy.data.objects["Hip"]
    for side, rotations in [("L", left), ("R", right)]:
        for i, base in enumerate(("Hip_X.", "Hip_Y.", "Thigh_Z.")):
            prop = "XYZ"[i] + "." + side
            if prop in root:
                root[prop] = float(rotations[i])
            else:
                obj = bpy.data.objects[base + side]
                obj.rotation_euler[i] = math.radians(rotations[i])
    root.update_tag()
    bpy.context.view_layer.update()
