import {fold} from "./model.js";
import {advice, carriers, example, freshSplit, inspectField, referenceSlots, shopHints, units, validState} from "./split.js";
import {counters, facts, gaps, gear, phases} from "./research.js";

const $ = id => document.getElementById(id);
const storageKey = "oas.demonDuel.split.v1";
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function button(label, onClick, cls) {
  const b = el("button", label, cls);
  b.onclick = onClick;
  return b;
}
function note(name, text) {
  const row = el("div", null, "note");
  row.append(el("strong", name), el("p", text));
  return row;
}
function warn(message = "") {
  $("splitError").hidden = !message;
  $("splitError").textContent = message;
}
let match = freshSplit();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (validState(saved)) match = saved;
  else if (saved) warn("Dữ liệu trận cũ chưa hợp lệ. Bạn có thể bắt đầu lại.");
} catch { warn("Không đọc được bộ nhớ của trình duyệt."); }

function route() {
  const custom = location.hash === "#bang-rieng";
  const live = location.hash === "#truc-tiep";
  $("live").hidden = !live;
  $("liveTab").setAttribute("aria-current", live ? "page" : "false");
  $("split").hidden = custom || live;
  $("custom").hidden = !custom;
  $("splitTab").setAttribute("aria-current", custom || live ? "false" : "page");
  $("customTab").setAttribute("aria-current", custom ? "page" : "false");
  document.title = (live ? "Trực tiếp" : custom ? "Bảng riêng" : "8 Phân Liệt") + " · Demon Duel · OAS";
  window.scrollTo(0, 0);
}
function save() {
  warn();
  try { localStorage.setItem(storageKey, JSON.stringify(match)); }
  catch { warn("Trình duyệt chưa lưu được trận. Bạn vẫn có thể dùng trong thẻ này."); }
  render();
}
function deploy(id) {
  if (match.field.length >= match.level) {
    warn("Đã đủ quân theo cấp hiện tại. Hãy bỏ một quân hoặc chỉnh cấp trước khi thêm.");
    return;
  }
  match.field.push({id, stars:1, seal:false});
  save();
}
function fieldRows(stats) {
  $("slotsLeft").textContent = match.field.length + "/" + match.level + " quân";
  $("field").replaceChildren(...match.field.map((piece, i) => {
    const row = el("div", null, "unitRow");
    const name = units[piece.id];
    const stars = el("select");
    stars.setAttribute("aria-label", "Sao của " + name + " ở vị trí " + (i+1));
    for (const n of [1,2,3]) stars.add(new Option(n+"★",n));
    stars.value = piece.stars;
    stars.onchange = () => { piece.stars = Number(stars.value); save(); };
    row.append(el("strong", name), stars);
    if (carriers.includes(piece.id)) {
      const seal = button(piece.seal ? "Ấn ✓" : "+ Ấn", () => {
        if (!piece.seal && stats.assigned >= match.seals) {
          warn("Không còn Ấn trống. Kiểm tra số Ấn hoặc tháo Ấn từ quân khác.");
          return;
        }
        piece.seal = !piece.seal;
        save();
      });
      seal.setAttribute("aria-pressed", piece.seal);
      seal.setAttribute("aria-label", (piece.seal ? "Tháo" : "Gắn") + " Ấn cho " + name);
      row.append(seal);
    }
    const remove = button("×", () => { match.field.splice(i,1); save(); }, "remove");
    remove.setAttribute("aria-label", "Bỏ " + name + " khỏi sân");
    row.append(remove);
    return row;
  }));
  const left = match.seals - stats.assigned;
  $("carrierHelp").textContent = (match.seals ? "Đã gắn " + stats.assigned + "/" + match.seals + " Ấn. " : "") +
    (left ? "Chọn + Ấn cạnh Huân, SP Bạch Tàng Chủ hoặc Thanh Hành Đăng." :
      "Mỗi dòng là một quân trên sân. Quân dự bị không tính vào liên kết.");
}
function showAdvice(stats) {
  const tip = advice(match, stats);
  $("decision").textContent = tip.title;
  $("decision").dataset.step = tip.key;
  $("reason").textContent = tip.text;
  $("nativeCount").textContent = stats.natural + " / 6";
  $("markedCount").textContent = stats.marked > 2 ? "3 loại" : stats.marked + " / 2";
  $("trait").textContent = stats.tier === null ? "Kiểm tra" : stats.tier + " Phân Liệt";
  const gaps = [];
  if (stats.core) gaps.push("Đủ 6 loại tự nhiên và 2 loại mang Ấn.");
  if (stats.missing.length) gaps.push("Còn thiếu " + stats.missing.map(id => units[id]).join(", ") + ".");
  if (stats.marked < 2) gaps.push("Cần thêm " + (2 - stats.marked) + " loại mang Ấn.");
  if (stats.assigned > stats.marked) gaps.push("Ấn gắn trên bản sao không tăng số loại.");
  if (stats.tier === null) gaps.push("Khác khung chuẩn 6 + 2. Kiểm tra liên kết trong game.");
  $("gap").textContent = gaps.join(" ");
  const flex = [];
  if (match.seals >= 3 && stats.assigned < match.seals) flex.push("Có thể gắn Ấn thứ ba cho Bạch thứ hai để tăng liên động. Mốc cao nhất vẫn là 8.");
  if (match.shield && match.field.filter(u => u.id === "fox").length < 2) flex.push("Có Bạng Tinh, cân nhắc thêm SP Tam Vĩ Hồ để tận dụng khiên đầu trận.");
  if (stats.copies > 1 && stats.copies <= 4)
    flex.push("Nếu cả " + stats.copies + " Quý cùng đủ điều kiện, hướng dẫn dự kiến " +
      (stats.copies * 2) + " nhánh. Sát thương còn tùy giao tranh.");
  if (stats.shiki && stats.three === 3) flex.push("Với 3 quân 3★, hướng dẫn ghi nhận Quý tăng 15% HP và ATK cho đội.");
  if (!flex.length && stats.core && stats.assigned === 3) flex.push("Giữ Quý an toàn. Cân nhắc để một Bạch phía trước tạo thêm liên động.");
  if (!flex.length) flex.push("Ô thứ chín có thể dùng Quý 2★ dự bị, Hồ phụ, Bạch bổ sung hoặc Hắc Đồng Tử mạnh tùy tình huống.");
  $("flex").replaceChildren(el("strong","Linh hoạt"), el("p",flex.join(" ")));
}
function selectedRound() {
  return match.round ?? (match.seals >= 3 ? 31 : 28);
}
function board() {
  const round = selectedRound();
  const cells = referenceSlots(round, match.field);
  $("reference").textContent = "Vòng " + round + " · Cấp 9 · " + (round === 28 ? "2" : "3") + " Ấn";
  const root = $("diagram");
  root.replaceChildren();
  for (const [i, label] of ["Hàng trước · phía đối thủ", "Hàng sau"].entries()) {
    const row = el("div", null, "six");
    for (const cell of cells.slice(i*6, (i+1)*6)) {
      if (!cell) { row.append(el("span", "—", "vacant")); continue; }
      const {target, current} = cell;
      const name = units[target.id];
      const slot = button(null, () => deploy(target.id));
      if (current) slot.disabled = true;
      slot.title = current ? "Đang có " + name + " " + current.stars + "★" : "Thêm " + name + " lên sân";
      slot.setAttribute("aria-label", slot.title);
      slot.append(el("span", (current ? "✓ " : "+ ") + name),
        el("small", target.stars + "★" + (target.seal ? " · Ấn" : "")));
      row.append(slot);
    }
    root.append(el("h4", label), row);
  }
}
function shop(stats) {
  for (const b of $("shopList").children) b.setAttribute("aria-pressed", match.shop.includes(b.dataset.id));
  $("clearShop").hidden = !match.shop.length;
  const result = $("shopResult");
  const offers = shopHints(match, stats);
  if (!match.shop.length) result.textContent = "Đánh dấu các tên đang bán để xem quân phù hợp với khung 8 Phân Liệt.";
  else if (!offers.length) result.textContent = "Chưa có quân ưu tiên trong lượt này. Kiểm tra nhu cầu dự bị trước khi đổi lượt.";
  else {
    result.replaceChildren(...offers.map(o => el("span", units[o.id] + " · " + o.note)));
    if (match.seals < 2 || match.losing) result.append(el("small","Ưu tiên giữ máu và giữ vàng. Chỉ mua khi có ích cho đội đang chơi."));
    if (stats.missing.length === 1 && stats.marked === 2 && offers.some(o => o.id === stats.missing[0]))
      result.append(el("small","Nếu thiếu chút vàng để mở mốc 8, cân nhắc bán ngự hồn phụ. Giữ đồ quan trọng của chủ lực."));
  }
}
function render() {
  $("splitLevel").value = match.level;
  $("seals").value = match.seals;
  $("lastPick").hidden = match.seals >= 2;
  for (const k of ["losing","shield","exhausted"]) $(k).checked = match[k];
  $("round").value = match.round ?? "";
  const stats = inspectField(match.field);
  fieldRows(stats);
  showAdvice(stats);
  board();
  shop(stats);
}
function search() {
  const q = fold($("lookup").value);
  const knowledge = $("scope").value === "facts";
  const rows = knowledge ? facts : gaps.map(text => ["Còn mở", text]);
  const results = [];
  for (const [i, [grade, text]] of rows.entries()) {
    const key = (knowledge ? "PL-" : "R") + String(i + 1).padStart(knowledge ? 3 : 2, "0");
    if (fold(key + " " + grade + " " + text).includes(q)) results.push(note(key + " · " + grade, text));
  }
  $("results").replaceChildren(...(results.length ? results : [el("p","Không tìm thấy trong nhóm đã chọn.")]));
}

for (let i=4; i<=10; i++) $("splitLevel").add(new Option(i,i));
for (let i=0; i<=3; i++) $("seals").add(new Option(i === 3 ? "3 trở lên" : i,i));
$("splitLevel").onchange = () => {
  const level = Number($("splitLevel").value);
  if (level < match.field.length) {
    $("splitLevel").value = match.level;
    warn("Hãy bỏ bớt quân trên sân trước khi giảm cấp.");
    return;
  }
  match.level = level;
  save();
};
$("seals").onchange = () => {
  const n = Number($("seals").value);
  if (n < match.field.filter(u => u.seal).length) {
    $("seals").value = match.seals;
    warn("Hãy tháo bớt Ấn trên sân trước khi giảm tổng số Ấn.");
    return;
  }
  match.seals = n;
  if (n >= 2) match.exhausted = false;
  save();
};
for (const k of ["losing","exhausted","shield"]) $(k).onchange = () => { match[k] = $(k).checked; save(); };
$("round").onchange = () => { match.round = Number($("round").value) || null; save(); };
function replace(next) {
  if ((match.field.length || match.shop.length || match.seals || match.losing || match.shield || match.exhausted || match.opponent)
    && !confirm("Thay trạng thái trận 8 Phân Liệt đang theo dõi? Bảng riêng vẫn được giữ.")) return;
  match = next;
  $("opponent").selectedIndex = 0;
  showCounter();
  save();
}
$("loadExample").onclick = () => replace(example(selectedRound()));
$("newSplit").onclick = () => replace(freshSplit());
for (const [id, name] of Object.entries(units)) {
  $("addPiece").append(button(name, () => deploy(id)));
  const offer = button(name, () => {
    const at = match.shop.indexOf(id);
    if (at < 0) match.shop.push(id);
    else match.shop.splice(at,1);
    save();
  });
  offer.dataset.id = id;
  $("shopList").append(offer);
}
$("clearShop").onclick = () => { match.shop = []; save(); };
for (const [id, text] of gear) $("unitNotes").append(note(units[id],text));
for (const [name, text] of phases) $("phases").append(note(name,text));
for (const name of Object.keys(counters)) $("opponent").add(new Option(name,name));
function showCounter() {
  $("counter").textContent = counters[$("opponent").value];
}
if (Object.hasOwn(counters, match.opponent)) $("opponent").value = match.opponent;
$("opponent").onchange = () => { match.opponent = $("opponent").value; showCounter(); save(); };
showCounter();
$("lookup").oninput = search;
$("scope").onchange = search;
window.addEventListener("hashchange", route);
route();
render();
search();
