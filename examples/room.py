"""Export a small, invented GLB project in a fresh Blender background process.

blender --background --factory-startup --python-exit-code 1 --python examples/room.py -- example.glb
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def build(destination):
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a new background process with factory settings.")
    if destination.suffix.lower() != ".glb" or destination.exists():
        raise ValueError("Choose an unused GLB filename.")
    scene=bpy.context.scene
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    palette={}

    def material(color):
        if color not in palette:
            m=bpy.data.materials.new(color)
            m.use_nodes=True
            linear=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))
            bs=m.node_tree.nodes.get("Principled BSDF")
            bs.inputs["Base Color"].default_value=(*linear,1.)
            bs.inputs["Roughness"].default_value=.69
            palette[color]=m
        return palette[color]

    def block(name,pos,size,color,bevel=0.,parent=None):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
        obj=bpy.context.object
        obj.name=name;obj.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        obj.data.materials.append(material(color))
        if bevel:
            mod=obj.modifiers.new("Soft edge",'BEVEL')
            mod.width=bevel;mod.segments=3
        if parent is not None:
            obj.parent=parent
        return obj

    def furniture(name,at):
        obj=bpy.data.objects.new(name,None)
        scene.collection.objects.link(obj);obj.location=at
        return obj

    def camera(name,pos,at):
        c=bpy.data.cameras.new(name)
        obj=bpy.data.objects.new("ES_VIEW_"+name,c)
        scene.collection.objects.link(obj);obj.location=pos
        obj.rotation_euler=(Vector(at)-Vector(pos)).to_track_quat('-Z','Y').to_euler()

    block("ES_FLOOR",(0,0,-.06),(7.,5.5,.12),"bd9069")
    ivory="f1e8d7"
    block("West",(-3.5,0,1.5),(.16,5.5,3),ivory)
    block("East",(3.5,0,1.5),(.16,5.5,3),ivory)
    block("Back",(0,-2.75,1.5),(7,.16,3),ivory)
    block("Ceiling",(0,0,3.05),(7,5.5,.12),ivory)
    for x in (-2.95,2.95):
        block("WindowReturn",(x,2.75,1.5),(1.11,.13,3.),ivory)
    block("WindowBase",(0,2.75,.28),(5.,.13,.56),ivory)
    block("WindowTop",(0,2.75,2.81),(5.,.13,.38),ivory)
    for x in (-2.4,-1.2,0,1.2,2.4):
        block("Mullion",(x,2.75,1.6),(.052,.1,2.1),"3d4135")
    block("Garden",(0,5.45,-.27),(17.,7.,.31),"899457")
    block("LowWall",(0,7.25,.26),(15,.42,.8),"ba8654")
    for x in (-4,-2,1,2.5,4):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1.3,location=(x,6.35,1.12))
        leaf=bpy.context.object;leaf.name="ES_LEAVES_Outdoor";leaf.data.materials.append(material("73875b"))
    block("Storage",(2.9,1.56,.44),(.88,1.56,.88),"725642",.027)
    block("ES_BLOCK_Storage",(2.9,1.56,.44),(.89,1.57,.88),"725642")
    couch=furniture("ES_SLOT_sofa_Window",(0.,1.62,0.))
    block("Base",(0.,0.,.224),(2.56,.94,.404),"b26648",.09,couch)
    block("Backrest",(0.,.357,.60),(2.56,.26,.637),"b26648",.092,couch)
    for x in (-1.18,1.18):
        block("Armrest",(x,0.,.401),(.22,.94,.51),"b26648",.085,couch)
    for x in (-.52,.52):
        block("Pillow",(x,.12,.64),(.835,.32,.441),"dcc1a0",.124,couch)
    table=furniture("ES_SLOT_coffee_Low_table",(0.,.13,0.))
    block("Top",(0.,0.,.42),(1.235,.741,.086),"774d36",.027,table)
    block("Pedestal",(0.,0.,.21),(.54,.41,.42),"774d36",.026,table)
    camera("Entry",(1.74,-2.27,1.60),(0,1.12,.98))
    camera("Window",(-1.98,-.69,1.55),(0,1.73,.85))
    bpy.ops.object.light_add(type='POINT',location=(1.5,-.2,2.32))
    bulb=bpy.context.object;bulb.name="ReadingLight";bulb.data.energy=110.;bulb.data.color=(1.,.65,.36)
    bpy.ops.export_scene.gltf(filepath=str(destination),export_format='GLB',
                              export_apply=True,export_cameras=True,export_lights=True,export_extras=True)


if __name__=="__main__":
    build(Path(sys.argv[sys.argv.index("--")+1]).resolve())
