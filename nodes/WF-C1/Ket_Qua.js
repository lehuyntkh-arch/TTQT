// Kết quả WF-C (dòng Run_Log đã ghi: file phụ lục trong Ket_Qua). Bước sau của luồng xuất 3 bước: SW-KT (AI rà soát) nối vào đây.
const did = $('Form_Ma_Ho_So').first().json.dossier_id;
const r = $input.all().map(function (i) { return i.json; });
return [{ json: { dossier_id: did, xong: true, ghi_chu: r.map(function (x) { return x.ghi_chu || ''; }).filter(Boolean).join(' | ') } }];
