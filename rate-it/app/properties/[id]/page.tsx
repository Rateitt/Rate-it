"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Property = {
  id: string;
  user_id?: string | null;
  title?: string;
  name?: string;
  property_name?: string;
  description?: string;
  location?: string;
  city?: string;
  address?: string;
  country?: string;
  property_type?: string;
  price_per_night?: number;
  nightly_price?: number;
  price?: number;
  currency?: string;
  bedrooms?: number;
  bathrooms?: number;
  max_guests?: number;
  amenities?: string[] | string;
  status?: string;
  verification_status?: string;
  is_premium?: boolean;
  premium?: boolean;
  premium_status?: string;
  subscription_status?: string;
  premium_expires_at?: string;
  subscription_expires_at?: string;
  featured_until?: string;
};

type PropertyPhoto = {
  id: string;
  image_url?: string;
  photo_url?: string;
  url?: string;
};

type Review = {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
};

function isVerified(property: Property): boolean {
  return (property.verification_status || "").toLowerCase() === "approved";
}

function isPremiumActive(property: Property): boolean {
  const status = (
    property.premium_status ||
    property.subscription_status ||
    ""
  ).toLowerCase();

  const markedPremium =
    property.is_premium === true ||
    property.premium === true ||
    status === "active" ||
    status === "premium" ||
    status === "approved";

  if (!markedPremium) return false;

  const expiry =
    property.premium_expires_at ||
    property.subscription_expires_at ||
    property.featured_until;

  if (expiry && new Date(expiry).getTime() <= Date.now()) {
    return false;
  }

  return true;
}

function getPropertyCountry(property: Property): string {
  const country = (property.country || "").trim();

  if (country) return country;

  const location = [
    property.location,
    property.city,
    property.address,
  ]
    .filter(Boolean)
    .join(" ");

  const countries = [
    "Ethiopia",
    "Uganda",
    "Kenya",
    "Tanzania",
    "Rwanda",
  ];

  return (
    countries.find((item) =>
      location.toLowerCase().includes(item.toLowerCase())
    ) || ""
  );
}

function getPropertyCurrency(property: Property): string {
  if (property.currency?.trim()) {
    return property.currency.trim().toUpperCase();
  }

  const country = getPropertyCountry(property).toLowerCase();

  if (country.includes("ethiopia")) return "ETB";
  if (country.includes("kenya")) return "KES";
  if (country.includes("tanzania")) return "TZS";
  if (country.includes("rwanda")) return "RWF";

  return "UGX";
}

function getPropertyLocation(property: Property): string {
  const baseLocation =
    property.location ||
    property.city ||
    property.address ||
    "";

  const country = getPropertyCountry(property);

  if (
    country &&
    !baseLocation.toLowerCase().includes(country.toLowerCase())
  ) {
    return baseLocation
      ? `${baseLocation}, ${country}`
      : country;
  }

  return baseLocation || country || "Location available on request";
}

export default function PropertyDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = String(params.id);

  const [property, setProperty] = useState<Property | null>(null);
  const [photos, setPhotos] = useState<PropertyPhoto[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentUserId, setCurrentUserId] = useState("");
  const [messageText, setMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [messageSuccess, setMessageSuccess] = useState(false);

  useEffect(() => {
    async function loadProperty() {
      setLoading(true);
      setError("");

      const { data, error: propertyError } = await supabase
        .from("property")
        .select("*")
        .eq("id", propertyId)
        .maybeSingle();

      if (propertyError || !data) {
        setError("Property could not be found.");
        setLoading(false);
        setReviewsLoading(false);
        return;
      }

      setProperty(data as Property);

      const { data: userData } = await supabase.auth.getUser();
      setCurrentUserId(userData.user?.id || "");

      const { data: photoData } = await supabase
        .from("property_photos")
        .select("*")
        .eq("property_id", propertyId);

      setPhotos((photoData || []) as PropertyPhoto[]);
      setLoading(false);

      const { data: reviewData, error: reviewError } = await supabase
        .from("reviews")
        .select("id, rating, review_text, created_at")
        .eq("service_type", "property_rental")
        .eq("service_id", propertyId)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (reviewError) {
        console.error("Review loading error:", reviewError);
        setReviews([]);
      } else {
        setReviews((reviewData || []) as Review[]);
      }

      setReviewsLoading(false);
    }

    loadProperty();
  }, [propertyId]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessageError("");
    setMessageSuccess(false);

    const text = messageText.trim();

    if (!text) {
      setMessageError("Please enter a message.");
      return;
    }

    if (!currentUserId) {
      router.push("/login");
      return;
    }

    if (!property?.user_id) {
      setMessageError(
        "The property provider's account could not be identified. Please contact support."
      );
      return;
    }

    if (currentUserId === property.user_id) {
      setMessageError("You cannot message yourself about your own property.");
      return;
    }

    setSendingMessage(true);

    const conversationId = crypto.randomUUID();

    const { error: insertError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        receiver_id: property.user_id,
        service_type: "property_rental",
        service_id: String(property.id),
        message: text,
      });

    setSendingMessage(false);

    if (insertError) {
      console.error("Property message error:", insertError);
      setMessageError("Your message could not be sent. Please try again.");
      return;
    }

    setMessageText("");
    setMessageSuccess(true);
  }

  const propertyName =
    property?.name ||
    property?.title ||
    property?.property_name ||
    "Property";

  const location = property ? getPropertyLocation(property) : "";

  const price = Number(
    property?.price_per_night ??
    property?.nightly_price ??
    property?.price ??
    0
  );

  const currency = property ? getPropertyCurrency(property) : "UGX";
  const premiumActive = property ? isPremiumActive(property) : false;
  const verified = property ? isVerified(property) : false;

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Loading property details...
      </main>
    );
  }

  if (error || !property) {
    return (
      <main className="min-h-screen p-10 text-center">
        <h1 className="text-2xl font-bold mb-4">Property not found</h1>
        <p className="text-gray-600 mb-5">{error}</p>
        <button
          onClick={() => router.push("/properties")}
          className="bg-blue-700 text-white px-6 py-3 rounded-lg"
        >
          Browse properties
        </button>
      </main>
    );
  }

  const amenities = Array.isArray(property.amenities)
    ? property.amenities
    : typeof property.amenities === "string"
      ? property.amenities.split(",").map((item) => item.trim())
      : [];

  const isOwnProperty =
    Boolean(currentUserId) && currentUserId === property.user_id;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-5 py-5">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <a href="/" className="text-2xl font-bold text-blue-700">
            Rate-It
          </a>
          <a href="/properties" className="font-medium text-blue-700">
            All properties
          </a>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-5 py-10">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <h1 className="text-3xl font-bold">{propertyName}</h1>

          {verified && (
            <span
              className="inline-flex items-center gap-1 text-blue-600 text-sm font-semibold"
              title="Verified property provider"
              aria-label="Verified property provider"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold">
                ✓
              </span>
              Verified
            </span>
          )}

          {premiumActive && (
            <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-3 py-1 text-sm font-bold">
              ★ PREMIUM
            </span>
          )}
        </div>

        <p className="text-gray-600 mb-7">{location}</p>

        {photos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {photos.map((photo, index) => {
              const image =
                photo.image_url || photo.photo_url || photo.url;

              return image ? (
                <img
                  key={photo.id || index}
                  src={image}
                  alt={`${propertyName} photo ${index + 1}`}
                  className="w-full h-72 object-cover rounded-xl"
                />
              ) : null;
            })}
          </div>
        ) : (
          <div className="h-64 bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 mb-8">
            Property photos coming soon
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">
              About this property
            </h2>

            <p className="text-gray-700 whitespace-pre-line">
              {property.description || "Discover this property on Rate-It."}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 mt-7">
              <div>
                <p className="text-gray-500 text-sm">Property type</p>
                <p className="font-semibold">
                  {property.property_type || "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-gray-500 text-sm">Bedrooms</p>
                <p className="font-semibold">
                  {property.bedrooms ?? "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-gray-500 text-sm">Bathrooms</p>
                <p className="font-semibold">
                  {property.bathrooms ?? "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-gray-500 text-sm">Maximum guests</p>
                <p className="font-semibold">
                  {property.max_guests ?? "Not specified"}
                </p>
              </div>
            </div>

            {amenities.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-bold mb-3">Amenities</h2>
                <ul className="list-disc pl-6 grid grid-cols-2 gap-2">
                  {amenities.map((amenity, index) => (
                    <li key={index}>{amenity}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="bg-white rounded-xl p-6 shadow-sm h-fit">
            <p className="text-gray-500 text-sm mb-2">Price per night</p>

            <p className="text-2xl font-bold text-blue-800 mb-6">
              {price > 0
                ? `${currency} ${price.toLocaleString()}`
                : "Contact for price"}
            </p>

            <button
              onClick={() =>
                router.push(
                  `/properties/${encodeURIComponent(propertyId)}/book`
                )
              }
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg"
            >
              Book this property
            </button>

            <p className="text-xs text-gray-500 text-center mt-4">
              Payment is made directly at the property.
            </p>
          </aside>
        </div>

        <section className="mt-9 bg-white rounded-xl border p-6 sm:p-8">
          <h2 className="text-2xl font-bold mb-2">Message Provider</h2>
          <p className="text-gray-600 mb-5">
            Have a question about this property? Send the provider a message.
          </p>

          {isOwnProperty ? (
            <p className="text-gray-600">
              This is your property listing.
            </p>
          ) : messageSuccess ? (
            <div className="rounded-lg bg-green-50 border border-green-200 p-4">
              <p className="font-semibold text-green-800">
                Your message has been sent successfully.
              </p>
              <a
                href="/customer/messages"
                className="inline-block mt-3 text-blue-700 font-semibold underline"
              >
                Open your messages
              </a>
            </div>
          ) : (
            <form onSubmit={sendMessage} className="space-y-4">
              <textarea
                value={messageText}
                onChange={(event) => setMessageText(event.target.value)}
                placeholder="Write your message to the property provider..."
                rows={4}
                maxLength={3000}
                required
                className="w-full border rounded-lg p-4 outline-none focus:ring-2 focus:ring-blue-500"
              />

              {messageError && (
                <p className="text-sm text-red-600">{messageError}</p>
              )}

              <button
                type="submit"
                disabled={sendingMessage}
                className="bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold px-6 py-3 rounded-lg"
              >
                {sendingMessage ? "Sending..." : "Send Message"}
              </button>

              {!currentUserId && (
                <p className="text-sm text-gray-500">
                  You will be asked to sign in before sending your message.
                </p>
              )}
            </form>
          )}
        </section>

        <section className="mt-9 bg-white rounded-xl border p-6 sm:p-8">
          <h2 className="text-2xl font-bold">Customer Reviews</h2>

          {reviewsLoading ? (
            <p className="mt-4 text-gray-600">Loading customer reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="mt-4 text-gray-600">
              No approved customer reviews yet.
            </p>
          ) : (
            <>
              <div className="mt-4 border-b pb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-3xl font-bold">
                    {averageRating.toFixed(1)}
                  </span>
                  <span className="text-xl tracking-wide text-yellow-500">
                    {"★".repeat(Math.round(averageRating))}
                    {"☆".repeat(5 - Math.round(averageRating))}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Based on {reviews.length} approved review
                  {reviews.length === 1 ? "" : "s"}
                </p>
              </div>

              <div className="mt-5 space-y-5">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="border-b pb-5 last:border-b-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">Verified guest</span>
                      <span className="text-sm text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div
                      className="mt-2 text-lg tracking-wide text-yellow-500"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </div>

                    {review.review_text && (
                      <p className="mt-2 whitespace-pre-wrap leading-7 text-gray-700">
                        {review.review_text}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </section>
    </main>
  );
}