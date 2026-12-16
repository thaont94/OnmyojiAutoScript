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

## Demon Duel

Sau khi khởi động OAS, mở **Demon Duel** ở thanh bên hoặc truy cập [trợ lý trên máy của bạn](http://127.0.0.1:22267/tool/demon-duel). Hai thẻ **8 Phân Liệt** và **Bảng riêng** lưu dữ liệu độc lập trong trình duyệt.

### Chọn đội hình mùa 4

Thẻ [Mùa 4](http://127.0.0.1:22267/tool/demon-duel#mua-4) mở mặc định. Chọn số Ấn, cấp và các tài nguyên đang có để thử các hướng chơi. Bấm tên đội để xem cả phương án còn thiếu điều kiện. Dùng **Quay lại gợi ý** để bỏ lựa chọn đó. Các lựa chọn thử này không được đưa vào phiên đọc màn hình.

| Mã | Hướng chơi | Khi nào nên cân nhắc |
| --- | --- | --- |
| C01 | Quý Hắc Hồ | Không cần Ấn đặc thù. Giữ cấp 7 nếu thiếu Hỏa Linh. |
| C02 | 8 Phân Liệt | Hai Ấn Phân Liệt. Ưu tiên Quý 2★ trước khi tăng cấp. |
| C03 | Lục Đạo Tiên Nhân | Có Lục Đạo Chu Ấn. Chuyển dần từ C01. |
| C04 | Cô Hoạch Điểu | Có chuyên vũ chim hoặc Truy Kích Chu Ấn. |
| C05 | Hải Điểu | Cần cả chuyên vũ chim và Ấn Hải Quốc. Thiếu Ấn thì cân nhắc C04. |
| C06 | Kim Ngư Cơ chuyên vũ | Có chuyên vũ cá. Đổi giữa Hàn Dị và Hỏa Dị theo quân và nguồn Quỷ Hỏa. |
| C07 | Thất Giác Sơn | Nhận Chu Ấn ngay lần chọn đầu. Ưu tiên Nhất Mục Liên 3★. |
| C08 | 6 Đoạn Nhận | Một Ấn Đoạn Nhận cho Hắc Đồng Tử. |
| C09 | 8 Đoạn Nhận | Hai Ấn Đoạn Nhận. Giữ A Tu La 1★ để hiến tế. |
| C10 | Hoang Xuyên | Nên có Ấn Hoang Xuyên. Cân nhắc chi phí nâng nhiều quân ở cấp 8. |

Chọn biến thể phía trên bàn cờ để xem 12 ô. Ô xanh chỉ chủ lực trong sơ đồ mẫu. Hai hàng được đọc từ trái sang phải, thứ tự hành động có thể khác thứ tự ô. Mở **Nâng sao và phân bổ ngự hồn** hoặc **Vận hành, cơ chế và đối đầu** ngay dưới sơ đồ. C10 chưa có bảng ngự hồn cố định.

**Tra cứu kiến thức** hỗ trợ tìm không dấu, tên Global, tiếng Trung và mã đội. Phần này có 20 mục hướng dẫn và nghiên cứu, 107 thuật ngữ, 40 đề xuất kiểm nghiệm, 53 mốc video, 42 ghi nhận và 18 câu hỏi bổ sung về C02. Xem mục 03 về kinh tế, 15–16 về chỉ số và giả định, 17 về ngự hồn và 18 về đối đầu. Hạng sức mạnh giả định đội đã hoàn thiện. Các mô hình, giả thuyết và câu hỏi mở không phải kết quả đo tỷ lệ thắng.

Dữ liệu lấy từ **DD Master Knowledge Base V1.2 – Full S4** của FakeChampion’s Project (12/12/2026) và bản [DD Tactics](https://github.com/thaont94/dd-tactics) trùng mã tệp `9be5d866e4b13e12b3173acae890c815c20cc5ea` ghi ở trang 3. Có 19 biến thể gốc cùng hai bàn tái dựng ở vòng 28 và 31. Frost và Mt. Oe mới có ghi chú đối đầu. Bản này chưa có đủ dữ liệu để dựng đội cho hai hướng đó.

### Tư vấn trực tiếp bằng cách đọc màn hình

1. Sau khi cập nhật dự án, khởi động lại OAS bằng `start-vi.bat`. Mở [Demon Duel → Trực tiếp](http://127.0.0.1:22267/tool/demon-duel#truc-tiep) trong Chrome hoặc Edge trên cùng máy tính. Bạn cũng có thể bấm **Đọc màn hình** ở thẻ **8 Phân Liệt**.
2. Giữ **Tự chọn · Mùa 4** để trợ lý so sánh 10 đội. Bạn cũng có thể chọn một mã C01–C10, **8 Phân Liệt · chuyên sâu** hoặc **Bảng riêng** trước khi chia sẻ.
3. Bấm **Đọc cửa sổ game**. Trong hộp thoại của trình duyệt, chọn riêng cửa sổ Onmyoji hoặc giả lập rồi cho phép chia sẻ. Trình duyệt yêu cầu chọn lại nguồn hình mỗi khi bắt đầu phiên mới.
4. Giữ cửa sổ game nằm ngang và không thu nhỏ xuống thanh tác vụ. Trợ lý tự cập nhật gợi ý, danh sách quân và chỉ số. Bạn không cần nhập trạng thái trận. Bật **Đánh dấu vùng đã đọc** để kiểm tra chữ được nhận ra. Nếu có nút **Cửa sổ nổi**, bấm để xem gợi ý bên cạnh game.
5. Bấm **Dừng đọc**, ngừng chia sẻ trong trình duyệt hoặc chuyển sang thẻ trợ lý khác để kết thúc. Muốn thử với trận đã quay, chọn **Mở ảnh hoặc video**. Ảnh tĩnh chỉ được đọc một lần.

**Cách đọc kết quả.** OAS dùng OCR để nhận dạng chữ và số, thường thử đọc khoảng một lần mỗi giây tùy cấu hình máy. Khi xem trực tiếp hoặc phát video, một giá trị phải xuất hiện trong hai lần đọc liên tiếp mới được hiển thị. Dấu **—** nghĩa là chưa rõ. Số Ấn và mốc liên kết Phân Liệt được tính riêng. Với các đội hình có sẵn, trợ lý ưu tiên giữ máu khi HP còn tối đa 20 hoặc trong 12 giây sau khi phát hiện HP giảm ít nhất 10 điểm. Đây là ngưỡng thử nghiệm.

**Vì sao gợi ý đổi đội?** Trợ lý ưu tiên điều kiện đã đọc, so sánh chủ lực, số quân khớp và quân trong cửa hàng. Khi có đủ tài nguyên, C05 được ưu tiên hơn C04 và C09 hơn C08. Nếu chỉ thấy tên hệ hoặc vài quân, dòng **Kiểm tra** nhắc bạn đối chiếu điều kiện trước khi theo bài. Các nhãn đang hiển thị có thể là phần thưởng chưa chọn. Khi một nhãn biến mất, trợ lý không tự giữ lại tài nguyên từ ảnh cũ. Mở **Bàn tham khảo** để xem sơ đồ và ngự hồn ngay trong thẻ Trực tiếp.

**Global 7.1 beta · AI cục bộ trên sân.** Khi đã cài bản vá Windows, chạy `Mo-Global-7.bat`. Giữ game ở chế độ 16:9. Khi quân đứng yên, xem dòng tốc độ để kiểm tra GPU DirectML hoặc CPU. Hai lần đọc liên tiếp cần khớp tên và ô. Số cột tính từ trái sang phải, từ 1 đến 6. Mô hình chỉ xét hai hàng phía bạn có thanh máu vàng đầy. Điểm AI không phải xác suất đúng đã hiệu chuẩn. Quân có thể bị bỏ sót khi di chuyển, mất máu hoặc bị che. Tránh suy ra số sao, Ấn hay quyết định bán quân từ các ô trống.

Bản thử nghiệm có 13 tên gồm Bạch Lang, Hoa Điểu Quyển, Giải Cơ, Huân, Hà Đồng, Tiểu Tùng Hoàn, Cửu Thứ Lương, Huỳnh Thảo, Tanuki, Cô Hoạch Điểu, Sơn Phong, Sơn Đồng và Tọa Phu Đồng Tử. Mô hình CNN học từ 6.014 vùng ảnh gồm cả mẫu chưa rõ. Trên trận kiểm tra riêng, 314/325 dự đoán khớp nhãn theo cụm, trong 875 ô được gán tên. Bộ kiểm tra đã được dùng từ Global 7.0 nên đây là phép so sánh cùng bộ, chưa chứng minh độ chính xác trên trận hoàn toàn mới. Mốc này chỉ đánh giá phân loại ô đã tìm được. Có thể tắt riêng bằng biến môi trường `DD_FIELD_OFF=1`.

Bản mã nguồn dùng ONNX Runtime của OAS. Để bật DirectML trên Windows với Python 3.10 x64, giải nén wheel `onnxruntime_directml-1.20.1-cp310-cp310-win_amd64.whl` từ PyPI vào thư mục `dd-directml` ở gốc dự án, chạy `Mo-Global-7.bat`. Có thể đặt `DD_GPU_ID` theo chỉ số DXGI. Bộ huấn luyện CUDA riêng có hướng dẫn trong `dev_tools/dd_field/README.txt`. Các tập ảnh riêng không đưa lên GitHub.

**Thu thập mẫu Global 7.1.** Ô “Lưu mẫu để huấn luyện” bật mặc định khi bạn bắt đầu đọc màn hình. Ứng dụng chỉ lưu vùng ô quân và vùng bàn đấu gần đó vào `data/dd-training`, tối đa hai mẫu mỗi 10 giây, 1.000 mẫu hoặc 128 MB. Mẫu có điểm thấp được ưu tiên. Các mẫu tương tự bị loại trùng. Tắt ô này để ngừng lưu. Không có tải lên mạng. Khi đầy, di chuyển thư mục để lưu trữ hoặc xóa các mẫu không cần trước khi thu thập tiếp.

Bấm “Duyệt mẫu”, chọn thư mục `data/dd-training`, xem ảnh ngữ cảnh rồi xác nhận tên hoặc chọn chưa rõ. Xuất `dd-reviewed.csv`. Bộ huấn luyện có `import_samples.py` để ghép mẫu được xác nhận vào `train-extra.npz`. Không tự dùng tên gợi ý của AI làm nhãn. Công cụ giữ nguyên tập validation, loại mẫu trùng chính xác, nhưng vẫn cần tách các phiên chơi mới để đánh giá khi huấn luyện thêm. Chưa hỗ trợ tự gán thêm lớp thức thần mới. Xem `dev_tools/dd_field/README.txt`.

**Global trên Steam, tiếng Anh.** Chọn cửa sổ game 16:9, ưu tiên 1920×1080. Giữ nguyên cả thanh vòng đấu, nút Lineup và Buy EXP. OAS đọc thêm các vùng nhỏ cho vòng, cấp, vàng, số trên biểu tượng Split và hàng tên trong cửa hàng. Khi cửa hàng đổi thẻ, bộ đọc căn lại theo hàng tên quân. Số ô trên gợi ý tính từ trái sang phải (1–5). Ô chưa nhận diện được sẽ không hiện tên. Đưa con trỏ ra khỏi chỉ số cần đọc. Các mốc 2/4/6/8 bên trái không cho biết số Ấn. Trợ lý đối chiếu độ sáng của huy hiệu và tên hệ. Chỉ các hệ hiện “Đã kích hoạt” mới được dùng làm gợi ý chọn đội hình trên Global. Khi hai dấu hiệu mâu thuẫn, trợ lý hiện “Chưa rõ”.

**Đọc HP trên Global.** Để bảng xếp hạng bên phải hiển thị trọn vẹn. Trợ lý tìm viền vàng quanh ảnh đại diện của bạn và đối chiếu số bên cạnh với độ dài viền. Khi cửa hàng che bảng, viền quá ngắn hoặc hai tín hiệu không khớp, HP sẽ hiện **—**. Sau khi đóng cửa hàng, chờ hai lần đọc liên tiếp. Khi nhận ra màn hình chọn phù, chọn thức thần hoặc xem đối thủ, trợ lý tạm ngừng gợi ý mua quân. Dòng **Game Over** báo hiệu kết thúc trận.

**Hàng dự bị trên Global.** Giữ trọn hàng thẻ ở mép dưới cửa sổ. Trợ lý so sánh hình trên thẻ với 38 mẫu đã kiểm tra, ngay trên máy của bạn. Ví dụ, “Cô Hoạch Điểu ×2” nghĩa là đã nhận ra hai thẻ cùng tên. Nếu cửa hàng cũng có quân đó, số thẻ dự bị hiện ngay bên cạnh tên quân và trong cửa sổ nổi. Hãy xem lại số sao trước khi mua. Thẻ dự bị không được tính vào quân trên sân hay mốc kích hoạt hệ.

**Giới hạn nhận diện.** Trợ lý có thể bỏ sót thẻ ngoài bộ mẫu, thẻ đang di chuyển hoặc bị hiệu ứng che khuất. Ví dụ, trợ lý có thể đọc `Lv. 8`, `HP 42` hoặc `Shiki 2★`. Chữ nhỏ, hiệu ứng che khuất hoặc bố cục cửa hàng khác có thể làm kết quả sai. Trợ lý chưa nhận diện được quân chỉ hiện mô hình 3D hay Ấn chỉ hiện biểu tượng. Hãy đối chiếu danh sách quân trên sân và trong cửa hàng trước khi mua.

**Quyền riêng tư.** Trình duyệt gửi từng khung hình đến OAS qua địa chỉ cục bộ trên chính máy của bạn. Tính năng này không thu âm, ghi ảnh ra đĩa, gửi ảnh lên dịch vụ trực tuyến hay ghi đè trạng thái hai thẻ nhập tay. Trợ lý chỉ đưa ra gợi ý. Bạn tự thao tác trong trò chơi.

<a id="trich-anh-dd"></a>
### Trích ảnh Demon Duel từ video trên máy tính

Bạn có thể dùng ngay một tệp [DD-Extractor.html](module/server/web/ui/dd/DD-Extractor.html). Trên GitHub, bấm biểu tượng mũi tên **Download raw file** ở góc trên bên phải phần mã. Mở tệp vừa tải bằng Chrome hoặc Edge. Công cụ không cần Python, không cần cài OAS và không tải video lên mạng.

Nếu đã cập nhật cả dự án trên Windows, bấm đúp `trich-anh.bat` để mở bằng trình duyệt mặc định. Nếu máy chặn mở HTML trực tiếp, chạy `start-vi.bat` rồi vào **Demon Duel → Trực tiếp → [Trích ảnh từ video MP4](http://127.0.0.1:22267/ui/dd/DD-Extractor.html)**.

**Nếu đã có ZIP cũ**, mở bản DD Extractor mới và giữ lựa chọn **Gom 1 ZIP mẫu ≤ 20 MB**. Bấm **Chọn các ZIP cũ**, chọn cùng lúc tất cả ZIP gốc của một lần trích rồi bấm **Tải** và **Đã lưu, tiếp tục**. Công cụ tự lấy tối đa 64 ảnh toàn cảnh rải đều theo thứ tự thời gian và tạo một ZIP duy nhất. Số ảnh phụ thuộc vào dung lượng. Các ảnh giữ nguyên chất lượng. Không cần mở lại video. Nếu không có thư mục `full`, chọn **Tất cả ảnh** để chia lại thành nhiều ZIP tối đa 20 MB.

Các lựa chọn **3 ảnh toàn cảnh mỗi gói**, **Mọi ảnh toàn cảnh** và **Tất cả ảnh** có thể tạo nhiều ZIP. Nếu muốn gửi mẫu qua trò chuyện, hãy ưu tiên chế độ một ZIP.

1. Bấm **Chọn video** hoặc kéo tệp MP4 vào trang. Ưu tiên MP4 H.264. Tua đến cảnh cửa hàng hiện rõ, bấm **Bắt đầu tại đây**. Chọn **Kết thúc tại đây** nếu chỉ cần một đoạn.
2. Nếu video có dải đen ở hai mép, bấm **Dò lại viền đen** trên cảnh sáng. Nếu công cụ cắt mất nội dung, bấm **Dùng cả khung**. Hai nút này đặt lại mọi vùng nên hãy dùng trước khi chỉnh tay.
3. Tích vào các vùng cần lưu. Bấm tên từng vùng để xem trước rồi kéo chuột vẽ lại khung nếu lệch. Các vị trí ban đầu chỉ là ước lượng. Chọn **Lưu thêm 5 ô cửa hàng** khi khung cửa hàng vừa khít cả 5 thẻ. Trên Global 16:9, căn khung lúc các thẻ đã đứng yên. Khung sẽ được chia thành năm ô bằng nhau. Với **Ngự hồn** hoặc **Phù chú**, chọn riêng đoạn đang mở bảng tương ứng.
4. Bắt đầu với **2 giây**, **JPG**, lọc **Vừa** và **20 MB** mỗi ZIP. Bấm **Thử 10 khung** và chọn thư mục. Giải nén gói thử để kiểm tra chữ, hình và vị trí cắt. Nếu chữ nhỏ bị nhòe, thử PNG. Nếu thiếu thay đổi nhỏ, tắt lọc gần trùng. Các vùng gần như một màu luôn bị bỏ qua.
5. Bấm **Trích ảnh** rồi chọn thư mục để chạy cả đoạn. Giữ trang mở. Mỗi lần chạy tạo một thư mục riêng có tên bắt đầu bằng `DD-`. Nút **Dừng và đóng gói** lưu phần đã trích. Nếu trình duyệt không cho ghi vào thư mục, chọn **Tải từng gói ZIP**, bấm liên kết tải từng gói rồi **Đã lưu, tiếp tục**.
6. Mỗi ZIP mở riêng được. Ảnh được xếp theo vùng như `shop` (cửa hàng), `field` (trên sân), `bench` (dự bị), `card1` đến `card5` (từng ô). Tệp `manifest.json` ghi vị trí cắt theo pixel, độ phân giải và thời điểm lấy mẫu. Giới hạn dung lượng áp dụng cho từng ZIP, tổng dung lượng có thể lớn hơn video gốc.

**Trước khi chia sẻ**, kiểm tra ảnh có chứa tên người chơi, tin nhắn hay thông báo riêng tư. Chỉ cần gửi một ZIP mẫu trước. Công cụ chưa gán tên thức thần và chưa tự huấn luyện bộ nhận diện.

### Chơi 8 Phân Liệt mùa 4

Thẻ [8 Phân Liệt](http://127.0.0.1:22267/tool/demon-duel#8pl) tích hợp sẵn chiến thuật C02 từ DD Master Knowledge Base V1.1. Bạn có thể mở ngay mà không cần nhập tệp.

1. Chọn **Cấp hiện tại** và tổng số **Ấn Phân Liệt** đang sở hữu, kể cả Ấn đã gắn. Chọn **Đang mất nhiều máu** nếu cần ưu tiên củng cố đội hình. Nếu còn dưới hai Ấn, đánh dấu **Đã hết lượt tìm Ấn** khi cần chuyển bài.
2. Tại **Quân trên sân**, bấm tên từng quân đang đánh rồi chọn số sao. Bấm lại tên trong danh sách phía trên để thêm một bản sao. Chỉ nhập quân đang tham chiến. Nút × đưa một quân ra khỏi sân.
3. Bấm **+ Ấn** cạnh Huân, SP Bạch Tàng Chủ hoặc Thanh Hành Đăng để ghi nhận Ấn đã gắn. Mục tiêu chuẩn là sáu loại Phân Liệt tự nhiên cùng hai loại mang Ấn khác nhau. Hai bản sao Bạch cùng mang Ấn chỉ đóng góp một loại. Tháo bớt Ấn trước khi giảm tổng số Ấn.
4. Đọc **Nước đi tiếp theo** và đánh dấu các quân đang bán trong **Chọn quân trong cửa hàng**. Bấm **Đổi lượt cửa hàng** để bỏ lựa chọn cũ. Quân trong cửa hàng chưa được tính là quân trên sân.
5. Chọn bàn tham khảo vòng 28 hoặc 31 để đối chiếu cách xếp. Ô xanh cho biết đã có quân tương ứng, còn số sao và Ấn trên sơ đồ là của bàn tham khảo. Bấm **Dùng bàn này** nếu muốn thay trạng thái trận bằng ví dụ cấp 9. **Trận mới** chỉ đặt lại thẻ 8 Phân Liệt.

**Ví dụ thực hành.** Ở cấp 7, nhập hai Ấn, thêm Quý và chỉnh lên 2★. Nếu giữ được máu, trợ lý gợi ý tích vàng lên cấp 8 rồi 9. Khi đánh dấu đang mất nhiều máu, ưu tiên sẽ chuyển sang củng cố đội hình. Ở cấp 9, nếu thiếu Diêm Ma, trợ lý gợi ý tìm Diêm Ma 1★ và có thể dùng thêm Quý trong lúc chờ.

Mở **Tra cứu nghiên cứu DD V1.1** để tìm trong 42 ghi nhận và 18 câu hỏi còn mở. Các gợi ý là suy luận chiến thuật, chưa tính giá mua, số vàng, điểm kinh nghiệm hoặc kho dự bị. Hai sơ đồ là bản tái dựng của một trận tại máy chủ Trung Quốc. Hiệu quả trên Global, tỷ lệ dụ Ấn và một số kèo đấu còn cần kiểm chứng.

### Nhập đội hình khác từ dự án DD trong ChatGPT

Chọn **[Bảng riêng](http://127.0.0.1:22267/tool/demon-duel#bang-rieng)**. Bạn có thể bấm **Thử với dữ liệu mẫu** để xem cách dùng. Các quân A, B, C trong ví dụ chỉ dùng để minh họa.

1. Bấm **Sao chép yêu cầu** trong trợ lý hoặc sao chép đoạn bên dưới.
2. Dán vào một cuộc trò chuyện có tài liệu Demon Duel trong dự án **DD** của bạn trên ChatGPT. Kiểm tra lại bảng trả lời, nhất là số bản sao và các điều kiện bắt buộc.
3. Dán bảng vào ô **Bảng đội hình** rồi bấm **Nhập đội hình**. Bạn cũng có thể chọn tệp Markdown, văn bản phân cột bằng tab hoặc JSON. Khi thay bảng, công cụ sẽ hỏi trước khi đặt lại trận.

```text
Dựa riêng trên tài liệu và hội thoại trong dự án DD, hãy xuất các đội hình Demon Duel thành một bảng Markdown. Mỗi biến thể là một dòng riêng, có tên phân biệt. Dùng đúng các cột sau:
| Đội hình | Cấp | Điều kiện | Hàng trước | Hàng sau | Chủ lực | Nâng sao | Ngự hồn | Cách chơi |
Cấp là số nguyên tối thiểu để triển khai đội hình. Liệt kê từng quân ở hai hàng theo thứ tự trái sang phải, cách nhau bằng dấu phẩy, dùng dấu - cho ô trống. Nếu chưa rõ vị trí, thêm cột Quân thay cho hai hàng. Lặp tên khi cần nhiều bản sao. Dùng tên nhất quán. Điều kiện chỉ liệt kê tài nguyên bắt buộc, cách nhau bằng dấu phẩy, lặp lại nếu cần hai món. Viết các phương án thay thế, mốc chuyển bài và lưu ý vào Cách chơi. Chỉ ghi dữ liệu đã có, để trống phần chưa biết. Không thêm dữ liệu cá nhân hay toàn văn cuộc trò chuyện.
```

Tối thiểu cần hai cột **Đội hình** và **Quân**. Có thể thay **Quân** bằng **Hàng trước** và **Hàng sau**. Công cụ nhận tối đa 100 đội hình trong một bảng 500 KB. Với JSON, dùng một mảng đối tượng có khóa là tên cột. Mỗi tên đội phải khác nhau.

### Theo dõi trận với bảng riêng

- Chọn cấp hiện tại. Chọn lần lượt **Quân có**, **Cửa hàng** và **Điều kiện** rồi bấm từng tên bên dưới. Bấm hai lần nếu có hai bản sao. Ô tìm kiếm hỗ trợ gõ không dấu.
- Các đội được xếp theo số điều kiện còn thiếu, số cấp cần lên, rồi tỷ lệ quân có thể xếp từ kho và cửa hàng. Nhấn tên đội để ghim. Nhấn **Bỏ ghim** để quay lại đội được gợi ý đầu tiên.
- Sau khi mua trong game, bấm tên quân ở mục **Có thể mua ngay** để chuyển một bản từ cửa hàng vào kho. Bấm **Đổi lượt** để xóa danh sách đang bán. Bạn cũng có thể đánh dấu quân trực tiếp trên sơ đồ.
- Bấm **Trận mới** để đặt lại trận và giữ nguyên bảng. Vào **Dữ liệu DD → Xóa dữ liệu** để xóa cả bảng lẫn trạng thái trận.

Bảng và trận hiện tại được lưu trong trình duyệt theo địa chỉ OAS, dùng chung cho các cấu hình trên cùng trình duyệt. Dữ liệu mẫu chỉ tồn tại trong thẻ đang mở. OAS không tự truy cập tài khoản ChatGPT. Chỉ nhập bảng chiến thuật và giữ một bản sao riêng để dùng khi đổi trình duyệt.

Khi dùng thẻ **Bảng riêng**, hãy tự kiểm tra giá mua, vàng và số quân cần ghép sao trước khi quyết định. Để đối chiếu bảng với màn hình tự động, chuyển sang **Trực tiếp** và chọn **Bảng riêng** trước khi chia sẻ.

## Phạm vi Việt hóa

- Bảng điều khiển web tích hợp lấy danh sách nhiệm vụ và tham số trực tiếp từ OAS. Từ điển [vi-VN.json](assets/i18n/vi-VN.json) được cung cấp qua `/home/additional_translate`.
- Giao diện Qt cũ (`gui.py`, Windows, cần PySide6 và FluentUI tương thích) mặc định dùng tiếng Việt ở lần cài mới. Với thiết lập cũ, vào **设置 / Settings → 语言环境 / Locale → Tiếng Việt**. Để biên dịch lại sau khi sửa tệp dịch, dùng `pyside6-lrelease module/config/i18n/vi_VN.xml -qm module/config/i18n/vi_VN.qm`.
- [OASX](https://github.com/nearaura/OASX) là ứng dụng Flutter riêng. Để dùng bản tiếng Việt này, truy cập bảng điều khiển web hoặc dùng Qt. Việc đổi máy chủ không thay đổi ngôn ngữ của tệp OASX đã biên dịch.
- Các khóa cấu hình, giá trị gửi tới trò chơi, tên người chơi, dữ liệu OCR và nhật ký kỹ thuật được giữ theo bản gốc. Hãy nhập tên thức thần và đội hình đúng như trên màn hình trò chơi. Bản dịch không thay đổi máy chủ trò chơi được hỗ trợ.

**Lưu ý khi cập nhật.** Trình cập nhật cũ có thể tải lại nhánh `master` từ nguồn ban đầu và ghi đè phần Việt hóa. Dùng `start-vi.bat` để chạy trực tiếp. Khi cập nhật, kiểm tra kho đích và nhánh `dev`, đồng thời sao lưu thư mục `config` trước.

Việc sử dụng công cụ tự động có thể vi phạm điều khoản của trò chơi và khiến tài khoản bị hạn chế.
