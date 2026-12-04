# M3 – Mô hình đánh giá

Mở /evaluation để tìm SPI hoặc ESG. Mỗi mô hình có trang tổng quan, kết quả, so sánh và phương pháp. SPI có thêm trang tự đánh giá.

## SPI

Thuật toán lấy từ ô 00.2 của notebook đánh giá tiềm năng ngành. Quy tắc đọc và ghép dữ liệu lấy từ ô 00.3. Nhập một bảng dài đã chuẩn hóa hoặc bốn tệp CSV/XLSX REV, GVA, PBT và L. Dữ liệu cùng phạm vi ngành, giá so sánh cùng năm gốc và lao động đã quy đổi đúng đơn vị là điều kiện để diễn giải điểm.

Vercel dùng thư mục dự án frontend. Hàm Python tại /api/spi chạy thuật toán và trả điểm, xếp hạng, thông tin kỳ đánh giá và trạng thái dữ liệu. Trang kết quả giữ kết quả trong phiên mở mô hình và cho tải JSON. Tệp được xử lý trong yêu cầu, không ghi vào cơ sở dữ liệu.

Chạy tại máy với Python 3.12 và Node.js theo cấu hình của dự án. Từ frontend:

```sh
python -m pip install -r requirements.txt
python -m api.spi
```

Mở một cửa sổ lệnh khác tại frontend:

```sh
npm ci
npm run dev
```

## ESG

Bản web hiển thị kết quả nghiên cứu VNM năm 2024 từ outputs/reports/VNM_2024_esg_report.json trong AI-In-Business-main(1).zip. Tệp dành cho web giữ điểm gốc, điểm thang 100, ba trụ cột, 11 nhóm tiêu chí và 113 mục chấm điểm cùng trích dẫn bằng chứng có trong nguồn. Bản hiện tại có một doanh nghiệp, vì vậy mục So sánh hiển thị ba trụ cột của cùng hồ sơ. Nhánh research/esg-engine giữ lõi nghiên cứu và quy tắc chấm ESG.
