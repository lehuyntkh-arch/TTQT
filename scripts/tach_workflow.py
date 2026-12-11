#!/usr/bin/env python3
"""Tách workflow n8n (JSON) thành từng file: Code node -> nodes/<WF>/<node>.js, prompt Gemini -> nodes/<WF>/<node>.txt.
File của node đã xóa hoặc đổi tên trên n8n bị xóa khỏi nodes/<WF>/ (giữ nodes/ khớp đúng workflows/).
Sau khi tách, sinh lại docs/ban_do_node.md (scripts/ban_do.js).
Dùng: python3 scripts/tach_workflow.py workflows/*.json"""
import json, os, sys, re, subprocess


def ghi(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)


def prompt_cua(p):
    """Prompt Gemini của node (cùng quy tắc với test/kiem_cau_truc.js)."""
    txt = p.get('text') or (p.get('options') or {}).get('systemMessage')
    msgs = (p.get('messages') or {}).get('values') or []
    if not txt and msgs:
        txt = '\n\n---\n\n'.join(str(m.get('content', '')) for m in msgs)
    if isinstance(txt, str) and len(txt) > 200 and not txt.startswith('={{'):
        return txt
    return None


def tach(path):
    w = json.load(open(path, encoding='utf-8'))
    wf = w['name'].split('_')[0]
    thu_muc = os.path.join('nodes', wf)
    giu = set()
    for n in w['nodes']:
        p = n.get('parameters', {})
        ten = re.sub(r'[^\w.-]', '_', n['name'])
        if p.get('jsCode'):
            ghi(os.path.join(thu_muc, ten + '.js'), p['jsCode'])
            giu.add(ten + '.js')
        txt = prompt_cua(p)
        if txt:
            ghi(os.path.join(thu_muc, ten + '.txt'), txt)
            giu.add(ten + '.txt')
    if os.path.isdir(thu_muc):
        for f in sorted(os.listdir(thu_muc)):
            if f not in giu and re.search(r'\.(js|txt)$', f):
                os.remove(os.path.join(thu_muc, f))
                print('  xóa file thừa', os.path.join(thu_muc, f))
    print(path, '->', thu_muc, '(%d file)' % len(giu))


def ban_do():
    """Sinh lại bản đồ node docs/ban_do_node.md từ toàn bộ workflows/."""
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ban_do.js')], check=True)


if __name__ == '__main__':
    for path in sys.argv[1:]:
        tach(path)
    ban_do()
