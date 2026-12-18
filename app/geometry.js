import * as T from 'three'

export const TAU = Math.PI * 2
export const clamp = T.MathUtils.clamp
export const base = import.meta.env?.BASE_URL || './'
export function random(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}
export function canvasMap(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

const box = new T.BoxGeometry(), plane = new T.PlaneGeometry()
const ball = new T.SphereGeometry(1, 10, 7)
const bud = new T.IcosahedronGeometry(1,0)
const primitives = new Map()
const vertical = new T.Vector3(0, 1, 0)
const matrix = new T.Matrix4(), normalMatrix = new T.Matrix3()
const v = new T.Vector3(), n = new T.Vector3(), col = new T.Color()
const pose = new T.Object3D()

// Build one indexed mesh per material per district. Coordinates in a local
// frame: +x runs along a facade, +z faces the viewer, angles turn towards +z.
export class Batch {
  constructor(materials) {
    this.materials = materials
    this.buffers = new Map()
    this.frame = new T.Matrix4()
  }
  at(x, y, z, theta, draw) {
    const parent = this.frame
    this.frame = new T.Matrix4().makeRotationY(-theta).setPosition(x, y, z).premultiply(parent)
    draw()
    this.frame = parent
  }
  buffer(name) {
    const key = name[0] === '#' ? 'solid' : name
    if (!this.buffers.has(key)) this.buffers.set(key, { p:[], n:[], c:[], uv:[], idx:[] })
    return this.buffers.get(key)
  }
  shape(name, geo, x, y, z, sx=1, sy=1, sz=1, angle=0, tilt=0, roll=0, u=1, t=1, tint=0xffffff) {
    const b = this.buffer(name), start = b.p.length / 3
    pose.position.set(x,y,z)
    pose.scale.set(sx,sy,sz)
    if (angle.isQuaternion) pose.quaternion.copy(angle)
    else pose.rotation.set(tilt, -angle, roll, 'YXZ')
    pose.updateMatrix()
    matrix.multiplyMatrices(this.frame, pose.matrix)
    normalMatrix.getNormalMatrix(matrix)
    col.set(name[0] === '#' ? name : tint)
    const {position, normal, uv} = geo.attributes
    const metres = this.materials[name]?.userData.tile
    for (let i=0; i<position.count; ++i) {
      v.fromBufferAttribute(position,i).applyMatrix4(matrix)
      n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
      b.p.push(v.x,v.y,v.z)
      b.n.push(n.x,n.y,n.z)
      b.c.push(col.r,col.g,col.b)
      if (metres && geo === box) {
        const du = normal.getX(i) ? sz : sx, dv = normal.getY(i) ? sz : sy
        b.uv.push(uv.getX(i)*du/metres,uv.getY(i)*dv/metres)
      } else b.uv.push(uv.getX(i)*u, uv.getY(i)*t)
    }
    if (geo.index) {
      for (const k of geo.index.array) b.idx.push(start + k)
    } else for (let i=0; i<position.count; i++) b.idx.push(start+i)
  }
  box(m, ...args) { this.shape(m, box, ...args) }
  face(m,x,y,z,w,h,angle=0,u=1,t=1,tint) {
    this.shape(m,plane,x,y,z,w,h,1,angle,0,0,u,t,tint)
  }
  ball(m,x,y,z,rx,ry=rx,rz=rx,angle=0,tilt=0,roll=0) {
    this.shape(m,Math.max(rx,ry,rz)<.1?bud:ball,x,y,z,rx,ry,rz,angle,tilt,roll)
  }
  cyl(m,x,y,z,r,h,top=r,sides=12,angle=0) {
    const open=sides<9 && r<.2
    const key = `${top/r}:${sides}:${open}`
    if (!primitives.has(key)) primitives.set(key, new T.CylinderGeometry(top/r,1,1,sides,1,open))
    this.shape(m,primitives.get(key),x,y,z,r,h,r,angle,0,0,Math.max(1,Math.round(r*1.6)),h/3)
  }
  rod(m,from,to,r,tip=r,sides=7) {
    const vec = new T.Vector3(...to).sub(new T.Vector3(...from))
    const length = vec.length()
    if (length < 1e-5) return
    const q = new T.Quaternion().setFromUnitVectors(vertical,vec.normalize())
    this.cyl(m,(from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2,r,length,tip,sides,q)
  }
  lathe(m,profile,segments=56) {
    const geo = new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments)
    this.shape(m,geo,0,0,0,1,1,1,0,0,0,4,2)
    geo.dispose()
  }
  emit(group, shadows=true, range=Infinity) {
    for (const [key,b] of this.buffers) {
      if (!b.idx.length) continue
      const geo = new T.BufferGeometry()
      for (const [attr,values,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]]) {
        geo.setAttribute(attr,new T.Float32BufferAttribute(values,size))
      }
      geo.setIndex(b.idx)
      const mat = this.materials[key]
      if (!mat) throw new Error(`Missing material: ${key}`)
      const mesh = new T.Mesh(geo,mat)
      mesh.name = key
      mesh.userData.range=range
      mesh.castShadow = shadows && !mat.transparent && !mat.userData.noCast
      mesh.receiveShadow = true
      group.add(mesh)
    }
    this.buffers.clear()
  }
}

export function sign(materials, name, text, paper='#17332d', ink='#ffedc3', font='bold 66px Georgia') {
  if (materials[name]) return name
  const map = canvasMap(768,128,(ctx,w,h)=>{
    ctx.fillStyle=paper
    ctx.fillRect(0,0,w,h)
    ctx.strokeStyle=ink
    ctx.lineWidth=2
    ctx.strokeRect(7,7,w-14,h-14)
    ctx.fillStyle=ink
    ctx.font=font
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText(text,w/2,h*.53,w-46)
  })
  materials[name] = new T.MeshStandardMaterial({map})
  return name
}
