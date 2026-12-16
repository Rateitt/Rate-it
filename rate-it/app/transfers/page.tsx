import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import MessageButton from "./messagebutton";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export const metadata = {
  title: "Airport Transfers in East Africa | Rate-It",
  description:
    "Find and compare airport transfers in Uganda, Kenya, Tanzania, Rwanda and Ethiopia. Discover airport pickups, private transfers and verified providers with Rate-It East Africa.",
  keywords: [
    "airport transfers in Uganda",
    "airport pickups in Uganda",
    "airport transfers in Kenya",
    "airport transfers in Tanzania",
    "airport transfers in Rwanda",
    "airport transfers in Ethiopia",
    "East Africa airport transfers",
    "private airport transfers",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "https://rate-it-three.vercel.app/transfers",
  },
  openGraph: {
    title: "Compare Airport Transfers Across East Africa | Rate-It",
    description:
      "Discover airport pickups and private transfer services across Uganda, Kenya, Tanzania, Rwanda and Ethiopia.",
    url: "https://rate-it-three.vercel.app/transfers",
    siteName: "Rate-It East Africa",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

type Transfer = {
  id: string;
  provider_id?: string | null;
  service_name?: string;
  vehicle_type?: string;
  airport_name?: string;
  pickup_location?: string;
  dropoff_location?: string;
  country?: string;
  price?: number;
  currency?: string;
  max_passengers?: number;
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
};

type Review = {
  id: string;
  service_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
};

type PageProps = {
  searchParams: Promise<{
    destination?: string;
  }>;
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

export default async function TransfersPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const search = params.destination?.trim() || "";

  const { data, error } = await supabase
    .from("transfer_services")
    .select("*")
    .limit(100);

  const services = (data || []) as Transfer[];
  const serviceIds = services.map((service) => String(service.id));

  let reviews: Review[] = [];

  if (serviceIds.length > 0) {
    const { data: reviewData, error: reviewError } = await supabase
      .from("reviews")
      .select("id, service_id, rating, review_text, created_at")
      .eq("service_type", "airport_transfer")
      .eq("status", "approved")
      .in("service_id", serviceIds)
      .order("created_at", { ascending: false });

    if (!reviewError) {
      reviews = (reviewData || []) as Review[];
    }
  }

  const filteredServices = services
    .filter((service) => {
      const details = [
        service.service_name,
        service.vehicle_type,
        service.airport_name,
        service.pickup_location,
        service.dropoff_location,
        service.country,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return details.includes(search.toLowerCase());
    })
    .sort(
      (a, b) =>
        Number(isPremiumActive(b)) -
        Number(isPremiumActive(a))
    );

  function getServiceReviews(serviceId: string) {
    return reviews.filter(
      (review) => String(review.service_id) === String(serviceId)
    );
  }

  function getAverageRating(serviceReviews: Review[]) {
    if (serviceReviews.length === 0) return 0;

    const total = serviceReviews.reduce(
      (sum, review) => sum + Number(review.rating || 0),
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
          Find reliable airport pickups and private transfers across
          Uganda, Kenya, Tanzania, Rwanda and Ethiopia.
        </p>

        <form
          action="/transfers"
          method="GET"
          className="max-w-2xl mx-auto"
        >
          <input
            name="destination"
            defaultValue={search}
            placeholder="Search airport, destination or vehicle"
            className="w-full p-4 rounded-xl text-gray-900"
          />

          <button
            type="submit"
            className="mt-3 bg-blue-600 hover:bg-blue-700 rounded-xl px-8 py-3 font-semibold"
          >
            Search transfers
          </button>
        </form>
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

        {error && (
          <p className="text-red-600">
            Unable to load airport transfer services.
          </p>
        )}

        {!error && filteredServices.length === 0 && (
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

        {!error && filteredServices.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => {
              const premium = isPremiumActive(service);
              const verified = isVerified(service);
              const serviceReviews = getServiceReviews(service.id);
              const averageRating = getAverageRating(serviceReviews);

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
                        {service.service_name ||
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
                                : "reviews"}
                              )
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
                                    {"★".repeat(
                                      Math.max(
                                        0,
                                        Math.min(5, Math.round(review.rating))
                                      )
                                    )}
                                    {"☆".repeat(
                                      5 -
                                        Math.max(
                                          0,
                                          Math.min(5, Math.round(review.rating))
                                        )
                                    )}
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
                      {service.airport_name ||
                        service.pickup_location ||
                        "Pickup location available on request"}
                    </p>

                    {service.pickup_location && service.airport_name && (
                      <p className="text-gray-500 text-sm mt-2">
                        Pickup: {service.pickup_location}
                      </p>
                    )}

                    <p className="text-gray-500 text-sm mt-2">
                      Destination:{" "}
                      {service.dropoff_location || "Contact provider"}
                    </p>

                    {service.country && (
                      <p className="text-gray-500 text-sm mt-2">
                        {service.country}
                      </p>
                    )}

                    {service.max_passengers && (
                      <p className="text-sm text-gray-600 mt-2">
                        {service.max_passengers} passengers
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
                          {typeof service.price === "number"
                            ? service.price.toLocaleString()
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

                    <MessageButton
                      transferId={String(service.id)}
                      providerId={service.provider_id || undefined}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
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