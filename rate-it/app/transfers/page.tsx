"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Transfer = {
  id: string | number;
  provider_id?: string;
  name?: string;
  service_name?: string;
  vehicle_type?: string;
  airport?: string;
  airport_name?: string;
  pickup_location?: string;
  destination?: string;
  dropoff_location?: string;
  city?: string;
  country?: string;
  price?: number;
  price_per_trip?: number;
  currency?: string;
  seats?: number;
  max_passenger?: number;
  description?: string;
  status?: string;
  verification_status?: string;
  premium_status?: unknown;
  subscription_status?: unknown;
  is_premium?: boolean;
  premium?: boolean;
  premium_expires_at?: unknown;
  subscription_expires_at?: unknown;
  featured_until?: unknown;
  [key: string]: unknown;
};

type Review = {
  id: string;
  service_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
};

function getText(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function isVerified(service: Transfer): boolean {
  return getText(service.verification_status) === "approved";
}

function isPremiumActive(service: Transfer): boolean {
  const premiumStatus =
    getText(service.premium_status) ||
    getText(service.subscription_status);

  const isPremium =
    service.is_premium === true ||
    service.premium === true ||
    premiumStatus === "active" ||
    premiumStatus === "premium" ||
    premiumStatus === "approved";

  if (!isPremium) return false;

  const expiry =
    service.premium_expires_at ||
    service.subscription_expires_at ||
    service.featured_until;

  if (expiry) {
    const expiryTime = Date.parse(String(expiry));

    if (Number.isNaN(expiryTime) || expiryTime <= Date.now()) {
      return false;
    }
  }

  return true;
}

export default function TransfersPage() {
  const [services, setServices] = useState<Transfer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTransfers() {
      try {
        const { data, error } = await supabase
          .from("transfer_services")
          .select("*")
          .limit(100);

        if (error) throw error;

        const transferServices = (data || []) as Transfer[];
        setServices(transferServices);

        const serviceIds = transferServices.map((service) =>
          String(service.id)
        );

        if (serviceIds.length > 0) {
          const { data: reviewData, error: reviewError } = await supabase
            .from("reviews")
            .select("id, service_id, rating, review_text, created_at")
            .eq("service_type", "airport_transfer")
            .eq("status", "approved")
            .in("service_id", serviceIds)
            .order("created_at", { ascending: false });

          if (reviewError) {
            console.error("Unable to load transfer reviews:", reviewError);
          } else {
            setReviews((reviewData || []) as Review[]);
          }
        }
      } catch (err) {
        console.error("Unable to load airport transfers:", err);
        setError("Unable to load airport transfer services.");
      } finally {
        setLoading(false);
      }
    }

    loadTransfers();
  }, []);

  const filteredServices = services
    .filter((service) => {
      const details = [
        service.name,
        service.service_name,
        service.vehicle_type,
        service.airport,
        service.airport_name,
        service.pickup_location,
        service.destination,
        service.dropoff_location,
        service.city,
        service.country,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return details.includes(search.toLowerCase());
    })
    .sort(
      (a, b) =>
        Number(isPremiumActive(b)) - Number(isPremiumActive(a))
    );

  function getServiceReviews(serviceId: string | number) {
    return reviews.filter(
      (review) => review.service_id === String(serviceId)
    );
  }

  function getAverageRating(serviceReviews: Review[]) {
    if (serviceReviews.length === 0) return 0;

    const total = serviceReviews.reduce(
      (sum, review) => sum + review.rating,
      0
    );

    return total / serviceReviews.length;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-5 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <Link href="/" className="text-2xl font-bold text-blue-700">
            Rate-It
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/hotels">Hotels</Link>
            <Link href="/properties">Properties</Link>
            <Link href="/cars">Cars</Link>
            <Link href="/transfers">Transfers</Link>
            <Link
              href="/providers/dashboard/login"
              className="font-semibold text-blue-700"
            >
              Provider Login
            </Link>
          </nav>
        </div>
      </header>

      <section className="bg-blue-950 text-white px-5 py-16 text-center">
        <p className="text-blue-300 font-semibold mb-3">
          RATE-IT AIRPORT TRANSFERS
        </p>

        <h1 className="text-4xl md:text-5xl font-bold mb-5">
          Your journey starts here
        </h1>

        <p className="text-blue-100 mb-8">
          Find reliable airport pickups and private transfers.
        </p>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search airport, destination or vehicle"
          className="w-full max-w-2xl p-4 rounded-xl text-gray-900"
        />
      </section>

      <section className="max-w-7xl mx-auto px-5 pt-10">
        <div className="rounded-2xl bg-white border border-blue-100 shadow-sm p-7 md:p-10 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
            Are you an Airport Transfer Provider?
          </h2>

          <p className="text-gray-600 max-w-2xl mx-auto mb-6">
            Join Rate-It and showcase your airport pickup and transfer
            services to customers across East Africa. Register your
            business and manage your services and bookings through
            your provider dashboard.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/providers/dashboard/signup"
              className="rounded-lg bg-blue-700 px-7 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Register as a Provider
            </Link>

            <Link
              href="/providers/dashboard/login"
              className="rounded-lg border border-blue-700 px-7 py-3 font-semibold text-blue-700 hover:bg-blue-50"
            >
              Provider Login
            </Link>
          </div>

          <p className="text-sm text-green-700 font-medium mt-5">
            Register your provider business for FREE.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <h2 className="text-2xl font-bold mb-7">
          Airport transfer services
        </h2>

        {loading && <p>Loading transfer services...</p>}

        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && filteredServices.length === 0 && (
          <div className="bg-white rounded-xl p-10 text-center border">
            <h3 className="text-xl font-bold mb-2">
              No transfer services available yet
            </h3>

            <p className="text-gray-500">
              New airport transfer providers will appear here.
            </p>

            <Link
              href="/providers/dashboard/signup"
              className="inline-block mt-5 bg-blue-700 text-white rounded-lg px-6 py-3 font-semibold"
            >
              Register your transfer service
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => {
            const premium = isPremiumActive(service);
            const verified = isVerified(service);
            const serviceReviews = getServiceReviews(service.id);
            const averageRating = getAverageRating(serviceReviews);

            const airportName =
              service.airport_name || service.airport;

            const dropoffLocation =
              service.dropoff_location || service.destination;

            const passengerCapacity =
              service.max_passenger || service.seats;

            return (
              <article
                key={service.id}
                className={`bg-white rounded-xl overflow-hidden shadow-sm border-2 ${
                  premium ? "border-yellow-400" : "border-gray-200"
                }`}
              >
                <div className="h-44 bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-500">
                    Transfer vehicle
                  </span>
                </div>

                <div className="p-5">
                  {premium && (
                    <span className="inline-block mb-3 rounded-full bg-yellow-400 px-4 py-1 text-xs font-extrabold text-yellow-950">
                      ★ PREMIUM
                    </span>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold">
                      {service.name ||
                        service.service_name ||
                        service.vehicle_type ||
                        "Airport transfer"}
                    </h3>

                    {verified && (
                      <span
                        className="inline-flex items-center gap-1 text-blue-600 text-xs font-semibold"
                        title="Verified airport transfer provider"
                        aria-label="Verified airport transfer provider"
                      >
                        <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                          ✓
                        </span>
                        Verified
                      </span>
                    )}
                  </div>

                  <div className="mt-3">
                    {serviceReviews.length > 0 ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-yellow-500 text-lg tracking-wide">
                            {"★".repeat(Math.round(averageRating))}
                            {"☆".repeat(5 - Math.round(averageRating))}
                          </span>

                          <span className="font-semibold text-gray-800">
                            {averageRating.toFixed(1)}/5
                          </span>

                          <span className="text-sm text-gray-500">
                            ({serviceReviews.length}{" "}
                            {serviceReviews.length === 1
                              ? "review"
                              : "reviews"})
                          </span>
                        </div>

                        <div className="mt-3 space-y-3">
                          {serviceReviews.slice(0, 3).map((review) => (
                            <div
                              key={review.id}
                              className="rounded-lg bg-gray-50 border p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-yellow-500">
                                  {"★".repeat(review.rating)}
                                  {"☆".repeat(5 - review.rating)}
                                </span>

                                <span className="text-xs text-gray-400">
                                  {new Date(
                                    review.created_at
                                  ).toLocaleDateString()}
                                </span>
                              </div>

                              <p className="text-xs font-semibold text-green-700 mt-1">
                                Verified customer
                              </p>

                              {review.review_text && (
                                <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
                                  {review.review_text}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">
                        No customer reviews yet
                      </p>
                    )}
                  </div>

                  <p className="text-gray-500 mt-3">
                    {airportName ||
                      service.pickup_location ||
                      "Pickup location available on request"}
                  </p>

                  {service.pickup_location && airportName && (
                    <p className="text-gray-500 text-sm mt-2">
                      Pickup: {service.pickup_location}
                    </p>
                  )}

                  <p className="text-gray-500 text-sm mt-2">
                    Destination: {dropoffLocation || "Contact provider"}
                  </p>

                  {(service.city || service.country) && (
                    <p className="text-gray-500 text-sm mt-2">
                      {[service.city, service.country]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  )}

                  {passengerCapacity && (
                    <p className="text-sm text-gray-600 mt-2">
                      {passengerCapacity} passengers
                    </p>
                  )}

                  {service.vehicle_type && (
                    <p className="text-sm text-gray-600 mt-2">
                      Vehicle: {service.vehicle_type}
                    </p>
                  )}

                  {service.description && (
                    <p className="text-gray-600 text-sm mt-3">
                      {service.description}
                    </p>
                  )}

                  <div className="flex flex-wrap justify-between items-center gap-3 mt-5">
                    <div>
                      <p className="text-blue-800 font-bold">
                        {service.currency || "UGX"}{" "}
                        {typeof (service.price ?? service.price_per_trip) === "number"
                          ? (service.price ?? service.price_per_trip)!.toLocaleString()
                          : "Contact"}
                      </p>

                      <p className="text-xs text-gray-500">
                        Per trip
                      </p>
                    </div>

                    <Link
                      href={`/transfers/book?service=${encodeURIComponent(
                        String(service.id)
                      )}`}
                      className="bg-blue-700 text-white rounded-lg px-5 py-3 font-semibold"
                    >
                      Book transfer
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="bg-blue-950 text-white px-5 py-8 mt-12">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <p>
            © {new Date().getFullYear()} Rate-It. Discover. Compare. Stay.
          </p>

          <div className="flex flex-wrap gap-5 text-sm">
            <Link href="/contact">Contact</Link>
            <Link href="/providers/dashboard/signup">
              Provider Registration
            </Link>
            <Link href="/providers/dashboard/login">
              Provider Login
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}