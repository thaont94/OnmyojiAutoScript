GLOBAL 7.1 · HUẤN LUYỆN CỤC BỘ

Bản vá có sẵn mô hình, không bắt buộc huấn luyện lại. Khi muốn thử, giải nén bộ CUDA vào thư mục riêng, cài Python 3.10 x64 có py launcher và driver NVIDIA hỗ trợ CUDA 12.4. Đóng game để dành bộ nhớ. Chạy Huan-luyen-RTX.bat. Lần đầu tải các thư viện PyTorch từ Internet. Huấn luyện và nhận diện không dùng API.

DỮ LIỆU
train.npz có 6.014 ô từ ba trận 90, 85, 88 gói. validation.npz có 1.300 ô từ trận 83 gói. Mỗi tập có tiles BGR 64×56, targets, names và coords. Nhãn gán theo cụm ngoại hình còn sai số. Không chia các khung hình liền kề của một trận thành cả train và validation. Bộ kiểm tra này đã dùng từ Global 7.0, cần thêm trận mới để đánh giá độc lập.

THÊM MẪU
1. Trong OAS, bật “Lưu mẫu để huấn luyện”, chơi game và giữ cửa sổ game hiển thị. Mẫu ghi vào data/dd-training trong thư mục OAS.
2. Bấm “Duyệt mẫu”, chọn thư mục đó, xem ô quân cùng ngữ cảnh. Xác nhận một trong 13 tên hoặc chọn chưa rõ. Tên AI chỉ là gợi ý. Bỏ qua các ảnh chưa thể xác minh.
3. Bấm “Xuất nhãn CSV” và lưu dd-reviewed.csv vào thư mục bộ CUDA.
4. Sau lần chạy Huan-luyen-RTX.bat đầu tiên, chạy dòng sau trong Command Prompt tại thư mục bộ CUDA, thay đường dẫn dữ liệu bằng đường dẫn OAS của bạn.
.train\Scripts\python.exe import_samples.py --data "C:\OAS\data\dd-training" --labels dd-reviewed.csv --train train.npz --validation validation.npz --output train-extra.npz
5. Chạy Huan-luyen-RTX.bat. Nếu có train-extra.npz thì script dùng tập này. Tập validation được giữ nguyên. Công cụ từ chối ghi đè train-extra.npz đã có, hãy đổi tên để lưu bản cũ trước khi nhập lại.
6. Đọc bốn số kết quả cuối gồm số dự đoán khớp nhãn, số dự đoán hiển thị, số ô có nhãn tên và tổng ô kiểm tra. File dd_field.onnx được xuất vào thư mục bộ CUDA. Kết quả GPU có thể khác CPU.
7. Lưu mô hình cũ trước khi thay module/server/dd_field.onnx của OAS. Không tự thay mô hình nếu chất lượng kiểm tra giảm.

Công cụ chỉ ghép nhãn đã xác nhận vào tập train, loại trùng chính xác với train và validation. Mẫu mới có nguồn CSV bên cạnh tập xuất. Hãy giữ riêng một phiên chơi mới để kiểm tra hiệu quả trước khi phát hành. Bộ này chưa thêm lớp thức thần mới và không tự tạo nhãn bằng kết quả AI.

MÔ HÌNH
CNN nhỏ 13 lớp tên và lớp chưa rõ. 28 vòng huấn luyện với thay đổi độ sáng, màu sắc và dịch vị trí. GPU dùng CUDA khi huấn luyện. Bản chạy OAS dùng ONNX Runtime DirectML trên Windows, tự về CPU khi tăng tốc không khả dụng.
