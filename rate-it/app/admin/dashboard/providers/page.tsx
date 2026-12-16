"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const COUNTRIES = [
  "Uganda",
  "Kenya",
  "Tanzania",
  "Rwanda",
  "Ethiopia",
];

type Provider = {
  id: string;
  user_id: string;
  business_name: string;
  provider_type: string;
  contact_name: string;
  phone: string;
  email: string;
  business_address: string;
  country: string;
  verification_status: string;
  verification_notes: string;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export default function ProviderAccountsPage() {
  const router = useRouter();

  const [providers, setProviders] = useState<Provider[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProviders() {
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
          router.replace("/admin/login");
          return;
        }

        const { data, error: queryError } = await supabase
          .from("providers")
          .select("*")
          .order("created_at", { ascending: false });

        if (!active) return;

        if (queryError) {
          setError(queryError.message);
          return;
        }

        setProviders((data || []) as Provider[]);
      } catch {
        if (active) {
          setError("Unable to load provider accounts.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProviders();

    return () => {
      active = false;
    };
  }, [router]);

  const filteredProviders = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return providers;

    return providers.filter((provider) =>
      Object.values(provider).some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [providers, search]);

  const verifiedCount = providers.filter(
    (provider) =>
      ["verified", "approved"].includes(
        (provider.verification_status || "").toLowerCase()
      )
  ).length;

  const pendingCount = providers.filter(
    (provider) =>
      ["pending", "under_review"].includes(
        (provider.verification_status || "").toLowerCase()
      )
  ).length;

  const countryCounts = COUNTRIES.map((country) => ({
    country,
    count: providers.filter(
      (provider) =>
        (provider.country || "").toLowerCase() === country.toLowerCase()
    ).length,
  }));

  const formatDate = (value: string | null) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleString();
  };

  const getStatusClass = (status: string) => {
    const value = (status || "").toLowerCase();

    if (value === "verified" || value === "approved") {
      return "status verified";
    }

    if (value === "pending" || value === "under_review") {
      return "status pending";
    }

    if (value === "rejected" || value === "suspended") {
      return "status rejected";
    }

    return "status";
  };

  if (loading) {
    return (
      <main className="loading">
        Loading provider accounts...
      </main>
    );
  }

  return (
    <main className="page">
      <header className="header">
        <Link href="/admin/login/dashboard" className="back">
          ← Back to Admin Dashboard
        </Link>

        <h1>Provider Accounts Management</h1>

        <p>
          View registered hotels, property, car rental and airport transfer
          providers across East Africa.
        </p>
      </header>

      <section className="summary">
        <div className="summary-card">
          <span>Total Providers</span>
          <strong>{providers.length}</strong>
        </div>

        <div className="summary-card">
          <span>Verified Providers</span>
          <strong>{verifiedCount}</strong>
        </div>

        <div className="summary-card">
          <span>Pending Verification</span>
          <strong>{pendingCount}</strong>
        </div>
      </section>

      <section className="content">
        <h2>Providers by Country</h2>

        <div className="country-grid">
          {countryCounts.map(({ country, count }) => (
            <div className="country-card" key={country}>
              <span>{country}</span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>

        <h2>Registered Provider Accounts</h2>

        <input
          type="search"
          className="search"
          placeholder="Search country, business name, provider type, email, phone or status..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {error && (
          <div className="error">
            Unable to load providers: {error}
          </div>
        )}

        {!error && filteredProviders.length === 0 && (
          <p className="empty">
            No provider accounts found.
          </p>
        )}

        <div className="provider-list">
          {filteredProviders.map((provider) => (
            <article className="provider-card" key={provider.id}>
              <div className="provider-heading">
                <div>
                  <h3>
                    {provider.business_name || "Unnamed Business"}
                  </h3>

                  <p className="provider-type">
                    {provider.provider_type || "Provider type not specified"}
                  </p>

                  <p className="country-label">
                    {provider.country || "Country not specified"}
                  </p>
                </div>

                <span className={getStatusClass(provider.verification_status)}>
                  {provider.verification_status || "Unknown"}
                </span>
              </div>

              <div className="quick-details">
                <p>
                  <strong>Contact:</strong>{" "}
                  {provider.contact_name || "—"}
                </p>

                <p>
                  <strong>Phone:</strong>{" "}
                  {provider.phone || "—"}
                </p>

                <p>
                  <strong>Email:</strong>{" "}
                  {provider.email || "—"}
                </p>
              </div>

              <button
                className="details-button"
                onClick={() =>
                  setExpandedId(
                    expandedId === provider.id ? null : provider.id
                  )
                }
              >
                {expandedId === provider.id
                  ? "Hide Details ↑"
                  : "View Full Details →"}
              </button>

              {expandedId === provider.id && (
                <div className="full-details">
                  <h4>Provider Information</h4>

                  <p><strong>Provider ID:</strong> {provider.id}</p>
                  <p><strong>User ID:</strong> {provider.user_id}</p>
                  <p><strong>Business Name:</strong> {provider.business_name || "—"}</p>
                  <p><strong>Provider Type:</strong> {provider.provider_type || "—"}</p>
                  <p><strong>Country:</strong> {provider.country || "Not specified"}</p>
                  <p><strong>Contact Name:</strong> {provider.contact_name || "—"}</p>
                  <p><strong>Phone:</strong> {provider.phone || "—"}</p>
                  <p><strong>Email:</strong> {provider.email || "—"}</p>
                  <p><strong>Business Address:</strong> {provider.business_address || "—"}</p>
                  <p><strong>Verification Status:</strong> {provider.verification_status || "—"}</p>
                  <p><strong>Verification Notes:</strong> {provider.verification_notes || "—"}</p>
                  <p><strong>Verified At:</strong> {formatDate(provider.verified_at)}</p>
                  <p><strong>Created At:</strong> {formatDate(provider.created_at)}</p>
                  <p><strong>Updated At:</strong> {formatDate(provider.updated_at)}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <style jsx>{`
        .page {
          min-height: 100vh;
          background: #f4f6fa;
          color: #172033;
          padding: 30px;
        }

        .header {
          margin-bottom: 28px;
        }

        .back {
          display: inline-block;
          color: #2457c5;
          text-decoration: none;
          font-weight: 600;
          margin-bottom: 18px;
        }

        h1 {
          font-size: 30px;
          font-weight: 800;
          margin: 0 0 8px;
        }

        .header p {
          color: #687386;
        }

        .summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 25px;
        }

        .summary-card,
        .country-card {
          background: white;
          padding: 22px;
          border: 1px solid #e3e8f0;
          border-radius: 12px;
        }

        .summary-card span,
        .country-card span {
          display: block;
          color: #687386;
          font-size: 14px;
          margin-bottom: 10px;
        }

        .summary-card strong,
        .country-card strong {
          font-size: 28px;
        }

        .content {
          background: white;
          padding: 24px;
          border: 1px solid #e3e8f0;
          border-radius: 12px;
        }

        h2 {
          font-size: 21px;
          font-weight: 700;
          margin: 0 0 18px;
        }

        .country-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 30px;
        }

        .country-card {
          padding: 16px;
        }

        .country-label {
          color: #2457c5;
          font-weight: 700;
          font-size: 13px;
          margin-top: 7px;
        }

        .search {
          width: 100%;
          padding: 13px;
          border: 1px solid #d7deea;
          border-radius: 8px;
          margin-bottom: 20px;
          outline: none;
        }

        .search:focus {
          border-color: #2457c5;
        }

        .provider-card {
          border: 1px solid #e2e7ef;
          border-radius: 10px;
          padding: 19px;
          margin-bottom: 15px;
          overflow-wrap: anywhere;
        }

        .provider-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          flex-wrap: wrap;
        }

        .provider-heading h3 {
          font-size: 18px;
          font-weight: 700;
          margin: 0;
        }

        .provider-type {
          color: #687386;
          margin-top: 5px;
          font-size: 14px;
        }

        .status {
          background: #edf0f5;
          color: #475467;
          border-radius: 20px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 700;
        }

        .status.verified {
          background: #e4f6eb;
          color: #16733c;
        }

        .status.pending {
          background: #fff3d9;
          color: #946200;
        }

        .status.rejected {
          background: #fde8e8;
          color: #b42318;
        }

        .quick-details {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin: 17px 0;
        }

        .quick-details p,
        .full-details p {
          font-size: 13px;
          color: #596579;
          line-height: 1.6;
          margin: 0;
        }

        .details-button {
          background: #1f4fbf;
          color: white;
          border: none;
          border-radius: 7px;
          padding: 10px 15px;
          cursor: pointer;
          font-weight: 600;
        }

        .full-details {
          margin-top: 18px;
          padding: 17px;
          background: #f7f8fb;
          border-radius: 8px;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px 18px;
        }

        .full-details h4 {
          grid-column: 1 / -1;
          font-size: 16px;
          font-weight: 700;
        }

        .empty,
        .loading {
          text-align: center;
          padding: 35px;
          color: #687386;
        }

        .error {
          background: #fff0f0;
          color: #a32121;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 15px;
        }

        @media (max-width: 900px) {
          .country-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .page {
            padding: 16px;
          }

          .summary {
            grid-template-columns: 1fr;
          }

          .quick-details,
          .full-details {
            grid-template-columns: 1fr;
          }

          .content {
            padding: 15px;
          }
        }
      `}</style>
    </main>
  );
}