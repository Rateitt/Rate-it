import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");
    const token = authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !anonKey || !serviceKey) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    // Verify the logged-in user.
    const authClient = createClient(url, anonKey);

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (
      authError ||
      !user ||
      user.app_metadata?.role !== "admin"
    ) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    // Use the service-role key only on the server.
    const adminClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const search =
      request.nextUrl.searchParams.get("q")?.trim() || "";

    let customerQuery = adminClient
      .from("customers")
      .select("id, full_name, email, phone, created_at")
      .order("created_at", { ascending: false })
      .limit(200);

    if (search) {
      const safeSearch = search.replace(/[,%()]/g, "");

      customerQuery = customerQuery.or(
        `full_name.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%`
      );
    }

    const [
      { data: customers, error: customerError },
      { data: bookings, error: bookingError },
      { data: ratings, error: ratingError },
    ] = await Promise.all([
      customerQuery,
      adminClient.from("bookings").select("customer_id"),
      adminClient.from("ratings").select("customer_id"),
    ]);

    if (customerError || bookingError || ratingError) {
      console.error("Customer management query error:", {
        customerError,
        bookingError,
        ratingError,
      });

      return NextResponse.json(
        { error: "Unable to load customer records." },
        { status: 500 }
      );
    }

    const bookingCounts: Record<string, number> = {};
    const ratingCounts: Record<string, number> = {};

    for (const booking of bookings || []) {
      if (booking.customer_id) {
        bookingCounts[booking.customer_id] =
          (bookingCounts[booking.customer_id] || 0) + 1;
      }
    }

    for (const rating of ratings || []) {
      if (rating.customer_id) {
        ratingCounts[rating.customer_id] =
          (ratingCounts[rating.customer_id] || 0) + 1;
      }
    }

    const results = (customers || []).map((customer) => ({
      ...customer,
      booking_count: bookingCounts[customer.id] || 0,
      rating_count: ratingCounts[customer.id] || 0,
    }));

    return NextResponse.json({ customers: results });
  } catch (error) {
    console.error("Customer management API error:", error);

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}