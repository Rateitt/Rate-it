"use client";

import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Customer = {
  id: string;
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
  booking_id: string | null;
  service_type: string;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

function getServiceName(
  item: Record<string, unknown>,
  fields: string[]
): string | null {
  for (const field of fields) {
    const value = item[field];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

export default function CustomerDashboardPage() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotification[]>([]);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [markingRead, setMarkingRead] = useState<string | null>(null);

  const loadCustomer = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/login");
        return;
      }

      let profile: Customer | null = null;

      if (user.email) {
        const { data, error: profileError } = await supabase
          .from("customers")
          .select("id, full_name, email, phone")
          .eq("email", user.email)
          .maybeSingle();

        if (profileError) {
          console.error("Customer profile:", profileError.message);
        } else {
          profile = data as Customer | null;
        }
      }

      setCustomer(
        profile || {
          id: user.id,
          full_name: user.user_metadata?.full_name || "Customer",
          email: user.email || null,
          phone: user.user_metadata?.phone || null,
        }
      );

      const results = await Promise.all([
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
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("receiver_id", user.id)
          .eq("is_read", false),
      ]);

      const [
        hotelResult,
        propertyResult,
        vehicleResult,
        transferResult,
        reviewResult,
        rewardResult,
        notificationResult,
        unreadMessageResult,
      ] = results;

      const errors = results
        .map((result) => result.error?.message)
        .filter(Boolean);

      if (errors.length) {
        setError(errors.join(" | "));
      }

      const hotelBookings: Booking[] = (hotelResult.data || []).map((item: any) => ({
        id: item.id,
        serviceType: "hotel",
        status: item.status || "pending",
        serviceId: item.hotel_id != null ? String(item.hotel_id) : null,
        serviceName: getServiceName(item, [
          "hotel_name",
          "service_name",
          "name",
        ]),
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
      setNotifications(
        (notificationResult.data || []) as CustomerNotification[]
      );
      setUnreadMessageCount(unreadMessageResult.count || 0);
    } catch (err: any) {
      setError(err.message || "Unable to load your customer dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadCustomer();
  }, [loadCustomer]);

  // Automatically update the unread message count.
  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function subscribeToMessages() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active || !user) return;

      channel = supabase
        .channel(`customer-dashboard-messages-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `receiver_id=eq.${user.id}`,
          },
          async () => {
            const { count, error: countError } = await supabase
              .from("messages")
              .select("id", { count: "exact", head: true })
              .eq("receiver_id", user.id)
              .eq("is_read", false);

            if (!active) return;

            if (!countError) {
              setUnreadMessageCount(count || 0);
            }
          }
        )
        .subscribe();
    }

    void subscribeToMessages();

    return () => {
      active = false;

      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, []);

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

    if (!unreadIds.length) return;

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

    const { error } = await supabase.from("reviews").insert({
      booking_id: String(selectedBooking.id),
      customer_id: user.id,
      service_type: selectedBooking.serviceType,
      service_id: selectedBooking.serviceId,
      service_name: selectedBooking.serviceName,
      rating,
      review_text: reviewText.trim() || null,
      status: "pending",
    });

    if (error) {
      setMessage(error.message);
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
            <p style={{ color: "#666", marginTop: 6 }}>Customer Dashboard</p>
          </div>

          <div style={styles.headerActions}>
            <button
              onClick={() => router.push("/customer/saved")}
              style={styles.notificationButton}
            >
              ♡ Saved
            </button>

            <button
              onClick={() => router.push("/customer/messages")}
              style={styles.notificationButton}
            >
              ✉ Messages
              {unreadMessageCount > 0 && (
                <span style={styles.notificationCount}>
                  {unreadMessageCount}
                </span>
              )}
            </button>

            <button
              onClick={() => router.push("/customer/account")}
              style={styles.notificationButton}
            >
              👤 My Account
            </button>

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

        {error && <p style={styles.error}>{error}</p>}

        <section style={styles.welcome}>
          <h2>Welcome, {customer?.full_name || "Customer"}!</h2>
          <p style={{ color: "#666" }}>Your Rate-It account is ready.</p>
          <p><strong>Email:</strong> {customer?.email || "Not available"}</p>
          {customer?.phone && (
            <p><strong>Phone:</strong> {customer.phone}</p>
          )}
        </section>

        <section id="notifications" style={styles.section}>
          <div style={styles.notificationHeader}>
            <div>
              <h2>Notifications</h2>
              <p style={styles.subtext}>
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
            <div style={styles.empty}>
              You don't have any notifications yet.
            </div>
          ) : (
            notifications.map((notification) => (
              <article key={notification.id} style={styles.notificationCard}>
                <div style={{ flex: 1 }}>
                  <strong>{notification.title}</strong>
                  {!notification.is_read && (
                    <span style={styles.unreadLabel}> NEW</span>
                  )}
                  <p>{notification.message}</p>
                  <small style={styles.subtext}>
                    {serviceName(notification.service_type)} · Booking{" "}
                    {notification.booking_id || "N/A"} ·{" "}
                    {new Date(notification.created_at).toLocaleString()}
                  </small>
                </div>

                {!notification.is_read && (
                  <button
                    onClick={() => markNotificationRead(notification.id)}
                    disabled={markingRead === notification.id}
                    style={styles.markAllButton}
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

        <section style={styles.loyaltySection}>
          <div style={styles.loyaltyHeader}>
            <div>
              <p style={styles.eyebrow}>RATE-IT REWARDS</p>
              <h2>Your Loyalty Rewards</h2>
              <p style={styles.subtext}>
                Complete bookings across hotels, homes, cars and airport
                transfers to earn discounts.
              </p>
            </div>

            <div style={styles.rewardPercent}>
              <strong>{currentRewardPercent}%</strong>
              <span>Reward level</span>
            </div>
          </div>

          <div style={styles.stats}>
            <div style={styles.stat}>
              <strong>{completedBookings}</strong>
              <span>Completed bookings</span>
            </div>
            <div style={styles.stat}>
              <strong>{availableRewards.length}</strong>
              <span>Available vouchers</span>
            </div>
            <div style={styles.stat}>
              <strong>{nextMilestone}</strong>
              <span>Next milestone</span>
            </div>
          </div>

          <p>
            <strong>Your progress:</strong> {progress}/10 towards your next
            reward
          </p>
          <div style={styles.progressTrack}>
            <div
              style={{
                ...styles.progressFill,
                width: `${progress * 10}%`,
              }}
            />
          </div>

          <div style={styles.rewardTiers}>
            <div style={styles.stat}><strong>5%</strong><span>10 bookings</span></div>
            <div style={styles.stat}><strong>7%</strong><span>20 bookings</span></div>
            <div style={styles.stat}><strong>10%</strong><span>30+ bookings</span></div>
          </div>

          <h3>My Loyalty Vouchers</h3>

          {availableRewards.length === 0 ? (
            <div style={styles.empty}>
              <p>You don't have an available loyalty voucher yet.</p>
              <p style={styles.subtext}>
                {completedBookings < 10
                  ? `Complete ${10 - completedBookings} more bookings to reach your first reward.`
                  : `Your next reward milestone is ${nextMilestone} completed bookings.`}
              </p>
            </div>
          ) : (
            availableRewards.map((reward) => (
              <article key={reward.id} style={styles.booking}>
                <strong style={styles.voucherPercent}>
                  {reward.discount_percent}% OFF
                </strong>
                <p>
                  Earned after {reward.milestone_bookings} completed bookings
                </p>
                <p>
                  Expires: {new Date(reward.expires_at).toLocaleDateString()}
                </p>
                <strong>Available</strong>
              </article>
            ))
          )}

          {redeemedRewards.length > 0 && (
            <>
              <h3>Redeemed Vouchers</h3>
              {redeemedRewards.map((reward) => (
                <p key={reward.id}>
                  {reward.discount_percent}% reward —{" "}
                  {reward.milestone_bookings} bookings
                </p>
              ))}
            </>
          )}

          {expiredRewards.length > 0 && (
            <>
              <h3>Expired Vouchers</h3>
              {expiredRewards.map((reward) => (
                <p key={reward.id}>
                  {reward.discount_percent}% reward — Expired
                </p>
              ))}
            </>
          )}

          <p style={styles.subtext}>
            Only completed bookings count. Rewards cannot be combined with
            other promotions. Vouchers are valid for 90 days. Voucher
            redemption will be available once the discount payment system is
            connected.
          </p>
        </section>

        <section id="my-bookings" style={styles.section}>
          <h2>My Bookings</h2>

          {bookings.length === 0 ? (
            <div style={styles.empty}>You don't have any bookings yet.</div>
          ) : (
            bookings.map((booking) => {
              const completed = booking.status.toLowerCase() === "completed";
              const reviewed = hasReviewed(booking);

              return (
                <article
                  key={`${booking.serviceType}-${booking.id}`}
                  style={styles.booking}
                >
                  <h3>{booking.serviceName || serviceName(booking.serviceType)}</h3>
                  <p style={styles.subtext}>
                    Service category: {serviceName(booking.serviceType)}
                  </p>
                  <p>Booking ID: {booking.id}</p>
                  <p>
                    Booking status: <strong>{booking.status}</strong>
                  </p>

                  {completed && reviewed && (
                    <span style={styles.success}>Review submitted</span>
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
                    <p style={styles.subtext}>
                      You can review this booking after the provider confirms
                      completion.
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

            <p>{rating} out of 5 stars</p>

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

        <section style={styles.section}>
          <h2>My Reviews</h2>

          {reviews.length === 0 ? (
            <div style={styles.empty}>You haven't submitted any reviews yet.</div>
          ) : (
            reviews.map((review) => (
              <article
                key={`${review.service_type}-${review.booking_id}`}
                style={styles.booking}
              >
                <h3>{review.service_name || serviceName(review.service_type)}</h3>
                <p>Service category: {serviceName(review.service_type)}</p>
                <p>Booking ID: {review.booking_id}</p>
                {review.service_id && <p>Service ID: {review.service_id}</p>}
                <p>Rating: {review.rating}/5</p>
                <p>{review.review_text || "No written comment."}</p>
                <p>Review status: <strong>{review.status}</strong></p>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f5f7fa",
    padding: "30px 20px",
    color: "#111827",
  },
  container: { maxWidth: 1100, margin: "0 auto" },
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
    gap: 12,
    marginBottom: 30,
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  notificationButton: {
    padding: "10px 14px",
    border: "1px solid #bfdbfe",
    borderRadius: 8,
    background: "#eff6ff",
    color: "#1d4ed8",
    cursor: "pointer",
    fontWeight: 600,
  },
  notificationCount: {
    marginLeft: 7,
    padding: "3px 7px",
    borderRadius: 20,
    background: "#dc2626",
    color: "white",
    fontSize: 12,
  },
  logout: {
    padding: "10px 18px",
    border: "1px solid #ddd",
    borderRadius: 8,
    background: "white",
    cursor: "pointer",
  },
  welcome: {
    background: "white",
    padding: 25,
    borderRadius: 14,
    marginBottom: 25,
  },
  section: { marginBottom: 35 },
  notificationHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 15,
  },
  subtext: { color: "#666", fontSize: 14, lineHeight: 1.6 },
  markAllButton: {
    padding: "9px 13px",
    border: "1px solid #ddd",
    borderRadius: 8,
    background: "white",
    cursor: "pointer",
    fontWeight: 600,
  },
  notificationCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 15,
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 17,
    marginBottom: 10,
    background: "white",
  },
  unreadLabel: {
    background: "#dbeafe",
    color: "#1d4ed8",
    fontSize: 10,
    fontWeight: 800,
    padding: "4px 7px",
    borderRadius: 20,
  },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 20,
    marginBottom: 35,
  },
  card: {
    background: "white",
    border: "none",
    borderRadius: 14,
    padding: 25,
    textAlign: "left",
    cursor: "pointer",
    boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
  },
  loyaltySection: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: 16,
    padding: 25,
    marginBottom: 35,
  },
  loyaltyHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 20,
  },
  eyebrow: {
    color: "#2563eb",
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: 1.5,
  },
  rewardPercent: {
    background: "#eff6ff",
    color: "#1d4ed8",
    borderRadius: 12,
    padding: 15,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    minWidth: 110,
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: 12,
    marginTop: 25,
  },
  stat: {
    background: "#f8fafc",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  progressTrack: {
    height: 12,
    background: "#e5e7eb",
    borderRadius: 20,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "#2563eb",
    borderRadius: 20,
    transition: "width 0.3s ease",
  },
  rewardTiers: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 10,
    marginTop: 22,
  },
  booking: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
  },
  voucherPercent: { color: "#1d4ed8", fontSize: 22 },
  empty: {
    padding: 22,
    background: "white",
    borderRadius: 10,
    color: "#666",
  },
  primary: {
    padding: "12px 18px",
    background: "#111827",
    color: "white",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  reviewForm: {
    padding: 25,
    background: "white",
    borderRadius: 12,
    marginBottom: 30,
  },
  label: { display: "block", fontWeight: 600, margin: "16px 0 8px" },
  stars: { display: "flex", gap: 8 },
  star: {
    border: "none",
    background: "none",
    fontSize: 34,
    cursor: "pointer",
  },
  textarea: {
    width: "100%",
    padding: 12,
    border: "1px solid #ccc",
    borderRadius: 8,
    resize: "vertical",
    marginBottom: 15,
  },
  cancel: {
    marginLeft: 10,
    padding: "12px 18px",
    background: "white",
    border: "1px solid #ddd",
    borderRadius: 8,
    cursor: "pointer",
  },
  error: {
    color: "#b00020",
    background: "#fff0f0",
    padding: 12,
    borderRadius: 8,
  },
  success: { color: "#15803d", marginBottom: 20 },
};