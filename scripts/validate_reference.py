"""Referencia NumPy/SciPy. Uso: python scripts/validate_reference.py templates.json"""
import sys,json
import numpy as np
from scipy.spatial.distance import cdist
from collections import Counter
def dtw(a,b):
    n,m=len(a),len(b)
    w=max(10,abs(n-m))
    d=cdist(a,b)
    dp=np.full((n+1,m+1),np.inf)
    dp[0,0]=0
    for i in range(1,n+1):
        for j in range(max(1,i-w),min(m,i+w)+1):
            dp[i,j]=d[i-1,j-1]+min(dp[i-1,j],dp[i,j-1],dp[i-1,j-1])
    return dp[n,m]/(n+m)
if __name__=='__main__':
    bank=json.load(open(sys.argv[1])); t=bank['templates']; c=bank['classes']
    seq=[np.array(x['sequence'],dtype=np.float32) for x in t]
    grid=np.full((len(t),len(t)),np.inf)
    for i,x in enumerate(t):
        for j in range(i):
            if x['subject']!=t[j]['subject']:grid[i,j]=grid[j,i]=dtw(seq[i],seq[j])
    matrix=np.zeros((len(c),len(c)),int)
    for i,row in enumerate(grid):
        votes=Counter(t[j]['label'] for j in np.argsort(row,kind='stable')[:3])
        matrix[c.index(t[i]['label']),c.index(max(votes,key=votes.get))]+=1
    print(json.dumps(dict(matrix=matrix.tolist(),pair=float(dtw(seq[0],seq[-1])))))
