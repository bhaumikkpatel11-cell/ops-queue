import { getDb, listAgents } from "../../../lib/db";
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(listAgents(getDb()));
}
