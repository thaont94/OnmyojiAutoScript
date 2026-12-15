// DD V1.2 pp. 3–5 and 6–23. Rank playable transitions, never interpret tier as win rate.
import {teams} from "./season-data.js";
import {boards, units} from "./split.js";

export const resources = {
  six:"Lục Đạo Chu Ấn", bird:"Chuyên vũ chim", chase:"Truy Kích Chu Ấn",
  sea:"Ấn Hải Quốc", fish:"Chuyên vũ Kim Ngư Cơ", first:"Thất Giác Sơn Chu Ấn lần đầu",
  river:"Ấn Hoang Xuyên", fire:"Hỏa Linh", sprite:"Bạng Tinh"
};
export const conditions = {
  C01:"Không cần Ấn đặc thù", C02:"Hai Ấn Phân Liệt", C03:resources.six,
  C04:"Chuyên vũ chim hoặc Truy Kích Chu Ấn", C05:"Chuyên vũ chim và Ấn Hải Quốc",
  C06:resources.fish, C07:resources.first, C08:"Một Ấn Đoạn Nhận, ưu tiên Tiên Cơ",
  C09:"Hai Ấn Đoạn Nhận", C10:"Khuyến nghị có Ấn Hoang Xuyên"
};

export function variants(team) {
  if (team.id !== "C02") return team.boards;
  return [...team.boards,...[28,31].map(round => ({
    name:"Vòng " + round + " · " + (round === 28 ? "2" : "3") + " Ấn",
    level:"9", slots:boards[round].map(u => u ? units[u.id] : "—"),
    pieces:boards[round], evidence:"B? · Tái dựng từ video",
    note:round === 28 ? "Hai Hồ, Huân và Bạch mang Ấn." :
      "Hai Bạch mang Ấn vẫn chỉ tính một loại liên kết."
  }))];
}

const count = (list, n) => list.filter(x => x === n).length;
function coverage(board, names) {
  const left = [...names];
  let hits = 0;
  for (const n of board.slots) {
    const i = left.indexOf(n);
    if (i !== -1) { left.splice(i,1); hits++; }
  }
  return hits;
}

export function rankSeason(state) {
  const {seals,blades,level,field=[],shop=[],resources:keys=[]} = state;
  const has = k => keys.includes(k);
  const gates = {
    C01:true, C02:seals >= 2 || state.split === 8, C03:has("six"),
    C04:has("bird") || has("chase"), C05:has("bird") && has("sea"),
    C06:has("fish"), C07:has("first"), C08:blades >= 1, C09:blades >= 2, C10:has("river")
  };
  const names = field.map(u => u.name);
  const offered = shop.map(u => u.name);
  return teams.map(team => {
    const id = team.id;
    const carry = team.carry.split(" · ");
    const options = variants(team);
    // A higher-level alternative is available for inspection, never assumed to fit the current board.
    let eligible = options.filter(b => (!level || +b.level <= level) &&
      !(id === "C01" && b.level === "8" && !has("fire")) &&
      !(id === "C02" && b.pieces && b.pieces.filter(u => u?.seal).length > seals));
    if (!eligible.length) eligible = options.filter(b => b.level === options[0].level && !b.pieces);
    const fit = b => 3*coverage(b,names) + coverage(b,[...names,...offered]) +
      (level && +b.level <= level ? +b.level : 0) +
      (id === "C02" && has("sprite") && count(b.slots,"SP Tam Vĩ Hồ") === 2 ? 1 : 0);
    const board = eligible.sort((a,b) => fit(b)-fit(a))[0];
    const matched = coverage(board,names);
    const core = field.filter(u => carry.includes(u.name)).reduce((sum,u) => sum+(u.stars || 1),0);
    // Prefer an unlocked upgrade over its fallback. Preserve the fallback for comparison.
    const fallback = id === "C01" ? 2 : Number((id === "C04" && gates.C05) || (id === "C08" && gates.C09));
    const score = (matched + core) * 3 + coverage(board,[...names,...offered]);
    return {team, board, matched, score, ready:gates[id], fallback};
  }).sort((a,b) => Number(b.ready)-Number(a.ready) || a.fallback-b.fallback ||
    b.score-a.score || a.team.id.localeCompare(b.team.id));
}

function purchases({team,board},state) {
  const names = state.field.map(u => u.name);
  const carry = team.carry.split(" · ");
  const hints = [];
  for (const n of new Set(state.shop.map(u => u.name))) {
    const copies = count(names,n);
    const best = Math.max(0,...state.field.filter(u => u.name === n).map(u => u.stars || 0));
    const needed = count(board.slots,n);
    if (!needed) continue;
    if (n === "Hắc Đồng Tử" && team.id === "C02" && state.level < 9) continue;
    if (copies >= needed) {
      if (!carry.includes(n) || best === 3 || (n === "Quý" && team.id === "C02" && best >= 2 && state.split !== 8)) continue;
      if (team.id === "C05" && n === "Cô Hoạch Điểu" && best >= 2 && state.level < 8) continue;
      if (["C08","C09"].includes(team.id) && best >= 2 && state.level < 9) continue;
    }
    const note = n === "A Tu La" ? "Giữ 1★ để hiến tế" : n === "Diêm Ma" ? "1★ đủ hệ" :
      copies >= needed ? "Cân nhắc nâng sao" : copies ? "Bản thứ hai" : carry.includes(n) ? "Chủ lực" : "Bổ sung đội hình";
    hints.push({n,note});
  }
  return hints.sort((a,b) => Number(carry.includes(b.n))-Number(carry.includes(a.n))).map(h => h.n+" · "+h.note);
}

function step(id,s) {
  const {level:l,resources:r=[],field=[]} = s;
  const stars = n => Math.max(0,...field.filter(u => u.name === n).map(u => u.stars || 0));
  const shiki = stars("Quý"), bird = stars("Cô Hoạch Điểu");
  switch (id) {
    case "C01":
      if (s.seals === 1 && !s.exhausted) return "Tìm Ấn Phân Liệt thứ hai nếu còn lượt. Thử đưa 3–4 loại Phân Liệt lên sân trước khi chọn. Hết lượt thì giữ C01 ở cấp 7.";
      if (r.includes("sea") && !r.includes("bird")) return "Ấn Hải Quốc chưa đủ chơi Hải Điểu. Giữ Cô Hoạch Điểu dự bị nếu còn cơ hội lấy chuyên vũ chim.";
      if (r.includes("mountain")) return "Chỉ theo C07 khi nhận Chu Ấn Thất Giác Sơn ngay lần đầu. Nếu nhận muộn, giữ bài chuyển tiếp.";
      if (l && l < 7) return "Giữ Quý, Hắc Đồng Tử và SP Tam Vĩ Hồ. Có 3 Thất Giác Sơn và đủ máu mới cân nhắc đổi máu lấy kinh tế. Đến cấp 7 tìm chủ lực.";
      if (l >= 8) return "Hoàn thiện Hồi Hưởng, bảo vệ Quý. Cân nhắc chuyển sang C02 hoặc C03 khi đủ điều kiện.";
      return r.includes("fire") ? "Đặt Hỏa Linh vào quân hành động thứ hai. Khi đội đã ổn định có thể lên 8." :
        "Ở cấp 7, ưu tiên Quý, Hắc, Hồ và SP Thiên Cơ 3★. Chỉ cân nhắc lên 8 khi có Hỏa Linh.";
    case "C02":
      if (s.split === 8) return "Đã thấy mốc 8 Phân Liệt. Nâng Quý và SP Tam Vĩ Hồ lên 3★ nếu còn thiếu. Diêm Ma 1★ đủ hệ.";
      if (shiki < 2) return "Ưu tiên Quý 2★ ở cấp 7 nếu chưa có. Ấn dành cho Huân hoặc Đăng và SP Bạch Tàng Chủ.";
      if (l >= 8 && field.some(u => u.name === "Diêm Ma")) return "Kiểm tra đủ sáu loại tự nhiên và hai loại mang Ấn. Nếu đã đủ ở cấp 8, chưa cần ép lên 9.";
      return l >= 9 ? "Tìm Diêm Ma 1★ và SP Ngọc Tảo Tiền nếu còn thiếu. Kiểm tra Ấn trên hai loại quân khác nhau." :
        "Tích vàng lên cấp 8–9 nếu giữ được máu. Tìm Diêm Ma 1★, tạm dùng thêm Quý hoặc Hồ.";
    case "C03":
      return shiki < 2 ? "Giữ khung C01. Nếu chưa có Quý 2★, ưu tiên nâng ở cấp 7–8 rồi chuyển dần sang Lục Đạo." :
        (l >= 9 ? "Ghép" : "Tích vàng lên 9 để ghép") + " 5 Lục Đạo và 4 Quỷ Hỏa. Ngôn Linh đóng góp cả hai hệ.";
    case "C04":
      return bird >= 3 ? "Giữ hai Cửu Thứ Lương 2★, lên 8 thêm Hoang Khô Lâu nếu còn thiếu." :
        "Tìm Cô Hoạch Điểu 3★ ở cấp 6 nếu ra nhiều, lên 7 nếu bị tranh. Giữ hai Cửu Thứ Lương 2★ và ưu tiên Tranh.";
    case "C05":
      return bird < 2 ? "Giữ máu, ưu tiên Cô Hoạch Điểu 2★ nếu chưa có. Gắn Ấn Hải Quốc cho chim rồi lên 8." :
        "Ở cấp 8 hoàn thành 6 Hải Quốc, 2 Hồi Hưởng và 2 Truy Kích trước khi tìm chim 3★. Đại Nhạc Hoàn có thể thay Giải Cơ.";
    case "C06":
      return stars("Kim Ngư Cơ") < 3 ? "Tìm Kim Ngư Cơ 3★ ở cấp 7 trước khi lên 8. Giữ Tuyết Nữ và Phong Dương Quân cho Hàn Dị." :
        "Ở cấp 8, đổi Tuyết Nữ và Phong Dương Quân lấy Thanh Hành Đăng và SP Bạch Tàng Chủ nếu chuyển Hỏa Dị.";
    case "C07":
      return l && l < 7 ? "Giữ hệ Thất Giác Sơn. Ưu tiên cấp 7 trước khi tìm thêm SP Tiểu Lộc Nam." :
        "Hoàn thiện 6 Thất Giác Sơn, ưu tiên Nhất Mục Liên 3★. Giữ Bạch Lang 3★ dự bị nếu dùng Sơn Phong. Bỏ Quý khi gặp chim có Tranh.";
    case "C08":
    case "C09": {
      const seals = id === "C09" ? "Gắn Ấn cho Hắc Đồng Tử và SP Bạch Tàng Chủ." : "Gắn Ấn cho Hắc Đồng Tử. Nếu có thêm Ấn, chuyển C09.";
      return seals + " " + (stars("Hắc Đồng Tử") < 2 ? "Tìm Hắc 2★ ở cấp 7 nếu chưa có." :
        l >= 9 ? "Đủ hệ rồi mới tìm Hắc và SP Linh Ngạn Cơ 3★." : "Ưu tiên lên 9 trước khi tìm Hắc 3★.") + " Giữ A Tu La 1★.";
    }
    case "C10":
      return "Cân nhắc chi phí trước khi theo bài. Tập trung nâng sao ở cấp 8, ưu tiên Nhất Mục Liên 3★ khi gặp Quý hoặc chim. Đừng ép lên 9 chỉ để tìm thẻ đỏ.";
  }
}

export function seasonAdvice(state, pin = "") {
  const s = {field:[],shop:[],resources:[],traits:[],...state};
  // Only lit Global badges can suggest a guide. They cannot unlock a resource gate.
  if (s.checkedTraits) s.traits = s.activeTraits || [];
  const ranked = rankSeason(s);
  const ready = ranked.filter(p => p.ready);
  let plan = ranked.find(p => p.team.id === pin) || ready[0];
  // A trait name or a shop offer alone is never proof that a requirement has been met.
  const tentative = !pin && ready.length === 1 && s.seals == null && s.traits.includes("Phân Liệt") &&
    (s.traits.includes("Hồ Yêu") || s.field.some(u => u.name === "Quý"));
  if (!pin && ready.length === 1 && s.seals == null && s.blades == null) {
    const fieldNames = new Set(s.field.map(u => u.name));
    const has = n => s.traits.includes(n);
    // The left panel can include dormant traits. Use them only to point to a guide.
    const clue = s.resources.includes("bladeSeen") ? "C08" :
      has("Đoạn Nhận") && (has("Lưu Hỏa") || has("Minh Phủ")) ? (has("Hàn Sương") ? "C09" : "C08") :
      has("Hải Quốc") && has("Truy Kích") ? "C05" : has("Truy Kích") && has("Hồi Hưởng") ? "C04" :
      has("Dị Hình") && (has("Hàn Sương") || has("Quỷ Hỏa")) ? "C06" :
      has("Hoang Xuyên") && fieldNames.has("Kim Ngư Cơ") ? "C10" :
      has("Thất Giác Sơn") && fieldNames.has("Nhất Mục Liên") ? "C07" :
      has("Lục Đạo") && fieldNames.has("Ngôn Linh") ? "C03" : tentative ? "C02" : "";
    const similar = ranked.find(p => !p.ready && p.matched >= 2 && p.matched > plan.matched &&
      p.team.carry.split(" · ").some(n => fieldNames.has(n)));
    plan = ranked.find(p => p.team.id === clue) || similar || plan;
  }
  const {id,name} = plan.team;
  const risk = s.losing || (s.hp != null && s.hp <= 20) || s.poor;
  const unknown = !pin && id === "C01" && s.seals == null && !s.resources.length && !plan.matched;
  let title = id+" · "+name;
  let text = step(id,s);
  if (!plan.ready) {
    title = "Kiểm tra "+title;
    const fallback = "Nếu thiếu, cân nhắc " + ready[0].team.name + ".";
    text = conditions[id] + ". " +
      (tentative && id === "C02" ? "Tên hệ chưa cho biết mốc đang kích hoạt. Nếu đủ 8, ưu tiên Quý và Hồ 3★." :
        fallback + " " + plan.team.tip);
  } else if (unknown) {
    title = "Chưa rõ điều kiện vào bài";
    text = "Giữ đội mạnh sẵn có và chờ thêm tên quân hoặc Ấn. Nếu chưa có tài nguyên đặc thù, cân nhắc C01 Quý Hắc Hồ.";
  }
  if (risk) {
    title = "Củng cố đội hình trước";
    text = "Hoãn mua kinh nghiệm. Ưu tiên nâng quân gần đủ sao và chỉnh vị trí để giữ máu." +
      (plan.ready ? " Khi ổn định, xem lại " + name + "." : " Chưa xác nhận đủ điều kiện cho " + name + ".");
  }
  return {title,text,plan,ranked,hints:plan.ready && !unknown ? purchases(plan,s) : []};
}
