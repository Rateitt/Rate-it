"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Payment = {
  id: string;
  customer_user_id: string;
  booking_type: string;
  booking_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  payment_provider: string;
  provider_transaction_id: string;
  status: string;
  paid_at: string | null;
  created_at: string;
};

type Commission = {
  id: string;
  provider_id: string;
  payment_id: string;
  booking_type: string;
  booking_id: string;
  booking_amount: number;
  commission_rate: number;
  commission_amount: number;
  currency: string;
  status: string;
  created_at: string;
};

type ProviderPayout = {
  id: string;
  provider_id: string;
  amount: number;
  currency: string;
  payout_method: string;
  payout_reference: string;
  external_payout_id: string;
  status: string;
  requested_at: string;
  paid_at: string | null;
  notes: string;
  payment_id: string;
  booking_type: string;
  booking_id: string;
};

type Tab = "payments" | "commissions" | "payouts";

export default function PaymentsManagementPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>("payments");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [payouts, setPayouts] = useState<ProviderPayout[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadData() {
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

      const [paymentsResult, commissionsResult, payoutsResult] =
        await Promise.all([
          supabase
            .from("payments")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("commissions")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("provider_payouts")
            .select("*")
            .order("requested_at", { ascending: false }),
        ]);

      if (!mounted) return;

      if (
        paymentsResult.error ||
        commissionsResult.error ||
        payoutsResult.error
      ) {
        setError(
          paymentsResult.error?.message ||
            commissionsResult.error?.message ||
            payoutsResult.error?.message ||
            "Unable to load financial records."
        );
      } else {
        setPayments((paymentsResult.data || []) as Payment[]);
        setCommissions((commissionsResult.data || []) as Commission[]);
        setPayouts((payoutsResult.data || []) as ProviderPayout[]);
      }

      setLoading(false);
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, [router]);

  const filteredPayments = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return payments;

    return payments.filter((item) =>
      Object.values(item).some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [payments, search]);

  const filteredCommissions = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return commissions;

    return commissions.filter((item) =>
      Object.values(item).some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [commissions, search]);

  const filteredPayouts = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return payouts;

    return payouts.filter((item) =>
      Object.values(item).some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [payouts, search]);

  const formatAmount = (amount: number, currency: string) => {
    return `${currency || ""} ${Number(amount || 0).toLocaleString()}`;
  };

  const formatDate = (date: string | null) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleString();
  };

  const statusClass = (status: string) => {
    const value = (status || "").toLowerCase();

    if (
      value === "paid" ||
      value === "completed" ||
      value === "successful"
    ) {
      return "status success";
    }

    if (
      value === "pending" ||
      value === "processing"
    ) {
      return "status pending";
    }

    if (
      value === "failed" ||
      value === "cancelled" ||
      value === "rejected"
    ) {
      return "status failed";
    }

    return "status";
  };

  return (
    <main className="page">
      <div className="topbar">
        <div>
          <Link href="/admin/login/dashboard" className="back">
            ← Back to Admin Dashboard
          </Link>
          <h1>Payments & Commissions</h1>
          <p>
            View payments, commissions and provider payout records.
          </p>
        </div>
      </div>

      <section className="summary">
        <div className="summary-card">
          <span>Total Payments</span>
          <strong>{payments.length}</strong>
        </div>

        <div className="summary-card">
          <span>Total Commissions</span>
          <strong>{commissions.length}</strong>
        </div>

        <div className="summary-card">
          <span>Provider Payouts</span>
          <strong>{payouts.length}</strong>
        </div>
      </section>

      <section className="management">
        <div className="tabs">
          <button
            className={activeTab === "payments" ? "tab active" : "tab"}
            onClick={() => {
              setActiveTab("payments");
              setSearch("");
            }}
          >
            Payments ({payments.length})
          </button>

          <button
            className={activeTab === "commissions" ? "tab active" : "tab"}
            onClick={() => {
              setActiveTab("commissions");
              setSearch("");
            }}
          >
            Commissions ({commissions.length})
          </button>

          <button
            className={activeTab === "payouts" ? "tab active" : "tab"}
            onClick={() => {
              setActiveTab("payouts");
              setSearch("");
            }}
          >
            Provider Payouts ({payouts.length})
          </button>
        </div>

        <input
          className="search"
          type="search"
          placeholder="Search by ID, booking, provider, status or other details..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {loading ? (
          <div className="message">Loading financial records...</div>
        ) : error ? (
          <div className="error">
            {error}
            <p>
              Check that the admin account has permission to read all three
              tables.
            </p>
          </div>
        ) : (
          <>
            {activeTab === "payments" && (
              <div className="records">
                <h2>Payment Records</h2>

                {filteredPayments.length === 0 ? (
                  <p className="empty">No payment records found.</p>
                ) : (
                  filteredPayments.map((item) => (
                    <article className="record" key={item.id}>
                      <div className="record-heading">
                        <strong>
                          {formatAmount(item.amount, item.currency)}
                        </strong>
                        <span className={statusClass(item.status)}>
                          {item.status || "Unknown"}
                        </span>
                      </div>

                      <div className="details">
                        <p><b>Payment ID:</b> {item.id}</p>
                        <p><b>Customer User ID:</b> {item.customer_user_id}</p>
                        <p><b>Booking Type:</b> {item.booking_type}</p>
                        <p><b>Booking ID:</b> {item.booking_id}</p>
                        <p><b>Payment Method:</b> {item.payment_method}</p>
                        <p><b>Payment Provider:</b> {item.payment_provider}</p>
                        <p><b>Provider Transaction ID:</b> {item.provider_transaction_id}</p>
                        <p><b>Paid At:</b> {formatDate(item.paid_at)}</p>
                        <p><b>Created At:</b> {formatDate(item.created_at)}</p>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {activeTab === "commissions" && (
              <div className="records">
                <h2>Commission Records</h2>

                {filteredCommissions.length === 0 ? (
                  <p className="empty">No commission records found.</p>
                ) : (
                  filteredCommissions.map((item) => (
                    <article className="record" key={item.id}>
                      <div className="record-heading">
                        <strong>
                          Commission:{" "}
                          {formatAmount(
                            item.commission_amount,
                            item.currency
                          )}
                        </strong>
                        <span className={statusClass(item.status)}>
                          {item.status || "Unknown"}
                        </span>
                      </div>

                      <div className="details">
                        <p><b>Commission ID:</b> {item.id}</p>
                        <p><b>Provider ID:</b> {item.provider_id}</p>
                        <p><b>Payment ID:</b> {item.payment_id}</p>
                        <p><b>Booking Type:</b> {item.booking_type}</p>
                        <p><b>Booking ID:</b> {item.booking_id}</p>
                        <p><b>Booking Amount:</b> {formatAmount(item.booking_amount, item.currency)}</p>
                        <p><b>Commission Rate:</b> {item.commission_rate}%</p>
                        <p><b>Commission Amount:</b> {formatAmount(item.commission_amount, item.currency)}</p>
                        <p><b>Created At:</b> {formatDate(item.created_at)}</p>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {activeTab === "payouts" && (
              <div className="records">
                <h2>Provider Payout Records</h2>

                {filteredPayouts.length === 0 ? (
                  <p className="empty">No provider payout records found.</p>
                ) : (
                  filteredPayouts.map((item) => (
                    <article className="record" key={item.id}>
                      <div className="record-heading">
                        <strong>
                          {formatAmount(item.amount, item.currency)}
                        </strong>
                        <span className={statusClass(item.status)}>
                          {item.status || "Unknown"}
                        </span>
                      </div>

                      <div className="details">
                        <p><b>Payout ID:</b> {item.id}</p>
                        <p><b>Provider ID:</b> {item.provider_id}</p>
                        <p><b>Payout Method:</b> {item.payout_method}</p>
                        <p><b>Payout Reference:</b> {item.payout_reference}</p>
                        <p><b>External Payout ID:</b> {item.external_payout_id}</p>
                        <p><b>Payment ID:</b> {item.payment_id}</p>
                        <p><b>Booking Type:</b> {item.booking_type}</p>
                        <p><b>Booking ID:</b> {item.booking_id}</p>
                        <p><b>Requested At:</b> {formatDate(item.requested_at)}</p>
                        <p><b>Paid At:</b> {formatDate(item.paid_at)}</p>
                        <p><b>Notes:</b> {item.notes || "—"}</p>
                      </div>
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

        .topbar {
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

        .topbar p {
          color: #687386;
          margin: 0;
        }

        .summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 25px;
        }

        .summary-card {
          background: white;
          border: 1px solid #e4e8f0;
          border-radius: 12px;
          padding: 20px;
        }

        .summary-card span {
          display: block;
          color: #687386;
          font-size: 14px;
          margin-bottom: 10px;
        }

        .summary-card strong {
          font-size: 27px;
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

        .empty,
        .message {
          padding: 25px;
          text-align: center;
          color: #687386;
        }

        .error {
          padding: 20px;
          background: #fff0f0;
          border: 1px solid #f2caca;
          border-radius: 8px;
          color: #a32121;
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