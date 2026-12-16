import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Supabase environment variables are not configured." },
        { status: 500 }
      );
    }

    const authClient = createClient(supabaseUrl, supabaseKey);
    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (
      authError ||
      !authData.user ||
      authData.user.app_metadata?.role !== "admin"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const search = request.nextUrl.searchParams.get("q")?.trim() || "";

    let customersQuery = adminClient
      .from("customers")
      .select("id, full_name, email, phone, created_at")
      .order("created_at", { ascending: false });

    if (search) {
      const safeSearch = search.replace(/[,%()]/g, " ");
      customersQuery = customersQuery.or(
        `full_name.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%`
      );
    }

    const [
      { data: customers, error: customersError },
      { data: bookings, error: bookingsError },
      { data: ratings, error: ratingsError },
      { data: hotels, error: hotelsError },
    ] = await Promise.all([
      customersQuery,
      adminClient.from("bookings").select("customer_id, hotel_id"),
      adminClient.from("ratings").select("customer_id"),
      adminClient.from("hotels").select("id, country"),
    ]);

    if (customersError) {
      return NextResponse.json(
        { error: customersError.message },
        { status: 500 }
      );
    }

    if (bookingsError || ratingsError || hotelsError) {
      return NextResponse.json(
        {
          error:
            bookingsError?.message ||
            ratingsError?.message ||
            hotelsError?.message ||
            "Unable to load customer booking information.",
        },
        { status: 500 }
      );
    }

    const hotelCountryById = new Map<string, string>();

    for (const hotel of hotels || []) {
      if (hotel.id != null && hotel.country?.trim()) {
        hotelCountryById.set(String(hotel.id), hotel.country.trim());
      }
    }

    const bookingCountByCustomer = new Map<string, number>();
    const bookingCountriesByCustomer = new Map<string, Set<string>>();

    for (const booking of bookings || []) {
      if (!booking.customer_id) continue;

      const customerId = String(booking.customer_id);

      bookingCountByCustomer.set(
        customerId,
        (bookingCountByCustomer.get(customerId) || 0) + 1
      );

      if (booking.hotel_id != null) {
        const country = hotelCountryById.get(String(booking.hotel_id));

        if (country) {
          if (!bookingCountriesByCustomer.has(customerId)) {
            bookingCountriesByCustomer.set(customerId, new Set<string>());
          }

          bookingCountriesByCustomer.get(customerId)!.add(country);
        }
      }
    }

    const ratingCountByCustomer = new Map<string, number>();

    for (const rating of ratings || []) {
      if (!rating.customer_id) continue;

      const customerId = String(rating.customer_id);
      ratingCountByCustomer.set(
        customerId,
        (ratingCountByCustomer.get(customerId) || 0) + 1
      );
    }

    const results = (customers || []).map((customer) => {
      const customerId = String(customer.id);
      const bookingCountries = Array.from(
        bookingCountriesByCustomer.get(customerId) || []
      ).sort((a, b) => a.localeCompare(b));

      return {
        ...customer,
        booking_count: bookingCountByCustomer.get(customerId) || 0,
        rating_count: ratingCountByCustomer.get(customerId) || 0,
        booking_countries: bookingCountries,
      };
    });

    return NextResponse.json({ customers: results });
  } catch (error) {
    console.error("Admin customers API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while loading customers." },
      { status: 500 }
    );
  }
}