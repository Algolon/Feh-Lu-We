# VIS-02D, approach 4 (experiment): high mesh -> normal + AO map on a light mesh, without opening Blender.
#   python -I scripts/assets/bake.py src.json low.json kind size out       (pip install bpy; no user interface, no manual step)
import bpy, json, sys, time, base64, os, math
src, low, kind, size, out = sys.argv[1:6]; size = int(size); t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name, parts):
    pos, faces, nor, col = [], [], [], []; base = 0
    for m in parts:
        n = len(m['pos']) // 3
        pos += [(m['pos'][i*3], -m['pos'][i*3+2], m['pos'][i*3+1]) for i in range(n)]; nor += [(m['nor'][i*3], -m['nor'][i*3+2], m['nor'][i*3+1]) for i in range(n)]; col += [m['col'][i*3] for i in range(n)]
        faces += [tuple(base + v for v in m['ix'][t:t+3]) for t in range(0, len(m['ix']), 3)]; base += n
    me = bpy.data.meshes.new(name); me.from_pydata(pos, [], faces); me.shade_smooth(); me.normals_split_custom_set_from_vertices(nor)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob, col
S, L = json.load(open(src)), json.load(open(low))
high, _ = mesh('high', S); lo, col = mesh('low', [m for m in L if m['kind'] == kind])
bpy.context.view_layer.objects.active = lo; lo.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.006, area_weight=0.3); bpy.ops.object.mode_set(mode='OBJECT')
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = 0.012; sc.render.bake.max_ray_distance = 0.04; sc.render.bake.margin = 6
mat = bpy.data.materials.new('m'); mat.use_nodes = True; lo.data.materials.append(mat); node = mat.node_tree.nodes.new('ShaderNodeTexImage'); mat.node_tree.nodes.active = node
high.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
def bake(kind_, name):
    im = bpy.data.images.new(name, size, size, is_data=True); node.image = im; bpy.ops.object.bake(type=kind_); p = f'{out}-{name}.png'; im.filepath_raw = p; im.file_format = 'PNG'; im.save(); return p
files = {}
sc.cycles.samples = 1; files['normalMap'] = bake('NORMAL', 'normal')
me = lo.data; uv = me.uv_layers[0].data; r = dict(kind=kind, pos=[], nor=[], col=[], uv=[], ix=[]); seen = {}
for l in me.loops:
    u = uv[l.index].uv; key = (l.vertex_index, round(u[0], 5), round(u[1], 5)); k = seen.get(key)
    if k is None:
        k = seen[key] = len(seen); c = me.vertices[l.vertex_index].co; n = me.corner_normals[l.index].vector; a = col[l.vertex_index]
        r['pos'] += [c.x, c.z, -c.y]; r['nor'] += [n.x, n.z, -n.y]; r['col'] += [a, a, a]; r['uv'] += [u[0], u[1]]
    r['ix'].append(k)
for k, p in files.items(): r[k] = 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
rest = [m for m in L if m['kind'] != kind]; json.dump([r] + rest, open(out + '.json', 'w'))
high.select_set(False); node.image = bpy.data.images['normal']; bpy.ops.export_scene.gltf(filepath=out + '.glb', use_selection=True, export_format='GLB')
print('baked', len(me.polygons), 'tris', len(seen), 'uv vertices', {k: os.path.getsize(p) for k, p in files.items()}, 'glb', os.path.getsize(out + '.glb'), f'{time.time()-t0:.1f}s')
