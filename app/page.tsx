"use client";
import { useEffect, useState } from "react";
import type { Agent, Request } from "../lib/assign";

const PRIORITY: Record<number, string> = { 1: "1 - High", 2: "2 - Medium", 3: "3 - Low" };
const REASON: Record<string, string> = {
  no_matching_skill: "No agent has this skill",
  no_capacity: "No skilled agent has enough capacity",
};
const emptyForm = { title: "", priority: "2", skill: "api", effortPoints: "1" };

async function api(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new Error(data?.errors?.join(" ") ?? "Something went wrong. Try again.");
  return data;
}

export default function Page() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: "", error: false });

  async function load() {
    const [r, a] = await Promise.all([api("/api/requests"), api("/api/agents")]);
    setRequests(r);
    setAgents(a);
  }

  const showError = (e: unknown) => setMessage({ text: (e as Error).message, error: true });

  useEffect(() => {
    load().catch(showError).finally(() => setLoading(false));
  }, []);

  async function act(work: () => Promise<string>) {
    setMessage({ text: "", error: false });
    try {
      const text = await work();
      await load();
      setMessage({ text, error: false });
    } catch (e) {
      showError(e);
    }
  }

  function addRequest(event: React.FormEvent) {
    event.preventDefault();
    act(async () => {
      const created = await api("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, priority: Number(form.priority), effortPoints: Number(form.effortPoints) }),
      });
      setForm(emptyForm);
      return `Added ${created.id}.`;
    });
  }

  function run() {
    act(async () => {
      const s = await api("/api/assignments/run", { method: "POST" });
      const why = s.unassigned.map((u: { id: string; reason: string }) => `${u.id}: ${REASON[u.reason]}`).join("; ");
      return `Assigned ${s.assignedCount}. ${s.unassigned.length} unassigned. ${why}`;
    });
  }

  const shown = requests.filter(
    (r) =>
      (priority === "all" || r.priority === Number(priority)) &&
      (status === "all" || (status === "assigned") === Boolean(r.assignedAgentId)),
  );
  const agentName = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <main>
      <h1>Ops Queue</h1>

      <h2>Add a request</h2>
      <form className="row" onSubmit={addRequest}>
        <label>Title
          <input value={form.title} onChange={set("title")} required minLength={3} maxLength={120} />
        </label>
        <label>Priority
          <select value={form.priority} onChange={set("priority")}>
            {[1, 2, 3].map((p) => <option key={p} value={p}>{PRIORITY[p]}</option>)}
          </select>
        </label>
        <label>Skill
          <select value={form.skill} onChange={set("skill")}>
            {["api", "ui", "data", "security"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Effort (1-5)
          <input type="number" min={1} max={5} step={1} required value={form.effortPoints} onChange={set("effortPoints")} />
        </label>
        <button>Add request</button>
      </form>

      <h2>Queue</h2>
      <div className="row">
        <label>Filter by priority
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="all">All</option>
            {[1, 2, 3].map((p) => <option key={p} value={p}>{PRIORITY[p]}</option>)}
          </select>
        </label>
        <label>Filter by assignment
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All</option>
            <option value="assigned">Assigned</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </label>
        <button onClick={run}>{"Run assignment"}</button>
      </div>

      {message.text && (
        <p role="status" className={message.error ? "message error" : "message"}>{message.text}</p>
      )}

      {loading ? <p>Loading...</p> : shown.length === 0 ? <p>No requests to show.</p> : (
        <div className="table">
          <table>
            <thead>
              <tr><th>ID</th><th>Title</th><th>Priority</th><th>Skill</th><th>Effort</th><th>Assignment</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td><td>{r.title}</td><td>{PRIORITY[r.priority]}</td><td>{r.skill}</td><td>{r.effortPoints}</td>
                  <td>
                    {r.assignedAgentId ? `Assigned to ${agentName(r.assignedAgentId)}`
                      : r.unassignedReason ? `Unassigned: ${REASON[r.unassignedReason]}`
                      : "Not processed yet"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
