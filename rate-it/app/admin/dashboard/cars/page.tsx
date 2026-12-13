"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Vehicle = {
  id: string;
  provider_id: string | null;
  make: string;
  model: string;
  year: number | null;
  vehicle_type: string | null;
  registration_number: string | null;
  seats: number | null;
  transmission: string | null;
  fuel_type: string | null;
  country: string | null;
  city: string | null;
  pickup_location: string | null;
  price_per_day: number | null;
  currency: string | null;
  features: unknown;
  vehicle_status: string | null;
  verification_status: string | null;
  verification_notes: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string | null;
};

export default function CarRentalsManagementPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);

  useEffect(() => {
    async function loadVehicles() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to access Car Rentals Management.");
        setLoading(false);
        return;
      }

      if (user.app_metadata?.role !== "admin") {
        setError("Access denied. Administrator access is required.");
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("vehicles")
        .select(
          "id, provider_id, make, model, year, vehicle_type, registration_number, seats, transmission, fuel_type, country, city, pickup_location, price_per_day, currency, features, vehicle_status, verification_status, verification_notes, verified_at, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      setVehicles((data || []) as Vehicle[]);
      setLoading(false);
    }

    loadVehicles();
  }, []);

  const filteredVehicles = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return vehicles;

    return vehicles.filter((vehicle) =>
      [
        vehicle.make,
        vehicle.model,
        vehicle.vehicle_type,
        vehicle.registration_number,
        vehicle.country,
        vehicle.city,
        vehicle.pickup_location,
        vehicle.id,
        vehicle.provider_id,
        vehicle.vehicle_status,
        vehicle.verification_status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [vehicles, search]);

  function formatDate(value: string | null) {
    if (!value) return "Not available";
    return new Date(value).toLocaleString();
  }

  function formatPrice(vehicle: Vehicle) {
    if (vehicle.price_per_day === null) return "Price not provided";

    return `${vehicle.currency || ""} ${vehicle.price_per_day.toLocaleString()} per day`;
  }

  function isVerified(status: string | null) {
    return status?.toLowerCase() === "approved";
  }

  function displayVerificationStatus(status: string | null) {
    return status || "Pending";
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <a
            href="/admin/login/dashboard"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to Admin Dashboard
          </a>

          <h1 className="mt-4 text-3xl font-bold">
            Car Rentals Management
          </h1>

          <p className="mt-2 text-slate-600">
            View registered rental vehicles, search listings, and inspect
            vehicle, provider, and verification details.
          </p>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Registered Vehicles
            </p>
            <p className="mt-2 text-3xl font-bold">{vehicles.length}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Vehicles Found
            </p>
            <p className="mt-2 text-3xl font-bold">
              {filteredVehicles.length}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <label
            htmlFor="vehicle-search"
            className="mb-2 block text-sm font-semibold"
          >
            Search Vehicles
          </label>

          <input
            id="vehicle-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by make, model, city, registration number or vehicle ID..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-600"
          />
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            Loading registered vehicles...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            <p className="font-semibold">Unable to load vehicles</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold">No vehicles found</h2>
            <p className="mt-2 text-sm text-slate-500">
              {vehicles.length === 0
                ? "There are currently no registered vehicles to display."
                : "Try a different search term."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVehicles.map((vehicle) => {
              const isOpen = selectedVehicle === vehicle.id;
              const verified = isVerified(vehicle.verification_status);

              return (
                <section
                  key={vehicle.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold">
                          {[vehicle.make, vehicle.model, vehicle.year]
                            .filter(Boolean)
                            .join(" ") || "Unnamed Vehicle"}
                        </h2>

                        {verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                              ✓
                            </span>
                            Verified
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-slate-500">
                        {[vehicle.city, vehicle.country]
                          .filter(Boolean)
                          .join(", ") || "Location not provided"}
                      </p>

                      <p className="mt-2 text-sm font-semibold text-slate-700">
                        {formatPrice(vehicle)}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Registered: {formatDate(vehicle.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {vehicle.vehicle_status || "Status not set"}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          verified
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        Verification: {displayVerificationStatus(vehicle.verification_status)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedVehicle(isOpen ? null : vehicle.id)
                        }
                        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        {isOpen ? "Hide Details" : "View Details"}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-slate-200 bg-slate-50 p-5">
                      <h3 className="mb-4 font-bold">Vehicle Details</h3>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Vehicle ID
                          </p>
                          <p className="mt-1 break-all text-sm">{vehicle.id}</p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Provider ID
                          </p>
                          <p className="mt-1 break-all text-sm">
                            {vehicle.provider_id || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Vehicle Type
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.vehicle_type || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Registration Number
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.registration_number || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Seats
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.seats ?? "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Transmission
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.transmission || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Fuel Type
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.fuel_type || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Price Per Day
                          </p>
                          <p className="mt-1 text-sm">
                            {formatPrice(vehicle)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Country
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.country || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            City
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.city || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Pick-up Location
                          </p>
                          <p className="mt-1 text-sm">
                            {vehicle.pickup_location || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Created At
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(vehicle.created_at)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Updated At
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(vehicle.updated_at)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Verification Status
                          </p>
                          <p className="mt-1 text-sm font-semibold">
                            {displayVerificationStatus(vehicle.verification_status)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Verified At
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(vehicle.verified_at)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Verification Notes
                        </p>
                        <p className="mt-1 rounded-lg bg-white p-3 text-sm">
                          {vehicle.verification_notes || "No verification notes."}
                        </p>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Features
                        </p>
                        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-sm">
                          {vehicle.features
                            ? JSON.stringify(vehicle.features, null, 2)
                            : "No features provided."}
                        </pre>
                      </div>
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