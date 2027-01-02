"""Render seven original BAYSIDE cinematic scenes with Blender 5.x.

Run from a terminal (the path to Blender may be adjusted):
  blender --background --factory-startup --python tools/cinematic/render_scenes.py -- --scene island-arrival

Every mesh, material, light and animation is generated here. No external models,
images, video clips, fonts or stock assets are read by this script.
"""
import argparse
import math
import os
import random
import sys
import tempfile

import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BLEND_DIR = os.path.join(ROOT, 'tools', 'cinematic', 'blend')
FRAME_ROOT = os.path.join(tempfile.gettempdir(), 'bayside-original-frames')
FPS = 24
FRAMES = 240  # ten seconds; also covers the eight-second slot plus crossfade
MATERIALS = {}

SCENE_INFO = {
    'island-arrival': ('01-island-arrival', 'Island Arrival', 'A procedural aerial approach over an original island and coastal city.'),
    'city-traffic': ('02-city-traffic', 'City Traffic', 'An original busy intersection with independent traffic and pedestrians.'),
    'beach-life': ('03-beach-life', 'Beach Life', 'An original warm beach with palms, waves, people and distant traffic.'),
    'rainy-downtown': ('04-rainy-downtown', 'Rainy Downtown', 'An original rainy night street with wet reflections and illuminated windows.'),
    'night-traffic': ('05-night-traffic', 'Night Traffic', 'An original aerial night city with moving traffic and light trails.'),
    'sports-car': ('06-sports-car', 'Sports Car', 'An original procedural sports car tracked through a city street.'),
    'coastal-highway': ('07-coastal-highway', 'Coastal Highway', 'An original coastal road with ocean, vegetation and a moving vehicle.'),
}


def reset_scene():
    global MATERIALS
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    MATERIALS = {}
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.fps_base = 1.0
    scene.frame_start = 1
    scene.frame_end = FRAMES
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.render.image_settings.compression = 15
    scene.render.film_transparent = False
    scene.render.use_file_extension = True
    scene.render.use_overwrite = False
    if hasattr(scene.render, 'use_persistent_data'):
        scene.render.use_persistent_data = True
    if hasattr(scene, 'eevee'):
        if hasattr(scene.eevee, 'taa_render_samples'):
            scene.eevee.taa_render_samples = 16
        if hasattr(scene.eevee, 'use_gtao'):
            scene.eevee.use_gtao = True
    try:
        scene.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    scene['original_procedural_cinematic'] = True
    scene['external_assets_used'] = False
    return scene


def material(name, color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0, alpha=1.0):
    if name in MATERIALS:
        return MATERIALS[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, alpha)
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
        mat.surface_render_method = 'DITHERED'
    if emission is not None:
        emission_input = bsdf.inputs.get('Emission Color') or bsdf.inputs.get('Emission')
        if emission_input:
            emission_input.default_value = (*emission, 1.0)
        strength = bsdf.inputs.get('Emission Strength')
        if strength:
            strength.default_value = emission_strength
    MATERIALS[name] = mat
    return mat


def assign(obj, mat):
    obj.data.materials.append(mat)
    return obj


def cube(name, loc, scale, mat, bevel=0.0, rotation=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    if rotation is not None:
        obj.rotation_euler = rotation
    if bevel:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        mod = obj.modifiers.new('Soft manufactured edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    assign(obj, mat)
    return obj


def sphere(name, loc, scale, mat, segments=16, rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    assign(obj, mat)
    return obj


def cylinder(name, loc, radius, depth, mat, vertices=16, rotation=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    obj = bpy.context.object
    obj.name = name
    if rotation is not None:
        obj.rotation_euler = rotation
    assign(obj, mat)
    return obj


def plane(name, loc, scale, mat, rotation=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (scale[0], scale[1], 1)
    if rotation is not None:
        obj.rotation_euler = rotation
    assign(obj, mat)
    return obj


def empty(name, loc=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = loc
    return obj


def linear_keys(obj):
    if not obj.animation_data or not obj.animation_data.action:
        return
    action = obj.animation_data.action
    # Blender 4.x/5.x compatible where fcurves are directly available.
    for curve in getattr(action, 'fcurves', []):
        for point in curve.keyframe_points:
            point.interpolation = 'LINEAR'


def animate_location(obj, start, end, linear=True):
    obj.location = start
    obj.keyframe_insert(data_path='location', frame=1)
    obj.location = end
    obj.keyframe_insert(data_path='location', frame=FRAMES + 1)
    if linear:
        linear_keys(obj)


def animate_rotation(obj, start, end):
    obj.rotation_euler = start
    obj.keyframe_insert(data_path='rotation_euler', frame=1)
    obj.rotation_euler = end
    obj.keyframe_insert(data_path='rotation_euler', frame=FRAMES + 1)
    linear_keys(obj)


def world(color, strength=0.35):
    world_data = bpy.data.worlds.new('Original cinematic world')
    world_data.use_nodes = True
    background = world_data.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value = (*color, 1)
    background.inputs['Strength'].default_value = strength
    bpy.context.scene.world = world_data


def sky_dome(top, bottom, strength=0.8):
    mat = bpy.data.materials.new('Original procedural sky gradient')
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    output = nodes.get('Material Output')
    coordinates = nodes.new('ShaderNodeTexCoord')
    separate = nodes.new('ShaderNodeSeparateXYZ')
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (*bottom, 1)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (*top, 1)
    emission = nodes.new('ShaderNodeEmission')
    emission.inputs['Strength'].default_value = strength
    links.new(coordinates.outputs['Generated'], separate.inputs[0])
    links.new(separate.outputs['Z'], ramp.inputs[0])
    links.new(ramp.outputs['Color'], emission.inputs['Color'])
    links.new(emission.outputs[0], output.inputs['Surface'])
    dome = sphere('Sky dome', (0, 0, 0), (450, 450, 450), mat, segments=32, rings=16)
    if hasattr(dome, 'visible_shadow'):
        dome.visible_shadow = False


def light(name, kind, loc, color, energy, size=5.0):
    data = bpy.data.lights.new(name, kind)
    data.color = color
    data.energy = energy
    if kind == 'AREA':
        data.shape = 'DISK'
        data.size = size
    elif kind == 'SUN':
        data.angle = 0.12
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = loc
    return obj


def camera(scene, positions, targets=None, lens=38, follow=None, follow_offset=(0, 0, 1)):
    target = empty('Camera aim')
    if follow is not None:
        target.parent = follow
        target.location = follow_offset
    data = bpy.data.cameras.new('Original cinematic camera')
    data.lens = lens
    data.clip_end = 1000
    cam = bpy.data.objects.new('Original cinematic camera', data)
    scene.collection.objects.link(cam)
    constraint = cam.constraints.new(type='TRACK_TO')
    constraint.target = target
    constraint.track_axis = 'TRACK_NEGATIVE_Z'
    constraint.up_axis = 'UP_Y'
    frames = [1, 121, FRAMES + 1]
    for frame, position, aim in zip(frames, positions, targets or [None, None, None]):
        cam.location = position
        cam.keyframe_insert(data_path='location', frame=frame)
        if follow is None:
            target.location = aim
            target.keyframe_insert(data_path='location', frame=frame)
    scene.camera = cam
    return cam


def building(name, x, y, width, depth, height, body_mat, window_mat, lit=True):
    cube(name + ' body', (x, y, height / 2), (width, depth, height), body_mat, bevel=0.12)
    cube(name + ' roof', (x, y, height + 0.25), (width + 0.5, depth + 0.5, 0.5), body_mat)
    floors = max(2, int(height / 3))
    for floor in range(floors):
        z = 1.4 + floor * (height - 2) / max(1, floors - 1)
        for side in (-1, 1):
            cube(name + ' window x', (x + side * (width / 2 + 0.025), y, z),
                 (0.05, depth * 0.72, 0.42), window_mat if lit else body_mat)
            cube(name + ' window y', (x, y + side * (depth / 2 + 0.025), z),
                 (width * 0.72, 0.05, 0.42), window_mat if lit else body_mat)


def car(name, paint, start, end, sports=False):
    root = empty(name)
    parts = []
    parts.append(cube(name + ' body', (0, 0, 0.62), (1.85 if sports else 1.75, 4.25, 0.55), paint, bevel=0.16))
    parts.append(cube(name + ' hood', (0, -1.25, 0.93), (1.65, 1.35, 0.18), paint, bevel=0.08))
    parts.append(cube(name + ' cabin', (0, 0.25, 1.12), (1.42, 1.85, 0.62),
                      material(name + ' glass', (0.035, 0.09, 0.14), metallic=0.35, roughness=0.16), bevel=0.12))
    parts.append(cube(name + ' roof', (0, 0.35, 1.46), (1.25, 1.25, 0.12), paint, bevel=0.06))
    rubber = material('Original rubber', (0.018, 0.022, 0.026), roughness=0.92)
    wheels = []
    for x in (-0.96, 0.96):
        for y in (-1.35, 1.35):
            wheel = cylinder(name + ' wheel', (x, y, 0.38), 0.36, 0.22, rubber,
                             rotation=(0, math.pi / 2, 0))
            parts.append(wheel)
            wheels.append(wheel)
    headlight = material(name + ' headlights', (0.8, 0.9, 1.0), emission=(0.75, 0.88, 1.0), emission_strength=5)
    taillight = material(name + ' taillights', (1.0, 0.03, 0.02), emission=(1.0, 0.02, 0.01), emission_strength=4)
    for x in (-0.58, 0.58):
        parts.append(cube(name + ' headlight', (x, -2.14, 0.68), (0.38, 0.06, 0.18), headlight))
        parts.append(cube(name + ' taillight', (x, 2.14, 0.68), (0.34, 0.06, 0.16), taillight))
    for part in parts:
        part.parent = root
    root.location = start
    animate_location(root, start, end)
    for wheel in wheels:
        animate_rotation(wheel, (0, math.pi / 2, 0), (0, math.pi / 2, math.pi * 12))
    return root


def person(name, shirt, start, end):
    root = empty(name)
    parts = [
        cylinder(name + ' torso', (0, 0, 1.05), 0.24, 0.75, shirt),
        sphere(name + ' head', (0, 0, 1.65), (0.22, 0.22, 0.25), material('Original skin', (0.55, 0.32, 0.20), roughness=0.8)),
        cube(name + ' leg L', (-0.13, 0, 0.42), (0.15, 0.18, 0.72), material('Original trousers', (0.04, 0.06, 0.09))),
        cube(name + ' leg R', (0.13, 0, 0.42), (0.15, 0.18, 0.72), material('Original trousers', (0.04, 0.06, 0.09))),
    ]
    for part in parts:
        part.parent = root
    root.location = start
    animate_location(root, start, end)
    return root


def palm(name, x, y, height=5.0):
    trunk = material('Original palm trunk', (0.25, 0.13, 0.055), roughness=0.9)
    leaves = material('Original palm leaves', (0.035, 0.20, 0.07), roughness=0.82)
    cylinder(name + ' trunk', (x, y, height / 2), 0.22, height, trunk, vertices=10,
             rotation=(0.08, 0.04, 0))
    for index in range(7):
        angle = index * math.tau / 7
        leaf = sphere(name + ' frond', (x + math.cos(angle) * 1.1, y + math.sin(angle) * 1.1, height + 0.15),
                      (1.45, 0.28, 0.10), leaves, segments=12, rings=6)
        leaf.rotation_euler = (0.15 * math.sin(angle), 0.15 * math.cos(angle), angle)


def waves(prefix, count=12, area=70, z=0.08, center_y=0):
    foam = material(prefix + ' foam', (0.65, 0.85, 0.88), roughness=0.35, alpha=0.72)
    for index in range(count):
        x = -area + (index * 17) % (area * 2)
        y = center_y - area * 0.65 + (index * 23) % (area * 1.3)
        obj = cube(prefix + ' wave', (x, y, z), (5 + index % 4, 0.16, 0.05), foam)
        animate_location(obj, (x - 8, y, z), (x + 8, y + 2, z))


def rain(count=55, center_y=0, area_y=60):
    drop_mat = material('Original rain', (0.45, 0.65, 0.85), roughness=0.2, alpha=0.38,
                        emission=(0.25, 0.38, 0.55), emission_strength=0.25)
    random.seed(44)
    for index in range(count):
        x = random.uniform(-24, 24)
        y = random.uniform(center_y - area_y, center_y + area_y)
        offset = random.uniform(0, 14)
        obj = cube('Rain streak', (x, y, 8), (0.025, 0.025, 0.65), drop_mat)
        driver = obj.driver_add('location', 2).driver
        driver.expression = f'14 - ((frame * 0.32 + {offset:.4f}) % 14)'


def street_lights(points, night=True):
    metal = material('Original street metal', (0.07, 0.09, 0.11), metallic=0.65, roughness=0.32)
    glow = material('Original lamp glow', (1.0, 0.72, 0.32), emission=(1.0, 0.55, 0.18), emission_strength=5 if night else 1)
    for index, (x, y) in enumerate(points):
        cylinder('Lamp pole', (x, y, 2.5), 0.08, 5, metal, vertices=10)
        cube('Lamp arm', (x + 0.35, y, 4.9), (0.8, 0.10, 0.10), metal)
        cube('Lamp lens', (x + 0.72, y, 4.78), (0.36, 0.22, 0.12), glow)
        if night and index % 2 == 0:
            light('Practical lamp', 'POINT', (x + 0.72, y, 4.5), (1.0, 0.55, 0.22), 180, size=3)


def traffic_signal(x, y):
    metal = material('Original signal metal', (0.025, 0.03, 0.035), metallic=0.5, roughness=0.4)
    cylinder('Signal pole', (x, y, 1.8), 0.07, 3.6, metal, vertices=10)
    cube('Signal housing', (x, y, 3.5), (0.42, 0.32, 1.0), metal, bevel=0.05)
    red = material('Signal red', (1, 0.02, 0.01), emission=(1, 0.01, 0.005), emission_strength=5)
    green = material('Signal green', (0.02, 1, 0.25), emission=(0.01, 1, 0.15), emission_strength=5)
    sphere('Red lamp', (x, y - 0.18, 3.78), (0.13, 0.08, 0.13), red, segments=12, rings=6)
    sphere('Green lamp', (x, y - 0.18, 3.22), (0.13, 0.08, 0.13), green, segments=12, rings=6)


def island_arrival():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['island-arrival'][2]
    world((0.32, 0.55, 0.72), 0.5)
    sky_dome((0.12, 0.35, 0.65), (0.65, 0.75, 0.78))
    light('Morning sun', 'SUN', (30, -40, 80), (1.0, 0.78, 0.48), 3.0)
    ocean = material('Island ocean', (0.025, 0.20, 0.28), metallic=0.32, roughness=0.22)
    plane('Ocean', (0, 0, -1.2), (500, 500), ocean)
    sand = material('Island sand', (0.62, 0.48, 0.27), roughness=0.88)
    grass = material('Island vegetation', (0.07, 0.23, 0.10), roughness=0.9)
    rock = material('Island rock', (0.22, 0.25, 0.23), roughness=0.92)
    cylinder('Island beach', (0, 0, -0.5), 72, 2.0, sand, vertices=48)
    cylinder('Island land', (0, 0, 1.0), 58, 5.0, grass, vertices=48)
    for index, (x, y, sx, sy, sz) in enumerate([(-22, 8, 24, 18, 12), (18, 18, 28, 20, 16), (5, -20, 20, 16, 9)]):
        sphere('Island mountain', (x, y, 4), (sx, sy, sz), grass if index != 1 else rock)
    body = material('Island city walls', (0.32, 0.38, 0.40), roughness=0.65)
    windows = material('Island city windows', (0.65, 0.78, 0.82), metallic=0.25, roughness=0.25,
                       emission=(0.35, 0.48, 0.55), emission_strength=0.5)
    random.seed(12)
    for index in range(12):
        x = random.uniform(-32, 32)
        y = random.uniform(-20, 25)
        building('Island building', x, y, random.uniform(4, 8), random.uniform(4, 7), random.uniform(7, 20), body, windows)
    for x, y in [(-42, -18), (38, -12), (-36, 28), (42, 25)]:
        palm('Island palm', x, y, 6)
    waves('Island', count=18, area=95, z=-0.85)
    car('Island service car', material('Island car paint', (0.65, 0.12, 0.06), metallic=0.45, roughness=0.25),
        (-25, -5, 3.8), (25, -5, 3.8))
    camera(scene, [(125, -155, 95), (85, -120, 70), (45, -85, 52)], [(0, 0, 8), (0, 0, 10), (0, 0, 12)], lens=42)
    return scene


def city_traffic():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['city-traffic'][2]
    world((0.42, 0.58, 0.68), 0.45)
    sky_dome((0.18, 0.38, 0.62), (0.65, 0.72, 0.72))
    light('City sun', 'SUN', (-30, -40, 70), (1.0, 0.82, 0.58), 2.5)
    asphalt = material('City asphalt', (0.055, 0.065, 0.075), roughness=0.72)
    pavement = material('City pavement', (0.32, 0.34, 0.33), roughness=0.86)
    plane('City ground', (0, 0, -0.12), (180, 180), pavement)
    cube('North south road', (0, 0, 0), (18, 180, 0.18), asphalt)
    cube('East west road', (0, 0, 0.02), (180, 18, 0.18), asphalt)
    paint = material('City road paint', (0.72, 0.72, 0.58), roughness=0.7)
    for x in range(-80, 81, 12):
        cube('Lane dash', (x, -5, 0.15), (5, 0.18, 0.03), paint)
        cube('Lane dash', (x, 5, 0.15), (5, 0.18, 0.03), paint)
    for y in range(-80, 81, 12):
        cube('Lane dash', (-5, y, 0.15), (0.18, 5, 0.03), paint)
        cube('Lane dash', (5, y, 0.15), (0.18, 5, 0.03), paint)
    body_colors = [(0.28, 0.34, 0.38), (0.42, 0.25, 0.18), (0.20, 0.30, 0.34), (0.42, 0.38, 0.26)]
    window = material('City windows', (0.25, 0.48, 0.58), metallic=0.35, roughness=0.22,
                      emission=(0.18, 0.32, 0.38), emission_strength=0.6)
    for index, (x, y) in enumerate([(-28, -30), (28, -30), (-28, 30), (28, 30), (-48, 0), (48, 0)]):
        building('City block', x, y, 18, 18, 18 + index * 4,
                 material('City wall ' + str(index % 4), body_colors[index % 4]), window)
    paints = [material('Traffic paint ' + str(i), c, metallic=0.5, roughness=0.25) for i, c in enumerate([
        (0.65, 0.08, 0.04), (0.04, 0.25, 0.55), (0.75, 0.55, 0.08), (0.12, 0.35, 0.20)])]
    for index in range(8):
        if index % 2:
            start, end = (-75, -4 + (index % 3) * 4, 0.35), (75, -4 + (index % 3) * 4, 0.35)
        else:
            start, end = (4 - (index % 3) * 4, 75, 0.35), (4 - (index % 3) * 4, -75, 0.35)
        car('Intersection car', paints[index % 4], start, end)
    shirts = [material('Pedestrian shirt ' + str(i), c) for i, c in enumerate([(0.65, 0.15, 0.12), (0.12, 0.35, 0.55), (0.65, 0.48, 0.12)])]
    for index in range(6):
        person('Pedestrian', shirts[index % 3], (-12 + index * 4, -12, 0.1), (-12 + index * 4, 12, 0.1))
    for x, y in [(-12, -12), (12, 12), (-12, 12), (12, -12)]:
        traffic_signal(x, y)
    street_lights([(-14, -35), (14, 35), (-14, 35), (14, -35)], night=False)
    camera(scene, [(8, -70, 16), (0, -45, 12), (-8, 65, 16)], [(0, 0, 2), (0, 0, 2), (0, 0, 2)], lens=40)
    return scene


def beach_life():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['beach-life'][2]
    world((0.48, 0.62, 0.68), 0.55)
    sky_dome((0.16, 0.38, 0.65), (0.95, 0.68, 0.38))
    light('Warm beach sun', 'SUN', (-40, -30, 60), (1.0, 0.63, 0.30), 3.2)
    sand = material('Beach sand', (0.72, 0.53, 0.29), roughness=0.9)
    ocean = material('Beach ocean', (0.025, 0.28, 0.36), metallic=0.28, roughness=0.20)
    plane('Beach sand', (0, 0, -0.15), (180, 100), sand)
    plane('Beach sea', (0, 100, 0.05), (240, 170), ocean)
    waves('Beach', count=22, area=80, z=0.12, center_y=100)
    for x, y, h in [(-35, -10, 6), (-20, 5, 5), (28, -8, 6), (42, 12, 5), (5, -20, 4)]:
        palm('Beach palm', x, y, h)
    umbrella_mat = material('Beach umbrella', (0.75, 0.12, 0.08), roughness=0.7)
    for x, y in [(-8, -5), (12, 2), (28, -12)]:
        cylinder('Umbrella pole', (x, y, 1.3), 0.06, 2.6, material('Original street metal', (0.07, 0.09, 0.11), metallic=0.65, roughness=0.32))
        cylinder('Umbrella canopy', (x, y, 2.7), 1.8, 0.18, umbrella_mat, vertices=24)
    shirts = [material('Beach shirt ' + str(i), c) for i, c in enumerate([(0.75, 0.18, 0.10), (0.10, 0.35, 0.55), (0.75, 0.58, 0.15)])]
    for index in range(5):
        person('Beach person', shirts[index % 3], (-25 + index * 11, -8 + index % 2 * 8, 0.1), (-20 + index * 11, 4 + index % 2 * 8, 0.1))
    cube('Coastal road', (0, -32, 0), (180, 12, 0.15), material('Beach road', (0.08, 0.09, 0.10), roughness=0.72))
    for index in range(3):
        car('Distant beach car', material('Beach car ' + str(index), [(0.6, 0.1, 0.05), (0.1, 0.25, 0.5), (0.7, 0.55, 0.1)][index], metallic=0.45, roughness=0.25),
            (-70 + index * 25, -32, 0.3), (70 + index * 25, -32, 0.3))
    camera(scene, [(-18, -38, 12), (0, -35, 9), (18, -28, 12)], [(0, 25, 1), (0, 35, 1), (0, 50, 1)], lens=40)
    return scene


def rainy_downtown():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['rainy-downtown'][2]
    world((0.025, 0.045, 0.085), 0.50)
    sky_dome((0.005, 0.01, 0.035), (0.08, 0.10, 0.18), strength=0.65)
    scene.view_settings.exposure = 1.35
    light('Night moon', 'SUN', (20, -30, 60), (0.25, 0.38, 0.65), 1.2)
    light('Rain street fill', 'AREA', (0, 0, 14), (0.35, 0.50, 0.80), 3500, size=35)
    wet = material('Rain wet asphalt', (0.018, 0.025, 0.035), metallic=0.48, roughness=0.12)
    plane('Wet street', (0, 0, -0.1), (100, 400), wet)
    sidewalk = material('Rain sidewalk', (0.10, 0.12, 0.14), roughness=0.5)
    for x in (-15, 15):
        cube('Rain sidewalk', (x, 0, 0.05), (8, 400, 0.18), sidewalk)
    rain_paint = material('Rain lane paint', (0.32, 0.35, 0.36), roughness=0.58)
    for y in range(-180, 181, 12):
        cube('Rain lane dash', (0, y, 0.02), (0.16, 5, 0.03), rain_paint)
    body = material('Rain building', (0.055, 0.075, 0.11), roughness=0.5)
    shop = material('Rain shop windows', (0.95, 0.42, 0.12), emission=(1.0, 0.22, 0.055), emission_strength=4)
    cool_shop = material('Rain cool windows', (0.12, 0.55, 0.85), emission=(0.05, 0.35, 0.8), emission_strength=4)
    for index, (x, y) in enumerate([(-28, -45), (28, -45), (-28, 0), (28, 0), (-28, 45), (28, 45), (-28, 90), (28, 90), (-28, 135), (28, 135), (-28, 180), (28, 180)]):
        building('Rain tower', x, y, 20, 20, 24 + (index % 6) * 5, body, shop if index % 2 else cool_shop)
        cube('Illuminated storefront', (x + (10 if x < 0 else -10), y, 2.2), (0.15, 12, 3.5), shop if index % 2 else cool_shop)
    for x, y in [(-10, -50), (10, -20), (-10, 15), (10, 50), (-10, 85), (10, 120), (-10, 155)]:
        street_lights([(x, y)], night=True)
    for index in range(5):
        car('Rain car', material('Rain car paint ' + str(index), [(0.45, 0.04, 0.03), (0.03, 0.15, 0.35), (0.45, 0.35, 0.08)][index % 3], metallic=0.65, roughness=0.18),
            (-6 + index % 2 * 12, 70 - index * 25, 0.3), (-6 + index % 2 * 12, -70 - index * 25, 0.3))
    car('Rain northbound car', material('Rain northbound paint', (0.08, 0.25, 0.55), metallic=0.65, roughness=0.18),
        (-6, -70, 0.3), (6, 180, 0.3))
    car('Rain northbound car', material('Rain northbound paint 2', (0.45, 0.08, 0.04), metallic=0.65, roughness=0.18),
        (6, -100, 0.3), (-6, 170, 0.3))
    rain(count=100, center_y=50, area_y=130)
    camera(scene, [(8, -58, 5), (0, -20, 3.5), (-8, 35, 5)], [(0, 0, 2), (0, 30, 2), (0, 90, 2)], lens=35)
    return scene


def night_traffic():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['night-traffic'][2]
    world((0.012, 0.025, 0.065), 0.50)
    sky_dome((0.003, 0.008, 0.025), (0.04, 0.06, 0.14), strength=0.65)
    scene.view_settings.exposure = 1.50
    light('Night sky fill', 'SUN', (-30, -20, 70), (0.18, 0.28, 0.55), 1.8)
    light('Night city fill', 'AREA', (0, 0, 60), (0.30, 0.42, 0.70), 6000, size=100)
    asphalt = material('Night asphalt', (0.012, 0.018, 0.028), metallic=0.35, roughness=0.22)
    plane('Night ground', (0, 0, -0.15), (220, 220), asphalt)
    for x in (-9, 9):
        cube('Night avenue', (x, 0, 0), (14, 220, 0.15), asphalt)
    lane_paint = material('Night lane paint', (0.42, 0.45, 0.42), roughness=0.62)
    for x in (-9, 9):
        for y in range(-100, 101, 12):
            cube('Night lane dash', (x, y, 0.12), (0.18, 5, 0.03), lane_paint)
    body = material('Night building body', (0.025, 0.045, 0.085), roughness=0.45)
    windows = material('Night building windows', (0.85, 0.42, 0.12), emission=(1.0, 0.28, 0.06), emission_strength=3)
    cool = material('Night cool windows', (0.08, 0.38, 0.65), emission=(0.04, 0.25, 0.65), emission_strength=3)
    random.seed(82)
    for index in range(18):
        x = random.choice([-32, 32]) + random.uniform(-8, 8)
        y = -85 + index * 10
        building('Night tower', x, y, random.uniform(12, 20), random.uniform(12, 20), random.uniform(18, 48), body, windows if index % 3 else cool)
    paints = [material('Night car ' + str(i), c, metallic=0.6, roughness=0.2) for i, c in enumerate([(0.4, 0.03, 0.02), (0.02, 0.12, 0.3), (0.4, 0.3, 0.05)])]
    for index in range(10):
        x = -9 + (index % 2) * 18 + (index % 3 - 1) * 3
        car('Night vehicle', paints[index % 3], (x, 100 - index * 8, 0.3), (x, -100 - index * 8, 0.3))
    trail = material('Night light trail', (1.0, 0.18, 0.03), emission=(1.0, 0.08, 0.01), emission_strength=6)
    for index in range(12):
        x = -12 + (index % 4) * 8
        obj = cube('Traffic light trail', (x, 80 - index * 13, 0.5), (0.12, 8, 0.08), trail)
        animate_location(obj, (x, 90 - index * 13, 0.5), (x, -90 - index * 13, 0.5))
    street_lights([(-18, -60), (18, -20), (-18, 20), (18, 60)], night=True)
    camera(scene, [(0, -110, 28), (0, -55, 22), (0, 105, 28)], [(0, 0, 12), (0, 0, 12), (0, 0, 12)], lens=42)
    return scene


def sports_car():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['sports-car'][2]
    world((0.32, 0.45, 0.58), 0.42)
    sky_dome((0.15, 0.32, 0.58), (0.72, 0.72, 0.65))
    light('Sports car sun', 'SUN', (-35, -45, 65), (1.0, 0.72, 0.42), 3.0)
    road = material('Sports road', (0.035, 0.045, 0.055), metallic=0.25, roughness=0.32)
    plane('Sports street', (0, 0, -0.1), (100, 220), road)
    body = material('Sports city wall', (0.20, 0.25, 0.29), roughness=0.6)
    windows = material('Sports city windows', (0.25, 0.48, 0.60), metallic=0.4, roughness=0.2,
                       emission=(0.15, 0.28, 0.35), emission_strength=0.7)
    for index, (x, y) in enumerate([(-24, -60), (24, -60), (-24, 0), (24, 0), (-24, 60), (24, 60)]):
        building('Sports building', x, y, 18, 20, 18 + index * 4, body, windows)
    street_lights([(-12, -50), (12, -10), (-12, 30), (12, 70)], night=False)
    paint = material('Original sports car paint', (0.62, 0.025, 0.018), metallic=0.78, roughness=0.16)
    sports_car = car('Original sports car', paint, (0, 85, 0.25), (0, -85, 0.25), sports=True)
    camera(scene, [(12, 110, 5), (9, 20, 4), (-10, -60, 5)], lens=48, follow=sports_car)
    return scene


def coastal_highway():
    scene = reset_scene()
    scene['description'] = SCENE_INFO['coastal-highway'][2]
    world((0.38, 0.55, 0.68), 0.5)
    sky_dome((0.12, 0.34, 0.62), (0.95, 0.65, 0.36))
    light('Coastal golden sun', 'SUN', (-50, -30, 55), (1.0, 0.66, 0.34), 3.0)
    ocean = material('Coastal ocean', (0.02, 0.22, 0.30), metallic=0.32, roughness=0.20)
    plane('Coastal sea', (70, 0, -1.0), (240, 400), ocean)
    land = material('Coastal land', (0.16, 0.25, 0.10), roughness=0.9)
    plane('Coastal land', (-45, 0, -0.2), (130, 400), land)
    road = material('Coastal road', (0.045, 0.055, 0.065), roughness=0.65)
    cube('Coastal highway', (-5, 0, 0), (18, 400, 0.18), road)
    guard = material('Coastal guardrail', (0.42, 0.46, 0.45), metallic=0.7, roughness=0.28)
    for y in range(-190, 191, 8):
        cube('Coastal guard post', (5, y, 0.65), (0.12, 0.12, 1.3), guard)
    cube('Coastal guardrail', (5, 0, 1.1), (0.18, 400, 0.18), guard)
    for index, (x, y, sx, sy, sz) in enumerate([(-45, -80, 30, 35, 18), (-65, 30, 38, 45, 25), (-35, 120, 28, 32, 15)]):
        sphere('Coastal hill', (x, y, 2), (sx, sy, sz), land)
    for x, y in [(-20, -120), (-28, -70), (-18, -20), (-30, 40), (-20, 100), (-28, 160)]:
        palm('Coastal palm', x, y, 5 + (x + y) % 3)
    waves('Coastal', count=20, area=110, z=-0.65)
    coastal_car = car('Coastal car', material('Coastal car paint', (0.08, 0.25, 0.55), metallic=0.65, roughness=0.2),
        (-5, 170, 0.3), (-5, -170, 0.3), sports=True)
    camera(scene, [(0, 110, 18), (-25, -60, 12), (-35, -195, 20)], lens=40,
           follow=coastal_car, follow_offset=(20, 0, 1))
    return scene


BUILDERS = {
    'island-arrival': island_arrival,
    'city-traffic': city_traffic,
    'beach-life': beach_life,
    'rainy-downtown': rainy_downtown,
    'night-traffic': night_traffic,
    'sports-car': sports_car,
    'coastal-highway': coastal_highway,
}


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument('--scene', choices=list(BUILDERS), default='island-arrival')
    parser.add_argument('--start', type=int, default=1)
    parser.add_argument('--end', type=int, default=FRAMES)
    parser.add_argument('--output', default=FRAME_ROOT)
    parser.add_argument('--no-render', action='store_true')
    options = parser.parse_args(args)
    scene = BUILDERS[options.scene]()
    scene.frame_start = options.start
    scene.frame_end = options.end
    scene['scene_id'] = options.scene
    scene['render_fps'] = FPS
    scene['render_resolution'] = '1920x1080'
    os.makedirs(BLEND_DIR, exist_ok=True)
    blend_path = os.path.join(BLEND_DIR, SCENE_INFO[options.scene][0] + '.blend')
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print('BLEND_SAVED', blend_path, flush=True)
    if options.no_render:
        print('SCENE_BUILT_WITHOUT_RENDER', options.scene, flush=True)
        return
    frame_dir = os.path.join(options.output, SCENE_INFO[options.scene][0])
    os.makedirs(frame_dir, exist_ok=True)
    scene.render.filepath = os.path.join(frame_dir, 'frame_')
    print('RENDER_START', options.scene, options.start, options.end, frame_dir, flush=True)
    bpy.ops.render.render(animation=True)
    print('RENDER_DONE', options.scene, flush=True)


if __name__ == '__main__':
    main()
