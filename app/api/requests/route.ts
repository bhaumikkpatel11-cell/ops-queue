import { createRequest, getDb, listRequests } from "../../../lib/db";
import { validate } from "../../../lib/validate";
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(listRequests(getDb()));
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ errors: ["Body is not valid JSON."] }, { status: 400 });
  }
  const result = validate(body);
  if ("errors" in result) return Response.json(result, { status: 400 });
  return Response.json(createRequest(getDb(), result.data), { status: 201 });
}
