import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title:
    "Discover Kenya | Hotels, Homes, Car Rentals & Transfers | Rate-It East Africa",
  description:
    "Explore Kenya with Rate-It East Africa. Discover and compare hotels, holiday homes, apartments, car rentals and airport transfers in Nairobi, Mombasa, Kisumu, Maasai Mara, Diani Beach and more.",
  keywords: [
    "Kenya travel",
    "Kenya hotels",
    "hotel booking Kenya",
    "accommodation in Kenya",
    "hotels in Nairobi",
    "hotels in Mombasa",
    "hotels in Kisumu",
    "hotels in Nakuru",
    "hotels in Diani Beach",
    "Kenya holiday homes",
    "property rentals Kenya",
    "apartments in Kenya",
    "car rentals Kenya",
    "airport transfers Kenya",
    "Maasai Mara accommodation",
    "Kenya destinations",
    "Kenya tourism",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "/kenya",
  },
  openGraph: {
    title: "Discover Kenya | Rate-It East Africa",
    description:
      "Discover and compare hotels, homes, car rentals and airport transfers across Kenya.",
    url: "/kenya",
    siteName: "Rate-It East Africa",
    type: "website",
    locale: "en_KE",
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
    title: "Discover Kenya | Rate-It East Africa",
    description:
      "Explore Kenya's destinations and compare hotels, homes, cars and airport transfers.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function KenyaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}