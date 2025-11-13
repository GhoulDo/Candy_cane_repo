import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { getSupabaseServerClient } from "@/lib/supabase/server";

async function requireAdmin(_req: NextRequest) {
  const token = cookies().get("authToken")?.value;
  if (!token) throw new Error("NO_AUTH");
  const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret");
  const { payload } = await jwtVerify(token, secret);
  if (!payload || (payload as any).role !== "admin") throw new Error("FORBIDDEN");
  return payload as any;
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin(_req);
    const supabase = getSupabaseServerClient();
    const { data: closure, error } = await supabase
      .from("cash_closures")
      .select("*")
      .eq("id", params.id)
      .single();
    if (error) throw error;

    const { data: movements, error: mErr } = await supabase
      .from("cash_movements")
      .select("*")
      .eq("closure_id", params.id)
      .order("movement_date", { ascending: true })
      .order("created_at", { ascending: true });
    if (mErr) throw mErr;

    return NextResponse.json({ closure, movements });
  } catch (e: any) {
    const code = e?.message === "NO_AUTH" ? 401 : e?.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e?.message || "Server error" }, { status: code });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin(req);
    const body = await req.json();
    const { opening_cash_balance, bank_amount_day, notes } = body || {};
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("cash_closures")
      .update({ opening_cash_balance, bank_amount_day, notes })
      .eq("id", params.id)
      .select("*")
      .single();
    if (error) throw error;

    await supabase.rpc("fn_recompute_cash_closure", { _closure_id: data.id }).catch(() => {});
    return NextResponse.json({ closure: data });
  } catch (e: any) {
    const code = e?.message === "NO_AUTH" ? 401 : e?.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e?.message || "Server error" }, { status: code });
  }
}


