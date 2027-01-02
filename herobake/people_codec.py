"""Packed, independently addressable pieces for wardrobe.adopt()."""
import base64
import gzip
import json
import numpy as np


def encode(pieces):
    streams = dict(p=[], n=[], a=[], i=[])
    index = {}
    vertices = indices = 0
    for name, d in pieces.items():
        count, size = len(d['v']), d['t'].size
        assert count < 65536 and d['t'].max() < count and d['t'].min() >= 0
        index[name] = [vertices, count, indices, size]
        vertices += count
        indices += size
        streams['p'].append(np.round(d['v']*12000).astype('<i2'))
        streams['n'].append(np.round(np.c_[d['n'], d['ao']]*127).astype('i1'))
        streams['a'].append(np.c_[d['r'], np.round(d['w'])].astype('u1'))
        streams['i'].append(d['t'].astype('<u2').ravel())
    def pack(parts):
        raw = np.concatenate(parts).tobytes()
        return base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()
    return json.dumps(dict(idx=index, **{k:pack(v) for k,v in streams.items()}), separators=(',',':'))
