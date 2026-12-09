"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type PayoutDetails = {
  id: string;
  provider_id: string;
  payout_method: string;
  mobile_money_network: string | null;
  mobile_money_phone: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  verification_status: string;
  created_at: string;
  updated_at: string;
};

type ProviderPayout = {
  id: string;
  provider_id: string;
  amount: number;
  currency: string;
  payout_method: string | null;
  payout_reference: string | null;
  external_payout_id: string | null;
  status: string;
  requested_at: string;
  paid_at: string | null;
  notes: string | null;
  payment_id: string | null;
  booking_type: string | null;
  booking_id: string | null;
};

type Tab = "details" | "payouts";

export default function ProviderPayoutManagementPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>("details");
  const [details, setDetails] = useState<PayoutDetails[]>([]);
  const [payouts, setPayouts] = useState<ProviderPayout[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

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

    const [detailsResult, payoutsResult] = await Promise.all([
      supabase
        .from("provider_payout_details")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("provider_payouts")
        .select("*")
        .order("requested_at", { ascending: false }),
    ]);

    if (detailsResult.error || payoutsResult.error) {
      setError(
        detailsResult.error?.message ||
          payoutsResult.error?.message ||
          "Unable to load provider payout information."
      );
    } else {
      setDetails((detailsResult.data || []) as PayoutDetails[]);
      setPayouts((payoutsResult.data || []) as ProviderPayout[]);
    }

    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateVerification = async (
    id: string,
    status: "verified" | "rejected"
  ) => {
    const confirmed = window.confirm(
      status === "verified"
        ? "Verify these provider payout details?"
        : "Reject these provider payout details?"
    );

    if (!confirmed) return;

    setSavingId(id);
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("provider_payout_details")
      .update({
        verification_status: status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setDetails((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, verification_status: status }
            : item
        )
      );

      setMessage(
        status === "verified"
          ? "Provider payout details verified."
          : "Provider payout details rejected."
      );
    }

    setSavingId("");
  };

  const markPayoutPaid = async (item: ProviderPayout) => {
    if (!window.confirm(
      "Only continue if this payout has already been sent to the provider. Mark it as paid?"
    )) {
      return;
    }

    setSavingId(item.id);
    setError("");
    setMessage("");

    const paidAt = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("provider_payouts")
      .update({
        status: "paid",
        paid_at: paidAt,
      })
      .eq("id", item.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setPayouts((current) =>
        current.map((payout) =>
          payout.id === item.id
            ? { ...payout, status: "paid", paid_at: paidAt }
            : payout
        )
      );

      setMessage("Payout record marked as paid.");
    }

    setSavingId("");
  };

  const filteredDetails = details.filter((item) => {
    const term = search.toLowerCase().trim();

    if (!term) return true;

    return [
      item.provider_id,
      item.payout_method,
      item.mobile_money_network,
      item.mobile_money_phone,
      item.bank_name,
      item.bank_account_name,
      item.bank_account_number,
      item.verification_status,
    ].some((value) =>
      String(value || "").toLowerCase().includes(term)
    );
  });

  const filteredPayouts = payouts.filter((item) => {
    const term = search.toLowerCase().trim();

    if (!term) return true;

    return Object.values(item).some((value) =>
      String(value ?? "").toLowerCase().includes(term)
    );
  });

  const formatAmount = (amount: number, currency: string) =>
    `${currency || ""} ${Number(amount || 0).toLocaleString()}`;

  const formatDate = (value: string | null) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleString();
  };

  const statusClass = (status: string) => {
    const value = (status || "").toLowerCase();

    if (["verified", "paid", "completed", "successful"].includes(value)) {
      return "status success";
    }

    if (["pending", "processing", "requested"].includes(value)) {
      return "status pending";
    }

    if (["rejected", "failed", "cancelled"].includes(value)) {
      return "status failed";
    }

    return "status";
  };

  const pendingDetails = details.filter(
    (item) =>
      (item.verification_status || "").toLowerCase() === "pending"
  ).length;

  const verifiedDetails = details.filter(
    (item) =>
      (item.verification_status || "").toLowerCase() === "verified"
  ).length;

  const pendingPayouts = payouts.filter((item) =>
    ["pending", "processing", "requested"].includes(
      (item.status || "").toLowerCase()
    )
  ).length;

  const completedPayouts = payouts.filter((item) =>
    ["paid", "completed", "successful"].includes(
      (item.status || "").toLowerCase()
    )
  ).length;

  return (
    <main className="page">
      <header className="header">
        <Link href="/admin/login/dashboard" className="back">
          ← Back to Admin Dashboard
        </Link>

        <h1>Provider Payout Management</h1>

        <p>
          Review provider payment details and manage existing payout records.
        </p>
      </header>

      <section className="summary">
        <article className="summary-card">
          <span>Provider Payout Details</span>
          <strong>{details.length}</strong>
        </article>

        <article className="summary-card">
          <span>Awaiting Verification</span>
          <strong>{pendingDetails}</strong>
        </article>

        <article className="summary-card">
          <span>Verified Details</span>
          <strong>{verifiedDetails}</strong>
        </article>

        <article className="summary-card">
          <span>Pending Payouts</span>
          <strong>{pendingPayouts}</strong>
        </article>

        <article className="summary-card">
          <span>Completed Payouts</span>
          <strong>{completedPayouts}</strong>
        </article>
      </section>

      <section className="management">
        <div className="tabs">
          <button
            className={activeTab === "details" ? "tab active" : "tab"}
            onClick={() => {
              setActiveTab("details");
              setSearch("");
              setMessage("");
            }}
          >
            Provider Payment Details ({details.length})
          </button>

          <button
            className={activeTab === "payouts" ? "tab active" : "tab"}
            onClick={() => {
              setActiveTab("payouts");
              setSearch("");
              setMessage("");
            }}
          >
            Payout History ({payouts.length})
          </button>
        </div>

        <input
          className="search"
          type="search"
          placeholder="Search by provider ID, bank, phone, reference or status..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {message && <div className="success-message">{message}</div>}

        {error && <div className="error">{error}</div>}

        {loading ? (
          <div className="message">Loading provider payout records...</div>
        ) : (
          <>
            {activeTab === "details" && (
              <div className="records">
                <h2>Provider Payment Details</h2>

                {filteredDetails.length === 0 ? (
                  <p className="empty">
                    No provider payout details found.
                  </p>
                ) : (
                  filteredDetails.map((item) => (
                    <article className="record" key={item.id}>
                      <div className="record-heading">
                        <div>
                          <strong>Provider</strong>
                          <p className="provider-id">{item.provider_id}</p>
                        </div>

                        <span className={statusClass(item.verification_status)}>
                          {item.verification_status || "Unknown"}
                        </span>
                      </div>

                      <div className="details">
                        <p>
                          <b>Payout Method:</b>{" "}
                          {item.payout_method === "mobile_money"
                            ? "Mobile Money"
                            : item.payout_method === "bank_transfer"
                              ? "Bank Transfer"
                              : item.payout_method}
                        </p>

                        {item.payout_method === "mobile_money" && (
                          <>
                            <p>
                              <b>Network:</b>{" "}
                              {item.mobile_money_network || "—"}
                            </p>
                            <p>
                              <b>Mobile Money Number:</b>{" "}
                              {item.mobile_money_phone || "—"}
                            </p>
                          </>
                        )}

                        {item.payout_method === "bank_transfer" && (
                          <>
                            <p>
                              <b>Bank Name:</b> {item.bank_name || "—"}
                            </p>
                            <p>
                              <b>Account Name:</b>{" "}
                              {item.bank_account_name || "—"}
                            </p>
                            <p>
                              <b>Account Number:</b>{" "}
                              {item.bank_account_number || "—"}
                            </p>
                          </>
                        )}

                        <p>
                          <b>Submitted:</b> {formatDate(item.created_at)}
                        </p>

                        <p>
                          <b>Last Updated:</b> {formatDate(item.updated_at)}
                        </p>
                      </div>

                      <div className="actions">
                        <button
                          className="verify-button"
                          disabled={savingId === item.id}
                          onClick={() =>
                            updateVerification(item.id, "verified")
                          }
                        >
                          {savingId === item.id
                            ? "Saving..."
                            : "Verify Details"}
                        </button>

                        <button
                          className="reject-button"
                          disabled={savingId === item.id}
                          onClick={() =>
                            updateVerification(item.id, "rejected")
                          }
                        >
                          Reject Details
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {activeTab === "payouts" && (
              <div className="records">
                <h2>Provider Payout History</h2>

                {filteredPayouts.length === 0 ? (
                  <p className="empty">
                    No provider payout records found.
                  </p>
                ) : (
                  filteredPayouts.map((item) => (
                    <article className="record" key={item.id}>
                      <div className="record-heading">
                        <div>
                          <strong>
                            {formatAmount(item.amount, item.currency)}
                          </strong>
                          <p className="provider-id">
                            Provider ID: {item.provider_id}
                          </p>
                        </div>

                        <span className={statusClass(item.status)}>
                          {item.status || "Unknown"}
                        </span>
                      </div>

                      <div className="details">
                        <p><b>Payout ID:</b> {item.id}</p>
                        <p><b>Payout Method:</b> {item.payout_method || "—"}</p>
                        <p><b>Payout Reference:</b> {item.payout_reference || "—"}</p>
                        <p><b>External Payout ID:</b> {item.external_payout_id || "—"}</p>
                        <p><b>Payment ID:</b> {item.payment_id || "—"}</p>
                        <p><b>Booking Type:</b> {item.booking_type || "—"}</p>
                        <p><b>Booking ID:</b> {item.booking_id || "—"}</p>
                        <p><b>Requested At:</b> {formatDate(item.requested_at)}</p>
                        <p><b>Paid At:</b> {formatDate(item.paid_at)}</p>
                        <p><b>Notes:</b> {item.notes || "—"}</p>
                      </div>

                      {!["paid", "completed", "successful"].includes(
                        (item.status || "").toLowerCase()
                      ) && (
                        <div className="actions">
                          <button
                            className="verify-button"
                            disabled={savingId === item.id}
                            onClick={() => markPayoutPaid(item)}
                          >
                            {savingId === item.id
                              ? "Saving..."
                              : "Mark as Paid"}
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </section>

      <style jsx>{`
        .page {
          min-height: 100vh;
          background: #f5f7fb;
          padding: 30px;
          color: #172033;
        }

        .header {
          margin-bottom: 25px;
        }

        .back {
          display: inline-block;
          margin-bottom: 15px;
          color: #2457c5;
          text-decoration: none;
          font-weight: 600;
        }

        h1 {
          font-size: 30px;
          margin: 0 0 8px;
        }

        .header p {
          color: #687386;
          margin: 0;
        }

        .summary {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 25px;
        }

        .summary-card {
          background: white;
          border: 1px solid #e4e8f0;
          border-radius: 12px;
          padding: 18px;
        }

        .summary-card span {
          display: block;
          color: #687386;
          font-size: 13px;
          margin-bottom: 10px;
        }

        .summary-card strong {
          font-size: 25px;
        }

        .management {
          background: white;
          border: 1px solid #e4e8f0;
          border-radius: 12px;
          padding: 20px;
        }

        .tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          border-bottom: 1px solid #e4e8f0;
          padding-bottom: 15px;
        }

        .tab {
          border: 1px solid #dce2ec;
          background: #f7f8fb;
          color: #354052;
          padding: 11px 15px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
        }

        .tab.active {
          background: #1f4fbf;
          border-color: #1f4fbf;
          color: white;
        }

        .search {
          width: 100%;
          margin: 20px 0;
          padding: 13px 15px;
          border: 1px solid #dce2ec;
          border-radius: 8px;
          font-size: 14px;
          outline: none;
        }

        .search:focus {
          border-color: #1f4fbf;
        }

        h2 {
          font-size: 20px;
          margin: 5px 0 18px;
        }

        .record {
          border: 1px solid #e4e8f0;
          border-radius: 10px;
          padding: 18px;
          margin-bottom: 14px;
          overflow-wrap: anywhere;
        }

        .record-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 15px;
        }

        .record-heading strong {
          font-size: 18px;
        }

        .provider-id {
          color: #687386;
          font-size: 12px;
          margin: 6px 0 0;
          overflow-wrap: anywhere;
        }

        .details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px 20px;
        }

        .details p {
          margin: 0;
          font-size: 13px;
          line-height: 1.6;
          color: #596579;
        }

        .details b {
          color: #273449;
        }

        .status {
          display: inline-block;
          background: #edf0f5;
          color: #475467;
          border-radius: 20px;
          padding: 5px 11px;
          font-size: 12px;
          font-weight: 700;
        }

        .status.success {
          background: #e4f6eb;
          color: #16733c;
        }

        .status.pending {
          background: #fff3d9;
          color: #946200;
        }

        .status.failed {
          background: #fde8e8;
          color: #b42318;
        }

        .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 18px;
        }

        .actions button {
          border: 0;
          border-radius: 8px;
          padding: 11px 16px;
          cursor: pointer;
          font-weight: 700;
        }

        .actions button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .verify-button {
          background: #1f4fbf;
          color: white;
        }

        .reject-button {
          background: #fde8e8;
          color: #b42318;
        }

        .success-message {
          background: #e4f6eb;
          color: #16733c;
          padding: 13px;
          border-radius: 8px;
          margin-bottom: 15px;
        }

        .error {
          background: #fff0f0;
          border: 1px solid #f2caca;
          color: #a32121;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 15px;
          overflow-wrap: anywhere;
        }

        .empty,
        .message {
          padding: 25px;
          text-align: center;
          color: #687386;
        }

        @media (max-width: 950px) {
          .summary {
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

          .details {
            grid-template-columns: 1fr;
          }

          .management {
            padding: 14px;
          }

          h1 {
            font-size: 25px;
          }
        }
      `}</style>
    </main>
  );
}