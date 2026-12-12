<div align="center">

# OnmyojiAutoScript

**Tự động hóa nhiệm vụ trong Âm Dương Sư (Onmyoji)**

Windows · Python 3.10 (64 bit) · [Giấy phép GNU GPL v3](LICENSE)

**[Tải bản tiếng Việt (.zip)](https://github.com/thaont94/OnmyojiAutoScript/archive/refs/heads/dev.zip)** · **[Hướng dẫn cài đặt](README.vi.md)** · [Mã nguồn gốc](https://github.com/nearaura/OnmyojiAutoScript)

</div>

OnmyojiAutoScript (OAS) giúp bạn lên lịch cho các nhiệm vụ lặp lại trong game. Trên bảng điều khiển tiếng Việt, bạn có thể chọn nhiệm vụ, đặt giờ chạy và theo dõi tiến độ của từng cấu hình.

## Cài đặt và mở bảng điều khiển

Nếu máy đã có môi trường OAS, hãy mở [`start-vi.bat`](start-vi.bat) trong thư mục dự án rồi chuyển đến bước 3.

1. Cài Python 3.10 bản 64 bit trên Windows. Tải và giải nén [mã nguồn nhánh `dev`](https://github.com/thaont94/OnmyojiAutoScript/archive/refs/heads/dev.zip).
2. Mở PowerShell trong thư mục chứa `server.py` rồi lần lượt chạy các lệnh sau.

   ```powershell
   py -3.10 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install "setuptools<81" -r requirements.txt
   .\start-vi.bat
   ```

3. Khi máy chủ sẵn sàng, mở [http://127.0.0.1:22267/](http://127.0.0.1:22267/) trên cùng máy. Giữ cửa sổ lệnh mở trong lúc sử dụng.
4. Vào **Thiết lập → Kịch bản** để chọn thiết bị. Trong **Thiết lập trò chơi**, chọn chủ đề khớp với giao diện trong game.
5. Tìm nhiệm vụ, mở **Lịch chạy**, bật nhiệm vụ và đặt giờ. Về **Tổng quan** rồi bấm **Bắt đầu**. Bấm **Dừng** khi muốn ngừng chạy.

> **Giờ máy chủ (UTC+8) sớm hơn giờ Việt Nam một tiếng.** Để chạy lúc 08:00 ở Việt Nam, hãy đặt lịch lúc 09:00 trong OAS.

Những lần sau, bạn chỉ cần mở `start-vi.bat` rồi truy cập lại bảng điều khiển. Hãy giữ địa chỉ `127.0.0.1` vì API điều khiển của OAS không yêu cầu đăng nhập.

Xem [hướng dẫn tiếng Việt](README.vi.md) để biết cách tạo cấu hình, đổi ngôn ngữ giao diện Qt và cập nhật mà vẫn giữ bản Việt hóa. [OASX](https://github.com/nearaura/OASX) là ứng dụng riêng và chưa được Việt hóa trong dự án này.

## Trợ lý Demon Duel

Thẻ [Mùa 4](http://127.0.0.1:22267/tool/demon-duel#mua-4) tích hợp DD Master Knowledge Base V1.2. Xem 10 đội hình C01–C10, 19 sơ đồ gốc và hai bàn bổ sung của C02. Chọn tài nguyên để so sánh hướng chơi hoặc tra cứu cách chuyển bài, nâng sao, xếp cờ, ngự hồn và 107 thuật ngữ Việt, Global, Trung.

Mở **Demon Duel → [Trực tiếp](http://127.0.0.1:22267/tool/demon-duel#truc-tiep)** trong Chrome hoặc Edge. Giữ **Tự chọn · Mùa 4**, bấm **Đọc cửa sổ game** và chọn cửa sổ Onmyoji hoặc giả lập. Trợ lý tự đọc chữ và số trên màn hình để gợi ý nước đi mà không cần nhập từng lượt. Bấm **Cửa sổ nổi** để xem gợi ý khi chơi nếu trình duyệt hỗ trợ.

Tính năng đang thử nghiệm. OAS xử lý ảnh ngay trên máy của bạn. Quân chỉ hiện hình và Ấn chỉ hiện biểu tượng có thể bị bỏ sót. Bạn tự mua quân và điều khiển trận đấu.

Thẻ **8 Phân Liệt** có sẵn chiến thuật C02 mùa 4 theo DD V1.1 và hai bàn cờ tái dựng từ vòng 28 và 31. Thẻ **Bảng riêng** cho phép nhập thêm các đội hình khác từ ChatGPT.

**Trích ảnh từ video MP4 trên máy tính.** Mở [DD-Extractor.html](module/server/web/ui/dd/DD-Extractor.html) trên GitHub, bấm **Download raw file** rồi mở tệp đã tải bằng Chrome hoặc Edge. Công cụ chạy độc lập, cho phép chỉnh 11 vùng cắt, lọc ảnh gần trùng và chia ZIP. Nếu đã cập nhật dự án, bạn có thể chạy `trich-anh.bat`. Xem [hướng dẫn trích ảnh](README.vi.md#trich-anh-dd).

[Hướng dẫn dùng trợ lý Demon Duel](README.vi.md#demon-duel)

## Tính năng

| Nhóm nhiệm vụ | Hoạt động tiêu biểu |
| --- | --- |
| Hằng ngày | Phong Ấn Truy Nã, chăm sóc thú cưng, điểm danh, Yêu Quái Vàng, Niên Thú, Hoa Hợp Chiến, Quỷ Vương Khu Vực, Phùng Ma Chi Thời và dọn ngự hồn |
| Hằng tuần | Chân Bát Xà, đua tốc độ Bí văn, mua vật phẩm ở Cửa hàng thần bí và Đấu kỹ |
| Hội và kết giới | Đặt thẻ kết giới, gửi nuôi thức thần, phá kết giới cá nhân và hội, Săn bắt, Nhiệm vụ tập thể và Đạo Quán |
| Phó bản ngự hồn | Bát Xà Orochi, Nghiệp Nguyên Hỏa, Nhật Luân Thành, Vĩnh Sinh Chi Hải và Lục Đạo Chi Môn |
| Tích lũy tài nguyên | Thám hiểm, Khế Linh Chi Cảnh, Ngự Linh, Thức tỉnh, Thạch Cự và Bách Quỷ Dạ Hành |
| Sự kiện giới hạn | Leo tháp, Siêu Quỷ Vương, Dự đoán đối chiến, Diễu hành xe hoa và Đố vui |

### Cách OAS xử lý nhiệm vụ

- **Lập lịch.** OAS tự chuyển sang nhiệm vụ tiếp theo khi đến giờ. Bạn có thể xem nhiệm vụ đang chạy, hàng đợi và nhật ký trong mục **Tổng quan**.
- **Tìm kiếm bằng tiếng Việt.** Gõ `ngu hon` hoặc `ngự hồn` vào ô **Tìm nhiệm vụ** để tìm các mục liên quan.
- **Tùy chỉnh giao diện trò chơi.** OAS hỗ trợ nhiều kiểu sân vườn và chủ đề. Chọn đúng kiểu đang dùng để OAS nhận diện các nút trên màn hình.
- **Bách Quỷ Dạ Hành.** OAS dùng mô hình nhận diện hình ảnh để xác định vị trí thức thần và ném đậu. Xem [hướng dẫn Bách Quỷ Dạ Hành](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/user-manual/hyakkiyakou.mdx) bằng tiếng Trung.

## Mã nguồn và tài liệu

Bản tiếng Việt được phát triển trên nhánh [`dev` của thaont94/OnmyojiAutoScript](https://github.com/thaont94/OnmyojiAutoScript/tree/dev), dựa trên [nearaura/OnmyojiAutoScript](https://github.com/nearaura/OnmyojiAutoScript). Phần Việt hóa áp dụng cho bảng điều khiển web, công cụ chú thích ảnh và giao diện Qt. Tên trong game, dữ liệu nhận dạng ký tự và nhật ký kỹ thuật có thể vẫn hiển thị theo ngôn ngữ gốc.

Theo [thông báo của nhóm phát triển gốc](https://github.com/thaont94/OnmyojiAutoScript/blob/349ab8238ae55dbf0f32af2ad42b3c040b876f03/README.md), ngày 08/11/2026, tài khoản GitHub của `runhey` bị khóa. Trong thời gian chờ giải quyết khiếu nại, nhóm chuyển sang dùng kho dự phòng của `nearaura`. Thông báo cũng dẫn đến các bản sao trên [GitCode](https://gitcode.com/OnmyojiAutoScript/OnmyojiAutoScript) và [Gitee](https://gitee.com/runheng/OnmyojiAutoScript).

### Tài liệu của dự án gốc

Các tài liệu dưới đây dùng tiếng Trung. Khi cài bản Việt hóa, hãy làm theo [hướng dẫn tiếng Việt](README.vi.md).

- [Hướng dẫn bắt đầu](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/user-manual/getting-started.mdx) và [cài đặt bản gốc](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/user-manual/installation.mdx)
- [Câu hỏi thường gặp](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/user-manual/frequently-asked-questions.mdx) và [cách đặt câu hỏi khi cần hỗ trợ](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/user-manual/scientific-question.mdx)
- [Tài liệu dành cho lập trình viên](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/development/preamble.mdx) và [hướng dẫn gửi thay đổi](https://github.com/nearaura/oas-website/blob/tina/src/content/docs/development/pull-request.mdx). Một số nội dung có thể đã cũ, hãy đối chiếu với mã nguồn hiện tại.

## Nền tảng kỹ thuật và dự án liên quan

OAS kế thừa kiến trúc của [AzurLaneAutoScript (Alas)](https://github.com/LmeSzinc/AzurLaneAutoScript) dành cho Azur Lane và tham khảo kinh nghiệm phát triển [StarRailCopilot (SRC)](https://github.com/LmeSzinc/StarRailCopilot) dành cho Honkai: Star Rail.

- **Kiến trúc.** OAS tách giao diện khỏi phần xử lý nhiệm vụ để dễ bảo trì, mở rộng và tái sử dụng mã. Ứng dụng [OASX](https://github.com/nearaura/OASX) dùng Flutter để kết nối với máy chủ OAS.
- **Nhận dạng ký tự.** Thư viện [ppocr-onnx](https://github.com/triwinds/ppocr-onnx) kết hợp PaddleOCR và ONNX Runtime để đọc chữ trên màn hình.
- **Tài nguyên và cấu hình.** OAS quản lý tập trung hình ảnh, văn bản và vị trí cần nhấn. [Pydantic](https://github.com/pydantic/pydantic) kiểm tra dữ liệu cấu hình của người dùng.
- **Thao tác vuốt.** Thư viện [gurs](https://github.com/2833844911/gurs) mô phỏng đường vuốt bằng đường cong Bézier.
- **Tài liệu.** Kho [OAS Website](https://github.com/nearaura/oas-website) chứa mã nguồn trang hướng dẫn của dự án.

### Các dự án tự động hóa trò chơi khác

- [NIKKEAutoScript](https://github.com/megumiss/NIKKEAutoScript) cho Goddess of Victory: NIKKE
- [ArisuAutoSweeper](https://github.com/TheFunny/ArisuAutoSweeper) cho Blue Archive
- [MAA](https://github.com/MaaAssistantArknights/MaaAssistantArknights) cho Arknights
- [FGO-py](https://github.com/hgjazhgj/FGO-py) cho Fate/Grand Order

## Đóng góp và liên hệ

Bạn có thể [đề xuất thay đổi cho bản tiếng Việt](https://github.com/thaont94/OnmyojiAutoScript/pulls). Khi góp ý về bản dịch, hãy ghi rõ tên màn hình, cụm từ hiện tại và cách dịch đề xuất. Các nhãn và mô tả nhiệm vụ nằm trong [vi-VN.json](assets/i18n/vi-VN.json).

Nhóm phát triển gốc hoan nghênh các đóng góp mã nguồn. Bạn có thể tìm công việc cần hỗ trợ qua nhãn [`help wanted`](https://github.com/nearaura/OnmyojiAutoScript/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22).

<details>
<summary>Nhóm QQ và điều kiện tham gia của dự án gốc</summary>

Nhóm phát triển gốc đề nghị người dùng hạn chế quảng bá OAS trên mạng để bảo vệ cộng đồng và các thành viên phát triển.

- **Nhóm trao đổi 1** — `465946275`
- **Nhóm trao đổi 2** — `1076565458`
- **Nhóm phát triển** — `207613181`, dành cho người muốn tham gia viết mã.

Theo quy định của nhóm trao đổi, tài khoản QQ phải trên cấp 32 và đã đăng ký hơn một năm. Bạn cần có tài khoản GitHub đã đăng ký hơn sáu tháng và dùng tài khoản đó để đánh dấu sao cho dự án gốc. Bạn có thể bỏ đánh dấu sau khi vào nhóm.

Khi xác minh, hãy nhập tên đăng nhập GitHub (`username`). Bot QQ sẽ dùng thông tin này để xét duyệt. Tên hiển thị trên hồ sơ có thể khác tên đăng nhập.

</details>

## Giấy phép và lưu ý khi sử dụng

OAS là phần mềm nguồn mở miễn phí, phát hành theo [Giấy phép Công cộng GNU phiên bản 3](LICENSE) để phục vụ học tập và trao đổi. Nếu đã trả tiền để mua OAS, bạn nên yêu cầu bên bán hoàn tiền.

**Việc dùng công cụ tự động có thể vi phạm điều khoản của trò chơi và khiến tài khoản bị hạn chế.** Bạn tự chịu trách nhiệm khi sử dụng. Nhóm phát triển gốc giữ quyền giải thích các tuyên bố của dự án và không chịu trách nhiệm về các vấn đề phát sinh trong quá trình sử dụng.

## Lời cảm ơn

Cảm ơn [những người đóng góp mã nguồn](https://github.com/nearaura/OnmyojiAutoScript/graphs/contributors), các bạn tham gia kiểm thử và [những người biên soạn tài liệu](https://github.com/nearaura/oas-website/graphs/contributors) đã cùng phát triển OAS.
