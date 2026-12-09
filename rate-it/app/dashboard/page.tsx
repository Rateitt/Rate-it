"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Customer = {
  id: string | number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
};

type Booking = {
  id: string | number;
  serviceType: string;
  status: string;
  serviceId: string | null;
  serviceName: string | null;
};

type Review = {
  booking_id: string;
  service_type: string;
  service_id?: string | null;
  service_name?: string | null;
  status: string;
  rating: number;
  review_text: string | null;
};

export default function CustomerDashboardPage() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedBooking, setSelectedBooking] =
    useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadCustomer();
  }, [router]);

  function getServiceName(
    item: any,
    possibleFields: string[]
  ): string | null {
    for (const field of possibleFields) {
      const value = item?.[field];

      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }

    return null;
  }

  async function loadCustomer() {
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: profile } = await supabase
      .from("customers")
      .select("id, full_name, email, phone")
      .eq("email", user.email)
      .maybeSingle();

    setCustomer(
      profile || {
        id: user.id,
        full_name: user.user_metadata?.full_name || "Customer",
        email: user.email || "",
        phone: user.user_metadata?.phone || null,
      }
    );

    const [
      hotelResult,
      propertyResult,
      vehicleResult,
      transferResult,
      reviewResult,
    ] = await Promise.all([
      supabase
        .from("bookings")
        .select("*")
        .eq("customer_id", user.id),

      supabase
        .from("property_bookings")
        .select("*")
        .eq("customer_user_id", user.id),

      supabase
        .from("vehicle_bookings")
        .select("*")
        .eq("customer_user_id", user.id),

      supabase
        .from("transfer_bookings")
        .select("*")
        .eq("customer_user_id", user.id),

      supabase
        .from("reviews")
        .select("*")
        .eq("customer_id", user.id),
    ]);

    const errors = [
      hotelResult.error,
      propertyResult.error,
      vehicleResult.error,
      transferResult.error,
      reviewResult.error,
    ].filter(Boolean);

    if (errors.length) {
      setError(
        errors.map((item) => item!.message).join(" | ")
      );
    }

    const hotelBookings: Booking[] = (
      hotelResult.data || []
    ).map((item: any) => ({
      id: item.id,
      serviceType: "hotel",
      status: item.status || "pending",
      serviceId:
        item.hotel_id != null ? String(item.hotel_id) : null,
      serviceName: getServiceName(item, [
        "hotel_name",
        "service_name",
        "name",
      ]),
    }));

    const propertyBookings: Booking[] = (
      propertyResult.data || []
    ).map((item: any) => ({
      id: item.id,
      serviceType: "property_rental",
      status: item.status || "pending",
      serviceId:
        item.property_id != null
          ? String(item.property_id)
          : null,
      serviceName: getServiceName(item, [
        "property_name",
        "property_title",
        "service_name",
        "title",
      ]),
    }));

    const vehicleBookings: Booking[] = (
      vehicleResult.data || []
    ).map((item: any) => ({
      id: item.id,
      serviceType: "car_rental",
      status: item.status || "pending",
      serviceId:
        item.vehicle_id != null
          ? String(item.vehicle_id)
          : null,
      serviceName: getServiceName(item, [
        "vehicle_name",
        "car_name",
        "service_name",
        "name",
        "title",
      ]),
    }));

    const transferBookings: Booking[] = (
      transferResult.data || []
    ).map((item: any) => ({
      id: item.id,
      serviceType: "airport_transfer",
      status: item.status || "pending",
      serviceId:
        item.transfer_service_id != null
          ? String(item.transfer_service_id)
          : null,
      serviceName: getServiceName(item, [
        "transfer_service_name",
        "service_name",
        "name",
        "title",
      ]),
    }));

    setBookings([
      ...hotelBookings,
      ...propertyBookings,
      ...vehicleBookings,
      ...transferBookings,
    ]);

    setReviews((reviewResult.data || []) as Review[]);
    setLoading(false);
  }

  function serviceName(type: string) {
    const names: Record<string, string> = {
      hotel: "Hotel",
      property_rental: "Property Rental",
      car_rental: "Car Rental",
      airport_transfer: "Airport Transfer",
    };

    return names[type] || type;
  }

  function hasReviewed(booking: Booking) {
    return reviews.some(
      (review) =>
        String(review.booking_id) === String(booking.id) &&
        review.service_type === booking.serviceType
    );
  }

  async function submitReview() {
    if (!customer || !selectedBooking) return;

    setSubmitting(true);
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      setSubmitting(false);
      return;
    }

    const { error: reviewError } = await supabase
      .from("reviews")
      .insert({
        booking_id: String(selectedBooking.id),
        customer_id: user.id,
        service_type: selectedBooking.serviceType,
        service_id: selectedBooking.serviceId,
        service_name: selectedBooking.serviceName,
        rating,
        review_text: reviewText.trim() || null,
        status: "pending",
      });

    if (reviewError) {
      setMessage(reviewError.message);
      setSubmitting(false);
      return;
    }

    setMessage("Your review has been submitted for approval.");

    setSelectedBooking(null);
    setRating(5);
    setReviewText("");

    await loadCustomer();
    setSubmitting(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <main style={styles.center}>
        <p>Loading your account...</p>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <h1 style={{ margin: 0 }}>Rate-It</h1>
            <p style={{ color: "#666", marginTop: "6px" }}>
              Customer Dashboard
            </p>
          </div>

          <button onClick={handleLogout} style={styles.logout}>
            Log out
          </button>
        </header>

        <section style={styles.welcome}>
          <h2>
            Welcome, {customer?.full_name || "Customer"}!
          </h2>

          <p style={{ color: "#666" }}>
            Your Rate-It account is ready.
          </p>

          <p>
            <strong>Email:</strong>{" "}
            {customer?.email || "Not available"}
          </p>

          {customer?.phone && (
            <p>
              <strong>Phone:</strong> {customer.phone}
            </p>
          )}
        </section>

        <div style={styles.cards}>
          <button
            onClick={() => router.push("/hotels")}
            style={styles.card}
          >
            <h3>Find Hotels</h3>
            <p>Discover and compare hotels on Rate-It.</p>
          </button>

          <button
            onClick={() => router.push("/bookings")}
            style={styles.card}
          >
            <h3>My Bookings</h3>
            <p>View your reservations and bookings.</p>
          </button>

          <button
            onClick={() => router.push("/")}
            style={styles.card}
          >
            <h3>Explore Rate-It</h3>
            <p>Discover hotels, homes, cars and transfers.</p>
          </button>
        </div>

        <section style={styles.section}>
          <h2>My Bookings</h2>

          {error && <p style={styles.error}>{error}</p>}

          {bookings.length === 0 ? (
            <p style={styles.empty}>
              You don't have any bookings yet.
            </p>
          ) : (
            bookings.map((booking) => {
              const completed =
                booking.status.toLowerCase() === "completed";

              const reviewed = hasReviewed(booking);

              return (
                <article
                  key={`${booking.serviceType}-${booking.id}`}
                  style={styles.booking}
                >
                  <h3>
                    {booking.serviceName ||
                      serviceName(booking.serviceType)}
                  </h3>

                  <p style={styles.detail}>
                    Service category:{" "}
                    {serviceName(booking.serviceType)}
                  </p>

                  <p style={styles.detail}>
                    Booking ID: {booking.id}
                  </p>

                  <p style={styles.detail}>
                    Booking status:{" "}
                    <strong>{booking.status}</strong>
                  </p>

                  {completed && reviewed && (
                    <span style={styles.reviewed}>
                      Review submitted
                    </span>
                  )}

                  {completed && !reviewed && (
                    <button
                      style={styles.primary}
                      onClick={() => {
                        setSelectedBooking(booking);
                        setMessage("");
                      }}
                    >
                      Rate and Review
                    </button>
                  )}

                  {!completed && (
                    <p style={styles.waiting}>
                      You can review this booking after the provider
                      confirms completion.
                    </p>
                  )}
                </article>
              );
            })
          )}
        </section>

        {selectedBooking && (
          <section style={styles.reviewForm}>
            <h2>Rate Your Experience</h2>

            <p>
              {selectedBooking.serviceName ||
                serviceName(selectedBooking.serviceType)}
              {" — Booking "}
              {selectedBooking.id}
            </p>

            <label style={styles.label}>
              Your Rating
            </label>

            <div style={styles.stars}>
              {[1, 2, 3, 4, 5].map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setRating(number)}
                  style={{
                    ...styles.star,
                    color: number <= rating ? "#f5a623" : "#bbb",
                  }}
                >
                  ★
                </button>
              ))}
            </div>

            <p style={{ color: "#666" }}>
              {rating} out of 5 stars
            </p>

            <label style={styles.label}>
              Write Your Review
            </label>

            <textarea
              value={reviewText}
              onChange={(event) =>
                setReviewText(event.target.value)
              }
              placeholder="Share your experience..."
              rows={5}
              style={styles.textarea}
            />

            {message && <p style={styles.error}>{message}</p>}

            <button
              onClick={submitReview}
              disabled={submitting}
              style={styles.primary}
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>

            <button
              onClick={() => {
                setSelectedBooking(null);
                setMessage("");
              }}
              style={styles.cancel}
            >
              Cancel
            </button>
          </section>
        )}

        {message && !selectedBooking && (
          <p style={styles.success}>{message}</p>
        )}

        <section style={styles.section}>
          <h2>My Reviews</h2>

          {reviews.length === 0 ? (
            <p style={styles.empty}>
              You haven't submitted any reviews yet.
            </p>
          ) : (
            reviews.map((review) => (
              <article
                key={`${review.service_type}-${review.booking_id}`}
                style={styles.booking}
              >
                <h3>
                  {review.service_name ||
                    serviceName(review.service_type)}
                </h3>

                <p style={styles.detail}>
                  Service category:{" "}
                  {serviceName(review.service_type)}
                </p>

                <p style={styles.detail}>
                  Booking ID: {review.booking_id}
                </p>

                {review.service_id && (
                  <p style={styles.detail}>
                    Service ID: {review.service_id}
                  </p>
                )}

                <p style={styles.detail}>
                  Rating: {review.rating}/5
                </p>

                <p style={styles.detail}>
                  {review.review_text || "No written comment."}
                </p>

                <p style={styles.detail}>
                  Review status:{" "}
                  <strong>{review.status}</strong>
                </p>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f5f7fa",
    padding: "30px 20px",
    color: "#111827",
  },
  container: {
    maxWidth: "1100px",
    margin: "0 auto",
  },
  center: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "30px",
  },
  logout: {
    padding: "10px 18px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    background: "white",
    cursor: "pointer",
  },
  welcome: {
    background: "white",
    padding: "25px",
    borderRadius: "14px",
    marginBottom: "25px",
  },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "20px",
    marginBottom: "35px",
  },
  card: {
    background: "white",
    border: "none",
    borderRadius: "14px",
    padding: "25px",
    textAlign: "left",
    cursor: "pointer",
    boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
  },
  section: {
    marginBottom: "35px",
  },
  booking: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "12px",
  },
  detail: {
    color: "#666",
    fontSize: "14px",
    margin: "8px 0",
  },
  empty: {
    padding: "22px",
    background: "white",
    borderRadius: "10px",
    color: "#666",
  },
  primary: {
    padding: "12px 18px",
    background: "#111827",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 600,
  },
  reviewed: {
    color: "#15803d",
    fontWeight: 600,
  },
  waiting: {
    color: "#777",
    fontSize: "14px",
  },
  reviewForm: {
    padding: "25px",
    background: "white",
    borderRadius: "12px",
    marginBottom: "30px",
  },
  label: {
    display: "block",
    fontWeight: 600,
    margin: "16px 0 8px",
  },
  stars: {
    display: "flex",
    gap: "8px",
  },
  star: {
    border: "none",
    background: "none",
    fontSize: "34px",
    cursor: "pointer",
  },
  textarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #ccc",
    borderRadius: "8px",
    resize: "vertical",
    marginBottom: "15px",
  },
  cancel: {
    marginLeft: "10px",
    padding: "12px 18px",
    background: "white",
    border: "1px solid #ddd",
    borderRadius: "8px",
    cursor: "pointer",
  },
  error: {
    color: "#b00020",
    background: "#fff0f0",
    padding: "12px",
    borderRadius: "8px",
  },
  success: {
    color: "#15803d",
    marginBottom: "20px",
  },
};