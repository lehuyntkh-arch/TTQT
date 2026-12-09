#!/usr/bin/env python3
"""Đồng bộ workflow từ n8n về kho: nhận file kết quả get_workflow_details (MCP n8n, dạng {"workflow": {...}})
hoặc file export của n8n (dạng {...} có "nodes"), ghi workflows/<tên workflow>.json chỉ với các trường cần giữ
(không lưu pinData, staticData, shared, khóa), rồi tách code và prompt vào nodes/ và sinh lại docs/ban_do_node.md.
Dùng: python3 scripts/dong_bo.py <file1.json> [<file2.json> ...]   rồi: node test/kiem_cau_truc.js && node test/chay.js"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from tach_workflow import tach, ban_do

GIU = ['id', 'name', 'description', 'nodes', 'connections', 'settings', 'versionId', 'updatedAt']

for src in sys.argv[1:]:
    d = json.load(open(src, encoding='utf-8'))
    w = d.get('workflow', d)
    if 'nodes' not in w:
        sys.exit('Không thấy nodes trong ' + src)
    dich = os.path.join('workflows', w['name'] + '.json')
    with open(dich, 'w', encoding='utf-8') as f:
        json.dump({k: w.get(k) for k in GIU}, f, ensure_ascii=False, indent=2)
    print(src, '->', dich, '(%d node, cập nhật %s)' % (len(w['nodes']), w.get('updatedAt')))
    tach(dich)
ban_do()
