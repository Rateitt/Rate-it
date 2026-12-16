"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
type Booking = {
  id: number | string;
  hotel_id: number | string;
  room_id: number | string | null;
  customer_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  check_in_date: string | null;
  check_out_date: string | null;
  guests: number | null;
  rooms_booked: number | null;
  price_per_night: number | null;
  total_price: number | null;
  currency: string | null;
  status: string | null;
  payment_status: string | null;
  special_request: string | null;
  created_at: string | null;
  country?: string | null;
};
type HotelCountry = {
  id: number | string;
  country: string | null;
};
function formatDate(value: string | null) {
  if (!value) return "Not specified";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString();
}
function formatAmount(value: number | null, currency: string | null) {
  if (value === null || value === undefined) return "Not specified";
  const amount = Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount}${currency ? ` ${currency}` : ""}`;
}
function statusStyle(status: string | null) {
  const value = (status || "Unknown").toLowerCase();
  if (
    value === "confirmed" ||
    value === "approved" ||
    value === "completed"
  ) {
    return "bg-green-100 text-green-800";
  }
  if (
    value === "cancelled" ||
    value === "rejected" ||
    value === "failed"
  ) {
    return "bg-red-100 text-red-800";
  }
  if (value === "pending" || value === "processing") {
    return "bg-yellow-100 text-yellow-800";
  }
  return "bg-gray-100 text-gray-700";
}
export default function HotelBookingsDashboard() {
  const router = useRouter();
  const [records, setRecords] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [countryFilter, setCountryFilter] = useState("All");
  const loadBookings = useCallback(async () => {
    setLoading(true);
    setMessage("");
    const { data: bookingData, error: bookingError } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (bookingError) {
      setRecords([]);
      setMessage("Unable to load hotel bookings: " + bookingError.message);
      setLoading(false);
      return;
    }
    const { data: hotelData, error: hotelError } = await supabase
      .from("hotels")
      .select("id, country");
    if (hotelError) {
      setRecords([]);
      setMessage("Unable to load hotel country information: " + hotelError.message);
      setLoading(false);
      return;
    }
    const countryByHotelId = new Map<string, string>();
    ((hotelData || []) as HotelCountry[]).forEach((hotel) => {
      if (hotel.country) {
        countryByHotelId.set(String(hotel.id), hotel.country.trim());
      }
    });
    const bookingsWithCountry = ((bookingData || []) as Booking[]).map(
      (booking) => ({
        ...booking,
        country: countryByHotelId.get(String(booking.hotel_id)) || null,
      })
    );
    setRecords(bookingsWithCountry);
    setLoading(false);
  }, []);
  useEffect(() => {
    let active = true;
    async function initialize() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !user || user.app_metadata?.role !== "admin") {
        router.replace("/admin/login");
        return;
      }
      await loadBookings();
    }
    initialize();
    return () => {
      active = false;
    };
  }, [router, loadBookings]);
  const bookingStatuses = useMemo(
    () =>
      Array.from(
        new Set(
          records
            .map((record) => record.status?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort(),
    [records]
  );
  const paymentStatuses = useMemo(
    () =>
      Array.from(
        new Set(
          records
            .map((record) => record.payment_status?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort(),
    [records]
  );
  const countries = useMemo(
    () =>
      Array.from(
        new Set(
          records
            .map((record) => record.country?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort(),
    [records]
  );
  const filteredBookings = records.filter((record) => {
    const searchValue = search.trim().toLowerCase();
    const matchesSearch =
      !searchValue ||
      String(record.id).toLowerCase().includes(searchValue) ||
      String(record.hotel_id).toLowerCase().includes(searchValue) ||
      String(record.room_id || "").toLowerCase().includes(searchValue) ||
      String(record.customer_id || "").toLowerCase().includes(searchValue) ||
      String(record.customer_name || "").toLowerCase().includes(searchValue) ||
      String(record.customer_email || "").toLowerCase().includes(searchValue) ||
      String(record.customer_phone || "").toLowerCase().includes(searchValue) ||
      String(record.country || "").toLowerCase().includes(searchValue);
    const matchesStatus =
      statusFilter === "All" || record.status === statusFilter;
    const matchesPayment =
      paymentFilter === "All" || record.payment_status === paymentFilter;
    const matchesCountry =
      countryFilter === "All" || record.country === countryFilter;
    return (
      matchesSearch &&
      matchesStatus &&
      matchesPayment &&
      matchesCountry
    );
  });
  const pendingCount = records.filter(
    (record) => record.status?.toLowerCase() === "pending"
  ).length;
  const confirmedCount = records.filter(
    (record) => record.status?.toLowerCase() === "confirmed"
  ).length;
  const cancelledCount = records.filter(
    (record) => record.status?.toLowerCase() === "cancelled"
  ).length;
  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-gray-950 px-6 py-6 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Rate-It Hotel Bookings
            </h1>
            <p className="mt-1 text-gray-300">
              View and monitor customer hotel bookings across all countries.
            </p>
          </div>
          <button
            onClick={() => router.push("/admin/login/dashboard")}
            className="rounded-lg border border-gray-500 px-5 py-3 font-semibold"
          >
            Admin Dashboard
          </button>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">
              Hotel Booking Management
            </h2>
            <p className="mt-2 text-gray-600">
              Search, inspect and monitor customer reservations by country.
            </p>
          </div>
          <button
            onClick={loadBookings}
            disabled={loading}
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Bookings"}
          </button>
        </div>
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total bookings</p>
            <p className="mt-2 text-3xl font-bold">{records.length}</p>
          </div>
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending bookings</p>
            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {pendingCount}
            </p>
          </div>
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Confirmed bookings</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {confirmedCount}
            </p>
          </div>
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Cancelled bookings</p>
            <p className="mt-2 text-3xl font-bold text-red-700">
              {cancelledCount}
            </p>
          </div>
        </div>
        {message && (
          <div
            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            role="alert"
          >
            {message}
          </div>
        )}
        <div className="mb-6 grid gap-3 md:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search customer, booking ID, country..."
            className="w-full rounded-lg border bg-white p-3"
          />
          <select
            value={countryFilter}
            onChange={(event) => setCountryFilter(event.target.value)}
            className="rounded-lg border bg-white p-3"
          >
            <option value="All">All countries</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border bg-white p-3"
          >
            <option value="All">All booking statuses</option>
            {bookingStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
            className="rounded-lg border bg-white p-3"
          >
            <option value="All">All payment statuses</option>
            {paymentStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Booking records</h3>
          <p className="text-sm text-gray-500">
            Showing {filteredBookings.length} of {records.length} bookings
          </p>
        </div>
        {loading ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            Loading hotel bookings...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <h3 className="text-xl font-bold">No bookings found</h3>
            <p className="mt-2 text-gray-500">
              Bookings will appear here when customers make reservations.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredBookings.map((booking) => (
              <article
                key={booking.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold">
                      Booking #{booking.id}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Created: {formatDate(booking.created_at)}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-blue-700">
                      Country: {booking.country || "Country not available"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-lg px-3 py-2 text-sm font-bold ${statusStyle(
                        booking.status
                      )}`}
                    >
                      Booking: {booking.status || "Unknown"}
                    </span>
                    <span
                      className={`rounded-lg px-3 py-2 text-sm font-bold ${statusStyle(
                        booking.payment_status
                      )}`}
                    >
                      Payment: {booking.payment_status || "Unknown"}
                    </span>
                  </div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-lg bg-gray-50 p-4">
                    <h4 className="mb-3 font-bold">Customer details</h4>
                    <p className="text-sm text-gray-600">
                      Name: {booking.customer_name || "Not specified"}
                    </p>
                    <p className="mt-2 break-all text-sm text-gray-600">
                      Email: {booking.customer_email || "Not specified"}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Phone: {booking.customer_phone || "Not specified"}
                    </p>
                    <p className="mt-2 break-all text-xs text-gray-500">
                      Customer ID: {booking.customer_id || "Not specified"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-4">
                    <h4 className="mb-3 font-bold">Hotel and room details</h4>
                    <p className="text-sm text-gray-600">
                      Hotel ID: {booking.hotel_id}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Country: {booking.country || "Not specified"}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Room ID: {booking.room_id ?? "Not specified"}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Guests: {booking.guests ?? "Not specified"}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Rooms booked: {booking.rooms_booked ?? "Not specified"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-4">
                    <h4 className="mb-3 font-bold">Stay details</h4>
                    <p className="text-sm text-gray-600">
                      Check-in: {formatDate(booking.check_in_date)}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Check-out: {formatDate(booking.check_out_date)}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Price per night:{" "}
                      {formatAmount(booking.price_per_night, booking.currency)}
                    </p>
                    <p className="mt-2 text-sm font-bold text-gray-900">
                      Total price:{" "}
                      {formatAmount(booking.total_price, booking.currency)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-4">
                    <h4 className="mb-3 font-bold">Special request</h4>
                    <p className="whitespace-pre-wrap text-sm text-gray-600">
                      {booking.special_request || "No special request."}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}