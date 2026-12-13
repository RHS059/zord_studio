"""Compact product studio for the bipedal hip. +Z is up, front view looks along +Y."""

import math
import bpy
from mathutils import Vector

COLLECTION = "Product studio"


def clear():
    studio = bpy.data.collections.get(COLLECTION)
    if studio:
        for obj in list(studio.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.collections.remove(studio)


def vertices():
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for item in bpy.context.scene.objects:
        if (
            item.type != "MESH"
            or item.hide_render
            or COLLECTION in [c.name for c in item.users_collection]
        ):
            continue
        ev = item.evaluated_get(dg)
        mat = ev.matrix_world
        for v in ev.data.vertices:
            yield mat @ v.co


def setup(
    azimuth=2,
    elevation=11,
    width=1600,
    height=1000,
    samples=24,
    fit=0.84,
    lens=105,
    contact=True,
    shadow_rays=4,
    follow_pose=True,
):
    """Build a self-contained render rig, framing the articulated model in its current pose."""
    clear()
    points = list(vertices())
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.render.filepath = "//Master-Bipedal-Hip.png"
    scene.eevee.taa_render_samples = samples
    scene.eevee.shadow_pool_size = "64"
    scene.eevee.gi_irradiance_pool_size = "16"
    scene.eevee.gi_cubemap_resolution = "256"
    scene.eevee.shadow_ray_count = shadow_rays
    scene.eevee.shadow_step_count = 10
    scene.eevee.use_raytracing = contact
    scene.eevee.fast_gi_method = "AMBIENT_OCCLUSION_ONLY"
    scene.eevee.fast_gi_distance = 2.0
    scene.eevee.fast_gi_quality = 0.8
    scene.eevee.fast_gi_ray_count = 2
    scene.eevee.ray_tracing_options.trace_max_roughness = 0.05
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.0
    group = bpy.data.collections.new(COLLECTION)
    scene.collection.children.link(group)

    def add(name, data, position):
        obj = bpy.data.objects.new(name, data)
        group.objects.link(obj)
        obj.location = position
        obj.hide_set(True)
        return obj

    # Bounding area in the camera's coordinates. Correct for perspective before fitting.
    theta, phi = math.radians(azimuth), math.radians(elevation)
    eye = Vector((math.sin(theta) * math.cos(phi), -math.cos(theta) * math.cos(phi), math.sin(phi)))
    rot = (-eye).to_track_quat("-Z", "Y")
    center = Vector([(min(p[i] for p in points) + max(p[i] for p in points)) / 2 for i in range(3)])
    size = (max(p.x for p in points) - min(p.x for p in points)) / 40
    project = [rot.inverted() @ (p - center) for p in points]
    cam = bpy.data.cameras.new("Studio lens")
    cam.lens = lens
    cam.sensor_width = 36
    cam.clip_start = 0.05 * size
    cam.clip_end = 900 * size
    cam.passepartout_alpha = 1.0
    dist = 140 * size
    offset = Vector((0, 0, 0))
    for _ in range(3):
        low, high = [], []
        for i in (0, 1):
            samples2 = [(p[i] - offset[i]) / (dist - p.z) for p in project]
            low.append(min(samples2))
            high.append(max(samples2))
            offset[i] += (low[-1] + high[-1]) * 0.5 * dist
        dist *= max(high[0] - low[0], (high[1] - low[1]) * width / height) * lens / (36 * fit)
    scene.camera = add("Studio camera", cam, center + rot @ offset + dist * eye)
    scene.camera.rotation_euler = rot.to_euler()
    # Back sweep parallel to the broad side of the component, like the reference.
    mesh = bpy.data.meshes.new("Studio sweep")
    mesh.from_pydata(
        [(x * size, 0, z * size) for x, z in ((-400, -400), (400, -400), (400, 400), (-400, 400))],
        [],
        [(0, 1, 2, 3)],
    )
    backdrop = add("Backdrop", mesh, (0, max(p.y for p in points) + 0.015 * size, 0))
    # Let the backplate recede as the X-axis swings. It must stay behind the pegs.
    if follow_pose and all("Hip_X." + side in bpy.data.objects for side in "LR"):
        driver = backdrop.driver_add("location", 1).driver
        for side in "LR":
            var = driver.variables.new()
            var.name = side.lower()
            var.type = "TRANSFORMS"
            var.targets[0].id = bpy.data.objects["Hip_X." + side]
            var.targets[0].transform_type = "ROT_X"
            var.targets[0].transform_space = "LOCAL_SPACE"
        driver.expression = "4.98 + 18.2 * max(abs(sin(l)), abs(sin(r)))"
    paper = bpy.data.materials.get("Blue grey paper") or bpy.data.materials.new("Blue grey paper")
    paper.use_nodes = True
    shader = paper.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (0.69, 0.74, 0.81, 1.0)
    shader.inputs["Roughness"].default_value = 0.88
    shader.inputs["Specular IOR Level"].default_value = 0.12
    backdrop.data.materials.append(paper)
    world = bpy.data.worlds.get("Studio environment") or bpy.data.worlds.new("Studio environment")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.64, 0.72, 0.86, 1)
    bg.inputs[1].default_value = 0.27

    def panel(name, position, w, h, watts, tint, shadows, target=(0, 0, 0)):
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.shape = "RECTANGLE"
        lamp.size, lamp.size_y = w * size, h * size
        lamp.color = tint
        lamp.energy = watts * size * size
        lamp.use_shadow = shadows
        lamp.specular_factor = 0.54 if shadows else 1.0
        lamp.use_shadow_jitter = False
        lamp.shadow_maximum_resolution = 0.007 * size
        obj = add(name, lamp, center + size * Vector(position))
        obj.rotation_euler = (Vector(target) - Vector(position)).to_track_quat("-Z", "Y").to_euler()
        return obj

    panel("Overhead softbox", (-19, -49, 53), 42, 27, 80000, (1.0, 0.937, 0.85), True)
    panel("Right window", (39, -37, 6), 16, 43, 15200, (0.75, 0.86, 1.0), False)
    panel("Edge strip", (10, 1, 37), 56, 7, 22000, (0.77, 0.88, 1.0), False)
    panel("Lower bounce", (-22, -12, -38), 36, 10, 3900, (0.88, 0.94, 1.0), False)
    bpy.context.view_layer.update()
    return scene
