// Demon Duel S4, DD Master Knowledge Base v1.1, sections 5–8, 18–21, 26–28 and 40–41.
// A unit here is one deployed piece, regardless of its star count. The shop is separate.
export const units = {
  shiki: "Quý", fox: "SP Tam Vĩ Hồ", tama: "SP Ngọc Tảo Tiền", enma: "Diêm Ma",
  kani: "Giải Cơ", pine: "Tiểu Tùng Hoàn", kaoru: "Huân", haku: "SP Bạch Tàng Chủ",
  lamp: "Thanh Hành Đăng", kuro: "Hắc Đồng Tử"
};
export const naturals = ["shiki", "fox", "tama", "enma", "kani", "pine"];
export const carriers = ["kaoru", "haku", "lamp"];
const piece = (id, stars, seal = false) => ({id, stars, seal});
const rear = [piece("shiki", 3), piece("tama", 2), piece("enma", 1), piece("kani", 2), piece("pine", 2), null];

// Reconstructed examples, front row first. Empty cells are significant.
export const boards = {
  28: [
    piece("kaoru", 3, true), piece("fox", 2), piece("fox", 2), null, piece("haku", 1, true), null,
    ...rear
  ],
  31: [
    piece("kaoru", 3, true), piece("fox", 3), null, piece("haku", 1, true), piece("haku", 1, true), null,
    ...rear
  ]
};

export function freshSplit() {
  return {level:7, seals:0, losing:false, exhausted:false, shield:false, round:null, field:[], shop:[]};
}

export function example(round) {
  const field = boards[round].filter(Boolean).map(u => ({...u}));
  return {...freshSplit(), level:9, round, field, seals:field.filter(u => u.seal).length};
}

export function validState(s) {
  return s && Number.isInteger(s.level) && s.level >= 4 && s.level <= 10 &&
    [0,1,2,3].includes(s.seals) && [null,28,31].includes(s.round) &&
    [s.losing, s.exhausted, s.shield].every(v => typeof v === "boolean") &&
    Array.isArray(s.field) && s.field.length <= s.level && s.field.every(u =>
      u && Object.hasOwn(units,u.id) && [1,2,3].includes(u.stars) &&
      typeof u.seal === "boolean" && (!u.seal || carriers.includes(u.id))) &&
    s.field.filter(u => u.seal).length <= s.seals &&
    Array.isArray(s.shop) && s.shop.length <= Object.keys(units).length &&
    s.shop.every(id => Object.hasOwn(units,id)) && new Set(s.shop).size === s.shop.length;
}

export function inspectField(field) {
  const unique = new Set(field.map(u => u.id));
  const missing = naturals.filter(id => !unique.has(id));
  const assigned = field.filter(u => u.seal && carriers.includes(u.id));
  const marked = new Set(assigned.map(u => u.id)).size;
  const natural = naturals.length - missing.length;
  const types = natural + marked;
  const shiki = field.filter(u => u.id === "shiki");
  const core = natural === 6 && marked >= 2;
  return {
    natural, missing, types, marked, assigned:assigned.length,
    // §41 only confirms 8 for the six-natural core. Do not promise it for 5 + 3.
    tier:types >= 8 && !core ? null : [8,6,4,2,0].find(t => types >= t),
    core,
    shiki:Math.max(0, ...shiki.map(u => u.stars)), copies:shiki.length,
    fox:Math.max(0, ...field.filter(u => u.id === "fox").map(u => u.stars)),
    three:field.filter(u => u.stars === 3).length
  };
}

// Follow the order in section 41. A reference lineup is never treated as the active field.
export function advice(s, field = inspectField(s.field)) {
  const result = (key, title, text) => ({key, title, text});
  if (s.losing) return result("stabilize", "Củng cố đội hình ngay",
    "Tạm dừng mua kinh nghiệm. Đổi vị trí để bảo vệ Quý, chỉnh ngự hồn và làm mới cửa hàng vừa đủ để giữ máu.");
  if (s.seals < 2 && s.exhausted) return result("pivot", "Chuyển sang phương án dự phòng",
    "Đã hết lượt chọn Ấn. Giữ bài mạnh nhất hiện có, cân nhắc 6 Phân Liệt, Quý Hắc Hồ hoặc Thất Giác Sơn tùy quân và trang bị.");
  if (!s.seals) return result("economy", "Giữ kinh tế, tìm Ấn đầu tiên",
    "Dùng các quân mạnh tự nhiên. Nếu có Thất Giác Sơn, giữ Huân và Tiểu Tùng Hoàn để dễ chuyển bài. Tránh tiêu hết vàng khi chưa có Ấn.");
  if (s.seals === 1) return result("bait", "Tìm Ấn Phân Liệt thứ hai",
    "Thử đưa 3–4 loại Phân Liệt lên sân trước lượt chọn Bạc hoặc Vàng. Ưu tiên Giải Cơ, Tiểu Tùng Hoàn, Quý và SP Tam Vĩ Hồ. Chưa có xác suất chính thức.");
  if (field.shiki < 2) return result("shiki", "Ưu tiên Quý 2★",
    s.level < 7 ? "Giữ máu bằng Giải Cơ và Tiểu Tùng Hoàn. Mua Quý khi gặp, chuẩn bị nâng lên 2★ ở cấp 7." :
      "Tìm Quý và nâng lên 2★ để ổn định trước khi dành nhiều vàng mua kinh nghiệm.");
  if (s.level < 9) return result("level", "Tích vàng lên cấp " + (s.level < 8 ? "8 rồi 9" : "9"),
    "Đã có hai Ấn và Quý đạt ít nhất 2★. Khi còn giữ được máu, ưu tiên mua kinh nghiệm." +
    (field.missing.includes("enma") ? " Tạm dùng thêm Quý hoặc Hồ trong lúc chờ Diêm Ma." : ""));
  if (field.missing.includes("enma")) return result("enma", "Tìm Diêm Ma 1★",
    "Giữ thêm Quý hoặc Hồ trên sân để duy trì sát thương. Khi mua được Diêm Ma, thay quân trùng trước và kiểm tra lại liên kết.");
  if (!field.core) {
    const todo = [];
    if (field.missing.length) todo.push("Bổ sung " + field.missing.map(id => units[id]).join(", ") + ".");
    if (field.marked < 2) todo.push("Gắn Ấn cho hai loại khác nhau, ưu tiên Huân và SP Bạch Tàng Chủ. Thanh Hành Đăng có thể thay Huân.");
    return result("complete", "Hoàn thiện khung 8 Phân Liệt", todo.join(" "));
  }
  if (field.shiki === 3 && field.fox === 3) return result("position", "Tinh chỉnh vị trí và ngự hồn",
    "Bảo vệ Quý. Cân nhắc đặt Hồ phụ ở hàng trước để phản kích, giữ Hồ chủ lực nếu còn gây sát thương tốt.");
  return result("upgrade", "Nâng chủ lực lên 3★",
    "Đã đủ khung 8 Phân Liệt. Ưu tiên " + [field.shiki < 3 && "Quý", field.fox < 3 && "SP Tam Vĩ Hồ"].filter(Boolean).join(" và ") +
    ". Diêm Ma 1★ đã làm được nhiệm vụ kích hệ.");
}

// Match each owned copy to at most one target. Repeated units still count as one type.
export function referenceSlots(round, field) {
  const available = [...field];
  return boards[round].map(target => {
    if (!target) return null;
    const at = available.findIndex(u => u.id === target.id);
    return {target, current:at < 0 ? null : available.splice(at,1)[0]};
  });
}

export function shopHints(s, field = inspectField(s.field)) {
  const has = id => s.field.some(u => u.id === id);
  const upgrade = [];
  if (field.shiki < (field.core ? 3 : 2)) upgrade.push("shiki");
  if (field.fox < (field.core ? 3 : 2)) upgrade.push("fox");
  const missingFire = [];
  if (!has("kaoru") && !has("lamp")) missingFire.push(s.shop.includes("kaoru") ? "kaoru" : "lamp");
  if (!has("haku")) missingFire.push("haku");
  const early = ["kani", "pine", "shiki", "fox"].filter(id => !has(id));
  const extra = new Map();
  const count = id => s.field.filter(u => u.id === id).length;
  if (s.level >= 8 && s.seals >= 2) {
    if (field.missing.includes("enma") && field.shiki >= 2)
      extra.set("shiki", "Có thể dùng thêm Quý khi thiếu Diêm Ma");
    if (s.shield && count("fox") === 1)
      extra.set("fox", "Hồ phụ có thể tận dụng Bạng Tinh");
    if (s.seals >= 3 && count("haku") === 1 && field.assigned < s.seals)
      extra.set("haku", "Bạch thứ hai có thể dùng Ấn dư");
  }
  const priorities = [
    ...(s.losing || s.seals < 2 ? early : []),
    ...(s.seals >= 2 && field.shiki < 2 ? ["shiki"] : []),
    ...(s.level >= 8 ? ["enma", "tama"].filter(id => !has(id)) : []),
    ...field.missing, ...missingFire, ...upgrade, ...extra.keys()
  ];
  return [...new Set(priorities)].filter(id => s.shop.includes(id)).map(id => ({
    id, note:extra.get(id) ?? (has(id) ? "Để nâng sao" : carriers.includes(id) ? "Nguồn Quỷ Hỏa" : "Bổ sung hệ")
  }));
}
