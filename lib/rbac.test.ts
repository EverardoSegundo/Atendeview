import { test } from "node:test";
import assert from "node:assert/strict";
import { customerScope } from "./rbac";
test("corretor só vê os próprios clientes", () =>
  assert.deepEqual(customerScope({ id: "a", role: "AGENT", teamId: "t" }), { agentId: "a" }));
test("gestor sem equipe não vê clientes sem equipe", () =>
  assert.deepEqual(customerScope({ id: "g", role: "MANAGER", teamId: null }), { teamId: "nenhuma" }));
