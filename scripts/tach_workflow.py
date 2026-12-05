#!/usr/bin/env python3
"""Tách workflow n8n (JSON) thành từng file: Code node -> nodes/<WF>/<node>.js, prompt Gemini -> nodes/<WF>/<node>.txt.
Dùng: python3 scripts/tach_workflow.py workflows/*.json"""
import json, os, sys, re

def ghi(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)

for path in sys.argv[1:]:
    w = json.load(open(path, encoding='utf-8'))
    wf = w['name'].split('_')[0]
    thu_muc = os.path.join('nodes', wf)
    for n in w['nodes']:
        p = n.get('parameters', {})
        ten = re.sub(r'[^\w.-]', '_', n['name'])
        if p.get('jsCode'):
            ghi(os.path.join(thu_muc, ten + '.js'), p['jsCode'])
        txt = p.get('text') or (p.get('options') or {}).get('systemMessage')
        msgs = (p.get('messages') or {}).get('values') or []
        if not txt and msgs:
            txt = '\n\n---\n\n'.join(str(m.get('content', '')) for m in msgs)
        if isinstance(txt, str) and len(txt) > 200 and not txt.startswith('={{'):
            ghi(os.path.join(thu_muc, ten + '.txt'), txt)
