"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const destinations = [
  { name: "Addis Ababa", category: "Major Cities" },
  { name: "Dire Dawa", category: "Major Cities" },
  { name: "Harar", category: "Major Cities" },
  { name: "Bahir Dar", category: "Major Cities" },
  { name: "Gondar", category: "Major Cities" },
  { name: "Hawassa", category: "Major Cities" },
  { name: "Mekelle", category: "Major Cities" },
  { name: "Jimma", category: "Major Cities" },
  { name: "Adama", category: "Major Cities" },
  { name: "Dessie", category: "Major Cities" },

  { name: "Lalibela", category: "Historic & Cultural" },
  { name: "Axum", category: "Historic & Cultural" },
  { name: "Debre Markos", category: "Historic & Cultural" },
  { name: "Tigray Rock-Hewn Churches", category: "Historic & Cultural" },
  { name: "Fasil Ghebbi", category: "Historic & Cultural" },
  { name: "Konso Cultural Landscape", category: "Historic & Cultural" },
  { name: "Yeha", category: "Historic & Cultural" },
  { name: "Tiya", category: "Historic & Cultural" },
  { name: "Melka Kunture", category: "Historic & Cultural" },
  { name: "Sof Omar Caves", category: "Historic & Cultural" },

  { name: "Simien Mountains National Park", category: "Nature & Adventure" },
  { name: "Bale Mountains National Park", category: "Nature & Adventure" },
  { name: "Danakil Depression", category: "Nature & Adventure" },
  { name: "Erta Ale", category: "Nature & Adventure" },
  { name: "Blue Nile Falls", category: "Nature & Adventure" },
  { name: "Lake Tana", category: "Nature & Adventure" },
  { name: "Awash National Park", category: "Nature & Adventure" },
  { name: "Nechisar National Park", category: "Nature & Adventure" },
  { name: "Abijatta-Shalla Lakes National Park", category: "Nature & Adventure" },
  { name: "Omo Valley", category: "Nature & Adventure" },

  { name: "Arba Minch", category: "Other Destinations" },
  { name: "Jinka", category: "Other Destinations" },
  { name: "Turmi", category: "Other Destinations" },
  { name: "Konso", category: "Other Destinations" },
  { name: "Mago National Park", category: "Other Destinations" },
  { name: "Gambella", category: "Other Destinations" },
  { name: "Goba", category: "Other Destinations" },
  { name: "Ziway", category: "Other Destinations" },
  { name: "Langano", category: "Other Destinations" },
  { name: "Wondo Genet", category: "Other Destinations" },
  { name: "Debre Libanos", category: "Other Destinations" },
  { name: "Ankober", category: "Other Destinations" },
  { name: "Bishoftu", category: "Other Destinations" },
  { name: "Asella", category: "Other Destinations" },
  { name: "Shashamane", category: "Other Destinations" },
  { name: "Dilla", category: "Other Destinations" },
  { name: "Yirgalem", category: "Other Destinations" },
  { name: "Kafa Biosphere Reserve", category: "Other Destinations" },
  { name: "Chebera Churchura National Park", category: "Other Destinations" },
  { name: "Guassa Community Conservation Area", category: "Other Destinations" },
];

const categories = [
  "All Destinations",
  "Major Cities",
  "Historic & Cultural",
  "Nature & Adventure",
  "Other Destinations",
];

const services = [
  {
    name: "Hotels",
    description: "Find and compare hotels in Ethiopia.",
    path: "/hotels",
  },
  {
    name: "Homes & Properties",
    description: "Discover homes and properties for your stay.",
    path: "/properties",
  },
  {
    name: "Car Rentals",
    description: "Find rental cars for your journey.",
    path: "/cars",
  },
  {
    name: "Airport Transfers",
    description: "Arrange convenient airport transportation.",
    path: "/transfers",
  },
];

export default function EthiopiaPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("All Destinations");

  const filteredDestinations = useMemo(() => {
    return destinations.filter((destination) => {
      const matchesSearch = destination.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesCategory =
        selectedCategory === "All Destinations" ||
        destination.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  function exploreDestination(name: string) {
    router.push(
      `/hotels?country=Ethiopia&destination=${encodeURIComponent(name)}`
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-green-900 via-yellow-700 to-red-800 px-6 py-24 text-center text-white">
        <p className="mb-4 text-lg font-semibold">
          🇪🇹 WELCOME TO ETHIOPIA
        </p>

        <h1 className="mb-5 text-4xl font-bold md:text-6xl">
          Discover Ethiopia
        </h1>

        <p className="mx-auto max-w-2xl text-lg">
          Explore Ethiopia's remarkable cities, historic attractions,
          natural wonders and accommodation with Rate-It East Africa.
        </p>

        <button
          onClick={() => router.push("/hotels?country=Ethiopia")}
          className="mt-8 rounded-lg bg-white px-8 py-3 font-bold text-gray-900 hover:bg-gray-100"
        >
          Explore Hotels
        </button>

        <p className="mt-5 text-sm font-medium">
          50 destinations to discover
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="mb-8">
          <h2 className="mb-3 text-3xl font-bold text-gray-900">
            Explore Ethiopian Destinations
          </h2>

          <p className="text-gray-600">
            Discover 50 destinations across Ethiopia, from vibrant
            cities to historic landmarks and beautiful landscapes.
          </p>
        </div>

        <div className="mb-6">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search destinations..."
            className="w-full rounded-lg border border-gray-300 bg-white p-4 text-gray-900 outline-none focus:border-blue-500"
          />
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                selectedCategory === category
                  ? "bg-blue-600 text-white"
                  : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <p className="mb-5 text-sm text-gray-600">
          Showing {filteredDestinations.length} of 50 destinations
        </p>

        {filteredDestinations.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDestinations.map((destination, index) => (
              <article
                key={destination.name}
                className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-blue-600">
                  {destination.category}
                </p>

                <h3 className="mb-3 text-lg font-bold text-gray-900">
                  {index + 1}. {destination.name}
                </h3>

                <p className="mb-5 text-sm text-gray-600">
                  Discover accommodation and travel opportunities
                  around {destination.name}, Ethiopia.
                </p>

                <button
                  onClick={() => exploreDestination(destination.name)}
                  className="mt-auto rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700"
                >
                  Explore Destination
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h3 className="mb-2 text-xl font-bold text-gray-900">
              No destinations found
            </h3>
            <p className="text-gray-600">
              Try another destination name or category.
            </p>
          </div>
        )}
      </section>

      <section className="bg-white px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-3 text-3xl font-bold text-gray-900">
            Explore Services in Ethiopia
          </h2>

          <p className="mb-8 text-gray-600">
            Hotels. Homes. Cars. Transfers.
          </p>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <article
                key={service.name}
                className="rounded-xl border border-gray-200 p-6 shadow-sm"
              >
                <h3 className="mb-2 text-xl font-bold text-gray-900">
                  {service.name}
                </h3>

                <p className="mb-5 text-gray-600">
                  {service.description}
                </p>

                <button
                  onClick={() =>
                    router.push(`${service.path}?country=Ethiopia`)
                  }
                  className="font-semibold text-blue-600 hover:text-blue-800"
                >
                  Explore →
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-14 text-center">
        <h2 className="mb-4 text-3xl font-bold text-gray-900">
          Discover. Compare. Stay.
        </h2>

        <p className="mb-6 text-gray-600">
          Your journey across Ethiopia starts with Rate-It East Africa.
        </p>

        <button
          onClick={() => router.push("/")}
          className="rounded-lg bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Back to Home
        </button>
      </section>
    </main>
  );
}