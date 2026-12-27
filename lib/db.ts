import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import seed from "../seed.json";
import { assign, type Agent, type Request } from "./assign";
import type { NewRequest } from "./validate";

export function openDb(file: string) {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, name TEXT, skills TEXT, capacityPoints INTEGER);
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, title TEXT, priority INTEGER, createdAt TEXT, skill TEXT, effortPoints INTEGER,
      assignedAgentId TEXT REFERENCES agents(id), unassignedReason TEXT);
  `);


  if (!db.prepare("SELECT 1 FROM agents LIMIT 1").get()) {
    transaction(db, () => {
      const addAgent = db.prepare("INSERT INTO agents VALUES (?, ?, ?, ?)");
      for (const a of seed.agents) addAgent.run(a.id, a.name, JSON.stringify(a.skills), a.capacityPoints);
      for (const r of seed.requests) insert(db, r);
    });
  }
  return db;
}


function transaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = work();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function insert(db: DatabaseSync, r: NewRequest & { id: string; createdAt: string }) {
  db.prepare("INSERT INTO requests VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)")
    .run(r.id, r.title, r.priority, r.createdAt, r.skill, r.effortPoints);
}

export function listAgents(db: DatabaseSync): Agent[] {
  return db.prepare("SELECT * FROM agents ORDER BY id").all()
    .map((a: any) => ({ ...a, skills: JSON.parse(a.skills) }));
}

export function listRequests(db: DatabaseSync): Request[] {
  return db.prepare("SELECT * FROM requests ORDER BY priority, createdAt, id").all()
    .map((r: any) => ({ ...r }));
}

export function createRequest(db: DatabaseSync, data: NewRequest) {
  return transaction(db, () => {
    const { n } = db.prepare("SELECT MAX(CAST(SUBSTR(id, 2) AS INTEGER)) AS n FROM requests").get() as { n: number | null };
    const request = { ...data, id: `R${(n ?? 100) + 1}`, createdAt: new Date().toISOString() };
    insert(db, request);
    return { ...request, assignedAgentId: null, unassignedReason: null };
  });
}

export function runAssignment(db: DatabaseSync) {
  return transaction(db, () => {
    const before = listRequests(db);
    const after = assign(listAgents(db), before);
    const save = db.prepare("UPDATE requests SET assignedAgentId = ?, unassignedReason = ? WHERE id = ?");
    for (const r of after) save.run(r.assignedAgentId, r.unassignedReason, r.id);

    const waiting = new Set(before.filter((r) => !r.assignedAgentId).map((r) => r.id));
    const unassigned = after.filter((r) => !r.assignedAgentId);
    return {
      assignedCount: after.filter((r) => waiting.has(r.id) && r.assignedAgentId).length,
      unassignedIds: unassigned.map((r) => r.id),
      unassigned: unassigned.map((r) => ({ id: r.id, reason: r.unassignedReason })),
    };
  });
}

let shared: DatabaseSync | undefined;
export function getDb() {
  return (shared ??= openDb(process.env.DB_FILE ?? path.join(process.cwd(), "data", "queue.db")));
}
