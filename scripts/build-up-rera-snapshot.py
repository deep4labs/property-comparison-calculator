"""Convert explicitly downloaded public district tables into factual, dated lookup data.
No network calls, contact details, promoter personal data, document downloads or status inference.
"""
import argparse, hashlib, json, re
from pathlib import Path
from html.parser import HTMLParser

class Rows(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.current=None; self.row=[]; self.rows=[]
    def handle_starttag(self, tag, attrs):
        if tag == 'tr': self.row=[]
        if tag in ('td','th'): self.current=[]
    def handle_data(self, data):
        if self.current is not None: self.current.append(data)
    def handle_endtag(self, tag):
        if tag in ('td','th') and self.current is not None:
            self.row.append(' '.join(' '.join(self.current).split())); self.current=None
        if tag == 'tr' and len(self.row)==8:
            self.rows.append(self.row)

p=argparse.ArgumentParser()
p.add_argument('--noida',required=True);p.add_argument('--ghaziabad',required=True)
p.add_argument('--permission-confirmed',action='store_true',help='Only convert after written authority reuse approval')
p.add_argument('--retrieved-date',required=True);p.add_argument('--out',required=True)
args=p.parse_args()
if not args.permission_confirmed: raise SystemExit("Written reuse permission required; no conversion performed.")
if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', args.retrieved_date): raise ValueError('date')
sources=[]; data=[]; seen=set()
for filepath, district, query in [(args.noida,'Gautam Buddha Nagar','Gautam+Buddha+Nagar'),(args.ghaziabad,'Ghaziabad','Ghaziabad')]:
    raw=Path(filepath).read_bytes(); parser=Rows();parser.feed(raw.decode('utf-8-sig'))
    rows=[r for r in parser.rows if r[0].isdigit()]
    if not rows or len(rows)<10: raise ValueError(f'incomplete district table: {district}')
    for index, r in enumerate(rows,1):
        if r[0]!=str(index) or r[4]!=district or not re.fullmatch(r'UPRERAPRJ\d+(?:/\d{2}/\d{4})?',r[1]) or not r[2] or r[5] not in ('Residential','Commercial','Mixed') or r[1] in seen:
            raise ValueError(f'invalid row {district} {index}')
        seen.add(r[1]); data.append({'id':r[1],'name':r[2],'district':district,'type':r[5]})
    sources.append({'district':district,'url':f'https://up-rera.in/frm_allprojectdistrictwise.aspx?districtname={query}','count':len(rows),'sha256':hashlib.sha256(raw).hexdigest()})
Path(args.out).write_text(json.dumps({'retrievedDate':args.retrieved_date,'sources':sources,'records':data},ensure_ascii=False,separators=(',',':'))+'\n')
print(f'{len(data)} project reference rows across {len(sources)} districts (no personal contact data)')
