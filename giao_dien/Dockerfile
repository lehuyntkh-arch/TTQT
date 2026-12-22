# Image giao diện TTQT. Dựng ngay trên máy cài (bộ cài gọi docker compose build), ngữ cảnh là gốc kho.
# Bản nháp phụ lục chạy đúng mã node của kho ở phiên bản đang cài, nên không tách image khỏi nodes/.
FROM node:22-alpine AS dung
WORKDIR /kho/giao_dien
COPY giao_dien/package.json giao_dien/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY nodes/WF-B /kho/nodes/WF-B
COPY nodes/WF-C /kho/nodes/WF-C
COPY giao_dien/ ./
RUN node dung.js

FROM node:22-alpine
WORKDIR /app
COPY --from=dung /kho/giao_dien/web web
COPY giao_dien/may_chu may_chu
COPY giao_dien/mau mau
COPY giao_dien/package.json ./
COPY nodes/WF-C/Doc_Thong_Tin_Du_An.js nodes/WF-C/Chon_Mau.js nodes/WF-C/
COPY workflows/WF-W_Giao_Dien.json workflows/
RUN mkdir -p /du_lieu && chown node:node /du_lieu
USER node
ENV NODE_ENV=production TTQT_DU_LIEU=/du_lieu PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node","-e","fetch('http://127.0.0.1:8080/suc-khoe').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "may_chu/may_chu.js"]
