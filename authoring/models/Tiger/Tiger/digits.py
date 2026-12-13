"""The warrior's segmented gauntlet. Author the links wrapped around the
same longitudinal bore as the fixed toy fist. Each hinge owns the next link.
All digit pivots have parallel local axes at their closed rest pose.
"""
def make_digits(wrist,s,side,x):
    def P(r,y,z):
        return Vector((x+s*r,y,z))
    # Radius bearing, recessed joint and a crescent of palm above the grip.
    rod(wrist,steel,P(0,0,5.242),P(0,0,5.015),.25,n=16,b=.008)
    rod(wrist,black,P(0,0,5.087),P(0,0,5.024),.293,n=16,b=.008)
    shell(wrist,black,x,[(4.903,.238,.296,-.005),(4.938,.329,.347,-.005),
                          (5.025,.33,.347,-.005),(5.067,.285,.29,-.005)],.011)
    # Heel of the hand and floating dark dorsal plates.
    shell(wrist,dark,x+s*.279,[(4.859,.044,.292,-.001),(4.878,.102,.347,-.002),
                                (4.958,.105,.328,-.002),(5.021,.073,.28,0)],.009)
    for j in range(3):
        y=-.227+j*.224
        extr(wrist,black,[(y-.092,4.878),(y+.095,4.878),(y+.085,4.946),
                          (y+.061,4.981),(y-.084,4.959)],x+s*.363,x+s*.402,0,.009)
    for r in [-1,1]:
        rod(wrist,steel,P(.232,r*.323,4.949),P(.232,r*.357,4.949),.045,n=10)
        rod(wrist,black,P(.232,r*.357,4.949),P(.232,r*.362,4.949),.022,n=6)
    def phalanx(root,name,idx,prox,end,side_axis,width,depth,thumb=False):
        part=pivot(name+'_'+str(idx)+side,prox,root)
        part.empty_display_size=.056
        part['open_degrees']=(-[20,40,49][idx-1] if thumb else -s*[9,79,84][idx-1])
        part['bend_axis']='X' if thumb else 'Y'
        u=(end-prox).normalized()
        v=u.cross(side_axis).normalized()
        if thumb:
            # Thumb pads turn toward the other digits. Retain a rigid
            # transverse hinge even where the base sweeps toward the palm.
            lateral=v.cross(u).normalized()
            v=-v*s
        else:
            lateral=side_axis.copy();v*=s
        # Tapered, concentric octagonal sections give the tip a rolled edge.
        length=(end-prox).length
        outline=[(.69,1),(1,.61),(1,-.72),(.72,-1),(-.72,-1),(-1,-.72),(-1,.61),(-.69,1)]
        def loop(dist,d,w):
            return [prox+u*dist+lateral*(a*w*width)+v*(b*d*depth) for a,b in outline]
        if idx==3:
            rail=[(.034,.51,.77),(.087,1,1),(length-.078,.95,.95),(length-.026,.82,.87),(length,.53,.65)]
        else:
            rail=[(.034,.51,.77),(.085,1,1),(length-.111,.98,.98),(length-.065,.44,.83)]
        if thumb and idx==1:
            rail=[(.039,.54,.76),(.076,1,1),(length-.137,.985,.98),(length-.121,.71,.75)]
            rod(part,steel,end+side_axis*.113,end+side_axis*.157,.04,n=12)
        if thumb and idx==2:
            rail=[(.038,.53,.72),(.076,.92,.98),(length-.124,.88,.97),(length-.096,.46,.64)]
        sweep(part,black if idx==2 else dark,[loop(*q) for q in rail],name='Phalanx')
        # Uncovered cylindrical knuckles bridge both links, including at full extension.
        r=(.68 if thumb and idx==3 else .761)*min(depth,width)
        rod(part,black,prox-side_axis*width*.985,prox+side_axis*width*.985,r,n=12)
        rod(part,steel,prox-side_axis*width*1.018,prox+side_axis*width*1.018,r*.641,n=10)
        rod(part,dark,prox-side_axis*width*1.034,prox+side_axis*width*1.034,r*.315,n=6)
        # Dorsal section, chamfered to catch light along the finger.
        lead=.083
        tail=length-(.068 if idx==3 else .109)
        if thumb and idx==1:tail=length-.141
        if thumb and idx==2:lead=.065;tail=length-.126
        plate=[(lead,-.57),(lead,.57),(tail-.022,.64),(tail,.34),(tail,-.48),(tail-.021,-.64)]
        sweep(part,steel if idx==1 else (black if idx==3 else dark),
              [[prox+u*a+lateral*(b*width)+v*(z*depth) for a,b in plate] for z in (.82,1.045)],name='Cap')
        if idx==1:
            sweep(part,dark,[[prox+u*(a*.84+.013)+lateral*(b*width*.72)+v*(z*depth)
                              for a,b in plate] for z in (1.02,1.08)],name='GripRidge')
        return part

    for j,name in enumerate(('Index','Middle','Ring','Little')):
        y=(-.263,-.086,.09,.255)[j]
        # Each length differs slightly. Keep the two end fingers clear of
        # the flared white guard and the bronze collar at the opposite end.
        w=(.081,.083,.081,.073)[j]
        z=(4.41,4.39,4.401,4.435)[j]
        edge=(.141,.163,.159,.135)[j]
        top=(4.678,4.712,4.689,4.647)[j]
        pts=[P(.292,y,4.786),P(.235,y,z),P(-edge,y,z-.014),P(-.207,y,top)]
        rod(wrist,steel,P(.292,y,4.854),P(.292,y,4.899),.048,n=10,b=.003)
        parent=wrist
        for i in range(3):
            parent=phalanx(parent,name,i+1,pts[i],pts[i+1],Vector((0,1,0)),w,(.101,.09,.078)[i])
    # Stand-off for the offset thumb pivot.
    box(wrist,dark,P(.124,-.372,5.013),(.139,.043,.118),.009)
    thumb=[P(.087,-.464,5.001),P(-.241,-.461,4.948),P(-.329,-.421,4.734),P(-.428,-.124,4.606)]
    parent=wrist
    for i in range(3):
        parent=phalanx(parent,'Thumb',i+1,thumb[i],thumb[i+1],Vector((s,0,0)),(.102,.098,.076)[i],(.087,.085,.07)[i],True)

def palm_pose(s,side,step):
    # Unfold for the catch, allowing the right thumb to close last.
    for j,name in enumerate(('Index','Middle','Ring','Little','Thumb')):
        lead=4-j if j<4 else 5
        opening=step(115+lead,139+lead)-step(155+lead,172+lead)
        if s==1:opening*=.43
        for i in range(1,4):
            joint=nodes[name+'_'+str(i)+side]
            angle=radians(joint['open_degrees']*opening)
            if name=='Thumb':joint.rotation_euler.x=angle
            else:joint.rotation_euler.y=angle
