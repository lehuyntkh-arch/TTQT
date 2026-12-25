const expected=$('Xac_Nhan_Lan').first().json;
const rows=$input.all();
if (rows.length!==1 || Object.keys(expected).some(k=>String(rows[0].json[k])!==String(expected[k]))) throw new Error('Danh mục lưu trữ chưa khớp. Không xóa gì.');
return rows;
