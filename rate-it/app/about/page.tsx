import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Rate-It East Africa | Hotels, Homes, Cars & Transfers",
  description:
    "Learn about Rate-It East Africa, a travel and accommodation marketplace helping travellers discover hotels, holiday homes, car rentals and airport transfers across Uganda, Kenya, Tanzania, Rwanda and Ethiopia.",
  keywords: [
    "About Rate-It",
    "Rate-It East Africa",
    "East Africa travel marketplace",
    "hotel booking East Africa",
    "holiday homes East Africa",
    "car rentals East Africa",
    "airport transfers East Africa",
    "travel accommodation Uganda",
    "travel accommodation Kenya",
    "travel accommodation Tanzania",
    "travel accommodation Rwanda",
    "travel accommodation Ethiopia",
  ],
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About Rate-It East Africa",
    description:
      "Discover who we are and how Rate-It connects travellers with accommodation and travel services across East Africa.",
    url: "/about",
    siteName: "Rate-It East Africa",
    type: "website",
    images: ["/logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Rate-It East Africa",
    description:
      "Discover. Compare. Stay. Explore hotels, homes, cars and transfers across East Africa.",
    images: ["/logo.png"],
  },
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      <section className="bg-blue-950 px-6 py-20 text-center text-white">
        <h1 className="text-4xl font-bold md:text-6xl">
          About Rate-It East Africa
        </h1>
        <p className="mt-5 text-xl">
          Discover. Compare. Stay.
        </p>
        <p className="mx-auto mt-4 max-w-2xl text-gray-200">
          Your travel and accommodation marketplace for discovering
          hotels, holiday properties, car rentals and airport transfers
          across East Africa.
        </p>
      </section>

      <section className="mx-auto max-w-5xl space-y-12 px-6 py-14">
        <div>
          <h2 className="text-2xl font-bold">Who We Are</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Rate-It is an online accommodation and travel marketplace
            connecting travellers with hotels, property rentals,
            car rental providers and airport transfer services.
            We make it easier to discover travel options, compare
            available services and plan your next journey.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Our Mission</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Our mission is to make discovering, comparing and
            accessing accommodation and travel services easier,
            more convenient and accessible for travellers.
            We also help service providers showcase their businesses
            and reach more customers.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold">What We Offer</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {[
              [
                "Hotels",
                "Discover hotels, compare available rooms and prices, and plan your next stay.",
              ],
              [
                "Property Rentals",
                "Find apartments, holiday homes, villas and private accommodation.",
              ],
              [
                "Car Rentals",
                "Discover rental vehicles for holidays, business trips and everyday journeys.",
              ],
              [
                "Airport Transfers",
                "Find convenient airport pickups and transportation services.",
              ],
            ].map(([title, description]) => (
              <div key={title} className="rounded-xl border p-6">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-gray-600">{description}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Our Journey Across East Africa</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Rate-It is building its travel marketplace across
            Uganda, Kenya, Tanzania, Zanzibar, Rwanda and Ethiopia.
            Our ambition is to expand across Africa and eventually
            serve travellers and accommodation providers worldwide.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Our Vision</h2>
          <p className="mt-4 leading-8 text-gray-700">
            To become a trusted global marketplace for accommodation
            and travel services, helping people discover destinations
            and find suitable travel options wherever they go.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Our Commitment</h2>
          <p className="mt-4 leading-8 text-gray-700">
            We believe in transparency, accessibility and connecting
            travellers with service providers. We aim to make it
            easier for customers to explore their options and for
            businesses to grow their presence online.
          </p>
        </div>

        <div className="border-t pt-8 text-center">
          <h2 className="text-2xl font-bold">
            Discover your next destination.
          </h2>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-blue-950 px-8 py-3 font-semibold text-white hover:bg-blue-800"
          >
            Explore Rate-It
          </Link>
        </div>
      </section>
    </main>
  );
}