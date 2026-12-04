# M5 – Tin tức và cập nhật thị trường

Mở /news để xem bài nổi bật, tin mới từ từng nguồn và danh sách bài viết. Bản tin hiển thị tiêu đề, ngày công bố, ảnh do nguồn cung cấp và liên kết bài gốc. Những bài được chọn lọc có thêm mô tả ngắn của CT5K.

- Bản tin lọc theo từ khóa, chủ đề, lĩnh vực, thời gian và nguồn. M1 có lối vào tin liên quan từ bộ V05.01. Bài có dữ liệu liên quan cũng có lối về M1.
- Chủ đề nổi bật đếm số tin được tổng hợp trong 30 ngày. Người dùng có thể theo dõi chủ đề. Tin mới theo chủ đề hiện trong trang khi mở bản tin hoặc làm mới.
- Phân tích tin hiển thị số bài theo ngày, chủ đề và lĩnh vực trong dữ liệu đang có. Một bài có thể mang nhiều chủ đề. Biểu đồ mô tả độ phủ của nguồn tin CT5K, dùng theo phạm vi quan sát ghi trên biểu đồ.
- Tin đã lưu, bài đã mở và chủ đề theo dõi lưu trên trình duyệt. Tệp ngữ cảnh TXT chứa siêu dữ liệu bài đã chọn để nhập vào Nguồn dữ liệu của M4.

## Nguồn tin

Hàm `/api/news` đọc đồng thời tám kênh RSS công khai, mỗi kênh tối đa 40 bài. Tin được gắn chủ đề và lĩnh vực theo tiêu đề, rồi gộp với bài chọn lọc. Ngày giờ hiển thị theo múi giờ Việt Nam.

| Nguồn | Chuyên mục | Cách cập nhật |
| --- | --- | --- |
| Báo Điện tử Chính phủ | Kinh tế | RSS |
| VnExpress | Kinh doanh | RSS |
| Tuổi Trẻ Online | Kinh doanh | RSS |
| Báo Công Thương | Thị trường | RSS |
| VnEconomy | Thị trường | RSS |
| Dân trí | Kinh doanh | RSS |
| Thanh Niên | Kinh tế | RSS |
| VietNamNet | Kinh doanh | RSS |
| Cục Thống kê | Báo cáo kinh tế – xã hội | Bài chọn lọc |
| Bộ Công Thương | Thông tin điều hành thị trường | Bài chọn lọc |

Ảnh lấy theo đường dẫn HTTPS trong trường ảnh hoặc mô tả của RSS. Một số bài chọn lọc dùng ảnh chia sẻ khai báo trên trang bài gốc. Khi thiếu ảnh hoặc máy chủ từ chối tải, thẻ chuyển sang bố cục chữ. Mỗi nguồn dùng biểu trưng lấy từ trang chính thức. Thẻ bài viết ghi tên nguồn và có liên kết về bài gốc.

Trang hiển thị số kênh RSS nhận được tin trong lần cập nhật, kể cả khi một số kênh gián đoạn. Khi toàn bộ RSS gián đoạn, trang giữ tin đã nhận trong phiên hoặc dùng bản tin lưu ngày 04/12/2026. Việc cập nhật và thông báo diễn ra trong ứng dụng khi mở trang hoặc chọn làm mới.
