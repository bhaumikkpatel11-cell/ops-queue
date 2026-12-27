import { expect, test } from "vitest";
import { assign, type Agent, type Request } from "../lib/assign";

const agent = (id: string, capacityPoints: number, skills = ["api"]): Agent => ({ id, name: id, skills, capacityPoints });
const req = (id: string, extra: Partial<Request> = {}): Request => ({
  id, title: id, priority: 1, createdAt: "2026-11-10T09:00:00Z", skill: "api", effortPoints: 1,
  assignedAgentId: null, unassignedReason: null, ...extra,
});

test("skill mismatch", () => {
  const [r] = assign([agent("A1", 5)], [req("R1", { skill: "security" })]);
  expect(r.unassignedReason).toBe("no_matching_skill");
});

test("insufficient capacity, counting existing assignments", () => {
  const result = assign([agent("A1", 3)], [req("R1", { effortPoints: 2, assignedAgentId: "A1" }), req("R2", { effortPoints: 2 })]);
  expect(result[1].unassignedReason).toBe("no_capacity");
});

test("tie goes to the lowest agent ID", () => {
  const [r] = assign([agent("A2", 3), agent("A1", 3)], [req("R1")]);
  expect(r.assignedAgentId).toBe("A1");
});

test("most remaining capacity wins", () => {
  const [r] = assign([agent("A1", 2), agent("A2", 4)], [req("R1")]);
  expect(r.assignedAgentId).toBe("A2");
});

test.each([
  ["priority", req("R1", { priority: 2 }), req("R2", { priority: 1 })],
  ["createdAt", req("R1", { createdAt: "2026-11-10T10:00:00Z" }), req("R2")],
  ["request ID", req("R3"), req("R2")],
])("orders by %s", (_name, later, first) => {
  const result = assign([agent("A1", 1)], [later, first]);
  expect(result.find((r) => r.id === "R2")!.assignedAgentId).toBe("A1");
});
