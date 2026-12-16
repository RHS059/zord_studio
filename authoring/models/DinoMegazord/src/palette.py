"""Expand the Mastodon's two 16-pixel lookup strips for solid view and glTF.

Every source face addresses exactly one texel. Keep UV coordinates untouched.
"""
import bpy
import math

def expand():
    source=bpy.data.materials['Mastodon • enamel']
    tex=[n.image for n in source.node_tree.nodes if n.type=='TEX_IMAGE']
    rgb=next(img for img in tex if img.colorspace_settings.name=='sRGB')
    orm=next(img for img in tex if img.colorspace_settings.name=='Non-Color')
    assert tuple(rgb.size)==tuple(orm.size)==(16,1)
    def linear(c):
        return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
    colors=[]
    for i in range(16):
        mat=bpy.data.materials.new('Mastodon • palette %02d'%i)
        mat.use_nodes=True
        mat.diffuse_color=tuple(linear(v) for v in rgb.pixels[i*4:i*4+3])+(1.,)
        mat.roughness=orm.pixels[i*4+1]
        mat.metallic=orm.pixels[i*4+2]
        p=mat.node_tree.nodes.get('Principled BSDF')
        for key,val in [('Base Color',mat.diffuse_color),('Roughness',mat.roughness),('Metallic',mat.metallic)]:
            p.inputs[key].default_value=val
        colors.append(mat)
    done=set()
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or obj.data in done: continue
        mesh=obj.data
        done.add(mesh)
        for slot in [i for i,m in enumerate(mesh.materials) if m==source]:
            coords=mesh.uv_layers.active
            indices={}
            for face in mesh.polygons:
                if face.material_index!=slot:continue
                indexes={max(0,min(15,math.floor(coords.data[j].uv.x*16))) for j in face.loop_indices} if coords else {0}
                assert len(indexes)==1, (obj.name,face.index,indexes)
                idx=indexes.pop()
                if idx not in indices:
                    if not indices:
                        mesh.materials[slot]=colors[idx]
                        indices[idx]=slot
                    else:
                        indices[idx]=len(mesh.materials)
                        mesh.materials.append(colors[idx])
                face.material_index=indices[idx]
            mesh.update()
    bpy.context.view_layer.update()
