"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Verification = {
  id: string;
  user_id: string;
  hotel_name: string;
  location: string | null;
  verification_status: string | null;
  verification_note: string | null;
  verified_at: string | null;
  created_at: string | null;
};

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString();
}

export default function VerificationDashboard() {
  const router = useRouter();

  const [records, setRecords] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("All");
  const [saving, setSaving] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("hotels")
      .select(
        "id, user_id, hotel_name, location, verification_status, verification_note, verified_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      setMessage("Unable to load hotel applications: " + error.message);
      setRecords([]);
      setLoading(false);
      return;
    }

    setRecords((data || []) as Verification[]);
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
    const notes = window.prompt(
      `Enter verification notes for ${status.toLowerCase()}:`,
      record.verification_note || ""
    );

    if (notes === null) return;

    if (status === "Rejected" && !notes.trim()) {
      setMessage("Please provide a reason for rejecting this hotel.");
      return;
    }

    if ((record.verification_status || "Pending").toLowerCase() !== "pending") {
      setMessage("Only pending hotel applications can be updated.");
      return;
    }

    if (
      !window.confirm(
        `Confirm ${status.toLowerCase()} this hotel application?`
      )
    ) {
      return;
    }

    setSaving(record.id);
    setMessage("");

    const reviewedAt = new Date().toISOString();

    const { data, error } = await supabase
      .from("hotels")
      .update({
        verification_status: status,
        verification_note: notes.trim(),
        verified_at: status === "Approved" ? reviewedAt : null,
      })
      .eq("id", record.id)
      .eq("verification_status", record.verification_status || "pending")
      .select("id");

    if (error) {
      setMessage("Verification update failed: " + error.message);
      setSaving(null);
      return;
    }

    if (!data || data.length === 0) {
      setMessage(
        "The hotel was not updated. Refresh and check its current verification status."
      );
      setSaving(null);
      return;
    }

    setMessage(
      status === "Approved"
        ? "Hotel approved. Its verification status and notes have been saved."
        : "Hotel rejected. Its verification status and notes have been saved."
    );

    await loadRecords();
    setSaving(null);
  }

  const pendingCount = records.filter(
    (record) =>
      (record.verification_status || "Pending").toLowerCase() === "pending"
  ).length;

  const approvedCount = records.filter(
    (record) => record.verification_status?.toLowerCase() === "approved"
  ).length;

  const rejectedCount = records.filter(
    (record) => record.verification_status?.toLowerCase() === "rejected"
  ).length;

  const filtered = records.filter((record) => {
    const status = (record.verification_status || "Pending").toLowerCase();

    return filter === "All" || status === filter.toLowerCase();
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
              Review and manage hotel verification applications.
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
            Hotel verification applications
          </h2>

          <div className="flex flex-wrap gap-3">
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border bg-white p-3"
            >
              <option value="All">All applications</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <button
              onClick={loadRecords}
              disabled={loading}
              className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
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

        {message && (
          <div
            className="mb-5 rounded-lg border bg-white p-4 text-sm"
            role="status"
          >
            {message}
          </div>
        )}

        {loading ? (
          <p>Loading hotel verification applications...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <h3 className="text-xl font-bold">
              No hotel verification records found
            </h3>
            <p className="mt-2 text-gray-500">
              Hotel listings will appear here with their current verification
              status.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filtered.map((record) => {
              const status = record.verification_status || "Pending";
              const normalizedStatus = status.toLowerCase();
              const isPending = normalizedStatus === "pending";
              const isSaving = saving === record.id;

              return (
                <article
                  key={record.id}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-5 md:flex-row">
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold">
                        {record.hotel_name}
                      </h3>

                      <p className="mt-2 text-sm text-gray-600">
                        Location: {record.location || "Not specified"}
                      </p>

                      <p className="mt-2 break-all text-sm text-gray-600">
                        Hotel ID: {record.id}
                      </p>

                      <p className="break-all text-sm text-gray-600">
                        Provider ID: {record.user_id}
                      </p>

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
                          {record.verification_note || "No verification notes."}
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
                            onClick={() => updateStatus(record, "Approved")}
                            className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                          >
                            {isSaving ? "Saving..." : "Approve"}
                          </button>

                          <button
                            disabled={isSaving}
                            onClick={() => updateStatus(record, "Rejected")}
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