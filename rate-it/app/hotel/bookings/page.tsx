"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type Hotel = {
  id: number;
  hotel_name: string | null;
};

type HotelBooking = {
  id: number;
  hotel_id: number;
  customer_id?: string | null;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  check_in_date?: string | null;
  check_out_date?: string | null;
  guests?: number | null;
  rooms_booked?: number | null;
  total_price?: number | null;
  currency?: string | null;
  status?: string | null;
  payment_status?: string | null;
  special_request?: string | null;
  created_at?: string | null;
};

type BookingStatus = "confirmed" | "cancelled" | "completed";

export default function HotelBookingsPage() {
  const [bookings, setBookings] = useState<HotelBooking[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadBookings();
  }, []);

  async function loadBookings() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("Please sign in to view your hotel bookings.");
        return;
      }

      // Find hotels belonging to the logged-in hotel owner.
      const { data: hotelRows, error: hotelError } = await supabase
        .from("hotels")
        .select("id, hotel_name")
        .eq("user_id", user.id);

      if (hotelError) throw hotelError;

      const ownedHotels = (hotelRows || []) as Hotel[];
      setHotels(ownedHotels);

      if (ownedHotels.length === 0) {
        setBookings([]);
        return;
      }

      const hotelIds = ownedHotels.map((hotel) => hotel.id);

      // Load bookings only for this owner's hotels.
      const { data: bookingRows, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .in("hotel_id", hotelIds)
        .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;

      setBookings((bookingRows || []) as HotelBooking[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load hotel bookings."
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateBookingStatus(
    bookingId: number,
    hotelId: number,
    status: BookingStatus
  ) {
    setUpdatingId(bookingId);
    setError("");
    setMessage("");

    try {
      const { error: updateError } = await supabase
        .from("bookings")
        .update({ status })
        .eq("id", bookingId)
        .eq("hotel_id", hotelId);

      if (updateError) throw updateError;

      setBookings((current) =>
        current.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status }
            : booking
        )
      );

      if (status === "confirmed") {
        setMessage("Booking confirmed successfully.");
      } else if (status === "completed") {
        setMessage(
          "Booking marked as completed. The customer can now submit a review."
        );
      } else {
        setMessage("Booking cancelled successfully.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update this booking."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function hotelName(hotelId: number) {
    return (
      hotels.find((hotel) => hotel.id === hotelId)?.hotel_name ||
      "Your Hotel"
    );
  }

  function formatDate(value?: string | null) {
    if (!value) return "Not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString();
  }

  function formatAmount(booking: HotelBooking) {
    const amount = Number(booking.total_price || 0);
    const currency = booking.currency || "UGX";

    return `${currency} ${amount.toLocaleString()}`;
  }

  function statusStyle(status?: string | null) {
    switch ((status || "pending").toLowerCase()) {
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-blue-100 text-blue-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-5xl text-center">
          Loading hotel bookings...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Hotel Bookings
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              View and manage bookings for your hotel.
            </p>
          </div>

          <button
            onClick={loadBookings}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-gray-500">Your hotels</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {hotels.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-gray-500">Total bookings</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {bookings.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-gray-500">Pending bookings</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {
                bookings.filter(
                  (booking) =>
                    (booking.status || "pending").toLowerCase() === "pending"
                ).length
              }
            </p>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-gray-900">
              No hotel bookings yet
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Customer bookings for your hotel will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const status = (booking.status || "pending").toLowerCase();
              const isUpdating = updatingId === booking.id;

              return (
                <section
                  key={booking.id}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">
                        {hotelName(booking.hotel_id)}
                      </h2>

                      <p className="mt-1 text-xs text-gray-500">
                        Booking reference: {booking.id}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(
                        booking.status
                      )}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-gray-500">Customer name</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.customer_name || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Customer email</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.customer_email || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Customer phone</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.customer_phone || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Check-in</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {formatDate(booking.check_in_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Check-out</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {formatDate(booking.check_out_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Guests</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.guests ?? "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Rooms booked</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.rooms_booked ?? "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Total booking amount</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {formatAmount(booking)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Payment status</p>
                      <p className="mt-1 font-semibold capitalize text-gray-900">
                        {booking.payment_status || "Not provided"}
                      </p>
                    </div>
                  </div>

                  {booking.special_request && (
                    <div className="mt-4 rounded-lg bg-gray-50 p-3">
                      <p className="text-xs font-semibold text-gray-500">
                        Special requests
                      </p>
                      <p className="mt-1 text-sm text-gray-800">
                        {booking.special_request}
                      </p>
                    </div>
                  )}

                  {booking.created_at && (
                    <p className="mt-4 text-xs text-gray-500">
                      Booking received: {formatDate(booking.created_at)}
                    </p>
                  )}

                  {status !== "cancelled" && status !== "completed" && (
                    <div className="mt-5 flex flex-wrap gap-3 border-t pt-4">

                      {status === "pending" && (
                        <button
                          onClick={() =>
                            updateBookingStatus(
                              booking.id,
                              booking.hotel_id,
                              "confirmed"
                            )
                          }
                          disabled={isUpdating}
                          className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                        >
                          {isUpdating ? "Updating..." : "Confirm booking"}
                        </button>
                      )}

                      {status === "confirmed" && (
                        <button
                          onClick={() =>
                            updateBookingStatus(
                              booking.id,
                              booking.hotel_id,
                              "completed"
                            )
                          }
                          disabled={isUpdating}
                          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {isUpdating ? "Updating..." : "Mark as Completed"}
                        </button>
                      )}

                      <button
                        onClick={() =>
                          updateBookingStatus(
                            booking.id,
                            booking.hotel_id,
                            "cancelled"
                          )
                        }
                        disabled={isUpdating}
                        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        {isUpdating ? "Updating..." : "Cancel booking"}
                      </button>
                    </div>
                  )}

                  {status === "completed" && (
                    <div className="mt-5 rounded-lg bg-blue-50 p-3 text-sm font-medium text-blue-800">
                      This booking is completed. The customer can now submit a review.
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}