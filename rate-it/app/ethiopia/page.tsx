"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
    description: "Find and compare hotels across Ethiopia.",
    path: "/hotels?country=Ethiopia",
  },
  {
    name: "Homes & Properties",
    description: "Discover homes, apartments and properties for your stay.",
    path: "/properties?country=Ethiopia",
  },
  {
    name: "Car Rentals",
    description: "Find rental cars for your journey across Ethiopia.",
    path: "/cars?country=Ethiopia",
  },
  {
    name: "Airport Transfers",
    description: "Arrange convenient airport pickups and transfers.",
    path: "/transfers?country=Ethiopia",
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
      {/* Ethiopia Hero */}
      <section className="bg-blue-950 px-6 py-20 text-center text-white md:py-24">
        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Rate-It East Africa | Ethiopia
        </p>

        <h1 className="mb-5 text-4xl font-bold md:text-6xl">
          Discover Ethiopia
        </h1>

        <p className="mx-auto max-w-2xl text-lg leading-relaxed text-blue-100">
          Discover, compare and explore hotels, homes, car rentals
          and airport transfers across Ethiopia's remarkable cities,
          historic attractions and beautiful destinations.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/hotels?country=Ethiopia"
            className="rounded-lg bg-white px-7 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
          >
            Explore Hotels
          </Link>

          <Link
            href="/properties?country=Ethiopia"
            className="rounded-lg border border-blue-200 px-7 py-3 font-semibold text-white transition hover:bg-blue-900"
          >
            Explore Properties
          </Link>
        </div>

        <p className="mt-6 text-sm font-medium text-blue-200">
          50 destinations to discover
        </p>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-6 py-14">
        <h2 className="mb-3 text-3xl font-bold text-gray-900">
          Explore Services in Ethiopia
        </h2>

        <p className="mb-8 text-gray-600">
          Hotels. Homes. Cars. Transfers. Find what you need for your
          journey across Ethiopia.
        </p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <Link
              key={service.name}
              href={service.path}
              className="group flex flex-col rounded-xl border border-blue-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-400 hover:shadow-md"
            >
              <h3 className="mb-2 text-xl font-bold text-blue-950">
                {service.name}
              </h3>

              <p className="mb-5 flex-1 text-gray-600">
                {service.description}
              </p>

              <span className="font-semibold text-blue-700 group-hover:text-blue-900">
                Explore →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Destinations */}
      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="mb-8">
          <h2 className="mb-3 text-3xl font-bold text-gray-900">
            Explore Ethiopia Destinations
          </h2>

          <p className="text-gray-600">
            Discover 50 destinations across Ethiopia, from vibrant
            cities to historic landmarks and beautiful landscapes.
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search Ethiopian destinations..."
            className="w-full rounded-lg border border-gray-300 bg-white p-4 text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Category Filters */}
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                selectedCategory === category
                  ? "bg-blue-700 text-white shadow-sm"
                  : "border border-blue-100 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <p className="mb-5 text-sm text-gray-600">
          Showing {filteredDestinations.length} of {destinations.length} destinations
        </p>

        {filteredDestinations.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDestinations.map((destination) => (
              <button
                key={destination.name}
                type="button"
                onClick={() => exploreDestination(destination.name)}
                className="group flex min-h-52 flex-col rounded-xl border border-blue-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-400 hover:shadow-md"
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-blue-700">
                  {destination.category}
                </p>

                <h3 className="mb-3 text-lg font-bold text-gray-900 transition group-hover:text-blue-800">
                  {destination.name}
                </h3>

                <p className="mb-5 flex-1 text-sm leading-relaxed text-gray-600">
                  Discover accommodation and travel opportunities around{" "}
                  {destination.name}, Ethiopia.
                </p>

                <span className="font-semibold text-blue-700 group-hover:text-blue-900">
                  Explore Destination →
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-blue-100 bg-white p-10 text-center shadow-sm">
            <h3 className="mb-2 text-xl font-bold text-gray-900">
              No destinations found
            </h3>

            <p className="text-gray-600">
              Try another destination name or category.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setSelectedCategory("All Destinations");
              }}
              className="mt-5 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-800"
            >
              Show All Destinations
            </button>
          </div>
        )}
      </section>

      {/* Closing Section */}
      <section className="bg-blue-950 px-6 py-16 text-center text-white">
        <h2 className="mb-4 text-3xl font-bold">
          Discover. Compare. Stay.
        </h2>

        <p className="mx-auto mb-7 max-w-xl text-blue-100">
          Your journey across Ethiopia starts with Rate-It East Africa.
        </p>

        <Link
          href="/"
          className="inline-block rounded-lg bg-white px-8 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
        >
          Back to Home
        </Link>
      </section>
    </main>
  );
}