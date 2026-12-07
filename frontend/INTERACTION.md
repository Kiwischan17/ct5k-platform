# Quy chuẩn tương tác CT5K

- Bảng đọc dữ liệu dùng `SelectableTable`: chọn ô, kéo vùng, Shift+click, Ctrl/Cmd+click, Ctrl/Cmd+A, Ctrl/Cmd+C, phím mũi tên, Shift+mũi tên, Ctrl/Cmd+mũi tên, Home/End, Escape; Shift+Space chọn hàng, Ctrl/Cmd+Space chọn cột. Chỉ áp dụng cho bảng đang được lấy tiêu điểm. Chọn tất cả áp dụng cho trang đang hiển thị. Sao chép TSV; ưu tiên data-copy-value khi có giá trị gốc. Không chỉnh sửa dữ liệu nguồn.
- Nút, liên kết, ô nhập, menu và nội dung soạn thảo giữ thao tác riêng. Bảng nhập liệu giữ cơ chế chọn vùng nguồn xuyên trang. Chức năng lọc, sắp xếp và xuất dữ liệu vẫn theo ngữ nghĩa từng module.
- Cửa sổ dùng dialog HTML có sẵn hoặc useModalInteraction cho lớp phủ hiện hữu; Tab tuần hoàn trong lớp phủ, Escape đóng khi được phép, trả tiêu điểm về nơi mở. Escape trong vùng chọn bảng được xử lý tại bảng trước.
- Phản hồi lỗi dùng role=alert, trạng thái đang tải dùng role=status khi phù hợp. Giữ nguyên giao diện và bộ biểu tượng Material Symbols Rounded.
- Bảng đọc dữ liệu hỗ trợ menu chuột phải (hoặc Shift+F10): sao chép, chọn hàng/cột/trang, bỏ vùng chọn, vừa độ rộng cột và đặt lại độ rộng. Kéo mép phải tiêu đề để đổi độ rộng; nhấp đúp mép để tự vừa nội dung trang hiện tại. Độ rộng chỉ thuộc phiên hiển thị hiện tại, không sửa dữ liệu hay lưu cấu hình báo cáo. Không triển khai dán/sửa ô trực tiếp. Không can thiệp thuật toán phân tích. M5 dùng thẻ tin, không áp quy chuẩn bảng lên thẻ.
- Các thao tác bàn phím và khả năng tiếp cận nâng cao là phần mở rộng trải nghiệm, chưa phải cam kết chi tiết trong báo cáo 05/12/2026.

- Bảng Chất lượng theo biến là bảng điều hướng: bấm cả dòng để mở hồ sơ biến; tên biến là nút truy cập bằng bàn phím. Thanh chất lượng và số ngoại lai giữ hành động riêng; không dùng chọn vùng ô trên bảng điều hướng này.

- Nhập CSV/XLSX/Google Sheets: chọn cột độc lập với phạm vi hàng; danh sách checkbox, Ctrl+click tiêu đề, xem trước sau nhập. Popup nhập sử dụng dialog HTML top layer. Nguồn CT5K được chọn cột trước khi nạp thủ công vào DataLab/Tami và khi chuyển từ DataHub. Các luồng tự động truy xuất của AI không mở popup. Dữ liệu nguồn giữ nguyên.

- Tiền xử lý: Xóa cột dùng danh sách tích chọn nhiều cột và xem trước thay đổi. Một lần xác nhận tạo một bước lịch sử; giữ ít nhất một cột, tương thích thao tác cũ. Tìm kiếm trong danh sách không tự thay đổi cột đã chọn; chọn/bỏ chọn kết quả chỉ tác động các cột đang khớp từ khóa.
