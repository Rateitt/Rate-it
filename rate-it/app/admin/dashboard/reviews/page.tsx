"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Review = {
  id: string;
  booking_id: string;
  customer_id: string;
  provider_id: string | null;
  service_type: string;
  service_name: string | null;
  service_id: string | null;
  rating: number;
  review_text: string | null;
  photo_urls: string[] | null;
  status: string;
  provider_reply: string | null;
  created_at: string;
};

type Filter = "all" | "pending" | "approved" | "rejected";

export default function AdminReviewsPage() {
  const router = useRouter();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      router.replace("/admin/login");
      return;
    }

    if (data.user.app_metadata?.role !== "admin") {
      setError("You do not have permission to access this page.");
      setLoading(false);
      return;
    }

    await loadReviews();
  }

  async function loadReviews() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setReviews([]);
    } else {
      setReviews((data || []) as Review[]);
    }

    setLoading(false);
  }

  async function updateReviewStatus(
    reviewId: string,
    newStatus: "approved" | "rejected"
  ) {
    setUpdatingId(reviewId);
    setMessage("");
    setError("");

    const { error } = await supabase
      .from("reviews")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reviewId);

    if (error) {
      setError(error.message);
    } else {
      setReviews((current) =>
        current.map((review) =>
          review.id === reviewId
            ? { ...review, status: newStatus }
            : review
        )
      );

      setMessage(
        newStatus === "approved"
          ? "Review approved successfully."
          : "Review rejected successfully."
      );
    }

    setUpdatingId(null);
  }

  const filteredReviews = reviews.filter((review) => {
    return filter === "all" || review.status === filter;
  });

  const pendingCount = reviews.filter(
    (review) => review.status === "pending"
  ).length;

  const approvedCount = reviews.filter(
    (review) => review.status === "approved"
  ).length;

  const rejectedCount = reviews.filter(
    (review) => review.status === "rejected"
  ).length;

  function serviceLabel(type: string) {
    const labels: Record<string, string> = {
      hotel: "Hotel",
      property_rental: "Property Rental",
      car_rental: "Car Rental",
      airport_transfer: "Airport Transfer",
    };

    return labels[type] || type;
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <p className="text-gray-600">Loading reviews...</p>
      </main>
    );
  }

  if (error && reviews.length === 0) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-5xl rounded-xl bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900">
            Admin Reviews
          </h1>
          <p className="mt-4 text-red-600">{error}</p>
          <button
            onClick={() => router.push("/admin/dashboard")}
            className="mt-5 rounded-lg bg-blue-700 px-5 py-2 text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Customer Reviews
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Review and moderate customer feedback across Rate-It East Africa.
            </p>
          </div>

          <button
            onClick={() => router.push("/admin/dashboard")}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">All Reviews</p>
            <p className="mt-1 text-2xl font-bold">{reviews.length}</p>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Pending</p>
            <p className="mt-1 text-2xl font-bold text-orange-600">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Approved</p>
            <p className="mt-1 text-2xl font-bold text-green-600">
              {approvedCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Rejected</p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              {rejectedCount}
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {(["pending", "approved", "rejected", "all"] as Filter[]).map(
            (item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-4 py-2 text-sm font-medium capitalize ${
                  filter === item
                    ? "bg-blue-700 text-white"
                    : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            onClick={loadReviews}
            className="ml-auto rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Refresh
          </button>
        </div>

        {message && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {filteredReviews.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800">
              No {filter === "all" ? "" : filter} reviews
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Customer reviews will appear here when submitted.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <div
                key={review.id}
                className="rounded-xl bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {serviceLabel(review.service_type)}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {review.service_name || "Service name not provided"}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Booking reference: {review.booking_id}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      review.status === "approved"
                        ? "bg-green-100 text-green-700"
                        : review.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {review.status}
                  </span>
                </div>

                <div className="mt-4">
                  <p className="text-lg tracking-wide text-yellow-500">
                    {"★".repeat(review.rating)}
                    <span className="text-gray-300">
                      {"★".repeat(5 - review.rating)}
                    </span>
                    <span className="ml-2 text-sm text-gray-600">
                      {review.rating}/5
                    </span>
                  </p>

                  <p className="mt-3 whitespace-pre-wrap text-gray-800">
                    {review.review_text || "No written comment."}
                  </p>
                </div>

                {review.photo_urls && review.photo_urls.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {review.photo_urls.map((url, index) => (
                      <a
                        key={index}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <img
                          src={url}
                          alt={`Customer review photo ${index + 1}`}
                          className="h-24 w-24 rounded-lg border object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}

                <div className="mt-4 border-t pt-3 text-xs text-gray-500">
                  <p>Customer ID: {review.customer_id}</p>
                  <p>
                    Submitted:{" "}
                    {new Date(review.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {review.status !== "approved" && (
                    <button
                      disabled={updatingId === review.id}
                      onClick={() =>
                        updateReviewStatus(review.id, "approved")
                      }
                      className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {updatingId === review.id
                        ? "Updating..."
                        : "Approve Review"}
                    </button>
                  )}

                  {review.status !== "rejected" && (
                    <button
                      disabled={updatingId === review.id}
                      onClick={() =>
                        updateReviewStatus(review.id, "rejected")
                      }
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {updatingId === review.id
                        ? "Updating..."
                        : "Reject Review"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}