import json,sys
from traco import CORPO,NOMES
L=[]
for g,o,d,l,h0,h1,lance,v,w in CORPO:
    if (lance or NOMES[v] in('acesso','saida')) and abs(h1-h0)>.05:L.append([round(float(x),3) for x in(o[0],o[1],d[0],d[1],l,w,h0,h1)]+[max(1,round(abs(h1-h0)/(.1875 if lance else .13)))])
if __name__=='__main__':
    f=sys.argv[1];j=json.load(open(f));j['lances']=L;json.dump(j,open(f,'w'),separators=(',',':'));print(len(L),L)
