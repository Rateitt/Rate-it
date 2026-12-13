"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Category =
  | "Hotel"
  | "Property Rental"
  | "Car Rental"
  | "Airport Transfer";

type Verification = {
  id: string | number;
  category: Category;
  provider_id: string | null;
  name: string;
  location: string | null;
  description: string | null;
  verification_status: string | null;
  verification_notes: string | null;
  verified_at: string | null;
  created_at: string | null;
  details: string[];
};

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString();
}

function getStatus(record: Verification) {
  return (record.verification_status || "Pending").toLowerCase();
}

export default function VerificationDashboard() {
  const router = useRouter();

  const [records, setRecords] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [saving, setSaving] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const [
      hotelsResult,
      propertiesResult,
      vehiclesResult,
      transfersResult,
    ] = await Promise.all([
      supabase
        .from("hotels")
        .select(
          "id, user_id, hotel_name, location, description, verification_status, verification_notes, verified_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),

      supabase
        .from("properties")
        .select(
          "id, provider_id, title, description, property_type, country, city, address, verification_status, verification_notes, verified_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),

      supabase
        .from("vehicles")
        .select(
          "id, provider_id, make, model, year, vehicle_type, country, city, pickup_location, verification_status, verification_notes, verified_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),

      supabase
        .from("transfer_services")
        .select(
          "id, provider_id, service_name, description, airport_name, pickup_location, dropoff_location, vehicle_type, verification_status, verification_notes, verified_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    const errors = [
      hotelsResult.error,
      propertiesResult.error,
      vehiclesResult.error,
      transfersResult.error,
    ].filter(Boolean);

    const hotels: Verification[] = (hotelsResult.data || []).map(
      (item) => ({
        id: item.id,
        category: "Hotel",
        provider_id: item.user_id,
        name: item.hotel_name || "Unnamed hotel",
        location: item.location,
        description: item.description,
        verification_status: item.verification_status,
        verification_notes: item.verification_notes,
        verified_at: item.verified_at,
        created_at: item.created_at,
        details: [],
      })
    );

    const properties: Verification[] = (
      propertiesResult.data || []
    ).map((item) => ({
      id: item.id,
      category: "Property Rental",
      provider_id: item.provider_id,
      name: item.title || "Unnamed property",
      location: [item.address, item.city, item.country]
        .filter(Boolean)
        .join(", ") || null,
      description: item.description,
      verification_status: item.verification_status,
      verification_notes: item.verification_notes,
      verified_at: item.verified_at,
      created_at: item.created_at,
      details: [
        `Property type: ${item.property_type || "Not specified"}`,
        `Country: ${item.country || "Not specified"}`,
      ],
    }));

    const vehicles: Verification[] = (vehiclesResult.data || []).map(
      (item) => ({
        id: item.id,
        category: "Car Rental",
        provider_id: item.provider_id,
        name: [item.make, item.model, item.year]
          .filter(Boolean)
          .join(" ") || "Unnamed vehicle",
        location: [item.pickup_location, item.city, item.country]
          .filter(Boolean)
          .join(", ") || null,
        description: null,
        verification_status: item.verification_status,
        verification_notes: item.verification_notes,
        verified_at: item.verified_at,
        created_at: item.created_at,
        details: [
          `Vehicle type: ${item.vehicle_type || "Not specified"}`,
        ],
      })
    );

    const transfers: Verification[] = (
      transfersResult.data || []
    ).map((item) => ({
      id: item.id,
      category: "Airport Transfer",
      provider_id: item.provider_id,
      name: item.service_name || "Unnamed transfer service",
      location: item.airport_name || null,
      description: item.description,
      verification_status: item.verification_status,
      verification_notes: item.verification_notes,
      verified_at: item.verified_at,
      created_at: item.created_at,
      details: [
        `Airport: ${item.airport_name || "Not specified"}`,
        `Pickup: ${item.pickup_location || "Not specified"}`,
        `Drop-off: ${item.dropoff_location || "Not specified"}`,
        `Vehicle: ${item.vehicle_type || "Not specified"}`,
      ],
    }));

    setRecords([
      ...hotels,
      ...properties,
      ...vehicles,
      ...transfers,
    ].sort((a, b) => {
      const dateA = a.created_at
        ? new Date(a.created_at).getTime()
        : 0;
      const dateB = b.created_at
        ? new Date(b.created_at).getTime()
        : 0;

      return dateB - dateA;
    }));

    if (errors.length > 0) {
      setMessage(
        "Some verification records could not be loaded. Check the Supabase permissions and table names. " +
          errors.map((error) => error?.message).join(" | ")
      );
    }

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

      await loadRecords();
    }

    initialize();

    return () => {
      active = false;
    };
  }, [router, loadRecords]);

  async function updateStatus(
    record: Verification,
    status: "Approved" | "Rejected"
  ) {
    const recordKey = `${record.category}-${record.id}`;

    const notes = window.prompt(
      `Enter verification notes for ${status.toLowerCase()}:`,
      record.verification_notes || ""
    );

    if (notes === null) return;

    if (status === "Rejected" && !notes.trim()) {
      setMessage("Please provide a reason for rejecting this application.");
      return;
    }

    if (getStatus(record) !== "pending") {
      setMessage("Only pending applications can be updated.");
      return;
    }

    if (
      !window.confirm(
        `Confirm ${status.toLowerCase()} this ${record.category.toLowerCase()} application?`
      )
    ) {
      return;
    }

    setSaving(recordKey);
    setMessage("");

    const reviewedAt = new Date().toISOString();

    const updateData = {
      verification_status: status,
      verification_notes: notes.trim(),
      verified_at: status === "Approved" ? reviewedAt : null,
    };

    let error: { message: string } | null = null;
    let updatedRecords: unknown[] | null = null;

    if (record.category === "Hotel") {
      const result = await supabase
        .from("hotels")
        .update(updateData)
        .eq("id", record.id)
        .select("id");

      error = result.error;
      updatedRecords = result.data;
    } else if (record.category === "Property Rental") {
      const result = await supabase
        .from("properties")
        .update(updateData)
        .eq("id", record.id)
        .select("id");

      error = result.error;
      updatedRecords = result.data;
    } else if (record.category === "Car Rental") {
      const result = await supabase
        .from("vehicles")
        .update(updateData)
        .eq("id", record.id)
        .select("id");

      error = result.error;
      updatedRecords = result.data;
    } else if (record.category === "Airport Transfer") {
      const result = await supabase
        .from("transfer_services")
        .update(updateData)
        .eq("id", record.id)
        .select("id");

      error = result.error;
      updatedRecords = result.data;
    }

    if (error) {
      setMessage("Verification update failed: " + error.message);
      setSaving(null);
      return;
    }

    if (!updatedRecords || updatedRecords.length === 0) {
      setMessage(
        "The application was not updated. Check Supabase permissions and refresh the page."
      );
      setSaving(null);
      return;
    }

    setMessage(
      status === "Approved"
        ? `${record.category} approved successfully. Verification details have been saved.`
        : `${record.category} rejected. The rejection reason has been saved.`
    );

    await loadRecords();
    setSaving(null);
  }

  const pendingCount = records.filter(
    (record) => getStatus(record) === "pending"
  ).length;

  const approvedCount = records.filter(
    (record) => getStatus(record) === "approved"
  ).length;

  const rejectedCount = records.filter(
    (record) => getStatus(record) === "rejected"
  ).length;

  const filtered = records.filter((record) => {
    const status = getStatus(record);

    const matchesStatus =
      filter === "All" || status === filter.toLowerCase();

    const matchesCategory =
      categoryFilter === "All" ||
      record.category === categoryFilter;

    return matchesStatus && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-blue-950 px-6 py-6 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Rate-It Verification Centre
            </h1>
            <p className="mt-1 text-blue-200">
              Review and manage verification applications across all Rate-It services.
            </p>
          </div>

          <button
            onClick={() => router.push("/admin/login/dashboard")}
            className="rounded-lg bg-white px-4 py-2 font-semibold text-blue-950"
          >
            Admin Dashboard
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-bold">
            Verification applications
          </h2>

          <button
            onClick={loadRecords}
            disabled={loading}
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total applications</p>
            <p className="mt-2 text-3xl font-bold">{records.length}</p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending</p>
            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Approved</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {approvedCount}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Rejected</p>
            <p className="mt-2 text-3xl font-bold text-red-700">
              {rejectedCount}
            </p>
          </div>
        </div>

        <div className="mb-6 grid gap-4 rounded-xl border bg-white p-5 shadow-sm sm:grid-cols-2">
          <div>
            <label className="mb-2 block font-semibold">
              Filter by service category
            </label>

            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
              className="w-full rounded-lg border bg-white p-3"
            >
              <option value="All">All categories</option>
              <option value="Hotel">Hotels</option>
              <option value="Property Rental">Property rentals</option>
              <option value="Car Rental">Car rentals</option>
              <option value="Airport Transfer">Airport transfers</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block font-semibold">
              Filter by verification status
            </label>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="w-full rounded-lg border bg-white p-3"
            >
              <option value="All">All applications</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {message && (
          <div
            className="mb-5 rounded-lg border bg-white p-4 text-sm"
            role="status"
          >
            {message}
          </div>
        )}

        {loading ? (
          <p>Loading verification applications...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <h3 className="text-xl font-bold">
              No verification records found
            </h3>
            <p className="mt-2 text-gray-500">
              Applications from hotels, property rentals, car rentals and airport transfers will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filtered.map((record) => {
              const status = record.verification_status || "Pending";
              const normalizedStatus = status.toLowerCase();
              const isPending = normalizedStatus === "pending";
              const recordKey = `${record.category}-${record.id}`;
              const isSaving = saving === recordKey;

              return (
                <article
                  key={recordKey}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-5 md:flex-row">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                          {record.category}
                        </span>

                        {normalizedStatus === "approved" && (
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                            ✓ Verified
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold">
                        {record.name}
                      </h3>

                      <p className="mt-2 text-sm text-gray-600">
                        Location: {record.location || "Not specified"}
                      </p>

                      <p className="mt-2 break-all text-sm text-gray-600">
                        Listing ID: {record.id}
                      </p>

                      <p className="break-all text-sm text-gray-600">
                        Provider ID: {record.provider_id || "Not available"}
                      </p>

                      {record.description && (
                        <p className="mt-3 text-sm text-gray-600">
                          {record.description}
                        </p>
                      )}

                      {record.details.map((detail, index) => (
                        <p
                          key={index}
                          className="mt-2 text-sm text-gray-600"
                        >
                          {detail}
                        </p>
                      ))}

                      <p className="mt-3 text-sm text-gray-600">
                        Registered: {formatDate(record.created_at)}
                      </p>

                      <p className="text-sm text-gray-600">
                        Verified at: {formatDate(record.verified_at)}
                      </p>

                      <div className="mt-4 rounded-lg bg-gray-50 p-4">
                        <p className="text-sm font-semibold">
                          Verification notes
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">
                          {record.verification_notes || "No verification notes."}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 md:min-w-40">
                      <span
                        className={`rounded-lg px-4 py-2 text-center text-sm font-bold ${
                          normalizedStatus === "approved"
                            ? "bg-green-100 text-green-800"
                            : normalizedStatus === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {status}
                      </span>

                      {isPending && (
                        <>
                          <button
                            disabled={isSaving}
                            onClick={() =>
                              updateStatus(record, "Approved")
                            }
                            className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                          >
                            {isSaving ? "Saving..." : "Approve"}
                          </button>

                          <button
                            disabled={isSaving}
                            onClick={() =>
                              updateStatus(record, "Rejected")
                            }
                            className="rounded-lg bg-red-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                          >
                            {isSaving ? "Saving..." : "Reject"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}