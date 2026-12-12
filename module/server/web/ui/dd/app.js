import {fold, identity, isSlot, parseTeams, promptText, recommend} from "./model.js";

const $ = id => document.getElementById(id);
const make = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
};
const button = (label, handle, cls) => {
  const b = make("button", label, cls);
  b.onclick = handle;
  return b;
};
const demo = `| Đội hình | Cấp | Điều kiện | Hàng trước | Hàng sau | Chủ lực | Nâng sao | Ngự hồn | Cách chơi |
|---|---|---|---|---|---|---|---|---|
| Mẫu 1 · Phòng thủ | 3 | | Quân A, Quân B, - | -, Quân C, - | Quân C | Ưu tiên quân C | Trang bị mẫu cho A | Chọn các quân đang có rồi đánh dấu quân trong cửa hàng. |
| Mẫu 2 · Tấn công | 4 | Vật phẩm X | Quân A, -, Quân A | -, Quân D, Quân E | Quân D | Nâng quân D trước | | Đội mẫu này cần hai bản sao quân A. |`;
const storageKey = "oas.demonDuel.v1";
const modes = {owned:"Quân đang có", shop:"Cửa hàng", items:"Điều kiện đã có"};
const fresh = () => ({level:null, owned:[], shop:[], items:[], pin:null});
let source = "", teams = [], match = fresh(), mode = "owned", simulated = false;
function message(id, text = "") {
  $(id).textContent = text;
  $(id).hidden = !text;
}
function save() {
  if (simulated) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify({source, match}));
    message("status");
  } catch { message("status", "Không lưu được vào trình duyệt. Hãy giữ lại bảng gốc trước khi đóng trang."); }
}
function openImport() {
  $("play").hidden = $("manage").hidden = true;
  $("importer").hidden = false;
  $("cancel").hidden = !teams.length;
  $("forget").hidden = !source;
  $("source").value = source;
  $("apply").textContent = source ? "Cập nhật đội hình" : "Nhập đội hình";
  $("demo").hidden = !!source;
  message("error");
  message("status");
  window.scrollTo(0, 0);
}
function play() {
  $("play").hidden = $("manage").hidden = false;
  $("importer").hidden = true;
  $("count").textContent = teams.length + " đội hình · " + (simulated ? "Dữ liệu mẫu" : "Dữ liệu của bạn");
  $("level").value = match.level || "";
  message("status", simulated ? "Đang dùng ví dụ giả định. Mở Dữ liệu DD để nhập chiến thuật của bạn." : "");
  selectMode("owned");
  update();
  window.scrollTo(0, 0);
}
function apply(isDemo) {
  const raw = isDemo ? demo : $("source").value.trim();
  let parsed;
  try { parsed = parseTeams(raw); }
  catch (e) { message("error", e.message); return; }
  if (source && raw === source) { play(); return; }
  if (source && !confirm("Thay bảng hiện tại và bắt đầu trận mới?")) return;
  teams = parsed;
  simulated = isDemo;
  match = fresh();
  source = simulated ? "" : raw;
  if (simulated) {
    match.level = 3;
    match.owned = ["Quân A", "Quân C"];
    match.shop = ["Quân B", "Quân D"];
  }
  play();
  save();
}

function selectMode(next) {
  mode = next;
  for (const b of $("modes").children) b.setAttribute("aria-pressed", b.dataset.mode === mode);
  $("search").value = "";
  $("search").placeholder = mode === "items" ? "Tìm điều kiện…" : "Tìm quân…";
  catalog();
}
function add(key, name) {
  if (match[key].length >= 100) { message("status", "Đã đạt giới hạn 100 lựa chọn."); return; }
  match[key].push(name);
  update();
  save();
}
function catalog() {
  const query = fold($("search").value);
  const names = teams.flatMap(t => mode === "items" ? t.needs : t.units);
  const unique = [...new Map(names.map(n => [identity(n), n])).values()].sort((a,b) => a.localeCompare(b,"vi"));
  const choices = unique.filter(n => fold(n).includes(query)).map(n => button(n, () => add(mode,n)));
  $("catalog").replaceChildren(...choices);
  if (!choices.length) $("catalog").append(make("p", query ? "Không tìm thấy." : "Bảng không có điều kiện bắt buộc.", "hint"));
}
function groups() {
  $("groups").replaceChildren();
  for (const [key, label] of Object.entries(modes)) {
    const head = make("div", undefined, "bar");
    head.append(button(label, () => { selectMode(key); $("search").focus(); }, "link"));
    if (match[key].length) {
      head.append(button(key === "shop" ? "Đổi lượt" : "Bỏ hết", () => {
        match[key] = [];
        selectMode(key);
        update();
        save();
      }, "link right dim"));
    }
    const row = make("div", undefined, "chips");
    match[key].forEach((n,i) => {
      const remove = button(n + " ×", () => {
        match[key].splice(i,1);
        update();
        save();
      }, "chip");
      remove.setAttribute("aria-label", "Bỏ " + n + " khỏi " + label);
      row.append(remove);
    });
    if (!row.childElementCount) row.append(button("+ Thêm", () => { selectMode(key); $("search").focus(); }, "empty"));
    $("groups").append(head, row);
  }
}

function describe(plan) {
  const {team:t, found, missing, unmet, buy, levels} = plan;
  const root = $("detail");
  const head = make("div", undefined, "bar");
  head.append(make("h2", t.name));
  if (t.level) head.append(make("span", "Cấp " + t.level, "right badge"));
  root.replaceChildren(head);
  const warnings = [];
  if (unmet.length) warnings.push("Thiếu điều kiện — " + unmet.join(", "));
  if (levels) warnings.push("Cần lên thêm " + levels + " cấp.");
  if (warnings.length) root.append(make("p", warnings.join(" · "), "warning"));
  if (t.needs.length && !unmet.length) root.append(make("p","Đủ điều kiện — " + t.needs.join(", "), "hint"));
  const action = make("section", undefined, "action");
  action.append(make("h3", buy.length ? "Có thể mua ngay" : missing.length ? "Quân cần tìm" : "Đã đủ quân"));
  if (buy.length) {
    const choices = make("div", undefined, "chips");
    for (const n of buy) {
      choices.append(button("+ " + n, () => {
        const index = match.shop.findIndex(s => identity(s) === identity(n));
        if (index < 0 || match.owned.length >= 100) return;
        match.shop.splice(index,1);
        add("owned",n);
      }));
    }
    action.append(choices, make("p","Bấm sau khi mua trong game để chuyển quân sang danh sách đã có.", "hint"));
  }
  if (missing.length && !buy.length) action.append(make("p", missing.join(", ")));
  if (buy.length && buy.length < missing.length)
    action.append(make("p", "Chưa có trong cửa hàng — " + plan.unavailable.join(", ")));
  root.append(action);

  let pos = 0;
  function line(title, slots) {
    if (!slots.length) return;
    const row = make("div", undefined, "slots");
    const width = Math.max(t.front.length, t.back.length);
    row.style.setProperty("--size", width || Math.min(6, slots.length));
    if (width > 6) row.classList.add("wide");
    for (const name of slots) {
      if (!isSlot(name)) { row.append(make("div","—","slot empty")); continue; }
      const held = found[pos++];
      const slot = button((held ? "✓ " : "+ ") + name, () => {
        if (!held) { add("owned", name); return; }
        const at = match.owned.findIndex(n => identity(n) === identity(name));
        if (at >= 0) match.owned.splice(at,1);
        update();
        save();
      }, "slot");
      slot.setAttribute("aria-pressed", held);
      row.append(slot);
    }
    root.append(make("h4",title), row);
  }
  if ([...t.front,...t.back].some(isSlot)) {
    line("Hàng trước",t.front);
    line("Hàng sau",t.back);
  } else line("Quân trong đội",t.units);
  root.append(make("p","Bấm vào quân để đánh dấu đã có hoặc bỏ chọn.", "hint"));
  for (const [label, text] of [["Chủ lực",t.carry],["Nâng sao",t.stars],["Ngự hồn",t.souls],["Cách chơi",t.guide]]) {
    if (!text) continue;
    const note = make("div", undefined, "note");
    note.append(make("strong",label),make("p",text));
    root.append(note);
  }
}

function update() {
  groups();
  const plans = recommend(teams, match);
  const selected = plans.find(p => p.team.name === match.pin) || plans[0];
  $("auto").hidden = !match.pin;
  const top = $("teams").scrollTop;
  $("teams").replaceChildren(...plans.map(plan => {
    const t = plan.team;
    const tab = button(t.name, () => {
      match.pin = t.name;
      update();
      save();
    });
    const summary = [(t.units.length - plan.missing.length) + "/" + t.units.length + " quân"];
    if (plan.unmet.length) summary.push("Thiếu " + plan.unmet.length + " điều kiện");
    else if (plan.levels) summary.push("Cần cấp " + t.level);
    else if (plan.buy.length) summary.push("Mua được " + plan.buy.length);
    tab.append(make("small",summary.join(" · ")));
    tab.setAttribute("aria-pressed", plan === selected);
    return tab;
  }));
  $("teams").scrollTop = match.pin ? top : 0;
  describe(selected);
}

$("prompt").textContent = promptText;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(promptText);
    $("copy").textContent = "Đã sao chép";
    setTimeout(() => { $("copy").textContent = "Sao chép yêu cầu"; }, 2000);
  } catch {
    $("prompt").parentElement.open = true;
    window.getSelection().selectAllChildren($("prompt"));
    message("error","Hãy nhấn Ctrl+C để sao chép nội dung đã chọn.");
  }
};
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file) return;
  $("file").value = "";
  if (file.size > 512000) { message("error","Tệp vượt quá 500 KB."); return; }
  try { $("source").value = await file.text(); message("error"); }
  catch { message("error","Không đọc được tệp. Hãy dán nội dung trực tiếp."); }
};
$("choose").onclick = () => $("file").click();
$("apply").onclick = () => apply(false);
$("demo").onclick = () => apply(true);
$("manage").onclick = openImport;
$("cancel").onclick = play;
$("forget").onclick = () => {
  if (!confirm("Xóa bảng DD và trận hiện tại khỏi trình duyệt này?")) return;
  try { localStorage.removeItem(storageKey); }
  catch { message("error","Trình duyệt không cho phép xóa dữ liệu."); return; }
  source = "";
  teams = [];
  simulated = false;
  match = fresh();
  openImport();
};
$("reset").onclick = () => {
  if (!confirm("Bắt đầu trận mới và giữ nguyên bảng đội hình?")) return;
  match = fresh();
  play();
  save();
};
$("auto").onclick = () => { match.pin = null; update(); save(); };
$("search").oninput = catalog;
$("search").onkeydown = e => {
  if (e.key === "Enter") $("catalog").querySelector("button")?.click();
};
for (const b of $("modes").children) b.onclick = () => selectMode(b.dataset.mode);
for (let i=1; i<=99; i++) $("level").add(new Option(i,i));
$("level").onchange = () => { match.level = Number($("level").value) || null; update(); save(); };

try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (stored) {
    if (typeof stored.source !== "string") throw Error();
    const parsed = parseTeams(stored.source);
    if (!Object.keys(modes).every(k => Array.isArray(stored.match[k]) && stored.match[k].length <= 100 &&
      stored.match[k].every(s => typeof s === "string"))) throw Error();
    source = stored.source;
    teams = parsed;
    match = stored.match;
    play();
  } else openImport();
} catch {
  openImport();
  message("error","Không đọc được bản lưu. Bạn vẫn có thể nhập lại bảng từ DD.");
}

// Live mode may read the user's catalog. It never shares or updates the manual match.
export function currentTeams() {
  return simulated ? [] : teams;
}
