# DataHub: cập nhật WDI

Nguồn: https://data.worldbank.org/ và https://datahelpdesk.worldbank.org/knowledgebase/articles/898581

Danh mục 58 chỉ tiêu đề xuất thuộc các nhóm CSA hiện có. Trình thu thập chỉ lưu số liệu có giá trị được API WDI (source=2) cung cấp cho VNM, từ 2010 đến năm hiện tại; không nội suy hoặc đổi null thành 0. Định nghĩa và tổ chức nguồn gốc được lưu trong metadata. Mã nguồn WDI có tiền tố wdi-, không ghi đè NSO. Mỗi chỉ tiêu là một bộ dữ liệu.

Chạy từ thư mục gốc: `python scripts/refresh_datahub_wdi.py`. Workflow chỉ ghi dữ liệu trên feature/data-update, không tự merge main. Kiểm tra log OK/SKIP và đối chiếu định nghĩa chỉ tiêu trước khi merge. Các chỉ tiêu có thể trống, bị ngừng hoặc hiệu chỉnh.

NSO PX-Web là bước riêng; không coi danh mục WDI là dữ liệu NSO. Chưa triển khai tải bảng PX-Web hàng loạt vì cần xác minh cấu trúc API, kích thước và chiều dữ liệu từng bảng.
