export const SKILLS = ["api", "ui", "data", "security"];
export type NewRequest = { title: string; priority: number; skill: string; effortPoints: number };

const isIntBetween = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

export function validate(body: unknown): { data: NewRequest } | { errors: string[] } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { errors: ["Body must be a JSON object."] };
  }
  const { title, priority, skill, effortPoints } = body as Record<string, unknown>;
  const clean = typeof title === "string" ? title.trim() : "";
  const errors: string[] = [];
  if (clean.length < 3 || clean.length > 120) errors.push("Title must be 3 to 120 characters.");
  if (!isIntBetween(priority, 1, 3)) errors.push("Priority must be 1, 2 or 3.");
  if (typeof skill !== "string" || !SKILLS.includes(skill)) errors.push("Skill must be api, ui, data or security.");
  if (!isIntBetween(effortPoints, 1, 5)) errors.push("Effort must be a whole number from 1 to 5.");
  if (errors.length) return { errors };
  return { data: { title: clean, priority: priority as number, skill: skill as string, effortPoints: effortPoints as number } };
}
