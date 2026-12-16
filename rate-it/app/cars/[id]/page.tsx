"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Vehicle = {
  id: string | number;
  user_id?: string | null;
  make?: string;
  model?: string;
  year?: number;
  vehicle_type?: string;
  type?: string;
  city?: string;
  country?: string;
  pickup_location?: string;
  price_per_day?: number;
  currency?: string;
  seats?: number;
  transmission?: string;
  fuel_type?: string;
  features?: string[] | string;
  status?: string;
  verification_status?: string;
};

type VehiclePhoto = {
  id: string | number;
  image_url: string;
};

type Review = {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
};

function getVehicleCountry(vehicle: Vehicle): string {
  if (vehicle.country?.trim()) {
    return vehicle.country.trim();
  }

  const location = [
    vehicle.city,
    vehicle.pickup_location,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const countries = [
    "Ethiopia",
    "Uganda",
    "Kenya",
    "Tanzania",
    "Rwanda",
  ];

  return (
    countries.find((country) =>
      location.includes(country.toLowerCase())
    ) || ""
  );
}

function getVehicleCurrency(vehicle: Vehicle): string {
  if (vehicle.currency?.trim()) {
    return vehicle.currency.trim();
  }

  const country = getVehicleCountry(vehicle).toLowerCase();

  switch (country) {
    case "ethiopia":
      return "ETB";
    case "kenya":
      return "KES";
    case "tanzania":
      return "TZS";
    case "rwanda":
      return "RWF";
    case "uganda":
    default:
      return "UGX";
  }
}

function isVerified(vehicle: Vehicle): boolean {
  return (
    (vehicle.verification_status || "").toLowerCase() === "approved"
  );
}

export default function CarDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [car, setCar] = useState<Vehicle | null>(null);
  const [photos, setPhotos] = useState<VehiclePhoto[]>([]);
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
    async function loadCar() {
      if (!id) return;

      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        setError("This vehicle could not be found.");
        setLoading(false);
        setReviewsLoading(false);
        return;
      }

      setCar(data as Vehicle);

      const { data: userData } = await supabase.auth.getUser();
      setCurrentUserId(userData.user?.id || "");

      const { data: photoData } = await supabase
        .from("vehicle_photos")
        .select("*")
        .eq("vehicle_id", id);

      setPhotos((photoData || []) as VehiclePhoto[]);
      setLoading(false);

      const { data: reviewData, error: reviewError } = await supabase
        .from("reviews")
        .select("id, rating, review_text, created_at")
        .eq("service_type", "car_rental")
        .eq("service_id", String(id))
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

    loadCar();
  }, [id]);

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

    if (!car?.user_id) {
      setMessageError(
        "The car rental provider's account could not be identified. Please contact support."
      );
      return;
    }

    if (currentUserId === car.user_id) {
      setMessageError("You cannot message yourself about your own car.");
      return;
    }

    setSendingMessage(true);

    const conversationId = crypto.randomUUID();

    const { error: insertError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        receiver_id: car.user_id,
        service_type: "car_rental",
        service_id: String(car.id),
        message: text,
      });

    setSendingMessage(false);

    if (insertError) {
      console.error("Car message error:", insertError);
      setMessageError("Your message could not be sent. Please try again.");
      return;
    }

    setMessageText("");
    setMessageSuccess(true);
  }

  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (total, review) => total + review.rating,
          0
        ) / reviews.length
      : 0;

  if (loading) {
    return <main className="p-10 text-center">Loading vehicle...</main>;
  }

  if (error || !car) {
    return (
      <main className="min-h-screen p-10 text-center">
        <h1 className="text-2xl font-bold mb-4">
          Vehicle unavailable
        </h1>

        <p className="text-gray-600 mb-6">{error}</p>

        <button
          onClick={() => router.push("/cars")}
          className="bg-blue-700 text-white px-6 py-3 rounded-lg"
        >
          Back to cars
        </button>
      </main>
    );
  }

  const vehicleType = car.vehicle_type || car.type || "Vehicle";
  const fuel = car.fuel_type || "Not specified";
  const verified = isVerified(car);
  const country = getVehicleCountry(car);
  const currency = getVehicleCurrency(car);

  const location = [
    car.city,
    country,
  ]
    .filter(Boolean)
    .join(", ");

  const isOwnCar =
    Boolean(currentUserId) && currentUserId === car.user_id;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-5 py-5">
        <div className="max-w-6xl mx-auto flex justify-between">
          <a href="/" className="text-2xl font-bold text-blue-700">
            Rate-It
          </a>

          <a href="/cars" className="text-blue-700 font-semibold">
            All cars
          </a>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-5 py-10">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <h1 className="text-3xl font-bold">
            {car.make} {car.model}
          </h1>

          {verified && (
            <span
              className="inline-flex items-center gap-1 text-blue-600 text-sm font-semibold"
              title="Verified car rental provider"
              aria-label="Verified car rental provider"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold">
                ✓
              </span>
              Verified
            </span>
          )}
        </div>

        <p className="text-gray-600 mb-7">
          {location || car.pickup_location || "Location not specified"}
        </p>

        {photos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {photos.map((photo) => (
              <img
                key={photo.id}
                src={photo.image_url}
                alt={`${car.make} ${car.model}`}
                className="w-full h-72 object-cover rounded-xl"
              />
            ))}
          </div>
        ) : (
          <div className="bg-gray-200 rounded-xl h-64 flex items-center justify-center mb-8">
            <p className="text-gray-500">
              Vehicle photos not available
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <section className="md:col-span-2 bg-white border rounded-xl p-6">
            <h2 className="text-xl font-bold mb-5">
              Vehicle details
            </h2>

            <div className="grid grid-cols-2 gap-5 text-gray-700">
              <p>
                <strong>Year:</strong>{" "}
                {car.year || "Not specified"}
              </p>

              <p>
                <strong>Type:</strong> {vehicleType}
              </p>

              <p>
                <strong>Seats:</strong>{" "}
                {car.seats || "Not specified"}
              </p>

              <p>
                <strong>Transmission:</strong>{" "}
                {car.transmission || "Not specified"}
              </p>

              <p>
                <strong>Fuel:</strong> {fuel}
              </p>

              <p>
                <strong>Pickup:</strong>{" "}
                {car.pickup_location || "Contact provider"}
              </p>

              <p>
                <strong>Country:</strong>{" "}
                {country || "Not specified"}
              </p>
            </div>

            {car.features && (
              <div className="mt-7">
                <h3 className="font-bold mb-3">Features</h3>

                {Array.isArray(car.features) ? (
                  <ul className="list-disc pl-5 text-gray-600">
                    {car.features.map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-600">
                    {car.features}
                  </p>
                )}
              </div>
            )}
          </section>

          <aside className="bg-white border rounded-xl p-6 h-fit">
            <p className="text-gray-500 mb-2">
              Rental price
            </p>

            <p className="text-2xl font-bold text-blue-800 mb-1">
              {currency}{" "}
              {car.price_per_day?.toLocaleString() ||
                "Contact provider"}
            </p>

            <p className="text-sm text-gray-500 mb-6">
              Per day
            </p>

            <button
              onClick={() => router.push(`/cars/${car.id}/book`)}
              className="w-full bg-blue-700 text-white font-semibold rounded-lg py-3"
            >
              Book this car
            </button>

            <p className="text-xs text-gray-500 mt-4">
              Confirm rental details with the provider before travelling.
            </p>
          </aside>
        </div>

        <section className="mt-9 bg-white border rounded-xl p-6 sm:p-8">
          <h2 className="text-2xl font-bold mb-2">Message Provider</h2>

          <p className="text-gray-600 mb-5">
            Have a question about this car? Send the rental provider a message.
          </p>

          {isOwnCar ? (
            <p className="text-gray-600">
              This is your car listing.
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
                placeholder="Write your message to the car rental provider..."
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

        <section className="mt-9 bg-white border rounded-xl p-6 sm:p-8">
          <h2 className="text-2xl font-bold">
            Customer Reviews
          </h2>

          {reviewsLoading ? (
            <p className="mt-4 text-gray-600">
              Loading customer reviews...
            </p>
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
                      <span className="font-semibold">
                        Verified customer
                      </span>

                      <span className="text-sm text-gray-500">
                        {new Date(
                          review.created_at
                        ).toLocaleDateString()}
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