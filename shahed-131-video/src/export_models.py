import bpy, sys, os; sys.path.insert(0, os.path.dirname(__file__)); import drone
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos')
for nm, it in (('shahed131_externo', False), ('shahed131_esquematico', True)):
    bpy.ops.wm.read_factory_settings(use_empty=True); root, hub, M, p = drone.build(it)
    if it:      # casco translucido
        m = M['shell']; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        b.inputs['Alpha'].default_value = .22; m.surface_render_method = 'BLENDED'
    for o in bpy.data.objects:      # escurece/clareia via node: glTF usa cor solida
        pass
    for lk in list(M['shell'].node_tree.links):
        if lk.to_socket.name in ('Base Color', 'Roughness') and lk.to_node.type == 'BSDF_PRINCIPLED': M['shell'].node_tree.links.remove(lk)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, nm+'.blend'), compress=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, nm+'.glb'), export_apply=True)
