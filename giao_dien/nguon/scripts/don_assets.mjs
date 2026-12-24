import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(__dirname, '..', '..', 'web', 'assets');

// Chỉ xóa riêng thư mục assets/ hash cũ; tuyệt đối giữ nguyên web/sinh/, may.js, tho.js, bieu_tuong.svg, ung_dung.webmanifest
fs.rmSync(assetsDir, { recursive: true, force: true });
