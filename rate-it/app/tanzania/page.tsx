"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Destination = {
  name: string;
  description: string;
  category: string;
};

const destinations: Destination[] = [
  // Major Cities
  { name: "Dar es Salaam", description: "Discover hotels in Tanzania's largest city.", category: "Major Cities" },
  { name: "Zanzibar", description: "Explore beautiful island hotels and beach stays.", category: "Major Cities" },
  { name: "Arusha", description: "Find hotels near Tanzania's famous safari destinations.", category: "Major Cities" },
  { name: "Dodoma", description: "Discover accommodation in Tanzania's capital.", category: "Major Cities" },
  { name: "Mwanza", description: "Explore hotels near Lake Victoria.", category: "Major Cities" },
  { name: "Mbeya", description: "Discover accommodation in Tanzania's southern highlands.", category: "Major Cities" },
  { name: "Morogoro", description: "Find places to stay near the Uluguru Mountains.", category: "Major Cities" },
  { name: "Tanga", description: "Explore accommodation along Tanzania's northern coast.", category: "Major Cities" },
  { name: "Moshi", description: "Find stays near Mount Kilimanjaro.", category: "Major Cities" },
  { name: "Iringa", description: "Discover accommodation in Tanzania's southern highlands.", category: "Major Cities" },

  // Historic & Cultural
  { name: "Stone Town", description: "Explore Zanzibar's historic streets and cultural heritage.", category: "Historic & Cultural" },
  { name: "Bagamoyo", description: "Discover a historic coastal town with rich heritage.", category: "Historic & Cultural" },
  { name: "Kilwa Kisiwani", description: "Explore the ruins of a historic Swahili trading centre.", category: "Historic & Cultural" },
  { name: "Kondoa Rock-Art Sites", description: "Discover ancient rock paintings and cultural history.", category: "Historic & Cultural" },
  { name: "Olduvai Gorge", description: "Visit an important archaeological and prehistoric site.", category: "Historic & Cultural" },
  { name: "Engaruka Ruins", description: "Explore the remains of an ancient agricultural settlement.", category: "Historic & Cultural" },
  { name: "Mikindani", description: "Discover historic architecture and coastal culture.", category: "Historic & Cultural" },
  { name: "Kaole Ruins", description: "Explore historic ruins near Bagamoyo.", category: "Historic & Cultural" },
  { name: "Isimila Stone Age Site", description: "Discover archaeological remains near Iringa.", category: "Historic & Cultural" },
  { name: "Maji Matitu", description: "Explore local history and cultural heritage in Tanzania.", category: "Historic & Cultural" },

  // Nature & Adventure
  { name: "Serengeti National Park", description: "Experience wildlife safaris and the great migration.", category: "Nature & Adventure" },
  { name: "Mount Kilimanjaro", description: "Discover Africa's highest mountain and climbing routes.", category: "Nature & Adventure" },
  { name: "Ngorongoro Conservation Area", description: "Explore the famous Ngorongoro Crater and wildlife.", category: "Nature & Adventure" },
  { name: "Tarangire National Park", description: "Enjoy wildlife viewing and iconic baobab landscapes.", category: "Nature & Adventure" },
  { name: "Lake Manyara National Park", description: "Discover diverse wildlife and scenic lake views.", category: "Nature & Adventure" },
  { name: "Nyerere National Park", description: "Experience a vast wilderness and safari adventures.", category: "Nature & Adventure" },
  { name: "Ruaha National Park", description: "Explore one of Tanzania's great wildlife destinations.", category: "Nature & Adventure" },
  { name: "Mikumi National Park", description: "Enjoy accessible wildlife safaris and open plains.", category: "Nature & Adventure" },
  { name: "Lake Natron", description: "Discover striking landscapes and flamingo habitats.", category: "Nature & Adventure" },
  { name: "Udzungwa Mountains National Park", description: "Explore rainforest trails, waterfalls and wildlife.", category: "Nature & Adventure" },

  // Other Destinations
  { name: "Pemba Island", description: "Enjoy peaceful island escapes and beautiful beaches.", category: "Other Destinations" },
  { name: "Mafia Island", description: "Discover marine life, diving and coastal accommodation.", category: "Other Destinations" },
  { name: "Nungwi", description: "Find beach stays and coastal experiences in Zanzibar.", category: "Other Destinations" },
  { name: "Kendwa", description: "Explore beautiful beaches and relaxing island stays.", category: "Other Destinations" },
  { name: "Paje", description: "Discover beach accommodation and water activities.", category: "Other Destinations" },
  { name: "Jambiani", description: "Enjoy a peaceful coastal village on Zanzibar.", category: "Other Destinations" },
  { name: "Matemwe", description: "Find relaxing stays along Zanzibar's northeastern coast.", category: "Other Destinations" },
  { name: "Kiwengwa", description: "Explore resorts and beaches on Zanzibar's east coast.", category: "Other Destinations" },
  { name: "Kigoma", description: "Discover accommodation near Lake Tanganyika.", category: "Other Destinations" },
  { name: "Tabora", description: "Find places to stay in western Tanzania.", category: "Other Destinations" },
  { name: "Songea", description: "Explore accommodation in southern Tanzania.", category: "Other Destinations" },
  { name: "Sumbawanga", description: "Discover stays in Tanzania's southwestern region.", category: "Other Destinations" },
  { name: "Musoma", description: "Find accommodation near the eastern shores of Lake Victoria.", category: "Other Destinations" },
  { name: "Shinyanga", description: "Explore places to stay in northwestern Tanzania.", category: "Other Destinations" },
  { name: "Singida", description: "Discover accommodation in central Tanzania.", category: "Other Destinations" },
  { name: "Babati", description: "Find stays near the scenic landscapes of Manyara.", category: "Other Destinations" },
  { name: "Lushoto", description: "Explore cool highland stays in the Usambara Mountains.", category: "Other Destinations" },
  { name: "Karatu", description: "Find accommodation near Ngorongoro and safari attractions.", category: "Other Destinations" },
  { name: "Mto wa Mbu", description: "Discover a lively gateway to northern Tanzania's parks.", category: "Other Destinations" },
  { name: "Same", description: "Explore accommodation near the South Pare Mountains.", category: "Other Destinations" },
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
    title: "Hotels",
    description: "Discover and compare hotels across Tanzania.",
    href: "/hotels?country=Tanzania",
    icon: "🏨",
  },
  {
    title: "Homes & Properties",
    description: "Find homes, apartments and holiday properties.",
    href: "/properties?country=Tanzania",
    icon: "🏡",
  },
  {
    title: "Car Rentals",
    description: "Explore rental cars for your journey.",
    href: "/cars?country=Tanzania",
    icon: "🚗",
  },
  {
    title: "Airport Transfers",
    description: "Find convenient airport pickup and transfer services.",
    href: "/transfers?country=Tanzania",
    icon: "🚐",
  },
];

export default function TanzaniaPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Destinations");

  const filteredDestinations = useMemo(() => {
    return destinations.filter((destination) => {
      const matchesCategory =
        activeCategory === "All Destinations" ||
        destination.category === activeCategory;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        destination.name.toLowerCase().includes(searchText) ||
        destination.description.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [search, activeCategory]);

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Country Banner */}
      <section className="bg-blue-950 px-6 py-20 text-center text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Rate-It East Africa | Tanzania
        </p>

        <h1 className="text-4xl font-bold md:text-6xl">
          Discover Tanzania
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-lg text-blue-100">
          Discover, compare and book hotels, homes, rental cars and airport
          transfers across Tanzania and Zanzibar.
        </p>

        <p className="mt-5 text-sm font-semibold text-blue-200">
          50 Destinations to Explore
        </p>

        <Link
          href="/hotels?country=Tanzania"
          className="mt-8 inline-block rounded-lg bg-white px-8 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
        >
          Explore Tanzania
        </Link>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            Explore Our Services
          </h2>
          <p className="mt-3 text-gray-600">
            Everything you need for your stay and travel in Tanzania.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <span className="text-4xl">{service.icon}</span>

              <h3 className="mt-4 text-xl font-bold text-gray-900">
                {service.title}
              </h3>

              <p className="mt-2 text-sm text-gray-600">
                {service.description}
              </p>

              <span className="mt-5 inline-block font-semibold text-blue-700">
                Explore Now →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Destinations */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Explore Tanzania Destinations
          </h2>

          <p className="mt-3 text-gray-600">
            Find places to stay and explore across Tanzania's cities, cultural
            attractions, islands and natural destinations.
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search destinations in Tanzania..."
            className="w-full rounded-xl border border-gray-300 bg-white px-5 py-4 text-gray-900 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Category Filters */}
        <div className="mb-8 flex flex-wrap gap-3">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                activeCategory === category
                  ? "bg-blue-950 text-white"
                  : "border border-gray-300 bg-white text-gray-700 hover:border-blue-700 hover:text-blue-700"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-bold text-gray-900">
            {activeCategory}
          </h3>

          <p className="text-sm font-medium text-gray-600">
            Showing {filteredDestinations.length} of {destinations.length} destinations
          </p>
        </div>

        {/* Destination Cards */}
        {filteredDestinations.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDestinations.map((destination) => (
              <Link
                key={destination.name}
                href={`/hotels?country=Tanzania&destination=${encodeURIComponent(destination.name)}`}
                className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
              >
                <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                  {destination.category}
                </span>

                <h3 className="mt-4 text-xl font-bold text-gray-900 group-hover:text-blue-800">
                  {destination.name}
                </h3>

                <p className="mt-2 text-gray-600">
                  {destination.description}
                </p>

                <span className="mt-5 inline-block font-semibold text-blue-700">
                  Find Hotels →
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center">
            <h3 className="text-xl font-bold text-gray-900">
              No destinations found
            </h3>
            <p className="mt-2 text-gray-600">
              Try another destination name or select a different category.
            </p>
          </div>
        )}
      </section>

      {/* Closing Banner */}
      <section className="mt-10 bg-blue-950 px-6 py-14 text-center text-white">
        <h2 className="text-3xl font-bold">
          Your Tanzania Journey Starts Here
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-blue-100">
          Discover. Compare. Stay. Find the right accommodation, transport
          and travel services for your next trip to Tanzania and Zanzibar.
        </p>

        <Link
          href="/hotels?country=Tanzania"
          className="mt-7 inline-block rounded-lg bg-white px-8 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
        >
          Explore Tanzania Hotels
        </Link>
      </section>
    </main>
  );
}