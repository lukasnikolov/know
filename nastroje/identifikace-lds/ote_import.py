import json, re, sys, zipfile, xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from pathlib import Path
from urllib.request import urlopen, Request
from io import BytesIO
URL='https://www.ote-cr.cz/cs/dokumentace/dokumentace-elektrina/ciselnik_siti.xlsx'
NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
def parse(data):
    z=zipfile.ZipFile(BytesIO(data))
    ss=[''.join(t.text or '' for t in s.findall('.//m:t',NS)) for s in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    def rows(i):
        for row in ET.fromstring(z.read(f'xl/worksheets/sheet{i}.xml')).findall('.//m:sheetData/m:row',NS):
            d={}
            for c in row.findall('m:c',NS):
                v=c.find('m:v',NS)
                if v is not None:
                    d[re.match('[A-Z]+',c.get('r')).group()]=(ss[int(v.text)] if c.get('t')=='s' else v.text).strip()
                elif c.get('t')=='inlineStr':
                    d[re.match('[A-Z]+',c.get('r')).group()]=''.join(t.text or '' for t in c.findall('.//m:t',NS)).strip()
            if d:yield d
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    assert [s.get('name') for s in wb.findall('m:sheets/m:sheet',NS)][:3]==['Seznam sítí','Propojení LDS-RDS','Rozsah sítí']
    networks={}; links={}; ranges=[]; missing=[]; kind=''
    for r in rows(1):
        a=r.get('A','')
        if a in ('REAS','Přenosová soustava','Lokální distributoři'):
            kind={'REAS':'regional','Přenosová soustava':'transmission','Lokální distributoři':'lds'}[a]
        if not re.fullmatch(r'\d{4}',a):continue
        assert a not in networks and kind
        networks[a]={'name':r.get('B',''),'operatorEAN':r.get('C',''),'rut':r.get('D',''),'operator':r.get('E',''),'opmEAN':r.get('F',''),'note':r.get('G',''),'kind':kind}
    for r in rows(2):
        a=r.get('A','')
        if not re.fullmatch(r'\d{4}',a):continue
        date=r.get('C','')
        if date.isdigit():date=(datetime(1899,12,30)+timedelta(days=int(date))).date().isoformat()
        links.setdefault(a,[]).append({'parent':r.get('B',''),'start':date,'note':r.get('D','')})
    for r in rows(3):
        a=r.get('A',''); lo=r.get('B',''); hi=r.get('C','')
        if not re.fullmatch(r'\d{4}',a):continue
        if lo==hi=='N/A':missing.append(a);continue
        assert re.fullmatch(r'\d{18}',lo) and re.fullmatch(r'\d{18}',hi) and lo<=hi and a in networks,(a,lo,hi)
        ranges.append([lo,hi,a])
    assert len(networks)>1000 and len(ranges)>1000 and len(links)>1000
    assert all(x in networks for x in links)
    modified=ET.fromstring(z.read('docProps/core.xml')).find('{http://purl.org/dc/terms/}modified').text
    return {'source':URL,'modified':modified,'networks':networks,'links':links,'ranges':sorted(ranges),'missing':missing}
def main():
    data=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 and sys.argv[1]!='--download' else urlopen(Request(URL,headers={'User-Agent':'Znalostka-OTE-import/1.0'}),timeout=60).read()
    target=Path(sys.argv[2] if len(sys.argv)>2 else 'data.json')
    target.write_text(json.dumps(parse(data),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
if __name__=='__main__':main()
