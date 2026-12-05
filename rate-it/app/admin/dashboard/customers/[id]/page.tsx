"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )!
);

type Customer = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
};

type Booking = {
  id: number;
  hotel_id: number | null;
  check_in_date: string | null;
  check_out_date: string | null;
  guests: number | null;
  rooms_booked: number | null;
  total_price: number | null;
  status: string | null;
  payment_status: string | null;
  created_at: string;
};

type Rating = {
  id: number;
  rating: number;
  review: string | null;
  hotel_id: number | null;
  created_at: string;
};

type ProfileResponse = {
  customer: Customer;
  bookings: Booking[];
  ratings: Rating[];
};

export default function CustomerProfilePage() {
  const params = useParams();
  const customerId = params.id as string;

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCustomer() {
      try {
        setLoading(true);
        setError("");

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          setError("Please sign in again to access the admin dashboard.");
          return;
        }

        const response = await fetch(
          `/api/admin/customers/${customerId}`,
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load customer.");
        }

        setProfile(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading this customer."
        );
      } finally {
        setLoading(false);
      }
    }

    if (customerId) {
      loadCustomer();
    }
  }, [customerId]);

  const formatDate = (date: string | null) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatMoney = (amount: number | null) => {
    if (amount === null || amount === undefined) return "—";

    return `UGX ${amount.toLocaleString("en-UG")}`;
  };

  if (loading) {
    return (
      <main style={styles.container}>
        <p>Loading customer profile...</p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main style={styles.container}>
        <Link href="/admin/dashboard/customers" style={styles.backLink}>
          ← Back to Customers
        </Link>
        <p style={styles.error}>{error || "Customer not found."}</p>
      </main>
    );
  }

  const { customer, bookings, ratings } = profile;

  return (
    <main style={styles.container}>
      <Link href="/admin/dashboard/customers" style={styles.backLink}>
        ← Back to Customers
      </Link>

      <h1 style={styles.heading}>Customer Profile</h1>
      <p style={styles.subtitle}>
        Customer information, booking history and ratings.
      </p>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Personal Details</h2>

        <div style={styles.detailsGrid}>
          <div>
            <strong>Full Name</strong>
            <p>{customer.full_name || "Not provided"}</p>
          </div>

          <div>
            <strong>Email Address</strong>
            <p>{customer.email || "Not provided"}</p>
          </div>

          <div>
            <strong>Phone Number</strong>
            <p>{customer.phone || "Not provided"}</p>
          </div>

          <div>
            <strong>Customer ID</strong>
            <p style={styles.idText}>{customer.id}</p>
          </div>

          <div>
            <strong>Registration Date</strong>
            <p>{formatDate(customer.created_at)}</p>
          </div>
        </div>
      </section>

      <section style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span>Total Bookings</span>
          <strong>{bookings.length}</strong>
        </div>

        <div style={styles.statCard}>
          <span>Total Ratings</span>
          <strong>{ratings.length}</strong>
        </div>
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Booking History</h2>

        {bookings.length === 0 ? (
          <p>No bookings found for this customer.</p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Hotel ID</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Guests</th>
                  <th>Total Price</th>
                  <th>Booking Status</th>
                  <th>Payment Status</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>#{booking.id}</td>
                    <td>{booking.hotel_id ?? "—"}</td>
                    <td>{formatDate(booking.check_in_date)}</td>
                    <td>{formatDate(booking.check_out_date)}</td>
                    <td>{booking.guests ?? "—"}</td>
                    <td>{formatMoney(booking.total_price)}</td>
                    <td>{booking.status || "—"}</td>
                    <td>{booking.payment_status || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Ratings and Reviews</h2>

        {ratings.length === 0 ? (
          <p>No ratings or reviews found for this customer.</p>
        ) : (
          <div style={styles.reviews}>
            {ratings.map((rating) => (
              <article key={rating.id} style={styles.reviewCard}>
                <div style={styles.reviewTop}>
                  <strong>Hotel ID: {rating.hotel_id ?? "—"}</strong>
                  <span>{formatDate(rating.created_at)}</span>
                </div>

                <p style={styles.stars}>
                  {"★".repeat(Math.max(0, Math.min(5, rating.rating)))}
                  {"☆".repeat(Math.max(0, 5 - rating.rating))}
                  {" "}
                  ({rating.rating}/5)
                </p>

                <p>{rating.review || "No written review."}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "30px 20px",
    color: "#172033",
  },
  backLink: {
    display: "inline-block",
    marginBottom: "20px",
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: 600,
  },
  heading: {
    fontSize: "28px",
    fontWeight: 700,
    marginBottom: "6px",
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "24px",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "22px",
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: "19px",
    fontWeight: 700,
    marginTop: 0,
    marginBottom: "20px",
  },
  detailsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "20px",
  },
  idText: {
    fontSize: "12px",
    overflowWrap: "anywhere",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "16px",
    marginBottom: "22px",
  },
  statCard: {
    background: "#eff6ff",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  tableWrapper: {
    width: "100%",
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px",
    textAlign: "left",
  },
  reviews: {
    display: "grid",
    gap: "14px",
  },
  reviewCard: {
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "16px",
  },
  reviewTop: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "10px",
  },
  stars: {
    color: "#d97706",
    fontWeight: 700,
  },
  error: {
    color: "#dc2626",
    marginTop: "20px",
  },
};