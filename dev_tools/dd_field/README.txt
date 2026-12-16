GLOBAL 7.0 · BỘ HUẤN LUYỆN TÙY CHỌN

Bản vá đã chứa mô hình chạy sẵn. Chỉ mở bộ này khi muốn thử huấn luyện lại.
Giải nén vào thư mục riêng có quyền ghi, tách khỏi OAS. Cần Python 3.10 x64 có py launcher và driver NVIDIA hỗ trợ CUDA 12.4. Đóng game để dành bộ nhớ cho huấn luyện. Chạy Huan-luyen-RTX.bat. Lần đầu cần Internet và vài GB dung lượng cho PyTorch. Script kiểm tra CUDA trước khi bắt đầu. Các lần sau dùng lại môi trường .train.

Mô hình CNN 13 lớp thức thần và một lớp chưa rõ. Đầu vào BGR 64×56. train.npz có 6.014 ô quân từ các trận 90, 85, 88 gói. validation.npz có 1.300 ô của trận 83 gói. Mỗi tệp có tiles, targets, names và coords (số gói, giây, tâm x và y thanh máu theo ảnh 1600×900). Nhãn gán theo cụm ngoại hình nên còn sai số. Ký hiệu ? bao gồm cả hình bị che và các quân chưa hỗ trợ. Không có API, ảnh không rời máy khi huấn luyện.

Kết thúc 24 vòng, xem bốn số lần lượt là số dự đoán khớp nhãn, tổng số dự đoán được hiển thị, số ô có tên tham chiếu và tổng số ô kiểm tra. Huấn luyện trên GPU có thể cho kết quả khác CPU. Huấn luyện lại cùng dữ liệu chưa chắc cải thiện nhận diện. Hãy lưu mô hình cũ trước khi thử thay module/server/dd_field.onnx. Bộ này không tự thay đổi OAS.
