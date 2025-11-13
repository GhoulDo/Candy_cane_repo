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
    const { data, error } = await supabase
      .from("cash_movements")
      .select("*")
      .eq("closure_id", params.id)
      .order("movement_date", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ movements: data });
  } catch (e: any) {
    const code = e?.message === "NO_AUTH" ? 401 : e?.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e?.message || "Server error" }, { status: code });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin(req);
    const body = await req.json();
    const {
      description,
      category,
      movement_type,
      quantity,
      unit_price,
      manual_amount,
      observations,
      movement_date,
    } = body || {};

    if (!description || !movement_type) {
      return NextResponse.json({ error: "description y movement_type son requeridos" }, { status: 400 });
    }
    if (manual_amount == null && (quantity == null || unit_price == null)) {
      return NextResponse.json({ error: "Proporciona manual_amount o quantity+unit_price" }, { status: 400 });
    }
    if (manual_amount != null && (quantity != null || unit_price != null)) {
      return NextResponse.json({ error: "manual_amount no puede coexistir con quantity/unit_price" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("cash_movements")
      .insert([
        {
          closure_id: params.id,
          movement_date,
          description,
          category,
          movement_type,
          quantity,
          unit_price,
          manual_amount,
          observations,
        },
      ])
      .select("*")
      .single();
    if (error) throw error;

    await supabase.rpc("fn_recompute_cash_closure", { _closure_id: params.id }).catch(() => {});
    return NextResponse.json({ movement: data }, { status: 201 });
  } catch (e: any) {
    const code = e?.message === "NO_AUTH" ? 401 : e?.message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: e?.message || "Server error" }, { status: code });
  }
}


