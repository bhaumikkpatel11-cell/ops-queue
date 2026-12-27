export type Agent = { id: string; name: string; skills: string[]; capacityPoints: number };
export type Request = {
  id: string; title: string; priority: number; createdAt: string;
  skill: string; effortPoints: number;
  assignedAgentId: string | null; unassignedReason: string | null;
};

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Greedy assignment. Returns new request objects and does not change the input. */
export function assign(agents: Agent[], requests: Request[]): Request[] {
  const result = requests.map((r) => ({ ...r }));

  // Capacity already used by earlier assignments
  const remaining = new Map(agents.map((a) => [a.id, a.capacityPoints]));
  for (const r of result) {
    if (r.assignedAgentId) {
      remaining.set(r.assignedAgentId, remaining.get(r.assignedAgentId)! - r.effortPoints);
    }
  }

  const queue = result.filter((r) => !r.assignedAgentId).sort((a, b) => a.priority - b.priority || Date.parse(a.createdAt) - Date.parse(b.createdAt) || byId(a, b));

  for (const request of queue) {
    const skilled = agents.filter((a) => a.skills.includes(request.skill));
    const able = skilled.filter((a) => remaining.get(a.id)! >= request.effortPoints);
    able.sort((a, b) => remaining.get(b.id)! - remaining.get(a.id)! || byId(a, b));
    const best = able[0];

    if (best) {
      request.assignedAgentId = best.id;
      request.unassignedReason = null;
      remaining.set(best.id, remaining.get(best.id)! - request.effortPoints);
    } else {
      request.unassignedReason = skilled.length === 0 ? "no_matching_skill" : "no_capacity";
    }
  }
  return result;
}
