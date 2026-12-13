import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title:
    "Discover Rwanda | Hotels, Homes, Cars & Transfers | Rate-It East Africa",
  description:
    "Explore Rwanda with Rate-It East Africa. Discover and compare hotels, holiday homes, apartments, car rentals and airport transfers in Kigali, Musanze, Rubavu, Huye and destinations across Rwanda.",
  keywords: [
    "Rwanda travel",
    "Rwanda hotels",
    "hotel booking Rwanda",
    "hotels in Kigali",
    "Kigali accommodation",
    "Musanze hotels",
    "Rubavu hotels",
    "Lake Kivu accommodation",
    "Gisenyi hotels",
    "Rwanda holiday homes",
    "property rentals Rwanda",
    "apartments in Rwanda",
    "car rentals Rwanda",
    "airport transfers Rwanda",
    "Volcanoes National Park accommodation",
    "Akagera National Park accommodation",
    "Nyungwe National Park accommodation",
    "Rwanda travel destinations",
    "Rwanda accommodation booking",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "/rwanda",
  },
  openGraph: {
    title: "Discover Rwanda | Rate-It East Africa",
    description:
      "Discover and compare hotels, homes, car rentals and airport transfers across Rwanda.",
    url: "/rwanda",
    siteName: "Rate-It East Africa",
    type: "website",
    locale: "en_RW",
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
    title: "Discover Rwanda | Rate-It East Africa",
    description:
      "Explore Rwanda. Discover hotels, homes, cars and airport transfers.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RwandaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}