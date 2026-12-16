// Một dòng Run_Log cho lần rà soát: số dòng đã rà, lỗi, token
let n = 0, ok = 0, tin = 0, tout = 0, tpv = 0, tpr = 0; const loi = [];
for (let r = 0; r < 50; r++) {
  let it = []; try { it = $('Doc_Tra_Loi').all(0, r); } catch (e) { break; }
  if (!it || !it.length) { break; }
  it.forEach(function (i) { n++; if (i.json._ok) { ok++; } else { loi.push(i.json.finding_id); } tin += Number(i.json._tok_in) || 0; tout += Number(i.json._tok_out) || 0; if (i.json._tra_phi) { tpv += Number(i.json._tok_in) || 0; tpr += Number(i.json._tok_out) || 0; } });
}
const g = $('Gom_Ngu_Canh').first().json;
const ghi = 'Ra soat y kien chuyen vien: ' + ok + '/' + n + ' dong thanh cong' + (loi.length ? '; loi: ' + loi.join(', ') : '') + (g.con_lai ? '; con ' + g.con_lai + ' dong chua ra (toi da 10 dong/lan), chay lai WF-R' : '') + '; khoa tra phi vao ' + tpv + ', ra ' + tpr + ' token (con lai khoa mien phi).';
return [{ json: { thoi_diem: new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19), workflow: 'WF-R_Ra_Soat_Y_Kien', node: 'Tong_Ket', dossier_id: g.dossier_id, trang_thai: loi.length ? 'can_xem' : 'xong', token_vao: tin, token_ra: tout, ghi_chu: ghi } }];
