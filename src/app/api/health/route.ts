import { connection } from "next/server";
import { deployment } from "@/lib/deployment";

export async function GET() {
  await connection();
  return Response.json({ status: "ok", ...deployment() }, { headers: { "Cache-Control": "no-store" } });
}
