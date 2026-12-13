import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title:
    "Discover Tanzania & Zanzibar | Hotels, Homes, Cars & Transfers | Rate-It East Africa",
  description:
    "Explore Tanzania and Zanzibar with Rate-It East Africa. Discover and compare hotels, holiday homes, apartments, car rentals and airport transfers in Dar es Salaam, Arusha, Serengeti, Kilimanjaro, Stone Town and more.",
  keywords: [
    "Tanzania travel",
    "Tanzania hotels",
    "hotel booking Tanzania",
    "hotels in Dar es Salaam",
    "hotels in Arusha",
    "hotels in Dodoma",
    "Zanzibar hotels",
    "hotel booking Zanzibar",
    "Stone Town accommodation",
    "Nungwi hotels",
    "Kendwa hotels",
    "Paje accommodation",
    "Tanzania holiday homes",
    "property rentals Tanzania",
    "apartments in Tanzania",
    "car rentals Tanzania",
    "airport transfers Tanzania",
    "Serengeti accommodation",
    "Mount Kilimanjaro accommodation",
    "Ngorongoro accommodation",
    "Tanzania safari accommodation",
    "Tanzania destinations",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "/tanzania",
  },
  openGraph: {
    title: "Discover Tanzania & Zanzibar | Rate-It East Africa",
    description:
      "Discover and compare hotels, homes, car rentals and airport transfers across Tanzania and Zanzibar.",
    url: "/tanzania",
    siteName: "Rate-It East Africa",
    type: "website",
    locale: "en_TZ",
    images: [
      {
        url: "/logo.png",
        width: 1200,
        height: 630,
        alt: "Rate-It East Africa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Discover Tanzania & Zanzibar | Rate-It East Africa",
    description:
      "Explore Tanzania and Zanzibar. Discover hotels, homes, cars and airport transfers.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function TanzaniaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}