# OnmyojiAutoScript · Tiếng Việt

Giao diện web tiếng Việt nằm trong nhánh **dev** của bản sao [nearaura/OnmyojiAutoScript](https://github.com/nearaura/OnmyojiAutoScript). Bản này giữ giấy phép [GNU GPL v3](LICENSE) và các ghi nhận tác giả trong [README gốc](README.md).

## Mở giao diện trên Windows

Nếu máy đã có môi trường OAS, mở **start-vi.bat** ở thư mục gốc. Khi cửa sổ lệnh báo máy chủ đã sẵn sàng, truy cập [http://127.0.0.1:22267/](http://127.0.0.1:22267/). Giữ cửa sổ lệnh mở trong lúc sử dụng.

Nếu cài mới, dùng Python 3.10 64-bit. Giải nén toàn bộ dự án, mở PowerShell trong thư mục chứa `server.py` rồi chạy

```powershell
py -3.10 -m venv .venv
.\.venv\Scripts\python.exe -m pip install "setuptools<81" -r requirements.txt
.\start-vi.bat
```

Có thể chạy trực tiếp bằng Python đã cài đủ thư viện

```console
python server.py --host 127.0.0.1 --port 22267
```

Giữ địa chỉ `127.0.0.1` để giới hạn truy cập trong máy. API điều khiển kịch bản của dự án gốc không yêu cầu đăng nhập. Nếu cổng đang bận, đổi số sau `--port` và mở địa chỉ tương ứng.

## Dùng bảng điều khiển

1. Chọn cấu hình hiện có hoặc bấm **+** để tạo từ mẫu. Cấu hình đầu tiên mang tên `oas1`.
2. Vào **Thiết lập → Kịch bản** để kiểm tra thiết bị, bản PC hoặc giả lập và lịch nghỉ. Chọn **Thiết lập trò chơi** để đặt chủ đề khớp với trò chơi.
3. Tìm nhiệm vụ bằng tiếng Việt có dấu hoặc không dấu. Mở **Lịch chạy**, bật nhiệm vụ và đặt thời gian. Giờ hiển thị theo máy chủ trò chơi (UTC+8), sớm hơn giờ Việt Nam một tiếng. Ví dụ 09:00 trong OAS là 08:00 tại Việt Nam.
4. Mỗi thay đổi được lưu khi chọn giá trị hoặc rời khỏi ô nhập. Chờ thông báo **Đã lưu thay đổi**. Về **Tổng quan** để xem hàng đợi và nhật ký. Chỉ bấm **Bắt đầu** khi thiết bị và tài khoản đã sẵn sàng.
5. Bấm **Dừng** để dừng kịch bản. Nhấn **Ctrl+C** trong cửa sổ lệnh để tắt máy chủ.

Công cụ [Chú thích ảnh](http://127.0.0.1:22267/tool/annotator) dùng để chỉnh quy tắc nhận dạng. Hãy sao lưu tệp quy tắc trước khi chỉnh.

## Phạm vi Việt hóa

- Bảng điều khiển web tích hợp lấy danh sách nhiệm vụ và tham số trực tiếp từ OAS. Từ điển [vi-VN.json](assets/i18n/vi-VN.json) được cung cấp qua `/home/additional_translate`.
- Giao diện Qt cũ (`gui.py`, Windows, cần PySide6 và FluentUI tương thích) mặc định dùng tiếng Việt ở lần cài mới. Với thiết lập cũ, vào **设置 / Settings → 语言环境 / Locale → Tiếng Việt**. Để biên dịch lại sau khi sửa tệp dịch, dùng `pyside6-lrelease module/config/i18n/vi_VN.xml -qm module/config/i18n/vi_VN.qm`.
- [OASX](https://github.com/nearaura/OASX) là ứng dụng Flutter riêng. Để dùng bản tiếng Việt này, truy cập bảng điều khiển web hoặc dùng Qt. Việc đổi máy chủ không thay đổi ngôn ngữ của tệp OASX đã biên dịch.
- Các khóa cấu hình, giá trị gửi tới trò chơi, tên người chơi, dữ liệu OCR và nhật ký kỹ thuật được giữ theo bản gốc. Hãy nhập tên thức thần và đội hình đúng như trên màn hình trò chơi. Bản dịch không thay đổi máy chủ trò chơi được hỗ trợ.

**Lưu ý khi cập nhật.** Trình cập nhật cũ có thể tải lại nhánh `master` từ nguồn ban đầu và ghi đè phần Việt hóa. Dùng `start-vi.bat` để chạy trực tiếp. Khi cập nhật, kiểm tra kho đích và nhánh `dev`, đồng thời sao lưu thư mục `config` trước.

Việc sử dụng công cụ tự động có thể vi phạm điều khoản của trò chơi và khiến tài khoản bị hạn chế.
