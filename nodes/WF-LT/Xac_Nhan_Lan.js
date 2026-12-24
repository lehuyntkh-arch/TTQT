const lan=$input.first().json.lan;
if (!Number.isSafeInteger(lan) || lan<1) throw new Error('Chưa xác định lần xử lý, không dọn.');
const k=$('Kiem_Luu').first().json;
const cfg=$('Doc_Config').all().map(i=>i.json).find(r=>r.key==='DANH_MUC_LUU_TRU_ID');
if (!cfg || !/^[A-Za-z0-9_-]{20,}$/.test(cfg.value) || !k.ok) throw new Error('Thiếu cấu hình danh mục lưu trữ hoặc chưa kiểm xong file.');
return [{json:{ma_luu:k.dossier_id+'#'+lan,dossier_id:k.dossier_id,lan,ten_du_an:$('Lap_File_Luu').first().json.ten_du_an,ngay_luu:new Date().toISOString(),thu_muc:'https://drive.google.com/drive/folders/'+k.folder}}];
