import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title:
    "Discover Ethiopia | Hotels, Homes, Cars & Transfers | Rate-It East Africa",
  description:
    "Explore Ethiopia with Rate-It East Africa. Discover and compare hotels, holiday homes, apartments, car rentals and airport transfers in Addis Ababa, Lalibela, Bahir Dar, Gondar, Hawassa and destinations across Ethiopia.",
  keywords: [
    "Ethiopia travel",
    "Ethiopia hotels",
    "hotel booking Ethiopia",
    "hotels in Addis Ababa",
    "Addis Ababa accommodation",
    "Lalibela hotels",
    "Bahir Dar hotels",
    "Gondar accommodation",
    "Harar hotels",
    "Hawassa accommodation",
    "Ethiopia holiday homes",
    "property rentals Ethiopia",
    "apartments in Ethiopia",
    "car rentals Ethiopia",
    "airport transfers Ethiopia",
    "Simien Mountains accommodation",
    "Bale Mountains accommodation",
    "Lake Tana accommodation",
    "Lalibela accommodation",
    "Ethiopia travel destinations",
    "Ethiopia accommodation booking",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "/ethiopia",
  },
  openGraph: {
    title: "Discover Ethiopia | Rate-It East Africa",
    description:
      "Discover and compare hotels, homes, car rentals and airport transfers across Ethiopia.",
    url: "/ethiopia",
    siteName: "Rate-It East Africa",
    type: "website",
    locale: "en_ET",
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
    title: "Discover Ethiopia | Rate-It East Africa",
    description:
      "Explore Ethiopia. Discover hotels, homes, cars and airport transfers.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function EthiopiaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}