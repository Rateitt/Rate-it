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
  {
    name: "Kigali",
    description: "Discover hotels and accommodation in Rwanda's capital city.",
    category: "Major Cities",
  },
  {
    name: "Musanze",
    description: "Find accommodation near Volcanoes National Park.",
    category: "Major Cities",
  },
  {
    name: "Rubavu",
    description: "Explore stays along the beautiful shores of Lake Kivu.",
    category: "Major Cities",
  },
  {
    name: "Huye",
    description: "Discover comfortable accommodation in southern Rwanda.",
    category: "Major Cities",
  },
  {
    name: "Nyagatare",
    description: "Explore accommodation in eastern Rwanda.",
    category: "Major Cities",
  },
  {
    name: "Rusizi",
    description: "Find places to stay in southwestern Rwanda.",
    category: "Major Cities",
  },
  {
    name: "Muhanga",
    description: "Discover accommodation in Rwanda's Southern Province.",
    category: "Major Cities",
  },
  {
    name: "Rwamagana",
    description: "Explore places to stay in eastern Rwanda.",
    category: "Major Cities",
  },
  {
    name: "Nyanza",
    description: "Find accommodation near Rwanda's royal heritage sites.",
    category: "Major Cities",
  },
  {
    name: "Karongi",
    description: "Enjoy accommodation near Lake Kivu.",
    category: "Major Cities",
  },

  // Historic & Cultural
  {
    name: "Kigali Genocide Memorial",
    description: "Visit an important memorial and historical site in Kigali.",
    category: "Historic & Cultural",
  },
  {
    name: "King's Palace Museum",
    description: "Discover Rwanda's royal history and cultural traditions.",
    category: "Historic & Cultural",
  },
  {
    name: "Ethnographic Museum",
    description: "Explore Rwanda's cultural heritage in Huye.",
    category: "Historic & Cultural",
  },
  {
    name: "Nyanza Royal Palace",
    description: "Discover the history of Rwanda's traditional monarchy.",
    category: "Historic & Cultural",
  },
  {
    name: "Campaign Against Genocide Museum",
    description: "Learn about an important chapter in Rwanda's history.",
    category: "Historic & Cultural",
  },
  {
    name: "Kandt House Museum",
    description: "Explore Rwanda's history at this Kigali museum.",
    category: "Historic & Cultural",
  },
  {
    name: "Rwanda Art Museum",
    description: "Discover Rwandan art and creative culture.",
    category: "Historic & Cultural",
  },
  {
    name: "Inema Arts Center",
    description: "Experience contemporary Rwandan art in Kigali.",
    category: "Historic & Cultural",
  },
  {
    name: "Rwesero Arts Museum",
    description: "Explore art and cultural heritage in Nyanza.",
    category: "Historic & Cultural",
  },
  {
    name: "Ntarama Genocide Memorial",
    description: "Visit an important historical memorial site.",
    category: "Historic & Cultural",
  },

  // Nature & Adventure
  {
    name: "Volcanoes National Park",
    description: "Discover mountain gorillas and the Virunga volcanoes.",
    category: "Nature & Adventure",
  },
  {
    name: "Akagera National Park",
    description: "Enjoy wildlife safaris and beautiful savannah landscapes.",
    category: "Nature & Adventure",
  },
  {
    name: "Nyungwe National Park",
    description: "Explore rainforest trails and chimpanzee experiences.",
    category: "Nature & Adventure",
  },
  {
    name: "Lake Kivu",
    description: "Enjoy lakeside stays and beautiful water views.",
    category: "Nature & Adventure",
  },
  {
    name: "Gishwati-Mukura National Park",
    description: "Discover Rwanda's forests and natural biodiversity.",
    category: "Nature & Adventure",
  },
  {
    name: "Mount Bisoke",
    description: "Explore a popular volcano hiking destination.",
    category: "Nature & Adventure",
  },
  {
    name: "Mount Karisimbi",
    description: "Experience one of Rwanda's most famous mountain climbs.",
    category: "Nature & Adventure",
  },
  {
    name: "Lake Ihema",
    description: "Discover wildlife and scenic views in Akagera.",
    category: "Nature & Adventure",
  },
  {
    name: "Canopy Walkway",
    description: "Experience the rainforest from above in Nyungwe.",
    category: "Nature & Adventure",
  },
  {
    name: "Buhanga Eco-Park",
    description: "Explore a forest with cultural and natural significance.",
    category: "Nature & Adventure",
  },

  // Other Destinations
  {
    name: "Gisenyi",
    description: "Enjoy lakeside accommodation and relaxing holidays.",
    category: "Other Destinations",
  },
  {
    name: "Kibuye",
    description: "Discover scenic stays along Lake Kivu.",
    category: "Other Destinations",
  },
  {
    name: "Cyangugu",
    description: "Explore accommodation near the southern shores of Lake Kivu.",
    category: "Other Destinations",
  },
  {
    name: "Ruhengeri",
    description: "Find accommodation close to Rwanda's mountain attractions.",
    category: "Other Destinations",
  },
  {
    name: "Gitarama",
    description: "Discover places to stay in the Muhanga area.",
    category: "Other Destinations",
  },
  {
    name: "Byumba",
    description: "Explore accommodation in northern Rwanda.",
    category: "Other Destinations",
  },
  {
    name: "Kibungo",
    description: "Find accommodation in the eastern part of Rwanda.",
    category: "Other Destinations",
  },
  {
    name: "Ruhango",
    description: "Discover places to stay in southern Rwanda.",
    category: "Other Destinations",
  },
  {
    name: "Gicumbi",
    description: "Explore Rwanda's northern highlands and local stays.",
    category: "Other Destinations",
  },
  {
    name: "Nyamata",
    description: "Find accommodation in the Bugesera area.",
    category: "Other Destinations",
  },
  {
    name: "Ruhengeri Town",
    description: "Discover local accommodation and services in Musanze.",
    category: "Other Destinations",
  },
  {
    name: "Kirehe",
    description: "Explore places to stay in eastern Rwanda.",
    category: "Other Destinations",
  },
  {
    name: "Ngoma",
    description: "Find accommodation in Rwanda's Eastern Province.",
    category: "Other Destinations",
  },
  {
    name: "Nyabihu",
    description: "Discover stays near Rwanda's scenic western highlands.",
    category: "Other Destinations",
  },
  {
    name: "Rubavu Town",
    description: "Explore accommodation and lakeside experiences.",
    category: "Other Destinations",
  },
  {
    name: "Rutsiro",
    description: "Find places to stay near the western shores of Lake Kivu.",
    category: "Other Destinations",
  },
  {
    name: "Ngororero",
    description: "Discover accommodation in Rwanda's Western Province.",
    category: "Other Destinations",
  },
  {
    name: "Nyaruguru",
    description: "Explore scenic destinations in southern Rwanda.",
    category: "Other Destinations",
  },
  {
    name: "Gisagara",
    description: "Find accommodation in Rwanda's Southern Province.",
    category: "Other Destinations",
  },
  {
    name: "Bugesera",
    description: "Discover places to stay near the lakes and landscapes of Bugesera.",
    category: "Other Destinations",
  },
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
    description: "Discover and compare hotels across Rwanda.",
    href: "/hotels?country=Rwanda",
    icon: "🏨",
  },
  {
    title: "Homes & Properties",
    description: "Find homes, apartments and holiday properties.",
    href: "/properties?country=Rwanda",
    icon: "🏡",
  },
  {
    title: "Car Rentals",
    description: "Explore rental cars for your journey.",
    href: "/cars?country=Rwanda",
    icon: "🚗",
  },
  {
    title: "Airport Transfers",
    description: "Find convenient airport pickup and transfer services.",
    href: "/transfers?country=Rwanda",
    icon: "🚐",
  },
];

export default function RwandaPage() {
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
          Rate-It East Africa | Rwanda
        </p>

        <h1 className="text-4xl font-bold md:text-6xl">
          Discover Rwanda
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-lg text-blue-100">
          Discover, compare and book hotels, homes, rental cars and airport
          transfers across Rwanda.
        </p>

        <p className="mt-5 text-sm font-semibold text-blue-200">
          50 Destinations to Explore
        </p>

        <Link
          href="/hotels?country=Rwanda"
          className="mt-8 inline-block rounded-lg bg-white px-8 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
        >
          Explore Rwanda
        </Link>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            Explore Our Services
          </h2>
          <p className="mt-3 text-gray-600">
            Everything you need for your stay and travel in Rwanda.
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
            Explore Rwanda Destinations
          </h2>

          <p className="mt-3 text-gray-600">
            Find places to stay and explore across Rwanda's cities, cultural
            attractions and natural destinations.
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search destinations in Rwanda..."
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
                href={`/hotels?country=Rwanda&destination=${encodeURIComponent(destination.name)}`}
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
          Your Rwanda Journey Starts Here
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-blue-100">
          Discover. Compare. Stay. Find the right accommodation, transport
          and travel services for your next trip to Rwanda.
        </p>

        <Link
          href="/hotels?country=Rwanda"
          className="mt-7 inline-block rounded-lg bg-white px-8 py-3 font-semibold text-blue-950 transition hover:bg-blue-100"
        >
          Explore Rwanda Hotels
        </Link>
      </section>
    </main>
  );
}