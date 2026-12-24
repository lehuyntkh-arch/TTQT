// Đọc lại sau 429. Giữ nguyên gói đã bóc, không đi lại qua Gemini.
const source = $('Chuan_Hoa').all().map(i=>i.json).filter(r=>r._dich==='manifest');
if (!source.length) throw new Error('Không tìm được dữ liệu gốc để đối soát');
const previous = $input.all().map(i=>i.json).filter(r=>r.dossier_id);
const norm = v=>String(v ?? '').trim();
const exact = source[0]._dich==='exact';
const cols = exact ? ['package_id','store_type','chunk_total','checksum','source_file'] :
  ['package_id','tier','doc_group','doc_no','doc_date','title','headline_amount_vnd','risk_hint','source_file'];
const missing = [];
for (const row of source) {
  if (!row.ref_id || !row.dossier_id) throw new Error('Thiếu mã hồ sơ hoặc mã tài liệu');
  const found = previous.filter(r=>norm(r.dossier_id)===norm(row.dossier_id) && norm(r.ref_id)===norm(row.ref_id)
      && (!exact || norm(r.chunk_no)===norm(row.chunk_no)));
  if (!found.length) { missing.push({json:row}); continue; }
  if (found.length!==1 || cols.some(k=>norm(found[0][k])!==norm(row[k]))
      || (exact && found[0].payload_json!==row.payload_json)) {
    throw new Error('Đối soát phát hiện trùng hoặc mâu thuẫn ở '+row.ref_id+'. Dừng ghi bù.');
  }
}
return missing;
