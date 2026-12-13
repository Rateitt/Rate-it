"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Property = {
  id: string;
  provider_id: string;
  title: string;
  description: string | null;
  property_type: string | null;
  country: string | null;
  city: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  next_guest: number | null;
  price_per_night: number | null;
  currency: string | null;
  amenities: unknown;
  status: string | null;
  verification_status: string | null;
  verification_notes: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string | null;
};

export default function PropertyRentalsManagementPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null);

  useEffect(() => {
    async function loadProperties() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to access Property Rentals Management.");
        setLoading(false);
        return;
      }

      if (user.app_metadata?.role !== "admin") {
        setError("Access denied. Administrator access is required.");
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("properties")
        .select(
          "id, provider_id, title, description, property_type, country, city, address, latitude, longitude, bedrooms, bathrooms, next_guest, price_per_night, currency, amenities, status, verification_status, verification_notes, verified_at, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      setProperties((data || []) as Property[]);
      setLoading(false);
    }

    loadProperties();
  }, []);

  const filteredProperties = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return properties;

    return properties.filter((property) =>
      [
        property.title,
        property.property_type,
        property.country,
        property.city,
        property.address,
        property.id,
        property.provider_id,
        property.status,
        property.verification_status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [properties, search]);

  function formatDate(value: string | null) {
    if (!value) return "Not available";
    return new Date(value).toLocaleString();
  }

  function formatPrice(property: Property) {
    if (property.price_per_night === null) return "Price not provided";

    return `${property.currency || ""} ${property.price_per_night.toLocaleString()} per night`;
  }

  function getVerificationStatus(property: Property) {
    return (property.verification_status || "Pending").toLowerCase();
  }

  function verificationBadge(property: Property) {
    const status = getVerificationStatus(property);

    if (status === "approved") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
          <span className="text-blue-700">✓</span> Verified
        </span>
      );
    }

    if (status === "rejected") {
      return (
        <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
          Rejected
        </span>
      );
    }

    return (
      <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-800">
        Pending Verification
      </span>
    );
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
            Property Rentals Management
          </h1>

          <p className="mt-2 text-slate-600">
            View registered rental properties, search property records, and
            review provider and listing details.
          </p>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Registered Properties
            </p>
            <p className="mt-2 text-3xl font-bold">{properties.length}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Properties Found
            </p>
            <p className="mt-2 text-3xl font-bold">
              {filteredProperties.length}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <label
            htmlFor="property-search"
            className="mb-2 block text-sm font-semibold"
          >
            Search Properties
          </label>

          <input
            id="property-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by property name, city, country, property ID or provider ID..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-600"
          />
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            Loading registered properties...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            <p className="font-semibold">Unable to load properties</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold">No properties found</h2>
            <p className="mt-2 text-sm text-slate-500">
              {properties.length === 0
                ? "There are currently no registered properties to display."
                : "Try a different search term."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProperties.map((property) => {
              const isOpen = selectedProperty === property.id;

              return (
                <section
                  key={property.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div>
                      <div className="mb-2">
                        {verificationBadge(property)}
                      </div>

                      <h2 className="text-lg font-bold">
                        {property.title || "Untitled Property"}
                      </h2>

                      <p className="mt-1 text-sm text-slate-500">
                        {[property.city, property.country]
                          .filter(Boolean)
                          .join(", ") || "Location not provided"}
                      </p>

                      <p className="mt-2 text-sm font-semibold text-slate-700">
                        {formatPrice(property)}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Registered: {formatDate(property.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {property.status || "Status not set"}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedProperty(isOpen ? null : property.id)
                        }
                        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        {isOpen ? "Hide Details" : "View Details"}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-slate-200 bg-slate-50 p-5">
                      <h3 className="mb-4 font-bold">Property Details</h3>

                      <div className="mb-5 rounded-lg border border-blue-100 bg-white p-4">
                        <h4 className="font-bold">Verification Information</h4>

                        <div className="mt-3">
                          {verificationBadge(property)}
                        </div>

                        <p className="mt-3 text-sm">
                          <strong>Verified at:</strong>{" "}
                          {formatDate(property.verified_at)}
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-sm">
                          <strong>Verification notes:</strong>{" "}
                          {property.verification_notes || "No verification notes."}
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Property ID
                          </p>
                          <p className="mt-1 break-all text-sm">
                            {property.id}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Provider ID
                          </p>
                          <p className="mt-1 break-all text-sm">
                            {property.provider_id}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Property Type
                          </p>
                          <p className="mt-1 text-sm">
                            {property.property_type || "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Status
                          </p>
                          <p className="mt-1 text-sm">
                            {property.status || "Not set"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Bedrooms
                          </p>
                          <p className="mt-1 text-sm">
                            {property.bedrooms ?? "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Bathrooms
                          </p>
                          <p className="mt-1 text-sm">
                            {property.bathrooms ?? "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Next Guest
                          </p>
                          <p className="mt-1 text-sm">
                            {property.next_guest ?? "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Price Per Night
                          </p>
                          <p className="mt-1 text-sm">
                            {formatPrice(property)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Latitude
                          </p>
                          <p className="mt-1 text-sm">
                            {property.latitude ?? "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Longitude
                          </p>
                          <p className="mt-1 text-sm">
                            {property.longitude ?? "Not provided"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Created At
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(property.created_at)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Updated At
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(property.updated_at)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Address
                        </p>
                        <p className="mt-1 text-sm">
                          {property.address || "Not provided"}
                        </p>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Description
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm">
                          {property.description || "No description provided."}
                        </p>
                      </div>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Amenities
                        </p>
                        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-sm">
                          {property.amenities
                            ? JSON.stringify(property.amenities, null, 2)
                            : "No amenities provided."}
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