// Không dùng lại vị trí dòng hoặc ý kiến đã thay đổi trong khi chờ quota.
const job = $('Chon_File').last().json;
const same = row=>String(row.dossier_id || '').trim()===job.dossier_id;
const findings = $('Doc_Findings_Sau_Cho_Text').all().map(i=>i.json).filter(r=>same(r) && r.finding_id===job.finding_id);
const f = findings[0];
const goc = $('Doc_Findings').all().map(i=>i.json).find(r=>same(r) && r.finding_id===job.finding_id);
const snap = r=>r && JSON.stringify([r.status,r.y_kien_cv,r.ai_da_ra,r.ai_luc,r.message,r.amount_vnd]);
const raw = items=>JSON.stringify(items.map(i=>i.json).filter(same));
if (!goc || findings.length!==1 || snap(f)!==snap(goc) || raw($input.all())!==raw($('Doc_Raw').all())) {
  throw new Error('WF-R: dữ liệu thay đổi trong lúc chờ Gemini. Dừng trước khi ghi, cần rà lại ý kiến.');
}
return [$('Cho_Free_Text').last()];
