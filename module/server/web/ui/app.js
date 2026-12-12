const $ = id => document.getElementById(id);
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
};
const path = (...parts) => "/" + parts.map(encodeURIComponent).join("/");
const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
let labels, menu, socket, state, schedule, requestId = 0, toastTimer;
const translate = key => Object.hasOwn(labels, key) ? labels[key] : key;
const groupLabel = key => key.replace(/^(.+?)_(\d+)$/, (_, group, index) => translate(group) + " " + index);
const active = () => $("profile").value;
const current = () => location.hash.slice(1) || "Overview";

async function api(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
function notice(message = "") {
  $("notice").textContent = message;
  $("notice").hidden = !message;
}
function drawer(open) {
  $("sidebar").classList.toggle("open", open);
  $("hamburger").setAttribute("aria-expanded", open);
  $("shade").hidden = !open;
}

function link(task) {
  const a = node("a", translate(task));
  a.href = "#" + task;
  if (task === current()) a.setAttribute("aria-current", "page");
  return a;
}
function navigation() {
  const search = fold($("search").value.trim());
  const nav = $("tasks");
  nav.replaceChildren();
  if (!search) nav.append(link("Overview"));
  else if ("demon duel dd tro ly".includes(search)) {
    const dd = node("a", "Demon Duel");
    dd.href = $("demonDuel").href;
    dd.target = "_blank";
    dd.rel = "noopener";
    nav.append(dd);
  }
  for (const [group, tasks] of Object.entries(menu)) {
    const matches = tasks.filter(key => fold(translate(key) + " " + key + " " + translate(group)).includes(search));
    if (!matches.length) continue;
    const list = node("details");
    list.open = Boolean(search) || tasks.includes(current()) || (current() === "Overview" && group === "Script");
    list.append(node("summary", group === "Script" ? "Thiết lập" : translate(group)), ...matches.map(link));
    nav.append(list);
  }
  if (!nav.childElementCount) nav.append(node("p", "Không tìm thấy nhiệm vụ."));
}

function renderSchedule() {
  if (!schedule) return;
  const running = schedule.running?.name ? [schedule.running] : [];
  const queued = [...running, ...schedule.pending];
  const next = queued[0] || schedule.waiting[0];
  $("next").textContent = next ? (state === 1 && running.length ? "Đang chạy · " : "Kế tiếp · ") +
    translate(next.name) : "Chưa có nhiệm vụ nào được bật.";
  function list(id, jobs, empty) {
    $(id).replaceChildren();
    if (!jobs.length) $(id).append(node("p", empty));
    for (const job of jobs) {
      const row = link(job.name);
      row.className = "job";
      if (id === "waiting") row.append(node("time", job.next_run));
      $(id).append(row);
    }
  }
  list("running", state === 1 ? running : [], "Không có nhiệm vụ đang chạy.");
  list("pending", state === 1 ? schedule.pending : queued, "Hàng đợi trống.");
  list("waiting", schedule.waiting, "Chưa có lịch tiếp theo.");
}
function status(value) {
  state = value;
  $("state").textContent = ["Đã dừng", "Đang chạy", "Có lỗi", "Đang cập nhật"][value] ??
    (value === -1 ? "Mất kết nối" : "Đang kết nối");
  $("state").className = value === 1 ? "live" : [-1, 2].includes(value) ? "off" : "";
  $("run").disabled = ![0, 1, 2].includes(value);
  $("run").textContent = value === 1 ? "Dừng" : "Bắt đầu";
  $("run").classList.toggle("stop", value === 1);
  renderSchedule();
}
function send(command) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(command);
}
function connect() {
  sessionStorage.setItem("oas.profile", active());
  socket?.close();
  schedule = null;
  status(null);
  $("log").textContent = "";
  $("next").textContent = "Đang tải lịch…";
  for (const id of ["running", "pending", "waiting"]) $(id).replaceChildren();
  const url = new URL(path("ws", active()), location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const client = socket = new WebSocket(url);
  client.onmessage = event => {
    if (client !== socket) return;
    let data;
    try { data = JSON.parse(event.data); } catch { /* Plain text log */ }
    if (typeof data?.state === "number") status(data.state);
    else if (data?.schedule) {
      schedule = data.schedule;
      renderSchedule();
    } else {
      const log = $("log");
      log.textContent = (log.textContent + event.data + "\n").slice(-64000);
      log.scrollTop = log.scrollHeight;
    }
  };
  client.onclose = () => {
    if (client !== socket) return;
    status(-1);
    setTimeout(() => { if (client === socket) connect(); }, 4000);
  };
}

function editor(field) {
  let input = node("input");
  if (field.name === "launch_instance") {
    input = node("button", "Mở trò chơi");
    input.value = "true";
  } else if (field.enumEnum) {
    input = node("select");
    for (const value of field.enumEnum) {
      const label = field.name === "green_mark_type" && value === "name" ? "Theo tên" : translate(String(value));
      input.add(new Option(label, value));
    }
  } else if (field.type === "multi_line") {
    input = node("textarea");
    input.spellcheck = false;
  } else {
    input.type = {boolean: "checkbox", integer: "number", number: "number", time: "time",
      date_time: "datetime-local"}[field.type] || "text";
    if (field.name === "password") input.type = "password";
    if (field.type === "number") input.step = "any";
    if (field.type === "time" || field.type === "date_time") input.step = "1";
    if (field.type === "time_delta") {
      input.pattern = "[0-9]{2} ([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]";
      input.title = "Ngày giờ:phút:giây, ví dụ 01 00:30:00";
    }
    input.required = ["time", "date_time", "time_delta", "integer", "number"].includes(field.type);
  }
  return input;
}
function read(input) {
  if (input.type === "checkbox") return String(input.checked);
  if (input.type === "time" || input.type === "datetime-local") {
    const value = input.value.replace("T", " ");
    return value.split(":").length === 2 ? value + ":00" : value;
  }
  return input.value;
}
function fieldRow(profile, task, group, field) {
  const input = editor(field);
  const action = input.tagName === "BUTTON";
  const row = node("div", null, "field");
  const description = node("div");
  const label = node("label", translate(field.name));
  label.htmlFor = input.id = group + "-" + field.name;
  description.append(label);
  const help = translate(field.description || "");
  if (help && help !== label.textContent) {
    const hint = node("small", help);
    hint.id = input.id + "-help";
    input.setAttribute("aria-describedby", hint.id);
    description.append(hint);
  }
  if (field.type === "time_delta") description.append(node("small", input.title));
  row.append(description, input);
  const reset = () => {
    if (input.type === "checkbox") input.checked = field.value === true || field.value === "true";
    else if (!action) input.value = field.value ?? "";
  };
  reset();
  input.addEventListener(action ? "click" : "change", async () => {
    if (!input.reportValidity()) {
      notice("Giá trị không hợp lệ. Hãy kiểm tra lại mục “" + label.textContent + "”.");
      return;
    }
    const payload = read(input);
    input.disabled = true;
    try {
      const ok = await api(path(profile, task, group, field.name, "value") + "?types=" + field.type, {
        method: "PUT", headers: {"Content-Type": "application/json"}, body: JSON.stringify({payload})
      });
      if (!ok) throw new Error("Rejected");
      field.value = payload;
      if (active() !== profile) return;
      notice();
      $("saved").textContent = action ? "Đã gửi yêu cầu mở trò chơi" : "Đã lưu thay đổi";
      $("saved").hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { $("saved").hidden = true; }, 2200);
      if (group === "scheduler" || field.name === "reset_task_datetime_enable") send("get_schedule");
      if (["md_strategy_count", "invite_info_count", "sup_account_count"].includes(field.name)) showPage();
    } catch {
      reset();
      notice("Không lưu được mục “" + label.textContent + "”. Hãy kiểm tra giá trị và kết nối.");
    } finally {
      input.disabled = false;
    }
  });
  return row;
}
async function showPage() {
  const id = ++requestId;
  const profile = active();
  const task = current();
  const group = Object.keys(menu).find(key => menu[key].includes(task));
  if (!group && task !== "Overview") {
    location.hash = "Overview";
    return;
  }
  notice();
  $("search").value = "";
  navigation();
  drawer(false);
  window.scrollTo(0, 0);
  $("category").textContent = group ? (group === "Script" ? "Thiết lập" : translate(group)) : "Bảng điều khiển";
  $("title").textContent = translate(task);
  document.title = translate(task) + " · " + profile + " · OAS";
  $("overview").hidden = !!group;
  $("settings").hidden = !group;
  if (!group) {
    send("get_schedule");
    return;
  }
  const settings = $("settings");
  settings.textContent = "Đang tải thiết lập…";
  try {
    const groups = await api(path(profile, task, "args"));
    if (id !== requestId) return;
    settings.replaceChildren();
    for (const [key, fields] of Object.entries(groups)) {
      const block = node("details");
      block.open = true;
      const name = translate(groupLabel(key));
      block.append(node("summary", name), ...fields.map(f => fieldRow(profile, task, key, f)));
      settings.append(block);
    }
    if (!settings.childElementCount) settings.textContent = "Nhiệm vụ này chưa có thiết lập.";
  } catch {
    if (id !== requestId) return;
    settings.replaceChildren();
    notice("Không tải được thiết lập. Hãy bấm Làm mới để thử lại.");
  }
}
function profiles(names, selected) {
  $("profile").replaceChildren(...names.map(name => new Option(name, name)));
  if (names.includes(selected)) $("profile").value = selected;
  connect();
  showPage();
}

$("add").onclick = async () => {
  try {
    const names = await api("/config_all");
    $("newName").value = await api("/config_new_name");
    $("source").replaceChildren(...names.map(name => new Option(name === "template" ? "Mẫu mặc định" : name, name)));
    $("copyError").textContent = "";
    $("newProfile").showModal();
  } catch { notice("Không tải được danh sách cấu hình."); }
};
$("copy").onsubmit = async event => {
  event.preventDefault();
  const name = $("newName").value;
  if ([...$("source").options].some(o => o.value.toLowerCase() === name.toLowerCase())) {
    $("copyError").textContent = "Tên này đã tồn tại.";
    return;
  }
  $("create").disabled = true;
  try {
    const params = new URLSearchParams({ file: name, template: $("source").value });
    const names = await api("/config_copy?" + params, {method: "POST"});
    if (!names.includes(name)) throw new Error("Missing profile");
    $("newProfile").close();
    profiles(names, name);
  } catch { $("copyError").textContent = "Không tạo được cấu hình."; }
  finally { $("create").disabled = false; }
};
$("cancel").onclick = () => $("newProfile").close();
$("profile").onchange = () => { connect(); showPage(); };
$("run").onclick = () => {
  $("run").disabled = true;
  send(state === 1 ? "stop" : "start");
};
$("clear").onclick = () => { $("log").textContent = ""; };
$("search").oninput = navigation;
$("hamburger").onclick = () => drawer(true);
$("shade").onclick = () => drawer(false);
$("sidebar").onclick = event => { if (event.target.closest("a")) drawer(false); };
document.addEventListener("keydown", event => { if (event.key === "Escape") drawer(false); });
$("reload").onclick = () => location.reload();

async function init() {
  const [translations, tasks, names] = await Promise.all([
    api("/home/additional_translate"), api("/script_menu"), api("/config_list")
  ]);
  labels = translations["vi-VN"];
  menu = tasks;
  profiles(names, sessionStorage.getItem("oas.profile"));
  window.addEventListener("hashchange", showPage);
}
init().catch(() => notice("Không thể kết nối với OAS. Kiểm tra máy chủ rồi bấm Làm mới."));
