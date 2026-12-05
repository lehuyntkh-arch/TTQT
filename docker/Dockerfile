# Image n8n cho TTQT: n8n đúng phiên bản đang chạy + thư viện JS dùng trong Code node
# (đọc .xls/.xlsx, điền mẫu Word, dựng Excel). Dựng bằng GitHub Actions, máy ảo chỉ tải về.
ARG N8N_VERSION=2.46.6
FROM n8nio/n8n:${N8N_VERSION}
USER root
RUN npm install -g xlsx@0.18.5 docxtemplater@3 pizzip@3 exceljs@4 && npm cache clean --force
USER node
