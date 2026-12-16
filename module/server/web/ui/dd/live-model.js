// Parse only the selected window. Unknowns remain null, even after an earlier successful read.
import {fold, recommend} from "./model.js";
import {advice, carriers, inspectField, shopHints, units} from "./split.js";

import {terms, synonyms} from "./season-data.js";

const aliases = {
  shiki: ["Shiki", "季"],
  // OCR sometimes drops a glyph in these longer names or reads "Vĩ" as "VT".
  fox: ["SP Three Tails", "Trueself Mio", "SP Mio", "本真三尾狐", "SP Tam VT Ho", "SP Tam V Ho"],
  tama: ["Blazing Tamamonomae", "SP Tamamonomae", "烬天玉藻前", "燼天玉藻前", "天玉藻前"],
  enma: ["Enma", "阎魔", "閻魔"],
  kani: ["Kani Hime", "蟹姬"],
  pine: ["Komatsumaru", "小松丸"],
  kaoru: ["Kaoru", "薰", "熏"],
  haku: ["SP Hakuzosu", "SP Hakuzōsu", "SP Hakuzousu", "梦山白藏主", "夢山白藏主"],
  lamp: ["Aoandon", "青行灯", "青行燈"],
  kuro: ["Kuro", "黑童子"]
};
// Preserve separators between digits so a fraction or a multi-stage round never becomes one integer.
const compact = s => fold(s.normalize("NFKC")).replace(/[\s_:：·()（）\[\]【】|]+/gu, "")
  .replace(/(?<!\d)[.,/-]|[.,/-](?!\d)/gu, "");
const byPosition = (a,b) => a.y - b.y || a.x - b.x;
const shopTag = /^(?:shop|store|recruit|refresh|reroll|cuahang|doiluot|lammoi|商店|刷新|招募|锁定|鎖定)\d*$/;
const fieldTag = /^(?:board|myteam|yourteam|trensan|quantrensan|sandau|上阵|上陣|我方|己方)$/;
const otherTag = /^(?:bench|reserve|enemy|opponent|dub[iy]|doithu|备战区|候补|对方|敵方|敌方)$/;
const emblem = "(?:split(?:emblem|crest|seal)|(?:emblem|crest|seal)(?:of)?split|an(?:chuong)?phanliet|anpl|分裂(?:纹章|紋章|印记)|(?:纹章|紋章)分裂)";
const sealCount = new RegExp("^(?:" + emblem + "[x×]?([0-9])|([0-9])[x×]?" + emblem + ")$");
const sealSuffix = new RegExp("(?:[+]?(" + emblem + "|pl))$");
const starText = /([123])(?:[★☆✩*]|sao|stars?|星)|([★☆✩*]{1,3})/;
const blade = "(?:an(?:chuong)?doannhan|andn|锻刃纹章|鍛刃紋章|纹章锻刃|bladeemblem)";
const singleBlade = new RegExp("^"+blade+"$");
const resourceKeys = {
  six:/^(?:lucdaochuan|chuanlucdao|六道朱印|朱印六道)$/,
  bird:/^(?:chuyenvu(?:chim|cohoachdieu)|(?:cohoachdieu|ubume)chuyenvu|姑获鸟专武|专武姑获鸟|ubumeexclusive)$/,
  chase:/^(?:truykichchuan|chuantruykich|追击朱印|朱印追击)$/,
  sea:/^(?:an(?:chuong)?haiquoc|anhq|海国纹章|纹章海国|sealandemblem)$/,
  fish:/^(?:chuyenvu(?:ca|kimnguco)|kimngucochuyenvu|金鱼姬专武|专武金鱼姬|kingyoexclusive)$/,
  first:/^(?:thatgiacsonchuanlandau|chuanthatgiacsonlandau|首选七角山朱印|七角山朱印首次)$/,
  mountain:/^(?:thatgiacsonchuan|chuanthatgiacson|七角山朱印|朱印七角山)$/,
  river:/^(?:an(?:chuong)?hoangxuyen|anhx|荒川纹章|纹章荒川|arakawaemblem)$/,
  fire:/^(?:hoalinh|火灵|azurebasan)$/,
  sprite:/^(?:bangtinh|蚌精|seasprite)$/
};
// Names as printed on Global cards, including common OCR substitutions.
// Keep abbreviated spellings out of field labels and opponent names.
const shopAliases = new Map(Object.entries({
  komatsu:"komatsumaru", kujakumyao:"kujakumyoo", uminccho:"uminocho",
  odakuro:"odokuro", ichimakuren:"ichimokuren", kotoama:"kotodama",
  blazing:"blazingtamamonomae", ignis:"ignissuzuhikohime", lgnis:"ignissuzuhikohime",
  frostyyuki:"frostyyukionna", frastyyuki:"frostyyukionna"
}));
// Some printed labels omit the variant. Keep the displayed name unless it is unambiguous.
const shopNames = new Map(Object.entries({
  yamawaro:"Sơn Đồng", satori:"Giác", kanko:"Quản Hồ", koroka:"Cổ Lung Hỏa",
  koraka:"Cổ Lung Hỏa", shiromujou:"Quỷ Sứ Bạch", shiromujouf:"Quỷ Sứ Bạch",
  youko:"Yêu Hồ", yamausagi:"Sơn Thố", yamausagif:"Sơn Thố", onikiri:"Quỷ Thiết",
  shutendoji:"Tửu Thôn Đồng Tử", ibarakidoji:"Tỳ Mộc Đồng Tử", lbarakidoji:"Tỳ Mộc Đồng Tử",
  hakuzosu:"Hakuzosu", senhime:"Senhime", lavaforged:"Lavaforged", tairano:"Taira no",
  yasha:"Dạ Xoa", kuzunoha:"Kuzunoha", omoikane:"Omoikane"
}));
const shopSlot = x => Math.min(5, 1 + Math.round((x - .325) / .147));
const inShopRow = l => l.x >= .27 && Math.abs(l.y - .389) <= .022;
// A trailing price glyph sometimes joins the name in the cropped offer OCR.
const offerCorrections = new Map(Object.entries({
  yamawaroj:"yamawaro", yamawarof:"yamawaro", yamawarop:"yamawaro",
  kankoy:"kanko", kankoj:"kanko", kankod:"kanko", kankot:"kanko",
  hakurof:"hakuro", satorid:"satori", kappad:"kappa", kappaf:"kappa"
}));
const traitNames = new Map(Object.entries({
  tokoyo:"Tokoyo", takoyo:"Tokoyo", remembranc:"Di Niệm", mt0e:"Đại Giang Sơn", torid:"Lưu Hỏa",
  arakawa:"Hoang Xuyên", sealand:"Hải Quốc", underworld:"Minh Phủ",
  torrid:"Lưu Hỏa", forging:"Đoạn Nhận", shapeshift:"Dị Hình",
  protection:"Bảo Hộ", protectian:"Bảo Hộ", heiankyo:"Bình An Kinh", mtoe:"Đại Giang Sơn",
  frcst:"Hàn Sương", orby:"Quỷ Hỏa", orbs:"Quỷ Hỏa",
  followup:"Truy Kích", follawup:"Truy Kích",
  split:"Phân Liệt", sixrealms:"Lục Đạo", armor:"Giáp Trụ", echoes:"Hồi Hưởng",
  echces:"Hồi Hưởng", frost:"Hàn Sương", frast:"Hàn Sương", orb:"Quỷ Hỏa",
  foxspirit:"Hồ Yêu", remembrance:"Di Niệm", mtseptem:"Thất Giác Sơn"
}));
for (const [zh,vi] of terms.slice(48,65)) {
  const label = vi.split(" (")[0];
  traitNames.set(zh,label);
  traitNames.set(compact(label),label);
}
const numberLabels = [
  ["blades",new RegExp("^(?:" + blade + "[x×]?([0-9])|([0-9])[x×]?" + blade + ")$"),9],
  ["round",/^(\d{1,2})回目[x×a]{0,4}$/,99],
  ["level", /^(?:(?:lv|lvl|level|cap|等级|等級|人口)0?(10|[1-9])|(10|[1-9])(?:级|級))$/,10],
  ["round", /^(?:(?:round|vong|回合|轮次|輪次)0?(\d{1,2})|第(\d{1,2})(?:回合|轮|輪))$/,99],
  ["hp", /^(?:(?:hp|mau|sinhmenh|血量|生命值?)(\d{1,3})(?:%|\/100)?|(\d{1,3})hp)$/,100],
  ["gold", /^(?:(?:gold|vang|金币|金幣)(\d{1,3})|(\d{1,3})(?:gold|金币|金幣))$/,999],
  ["seals", sealCount, 9],
  ["split", /^(?:(?:split|phanliet|分裂)[x×]?([2468])|([2468])(?:split|phanliet|分裂))$/,8]
];

function lexicon(teams) {
  const names = new Map([["tanuki",{name:"Tanuki"}],["yotohime",{name:"Yoto Hime"}]]);
  for (const [id, list] of Object.entries(aliases)) {
    for (const alias of [units[id],...list]) names.set(compact(alias), {id,name:units[id]});
  }
  // The glossary starts with shikigami, then traits and equipment. Keep SP variants distinct.
  for (const [zh,vi,en] of terms.slice(0,48)) {
    const name = vi.split(" (")[0];
    const entry = names.get(compact(name)) || {name};
    for (const label of [zh,name,en]) names.set(compact(label),entry);
  }
  for (const [alias,name] of Object.entries(synonyms)) {
    if (names.has(compact(name))) names.set(compact(alias),names.get(compact(name)));
  }
  // Match exact names only. Never resolve a custom team's accent collision arbitrarily.
  const custom = new Map();
  for (const name of new Set(teams.flatMap(t => t.units))) {
    const key = compact(name);
    if (!key) continue;
    if (custom.has(key)) { custom.set(key,null); continue; }
    const original = names.get(key);
    const id = original?.id;
    const unit = {id, name};
    custom.set(key,unit);
    if (original) for (const [k,v] of names) if (v.name === original.name) names.set(k, unit);
  }
  for (const [key,value] of custom) names.set(key,value);
  return names;
}

// OCR sometimes separates a numeric value or star from its label. Only pair close neighbors.
function neighbor(line, lines, pattern) {
  return lines.filter(o => o !== line && pattern.test(o.key) &&
    Math.abs(o.y-line.y) <= Math.max(0.014, line.h*0.55) &&
    o.x > line.x && o.x - line.x - (line.w+o.w)/2 < 0.035)
    .sort((a,b) => a.x - b.x)[0]?.key;
}

function region(line, anchors, offers) {
  const {x,y} = line;
  const near = anchors.filter(a => a.y <= y + .035 && y - a.y < .30)
    .sort((a,b) => b.y - a.y)[0];
  if (near?.area === "other" || x < .045 || x > .96) return null;
  if (near?.area === "shop" || near?.area === "field") return near.area;
  if (offers.some(a => Math.abs(a.y-y) < .085)) return "shop";
  if (y >= .44 && y <= .80) return "field";
  return null;
}

export function readLabels(raw, teams = []) {
  const lines = raw.filter(l => l.text.trim() && (l.score >= .72 ||
    (l.score >= .68 && l.y < .2 && l.x > .3 && l.x < .65 && /^\d{1,2}回目[XA×]{0,4}$/i.test(l.text))))
    .map(l => ({...l, key:compact(l.text)})).sort(byPosition);
  const names = lexicon(teams);
  const globalHud = lines.some(l => l.hud && l.hud !== "offer" && l.hud !== "bench" && l.hud !== "unit") ||
    (lines.some(l => l.key === "lineup" && l.x < .28 && l.y < .09) &&
     lines.some(l => l.key === "buyexp" && l.x < .15 && l.y > .86));
  // The Global board remains on screen after the final round. Ignore chat and player names.
  const results = lines.some(l => /^youfinishedthedemonduel(?:congratulationsonreachingrank.*)?$/.test(l.key) && l.score >= .85 &&
    Math.abs(l.x-.32) < .08 && Math.abs(l.y-.49) < .05);
  const standings = lines.some(l => /^dem[oe]nduelrankn[oe]/.test(l.key) && l.x < .26 && l.y < .09) &&
    lines.some(l => Math.abs(l.y-.137) < .025 && (
      (l.key === "bond" && Math.abs(l.x-.834) < .04) ||
      (l.key === "ddcoin" && Math.abs(l.x-.93) < .035))) &&
    lines.some(l => l.key === "rank" && l.x < .08 && Math.abs(l.y-.137) < .025);
  if (standings || results || (globalHud && lines.some(l => l.key === "gameover" && l.score >= .85 &&
      Math.abs(l.x-.5) < .08 && Math.abs(l.y-.34) < .06))) {
    return {visible:false,reason:"ended"};
  }
  const portraits = new Map();
  const field = [], bench = [], shop = [], anchors = [], candidates = [], hits = [];
  const metrics = {level:null,round:null,hp:null,gold:null,blades:null,seals:null,split:null};
  const values = Object.fromEntries(Object.keys(metrics).map(k => [k,new Set()]));
  let title = false, shield = false;
  const items = [], resources = new Set(), traits = new Set();
  const activeTraits = new Set(), inactiveTraits = new Set();
  const checkedTraits = globalHud;
  const choice = lines.some(l => /^(?:chonphuchu|chonmottrongba|selectaugment|chooseanaugment|选择符咒|符咒选择|选择纹章)$/.test(l.key));
  if (choice || lines.some(l => /^selectanamule[tf]$/.test(l.key) &&
      Math.abs(l.x-.5) < .08 && Math.abs(l.y-.125) < .045))
    return {visible:false,reason:"choice"};
  // The shared draft moves Lineup to the left and hides the XP controls.
  if (lines.some(l => l.key === "lineup" && Math.abs(l.x-.178) < .02 && l.y < .08) &&
      lines.some(l => l.y < .05 && l.x > .53 && l.x < .65 && /demon\d*$/.test(l.key)))
    return {visible:false,reason:"draft"};
  // V1.2 p.39 shows the stage next to the XP button, plus a strip of trait thresholds.
  // A displayed 2/4/6/8 ladder never proves which tier is active.
  const classic = lines.some(l => l.key === "购买经验" && l.x < .3 && l.y > .65);
  const grades = ["一","二","三","四","五","六","七","八","九","十"];
  const itemNames = new Map(teams.flatMap(t => t.needs).map(n => [compact(n),n]));
  for (const l of lines) {
    const k = l.key;
    if (l.hud === "unit") {
      const {row,column} = l;
      const unit = names.get(k) || names.get(shopAliases.get(k)) ||
        (shopNames.has(k) ? {name:shopNames.get(k)} : null);
      if (globalHud && unit && l.score >= .97 && [0,1].includes(row) &&
          Number.isInteger(column) && column >= 0 && column < 6 &&
          Math.abs(l.y - (row ? .677 : .529)) < .02 &&
          Math.abs(l.x - ((row ? 430 : 465) + column*(row ? 143 : 130))/1600) < .02) {
        const cell = row*6 + column;
        portraits.set(cell,{...unit,stars:null,seal:false,cell,aiScore:l.score});
        hits.push(l);
      }
      continue;
    }
    if (l.hud === "bench") {
      // A reserve portrait is neither a deployed unit nor a shop offer.
      // Do not infer stars, equipment or trait activation from this row.
      if (globalHud && Math.abs(l.y-.866) < .02 && l.x > .18 && l.x < .85 && l.score >= .85) {
        const unit = names.get(k) || names.get(shopAliases.get(k));
        const name = unit?.name || shopNames.get(k);
        if (name) {
          bench.push({name});
          hits.push(l);
        }
      }
      continue;
    }
    if (/^(?:demonduel|百鬼棋局)(?:s?\d+)?$/.test(k)) title = true;
    if (/^(?:spectating|watching|dangxem|观战中|觀戰中|查看对手|敌方阵容)$/.test(k) ||
        (/^specta[li]?ing$/.test(k) && Math.abs(l.x-.5) < .055 && Math.abs(l.y-.72) < .04))
      return {visible:false, reason:"spectator"};
    const area = shopTag.test(k) ? "shop" : fieldTag.test(k) ? "field" : otherTag.test(k) ? "other" : null;
    if (area) anchors.push({...l,area});
    // The Global round label precedes battle icons, sometimes merged by OCR.
    if (globalHud && l.y < .055 && l.x > .32 && l.x < .60) {
      // At small sizes the heading can lose its N. Only accept the short
      // spelling at the top of an independently identified English board.
      const round = k.match(/^([1-9]\d?)round/) || k.match(/^([1-9]\d?)roud[x#]*$/);
      if (round) { values.round.add(Number(round[1])); hits.push(l); }
    }
    if (globalHud && l.y > .895 && l.y < .945 && l.x > .93 && l.x < .98 &&
        /^(?:0|[1-9]\d{0,2})$/.test(k) && l.score >= .92) {
      values.gold.add(Number(k));
      hits.push(l);
    }
    const adjacent = neighbor(l,lines,/^[x×]?\d{1,3}(?:%|\/100)?$/);
    for (const [key,pattern,max] of numberLabels) {
      // A player profile can also show "2 Split". Trust only the left badge here.
      if (globalHud && (key === "split" || key === "hp") && l.hud !== key) continue;
      const m = k.match(pattern) || (adjacent && (k + adjacent).match(pattern));
      if (!m) continue;
      const num = Number(m[1] ?? m[2]);
      if (num <= max && (num || !["round","level"].includes(key))) {
        values[key].add(num);
        hits.push(l);
      }
    }
    if (/^(?:seasprite|bangtinh|蚌精)$/.test(k)) shield = true;
    if (!adjacent && singleBlade.test(k)) {
      resources.add("bladeSeen");
      hits.push(l);
    }
    if (classic && l.x < .3 && l.y > .65 && /^[一二三四五六七八九十]阶$/.test(k)) {
      values.level.add(grades.indexOf(k[0])+1);
      hits.push(l);
    }
    if (l.x < .22) {
      const badge = l.traitState ? k.replace(/['’]/g,"") : k;
      const label = l.traitState && /^str[oac]?ngb[oaec]dy$/.test(badge) ? "Cường Thể" :
        traitNames.get(badge);
      if (label) {
        traits.add(label);
        if (l.traitState === "active") activeTraits.add(label);
        if (l.traitState === "inactive") inactiveTraits.add(label);
        hits.push(l);
      }
    }
    for (const [key,pattern] of Object.entries(resourceKeys)) {
      if (pattern.test(k)) { resources.add(key); hits.push(l); }
    }
    if (itemNames.has(k)) items.push(itemNames.get(k));
    // Exclude leaderboard names, side-panel labels and the bottom reserve.
    if (globalHud && (l.x < .18 || l.y > .75 || (l.x > .83 && Math.abs(l.y-.389) > .022))) continue;
    const star = k.match(starText);
    const label = k.replace(starText,"");
    const marked = sealSuffix.test(label);
    const printed = label.replace(sealSuffix,"");
    const n = globalHud && l.hud === "offer" && inShopRow(l) ?
      offerCorrections.get(printed) || printed : printed;
    if (!n) continue;
    let unit = names.get(n);
    if (globalHud && inShopRow(l)) {
      // OCR can split “Frosty Yuki” into two boxes. A lone Yuki from the
      // second box must never outrank the complete SP card in this slot.
      if (n === "yuki" && lines.some(o => inShopRow(o) && shopSlot(o.x) === shopSlot(l.x) &&
          (/^fr[oa]styyuki/.test(o.key) || (o.x < l.x && /^fr[oa]sty$/.test(o.key))))) {
        continue;
      }
      if (!unit && shopAliases.has(n)) unit = names.get(shopAliases.get(n));
      if (!unit && shopNames.has(n)) unit = {name:shopNames.get(n)};
    }
    if (!unit || (classic && (l.x > .83 || l.x < .2))) continue;
    const stars = star || neighbor(l,lines,/^(?:[123][★☆星*]|[★☆*]{1,3})$/)?.match(starText);
    candidates.push({...l, ...unit, uncertain:n.length === 1 && l.score < .93, stars:stars ? Number(stars[1] || stars[2].length) : null,
      seal:marked && carriers.includes(unit.id)});
  }
  for (const [k, set] of Object.entries(values)) if (set.size === 1) metrics[k] = [...set][0];
  const shops = anchors.filter(a => a.area === "shop");
  // A second OCR pass can see the same card. Match by slot, never by name:
  // two copies offered in different slots are two distinct purchases.
  if (globalHud) {
    const slots = new Map();
    for (const c of candidates) {
      if (!inShopRow(c)) continue;
      const slot = shopSlot(c.x);
      const old = slots.get(slot);
      if (!old || c.score > old.score) slots.set(slot,c);
    }
    const winners = new Set(slots.values());
    for (let i = candidates.length - 1; i >= 0; --i) {
      const c = candidates[i];
      if (inShopRow(c) && !winners.has(c))
        candidates.splice(i,1);
    }
    if (slots.size >= 2 || shops.length || lines.some(l => l.hud === "offer")) {
      for (const [slot, c] of slots) c.offer = slot;
    }
  }
  // Offers near a refresh button can sit above the button. A horizontal price-odds row
  // also identifies the upper shop, but do not interpret a player's HP as a price.
  const odds = lines.filter(l => /^\d{1,2}%$/.test(l.key) && l.y < .60);
  for (const l of odds) {
    if (odds.filter(o => Math.abs(l.y-o.y) < .028).length >= 3) shops.push({...l, y:l.y-.07});
  }
  // Some HUDs show a row of card names without an explicit shop heading.
  // Require an independent HUD cue and at least two aligned, unstarred card names.
  const hud = title || metrics.round !== null || metrics.level !== null || metrics.split !== null;
  if (hud && !anchors.some(a => a.area === "other")) {
    const row = candidates.filter(c => c.y > .11 && c.y < (classic ? .48 : .41) && !c.stars && !c.uncertain);
    for (const c of row) {
      if (row.some(o => Math.abs(c.x-o.x) > .07 && Math.abs(c.y-o.y) < .025)) shops.push(c);
    }
  }
  // Tiny differences in bounding-box heights must not reshuffle the row of offers.
  const rows = [];
  for (const c of candidates) {
    if (!rows.length || c.y - rows.at(-1)[0].y > .025) rows.push([]);
    rows.at(-1).push(c);
  }
  for (const l of rows.flatMap(row => row.sort((a,b) => a.x-b.x))) {
    const where = l.offer ? "shop" : region(l, anchors, shops);
    if (!where) continue;
    // A single uncertain glyph needs corroborating unit names on the same row.
    if (l.uncertain && (l.score < .82 || !hud ||
        candidates.filter(c => !c.uncertain && Math.abs(c.y-l.y) < .025 &&
          region(c,anchors,shops) === where).length < 2)) continue;
    const {id,name,stars,seal} = l;
    const piece = {id,name,stars,seal};
    if (l.offer) piece.slot = l.offer;
    (where === "shop" ? shop : field).push(piece);
    hits.push(l);
  }
  const count = Object.values(metrics).filter(n => n !== null).length;
  const pieces = field.length + shop.length;
  const visible = count >= 2 || (count > 0 && (title || resources.size > 0 || (classic && traits.size >= 2))) ||
    (pieces > 0 && Boolean(count || anchors.length || shops.length || title));
  if (!visible) return {visible:false,reason:"unreadable"};
  // Do not double-count a unit seen in both an open text panel and the 3D view.
  if (!field.length && metrics.level != null) field.push(...portraits.values());
  if (field.length > (metrics.level ?? 10)) field.length = 0;
  for (const name of inactiveTraits) {
    if (activeTraits.delete(name)) inactiveTraits.delete(name);
  }
  const total = metrics.seals;
  if (total !== null && field.filter(u => u.seal).length > total) metrics.seals = null;
  return {visible:true, ...metrics, shield, items, resources:[...resources], traits:[...traits], checkedTraits,
    activeTraits:[...activeTraits], inactiveTraits:[...inactiveTraits], field, bench, shop, boxes:hits.map(({x,y,w,h}) => ({x,y,w,h}))};
}

// Match a stationary model by unit and cell even if its score fluctuates.
const fingerprint = a => JSON.stringify(a, (key,value) => key === "aiScore" ? undefined : value);
// Track individual observations, not raw screenshots. Never carry a shop across a reroll.
export class LiveTracker {
  reset() {
    this.last = null;
    this.time = 0;
    this.hp = null;
    this.riskUntil = 0;
    this.endUntil = 0;
  }
  constructor() { this.reset(); }
  observe(next, now, single = false) {
    if (next.reason === "ended") {
      this.reset();
      if (!single) this.endUntil = now + 5500;
      return next;
    }
    if (!single && now < this.endUntil && next.round !== 1)
      return {visible:false,reason:"ended"};
    this.endUntil = 0;
    if (!next.visible || now - this.time > 5500 ||
        (next.round != null && this.last?.round != null && next.round < this.last.round)) this.reset();
    if (!next.visible) return next;
    const prev = single ? next : this.last;
    this.last = next;
    this.time = now;
    if (!prev) return {visible:false, reason:"checking"};
    const state = {...next};
    const counters = ["level","round","hp","gold","blades","seals","split"];
    for (const key of counters) {
      if (next[key] !== prev[key]) state[key] = null;
    }
    for (const key of ["field","bench","shop","items","resources","traits","activeTraits","inactiveTraits"]) {
      const known = new Map();
      for (const v of prev[key] || []) known.set(fingerprint(v),(known.get(fingerprint(v)) || 0) + 1);
      state[key] = (next[key] || []).filter(v => {
        const k = fingerprint(v);
        if (!known.get(k)) return false;
        known.set(k,known.get(k)-1);
        return true;
      });
    }
    if (!state.field.length && !state.shop.length && counters.every(k => state[k] === null))
      return {visible:false, reason:"checking"};
    state.shield = next.shield && prev.shield;
    if (state.hp !== null) {
      if (this.hp !== null && this.hp - state.hp >= 10) this.riskUntil = now + 12000;
      this.hp = state.hp;
    }
    state.losing = (state.hp !== null && state.hp <= 20) || now < this.riskUntil;
    return state;
  }
}

// Multiplicity is the number of visible cards, not the number of stars.
export function reserveCounts(bench = []) {
  const counts = new Map();
  for (const {name} of bench) counts.set(name,(counts.get(name) || 0) + 1);
  return counts;
}

export function liveAdvice(state, teams = []) {
  if (!state.visible) return null;
  const field = state.field.filter(u => u.id);
  const stats = inspectField(field);
  const shop = state.shop.map(u => u.id).filter(Boolean);
  const seals = state.seals ?? (stats.assigned >= 2 ? stats.assigned : null);
  const s = {...state, field, shop, seals};
  const hints = shopHints(s,stats).map(o => units[o.id] + " · " + o.note);
  const tip = (title, text) => ({title,text,hints});
  if (teams.length) {
    const plan = recommend(teams, {owned:state.field.map(u => u.name),shop:state.shop.map(u => u.name),
      items:state.items,level:state.level}).find(p => p.coverage > 0);
    if (!plan) return {title:"Đang chờ tên quân", text:"Chưa thấy quân nào trên sân hoặc trong cửa hàng khớp với bảng riêng.", hints:[]};
    return {title:plan.team.name, text:[plan.team.guide, plan.unmet.length && "Chưa thấy điều kiện " + plan.unmet.join(", "),
      plan.levels && "Cần cấp " + plan.team.level].filter(Boolean).join(" · ") || "Phù hợp với các quân đã đọc được.",
      hints:plan.buy.map(n => n + " · Có trong đội hình")};
  }
  if (state.losing) return {...advice(s,stats),hints};
  if (state.level !== null && state.level < 4) return tip("Tích lũy đầu trận", "Giữ quân mạnh sớm và theo dõi cơ hội lấy Ấn. Chưa cần ép đội hình cuối trận.");
  if (state.split === 8 || stats.core) {
    if (stats.core && stats.shiki >= 2 && state.level >= 9) return {...advice(s,stats),hints};
    return tip("Đã thấy mốc 8 Phân Liệt", "Ưu tiên nâng Quý và SP Tam Vĩ Hồ lên 3★ nếu chưa đủ. Bảo vệ Quý ở hàng sau.");
  }
  if (seals !== null && seals < 2) return {...advice(s,stats),hints};
  if (seals === null) {
    if (shop.includes("shiki") && stats.shiki < 2) return tip("Cửa hàng có Quý", "Nếu chưa có Quý 2★, ưu tiên giữ quân này. Chưa đọc được tổng số Ấn.");
    if (state.level >= 8 && shop.includes("enma")) return tip("Cửa hàng có Diêm Ma", "Nếu đang thiếu loại này, Diêm Ma 1★ đủ để kích hệ.");
    if (state.level >= 8) return tip("Kiểm tra quân hoàn thiện hệ", "Hướng 8 Phân Liệt cần Diêm Ma và SP Ngọc Tảo Tiền. Chưa xác định số Ấn đang có.");
    if (state.level && state.level <= 6) return tip("Giữ sức mạnh đầu trận", "Cân nhắc Giải Cơ và Tiểu Tùng Hoàn. Để dành vàng khi chưa chắc có hai Ấn.");
    return tip("Đang theo dõi bàn cờ", "Chưa nhận ra số Ấn. Ưu tiên giữ Quý và duy trì kinh tế trong lúc chờ thêm thông tin.");
  }
  if (!stats.shiki) return tip("Đã thấy ít nhất hai Ấn", "Chưa đọc được số sao của Quý. Nếu chưa đạt 2★, ưu tiên nâng Quý trước.");
  if (stats.shiki < 2) return tip("Ưu tiên Quý 2★", "Đã thấy hai Ấn và Quý 1★. Nếu đây là Quý mạnh nhất, hãy nâng sao trước khi dồn vàng lên cấp.");
  if (!state.level) return tip("Theo dõi cấp hiện tại", "Đã thấy Quý và hai Ấn. Chờ nhận diện cấp để gợi ý nhịp nâng cấp.");
  if (state.level >= 9 && stats.shiki >= 2 && stats.missing.includes("enma"))
    return tip("Chưa thấy Diêm Ma trên sân", "Nếu chưa có, tìm Diêm Ma 1★. Có thể dùng thêm Quý hoặc Hồ trong lúc chờ.");
  if (state.level >= 9 && stats.shiki >= 2 && !stats.core)
    return tip("Kiểm tra mốc 8 Phân Liệt", "Đối chiếu sáu loại tự nhiên và hai loại đã gắn Ấn. Các quân không có tên hiển thị có thể chưa được nhận diện.");
  return {...advice(s,stats),hints};
}
