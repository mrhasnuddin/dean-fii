"""Bakes the 2027 desk (src/lab/deskLayout.ts) with Cycles, one picture per light, seen from the page's camera:

  room  soft light of the sky and the room, white, with the device's contact shadow and all the bounces
  sun   the sun alone with no blinds and no shadows (the page adds those live, where the sun really is)
  lamp  the desk lamp alone, complete with its shadows
  sheet-room, sheet-lamp  the same two lights on white paper all over the back of the desk, small: the process sheet is live

The page adds them up in linear light, so each is saved as light / range in sRGB, with no tone mapping.

1. Open /lab/desk-export.html on the dev server (writes desk-*.png, really GLB/JSON, to .img2threejs/renders).
2. Move them to .cache/desk as desk-wide.glb, desk-tall.glb, desk-scene.json.
3. blender -b --factory-startup -P scripts/desk/render.py -- --layout wide [--passes room,sun,lamp --scale .5 --samples 64]

The device, its cable, the badge and the watch's head are live on the page. Here they are in the scene to cast shadows and bounce light, but the camera does not see them.
"""
import argparse, json, math, os, sys, time
import bpy
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument('--layout', default='wide')
ap.add_argument('--passes', default='room,sun,lamp,sheet-room,sheet-lamp')
ap.add_argument('--scale', type=float, default=1)
ap.add_argument('--samples', type=int, default=320)
ap.add_argument('--crop', help='look at a part only: left,top,right,bottom as fractions; writes crop-*.png')
ap.add_argument('--dir', default='.cache/desk')
ap.add_argument('--save-blend', action='store_true')
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
D = os.path.abspath(a.dir)
cfg = json.load(open(f'{D}/desk-scene.json'))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'{D}/desk-{a.layout}.glb')
scene = bpy.context.scene
conv = lambda p: Vector((p[0], -p[2], p[1]))  # three.js is y-up


def lin(h, k=1.0):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(k * (x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)


# ---------------------------------------------------------------- materials
class Mat:
    """A few shorthands over a material's node tree; keeps the image the GLB brought, drops the rest."""

    def __init__(self, name):
        self.m = bpy.data.materials.get(name)
        self.ok = self.m is not None
        if not self.ok:
            print('MISSING MATERIAL', name)
            self.m = bpy.data.materials.new(name)
        if bpy.data.materials.get(name + '.001'):
            print('Error: two materials are called', name, 'and only one gets restyled; share one in deskProps.ts')
        t = self.t = self.m.node_tree
        self.image = next((n.image for n in t.nodes if n.type == 'TEX_IMAGE' and n.image), None)
        t.nodes.clear()
        self.out = t.nodes.new('ShaderNodeOutputMaterial')
        self.b = t.nodes.new('ShaderNodeBsdfPrincipled')
        t.links.new(self.b.outputs[0], self.out.inputs['Surface'])
        self.uv = t.nodes.new('ShaderNodeUVMap').outputs[0]
        self.obj = t.nodes.new('ShaderNodeTexCoord').outputs['Object']

    def n(self, kind, ins=None, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (ins or {}).items():
            self.set(n.inputs[k], v)
        return n

    def set(self, sock, v):
        if hasattr(v, 'is_output'):
            self.t.links.new(v, sock)
        else:
            sock.default_value = v

    def p(self, **ins):
        for k, v in ins.items():
            self.set(self.b.inputs[k.replace('_', ' ')], v)
        return self

    def math(self, op, x, y=0.0, clamp=False):
        n = self.t.nodes.new('ShaderNodeMath')
        n.operation, n.use_clamp = op, clamp
        self.set(n.inputs[0], x)
        self.set(n.inputs[1], y)
        return n.outputs[0]

    def scaled(self, vec, s, loc=(0, 0, 0)):
        return self.n('ShaderNodeMapping', {'Vector': vec, 'Scale': s, 'Location': loc}).outputs[0]

    def noise(self, vec, scale=1.0, detail=4.0, rough=0.5, dist=0.0):
        return self.n('ShaderNodeTexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': dist}).outputs[0]

    def ramp(self, fac, *stops):
        n = self.n('ShaderNodeValToRGB', {'Fac': fac})
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (pos, col) in zip(e, stops):
            el.position = pos
            el.color = col if isinstance(col, tuple) else (col, col, col, 1)
        return n.outputs[0]

    def mix(self, fac, x, y, blend='MIX'):
        n = self.t.nodes.new('ShaderNodeMix')
        n.data_type, n.blend_type = 'RGBA', blend
        self.set(n.inputs[0], fac)
        self.set(n.inputs[6], x)
        self.set(n.inputs[7], y)
        return n.outputs[2]

    def bump(self, height, strength=0.2, distance=0.01, normal=None):
        ins = {'Height': height, 'Strength': strength, 'Distance': distance}
        if normal is not None:
            ins['Normal'] = normal
        return self.n('ShaderNodeBump', ins).outputs[0]

    def img(self):
        return self.n('ShaderNodeTexImage', {'Vector': self.uv}, image=self.image, interpolation='Cubic').outputs[0]


def wood():
    m = Mat('wood')
    s = m.n('ShaderNodeSeparateXYZ', {0: m.scaled(m.uv, (18, 14, 1))})
    u, v = s.outputs[0], s.outputs[1]
    row = m.math('DIVIDE', v, 1.55)
    idx = m.math('FLOOR', row)
    rnd = m.n('ShaderNodeTexWhiteNoise', {'W': idx}, noise_dimensions='1D').outputs[0]
    shift = m.math('MULTIPLY', rnd, 37)
    vec = lambda su, sv: m.n('ShaderNodeCombineXYZ', {0: m.math('MULTIPLY', m.math('ADD', u, shift), su), 1: m.math('MULTIPLY', v, sv), 2: shift}).outputs[0]
    field = m.noise(vec(0.22, 1.05), 1.0, 3, 0.45, 0.35)  # contour lines of a slow field read as growth rings
    rings = m.math('ADD', m.math('MULTIPLY', m.math('SINE', m.math('MULTIPLY', field, 95)), 0.5), 0.5)
    broad = m.noise(vec(0.5, 5), 1.0, 8, 0.6, 0.4)
    fibre = m.noise(vec(2.4, 120), 1.0, 4, 0.6)
    pores = m.ramp(m.noise(vec(5, 210), 1.0, 2, 0.5), (0.30, 0.0), (0.40, 1.0))
    base = m.ramp(broad, (0.28, lin('#2c180d')), (0.52, lin('#52301a')), (0.78, lin('#7a4c2b')))
    base = m.mix(m.math('MULTIPLY', rings, 0.42), base, lin('#2a160b'))
    base = m.mix(1.0, base, m.ramp(fibre, (0.3, 0.68), (0.7, 1.12)), 'MULTIPLY')
    base = m.mix(1.0, base, m.ramp(pores, (0, 0.55), (1, 1.0)), 'MULTIPLY')
    base = m.mix(1.0, base, m.ramp(rnd, (0, 0.78), (1, 1.12)), 'MULTIPLY')
    edge = m.math('MULTIPLY', m.math('ABSOLUTE', m.math('SUBTRACT', m.math('FRACT', row), 0.5)), 2)
    gap = m.ramp(edge, (0.982, 1.0), (0.994, 0.0))
    base = m.mix(1.0, base, m.ramp(gap, (0, 0.12), (1, 1.0)), 'MULTIPLY')
    worn = m.noise(m.scaled(m.uv, (18, 14, 1)), 1.3, 6, 0.6)
    h = m.math('ADD', m.math('MULTIPLY', gap, 1.6), m.math('ADD', m.math('MULTIPLY', pores, 0.18), m.math('MULTIPLY', rings, 0.07)))
    m.p(Base_Color=base, Roughness=m.ramp(worn, (0.3, 0.34), (0.7, 0.56)), Normal=m.bump(h, 0.5, 0.008), Coat_Weight=0.12, Coat_Roughness=0.35)


def desk_pad():
    # Plain cloth over rubber: a fine tight weave that takes no shine, with a stitched edge.
    m = Mat('mat-print')
    w = m.scaled(m.uv, (4.41, 1.96, 1))
    warp = m.n('ShaderNodeTexWave', {'Vector': w, 'Scale': 46.0, 'Distortion': 0.8, 'Detail': 1.0}).outputs[1]
    weft = m.n('ShaderNodeTexWave', {'Vector': w, 'Scale': 46.0, 'Distortion': 0.8, 'Detail': 1.0}, bands_direction='Y').outputs[1]
    weave = m.math('MULTIPLY', warp, weft)
    col = m.mix(1.0, m.mix(1.0, m.img(), lin('#56585d'), 'MULTIPLY'), m.ramp(weave, (0.0, 0.86), (0.8, 1.06)), 'MULTIPLY')
    nap = m.noise(w, 260, 2, 0.7)
    m.p(Base_Color=col, Roughness=0.86, Specular_IOR_Level=0.25, Sheen_Weight=0.05, Sheen_Roughness=0.5,
        Normal=m.bump(m.math('ADD', weave, m.math('MULTIPLY', nap, 0.5)), 0.22, 0.002))
    Mat('mat-edge').p(Base_Color=lin('#1b1c1f'), Roughness=0.9, Specular_IOR_Level=0.2)


def prints():
    m = Mat('strap')
    weave = m.n('ShaderNodeTexWave', {'Vector': m.scaled(m.uv, (60, 9, 1)), 'Scale': 1.0, 'Distortion': 0.6, 'Detail': 1.0}).outputs[1]
    cross = m.n('ShaderNodeTexWave', {'Vector': m.scaled(m.uv, (60, 9, 1)), 'Scale': 1.0, 'Distortion': 0.6}, bands_direction='Y').outputs[1]
    h = m.math('MULTIPLY', weave, cross)
    m.p(Base_Color=m.mix(1.0, m.img(), m.ramp(h, (0, 0.7), (1, 1.1)), 'MULTIPLY'), Roughness=0.82, Sheen_Weight=0.35, Sheen_Roughness=0.4, Normal=m.bump(h, 0.55, 0.006))


def metals():
    m = Mat('gunmetal')
    m.p(Base_Color=lin('#5a5c64'), Metallic=1.0, Roughness=m.ramp(m.noise(m.obj, 18, 5), (0.3, 0.2), (0.7, 0.36)))
    for name, col, lo, hi in (('brass', '#dcb670', 0.16, 0.36),):
        m = Mat(name)
        smudge = m.noise(m.obj, 14, 6, 0.65)
        fine = m.noise(m.scaled(m.obj, (260, 260, 12)), 1.0, 2)
        m.p(Base_Color=lin(col), Metallic=1.0, Roughness=m.ramp(smudge, (0.3, lo), (0.7, hi)), Normal=m.bump(fine, 0.05, 0.002))


def plastics():
    m = Mat('graphite')
    m.p(Base_Color=lin('#1c1d21'), Roughness=0.46, Normal=m.bump(m.noise(m.obj, 260, 2), 0.12, 0.002))
    m = Mat('lamp-body')  # satin black, a little uneven where hands have been
    m.p(Base_Color=lin('#131418'), Roughness=m.ramp(m.noise(m.obj, 6, 6, 0.6), (0.3, 0.34), (0.7, 0.5)), Specular_IOR_Level=0.4, Normal=m.bump(m.noise(m.obj, 320, 2), 0.06, 0.002))
    m = Mat('watch-bezel')
    m.p(Base_Color=lin('#86888f'), Metallic=1.0, Roughness=m.ramp(m.noise(m.obj, 12, 6, 0.6), (0.3, 0.14), (0.7, 0.26)))
    m = Mat('watch-ring')
    around = m.n('ShaderNodeTangent', direction_type='RADIAL', axis='Y').outputs[0]
    m.p(Base_Color=lin('#36373c'), Metallic=1.0, Roughness=0.3,  # turned gunmetal
        Anisotropic=0.75, Tangent=around)
    Mat('watch-glass').p(Base_Color=lin('#050506'), Roughness=0.04, Coat_Weight=1.0, Coat_Roughness=0.02)
    m = Mat('watch-strap')
    m.p(Base_Color=lin('#0f1013'), Roughness=m.ramp(m.noise(m.obj, 16, 6, 0.6), (0.3, 0.5), (0.7, 0.62)), Specular_IOR_Level=0.1, Normal=m.bump(m.noise(m.obj, 300, 2), 0.08, 0.002))
    Mat('pencil-lacquer').p(Base_Color=lin('#141519'), Roughness=0.22, Coat_Weight=1.0, Coat_Roughness=0.06)
    m = Mat('pencil-wood')
    m.p(Base_Color=m.ramp(m.noise(m.scaled(m.obj, (60, 60, 9)), 1.0, 4), (0.3, lin('#a87642')), (0.7, lin('#dcb27c'))), Roughness=0.7)


def box():
    m = Mat('walnut')
    # Long, slow figure along each board's own length, oiled rather than lacquered.
    far = m.n('ShaderNodeObjectInfo').outputs['Random']
    v = m.n('ShaderNodeVectorMath', {0: m.obj, 1: m.n('ShaderNodeCombineXYZ', {0: m.math('MULTIPLY', far, 40), 1: m.math('MULTIPLY', far, 17), 2: 0.0}).outputs[0]}, operation='ADD').outputs[0]
    field = m.noise(m.scaled(v, (1.1, 9, 9)), 1.0, 3, 0.45, 0.4)
    rings = m.math('ADD', m.math('MULTIPLY', m.math('SINE', m.math('MULTIPLY', field, 70)), 0.5), 0.5)
    fibre = m.noise(m.scaled(v, (9, 420, 420)), 1.0, 4, 0.6)
    pores = m.ramp(m.noise(m.scaled(v, (22, 700, 700)), 1.0, 2, 0.5), (0.32, 0.0), (0.42, 1.0))
    base = m.ramp(m.noise(m.scaled(v, (2, 22, 22)), 1.0, 6, 0.6), (0.28, lin('#4a2c19')), (0.55, lin('#6f452a')), (0.8, lin('#94623d')))
    base = m.mix(m.math('MULTIPLY', rings, 0.38), base, lin('#3a2112'))
    base = m.mix(1.0, base, m.ramp(fibre, (0.3, 0.74), (0.7, 1.1)), 'MULTIPLY')
    base = m.mix(1.0, base, m.ramp(pores, (0, 0.6), (1, 1.0)), 'MULTIPLY')
    m.p(Base_Color=base, Roughness=m.ramp(fibre, (0.3, 0.36), (0.7, 0.5)), Normal=m.bump(m.math('ADD', pores, m.math('MULTIPLY', fibre, 0.4)), 0.2, 0.002), Coat_Weight=0.15, Coat_Roughness=0.3)
    for name, col in (('foam', '#1a1b1e'), ('foam-under', '#9c7a48')):
        m = Mat(name)
        cells = m.n('ShaderNodeTexVoronoi', {'Vector': m.obj, 'Scale': 330}).outputs[0]
        m.p(Base_Color=m.mix(1.0, lin(col), m.ramp(cells, (0.1, 0.72), (0.6, 1.15)), 'MULTIPLY'), Roughness=0.95, Specular_IOR_Level=0.15, Sheen_Weight=0.2, Normal=m.bump(cells, 0.5, 0.002))
    m = Mat('box-plate')  # satin brass, the word filled with black
    brushed = m.noise(m.scaled(m.obj, (6, 900, 900)), 1.0, 3)
    m.p(Base_Color=m.mix(m.img(), lin('#0d0b08'), lin('#c9a45f')), Metallic=m.math('MULTIPLY', m.img(), 0.55), Roughness=m.ramp(brushed, (0.3, 0.5), (0.7, 0.62)), Specular_IOR_Level=m.math('MULTIPLY', m.img(), 0.4))


Mat('sheet-light').p(Base_Color=(0.8, 0.8, 0.8, 1), Roughness=1.0, Specular_IOR_Level=0.0)
for make in (wood, desk_pad, prints, metals, plastics, box):
    make()

# ---------------------------------------------------------------- objects
def under(name):
    root = bpy.data.objects[name]
    return [root, *root.children_recursive]


unseen = under('device') + under('desk-cable') + under('badge-card') + under('watch-head')
for o in unseen:
    o.visible_camera = False
for key in ('power', 'half', 'up', 'down'):
    bpy.data.objects[f'lamp-{key}'].hide_render = True  # live on the page

# ---------------------------------------------------------------- light
def lamp(name, kind, at, to, color, **kw):
    d = bpy.data.lights.new(name, kind)
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = conv(at)
    o.rotation_euler = (conv(to) - conv(at)).to_track_quat('-Z', 'Y').to_euler()
    d.color = lin(color)[:3]
    for k, v in kw.items():
        setattr(d, k, v)
    return d


B = cfg['bulb']
MID = [0.1, -0.2, 0.1]
LIGHTS = {
    'room': [
        lamp('sky', 'AREA', [-4.4, 3.4, 3.6], MID, '#ffffff', shape='RECTANGLE', size=3.6, size_y=2.8, energy=560),
        lamp('fill', 'AREA', [3.4, 0.4, 4.6], MID, '#fff1e0', shape='DISK', size=4.5, energy=120),
    ],
    'sun': [lamp('sun', 'SPOT', cfg['sun'], MID, '#ffffff', spot_size=1.6, spot_blend=0.0, shadow_soft_size=0.2, energy=7000, use_shadow=False)],
    'lamp': [lamp('bulb', 'SPOT', B['at'], B['to'], '#ffc88c', spot_size=2 * B['angle'], spot_blend=1.0, shadow_soft_size=0.14, energy=900)],
}
world = bpy.data.worlds.new('w')
scene.world = world
bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs[0].default_value = lin('#ffffff')

# ---------------------------------------------------------------- camera and render
P = cfg['plate'][a.layout]
cd = bpy.data.cameras.new('plate')
cam = bpy.data.objects.new('plate', cd)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = conv((0, P['y'], P['dist']))
cam.rotation_euler = (math.pi / 2, 0, 0)
cd.sensor_fit, cd.sensor_height = 'VERTICAL', 24
cd.angle = math.radians(P['fov'])
cd.dof.use_dof = True
cd.dof.focus_distance = P['dist'] + 0.05
cd.dof.aperture_fstop = cd.lens / 1000 / 0.034  # a 0.034 W wide opening: the corners soften, the middle stays sharp

r, c = scene.render, scene.cycles
r.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
c.device = 'GPU'
c.samples, c.use_adaptive_sampling, c.adaptive_threshold = a.samples, True, 0.012
c.use_denoising, c.denoiser, c.denoising_input_passes = True, 'OPENIMAGEDENOISE', 'RGB_ALBEDO_NORMAL'
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 10, 4, 4, 8, 8
c.sample_clamp_indirect, c.blur_glossy = 6, 0.6
r.use_persistent_data = True
r.resolution_x, r.resolution_y = P['px']
r.resolution_percentage = round(100 * a.scale)
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGB'
if a.crop:
    x0, y0, x1, y1 = map(float, a.crop.split(','))
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = math.log2(1 / cfg['range'])

seen = [o for o in bpy.data.objects if o.type == 'MESH' and o.visible_camera and o.name != 'sheet-light']
for name in sorted(a.passes.split(','), key=lambda n: n.startswith('sheet')):
    light = name.removeprefix('sheet-')
    for k, group in LIGHTS.items():
        for d in group:
            bpy.data.objects[d.name].hide_render = k != light
    bpy.data.objects['lamp-leg'].visible_shadow = light != 'lamp'  # the light hangs from it, in front
    bg.inputs[1].default_value = 0.10 if light == 'room' else 0.0
    only = light != name  # the paper alone, even behind things, and all of it sharp
    bpy.data.objects['sheet-light'].hide_render = not only
    if only:
        cd.dof.use_dof = False
        r.resolution_percentage = round(30 * a.scale)
        for o in seen:
            o.visible_camera = False
    r.filepath = f"{D}/{'crop' if a.crop else 'plate'}-{a.layout}-{name}.png"
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'RENDERED {a.layout} {name} {time.time() - t:.0f}s')
if a.save_blend:
    bpy.ops.wm.save_as_mainfile(filepath=f'{D}/desk-{a.layout}.blend')
