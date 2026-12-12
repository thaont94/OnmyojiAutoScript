import test from "node:test";
import assert from "node:assert/strict";
import {teams,chapters,terms,experiments,timeline} from "../module/server/web/ui/dd/season-data.js";
import {seasonAdvice, variants, rankSeason} from "../module/server/web/ui/dd/season.js";
import {readLabels, LiveTracker} from "../module/server/web/ui/dd/live-model.js";
import {facts,gaps} from "../module/server/web/ui/dd/research.js";

const line = (text,x=.2,y=.09,score=.99) => ({text,x,y,w:.09,h:.04,score});
const read = (...rows) => readLabels([line("Round 18"),line("Lv. 8",.51),...rows]);
const unit = (name,stars=1) => ({name,stars});
const auto = state => seasonAdvice(state).plan.team.id;

test("V1.2 includes all source records and 19 original plus two video boards", () => {
  assert.deepEqual([teams,chapters,terms,experiments,timeline,facts,gaps].map(a=>a.length),[10,20,107,40,53,42,18]);
  assert.equal(teams.flatMap(t=>t.boards).length,19);
  assert.equal(teams.flatMap(variants).length,21);
  assert.ok(experiments.every(row=>row[3] === "Chưa kiểm nghiệm"));
  const roster = new Set(terms.slice(0,48).map(t=>t[1]));
  for (const t of teams) {
    assert.ok(chapters[t.chapter-1].title.includes(t.id));
    assert.ok(t.loadout.stars.length);
    for (const b of variants(t)) {
      assert.equal(b.slots.length,12);
      assert.equal(b.slots.filter(s=>s!=="—").length,Number(b.level));
      assert.ok(b.slots.every(s=>s==="—" || roster.has(s)),b.name);
    }
  }
});

for (const [id,...labels] of [
  ["C01","Ấn Phân Liệt x1"],["C02","分裂纹章×2"],["C03","六道朱印"],
  ["C04","Truy Kích Chu Ấn"],["C05","姑获鸟专武","海国纹章"],["C06","Chuyên vũ Kim Ngư Cơ"],
  ["C07","Chu Ấn Thất Giác Sơn lần đầu"],["C08","Ấn Đoạn Nhận x1"],
  ["C09","锻刃纹章×2"],["C10","Ấn Hoang Xuyên"]
]) {
  test(id+" from stable OCR labels", () => {
    const state = read(...labels.map(t=>line(t)));
    const tracker = new LiveTracker();
    assert.equal(tracker.observe(state,100).visible,false);
    const locked = tracker.observe(state,1100);
    assert.equal(auto(locked),id);
    assert.equal(seasonAdvice(locked).plan.ready,true);
    assert.match(seasonAdvice({...locked,losing:true}).title,/Củng cố/);
  });
}

test("Gate on both Hải Điểu items, early mountain seal and exact seal kinds", () => {
  assert.equal(auto(read(line("Ấn Hải Quốc"))),"C01");
  assert.equal(auto(read(line("Chuyên vũ chim"))),"C04");
  assert.equal(auto(read(line("Chuyên vũ chim"),line("Ấn Hải Quốc"))),"C05");
  assert.equal(auto(read(line("Truy Kích Chu Ấn"),line("Ấn Hải Quốc"))),"C04");
  assert.equal(auto(read(line("七角山朱印"))),"C01");
  assert.equal(auto(read(line("六道纹章"))),"C01");
  assert.equal(read(line("选择符咒"),line("海国纹章")).visible,false);
  assert.equal(seasonAdvice(read(line("Hải Quốc")),"C05").plan.ready,false);
});

test("C01 only shows its level eight board with Azure Basan, C06 swaps two units", () => {
  assert.equal(seasonAdvice(read()).plan.board.level,"7");
  assert.equal(seasonAdvice(read(line("Azure Basan"))).plan.board.level,"8");
  const frost = read(line("金鱼姬专武"),line("雪女",.4,.51),line("封阳君",.5,.54));
  assert.match(seasonAdvice(frost).plan.board.name,/Hàn Dị/);
  const fire = read(line("金鱼姬专武"),line("Aoandon",.4,.51),line("Hakuzosu Unbound",.5,.54));
  assert.match(seasonAdvice(fire).plan.board.name,/Hỏa Dị/);
});

test("Multilingual matching, variants, purchases and duplicate units", () => {
  const s = read(line("Chuyên vũ chim"),line("Shop",.2,.19),line("Kujira",.3,.25),
    line("Ubume",.6,.25),line("久次良",.3,.51),line("姑获鸟 2星",.5,.58));
  const result = seasonAdvice(s);
  assert.equal(result.plan.matched,2);
  assert.deepEqual(result.hints,["Cô Hoạch Điểu · Cân nhắc nâng sao","Cửu Thứ Lương · Bản thứ hai"]);
  const blades = {blades:2,field:[unit("A Tu La"),unit("Hắc Đồng Tử",2)],shop:[unit("A Tu La")],level:7};
  assert.deepEqual(seasonAdvice(blades).hints,[]);
  assert.match(seasonAdvice(blades).text,/lên 9/);
  assert.equal(rankSeason(blades)[1].team.id,"C08");
});

test("Real HUD labels on PDF p.39 identify stage and round without inventing active tiers", () => {
  for (const [round,label] of [[28,"28回目"],[31,"31回目XXA"]]) {
    const s = readLabels([line("购买经验",.1,.82),line("九阶",.14,.88),line(label,.44,.12,.716),
      line("分裂",.1,.22),line("2/4/6/8",.1,.25),line("狐妖",.1,.52),line("六道",.1,.3),
      line("本真三尾狐",.51,.414),line("铃鹿御前",.75,.412),line("七角山",.1,.6)]);
    assert.deepEqual([s.round,s.level,s.split,s.seals],[round,9,null,null]);
    assert.deepEqual(s.shop.map(u=>u.name),["SP Tam Vĩ Hồ","Linh Lộc Ngự Tiền"]);
    assert.equal(seasonAdvice(s).plan.ready,false);
    assert.match(seasonAdvice(s).title,/Kiểm tra C02/);
  }
});

test("A roster can point to a guide but never prove ownership or trigger buys", () => {
  const s = read(line("Ubume",.3,.55),line("Miketsu",.5,.53),line("Hoa Điểu Quyển",.72,.54));
  const tip = seasonAdvice(s);
  assert.equal(tip.plan.team.id,"C04");
  assert.equal(tip.plan.ready,false);
  assert.deepEqual(tip.hints,[]);
  const t = new LiveTracker();
  t.observe(read(line("金鱼姬专武")),100);
  assert.equal(auto(t.observe(read(line("金鱼姬专武")),1100)),"C06");
  assert.equal(t.observe(read(),2100).resources.length,0);
});

test("A single blade label without a counter does not establish a quantity", () => {
  const frame = read(line("Ấn Đoạn Nhận"));
  assert.equal(frame.blades,null);
  const guide = seasonAdvice(frame);
  assert.equal(guide.plan.ready,false);
  assert.match(guide.title,/Kiểm tra C08/);
});
