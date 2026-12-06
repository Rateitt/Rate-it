"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Hotel = {
  id: string;
  user_id: string;
  hotel_name: string;
  location: string | null;
  description: string | null;
  created_at: string;
  verification_status: string | null;
  verification_notes: string | null;
  verified_at: string | null;
};

export default function HotelsManagementPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedHotel, setSelectedHotel] = useState<string | null>(null);

  useEffect(() => {
    async function loadHotels() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to access Hotel Management.");
        setLoading(false);
        return;
      }

      if (user.app_metadata?.role !== "admin") {
        setError("Access denied. Administrator access is required.");
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("hotels")
        .select(
          "id, user_id, hotel_name, location, description, created_at, verification_status, verification_notes, verified_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      setHotels((data || []) as Hotel[]);
      setLoading(false);
    }

    loadHotels();
  }, []);

  const filteredHotels = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return hotels;

    return hotels.filter((hotel) =>
      [
        hotel.hotel_name,
        hotel.location,
        hotel.id,
        hotel.user_id,
        hotel.verification_status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [hotels, search]);

  function formatDate(value: string | null) {
    if (!value) return "Not available";

    return new Date(value).toLocaleString();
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

          <h1 className="mt-4 text-3xl font-bold">Hotel Management</h1>

          <p className="mt-2 text-slate-600">
            View registered hotels, search hotel records, and review their
            registration and verification details.
          </p>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Registered Hotels
            </p>
            <p className="mt-2 text-3xl font-bold">{hotels.length}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Hotels Found
            </p>
            <p className="mt-2 text-3xl font-bold">
              {filteredHotels.length}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <label
            htmlFor="hotel-search"
            className="mb-2 block text-sm font-semibold"
          >
            Search Hotels
          </label>

          <input
            id="hotel-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by hotel name, location, hotel ID or provider ID..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-600"
          />
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            Loading registered hotels...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            <p className="font-semibold">Unable to load hotels</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : filteredHotels.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold">No hotels found</h2>
            <p className="mt-2 text-sm text-slate-500">
              {hotels.length === 0
                ? "There are currently no registered hotels to display."
                : "Try a different search term."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredHotels.map((hotel) => {
              const isOpen = selectedHotel === hotel.id;

              return (
                <section
                  key={hotel.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-lg font-bold">
                        {hotel.hotel_name || "Unnamed Hotel"}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {hotel.location || "Location not provided"}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        Registered: {formatDate(hotel.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {hotel.verification_status || "Status not set"}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedHotel(isOpen ? null : hotel.id)
                        }
                        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        {isOpen ? "Hide Details" : "View Details"}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-slate-200 bg-slate-50 p-5">
                      <h3 className="mb-4 font-bold">Hotel Details</h3>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Hotel ID
                          </p>
                          <p className="mt-1 break-all text-sm">{hotel.id}</p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Provider User ID
                          </p>
                          <p className="mt-1 break-all text-sm">
                            {hotel.user_id}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Verification Status
                          </p>
                          <p className="mt-1 text-sm">
                            {hotel.verification_status || "Not set"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Verified At
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(hotel.verified_at)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Description
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm">
                          {hotel.description || "No description provided."}
                        </p>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Verification Notes
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm">
                          {hotel.verification_notes || "No notes available."}
                        </p>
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