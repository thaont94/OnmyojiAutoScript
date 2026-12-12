// Run with Node.js 22.7+ from the repository root: node --test tests/demon_duel.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {compare, fold, parseTeams, recommend} from "../module/server/web/ui/dd/model.js";

const table = `Bảng minh họa
| Đội hình | Cấp | Điều kiện | Hàng trước | Hàng sau | Chủ lực | Nâng sao | Ngự hồn | Cách chơi |
|:--|---:|---|---|---|---|---|---|---|
| **Đội A** | 3 | Không | A, -, B | -, C, - | C | 2★ | X | Ghi chú 1 |
| Đội B | 4 | Vật phẩm X, Vật phẩm X | A, A, - | B, D, - | B | 3★ | Y | Ghi chú 2 |`;
const teams = parseTeams(table);
const initial = {owned: [], shop: [], items: [], level:null};

test("Markdown retains position, required copies and strategy notes", () => {
  assert.equal(teams.length, 2);
  assert.deepEqual(teams[0], {name:"Đội A", level:3, needs:[], front:["A","—","B"],
    back:["—","C","—"], units:["A","B","C"], carry:"C", stars:"2★", souls:"X", guide:"Ghi chú 1"});
  assert.deepEqual(teams[1].units, ["A","A","B","D"]);
  assert.deepEqual(teams[1].needs, ["Vật phẩm X","Vật phẩm X"]);
});

test("ChatGPT code fences, JSON and copied spreadsheet rows", () => {
  const tsv = "Đội hình\tQuân\tCách chơi\nA\tX, Y\t";
  const json = JSON.stringify({teams: [{name:"A",units:["X","Y"]}]});
  assert.deepEqual(parseTeams(tsv), parseTeams("```json\n" + json + "\n```"));
  assert.deepEqual(parseTeams("```markdown\n" + table + "\n```"), teams);
  assert.equal(parseTeams("Đội hình|Quân\nĐội 1|A<br/>B")[0].units.length, 2);
});

test("Search ignores diacritics, comparisons preserve distinct unit names", () => {
  assert.equal(fold("Đội Mẫu"), "doi mau");
  assert.deepEqual(compare(["Mây", "May"], ["MÂY".normalize("NFD")]).missing, ["May"]);
});

test("One shop slot covers only one copy, never an already owned slot", () => {
  const {missing, buy, unavailable, unmet} = recommend([teams[1]], {
    ...initial, owned:["A"], shop:["A","A","D"], items:["Vật phẩm X"]
  })[0];
  assert.deepEqual(missing, ["A","B","D"]);
  assert.deepEqual(buy, ["A","D"]);
  assert.deepEqual(unavailable, ["B"]);
  assert.deepEqual(unmet, ["Vật phẩm X"]);
});

test("Required items and minimum level outrank availability", () => {
  const state = {...initial, owned:["A","B","D"], shop:["A"], level:4};
  const first = m => recommend(teams, m)[0].team.name;
  assert.equal(first(state), "Đội A");
  state.items = ["Vật phẩm X","Vật phẩm X"];
  assert.equal(first(state), "Đội B");
  assert.equal(first({...state,level:3}), "Đội A");
  assert.equal(first(initial), "Đội A");
});

test("Invalid or ambiguous tables fail without returning partial results", () => {
  for (const bad of ["", "{", "[]", "lịch sử chat", "Đội hình|Quân\nA|—",
    "Đội hình|Quân|Quân\nA|B|C", "Đội hình|Quân|Cấp\nA|B|2–5",
    "Đội hình|Quân|Hàng sau\nA|B|C", "Đội hình|Quân\nA|B\na|D",
    "Đội hình|Quân\nA|B\nC|D|E", "X".repeat(512001)])
    assert.throws(() => parseTeams(bad));
});
