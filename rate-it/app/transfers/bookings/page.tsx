"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type TransferBooking = {
  id: string | number;
  transfer_service_id?: string | number;
  customer_user_id?: string;
  pickup_date?: string;
  pickup_time?: string;
  pickup_location?: string;
  dropoff_location?: string;
  passengers?: number;
  total_price?: number;
  currency?: string;
  status?: string;
  payment_status?: string;
  special_request?: string;
  created_at?: string;
};

type TransferService = {
  id: string | number;
  service_name?: string;
  airport_name?: string;
  country?: string;
  vehicle_type?: string;
};

export default function TransferBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<TransferBooking[]>([]);
  const [services, setServices] = useState<TransferService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | number | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    async function loadBookings() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.push("/login");
        return;
      }

      const { data, error: bookingError } = await supabase
        .from("transfer_bookings")
        .select("*")
        .eq("customer_user_id", authData.user.id)
        .order("created_at", { ascending: false });

      if (bookingError) {
        console.error("Unable to load transfer bookings:", bookingError);
        setError("Unable to load your transfer bookings. Please try again.");
        setLoading(false);
        return;
      }

      const customerBookings = (data || []) as TransferBooking[];
      setBookings(customerBookings);

      const serviceIds = [
        ...new Set(
          customerBookings
            .map((booking) => booking.transfer_service_id)
            .filter(
              (id): id is string | number =>
                id !== undefined && id !== null
            )
            .map(String)
        ),
      ];

      if (serviceIds.length > 0) {
        const { data: serviceData, error: serviceError } = await supabase
          .from("transfer_services")
          .select("id, service_name, airport_name, country, vehicle_type")
          .in("id", serviceIds);

        if (serviceError) {
          console.error("Unable to load transfer service details:", serviceError);
        } else {
          setServices((serviceData || []) as TransferService[]);
        }
      }

      setLoading(false);
    }

    loadBookings();
  }, [router]);

  function getServiceDetails(serviceId?: string | number) {
    return services.find(
      (service) => String(service.id) === String(serviceId)
    );
  }

  function formatStatus(value?: string) {
    if (!value) return "Pending";

    return value
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  async function cancelBooking(booking: TransferBooking) {
    if (booking.status?.toLowerCase() !== "pending") return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this airport transfer booking?"
    );

    if (!confirmed) return;

    setCancellingId(booking.id);
    setActionMessage("");
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setCancellingId(null);
      router.push("/login");
      return;
    }

    const { data, error: updateError } = await supabase
      .from("transfer_bookings")
      .update({ status: "cancelled" })
      .eq("id", booking.id)
      .eq("customer_user_id", authData.user.id)
      .eq("status", "pending")
      .select("id");

    setCancellingId(null);

    if (updateError || !data || data.length === 0) {
      console.error("Transfer cancellation error:", updateError);
      setError(
        "Unable to cancel this booking. It may have already been updated, or your account may not have permission to cancel it."
      );
      return;
    }

    setBookings((current) =>
      current.map((item) =>
        String(item.id) === String(booking.id)
          ? { ...item, status: "cancelled" }
          : item
      )
    );

    setActionMessage("Your transfer booking has been cancelled.");
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-5 py-5">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <a href="/" className="text-2xl font-bold text-blue-700">
            Rate-It
          </a>

          <a href="/transfers" className="text-blue-700 font-semibold">
            Browse transfers
          </a>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-5 py-10">
        <h1 className="text-3xl font-bold mb-2">
          My Airport Transfer Bookings
        </h1>

        <p className="text-gray-500 mb-8">
          View and manage your airport pickup and transfer reservations.
        </p>

        {actionMessage && (
          <div className="bg-green-50 text-green-800 p-4 rounded-lg mb-5">
            {actionMessage}
          </div>
        )}

        {loading && (
          <p className="text-gray-600">Loading your bookings...</p>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="bg-white border rounded-xl p-10 text-center">
            <h2 className="text-xl font-bold mb-2">
              No transfer bookings yet
            </h2>

            <p className="text-gray-500 mb-6">
              Your airport transfer reservations will appear here.
            </p>

            <a
              href="/transfers"
              className="inline-block bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold"
            >
              Browse airport transfers
            </a>
          </div>
        )}

        <div className="space-y-5">
          {bookings.map((booking) => {
            const service = getServiceDetails(
              booking.transfer_service_id
            );

            const isPending =
              booking.status?.toLowerCase() === "pending";

            return (
              <article
                key={booking.id}
                className="bg-white border rounded-xl p-5 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">
                      {service?.service_name ||
                        `Transfer Booking #${booking.id}`}
                    </h2>

                    {service?.airport_name && (
                      <p className="text-gray-500 text-sm mt-1">
                        Airport: {service.airport_name}
                      </p>
                    )}

                    {service?.vehicle_type && (
                      <p className="text-gray-500 text-sm mt-1">
                        Vehicle: {service.vehicle_type}
                      </p>
                    )}

                    {service?.country && (
                      <p className="text-gray-500 text-sm mt-1">
                        Country: {service.country}
                      </p>
                    )}

                    {!service && (
                      <p className="text-gray-500 text-sm mt-1">
                        Service ID: {booking.transfer_service_id || "Not specified"}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    <span className="bg-blue-50 text-blue-800 px-3 py-1 rounded-full text-sm">
                      {formatStatus(booking.status)}
                    </span>

                    <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
                      {formatStatus(booking.payment_status || "unpaid")}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 mt-6 text-sm">
                  <div>
                    <p className="text-gray-500">Pickup date</p>
                    <p className="font-semibold">
                      {booking.pickup_date || "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Pickup time</p>
                    <p className="font-semibold">
                      {booking.pickup_time || "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Passengers</p>
                    <p className="font-semibold">
                      {booking.passengers ?? "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Pickup location</p>
                    <p className="font-semibold">
                      {booking.pickup_location || "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Drop-off location</p>
                    <p className="font-semibold">
                      {booking.dropoff_location || "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Total price</p>
                    <p className="font-bold text-blue-800">
                      {booking.currency || "UGX"}{" "}
                      {Number(booking.total_price || 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                {booking.special_request && (
                  <div className="mt-5 text-sm">
                    <p className="text-gray-500">Special requests</p>
                    <p>{booking.special_request}</p>
                  </div>
                )}

                {booking.created_at && (
                  <p className="text-xs text-gray-400 mt-5">
                    Booking submitted:{" "}
                    {new Date(booking.created_at).toLocaleString()}
                  </p>
                )}

                {isPending && (
                  <div className="mt-5 border-t pt-4">
                    <button
                      type="button"
                      onClick={() => cancelBooking(booking)}
                      disabled={cancellingId === booking.id}
                      className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-semibold"
                    >
                      {cancellingId === booking.id
                        ? "Cancelling..."
                        : "Cancel booking"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}