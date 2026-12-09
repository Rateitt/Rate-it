"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Vehicle = {
  id: string | number;
  make?: string;
  model?: string;
  year?: number;
  type?: string;
  city?: string;
  country?: string;
  pickup_location?: string;
  price_per_day?: number;
  currency?: string;
  seats?: number;
  transmission?: string;
  fuel?: string;
  features?: string[];
  status?: string;
  verification_status?: string;
  [key: string]: unknown;
};

type CarReview = {
  id: string;
  service_id: string;
  rating: number;
};

function getText(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function isVerified(car: Vehicle): boolean {
  return getText(car.verification_status) === "approved";
}

function isPremiumActive(car: Vehicle): boolean {
  const premiumStatus =
    getText(car.premium_status) ||
    getText(car.subscription_status);

  const isPremium =
    car.is_premium === true ||
    car.premium === true ||
    premiumStatus === "active" ||
    premiumStatus === "premium" ||
    premiumStatus === "approved";

  if (!isPremium) return false;

  const expiry =
    car.premium_expires_at ||
    car.subscription_expires_at ||
    car.featured_until;

  if (expiry) {
    const expiryTime = Date.parse(String(expiry));

    if (Number.isNaN(expiryTime) || expiryTime <= Date.now()) {
      return false;
    }
  }

  return true;
}

export default function CarsPage() {
  const [cars, setCars] = useState<Vehicle[]>([]);
  const [reviews, setReviews] = useState<CarReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCars() {
      try {
        const [vehicleResult, reviewResult] = await Promise.all([
          supabase
            .from("vehicles")
            .select("*")
            .limit(100),
          supabase
            .from("reviews")
            .select("id, service_id, rating")
            .eq("service_type", "car_rental")
            .eq("status", "approved"),
        ]);

        if (vehicleResult.error) throw vehicleResult.error;

        if (reviewResult.error) {
          console.error("Car reviews loading error:", reviewResult.error);
        }

        setCars((vehicleResult.data || []) as Vehicle[]);
        setReviews((reviewResult.data || []) as CarReview[]);
      } catch (err) {
        console.error("Vehicle loading error:", err);
        setError("Unable to load vehicles. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadCars();
  }, []);

  const filteredCars = cars
    .filter((car) => {
      const text = [
        car.make,
        car.model,
        car.type,
        car.city,
        car.country,
        car.pickup_location,
      ]
        .join(" ")
        .toLowerCase();

      return text.includes(search.toLowerCase());
    })
    .sort((a, b) => {
      return Number(isPremiumActive(b)) - Number(isPremiumActive(a));
    });

  function getCarReviews(carId: string | number) {
    return reviews.filter(
      (review) => String(review.service_id) === String(carId)
    );
  }

  function getAverageRating(carId: string | number): string {
    const carReviews = getCarReviews(carId);

    if (carReviews.length === 0) return "0.0";

    const average =
      carReviews.reduce(
        (total, review) => total + Number(review.rating || 0),
        0
      ) / carReviews.length;

    return average.toFixed(1);
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-5 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <a href="/" className="text-2xl font-bold text-blue-700">
            Rate-It
          </a>

          <nav className="flex flex-wrap gap-4 text-sm">
            <a href="/hotels">Hotels</a>
            <a href="/properties">Properties</a>
            <a href="/cars">Cars</a>
            <a href="/transfers">Transfers</a>
          </nav>
        </div>
      </header>

      <section className="bg-blue-950 text-white px-5 py-16 text-center">
        <p className="text-blue-300 font-semibold mb-3">
          RATE-IT CAR RENTALS
        </p>

        <h1 className="text-4xl md:text-5xl font-bold mb-5">
          Find the right car for your journey
        </h1>

        <p className="text-blue-100 mb-8">
          Compare vehicles, prices and rental options.
        </p>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search city, car model or vehicle type"
          className="w-full max-w-2xl p-4 rounded-xl text-gray-900"
        />
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <h2 className="text-2xl font-bold mb-7">
          Available rental vehicles
        </h2>

        {loading && <p>Loading vehicles...</p>}

        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && filteredCars.length === 0 && (
          <div className="bg-white rounded-xl p-10 text-center border">
            <h3 className="text-xl font-bold mb-2">
              No vehicles available yet
            </h3>

            <p className="text-gray-500">
              Check back soon for rental vehicles.
            </p>
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCars.map((car) => {
              const premium = isPremiumActive(car);
              const verified = isVerified(car);
              const carReviews = getCarReviews(car.id);
              const averageRating = getAverageRating(car.id);

              return (
                <article
                  key={car.id}
                  className={`bg-white rounded-xl overflow-hidden shadow-sm border-2 ${
                    premium
                      ? "border-yellow-400"
                      : "border-gray-200"
                  }`}
                >
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-500">
                      Vehicle photo
                    </span>
                  </div>

                  <div className="p-5">
                    {premium && (
                      <span className="inline-block mb-3 rounded-full bg-yellow-400 px-4 py-1 text-xs font-extrabold text-yellow-950">
                        ★ PREMIUM
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-xl">
                        {car.make} {car.model}
                      </h3>

                      {verified && (
                        <span
                          className="inline-flex items-center gap-1 text-blue-600 text-xs font-semibold"
                          title="Verified car rental provider"
                          aria-label="Verified car rental provider"
                        >
                          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                            ✓
                          </span>
                          Verified
                        </span>
                      )}
                    </div>

                    <p className="text-gray-500 mt-2">
                      {car.year || "Year not specified"} ·{" "}
                      {car.type || "Vehicle"}
                    </p>

                    <p className="text-gray-500 text-sm mt-2">
                      {car.city}, {car.country}
                    </p>

                    <div className="mt-3 mb-4">
                      {carReviews.length > 0 ? (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-yellow-500 tracking-wide">
                            {"★".repeat(Math.round(Number(averageRating)))}
                            {"☆".repeat(5 - Math.round(Number(averageRating)))}
                          </span>

                          <span className="font-semibold text-gray-800">
                            {averageRating}/5
                          </span>

                          <span className="text-gray-500">
                            ({carReviews.length}{" "}
                            {carReviews.length === 1 ? "review" : "reviews"})
                          </span>
                        </div>
                      ) : (
                        <p className="text-gray-400 text-sm">
                          No customer reviews yet
                        </p>
                      )}
                    </div>

                    <div className="mt-4 text-sm text-gray-600 space-y-1">
                      {car.seats && <p>{car.seats} seats</p>}
                      {car.transmission && <p>{car.transmission}</p>}
                      {car.fuel && <p>{car.fuel}</p>}
                    </div>

                    {Array.isArray(car.features) &&
                      car.features.length > 0 && (
                        <p className="mt-3 text-sm text-gray-600">
                          {car.features.join(" · ")}
                        </p>
                      )}

                    <div className="mt-5 flex justify-between items-center gap-3">
                      <div>
                        <p className="text-blue-800 font-bold">
                          {car.currency || "UGX"}{" "}
                          {typeof car.price_per_day === "number"
                            ? car.price_per_day.toLocaleString()
                            : "Contact"}
                        </p>

                        <p className="text-xs text-gray-500">
                          Per day
                        </p>
                      </div>

                      <a
                        href={`/cars/${car.id}`}
                        className="bg-blue-700 text-white rounded-lg px-5 py-3 font-semibold"
                      >
                        View car
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}