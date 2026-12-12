import {teams,chapters,terms,experiments,timeline} from "./season-data.js";
import {resources,conditions,variants,seasonAdvice} from "./season.js";
import {facts,gaps} from "./research.js";
import {fold} from "./model.js";

const $ = id => document.getElementById(id);
const el = (tag,text,cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const group = (parent,title) => {
  const box = el("details");
  box.append(el("summary",title));
  parent.append(box);
  return box;
};

function blocks(parent, data) {
  for (const part of data) {
    if (typeof part === "string") { parent.append(el("p",part)); continue; }
    const wrap = el("div",null,"sTable");
    const table = el("table");
    part.forEach((row,i) => {
      const tr = el("tr");
      for (const cell of row) tr.append(el(i ? "td" : "th",cell));
      table.append(tr);
    });
    wrap.append(table);
    parent.append(wrap);
  }
}

function showBoard(target,b,team) {
  target.replaceChildren();
  for (let i=0;i<12;i+=6) {
    const row = el("div",null,"sRow");
    for (let j=i;j<i+6;j++) {
      const name = b.slots[j], unit = b.pieces?.[j];
      const card = el("div",null,name === "—" ? "free" : team.carry.split(" · ").includes(name) ? "core" : "");
      card.append(el("small",String(j+1)),el("span",name));
      if (unit) card.append(el("strong",unit.stars+"★"+(unit.seal ? " · Ấn":"")));
      row.append(card);
    }
    target.append(el("h4",i ? "Hàng sau" : "Hàng trước"),row);
  }
  target.append(el("p","Cấp "+b.level+" · "+b.evidence+" · "+b.note,"hint"));
}

export function profile(target,{team,board}) {
  const {id,loadout:g} = team;
  const head = el("div",null,"bar");
  head.append(el("h3",team.name+" · Cấp "+team.level));
  const select = el("select",null,"right");
  select.setAttribute("aria-label","Biến thể đội hình "+id);
  const list = variants(team);
  list.forEach((b,i) => select.add(new Option(b.name,String(i))));
  select.value = String(list.findIndex(b => b.name === board.name));
  if (list.length > 1) head.append(select);
  const diagram = el("div");
  select.onchange = () => showBoard(diagram,list[select.value],team);
  select.onchange();
  target.replaceChildren(head,el("p","Chủ lực · "+team.carry,"hint"),diagram);
  target.append(el("p",team.style+" · "+team.souls,"sNote"));
  const order = group(target,"Nâng sao và phân bổ ngự hồn");
  order.append(el("p",g.note));
  blocks(order,[[["Quân","Mục tiêu","Cách chơi"],...g.stars.map(([name,...rest])=>[name.replaceAll("|",", "),...rest])]]);
  if (g.souls.length) blocks(order,[[["Quân","Ngự hồn","Lý do","Nguồn"],
    ...g.souls.map(([n,names,note,grade])=>[n.replaceAll("|",", "),names.join(", "),note,grade])]]);
  const doc = group(target,"Vận hành, cơ chế và đối đầu · trang "+team.page);
  blocks(doc,chapters[team.chapter-1].blocks);
  if (id === "C02") {
    const link = el("a","Mở bàn 8 Phân Liệt chuyên sâu");
    link.href = "#8pl";
    target.append(link);
  }
}

function render(pin = "") {
  const s = {level:Number($("seasonLevel").value) || null, seals:Number($("seasonSeals").value),
    blades:Number($("seasonBlades").value),poor:$("seasonRisk").checked,exhausted:$("seasonSpent").checked,
    resources:[...$("resourceChoices").querySelectorAll('[aria-pressed="true"]')].map(b=>b.value)};
  const result = seasonAdvice(s,pin);
  const {plan,ranked} = result;
  $("readyCount").textContent = ranked.filter(p=>p.ready).length+" hướng có thể chơi";
  $("seasonList").replaceChildren(...ranked.map(p => {
    const {team:t} = p;
    const b = el("button");
    b.dataset.team = t.id;
    b.setAttribute("aria-pressed",p === plan);
    const tag = el("span",t.tier,"tier");
    b.append(tag,el("strong",t.id+" · "+t.name),el("small",
      (p.ready ? "Có thể chơi" : "Cần kiểm tra")+" · "+conditions[t.id]));
    b.onclick = () => {
      render(t.id);
      if (innerWidth <= 800) $("profile").scrollIntoView({block:"start"});
    };
    return b;
  }));
  const coach = el("div",null,"coach");
  coach.append(el("div",pin ? "Đang xem · "+pin : "Gợi ý mùa 4","tag"),el("h2",result.title),el("p",result.text));
  if (pin) {
    const back = el("button","Quay lại gợi ý");
    back.onclick = () => render();
    coach.append(back);
  }
  const box = el("div",null,"panel sProfile");
  profile(box,plan);
  $("profile").replaceChildren(coach,box);
}
for (const [id,values] of [["seasonSeals",[0,1,2,3]],["seasonBlades",[0,1,2]],["seasonLevel",["Chưa rõ",1,2,3,4,5,6,7,8,9,10]]]) {
  for (const v of values) $(id).add(new Option(v,v));
}
for (const [key,name] of Object.entries(resources)) {
  const b = el("button",name);
  b.value = key;
  b.setAttribute("aria-pressed","false");
  b.onclick = () => { b.setAttribute("aria-pressed",b.getAttribute("aria-pressed") !== "true"); render(); };
  $("resourceChoices").append(b);
}
$("clearSeason").onclick = () => {
  for (const s of document.querySelectorAll(".filters select")) s.selectedIndex = 0;
  for (const b of $("resourceChoices").children) b.setAttribute("aria-pressed","false");
  $("seasonSpent").checked = $("seasonRisk").checked = false;
  render();
};
document.querySelector(".filters").onchange = () => render();
render();

// Index the board names and per-unit recommendations too, including non-carry units.
const dossiers = teams.map(t => {
  const {stars,souls,note} = t.loadout;
  const rows = variants(t).map(b => [b.name,b.slots.filter(n=>n!=="—").join(", "),b.note]);
  return [t.id+" · "+t.name+" · "+t.zh, [
    conditions[t.id]+". "+t.tip, note, [["Biến thể","Quân","Ghi chú"],...rows],
    [["Quân","Nâng sao","Cách chơi"],...stars.map(([n,...rest])=>[n.replaceAll("|",", "),...rest])],
    ...souls.map(([name,names,text,grade])=>name.replaceAll("|",", ")+" · "+names.join(", ")+" · "+grade+" · "+text)
  ]];
});
const catalog = [
  ["Đội hình và trang bị",dossiers],
  ["Cẩm nang · 20 mục",chapters.map(c=>[c.id+". "+c.title,c.blocks])],
  ["Từ điển · 107 thuật ngữ",terms.map(([zh,vi,en,note])=>[[vi,en,zh].join(" · "),[note]])],
  ["Kiểm nghiệm · 40 đề xuất",experiments.map(([id,q,priority,status])=>[id+" · "+q,
    [priority+" · "+status+". Đối chiếu cùng sao, đồ, Ấn, vị trí và đối thủ nếu có thể."]])],
  ["C02 · 42 ghi nhận",facts.map(([grade,text],i)=>["PL-"+String(i+1).padStart(3,"0")+" · "+grade,[text]])],
  ["C02 · 18 câu hỏi",gaps.map((q,i)=>["R"+String(i+1).padStart(2,"0")+" · "+q,["Câu hỏi còn mở, chưa có kết luận."]])],
  ["Video · Lão Cửu",timeline.map(([time,text])=>[time+" · "+text,["BV1ruyUziEUv · Một trận Tiên Cơ máy chủ Trung Quốc. Không dùng làm mốc bắt buộc."]])],
  ["Đối chiếu Global",[
    ["C02 · Kinh tế và mốc chuyển đội",["Ở trận tham khảo, người chơi dùng 3–5 Thất Giác Sơn để tích vàng, giữ Giải Cơ và Tiểu Tùng Hoàn rồi bán bớt quân khi lấy Ấn thứ hai. Tầm Sơn Vấn Quái và Lam Điệu hỗ trợ kinh tế, tên Global còn cần đối chiếu.",
      "Khi khởi đầu không có Ấn, nếu chỉ có ba lượt chọn và không có nguồn thưởng khác, lấy hai Ấn sẽ chỉ còn một lượt chọn kinh tế. Đừng cố lên cấp theo đúng vòng của video."]],
    ["C02 · Ấn thứ ba và hiệu ứng của Quý",["Ấn thứ ba ở vòng 31 là phần thưởng hệ thống. Hai Bạch mang Ấn chỉ đóng góp một loại. Ba quân 3★ trong video cho Quý tăng 15% HP và ATK theo nội tại riêng, khác với Lục Đạo Chu Ấn. Giới hạn cộng dồn chưa rõ.",
      "Theo lời hướng dẫn, ba Quý đủ điều kiện tạo sáu nhánh và bốn Quý tạo tám nhánh. Đây là số nhánh trong tình huống cụ thể, chưa thể quy đổi trực tiếp thành tổng sát thương."]],
    ["Frost và Mt. Oe",["Chưa có đủ thông tin để dựng bàn hoặc kết luận kèo thắng. Theo dõi tốc độ lên cấp của người chơi thật, giữ máu và so sánh C02 với C09 khi đủ điều kiện."]],
    ["Tên ngự hồn",["Võng Thiết có tên Claws trong từ điển và Watcher ở V1.1. Tên Âm Ma La trên Global cũng cần đối chiếu trong trò chơi."]]
  ]]
];
const records = catalog.flatMap(([category,entries]) => entries.map(([name,data]) => ({
  category,name,data,key:fold(name+" "+JSON.stringify(data))
})));
function search() {
  const q = fold($("seasonSearch").value);
  const category = $("category").value;
  const hits = records.filter(x => (!category || x.category === category) && x.key.includes(q));
  $("resultCount").textContent = hits.length+" kết quả · A là dữ liệu giao diện, B là hướng dẫn, C là kinh nghiệm, D là mô hình và E là giả thuyết. Dấu ? chỉ nội dung cần đối chiếu.";
  const target = $("results12");
  target.replaceChildren();
  for (const hit of hits) {
    const box = group(target,hit.name);
    box.append(el("small",hit.category));
    blocks(box,hit.data);
    box.open = hits.length <= 3;
  }
}
$("category").add(new Option("Tất cả nội dung",""));
for (const [name] of catalog) $("category").add(new Option(name,name));
$("seasonSearch").oninput = $("category").onchange = search;
function mode(library) {
  $("plannerTab").setAttribute("aria-pressed",!library);
  $("libraryTab").setAttribute("aria-pressed",library);
  $("planner").hidden = library;
  $("library").hidden = !library;
  if (library) { search(); $("seasonSearch").focus(); }
}
$("plannerTab").onclick = () => mode(false);
$("libraryTab").onclick = () => mode(true);
