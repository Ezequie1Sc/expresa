"""Reproduce el clasificador de patrones sobre frames remuestreados exportados."""
import json,sys
from pathlib import Path
from collections import Counter
import numpy as np
from validate_reference import dtw

def normalize(frame):
    out=np.zeros(128,dtype=np.float32)
    hands={k:np.asarray(frame[k],dtype=np.float32) for k in ('Left','Right') if k in frame}
    hands={k:p for k,p in hands.items() if p.shape==(21,3) and np.isfinite(p).all()}
    if not hands:return out
    scale=np.mean([np.linalg.norm(p[9]-p[0]) for p in hands.values()])
    if scale<1e-6:return out
    center=np.mean([p[0] for p in hands.values()],axis=0)
    for side,p in hands.items():
        offset=0 if side=='Left' else 64
        out[offset:offset+63]=((p-center)/scale).flatten()
        out[offset+63]=1
    return out

if __name__=='__main__':
    data=json.loads(Path(sys.argv[1]).read_text())
    seq=np.stack([normalize(frame) for frame in data['frames']])
    seq=seq[(seq[:,63]>0)|(seq[:,127]>0)]
    if not len(seq):raise SystemExit('Secuencia vacía')
    folder=Path(__file__).resolve().parents[1]/'frontend/public/assets/lsa64'
    meta=json.loads((folder/'index.json').read_text()); binary=np.fromfile(folder/'templates.f32',dtype='<f4').reshape(-1,128)
    def neighbors(query):
        pos=0; ranked=[]
        for i,t in enumerate(meta['templates']):
            end=pos+t['frames']
            ranked.append((dtw(query,binary[pos:end]),i,t['label']))
            pos=end
        ranked.sort()
        counts=Counter(row[2] for row in ranked[:3])
        return max(counts,key=counts.get),ranked
    label,ranked=neighbors(seq)
    distance=next(d for d,_,key in ranked if key==label)
    margin=next(d for d,_,key in ranked if key!=label)-distance
    votes=sum(key==label for _,_,key in ranked[:3]);limit=meta['limits'][label]
    reason='Sin consenso' if votes<2 else 'Distancia excesiva' if distance>limit['distance'] else 'Clases próximas' if margin<limit['margin'] else 'Candidata inestable' if neighbors(seq[:max(1,int(.9*len(seq)))])[0]!=label else 'Aceptada'
    print(json.dumps(dict(label=label,distance=distance,margin=margin,votes=votes,reason=reason,neighbors=ranked[:3]),ensure_ascii=False))
