import json, random
from fractions import Fraction as F
from pathlib import Path
r=random.Random(1448)
def fmt(v):
 return ('%.4f'%float(v)).rstrip('0').rstrip('.')
bank=[]; used=set()
for tier in range(1,6):
 for kind in ['mul_n','div_n','mul_d','div_d']:
  count=0
  while count<10:
   if kind=='mul_n':
    a=F(r.randint(2+5*tier,35+25*tier),10 if tier<4 else 100)
    b=F(r.randint(2,3+tier*3)); op='×'; ans=a*b
   elif kind=='div_n':
    ans=F(r.randint(2,12+tier*8),10 if tier<4 else 100)
    b=F(r.randint(2,3+tier*2)); a=ans*b; op='÷'
   elif kind=='mul_d':
    a=F(r.randint(2,10+tier*8),10 if tier<4 else 100)
    b=F(r.randint(2,5+tier*5),10); op='×'; ans=a*b
   else:
    b=F(r.randint(2,7+tier*4),10 if tier<4 else 100)
    ans=F(r.randint(2,5+tier*5),1 if tier==1 else 10)
    a=ans*b; op='÷'
   if a.denominator==1 or (kind.endswith('_d') and b.denominator==1):continue
   if kind=='div_n' and ans.denominator==1:continue
   if float(ans)>200 or len(fmt(ans).split('.')[-1])>4:continue
   key=(fmt(a),op,fmt(b))
   if key in used:continue
   used.add(key)
   bank.append(dict(id=len(bank)+1,tier=tier,kind=kind,a=fmt(a),b=fmt(b),op=op,answer=fmt(ans)))
   count+=1
assert len(bank)==200
Path('questions.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2))
