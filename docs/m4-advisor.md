# M4 – Trợ lý dữ liệu AI

Mở /ai-assistant. Không gian làm việc có ba vùng Nguồn dữ liệu, Hội thoại và Studio. Trên màn hình hẹp, dùng thanh chuyển vùng.

## Dùng thử

1. Chọn bộ V05.01 từ Kho dữ liệu. Từ M1, nút Hỏi trợ lý AI chuyển theo bộ lọc đang áp dụng.
2. Hỏi “Số doanh nghiệp thành lập mới năm 2025 tăng bao nhiêu so với 2024?”. Kết quả có hai quan sát nguồn, kỳ, chênh lệch, tỷ lệ và địa chỉ ô V05.01.
3. Dùng Data Advisor trong Studio để tra cứu, đối chiếu, xem xu hướng hoặc thống kê mô tả. Dữ liệu mới có thể nhập từ CSV hoặc trang tính có dữ liệu đầu tiên của XLSX. Tài liệu PDF có lớp văn bản, DOCX, TXT và MD hỗ trợ xem trước và truy xuất trích đoạn. Tệp được xử lý trong trình duyệt. Câu hỏi và kết quả tồn tại trong phiên đang mở.
4. Dùng AI Report để chuyển kết quả sang bản thảo báo cáo. Có thể sửa tiêu đề và nội dung, rồi tải Word hoặc in và lưu PDF. Bản xuất giữ bảng số liệu hoặc trích đoạn và nguồn tham chiếu.

## Cấu hình Gemini

Thêm GEMINI_API_KEY ở môi trường máy chủ Vercel, hoặc trong frontend/.env.local khi chạy npm run dev từ frontend. GEMINI_MODEL là biến tùy chọn. Bản web chỉ gửi câu hỏi và bằng chứng đang dùng khi người dùng bật Dùng Gemini. Gemini bổ sung diễn giải định tính, còn CT5K tính số và gắn nguồn từ bảng hoặc tài liệu. Khóa Gemini nằm ở lớp máy chủ.

Khi chưa có khóa, trang vẫn dùng được với phép tính, truy xuất văn bản và bản thảo báo cáo theo mẫu. Ở phiên bản này, các phép tính dùng một nguồn bảng đang được chọn làm nguồn chính. Với nhiều tài liệu đã chọn, tìm trích đoạn từ các tài liệu đó. Các bảng có nhiều dòng cùng kỳ cần xác định một nhóm trước khi tính. Nhận định nguyên nhân hoặc dự báo cần thêm dữ liệu và phương pháp phù hợp.
