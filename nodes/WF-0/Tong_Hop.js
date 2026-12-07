const vaoTat = $('Gom_File').all();
const vao = vaoTat.filter(function (i) { return i.json && i.json.file_id; });
const kv = $('Kiem_Vong').first().json || {};
const lichSu = kv.lich_su || [];
const laLoi = function (t) { return t === 'loi_gemini' || t === 'loi_sw' || t === 'loi'; };
const loi = (kv.con_lai || []).map(function (f) { return (f.duong_dan || f.ten_file) + ' (' + String(f.ly_do || '').slice(0, 150) + ')'; });
const vongTxt = lichSu.map(function (v) { return 'vong ' + v.vong + ': gui ' + v.gui + ' file, loi ' + v.loi; }).join('; ');
const f0 = (vaoTat[0] && vaoTat[0].json) || {};
const bo = f0._bo_qua || [];
const lon = f0._file_lon || [];
const canh = f0._canh_quet || [];
const did = $('Gop_Config').first().json.dossier_id;
let them = [], themKq = [];
try { them = $('Loc_Doc_Them').all(); themKq = $('Kiem_Them').all(); } catch (e) { them = []; themKq = []; }
themKq.forEach(function (i) { const j = i.json || {}; if (laLoi(j.trang_thai)) { loi.push((j.duong_dan || j.ten_file || '?') + ': ' + String(j.ghi_chu || '').slice(0, 150)); } });
const lonThat = lon.filter(function (x) { return x.lon; }).length;
const daLam = f0._da_lam || [];
let nt = {};
try { nt = $('Goi_SW_NT').first().json || {}; } catch (e) { nt = {}; }
const ntTxt = nt.error ? ' SW-NT (tim bien ban nghiem thu KLHT) LOI: ' + String(nt.error.message || nt.error).slice(0, 200) + '.' : (nt.ghi_chu ? ' SW-NT: ' + String(nt.ghi_chu).slice(0, 1500) + '.' : '');
const ra = [{ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-0_Chay_Tron_Goi', node: 'Goi_SW_File', dossier_id: did, trang_thai: (loi.length || canh.length) ? 'co_loi' : 'xong', token_vao: 0, token_ra: 0,
  ghi_chu: 'Quet ' + (f0._so_cap || '?') + ' cap thu muc, ' + (f0._tong_file || '?') + ' file' + (daLam.length ? ' (' + daLam.length + ' file da xu ly o lan chay truoc, khong lam lai)' : '') + '. Boc tach ' + (vao.length + them.length) + ' file (' + vao.length + ' truc tiep, lan luot tung file; ' + them.length + ' sau khi xem trang dau). ' + vongTxt + (loi.length ? '. CHUA BOC TACH DUOC ' + loi.length + ' file sau ' + lichSu.length + ' vong - chay lai WF-0 cung ma ho so: ' + loi.join('; ') : '. Tat ca file deu boc tach duoc') +
   '; xem trang dau truoc ' + lon.length + ' file (' + lonThat + ' file > 40 MB, ' + (lon.length - lonThat) + ' file ten thuoc nhom bo qua)' + (lon.length ? ': ' + lon.map(function (x) { return x.duong_dan; }).join('; ') : '') + '; trong do boc tach them ' + them.length + ' file vi trang dau cho thay can doc' + (them.length ? ' (' + them.map(function (x) { return x.json.duong_dan; }).join('; ') + ')' : '') + '; con lai ghi Review_Flags loai_co FILE_LON' +
   '; bo qua ' + bo.length + (bo.length ? ' (' + bo.join('; ') + ')' : '') + '.' + (canh.length ? ' Canh bao quet thu muc: ' + canh.join('; ') + '.' : '') + ntTxt +
   ' Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam duoc tong hop tu dong (xem dong Tong_Hop_Thong_Tin). Buoc tiep: xem Review_Flags, chay WF-B roi WF-C.' } }];
// Google Sheets giới hạn 50.000 ký tự mỗi ô: cắt ghi_chu (danh sách file dài) còn 45.000 ký tự
const gc = String(ra[0].json.ghi_chu || '');
if (gc.length > 45000) { ra[0].json.ghi_chu = gc.slice(0, 45000) + ' ...[cat bot ' + (gc.length - 45000) + ' ky tu]'; }
return ra;
