// Short in-game reminders keyed by the evidence classification in DD v1.1, §§42–43.
// Keep the source order stable. IDs are used in searches and the decision explanations.
export const facts = [
  ["B", "Tiên Cơ có thể giúp lấy Ấn sớm, giảm số lượt chọn cần dành cho Phân Liệt."],
  ["B", "Thử đặt thêm quân Phân Liệt trước lượt chọn phù chú để tìm Ấn."],
  ["B", "Nếu không làm yếu đội, thử duy trì 3–4 loại Phân Liệt khi tìm Ấn."],
  ["B", "Hướng dẫn ưu tiên lượt Bạc hoặc Vàng hơn Đồng khi tìm Ấn."],
  ["B", "Khi có một Ấn, ưu tiên lấy chiếc thứ hai trước phù chú kinh tế thông thường."],
  ["A/B", "Có thể tích tài nguyên bằng 5 Thất Giác Sơn trong lúc chờ chuyển đội."],
  ["B", "Dùng Giải Cơ và Tiểu Tùng Hoàn để chuyển từ Giác Sơn sang Phân Liệt."],
  ["B", "Nếu mất nhiều máu, dành một phần vàng để làm mới cửa hàng và ổn định đội."],
  ["B", "Giữ quân dự bị để có đường chuyển bài, cân nhắc ô trống và lợi tức."],
  ["A/B", "Khi đủ Ấn, bán bớt quân Giác Sơn dư. Giữ Huân và Tiểu Tùng Hoàn nếu cần."],
  ["B", "Quý 2★ cùng hai Ấn là thời điểm cân nhắc tăng nhanh lên 9 nếu giữ được máu."],
  ["B", "Tránh dùng hết vàng ở cấp 7 chỉ để tìm Quý 3★."],
  ["B", "Ở cấp 9, tìm Diêm Ma và SP Ngọc Tảo Tiền để hoàn thiện liên kết."],
  ["A/B", "Diêm Ma 1★ đã tính một loại Phân Liệt. Để dành tài nguyên cho chủ lực."],
  ["B/C", "Trong lúc chờ Diêm Ma, tận dụng Quý dư để giữ sát thương."],
  ["B", "Theo hướng dẫn, ba Quý đủ điều kiện có thể tạo sáu nhánh."],
  ["B", "Bốn Quý có thể tạo tám nhánh theo hướng dẫn. Sát thương thực còn tùy giao tranh."],
  ["B", "Vụ nổ lúc Hồ Yêu tử trận có thể kích hoạt nhánh cây của Quý."],
  ["B", "Cân nhắc đưa SP Ngọc Tảo Tiền lên trước khi không cần giữ làm chủ lực."],
  ["B", "Khiên đầu trận của Bạng Tinh giúp SP Tam Vĩ Hồ có thêm cơ hội phản kích."],
  ["B", "Bức Dực là lựa chọn tình huống, nhất là khi gặp phản sát thương."],
  ["B", "Ba lựa chọn sát thương được ưu tiên là Phá Thế, Cuồng Cốt và Võng Thiết."],
  ["B", "Mộc Mị có thể gây khó cho chu kỳ Quỷ Hỏa của đối phương."],
  ["B", "Nếu chỉ thiếu chút vàng mua quân mở mốc 8, cân nhắc bán ngự hồn phụ. Giữ đồ thiết yếu."],
  ["B", "SP Bạch Tàng Chủ 1★ có thể đủ nếu đã đảm nhiệm tốt vai trò cấp hỏa."],
  ["B", "Sau khi đủ hệ, SP Tam Vĩ Hồ là một trong hai mục tiêu nâng 3★ đầu tiên."],
  ["A/B", "Bàn vòng 31 đặt Ấn thứ ba lên bản sao SP Bạch Tàng Chủ."],
  ["A/B", "Hai bản sao mang Ấn vẫn chỉ tính một loại, nhưng có thể cùng đóng góp sát thương."],
  ["B", "Theo lời hướng dẫn, ba quân 3★ cho đội thêm 15% HP và ATK nhờ Quý. Chưa rõ giới hạn."],
  ["B/C", "Trong một lần giao tranh, 6 Phân Liệt thắng Cô Hoạch Điểu 3★."],
  ["B/C", "8 Phân Liệt từng thắng đội Cô Hoạch Điểu hoàn chỉnh trong trận tham chiếu."],
  ["B", "Chỉ nên cân nhắc Hoang Xuyên khi có Ấn phù hợp và quân chủ chốt."],
  ["A/B", "Ấn thứ ba cuối trận đến từ thưởng hệ thống. Không tính vào số lần dụ Ấn thành công."],
  ["D", "Khởi đầu không có Ấn có thể khiến bạn phải bỏ qua nhiều lượt chọn kinh tế hơn."],
  ["D", "Khi không thể kiếm đủ Ấn, cân nhắc dừng ở 6 Phân Liệt."],
  ["C/D", "Phòng nhiều bot vẫn có người chơi lên cấp nhanh. Theo dõi tốc độ của họ."],
  ["B/D", "Nếu đã có một Quý 2★ dự bị, cân nhắc dùng làm quân thứ chín."],
  ["E", "Chưa thể xếp hai Quý 2★ trên một Quý 3★ trong mọi kèo."],
  ["E", "Chưa có cơ sở khẳng định Phân Liệt khắc chế Frost hoặc Mt. Oe."],
  ["E", "Chưa biết tỷ lệ nhận Ấn khi thay đổi đội trước lúc chọn phù chú."],
  ["A", "Tỷ lệ năm bậc thẻ ở cấp 9 trong trận CN là 12%, 18%, 25%, 30% và 15%. Đây là tỷ lệ theo bậc."],
  ["A", "Trận tham chiếu kết thúc ở vị trí thứ nhất vòng 31. Một kết quả không cho biết tỷ lệ thắng."]
];

export const gaps = [
  "Tỷ lệ tìm Ấn khi bắt đầu với 0 hoặc 1 Ấn", "Cơ chế đếm loại và bản sao khi chọn phù chú",
  "Toàn bộ nguồn phù chú có thể cấp Ấn", "Hệ số Phân Liệt trên Global",
  "Số lần Phân Liệt kích hoạt trong một yêu thuật", "Cách chọn mục tiêu theo HP hiện tại hay tối đa",
  "Hai Quý 2★ so với một Quý 3★", "Hai Hồ so với hai Quý",
  "Hai Bạch đeo Ấn so với hai Hồ", "Thứ tự xử lý vụ nổ Hồ Yêu và nhánh Quý",
  "Giới hạn cộng dồn của nội tại Quý", "Đối đầu Frost", "Đối đầu Mt. Oe",
  "Đối đầu 8 Đoạn Nhận", "Cách đổi ngự hồn cho từng kèo",
  "Nhịp lên 9 nếu thiếu phù chú kinh tế", "Khung 6 Phân Liệt tốt nhất khi thiếu Ấn",
  "Đối chiếu tên Global và vị trí từng quân"
];

export const gear = [
  ["shiki", "2★ → 3★ · Ưu tiên ngự hồn sát thương tốt nhất và bảo vệ ở hàng sau."],
  ["fox", "2★ → 3★ · Tăng sát thương hoặc duy trì phản kích. Bảo vệ bản mạnh, cân nhắc đưa bản phụ lên trước."],
  ["kaoru", "2★ → 3★ nếu thuận lợi · Mang Ấn và trang bị hỗ trợ."],
  ["tama", "1★ → 2★ · Trang bị sát thương nếu làm chủ lực phụ."],
  ["kani", "2★ → 2–3★ · Giữ máu đầu trận, dùng trang bị dư."],
  ["pine", "1–2★ → 2–3★ · Giữ lại khi chuyển từ Giác Sơn."],
  ["enma", "1★ → 1–2★ · Ưu tiên kích hệ. Không cần dồn đồ."],
  ["haku", "1★ → 1–2★ · Mang Ấn và hỗ trợ Quỷ Hỏa."]
];

export const phases = [
  ["Cấp 4–5", "Tích vàng, thêm quân Phân Liệt nếu vẫn giữ được máu."],
  ["Cấp 6", "Củng cố đội chuyển tiếp. Mua Quý nếu gặp."],
  ["Cấp 7", "Ưu tiên Quý 2★. Tránh cố tìm 3★ khi đã đủ Ấn và giữ được máu."],
  ["Cấp 8", "Dùng thêm Quý hoặc Hồ trong lúc tích kinh nghiệm."],
  ["Cấp 9", "Tìm Diêm Ma và SP Ngọc Tảo Tiền. Đủ hệ rồi mới tập trung nâng chủ lực 3★."]
];

export const counters = {
  "Chưa chọn": "So sánh tốc độ lên cấp của người chơi thật kể cả trong phòng nhiều bot. Mốc vòng 23 lên cấp 9 chỉ là một ví dụ.",
  "Cô Hoạch Điểu": "B/C · Cả 6 và 8 Phân Liệt từng thắng ở những lần giao tranh riêng. Chưa thể coi đây là kèo thắng chắc.",
  "Quý Hắc Hồ": "B/D · Khi đủ hệ, 8 Phân Liệt có tiềm năng tạo nhiều áp lực hơn.",
  "Hoang Xuyên": "B/C · Đối thủ trong trận tham chiếu chưa hoàn thiện mốc 6.",
  "Hải Quốc": "B/C · Có một trận thắng cuối ván, đội đối phương do người hướng dẫn nhận định.",
  "Hải Điểu": "D/E · Có thể cạnh tranh, còn thiếu dữ liệu so sánh.",
  "Thất Giác Sơn": "D/E · Để ý khiên và phản sát thương. Cân nhắc tăng khả năng sống sót cho Quý.",
  "8 Đoạn Nhận": "E · Chưa đủ dữ liệu đối đầu trực tiếp.",
  "Frost": "E · Chưa kiểm chứng. Theo dõi khống chế và thời gian sống của Quý.",
  "Mt. Oe": "E · Chưa kiểm chứng. Theo dõi nhịp cấp và khả năng duy trì Quỷ Hỏa."
};
