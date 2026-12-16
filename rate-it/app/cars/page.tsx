import { createClient } from "@supabase/supabase-js";
import SaveButton from "./savebutton";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const COUNTRIES = [
  "Uganda",
  "Kenya",
  "Tanzania",
  "Rwanda",
  "Ethiopia",
];

export const metadata = {
  title: "Car Rentals in Uganda, Kenya, Tanzania, Rwanda & Ethiopia | Rate-It",
  description:
    "Find and compare rental cars across Uganda, Kenya, Tanzania, Rwanda and Ethiopia. Discover verified car rental providers, compare prices and find the right vehicle for your journey with Rate-It East Africa.",
  keywords: [
    "car rentals in Uganda",
    "car hire in Uganda",
    "car rentals in Kenya",
    "car hire in Kenya",
    "car rentals in Tanzania",
    "car rentals in Rwanda",
    "car rentals in Ethiopia",
    "East Africa car rentals",
    "vehicle rentals",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "https://rate-it-three.vercel.app/cars",
  },
  openGraph: {
    title: "Compare Car Rentals Across East Africa | Rate-It",
    description:
      "Discover and compare rental cars, prices and verified car rental providers across East Africa.",
    url: "https://rate-it-three.vercel.app/cars",
    siteName: "Rate-It East Africa",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

type Vehicle = {
  id: string;
  make?: string;
  model?: string;
  year?: number;
  vehicle_type?: string;
  city?: string;
  country?: string;
  pickup_location?: string;
  price_per_day?: number;
  currency?: string;
  seats?: number;
  transmission?: string;
  fuel_type?: string;
  features?: string[] | Record<string, unknown>;
  verification_status?: string;
  is_premium?: boolean;
  premium?: boolean;
  premium_status?: string;
  subscription_status?: string;
  premium_expires_at?: string;
  subscription_expires_at?: string;
  featured_until?: string;
  [key: string]: unknown;
};

type CarReview = {
  id: string;
  service_id: string;
  rating: number;
};

type PageProps = {
  searchParams: Promise<{
    country?: string;
    destination?: string;
  }>;
};

function getText(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function getCarCountry(car: Vehicle): string {
  if (car.country?.trim()) return car.country.trim();

  const location = [car.city, car.pickup_location]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    COUNTRIES.find((country) =>
      location.includes(country.toLowerCase())
    ) || ""
  );
}

function getCarCurrency(car: Vehicle): string {
  if (car.currency?.trim()) return car.currency.trim();

  switch (getCarCountry(car).toLowerCase()) {
    case "ethiopia":
      return "ETB";
    case "kenya":
      return "KES";
    case "tanzania":
      return "TZS";
    case "rwanda":
      return "RWF";
    default:
      return "UGX";
  }
}

function isVerified(car: Vehicle): boolean {
  return getText(car.verification_status) === "approved";
}

function isPremiumActive(car: Vehicle): boolean {
  const status =
    getText(car.premium_status) ||
    getText(car.subscription_status);

  const premium =
    car.is_premium === true ||
    car.premium === true ||
    status === "active" ||
    status === "premium" ||
    status === "approved";

  if (!premium) return false;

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

export default async function CarsPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const requestedCountry = COUNTRIES.find(
    (country) =>
      country.toLowerCase() ===
      (params.country || "").toLowerCase()
  );

  const selectedCountry = requestedCountry || "All countries";
  const search = params.destination?.trim() || "";

  const [vehicleResult, reviewResult] = await Promise.all([
    supabase.from("vehicles").select("*").limit(100),

    supabase
      .from("reviews")
      .select("id, service_id, rating")
      .eq("service_type", "car_rental")
      .eq("status", "approved"),
  ]);

  const cars = (vehicleResult.data || []) as Vehicle[];
  const reviews = (reviewResult.data || []) as CarReview[];

  const filteredCars = cars
    .filter((car) => {
      const text = [
        car.make,
        car.model,
        car.vehicle_type,
        car.city,
        car.country,
        car.pickup_location,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = text.includes(search.toLowerCase());

      const matchesCountry =
        selectedCountry === "All countries" ||
        getCarCountry(car).toLowerCase() ===
          selectedCountry.toLowerCase();

      return matchesSearch && matchesCountry;
    })
    .sort(
      (a, b) =>
        Number(isPremiumActive(b)) -
        Number(isPremiumActive(a))
    );

  function getCarReviews(carId: string) {
    return reviews.filter(
      (review) => String(review.service_id) === String(carId)
    );
  }

  function getAverageRating(carId: string): string {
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
          Compare rental cars, prices and verified providers across
          Uganda, Kenya, Tanzania, Rwanda and Ethiopia.
        </p>

        <form
          action="/cars"
          method="GET"
          className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          <select
            name="country"
            defaultValue={selectedCountry}
            className="w-full p-4 rounded-xl text-gray-900"
          >
            <option value="All countries">All countries</option>
            {COUNTRIES.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>

          <input
            name="destination"
            defaultValue={search}
            placeholder="Search city, car model or vehicle type"
            className="w-full p-4 rounded-xl text-gray-900"
          />

          <button
            type="submit"
            className="md:col-span-2 bg-blue-600 hover:bg-blue-700 rounded-xl p-3 font-semibold"
          >
            Search rental cars
          </button>
        </form>
      </section>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <h2 className="text-2xl font-bold mb-2">
          Available rental vehicles
        </h2>

        <p className="text-gray-500 mb-7">
          {selectedCountry === "All countries"
            ? "Browse rental vehicles across all available countries."
            : `Showing rental vehicles in ${selectedCountry}.`}
        </p>

        {vehicleResult.error && (
          <p className="text-red-600">
            Unable to load vehicles. Please try again.
          </p>
        )}

        {!vehicleResult.error && filteredCars.length === 0 && (
          <div className="bg-white rounded-xl p-10 text-center border">
            <h3 className="text-xl font-bold mb-2">
              No vehicles available yet
            </h3>
            <p className="text-gray-500">
              Check back soon for rental vehicles.
            </p>
          </div>
        )}

        {!vehicleResult.error && filteredCars.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCars.map((car) => {
              const premium = isPremiumActive(car);
              const verified = isVerified(car);
              const carReviews = getCarReviews(car.id);
              const averageRating = getAverageRating(car.id);
              const country = getCarCountry(car);

              return (
                <article
                  key={car.id}
                  className={`bg-white rounded-xl overflow-hidden shadow-sm border-2 ${
                    premium ? "border-yellow-400" : "border-gray-200"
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
                      {car.vehicle_type || "Vehicle"}
                    </p>

                    <p className="text-gray-500 text-sm mt-2">
                      {[car.city, country].filter(Boolean).join(", ")}
                    </p>

                    <div className="mt-3 mb-4">
                      {carReviews.length > 0 ? (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-yellow-500 tracking-wide">
                            {"★".repeat(
                              Math.round(Number(averageRating))
                            )}
                            {"☆".repeat(
                              5 - Math.round(Number(averageRating))
                            )}
                          </span>

                          <span className="font-semibold text-gray-800">
                            {averageRating}/5
                          </span>

                          <span className="text-gray-500">
                            ({carReviews.length}{" "}
                            {carReviews.length === 1
                              ? "review"
                              : "reviews"})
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
                      {car.fuel_type && <p>{car.fuel_type}</p>}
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
                          {getCarCurrency(car)}{" "}
                          {typeof car.price_per_day === "number"
                            ? car.price_per_day.toLocaleString()
                            : "Contact"}
                        </p>

                        <p className="text-xs text-gray-500">
                          Per day
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <SaveButton carId={String(car.id)} />

                        <a
                          href={`/cars/${car.id}`}
                          className="bg-blue-700 text-white rounded-lg px-5 py-3 font-semibold"
                        >
                          View car
                        </a>
                      </div>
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