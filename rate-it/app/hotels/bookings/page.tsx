"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

type Booking = {
  id: number;
  hotel_id: number;
  room_id: number;
  customer_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  rooms_booked: number;
  price_per_night: number;
  total_price: number;
  currency: string | null;
  status: string | null;
  payment_status: string | null;
  created_at: string;
};

type Hotel = {
  id: number;
  hotel_name: string | null;
  location: string | null;
};

type Room = {
  id: number;
  room_name: string | null;
};

export default function MyHotelBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadBookings();
  }, []);

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to view your bookings.");
        return;
      }

      const { data: bookingRows, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;

      const customerBookings = (bookingRows || []) as Booking[];
      setBookings(customerBookings);

      if (customerBookings.length === 0) {
        setHotels([]);
        setRooms([]);
        return;
      }

      const hotelIds = [...new Set(customerBookings.map((b) => b.hotel_id))];
      const roomIds = [...new Set(customerBookings.map((b) => b.room_id))];

      const [hotelResult, roomResult] = await Promise.all([
        supabase
          .from("hotels")
          .select("id, hotel_name, location")
          .in("id", hotelIds),

        supabase
          .from("rooms")
          .select("id, room_name")
          .in("id", roomIds),
      ]);

      if (hotelResult.error) throw hotelResult.error;
      if (roomResult.error) throw roomResult.error;

      setHotels((hotelResult.data || []) as Hotel[]);
      setRooms((roomResult.data || []) as Room[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load your hotel bookings."
      );
    } finally {
      setLoading(false);
    }
  }

  function getHotel(hotelId: number) {
    return hotels.find((hotel) => hotel.id === hotelId);
  }

  function getRoom(roomId: number) {
    return rooms.find((room) => room.id === roomId);
  }

  function formatDate(value: string) {
    if (!value) return "Not provided";

    return new Date(`${value}T00:00:00`).toLocaleDateString();
  }

  function formatAmount(booking: Booking) {
    return `${booking.currency || "UGX"} ${Number(
      booking.total_price || 0
    ).toLocaleString()}`;
  }

  function statusStyle(status: string | null) {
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
        <p className="text-center text-gray-600">
          Loading your hotel bookings...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              My Hotel Bookings
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              View your hotel reservations and booking details.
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

        {bookings.length === 0 && !error ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-gray-900">
              No hotel bookings yet
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Your hotel reservations will appear here after you book.
            </p>
            <Link
              href="/hotels"
              className="mt-5 inline-block rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Explore Hotels
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const hotel = getHotel(booking.hotel_id);
              const room = getRoom(booking.room_id);

              return (
                <section
                  key={booking.id}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">
                        {hotel?.hotel_name || "Hotel"}
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {hotel?.location || ""}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        Booking reference: {booking.id}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(
                        booking.status
                      )}`}
                    >
                      {booking.status || "pending"}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-gray-500">Room</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {room?.room_name || "Room"}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Check-in</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {formatDate(booking.check_in)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Check-out</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {formatDate(booking.check_out)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Guests</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.guests}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Rooms booked</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.rooms_booked}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Price per night</p>
                      <p className="mt-1 font-semibold text-gray-900">
                        {booking.currency || "UGX"}{" "}
                        {Number(booking.price_per_night || 0).toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Total amount</p>
                      <p className="mt-1 font-bold text-gray-900">
                        {formatAmount(booking)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Payment status</p>
                      <p className="mt-1 font-semibold capitalize text-gray-900">
                        {booking.payment_status || "Unpaid"}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 border-t pt-4 text-xs text-gray-500">
                    Booking submitted:{" "}
                    {new Date(booking.created_at).toLocaleDateString()}
                  </p>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}