import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://rate-it-three.vercel.app"),

  title: {
    default:
      "Rate-It East Africa | Hotels, Homes, Cars & Airport Transfers",
    template: "%s | Rate-It East Africa",
  },

  description:
    "Discover and compare hotels, holiday homes, apartments, car rentals and airport transfers across Uganda, Kenya, Tanzania, Zanzibar, Rwanda and Ethiopia. Discover. Compare. Stay.",

  applicationName: "Rate-It East Africa",

  keywords: [
    "Rate-It East Africa",
    "hotel booking East Africa",
    "hotels in Uganda",
    "hotels in Kenya",
    "hotels in Tanzania",
    "hotels in Zanzibar",
    "hotels in Rwanda",
    "hotels in Ethiopia",
    "hotel booking Uganda",
    "hotels in Kampala",
    "hotels in Nairobi",
    "hotels in Dar es Salaam",
    "hotels in Kigali",
    "hotels in Addis Ababa",
    "holiday homes East Africa",
    "apartments East Africa",
    "property rentals East Africa",
    "car rentals East Africa",
    "car rentals Uganda",
    "car rentals Kenya",
    "airport transfers East Africa",
    "airport transfers Uganda",
    "airport transfers Kenya",
    "compare hotels and prices",
    "travel accommodation Africa",
  ],

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  openGraph: {
    type: "website",
    url: "https://rate-it-three.vercel.app",
    siteName: "Rate-It East Africa",
    title:
      "Rate-It East Africa | Discover. Compare. Stay.",
    description:
      "Explore hotels, homes, car rentals and airport transfers across East Africa. Compare options and discover your next journey.",
    locale: "en_UG",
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
    title: "Rate-It East Africa | Discover. Compare. Stay.",
    description:
      "Discover hotels, homes, car rentals and airport transfers across East Africa.",
    images: ["/logo.png"],
  },

  verification: {
    google: "reN3aLnKBKcPhG-F6BQ_9265VK19u1rVJ3aasfOHRUg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}