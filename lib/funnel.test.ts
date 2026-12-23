import { test } from "node:test";
import assert from "node:assert/strict";
import { isStale, lostReasonError } from "./funnel";

test("exige motivo de perda e aceita os demais estados sem motivo", () => {
  assert.ok(lostReasonError("LOST", "  "));
  assert.equal(lostReasonError("LOST", "Preço"), null);
  assert.equal(lostReasonError("WON"), null);
});
test("marca retorno a partir de sete dias sem atividade", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  assert.equal(isStale(new Date("2026-12-15T12:00:00Z"), now), true);
  assert.equal(isStale(new Date("2026-12-15T12:00:01Z"), now), false);
});
