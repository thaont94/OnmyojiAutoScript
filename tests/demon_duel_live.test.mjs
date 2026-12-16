import assert from "node:assert/strict";
import test from "node:test";
import {LiveTracker, liveAdvice, readLabels, reserveCounts} from "../module/server/web/ui/dd/live-model.js";
import {parseTeams} from "../module/server/web/ui/dd/model.js";

const line = (text,y=.1,x=.2,score=.98) => ({text,y,x,score,h:.034,w:.09});
const metrics = [line("Lv. 8"),line("Round 18",.06,.5),line("HP 62",.05,.8),line("Gold 51",.1,.93)];
const game = (...labels) => readLabels([...metrics, ...labels]);

test("Multilingual counters and printed star labels remain distinct from the active synergy", () => {
  const frame = game(line("分裂纹章 ×2"),line("6 Phân Liệt"),line("季 2星",.5),line("SP Mio ★★",.59));
  assert.equal(frame.hp,62);
  assert.equal(frame.gold,51);
  assert.equal(frame.round,18);
  assert.equal(frame.seals,2);
  assert.equal(frame.split,6);
  assert.deepEqual(frame.field.map(u=>[u.id,u.stars]),[["shiki",2],["fox",2]]);
  assert.equal(liveAdvice(frame).key,"level");
  const a = readLabels([line("Cấp 9"),line("Vòng 28"),line("Ấn Phân Liệt 1"),line("Hắc Đồng Tử",.64)]);
  assert.equal(liveAdvice(a).key,"bait");
  assert.equal(a.field[0].id,"kuro");
  const b = readLabels([line("第23回合"),line("9级"),line("分裂8"),line("生命值 43")]);
  assert.deepEqual([b.level,b.round,b.seals,b.split,b.hp],[9,23,null,8,43]);
});

test("Keep shop, deployed copies, marked carriers and bench separate", () => {
  const frame = game(line("商店",.12),line("Enma",.28),line("My Team",.46),
    line("Shiki 2★",.6),line("Quý 1★",.61,.7),line("Kaoru 2★ (PL)",.65),
    line("Bench",.73),line("Aoandon",.75));
  assert.deepEqual(frame.field.map(u=>u.id),["shiki","shiki","kaoru"]);
  assert.equal(frame.field[2].seal,true);
  assert.deepEqual(frame.shop.map(u=>u.id),["enma"]);
  assert.equal(frame.seals,null);
  assert.match(liveAdvice(frame).title,/Diêm Ma/);
});

test("Upper card row needs a HUD cue, low-confidence text is ignored", () => {
  const row = [line("Shiki",.25),line("Enma",.26,.62),line("Kaoru",.25,.9,.35)];
  assert.equal(readLabels(row).visible,false);
  const o = game(...row);
  assert.deepEqual(o.shop.map(u=>u.id),["shiki","enma"]);
  assert.equal(readLabels([line("Demon Duel")]).visible,false);
  assert.equal(game(line("Spectating")).visible,false);
  assert.equal(game(line("lv.7")).level,null);
});

test("Partial reads do not invent levels, emblems or stars", () => {
  const state = game(line("Split 6"),line("Shiki",.58));
  assert.equal(state.seals,null);
  assert.equal(state.field[0].stars,null);
  assert.ok(!liveAdvice(state).key);
  assert.match(liveAdvice(game(line("Split Emblem x2"),line("Quý",.5))).text,/Chưa đọc được/);
  assert.equal(liveAdvice(game(line("Split Emblem x0"))).key,"economy");
  assert.equal(liveAdvice({visible:false}),null);
});

test("A value needs successive readings. Re-rolled, hidden or old values never persist", () => {
  const t = new LiveTracker();
  const old = game(line("SHOP",.22),line("Shiki",.32),line("Split Emblem x2"));
  assert.equal(t.observe(old,500).reason,"checking");
  assert.equal(t.observe(old,1500).shop.length,1);
  const next = game(line("SHOP",.22),line("Enma",.32));
  const transition = t.observe(next,2500);
  assert.deepEqual(transition.shop,[]);
  assert.equal(transition.seals,null);
  assert.equal(t.observe(next,3500).shop[0].id,"enma");
  assert.equal(t.observe(next,13000).visible,false);
  assert.equal(t.observe(readLabels([]),13500).visible,false);
  assert.equal(t.observe(old,14000).visible,false);
});

test("HP drop is confirmed twice and expires, round reset clears history", () => {
  const t = new LiveTracker();
  const sample = (round,hp) => readLabels([line("Vòng "+round),line("HP "+hp),line("Split Emblem x1")]);
  t.observe(sample(16,66),1000);
  t.observe(sample(16,66),2000);
  assert.equal(t.observe(sample(17,45),3000).losing,false);
  const low = t.observe(sample(17,45),4000);
  assert.equal(liveAdvice(low).key,"stabilize");
  for (let i=5; i<16; i++) t.observe(sample(17,45),i*1000);
  assert.equal(t.observe(sample(18,45),17000).losing,false);
  assert.equal(t.observe(sample(1,99),18000).visible,false);
  assert.equal(t.observe(sample(1,99),19000).losing,false);
});

test("Only the private team's roster is used for custom purchase suggestions", () => {
  const teams = parseTeams("Đội hình|Quân\nĐội A|Quý, Quân Z\nĐội B|Quân Y");
  const frame = readLabels([...metrics,line("Shop",.14),line("Quân Z",.2),
    line("Shiki 2★",.66)],teams);
  const tip = liveAdvice(frame,teams);
  assert.equal(tip.title,"Đội A");
  assert.deepEqual(tip.hints,["Quân Z · Có trong đội hình"]);
  const unrelated = readLabels([...metrics,line("Shop",.14),line("Enma",.2)],teams);
  const pending = liveAdvice(unrelated,teams);
  assert.equal(pending.title,"Đang chờ tên quân");
  assert.deepEqual(pending.hints,[]);
});

test("Do not show advice while all observed values are changing", () => {
  const t = new LiveTracker();
  t.observe(readLabels([line("Vòng 18"),line("Cấp 7")]),1000);
  const next = readLabels([line("Vòng 19"),line("Cấp 8")]);
  assert.equal(t.observe(next,2000).reason,"checking");
  assert.equal(t.observe(next,3000).level,8);
});

test("Numeric separators are never flattened and offers stay in screen order", () => {
  const frame = readLabels([line("Lv. 8"),line("Round 2-3"),line("HP 8/100"),line("Gold 1.5"),
    line("Shop",.17),line("天玉藻前",.292,.7),line("SP Tam VT Ho",.3,.2)]);
  assert.deepEqual([frame.level,frame.round,frame.hp,frame.gold],[8,null,8,null]);
  assert.deepEqual(frame.shop.map(u=>u.id),["fox","tama"]);
  assert.equal(readLabels([line("HP 4/5"), line("Vòng 10")]).visible,false);
  assert.equal(game(line("SP Tam V Ho",.63)).field[0].id, "fox");
});

test("An uncertain single Chinese character requires corroboration from the row", () => {
  const huan = line("薰",.3,.8,.84);
  const shop = line("商店",.19);
  assert.equal(game(shop,huan).shop.length,0);
  assert.deepEqual(game(shop,line("阎魔",.29,.3),line("蟹姬",.3,.6),huan).shop.map(u=>u.id),
    ["enma","kani","kaoru"]);
});

test("English Steam HUD separates the round, gold and Split badge from thresholds and opponent stats", () => {
  const hud = [line("Lineup",.047,.227),line("Buy EXP",.917,.069),
    line("31 RoundXXXX@Prep35",.023,.45),line("20",.92,.957),line("4",.88,.08),
    line("Six Realms",.16,.093),line("Split",.25,.075),line("2/4/6/8",.284,.083),
    line("8Split",.62,.66),line("Enma",.6,.9),line("Kaoru",.9,.45)];
  const frame = readLabels(hud);
  assert.deepEqual([frame.round,frame.gold,frame.split,frame.seals],[31,20,null,null]);
  assert.deepEqual(frame.traits,["Lục Đạo","Phân Liệt"]);
  assert.deepEqual(frame.field,[]);
  const refined = readLabels([...hud,{...line("split 2",.28,.046),hud:"split"}]);
  assert.equal(refined.split,2);
  assert.equal(readLabels(hud.slice(2,8)).visible,false);
});

test("Global shop uses one reading per slot and keeps duplicates between slots", () => {
  const shop = ["Kaoru","Yuki Onna","Kujaku-Myoo","Tanuki","Yoto Hime"];
  const read = offers => readLabels([{...line("round 32",.02),hud:"round"},line("Kaoru",.39,.32),
    ...offers.map((name,i)=>({...line(name,.387,.348+i*.147),hud:"offer"}))]);
  const frame=read(shop);
  assert.deepEqual(frame.shop.map(u=>u.name),["Huân","Tuyết Nữ","Khổng Tước Minh Vương","Tanuki","Yoto Hime"]);
  assert.equal(frame.field.length,0);
  assert.deepEqual(read(["Kaoru","Kaoru"]).shop.map(u=>u.id),["kaoru","kaoru"]);
});

test("Rolling Global shop retains empty slots and counts separate copies", () => {
  const hud = [{...line("round 32",.02),hud:"round"},line("Refresh",.69,.96)];
  const first = readLabels([...hud,line("YAMAWARO",.39,.312,.8),
    line("YaMAWARO",.39,.459,.75),line("Komatsu",.39,.599),line("Komatsu",.39,.746),
    {...line("Komatsu",.387,.616),hud:"offer"}]);
  assert.deepEqual(first.shop.map(u=>[u.slot,u.name]),[
    [1,"Sơn Đồng"],[2,"Sơn Đồng"],[3,"Tiểu Tùng Hoàn"],[4,"Tiểu Tùng Hoàn"]]);
  const next = readLabels([...hud,line("Kaoru",.39,.296),line("Yuki Onna",.39,.46),
    line("Kujaku-Myao",.39,.615),line("Tanuki",.39,.74),line("Yoto Hime",.39,.9)]);
  assert.deepEqual(next.shop.map(u=>u.slot),[1,2,3,4,5]);
  assert.equal(next.shop[2].name,"Khổng Tước Minh Vương");
  const partial = readLabels([...hud,line("Komatsu",.39,.312),line("Komatsu",.39,.9),
    line("Komatsu",.58,.6),line("Yamawaro",.6,.4)]);
  assert.deepEqual(partial.shop.map(u=>u.slot),[1,5]);
  assert.deepEqual(partial.field,[]);
  const tracker = new LiveTracker();
  tracker.observe(first,100);
  assert.deepEqual(tracker.observe(partial,1000).shop,[]);
  assert.deepEqual(tracker.observe(partial,2000).shop.map(u=>u.slot),[1,5]);
});

test("Only a centered Global end message cancels trailing board advice",()=>{
  const board=[line("Lineup",.047,.22),line("Buy EXP",.92,.069),line("35 ROUD",.023,.39,.726),
    line("Follaw-Up",.346,.09),line("22",.92,.956)];
  const live=readLabels([...board,line("Game Over",.33,.92)]);
  assert.equal(live.round,35);
  assert.equal(live.gold,22);
  assert.deepEqual(live.traits,["Truy Kích"]);
  assert.deepEqual(live.resources,[]);
  const end=readLabels([...board,line("Game Over",.338,.501,.916)]);
  assert.equal(end.reason,"ended");
  const t=new LiveTracker();
  t.observe(live,1000);
  assert.equal(t.observe(live,2000).visible,true);
  assert.equal(t.observe(end,3000).reason,"ended");
  assert.equal(t.observe(live,5000).visible,false);
  assert.equal(t.observe(live,6000).visible,false);
  assert.equal(t.observe(live,9000).reason,"checking");
  assert.equal(t.observe(live,10000).visible,true);
  t.observe(end,11000);
  assert.equal(t.observe({...live,round:1},12000).reason,"checking");
  assert.equal(t.observe({...live,round:1},13000).visible,true);
  assert.equal(readLabels([line("35 ROUD",.023,.4),line("Level 7")]).visible,false);
});

test("Global HP requires the personal row and clears when covered", () => {
  const hud = [{...line("round 16",.02),hud:"round"}, {...line("level 6",.97),hud:"level"}];
  const rival = line("HP 17",.12,.94);
  const own = hp => readLabels([...hud,rival,{...line("hp "+hp,.38,.944),hud:"hp"}]);
  const covered = readLabels([...hud,rival,line("Refresh",.69,.96)]);
  assert.equal(covered.hp,null);
  const t = new LiveTracker();
  t.observe(own(82),1000);
  assert.equal(t.observe(own(82),2000).hp,82);
  assert.equal(t.observe(covered,3000).hp,null);
  assert.equal(t.observe(own(68),4000).hp,null);
  assert.equal(t.observe(own(68),5000).losing,true);
});

test("Global abbreviations stay in the shop and do not merge normal and SP cards", () => {
  const hud = [{...line("round 24",.02),hud:"round"},line("Refresh",.69,.96)];
  const state = readLabels([...hud,line("SATORI",.39,.30),line("Shiro Mujouf",.39,.46),
    line("Blazing",.39,.60),line("Yuki",.39,.74),line("Frosty",.39,.886),
    line("Yuki",.39,.928),{...line("Frosty Yuki",.387,.91,.90),hud:"offer"},
    line("Ignis",.56,.50), line("SATORI",.58,.54)]);
  assert.deepEqual(state.field,[]);
  assert.deepEqual(state.shop.map(c=>c.name),["Giác","Quỷ Sứ Bạch","SP Ngọc Tảo Tiền","Tuyết Đồng Tử","SP Tuyết Nữ"]);
  const ambiguous = readLabels([...hud,line("Hakuzosu",.39,.31),line("Senhime",.39,.446),
    line("Frosty",.39,.588),line("Yuki",.39,.627),line("lgnis",.39,.75)]);
  assert.deepEqual(ambiguous.shop.map(c=>[c.slot,c.name]),[[1,"Hakuzosu"],[2,"Senhime"],[4,"SP Linh Ngạn Cơ"]]);
});

test("Global menus and spectator OCR variants suspend advice on the correct screen", () => {
  const board = [line("Lineup",.047,.227),line("Buy EXP",.92,.069),line("1 ROUND",.018,.396),line("38",.92,.955)];
  for (const label of ["Select an Amulet", "SelectanAmulef"]) {
    assert.equal(readLabels([...board,line(label,.126,.505)]).reason,"choice");
    assert.equal(readLabels([...board,line(label,.126,.92)]).visible,true);
  }
  for (const label of ["Spectaling","Spectaiing","Spectaing"]) {
    assert.equal(readLabels([...board,line(label,.72,.50)]).reason,"spectator");
    assert.equal(readLabels([...board,line(label,.72,.91)]).visible,true);
  }
  assert.equal(readLabels([line("Lineup",.047,.178),line("XX2Demon31",.023,.574)]).reason,"draft");
  assert.equal(readLabels([...board,line("Demon",.023,.574)]).visible,true);
});

test("Reserve counts stay separate from deployed units and clear on disappearance", () => {
  const hud = [{...line("round 29",.02),hud:"round"},{...line("level 7",.97),hud:"level"}];
  const card = (name,x) => ({...line(name,.866,x,.91),hud:"bench"});
  const a = readLabels([...hud,card("Ubume",.4),card("Ubume",.48),card("Komatsu",.56)]);
  assert.deepEqual([...reserveCounts(a.bench)],[["Cô Hoạch Điểu",2],["Tiểu Tùng Hoàn",1]]);
  assert.deepEqual([a.field,a.shop,a.resources],[[],[],[]]);
  const t = new LiveTracker();
  t.observe(a,1000);
  assert.equal(t.observe(a,2000).bench.length,3);
  const b = readLabels([...hud,card("Ubume",.55),card("Kuro",.63)]);
  assert.deepEqual(t.observe(b,3000).bench,[{name:"Cô Hoạch Điểu"}]);
  assert.deepEqual(t.observe(readLabels(hud),4000).bench,[]);
  assert.deepEqual(readLabels([...hud,line("Ubume",.866,.45),card("Hana",.12)]).bench,[]);
  assert.equal(readLabels([card("Ubume",.5)]).visible,false);
});

test("The results page ends advice even without the board", () => {
  const result = line("You finished the Demon Duel",.49,.32);
  assert.equal(readLabels([result]).reason,"ended");
  assert.equal(game({...result,x:.95}).visible,true);
});

import {seasonAdvice} from "../module/server/web/ui/dd/season.js";

test("Global guide waits for two lit badges and does not unlock the resource gate", () => {
  const sample = traitState => readLabels([
    {...line("Round 20",.02,.45),hud:"round"}, {...line("Level 7",.97),hud:"level"},
    {...line("Follow-Up",.16,.09),traitState:"active"},
    {...line("Echces",.254,.085),traitState}
  ]);
  const grey = sample("inactive"), lit = sample("active");
  assert.deepEqual(grey.inactiveTraits,["Hồi Hưởng"]);
  assert.equal(seasonAdvice(grey).plan.team.id,"C01");
  assert.equal(seasonAdvice(sample("unknown")).plan.team.id,"C01");
  const tracker = new LiveTracker();
  tracker.observe(grey,1000);
  assert.equal(seasonAdvice(tracker.observe(lit,2000)).plan.team.id,"C01");
  const advice = seasonAdvice(tracker.observe(lit,3000));
  assert.equal(advice.plan.team.id,"C04");
  assert.equal(advice.plan.ready,false);
  assert.deepEqual(advice.hints,[]);
});

test("Global standings require the rank and bond headers", () => {
  const title = line("Demen Duel·Rank No.1",.056,.15);
  assert.notEqual(game(title).reason,"ended");
  assert.equal(game(title,line("Rank",.137,.04),line("Bond",.137,.834)).reason,"ended");
});

test("Global reserve portraits keep variant and duplicate counts separate from seals", () => {
  const hud = [{...line("round 29",.02),hud:"round"},{...line("level 8",.97),hud:"level"}];
  const frame = readLabels([...hud, ...["Blazing","Blazing","Aoandon","Shiro Mujou","Kingyo","Odokuro","Hououka"]
    .map((name,i) => ({...line(name,.866,.28+i*.078),hud:"bench"}))]);
  assert.deepEqual([...reserveCounts(frame.bench)], [
    ["SP Ngọc Tảo Tiền",2],["Thanh Hành Đăng",1],["Quỷ Sứ Bạch",1],
    ["Kim Ngư Cơ",1],["Hoang Khô Lâu",1],["Phượng Hoàng Hỏa",1]
  ]);
  assert.deepEqual([frame.field,frame.shop,frame.seals],[[],[],null]);
});

test("Price glyph corrections apply only to cropped Global offers", () => {
  const hud = [{...line("round 4",.02),hud:"round"},{...line("level 4",.97),hud:"level"}];
  const offer = {...line("Yamawaro J",.389,.325),hud:"offer"};
  const raw = readLabels([...hud,offer,line("Kanko y",.389,.472),
    {...line("Strng Bcdy",.16,.09),traitState:"active"},
    {...line("Takoyo",.25,.09),traitState:"inactive"}]);
  assert.deepEqual(raw.shop.map(u=>u.name),["Sơn Đồng"]);
  assert.deepEqual(raw.activeTraits,["Cường Thể"]);
  assert.deepEqual(raw.inactiveTraits,["Tokoyo"]);
});

test("Global win message and DD Coin results clear offers", () => {
  const win = "You finished the Demon Duel.Congratulations on reaching Rank No.1";
  assert.equal(game(line(win,.49,.335)).reason,"ended");
  assert.notEqual(game(line(win,.9,.335)).reason,"ended");
  const rank = line("Demon Duel·Rank Ne.f",.053,.148);
  assert.equal(game(rank,line("Rank",.137,.04),line("DD Coin",.137,.93)).reason,"ended");
  assert.notEqual(game(rank,line("Rank",.137,.04),line("DD Coin",.4,.93)).reason,"ended");
});

test("Local 3D matches need a stable cell, not a stable floating point score", () => {
  const hud = [{...line("round 6",.02),hud:"round"},{...line("level 4",.97),hud:"level"}];
  const unit = (column,score=.99) => ({...line("Hakuro",.529,(465+130*column)/1600,score),
    hud:"unit",row:0,column});
  const read = (...units) => readLabels([...hud,...units]);
  const frame = read(unit(1),unit(3),unit(4,.96),{...unit(0),y:.866});
  assert.deepEqual(frame.field.map(u=>u.cell),[1,3]);
  assert.deepEqual([frame.bench,frame.shop,frame.seals],[[],[],null]);
  assert.ok(frame.field.every(u=>u.name==="Bạch Lang" && !u.seal && u.stars===null));
  const tracker = new LiveTracker();
  tracker.observe(frame,1000);
  const live = tracker.observe(read(unit(1,.98),unit(4)),2000);
  assert.deepEqual(live.field.map(u=>u.cell),[1]);
  assert.equal(live.field[0].aiScore,.98);
  assert.deepEqual(tracker.observe(read(),3000).field,[]);
  assert.equal(readLabels([unit(1)]).visible,false);
  assert.deepEqual(read(unit(0),unit(1),unit(2),unit(3),unit(4)).field,[]);
  assert.equal(read(unit(1),line("Spectating")).reason,"spectator");
});
