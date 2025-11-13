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

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);
    const { searchParams } = new URL(req.url);
    const site = searchParams.get("site") || undefined;
    const from = searchParams.get("from") || undefined;
    const to = searchParams.get("to") || undefined;

    const supabase = getSupabaseServerClient();
    let query = supabase.from("cash_closures").select("*").order("closure_date", { ascending: false });
    if (site) query = query.eq("site", site);
    if (from) query = query.gte("closure_date", from);
    if (to) query = query.lte("closure_date", to);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ closures: data });
  } catch (e: any) {
    const code = e?.message === "NO_AUTH" ? 401 : e?.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e?.message || "Server error" }, { status: code });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAdmin(req);
    const body = await req.json();
    const {
      closure_date,
      site,
      opening_cash_balance = 0,
      bank_amount_day = 0,
      notes,
    } = body || {};

    if (!closure_date) {
      return NextResponse.json({ error: "closure_date es requerido" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("cash_closures")
      .insert([
        {
          closure_date,
          site,
          responsible_id: payload.userId,
          opening_cash_balance,
          bank_amount_day,
          notes,
        },
      ])
      .select("*")
      .single();
    if (error) throw error;

    // Recalcular totales por si hay movimientos previos (en teoría no debería haber)
    await supabase.rpc("fn_recompute_cash_closure", { _closure_id: data.id }).catch(() => {});

    return NextResponse.json({ closure: data }, { status: 201 });
  } catch (e: any) {
    const code = e?.message === "NO_AUTH" ? 401 : e?.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e?.message || "Server error" }, { status: code });
  }
}


