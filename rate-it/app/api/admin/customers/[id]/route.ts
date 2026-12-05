import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const token = authorization.slice(7);

    const authClient = createClient(supabaseUrl, supabaseKey);

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user || user.app_metadata?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    if (!serviceRoleKey) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const customerId = request.nextUrl.pathname.split("/").filter(Boolean).pop();

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!customerId || !uuidPattern.test(customerId)) {
      return NextResponse.json(
        { error: "Invalid customer ID" },
        { status: 400 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: customer, error: customerError } = await adminClient
      .from("customers")
      .select("id, full_name, email, phone, created_at")
      .eq("id", customerId)
      .maybeSingle();

    if (customerError) {
      throw customerError;
    }

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const { data: bookings, error: bookingsError } = await adminClient
      .from("bookings")
      .select(
        "id, hotel_id, room_id, customer_id, customer_name, customer_email, customer_phone, check_in_date, check_out_date, guests, rooms_booked, price_per_night, total_price, status, payment_status, special_request, created_at"
      )
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });

    if (bookingsError) {
      throw bookingsError;
    }

    const { data: ratings, error: ratingsError } = await adminClient
      .from("ratings")
      .select("id, rating, review, hotel_id, customer_id, created_at")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });

    if (ratingsError) {
      throw ratingsError;
    }

    return NextResponse.json({
      customer,
      bookings: bookings || [],
      ratings: ratings || [],
    });
  } catch (error) {
    console.error("Admin customer profile error:", error);

    return NextResponse.json(
      { error: "Unable to load customer profile" },
      { status: 500 }
    );
  }
}