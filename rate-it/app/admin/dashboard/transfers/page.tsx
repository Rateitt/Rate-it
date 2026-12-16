"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type TransferService = {
  id: string;
  provider_id: string | null;
  service_name: string | null;
  description: string | null;
  airport_name: string | null;
  pickup_location: string | null;
  dropoff_location: string | null;
  vehicle_type: string | null;
  max_passengers: number | null;
  price: number | null;
  currency: string | null;
  country: string | null;
  status: string | null;
  verification_status: string | null;
  verification_notes: string | null;
  verified_at: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export default function AirportTransfersManagementPage() {
  const router = useRouter();

  const [services, setServices] = useState<TransferService[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadServices() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/admin/login");
          return;
        }

        if (user.app_metadata?.role !== "admin") {
          await supabase.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        if (!active) return;
        setAuthorized(true);

        const { data, error } = await supabase
          .from("transfer_services")
          .select(
            "id, provider_id, service_name, description, airport_name, pickup_location, dropoff_location, vehicle_type, max_passengers, price, currency, country, status, verification_status, verification_notes, verified_at, created_at, updated_at"
          )
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (active) {
          setServices((data ?? []) as TransferService[]);
        }
      } catch (error) {
        console.error("Airport transfers loading error:", error);

        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load airport transfer services. Check the Supabase table permissions."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadServices();

    return () => {
      active = false;
    };
  }, [router]);

  const filteredServices = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return services;

    return services.filter((service) =>
      [
        service.service_name,
        service.airport_name,
        service.pickup_location,
        service.dropoff_location,
        service.vehicle_type,
        service.country,
        service.currency,
        service.status,
        service.verification_status,
        service.provider_id,
        service.id,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [services, search]);

  function isVerified(status: string | null) {
    return status?.toLowerCase() === "approved";
  }

  function formatDate(value: string | null) {
    return value ? new Date(value).toLocaleString() : "Not available";
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Loading Airport Transfers Management...
      </main>
    );
  }

  if (!authorized) return null;

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <header className="bg-gray-950 text-white px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Airport Transfers Management
            </h1>
            <p className="text-gray-300 mt-1">
              View and review airport transfer services listed on Rate-It.
            </p>
          </div>

          <Link
            href="/admin/login/dashboard"
            className="border border-gray-500 rounded-lg px-5 py-3"
          >
            Back to Admin Dashboard
          </Link>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <p className="text-gray-500">Total Transfer Services</p>
            <p className="text-3xl font-bold mt-3">{services.length}</p>
          </div>

          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <p className="text-gray-500">Matching Search Results</p>
            <p className="text-3xl font-bold mt-3">
              {filteredServices.length}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="bg-red-100 text-red-800 p-4 rounded-lg mb-6">
            {errorMessage}
          </div>
        )}

        <div className="bg-white border rounded-xl p-5 shadow-sm mb-6">
          <label
            htmlFor="transfer-search"
            className="block font-semibold mb-2"
          >
            Search Airport Transfer Services
          </label>

          <input
            id="transfer-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search country, service, airport, location, vehicle, status or ID..."
            className="w-full border rounded-lg px-4 py-3"
          />
        </div>

        <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
          <div className="p-5 border-b">
            <h2 className="text-xl font-bold">Registered Transfer Services</h2>
            <p className="text-gray-600 mt-1">
              Select a service to view its full details.
            </p>
          </div>

          {filteredServices.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {services.length === 0
                ? "No airport transfer services have been registered yet."
                : "No services match your search."}
            </div>
          ) : (
            <div className="divide-y">
              {filteredServices.map((service) => {
                const expanded = selectedService === service.id;
                const verified = isVerified(service.verification_status);

                return (
                  <div key={service.id} className="p-5">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedService(expanded ? null : service.id)
                      }
                      className="w-full text-left"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold">
                              {service.service_name || "Unnamed transfer service"}
                            </h3>

                            {verified && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                                  ✓
                                </span>
                                Verified
                              </span>
                            )}
                          </div>

                          <p className="text-gray-600 mt-1">
                            {service.country || "Country not specified"}
                            {" · "}
                            {service.airport_name || "Airport not specified"}
                            {" · "}
                            {service.vehicle_type || "Vehicle not specified"}
                          </p>

                          <p className="text-sm text-gray-500 mt-1">
                            {service.pickup_location || "Pickup not specified"}
                            {" → "}
                            {service.dropoff_location || "Drop-off not specified"}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-bold">
                            {service.price !== null
                              ? `${service.currency || ""} ${service.price}`
                              : "Price not specified"}
                          </p>

                          <span className="inline-block text-sm bg-gray-100 rounded-full px-3 py-1 mt-2">
                            {service.status || "Status not specified"}
                          </span>

                          <span
                            className={`block text-xs font-semibold rounded-full px-3 py-1 mt-2 ${
                              verified
                                ? "bg-blue-50 text-blue-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            Verification: {service.verification_status || "Pending"}
                          </span>
                        </div>
                      </div>

                      <p className="text-blue-700 font-semibold mt-4">
                        {expanded ? "Hide details ↑" : "View full details →"}
                      </p>
                    </button>

                    {expanded && (
                      <div className="mt-5 bg-gray-50 rounded-lg p-5 space-y-3">
                        <p>
                          <strong>Service ID:</strong> {service.id}
                        </p>

                        <p>
                          <strong>Provider ID:</strong>{" "}
                          {service.provider_id || "Not available"}
                        </p>

                        <p>
                          <strong>Country:</strong>{" "}
                          {service.country || "Not specified"}
                        </p>

                        <p>
                          <strong>Service Name:</strong>{" "}
                          {service.service_name || "Not provided"}
                        </p>

                        <p>
                          <strong>Description:</strong>{" "}
                          {service.description || "No description provided"}
                        </p>

                        <p>
                          <strong>Airport Name:</strong>{" "}
                          {service.airport_name || "Not provided"}
                        </p>

                        <p>
                          <strong>Pickup Location:</strong>{" "}
                          {service.pickup_location || "Not provided"}
                        </p>

                        <p>
                          <strong>Drop-off Location:</strong>{" "}
                          {service.dropoff_location || "Not provided"}
                        </p>

                        <p>
                          <strong>Vehicle Type:</strong>{" "}
                          {service.vehicle_type || "Not provided"}
                        </p>

                        <p>
                          <strong>Maximum Passengers:</strong>{" "}
                          {service.max_passengers ?? "Not provided"}
                        </p>

                        <p>
                          <strong>Price:</strong>{" "}
                          {service.price !== null
                            ? `${service.currency || ""} ${service.price}`
                            : "Not provided"}
                        </p>

                        <p>
                          <strong>Service Status:</strong>{" "}
                          {service.status || "Not provided"}
                        </p>

                        <p>
                          <strong>Verification Status:</strong>{" "}
                          {service.verification_status || "Pending"}
                        </p>

                        <p>
                          <strong>Verification Notes:</strong>{" "}
                          {service.verification_notes || "No verification notes"}
                        </p>

                        <p>
                          <strong>Verified At:</strong>{" "}
                          {formatDate(service.verified_at)}
                        </p>

                        <p>
                          <strong>Created At:</strong>{" "}
                          {formatDate(service.created_at)}
                        </p>

                        <p>
                          <strong>Updated At:</strong>{" "}
                          {formatDate(service.updated_at)}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}