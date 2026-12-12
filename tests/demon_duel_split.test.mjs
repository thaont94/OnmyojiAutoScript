// Run with node --test tests/demon_duel*.test.mjs (Node 22.7+).
import test from "node:test";
import assert from "node:assert/strict";
import {advice, boards, example, freshSplit, inspectField, referenceSlots, shopHints, validState}
  from "../module/server/web/ui/dd/split.js";
import {facts, gaps, gear, counters} from "../module/server/web/ui/dd/research.js";

const unit = (id, stars = 1, seal = false) => ({id, stars, seal});
const decision = update => advice({...freshSplit(), ...update}).key;

test("DD §41 prioritizes HP over all seal, unit, and level conditions", () => {
  for (const seals of [0,1,2,3]) {
    assert.equal(decision({seals, losing:true}), "stabilize");
  }
  assert.equal(decision({...example(31), losing:true}), "stabilize");
  assert.equal(decision({seals:0}), "economy");
  assert.equal(decision({seals:1}), "bait");
  assert.equal(decision({seals:1, exhausted:true}), "pivot");
});

test("Holding two seals changes the plan but does not activate a trait", () => {
  const field = [unit("shiki"), unit("shiki")];
  assert.equal(decision({seals:2, field}), "shiki");
  assert.equal(inspectField(field).tier, 0);
  field[1].stars = 2;
  for (const level of [6,7,8]) assert.equal(decision({level, seals:2, field}), "level");
  assert.equal(decision({level:9, seals:2, field}), "enma");
  field.push(unit("enma"));
  assert.equal(decision({level:9, seals:2, field}), "complete");
  assert.equal(inspectField(field).natural, 2);
});

test("Reconstructed rounds 28 and 31 have different duplicate units but the same 8 types", () => {
  const rows = {
    28:["kaoru","fox","fox",null,"haku",null],
    31:["kaoru","fox",null,"haku","haku",null]
  };
  for (const round of [28,31]) {
    const state = example(round);
    assert.ok(validState(state));
    assert.deepEqual(boards[round].map(u => u?.id ?? null), [...rows[round],"shiki","tama","enma","kani","pine",null]);
    assert.deepEqual(boards[round].map(u => u?.stars ?? 0),
      [...(round === 28 ? [3,2,2,0,1,0] : [3,3,0,1,1,0]),3,2,1,2,2,0]);
    const stats = inspectField(state.field);
    assert.equal(state.field.length, 9);
    assert.equal(stats.natural, 6);
    assert.equal(stats.marked, 2);
    assert.equal(stats.assigned, round === 28 ? 2 : 3);
    assert.equal(stats.core, true);
    assert.equal(stats.tier, 8);
    assert.equal(stats.three, round === 28 ? 2 : 3);
    assert.equal(decision(state), round === 28 ? "upgrade" : "position");
  }
});

test("Two marked Haku copies do not stand in for the missing second carrier type", () => {
  const s = example(31);
  s.field.find(u => u.id === "kaoru").seal = false;
  const stats = inspectField(s.field);
  assert.equal(stats.marked, 1);
  assert.equal(stats.assigned, 2);
  assert.equal(stats.tier, 6);
  assert.equal(stats.core, false);
  assert.equal(decision(s), "complete");
  assert.ok(example(31).field[0].seal, "examples must be independent");
  s.field[0] = unit("lamp",1,true);
  assert.equal(inspectField(s.field).core, true);
});

test("Reference copies and shop results never count as deployed units", () => {
  const s = example(28);
  s.field.splice(1,1);
  const onlyFox = referenceSlots(28,s.field).filter(c => c?.current?.id === "fox");
  assert.equal(onlyFox.length,1);
  s.field = s.field.filter(u => u.id !== "enma");
  s.shop = ["haku","enma","fox"];
  assert.equal(shopHints(s)[0].id, "enma");
  assert.equal(decision(s), "enma");
  assert.equal(inspectField(s.field).core,false);
  assert.ok(!shopHints(s).some(o => o.id === "haku"));
});

test("Corrupt or impossible saves are ignored", () => {
  const state = example(28);
  assert.ok(validState(freshSplit()));
  for (const obj of [null, {}, {...state, level:8}, {...state, seals:1},
    {...state, field:[unit("shiki",2,true)]}, {...state, field:[unit("unknown")]},
    {...state, field:[unit("fox",4)]}, {...state, shop:["shiki","shiki"]}]) {
    assert.ok(!validState(obj));
  }
});

test("Separate notes from unresolved research and preserve uncertainty", () => {
  assert.equal(facts.length,42);
  assert.equal(gaps.length,18);
  assert.equal(gear.length,8);
  for (const name of ["Frost","Mt. Oe","8 Đoạn Nhận"]) assert.match(counters[name],/^E ·/);
  assert.equal(facts[39][0],"E");
  assert.match(facts[40][1],/bậc thẻ/);
});

test("Extra seal on a third type does not certify an unverified five-natural build", () => {
  const state = example(28);
  state.field[1] = unit("lamp",1,true);
  state.field = state.field.filter(u => u.id !== "pine");
  state.seals = 3;
  assert.equal(inspectField(state.field).tier, null);
  assert.equal(decision(state), "complete");
});

test("Shop supports situational duplicate picks without counting them towards the trait", () => {
  const state = example(28);
  state.field = state.field.filter(u => u.id !== "enma");
  state.field.splice(1,1);
  state.seals = 3;
  state.shield = true;
  state.shop = ["fox", "haku", "shiki", "enma"];
  const offers = shopHints(state);
  assert.equal(offers[0].id,"enma");
  assert.match(offers.find(o => o.id === "fox").note,/Bạng Tinh/);
  assert.match(offers.find(o => o.id === "haku").note,/Ấn dư/);
  assert.match(offers.find(o => o.id === "shiki").note,/thiếu Diêm Ma/);
  assert.equal(inspectField(state.field).tier,6);
});
