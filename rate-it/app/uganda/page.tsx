"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const destinations = [
  { name: "Kampala", category: "Major Cities" },
  { name: "Entebbe", category: "Major Cities" },
  { name: "Jinja", category: "Major Cities" },
  { name: "Mbarara", category: "Major Cities" },
  { name: "Fort Portal", category: "Major Cities" },
  { name: "Gulu", category: "Major Cities" },
  { name: "Mbale", category: "Major Cities" },
  { name: "Kabale", category: "Major Cities" },
  { name: "Masaka", category: "Major Cities" },
  { name: "Arua", category: "Major Cities" },

  { name: "Kidepo Valley National Park", category: "Nature & Adventure" },
  { name: "Bwindi Impenetrable Forest", category: "Nature & Adventure" },
  { name: "Queen Elizabeth National Park", category: "Nature & Adventure" },
  { name: "Murchison Falls National Park", category: "Nature & Adventure" },
  { name: "Lake Mburo National Park", category: "Nature & Adventure" },
  { name: "Kibale Forest National Park", category: "Nature & Adventure" },
  { name: "Mgahinga Gorilla National Park", category: "Nature & Adventure" },
  { name: "Rwenzori Mountains National Park", category: "Nature & Adventure" },
  { name: "Semuliki National Park", category: "Nature & Adventure" },
  { name: "Mount Elgon National Park", category: "Nature & Adventure" },

  { name: "Sipi Falls", category: "Nature & Adventure" },
  { name: "Lake Bunyonyi", category: "Nature & Adventure" },
  { name: "Lake Mutanda", category: "Nature & Adventure" },
  { name: "Lake Victoria", category: "Nature & Adventure" },
  { name: "Ssese Islands", category: "Nature & Adventure" },
  { name: "Ziwa Rhino Sanctuary", category: "Nature & Adventure" },
  { name: "Mabamba Swamp", category: "Nature & Adventure" },
  { name: "Pian Upe Wildlife Reserve", category: "Nature & Adventure" },

  { name: "Kisoro", category: "Other Destinations" },
  { name: "Rukungiri", category: "Other Destinations" },
  { name: "Bushenyi", category: "Other Destinations" },
  { name: "Hoima", category: "Other Destinations" },
  { name: "Soroti", category: "Other Destinations" },
  { name: "Lira", category: "Other Destinations" },
  { name: "Tororo", category: "Other Destinations" },
  { name: "Iganga", category: "Other Destinations" },
  { name: "Mukono", category: "Other Destinations" },
  { name: "Kasese", category: "Other Destinations" },
  { name: "Bundibugyo", category: "Other Destinations" },
  { name: "Kanungu", category: "Other Destinations" },
  { name: "Ntungamo", category: "Other Destinations" },
  { name: "Moroto", category: "Other Destinations" },
  { name: "Kotido", category: "Other Destinations" },
  { name: "Kaabong", category: "Other Destinations" },
  { name: "Kidepo", category: "Other Destinations" },
  { name: "Bwindi", category: "Other Destinations" },
  { name: "Kalangala", category: "Other Destinations" },
  { name: "Nakasongola", category: "Other Destinations" },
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
    description: "Find and compare hotels across Uganda.",
    path: "/hotels?country=Uganda",
  },
  {
    name: "Homes & Properties",
    description: "Discover homes, apartments and properties for your stay.",
    path: "/properties?country=Uganda",
  },
  {
    name: "Car Rentals",
    description: "Find rental cars for your journey across Uganda.",
    path: "/cars?country=Uganda",
  },
  {
    name: "Airport Transfers",
    description: "Arrange convenient airport pickups and transfers.",
    path: "/transfers?country=Uganda",
  },
];

export default function UgandaPage() {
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
      `/hotels?country=Uganda&destination=${encodeURIComponent(name)}`
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-blue-950 px-6 py-20 text-center text-white md:py-24">
        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Rate-It East Africa | Uganda
        </p>

        <h1 className="mb-5 text-4xl font-bold md:text-6xl">
          Discover Uganda
        </h1>

        <p className="mx-auto max-w-2xl text-lg leading-relaxed text-blue-100">
          Discover, compare and explore hotels, homes, car rentals
          and airport transfers across Uganda's vibrant cities,
          beautiful landscapes and unforgettable destinations.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/hotels?country=Uganda"
            className="rounded-lg bg-white px-7 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
          >
            Explore Hotels
          </Link>

          <Link
            href="/properties?country=Uganda"
            className="rounded-lg border border-blue-200 px-7 py-3 font-semibold text-white transition hover:bg-blue-900"
          >
            Explore Properties
          </Link>
        </div>

        <p className="mt-6 text-sm font-medium text-blue-200">
          50 destinations to discover
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14">
        <h2 className="mb-3 text-3xl font-bold text-gray-900">
          Explore Services in Uganda
        </h2>

        <p className="mb-8 text-gray-600">
          Hotels. Homes. Cars. Transfers. Find what you need for your
          journey across Uganda.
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

      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="mb-8">
          <h2 className="mb-3 text-3xl font-bold text-gray-900">
            Explore Uganda Destinations
          </h2>

          <p className="text-gray-600">
            Discover 50 destinations across Uganda, from vibrant cities
            to national parks, lakes and beautiful landscapes.
          </p>
        </div>

        <div className="mb-6">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search Ugandan destinations..."
            className="w-full rounded-lg border border-gray-300 bg-white p-4 text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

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
                  {destination.name}, Uganda.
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

      <section className="bg-blue-950 px-6 py-16 text-center text-white">
        <h2 className="mb-4 text-3xl font-bold">
          Discover. Compare. Stay.
        </h2>

        <p className="mx-auto mb-7 max-w-xl text-blue-100">
          Your journey across Uganda starts with Rate-It East Africa.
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