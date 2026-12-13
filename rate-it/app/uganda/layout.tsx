import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Discover Uganda | Hotels, Homes, Car Rentals & Transfers | Rate-It East Africa",
  description:
    "Explore Uganda with Rate-It East Africa. Discover and compare hotels, holiday homes, apartments, car rentals and airport transfers in Kampala, Entebbe, Jinja, Bwindi, Murchison Falls and more.",
  keywords: [
    "Uganda travel",
    "Uganda hotels",
    "hotel booking Uganda",
    "accommodation in Uganda",
    "Kampala hotels",
    "Entebbe hotels",
    "Jinja hotels",
    "Uganda holiday homes",
    "property rentals Uganda",
    "car rentals Uganda",
    "airport transfers Uganda",
    "Uganda destinations",
    "things to do in Uganda",
    "Rate-It East Africa",
  ],
  alternates: {
    canonical: "/uganda",
  },
  openGraph: {
    title: "Discover Uganda | Rate-It East Africa",
    description:
      "Discover and compare hotels, homes, car rentals and airport transfers across Uganda.",
    url: "/uganda",
    siteName: "Rate-It East Africa",
    type: "website",
    locale: "en_UG",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "Rate-It East Africa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Discover Uganda | Rate-It East Africa",
    description:
      "Explore Uganda's destinations and compare hotels, homes, cars and airport transfers.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function UgandaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}