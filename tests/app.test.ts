import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { createRequest, listRequests, openDb, runAssignment } from "../lib/db";
import { validate } from "../lib/validate";

const newDbFile = () => path.join(mkdtempSync(path.join(tmpdir(), "queue-")), "test.db");
const good = { title: "Fix login", priority: 1, skill: "api", effortPoints: 1 };

test("seed result is correct and a second run changes nothing", () => {
  const db = openDb(newDbFile());
  const first = runAssignment(db);
  expect(first.assignedCount).toBe(6);
  expect(first.unassignedIds).toEqual(["R105", "R106", "R108"]);
  const agents = Object.fromEntries(listRequests(db).map((r) => [r.id, r.assignedAgentId]));
  expect(agents).toMatchObject({ R101: "A2", R103: "A3", R102: "A1", R107: "A1", R104: "A2", R109: "A2" });

  const before = listRequests(db);
  expect(runAssignment(db).assignedCount).toBe(0);
  expect(listRequests(db)).toEqual(before);
});

test("data survives reopening and seed is not loaded twice", () => {
  const file = newDbFile();
  const db = openDb(file);
  const created = createRequest(db, good);
  runAssignment(db);
  const before = listRequests(db);
  db.close();

  const reopened = openDb(file);
  expect(created.id).toBe("R110");
  expect(listRequests(reopened)).toEqual(before);
  expect(before).toHaveLength(10);
});

test("accepts a valid request", () => {
  expect(validate(good)).toEqual({ data: good });
});

test.each([
  null, [], "text",
  { ...good, title: "  a " }, { ...good, title: "x".repeat(121) },
  { ...good, priority: 4 }, { ...good, priority: "1" },
  { ...good, skill: "cooking" },
  { ...good, effortPoints: 0 }, { ...good, effortPoints: 1.5 }, { ...good, effortPoints: 6 },
])("rejects bad input %j", (body) => {
  expect(validate(body)).toHaveProperty("errors");
});
