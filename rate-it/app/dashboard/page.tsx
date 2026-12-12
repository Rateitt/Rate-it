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

type LoyaltyReward = {
  id: string;
  milestone_bookings: number;
  discount_percent: number;
  status: string;
  created_at: string;
  expires_at: string;
  redeemed_at: string | null;
};

type CustomerNotification = {
  id: string;
  booking_id: string;
  service_type: string;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export default function CustomerDashboardPage() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [markingRead, setMarkingRead] = useState<string | null>(null);

  useEffect(() => {
    loadCustomer();
  }, [router]);

  function getServiceName(item: any, possibleFields: string[]): string | null {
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
      rewardResult,
      notificationResult,
    ] = await Promise.all([
      supabase.from("bookings").select("*").eq("customer_id", user.id),

      supabase.from("property_bookings").select("*").eq("customer_user_id", user.id),

      supabase.from("vehicle_bookings").select("*").eq("customer_user_id", user.id),

      supabase.from("transfer_bookings").select("*").eq("customer_user_id", user.id),

      supabase.from("reviews").select("*").eq("customer_id", user.id),

      supabase
        .from("loyalty_rewards")
        .select("*")
        .eq("customer_id", user.id)
        .order("milestone_bookings", { ascending: true }),

      supabase
        .from("customer_notifications")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    const errors = [
      hotelResult.error,
      propertyResult.error,
      vehicleResult.error,
      transferResult.error,
      reviewResult.error,
      rewardResult.error,
      notificationResult.error,
    ].filter(Boolean);

    if (errors.length) {
      setError(errors.map((item) => item!.message).join(" | "));
    }

    const hotelBookings: Booking[] = (hotelResult.data || []).map((item: any) => ({
      id: item.id,
      serviceType: "hotel",
      status: item.status || "pending",
      serviceId: item.hotel_id != null ? String(item.hotel_id) : null,
      serviceName: getServiceName(item, ["hotel_name", "service_name", "name"]),
    }));

    const propertyBookings: Booking[] = (propertyResult.data || []).map((item: any) => ({
      id: item.id,
      serviceType: "property_rental",
      status: item.status || "pending",
      serviceId: item.property_id != null ? String(item.property_id) : null,
      serviceName: getServiceName(item, [
        "property_name",
        "property_title",
        "service_name",
        "title",
      ]),
    }));

    const vehicleBookings: Booking[] = (vehicleResult.data || []).map((item: any) => ({
      id: item.id,
      serviceType: "car_rental",
      status: item.status || "pending",
      serviceId: item.vehicle_id != null ? String(item.vehicle_id) : null,
      serviceName: getServiceName(item, [
        "vehicle_name",
        "car_name",
        "service_name",
        "name",
        "title",
      ]),
    }));

    const transferBookings: Booking[] = (transferResult.data || []).map((item: any) => ({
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
    setRewards((rewardResult.data || []) as LoyaltyReward[]);
    setNotifications((notificationResult.data || []) as CustomerNotification[]);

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

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  async function markNotificationRead(notificationId: string) {
    setMarkingRead(notificationId);

    const { error } = await supabase
      .from("customer_notifications")
      .update({ is_read: true })
      .eq("id", notificationId);

    if (error) {
      setError(error.message);
      setMarkingRead(null);
      return;
    }

    setNotifications((current) =>
      current.map((item) =>
        item.id === notificationId ? { ...item, is_read: true } : item
      )
    );

    setMarkingRead(null);
  }

  async function markAllNotificationsRead() {
    const unreadIds = notifications
      .filter((item) => !item.is_read)
      .map((item) => item.id);

    if (unreadIds.length === 0) return;

    setMarkingRead("all");

    const { error } = await supabase
      .from("customer_notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (error) {
      setError(error.message);
      setMarkingRead(null);
      return;
    }

    setNotifications((current) =>
      current.map((item) => ({ ...item, is_read: true }))
    );

    setMarkingRead(null);
  }

  const completedBookings = bookings.filter(
    (booking) => booking.status.toLowerCase() === "completed"
  ).length;

  const currentRewardPercent =
    completedBookings >= 30
      ? 10
      : completedBookings >= 20
        ? 7
        : completedBookings >= 10
          ? 5
          : 0;

  const nextMilestone = (Math.floor(completedBookings / 10) + 1) * 10;
  const progress = completedBookings % 10;

  const availableRewards = rewards.filter(
    (reward) =>
      reward.status === "available" &&
      new Date(reward.expires_at).getTime() > Date.now()
  );

  const redeemedRewards = rewards.filter(
    (reward) => reward.status === "redeemed"
  );

  const expiredRewards = rewards.filter(
    (reward) =>
      reward.status === "expired" ||
      (reward.status === "available" &&
        new Date(reward.expires_at).getTime() <= Date.now())
  );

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

    const { error: reviewError } = await supabase.from("reviews").insert({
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

  function scrollToBookings() {
    document.getElementById("my-bookings")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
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

          <div style={styles.headerActions}>
            <button
              onClick={() =>
                document.getElementById("notifications")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
              style={styles.notificationButton}
            >
              🔔 Notifications
              {unreadCount > 0 && (
                <span style={styles.notificationCount}>{unreadCount}</span>
              )}
            </button>

            <button onClick={handleLogout} style={styles.logout}>
              Log out
            </button>
          </div>
        </header>

        <section style={styles.welcome}>
          <h2>Welcome, {customer?.full_name || "Customer"}!</h2>

          <p style={{ color: "#666" }}>
            Your Rate-It account is ready.
          </p>

          <p>
            <strong>Email:</strong> {customer?.email || "Not available"}
          </p>

          {customer?.phone && (
            <p>
              <strong>Phone:</strong> {customer.phone}
            </p>
          )}
        </section>

        {/* CUSTOMER NOTIFICATIONS */}

        <section id="notifications" style={styles.section}>
          <div style={styles.notificationHeader}>
            <div>
              <h2 style={{ marginBottom: "5px" }}>Notifications</h2>
              <p style={styles.notificationSubtext}>
                Updates about your bookings across Rate-It.
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={markAllNotificationsRead}
                disabled={markingRead === "all"}
                style={styles.markAllButton}
              >
                {markingRead === "all" ? "Updating..." : "Mark all as read"}
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div style={styles.notificationEmpty}>
              <span style={{ fontSize: "28px" }}>🔔</span>
              <p>You don't have any notifications yet.</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <article
                key={notification.id}
                style={{
                  ...styles.notificationCard,
                  background: notification.is_read ? "white" : "#eff6ff",
                  borderColor: notification.is_read ? "#e5e7eb" : "#bfdbfe",
                }}
              >
                <div style={styles.notificationContent}>
                  <div style={styles.notificationTitleRow}>
                    <strong>{notification.title}</strong>

                    {!notification.is_read && (
                      <span style={styles.unreadLabel}>NEW</span>
                    )}
                  </div>

                  <p style={styles.notificationMessage}>
                    {notification.message}
                  </p>

                  <p style={styles.notificationDate}>
                    {serviceName(notification.service_type)} · Booking{" "}
                    {notification.booking_id} ·{" "}
                    {new Date(notification.created_at).toLocaleString()}
                  </p>
                </div>

                {!notification.is_read && (
                  <button
                    onClick={() => markNotificationRead(notification.id)}
                    disabled={markingRead === notification.id}
                    style={styles.markReadButton}
                  >
                    {markingRead === notification.id
                      ? "Updating..."
                      : "Mark as read"}
                  </button>
                )}
              </article>
            ))
          )}
        </section>

        <div style={styles.cards}>
          <button onClick={() => router.push("/hotels")} style={styles.card}>
            <h3>Find Hotels</h3>
            <p>Discover and compare hotels on Rate-It.</p>
          </button>

          <button onClick={scrollToBookings} style={styles.card}>
            <h3>My Bookings</h3>
            <p>View your reservations and bookings.</p>
          </button>

          <button onClick={() => router.push("/")} style={styles.card}>
            <h3>Explore Rate-It</h3>
            <p>Discover hotels, homes, cars and transfers.</p>
          </button>
        </div>

        {/* RATE-IT LOYALTY REWARDS */}

        <section style={styles.loyaltySection}>
          <div style={styles.loyaltyHeader}>
            <div>
              <p style={styles.loyaltyEyebrow}>RATE-IT REWARDS</p>
              <h2 style={styles.loyaltyTitle}>Your Loyalty Rewards</h2>
              <p style={styles.loyaltyDescription}>
                Complete bookings across hotels, homes, cars and airport
                transfers to earn discounts.
              </p>
            </div>

            <div style={styles.rewardPercent}>
              <strong>{currentRewardPercent}%</strong>
              <span>Reward level</span>
            </div>
          </div>

          <div style={styles.loyaltyStats}>
            <div style={styles.loyaltyStat}>
              <strong>{completedBookings}</strong>
              <span>Completed bookings</span>
            </div>

            <div style={styles.loyaltyStat}>
              <strong>{availableRewards.length}</strong>
              <span>Available vouchers</span>
            </div>

            <div style={styles.loyaltyStat}>
              <strong>{nextMilestone}</strong>
              <span>Next milestone</span>
            </div>
          </div>

          <div style={styles.progressArea}>
            <div style={styles.progressLabels}>
              <strong>Your progress</strong>
              <span>{progress}/10 towards your next reward</span>
            </div>

            <div style={styles.progressTrack}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${progress * 10}%`,
                }}
              />
            </div>
          </div>

          <div style={styles.rewardTiers}>
            <div style={styles.rewardTier}>
              <strong>5%</strong>
              <span>10 bookings</span>
            </div>

            <div style={styles.rewardTier}>
              <strong>7%</strong>
              <span>20 bookings</span>
            </div>

            <div style={styles.rewardTier}>
              <strong>10%</strong>
              <span>30+ bookings</span>
            </div>
          </div>

          <div style={styles.voucherSection}>
            <h3 style={styles.voucherHeading}>My Loyalty Vouchers</h3>

            {availableRewards.length === 0 ? (
              <div style={styles.noVoucher}>
                <p style={{ margin: 0 }}>
                  You don't have an available loyalty voucher yet.
                </p>
                <p style={styles.voucherHint}>
                  {completedBookings < 10
                    ? `Complete ${10 - completedBookings} more bookings to reach your first reward.`
                    : `Your next reward milestone is ${nextMilestone} completed bookings.`}
                </p>
              </div>
            ) : (
              availableRewards.map((reward) => (
                <article key={reward.id} style={styles.voucher}>
                  <div>
                    <strong style={styles.voucherPercent}>
                      {reward.discount_percent}% OFF
                    </strong>
                    <p style={styles.voucherText}>
                      Earned after {reward.milestone_bookings} completed bookings
                    </p>
                    <p style={styles.voucherExpiry}>
                      Expires: {new Date(reward.expires_at).toLocaleDateString()}
                    </p>
                  </div>

                  <span style={styles.availableLabel}>Available</span>
                </article>
              ))
            )}
          </div>

          {redeemedRewards.length > 0 && (
            <div style={styles.voucherSection}>
              <h3 style={styles.voucherHeading}>Redeemed Vouchers</h3>

              {redeemedRewards.map((reward) => (
                <p key={reward.id} style={styles.voucherHint}>
                  {reward.discount_percent}% reward — {reward.milestone_bookings} bookings
                </p>
              ))}
            </div>
          )}

          {expiredRewards.length > 0 && (
            <div style={styles.voucherSection}>
              <h3 style={styles.voucherHeading}>Expired Vouchers</h3>

              {expiredRewards.map((reward) => (
                <p key={reward.id} style={styles.voucherHint}>
                  {reward.discount_percent}% reward — Expired
                </p>
              ))}
            </div>
          )}

          <p style={styles.loyaltyNote}>
            Only completed bookings count. Rewards cannot be combined with
            other promotions. Vouchers are valid for 90 days. Voucher
            redemption will be available once the discount payment system is
            connected.
          </p>
        </section>

        {/* EXISTING BOOKINGS */}

        <section id="my-bookings" style={styles.section}>
          <h2>My Bookings</h2>

          {error && <p style={styles.error}>{error}</p>}

          {bookings.length === 0 ? (
            <p style={styles.empty}>You don't have any bookings yet.</p>
          ) : (
            bookings.map((booking) => {
              const completed = booking.status.toLowerCase() === "completed";
              const reviewed = hasReviewed(booking);

              return (
                <article
                  key={`${booking.serviceType}-${booking.id}`}
                  style={styles.booking}
                >
                  <h3>
                    {booking.serviceName || serviceName(booking.serviceType)}
                  </h3>

                  <p style={styles.detail}>
                    Service category: {serviceName(booking.serviceType)}
                  </p>

                  <p style={styles.detail}>Booking ID: {booking.id}</p>

                  <p style={styles.detail}>
                    Booking status: <strong>{booking.status}</strong>
                  </p>

                  {completed && reviewed && (
                    <span style={styles.reviewed}>Review submitted</span>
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
                      You can review this booking after the provider confirms
                      completion.
                    </p>
                  )}
                </article>
              );
            })
          )}
        </section>

        {/* EXISTING REVIEW FORM */}

        {selectedBooking && (
          <section style={styles.reviewForm}>
            <h2>Rate Your Experience</h2>

            <p>
              {selectedBooking.serviceName || serviceName(selectedBooking.serviceType)}
              {" — Booking "}
              {selectedBooking.id}
            </p>

            <label style={styles.label}>Your Rating</label>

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

            <p style={{ color: "#666" }}>{rating} out of 5 stars</p>

            <label style={styles.label}>Write Your Review</label>

            <textarea
              value={reviewText}
              onChange={(event) => setReviewText(event.target.value)}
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

        {/* EXISTING REVIEWS */}

        <section style={styles.section}>
          <h2>My Reviews</h2>

          {reviews.length === 0 ? (
            <p style={styles.empty}>You haven't submitted any reviews yet.</p>
          ) : (
            reviews.map((review) => (
              <article
                key={`${review.service_type}-${review.booking_id}`}
                style={styles.booking}
              >
                <h3>{review.service_name || serviceName(review.service_type)}</h3>

                <p style={styles.detail}>
                  Service category: {serviceName(review.service_type)}
                </p>

                <p style={styles.detail}>Booking ID: {review.booking_id}</p>

                {review.service_id && (
                  <p style={styles.detail}>Service ID: {review.service_id}</p>
                )}

                <p style={styles.detail}>Rating: {review.rating}/5</p>

                <p style={styles.detail}>
                  {review.review_text || "No written comment."}
                </p>

                <p style={styles.detail}>
                  Review status: <strong>{review.status}</strong>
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
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "30px",
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  notificationButton: {
    padding: "10px 14px",
    border: "1px solid #bfdbfe",
    borderRadius: "8px",
    background: "#eff6ff",
    color: "#1d4ed8",
    cursor: "pointer",
    fontWeight: 600,
  },
  notificationCount: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: "7px",
    minWidth: "20px",
    height: "20px",
    padding: "0 5px",
    borderRadius: "20px",
    background: "#dc2626",
    color: "white",
    fontSize: "12px",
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
  section: {
    marginBottom: "35px",
  },
  notificationHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "15px",
  },
  notificationSubtext: {
    color: "#666",
    fontSize: "14px",
    margin: 0,
  },
  markAllButton: {
    padding: "9px 13px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    background: "white",
    cursor: "pointer",
    fontWeight: 600,
  },
  notificationEmpty: {
    background: "white",
    borderRadius: "12px",
    padding: "25px",
    textAlign: "center",
    color: "#666",
  },
  notificationCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "17px",
    marginBottom: "10px",
  },
  notificationContent: {
    flex: 1,
    minWidth: "200px",
  },
  notificationTitleRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  unreadLabel: {
    background: "#dbeafe",
    color: "#1d4ed8",
    fontSize: "10px",
    fontWeight: 800,
    padding: "4px 7px",
    borderRadius: "20px",
  },
  notificationMessage: {
    margin: "8px 0",
    color: "#374151",
    fontSize: "14px",
  },
  notificationDate: {
    margin: 0,
    color: "#777",
    fontSize: "12px",
  },
  markReadButton: {
    padding: "8px 12px",
    background: "white",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "12px",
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
  loyaltySection: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: "16px",
    padding: "25px",
    marginBottom: "35px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.04)",
  },
  loyaltyHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
  },
  loyaltyEyebrow: {
    color: "#2563eb",
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "1.5px",
    margin: "0 0 8px",
  },
  loyaltyTitle: {
    fontSize: "25px",
    margin: "0 0 8px",
  },
  loyaltyDescription: {
    color: "#666",
    maxWidth: "550px",
    lineHeight: 1.6,
  },
  rewardPercent: {
    background: "#eff6ff",
    color: "#1d4ed8",
    borderRadius: "12px",
    padding: "15px 25px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    minWidth: "110px",
  },
  loyaltyStats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: "12px",
    marginTop: "25px",
  },
  loyaltyStat: {
    background: "#f8fafc",
    borderRadius: "10px",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  progressArea: {
    marginTop: "25px",
  },
  progressLabels: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "8px",
    fontSize: "14px",
    marginBottom: "10px",
  },
  progressTrack: {
    height: "12px",
    background: "#e5e7eb",
    borderRadius: "20px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "#2563eb",
    borderRadius: "20px",
    transition: "width 0.3s ease",
  },
  rewardTiers: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "10px",
    marginTop: "22px",
  },
  rewardTier: {
    background: "#f8fafc",
    border: "1px solid #e5e7eb",
    borderRadius: "10px",
    padding: "14px 8px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "5px",
  },
  voucherSection: {
    marginTop: "25px",
  },
  voucherHeading: {
    fontSize: "17px",
    marginBottom: "12px",
  },
  noVoucher: {
    background: "#f8fafc",
    borderRadius: "10px",
    padding: "16px",
    color: "#555",
  },
  voucherHint: {
    color: "#777",
    fontSize: "13px",
    margin: "8px 0 0",
  },
  voucher: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    border: "1px solid #bfdbfe",
    background: "#eff6ff",
    padding: "16px",
    borderRadius: "10px",
    marginBottom: "10px",
  },
  voucherPercent: {
    color: "#1d4ed8",
    fontSize: "22px",
  },
  voucherText: {
    color: "#444",
    fontSize: "14px",
    margin: "6px 0",
  },
  voucherExpiry: {
    color: "#666",
    fontSize: "12px",
    margin: 0,
  },
  availableLabel: {
    color: "#15803d",
    background: "#dcfce7",
    padding: "6px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: 700,
  },
  loyaltyNote: {
    color: "#777",
    fontSize: "12px",
    lineHeight: 1.6,
    marginTop: "22px",
  },
};