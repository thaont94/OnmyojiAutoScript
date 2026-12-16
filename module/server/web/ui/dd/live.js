import {currentTeams} from "./app.js";
import {LiveTracker, readLabels, liveAdvice, reserveCounts} from "./live-model.js";

import {teams as seasonTeams} from "./season-data.js";
import {resources, seasonAdvice} from "./season.js";
import {profile} from "./season-ui.js";

const $ = id => document.getElementById(id);
const tracker = new LiveTracker();
const frame = $("frame"), video = $("stream");
const ctx = frame.getContext("2d", {alpha:false});
const fields = {level:"Cấp", round:"Vòng", hp:"HP", gold:"Vàng", seals:"Ấn Phân Liệt", blades:"Ấn Đoạn Nhận", split:"Liên kết PL"};
let session = null;
let floating = null;
const pinGroup = document.createElement("optgroup");
pinGroup.label = "Theo dõi một đội hình";
for (const t of seasonTeams) pinGroup.append(new Option(t.id+" · "+t.name,t.id));
$("strategy").append(pinGroup);

function textNode(tag, text, doc = document) {
  const element = doc.createElement(tag);
  element.textContent = text;
  return element;
}
function error(text = "") {
  $("liveError").textContent = text;
  $("liveError").hidden = !text;
}
function status(label, active = false) {
  $("liveStatus").textContent = label;
  $("liveStatus").dataset.active = active;
}
function mini() {
  if (!floating || floating.closed) return;
  const d = floating.document;
  d.body.replaceChildren(textNode("small", "OAS  /  " + $("liveStatus").textContent, d),
    textNode("h2", $("liveTitle").textContent, d), textNode("p", $("liveTip").textContent, d),
    ...[...$("liveShop").children].filter(row => row.dataset.match).map(row => textNode("p",row.textContent,d)),
    ...[...$("liveBuys").children].map(row => textNode("strong", row.textContent, d)));
}
function show(title, tip, sample = {}, hints = [], plan = null) {
  $("liveTitle").textContent = title;
  $("liveTip").textContent = tip;
  $("metrics").replaceChildren(...Object.entries(fields).map(([key, label]) => {
    const metric = document.createElement("div");
    metric.dataset.metric = key;
    metric.append(textNode("span",label), textNode("strong",sample[key] ?? "—"));
    return metric;
  }));
  const reserve = reserveCounts(sample.bench);
  $("liveBench").replaceChildren(...Array.from(reserve, ([name,n]) =>
    textNode("span", n > 1 ? name + " ×" + n : name)));
  for (const [key,id] of [["field","liveField"],["shop","liveShop"]]) {
    $(id).replaceChildren(...(sample[key] || []).map(u => {
      const copies = key === "shop" && reserve.get(u.name);
      const position = u.cell == null ? "" : (u.cell < 6 ? "Trước " : "Sau ") + (u.cell%6+1) + " · ";
      const score = u.aiScore == null ? "" : " · AI " + (u.aiScore*100).toFixed(1) + "%";
      const chip = textNode("span", position + (u.slot ? "Ô " + u.slot + " · " : "") + u.name + score +
        (u.stars ? " " + u.stars + "★" : "") + (u.seal ? " · Ấn" : "") +
        (copies ? " · Dự bị có " + copies + " thẻ" : ""));
      if (copies) chip.dataset.match = "true";
      return chip;
    }));
  }
  const notes = {mountain:"Chu Ấn Thất Giác Sơn · chưa rõ lượt", bladeSeen:"Ấn Đoạn Nhận · chưa rõ số lượng"};
  const labels = (sample.resources || []).map(k => resources[k] || notes[k]);
  for (const trait of sample.traits || []) {
    const prefix = !sample.checkedTraits ? "Hệ " : sample.activeTraits?.includes(trait) ? "Đã kích hoạt · " :
      sample.inactiveTraits?.includes(trait) ? "Chưa kích hoạt · " : "Chưa rõ · ";
    labels.push(prefix + trait);
  }
  $("liveResources").replaceChildren(...labels.map(n => textNode("span",n)));
  $("liveReference").hidden = !plan;
  const ref = plan ? plan.team.id + plan.board.name : "";
  if ($("referenceBody").dataset.ref !== ref) {
    $("referenceBody").dataset.ref = ref;
    $("referenceBody").replaceChildren();
    if (plan) {
      $("referenceTitle").textContent = "Bàn tham khảo · " + plan.team.id + " · " + plan.team.name;
      profile($("referenceBody"),plan);
    }
  }
  $("liveBuys").replaceChildren(...hints.map(text => textNode("p",text)));
  mini();
}
function waiting(message) {
  show(message,"Chờ nhãn cấp, vòng, Phân Liệt hoặc tên quân hiện rõ trên màn hình.");
}
function actions(active) {
  $("startCapture").hidden = $("openMedia").hidden = active;
  $("stopCapture").hidden = !active;
  $("floatAdvice").hidden = !active || !window.documentPictureInPicture;
  $("pauseMedia").hidden = !active || session?.type !== "video";
  $("strategy").disabled = active;
}
function stop(message = "") {
  const old = session;
  session = null;
  if (old) {
    clearTimeout(old.timer);
    clearTimeout(old.expiry);
    old.abort.abort();
    old.stream?.getTracks().forEach(track => track.stop());
    if (old.url) URL.revokeObjectURL(old.url);
    old.image?.close();
  }
  video.onended = video.onerror = null;
  video.pause();
  video.srcObject = null;
  video.removeAttribute("src");
  video.load();
  tracker.reset();
  if (floating && !floating.closed) floating.close();
  floating = null;
  frame.width = frame.height = 1;
  frame.hidden = true;
  $("emptyFrame").hidden = false;
  $("speed").textContent = "";
  $("quality").textContent = "Ưu tiên cửa sổ nằm ngang, chữ rõ nét. Mỗi lần chỉ chia sẻ một cửa sổ.";
  actions(false);
  status("Chưa kết nối");
  error(message);
  show("Chưa có dữ liệu trận","Khi đọc được thông tin, trợ lý sẽ tự cập nhật gợi ý ở đây.");
}
function newSession(type) {
  stop();
  if (!["127.0.0.1","localhost","[::1]"].includes(location.hostname)) {
    error("Để xử lý hình ảnh tại máy, hãy mở OAS qua http://127.0.0.1:22267/tool/demon-duel#truc-tiep.");
    return null;
  }
  const custom = $("strategy").value === "custom";
  const teams = custom ? currentTeams() : [];
  if (custom && !teams.length) {
    error("Hãy nhập đội hình trong Bảng riêng hoặc chọn Tự chọn · Mùa 4.");
    return null;
  }
  session = {type, teams, strategy:$("strategy").value, abort:new AbortController(), failures:0};
  status("Đang kết nối");
  actions(true);
  $("pauseMedia").textContent = "Tạm dừng video";
  return session;
}

function overlay(boxes) {
  if (!$("boxes").checked) return;
  ctx.lineWidth = Math.max(2, frame.width / 640);
  ctx.strokeStyle = "#59ffc8";
  for (const b of boxes) ctx.strokeRect((b.x-b.w/2)*frame.width-2,(b.y-b.h/2)*frame.height-2,
    b.w*frame.width+4,b.h*frame.height+4);
}
function draw(source) {
  const w = source.videoWidth || source.width, h = source.videoHeight || source.height;
  if (!w || !h) return false;
  const scale = Math.min(1,1600/w,1000/h);
  frame.width = Math.round(w*scale);
  frame.height = Math.round(h*scale);
  ctx.drawImage(source,0,0,frame.width,frame.height);
  frame.hidden = false;
  $("emptyFrame").hidden = true;
  return true;
}
function processResult(active, result, ms) {
  const still = active.type === "image";
  const collected = result.collection || {};
  const collectionLabels = {active:"Đang lưu",waiting:"Chờ mẫu tiếp theo",full:"Đã đầy",
    error:"Không ghi được mẫu",off:"Đã tắt"};
  $("collectionStatus").textContent = (collectionLabels[collected.state] || "Chờ ô quân") +
    (collected.total != null ? " · " + collected.total + " mẫu" : "") +
    " · data/dd-training · tối đa 128 MB / 1.000 mẫu";
  const observed = readLabels(result.lines,active.teams);
  const state = tracker.observe(observed,performance.now(),still);
  active.boxes = observed.boxes || [];
  overlay(active.boxes);
  const backend = {CPU:"CPU",Dml:"GPU DirectML",CUDA:"GPU CUDA",idle:"Chờ ô quân",
    off:"Đã tắt",error:"Lỗi mô hình, đang dùng OCR"}[result.fieldDevice];
  $("speed").textContent = Math.round(ms) + " ms · " + frame.width + "×" + frame.height +
    (backend ? " · AI sân · " + backend : "");
  $("quality").textContent = (still ? "Ảnh tĩnh · Chỉ đọc một lần. " : "Đối chiếu hai lần đọc liên tiếp. ") +
    "Dấu — là chưa rõ. Số thẻ dự bị có thể thiếu và không cho biết số sao.";
  status(still ? "Ảnh tĩnh" : video.paused ? "Đã tạm dừng" : "Đang đọc",true);
  if (!state.visible) {
    if (state.reason === "ended") show("Trận đã kết thúc","Đã dừng gợi ý mua quân. Chờ trận tiếp theo.");
    else if (state.reason === "choice") waiting("Đang chọn phù chú, chờ xác nhận tài nguyên");
    else if (state.reason === "draft") waiting("Đang chọn thức thần, chờ trở về bàn cờ");
    else if (state.reason === "spectator") waiting("Đang xem đối thủ");
    else if (state.reason === "checking") waiting("Đang đối chiếu khung hình");
    else waiting("Chưa nhận ra thông tin trận");
  } else {
    const guide = ["split","custom"].includes(active.strategy) ? liveAdvice(state,active.teams) :
      seasonAdvice(state,active.strategy === "auto" ? "" : active.strategy);
    show(guide.title,guide.text,state,guide.hints,guide.plan);
  }
  clearTimeout(active.expiry);
  if (!still) active.expiry = setTimeout(() => {
    if (session === active && !video.paused) {
      tracker.reset();
      status("Đang chờ ảnh");
      waiting("Tạm ngừng gợi ý vì ảnh đã cũ");
    }
  },5500);
}

// Only one frame in flight. Drop late results when a source ends or is replaced.
async function scan(active) {
  if (active !== session || active.busy) return;
  clearTimeout(active.timer);
  const still = active.type === "image";
  if (!still && video.paused) return;
  active.busy = true;
  const start = performance.now();
  let timeout;
  try {
    if (!still && (video.readyState < 2 || active.stream?.getVideoTracks()[0]?.muted ||
        (active.type === "window" && video.currentTime === active.lastTime))) {
      tracker.reset();
      waiting("Đang chờ cửa sổ game");
      return;
    }
    active.lastTime = video.currentTime;
    if (!draw(active.image || video)) return;
    const blob = await new Promise(resolve => frame.toBlob(resolve,"image/jpeg",.92));
    if (session !== active) return;
    if (!blob) throw Error("Không lấy được khung hình.");
    const abort = new AbortController();
    const cancel = () => abort.abort();
    active.abort.signal.addEventListener("abort",cancel,{once:true});
    timeout = setTimeout(cancel,12500);
    let response, data;
    try {
      response = await fetch("/tool/demon-duel/read", {
        method:"POST", headers:{"x-dd-collect": $("collectSamples").checked ? "1" : "0"}, body:blob, signal:abort.signal, cache:"no-store", redirect:"error", mode:"same-origin"
      });
      data = await response.json();
    } finally { active.abort.signal.removeEventListener("abort",cancel); }
    if (active !== session) return;
    if (!response.ok) {
      if ([403,413,415,422,503].includes(response.status)) { stop(data.detail); return; }
      throw Error(data.detail || "OCR tạm thời bận.");
    }
    active.failures = 0;
    error();
    processResult(active,data,performance.now() - start);
  } catch (e) {
    if (active !== session) return;
    tracker.reset();
    const message = e.name === "AbortError" ? "OCR phản hồi quá chậm." :
      e instanceof TypeError ? "Không kết nối được với máy chủ OAS." : e.message;
    if (++active.failures >= 3) { stop(message); return; }
    if (still) active.timer = setTimeout(() => scan(active),1100);
    status("Đang thử lại");
    waiting(message);
  } finally {
    clearTimeout(timeout);
    active.busy = false;
    if (session === active && !still && !video.paused) {
      const interval = active.failures ? 1800 : Math.max(80,900-(performance.now()-start));
      active.timer = setTimeout(() => scan(active),interval);
    }
  }
}
async function play(active) {
  video.onended = () => { if (session === active) stop(); };
  video.onerror = () => { if (session === active) stop("Không phát được nguồn hình. Hãy thử video MP4 hoặc WebM."); };
  await video.play();
  if (session !== active) return;
  status("Đang đọc",true);
  waiting("Đang đọc khung hình đầu tiên");
  scan(active);
}
$("startCapture").onclick = async () => {
  const active = newSession("window");
  if (!active) return;
  if (!navigator.mediaDevices?.getDisplayMedia) {
    stop("Trình duyệt chưa hỗ trợ chia sẻ cửa sổ. Thử Chrome hoặc Edge trên máy tính.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video:{displaySurface:"window",frameRate:{ideal:3,max:5}}, audio:false,
      selfBrowserSurface:"exclude",monitorTypeSurfaces:"exclude",surfaceSwitching:"exclude"
    });
    if (session !== active) { stream.getTracks().forEach(t => t.stop()); return; }
    active.stream = stream;
    const track = stream.getVideoTracks()[0];
    if (track.getSettings().displaySurface === "monitor") {
      stop("Hãy chọn riêng cửa sổ game để tránh chia sẻ toàn màn hình.");
      return;
    }
    track.onended = () => { if (session === active) stop(); };
    video.srcObject = stream;
    await play(active);
  } catch (e) {
    if (session === active) stop(e.name === "NotAllowedError" ? "Chưa được cấp quyền chia sẻ cửa sổ." :
      "Không mở được nguồn hình. Kiểm tra quyền chia sẻ cửa sổ của trình duyệt.");
  }
};
$("openMedia").onclick = () => $("mediaFile").click();
$("mediaFile").onchange = async () => {
  const file = $("mediaFile").files[0];
  $("mediaFile").value = "";
  if (!file) return;
  const active = newSession(file.type.startsWith("image/") ? "image" : "video");
  if (!active) return;
  try {
    if (active.type === "image") {
      const image = await createImageBitmap(file);
      if (active !== session) { image.close(); return; }
      active.image = image;
      scan(active);
    } else {
      active.url = URL.createObjectURL(file);
      video.src = active.url;
      await play(active);
    }
  } catch { if (active === session) stop("Không mở được ảnh hoặc video đã chọn."); }
};
$("pauseMedia").onclick = async () => {
  const active = session;
  if (!active || active.type !== "video") return;
  if (video.paused) {
    try { await play(active); $("pauseMedia").textContent = "Tạm dừng video"; }
    catch { if (active === session) stop("Không thể tiếp tục video."); }
  } else {
    video.pause();
    clearTimeout(active.timer);
    status("Đã tạm dừng");
    $("pauseMedia").textContent = "Tiếp tục video";
    mini();
  }
};
$("boxes").onchange = () => {
  if (session?.image && draw(session.image)) overlay(session.boxes || []);
};
$("stopCapture").onclick = () => stop();
$("floatAdvice").onclick = async () => {
  if (floating && !floating.closed) { floating.focus(); return; }
  const active = session;
  try {
    const popup = await documentPictureInPicture.requestWindow({width:385,height:240});
    if (active !== session) { popup.close(); return; }
    floating = popup;
    const d = popup.document;
    d.head.append(textNode("style", "body{font:14px/1.45 Segoe UI,Arial,sans-serif;margin:17px;background:#123f3c;color:white}h2{margin:4px 0;font-size:19px}p{margin:6px 0}small,strong{color:#b8edd9}strong{display:block}",d));
    mini();
  } catch { error("Không mở được cửa sổ nổi. Bạn vẫn có thể xem gợi ý ở thẻ này."); }
};
window.addEventListener("pagehide", () => stop());
window.addEventListener("hashchange", () => { if (location.hash !== "#truc-tiep" && session) stop(); });
stop();
