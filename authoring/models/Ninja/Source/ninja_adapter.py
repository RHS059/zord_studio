"""Master hand clevis links on the existing Ninja wrist, bind joints, grip controls and plates.
Generated from the canonical shapes by adapter_gen.py. No Blender handlers.
"""
import kit, base64, zlib, json
links=json.loads(zlib.decompress(base64.b64decode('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')))
def digit(node,at,rot,l,w,t,first,last,thumb,vec,ape):
    # The pre-existing three-axis thumb opposition carrier is an adaptor
    # under the two exposed thumb links. This preserves the same working
    # positions at the aperture of each individual animal's cover.
    u,v,d=[rot@vec(*xyz) for xyz in ((1,0,0),(0,1,0),(0,0,1))]
    if thumb and first:
        kit.ball(node,'Flex bearing','rubber',at,(t*1.82,)*3,8,5)
        kit.rod(node,'Opposition shaft','steel',at+d*.03,at+d*l,t*.54,8)
        return at+d*l
    stage=0 if first or (thumb and not last) else 2 if last else 1
    length,width,items=links[stage]
    sw=1.14 if thumb else 1.16 if ape else 1.035
    if node.name.startswith('Little'):sw*=.95
    # Axle positions match between the pin and both eyes of every clevis.
    # Relief on the outer wall leaves space for the return of the next link.
    sy=l/length
    sz=.72 if ape else .58
    if thumb:sz=.587
    for name,m,pts,faces in items:
        coords=[]
        for x,y,z in pts:
            b=x*sw
            along=y*sy
            if stage:
                if y<.075:along=y*sz
                elif y<.146:along=.075*sz+(y-.075)*(.146*sy-.075*sz)/.071
            if stage!=2:
                if y>length-.075:along=l-(length-y)*sz
                elif y>length-.146:along=l-.075*sz-(length-.075-y)*(.146*sy-.075*sz)/.071
            coords.append(at+u*(z*sz)+v*b+d*along)
        kit.mesh(node,'Phalanx • '+name,m,coords,faces,smooth=name in ('Socket ball','Cross pin','Ball neck'))
    return at+d*l
