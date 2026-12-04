# M3 – Kết quả nghiên cứu (giai đoạn 1)

- /evaluation/spi: dashboard 18 ngành, xếp hạng, lọc, hồ sơ, radar so sánh, chỉ tiêu gốc và dự báo doanh thu hồi cứu 2025. Không cần Python để xem kết quả. Kết quả lấy các cột hiển thị từ spi_results.json trong ct5k_spi_results_rerun.zip, bản tái lập notebook và 4 tệp dữ liệu nhóm. Chưa đối chiếu với tệp xuất cũ. CSV/JSON là bản trích, không phải toàn bộ đầu ra. Không có chuỗi SPI lịch sử trong đầu ra được dùng.
- /evaluation/esg: Import là giao diện chọn PDF tại thiết bị, không tải lên máy chủ, không chấm điểm. Export là hồ sơ VNM 2024, điểm chọn lọc, bản trích khuyến nghị, phương pháp. Chi tiết từng nhóm chỉ hiển thị khi mở. Tệp tải là bản trích, không phải báo cáo gốc đầy đủ.
- M3 chưa mở rộng thư viện mô hình. Mã API SPI và màn hình tự đánh giá trước đây được giữ trong repository, không nối vào dashboard hiện tại. Nhánh research/esg-engine không thay đổi.
- Chạy frontend từ thư mục frontend: npm.cmd install; npm.cmd run dev. Không cần chạy API cho hai dashboard.
