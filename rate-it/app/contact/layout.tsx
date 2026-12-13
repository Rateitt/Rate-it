import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Rate-It East Africa | Customer Support",
  description:
    "Contact Rate-It East Africa for assistance with hotel bookings, homes and property rentals, car rentals, and airport transfers across Uganda, Kenya, Tanzania, Zanzibar, Rwanda, and Ethiopia.",
  keywords: [
    "Contact Rate-It East Africa",
    "Rate-It customer support",
    "hotel booking support East Africa",
    "property rental support",
    "car rental support East Africa",
    "airport transfer support",
    "Uganda",
    "Kenya",
    "Tanzania",
    "Zanzibar",
    "Rwanda",
    "Ethiopia",
  ],
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Contact Rate-It East Africa | Customer Support",
    description:
      "Get in touch with Rate-It East Africa for help with hotels, homes, cars, and airport transfers.",
    url: "/contact",
    siteName: "Rate-It East Africa",
    type: "website",
    images: [
      {
        url: "/logo.png",
        alt: "Rate-It East Africa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Rate-It East Africa",
    description:
      "Contact our support team for assistance with travel and accommodation services across East Africa.",
    images: ["/logo.png"],
  },
};

export default function ContactLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}