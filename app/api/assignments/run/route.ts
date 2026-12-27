import { getDb, runAssignment } from "../../../../lib/db";


export function POST() {
  return Response.json(runAssignment(getDb()));
}
