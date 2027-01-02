"""Extra pieces loaded with Asgard. Run after pack_people.py, optionally with --cached."""
import sys
from pathlib import Path
import numpy as np
import sculpt_people as s

ROOT = Path(__file__).resolve().parents[1] / 'site/js'
CACHE = Path(s.OUT) / 'asgard'
DETAIL = dict(head_f=2.75, head_m=2.75, beard=2.8, longbeard=2.8,
              a_helm=1.8, a_guard=1.55, a_apron=1.8, a_gown=2.2, a_tunic=1.85,
              a_robe=2.1, a_jerkin=1.8, circlet=2.5, m_jeans=1.2, s_boot=1.8, s_fboot=1.6, ankle_boot=1.3)

BASE_BOOT = s.P['s_boot']


def portrait(p, body):
    # face() defines the right socket, cheek, ear and half the mouth.
    # Mirror those features in the field before extracting a continuous surface.
    q = s.X(p)
    return s.su(s.face(q, body, soft=True), s.neck(q, body), .016)


def tucked(p, body):
    # Stop inside the boot, out of sight even when the knee flexes.
    return s.trousers(p, body, .011, .305, .006, .003)


def riding_boot(p, body):
    # Add a calf and rolled cuff outside the shoe's narrow sole outline.
    y = p[1]
    top = .366
    cuff = .006*s.S(.020,.009,np.abs(y-top+.017))
    shaft = s.legs(s.X(p),body,.022) - cuff
    shaft = np.maximum(shaft, np.maximum(y-top,.10-y))
    return s.su(s.shoe(p,body,'boot'),shaft,.021)


def ankle(p, body):
    # Low boots under long skirts and plate greaves. Keep the tops inside
    # the other piece, even when the foot and the hem swing apart.
    return np.maximum(s.shoe(p,body,'boot'),p[1]-(.142 if body is s.M else .122))


def sculpt(name):
    s.OUT = str(CACHE)
    body, parts = BASE_BOOT if name=='ankle_boot' else s.P[name]
    override = dict(head_f=portrait, head_m=portrait, m_jeans=tucked,
                    s_boot=riding_boot, s_fboot=ankle, ankle_boot=ankle)
    if name=='a_apron':
        inner = parts[1][0]
        override[name] = lambda p,B: inner(p,B)-.008*s.S(.02,.09,p[2])*s.S(.13,.05,np.abs(p[1]-.99))
    s.P[name] = body, [
        (override.get(name,fn) if name!='a_apron' or mat==87 else fn, mat, kind, box,
         h * (.79 if fn == s.head else .9), round(t * DETAIL[name]))
        for fn, mat, kind, box, h, t in parts]
    return s.build(name)

def bake():
    from multiprocessing import Pool
    CACHE.mkdir(exist_ok=True, parents=True)
    with Pool(2) as pool:
        for result in pool.imap_unordered(sculpt, DETAIL):
            print(result, flush=True)


def ornament(d, name):
    """Fit metal settings, cut stones and strings of beads to the finished front."""
    from people_light import join
    designs = { # centre, height, radius, drop of the necklace
        'a_apron': (.085, 1.352, .023, .056), 'a_gown': (.079, 1.388, .018, .067),
        'a_tunic': (.100, 1.382, .024, .046), 'a_robe': (.107, 1.370, .021, .055),
        'a_jerkin': (.118, 1.379, .019, 0), 'a_guard': (0, 1.330, .039, 0),
        'a_helm': (0, 1.691, .017, 0), 'circlet': (0, 1.699, .013, 0)}
    if name not in designs:
        return d
    x, y, r, drop = designs[name]
    parts = [d]
    a, b, c = d['v'][d['t']].transpose(1, 2, 0)
    b, c = b-a, c-a
    det = b[0]*c[1]-b[1]*c[0]
    det[abs(det)<1e-12] = np.nan

    def depth(u, v):
        i = ((u-a[0])*c[1]-(v-a[1])*c[0])/det
        j = ((v-a[1])*b[0]-(u-a[0])*b[1])/det
        return (a[2]+i*b[2]+j*c[2])[(i>=0)&(j>=0)&(i+j<=1)].min()

    def jewel(u, v, z, radius, material, n, height=1):
        # Stepped bezel or a cut cabochon. Front faces toward negative z.
        rings = [(1, -.55), (1, .06), (.83, .28), (.67, .28), (.56, .13)] if material==93 else [
            (.97, -.5), (1, .14), (.48, .56)]
        verts, faces = [], []
        for j, (w, h) in enumerate(rings):
            for i in range(n):
                ang = i*2*np.pi/n
                verts.append((u+w*radius*np.sin(ang), v+height*w*radius*np.cos(ang), z-h*radius))
                if j:
                    k, l = j*n+i, j*n+(i+1)%n
                    faces.extend([(k-n, l-n, k), (k, l-n, l)])
        for i in range(2, n):
            k = len(verts)-n
            faces.append((k, k+i-1, k+i))
        vtx, t = np.array(verts), np.array(faces)
        p, q, f = vtx[t].transpose(1, 0, 2)
        norm = np.zeros_like(vtx)
        np.add.at(norm, t.ravel(), np.repeat(np.cross(q-p, f-p), 3, axis=0))
        norm /= np.maximum(np.linalg.norm(norm, axis=1, keepdims=True), 1e-12)
        weights = np.tile([3,255,0] if y>1.6 else [0,0,0], (len(vtx),1))
        parts.append(dict(v=vtx, t=t, n=norm, w=weights, r=np.full(len(vtx), material), ao=np.ones(len(vtx))))

    def brooch(u, v, size):
        z = depth(u, v) - size*.19
        jewel(u, v, z, size, 93, 16)
        jewel(u, v, z-size*.21, size*.59, 94, 8)
    for side in ([-1,1] if x else [1]):
        brooch(side*x, y, r)
    if drop:
        # Two concentric swags. Sample each bead on the garment so the chain
        # follows the convex breast instead of cutting through the cloth.
        for row in range(2):
            for i in range(-11,12):
                t = i/12
                u, v = x*t, y-(drop-row*.016)*(1-t*t)
                if abs(u)<r*.66 and not row:
                    continue
                jewel(u, v, depth(u,v)-.002, .0047, 95 if row and i%2 else 93, 6)
        brooch(0, y-drop, .016)
        jewel(0, y-drop-.024, depth(0,y-drop-.024)-.004, .008, 94, 8, 1.58)
    return join(parts)


def from_base():
    """Use the existing boots, hair, etc. without rebuilding all city residents."""
    import json, gzip, base64
    data = json.loads((ROOT/'people-data.js').read_text().split('export default ')[1].rstrip(';\n '))
    def read(key, dtype, width):
        return np.frombuffer(gzip.decompress(base64.b64decode(data[key])),dtype).reshape(-1,width)
    p, n, a, i = read('p','<i2',3), read('n','i1',4), read('a','u1',4), read('i','<u2',3)
    for key, (v, nv, f, nf) in data['idx'].items():
        u = slice(v,v+nv)
        yield key, dict(v=p[u]/12000, n=n[u,:3]/127, ao=n[u,3]/127,
                        r=a[u,0], w=a[u,1:], t=i[f//3:(f+nf)//3].astype(int))


def pack():
    from people_light import light, join
    from people_codec import encode
    source = dict(from_base())
    for name in DETAIL:
        with np.load(CACHE/(name+'.npz')) as file:
            source[name] = dict(file)
    pieces = {'as_'+k: ornament(source[k],k) for k in DETAIL}
    # One draw per distant outfit, including footwear beneath full skirts.
    for outfit, hair, count in [
            ('gown','h_long',960), ('apron','h_braid',1150), ('tunic','h_mane',820),
            ('jerkin','h_short',920), ('robe','h_mane',960), ('guard','a_helm',1250)]:
        female = outfit in ('gown','apron')
        guard = outfit=='guard'
        sex = 'f' if female else 'm'
        budget = {'head_'+sex:280, hair:520 if guard else 240, 'hand_'+sex:100,
                  'a_'+outfit:count, 's_fboot' if female else 'ankle_boot' if guard or outfit=='robe' else 's_boot':150}
        if not female and outfit!='robe':
            budget['m_jeans']=160
        if guard:
            budget.update(a_greave=160, a_spear=100)
        pieces['fa_'+outfit] = join([light(source[k],v) for k,v in budget.items()])
    js = '// Generated by herobake/asgard_people.py\nexport default '+encode(pieces)+';\n'
    (ROOT/'asgard-people-data.js').write_text(js, encoding='ascii', newline='\n')
    print('Asgard people',len(js)//1024,'KB')

if __name__ == '__main__':
    if '--cached' not in sys.argv:
        bake()
    pack()
