"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

type AdvertisingCampaign = {
  id: string;
  category: string | null;
  headline: string;
  description: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  destination_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
};

const countries = [
  {
    name: "Uganda",
    description: "Explore destinations, hotels and unforgettable stays.",
    path: "/uganda",
    flag: "🇺🇬",
  },
  {
    name: "Kenya",
    description: "Discover hotels and destinations across Kenya.",
    path: "/kenya",
    flag: "🇰🇪",
  },
  {
    name: "Tanzania",
    description: "Explore Tanzania, Zanzibar and beautiful destinations.",
    path: "/tanzania",
    flag: "🇹🇿",
  },
  {
    name: "Rwanda",
    description: "Discover hotels and accommodation across Rwanda.",
    path: "/rwanda",
    flag: "🇷🇼",
  },
  {
    name: "Ethiopia",
    description: "Discover Ethiopia's beautiful destinations and accommodation.",
    path: "/ethiopia",
    flag: "🇪🇹",
  },
];

const services = [
  {
    title: "Hotels",
    description:
      "Discover hotels, compare rooms and prices, and book your next stay.",
    icon: "🛏️",
    path: "/hotels",
    action: "Explore hotels",
  },
  {
    title: "Properties",
    description:
      "Find holiday homes, apartments, villas and private accommodation.",
    icon: "🏡",
    path: "/properties",
    action: "Explore properties",
  },
  {
    title: "Car Rental",
    description:
      "Find vehicles for business trips, holidays and everyday travel.",
    icon: "🚗",
    path: "/cars",
    action: "Explore cars",
  },
  {
    title: "Airport Transfers",
    description:
      "Arrange convenient airport pickups and transfers.",
    icon: "✈️",
    path: "/transfers",
    action: "Book a transfer",
  },
];

const providerOptions = [
  {
    title: "Hotel Login",
    description: "Manage your hotel, rooms, prices and bookings.",
    icon: "🏨",
    path: "/hotel/login",
  },
  {
    title: "Car Rental Login",
    description: "Manage your vehicles and rental bookings.",
    icon: "🚗",
    path: "/providers/dashboard/login",
  },
  {
    title: "Property Rental Login",
    description: "Manage your properties and reservations.",
    icon: "🏡",
    path: "/providers/dashboard/login",
  },
  {
    title: "Airport Transfer Login",
    description: "Manage your transfer services and bookings.",
    icon: "✈️",
    path: "/providers/dashboard/login",
  },
];

const heroSlides = [
  {
    image:
      "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=2000&q=85",
    location: "Explore Uganda",
    category: "Uganda 🇺🇬",
  },
  {
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=2000&q=85",
    location: "Discover Uganda's beautiful landscapes",
    category: "Uganda 🇺🇬",
  },
  {
    image:
      "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=2000&q=85",
    location: "Experience unforgettable African adventures",
    category: "Uganda 🇺🇬",
  },
  {
    image:
      "https://images.unsplash.com/photo-1472396961693-142e6e269027?w=2000&q=85",
    location: "Find your next Ugandan destination",
    category: "Uganda 🇺🇬",
  },
  {
    image:
      "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=2000&q=85",
    location: "Discover beautiful Kenya",
    category: "Kenya 🇰🇪",
  },
  {
    image:
      "https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=2000&q=85",
    location: "Experience the African safari",
    category: "Kenya 🇰🇪",
  },
  {
    image:
      "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=2000&q=85",
    location: "Explore Kenya's natural beauty",
    category: "Kenya 🇰🇪",
  },
  {
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=2000&q=85",
    location: "Plan your next Kenyan escape",
    category: "Kenya 🇰🇪",
  },
  {
    image:
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=2000&q=85",
    location: "Discover Zanzibar's tropical beaches",
    category: "Tanzania 🇹🇿",
  },
  {
    image:
      "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=2000&q=85",
    location: "Experience Tanzania's beautiful coastline",
    category: "Tanzania 🇹🇿",
  },
  {
    image:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=2000&q=85",
    location: "Explore unforgettable destinations",
    category: "Tanzania 🇹🇿",
  },
  {
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=2000&q=85",
    location: "Discover Tanzania's natural beauty",
    category: "Tanzania 🇹🇿",
  },
  {
    image:
      "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=2000&q=85",
    location: "Discover beautiful Rwanda",
    category: "Rwanda 🇷🇼",
  },
  {
    image:
      "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=2000&q=85",
    location: "Explore Rwanda's stunning landscapes",
    category: "Rwanda 🇷🇼",
  },
  {
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=2000&q=85",
    location: "Experience memorable adventures",
    category: "Rwanda 🇷🇼",
  },
  {
    image:
      "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=2000&q=85",
    location: "Plan your Rwanda getaway",
    category: "Rwanda 🇷🇼",
  },
  {
    image:
      "https://imgix.brilliant-ethiopia.com/simien-montains-landscape-15-3.jpg?auto=format%2Cenhance%2Ccompress&crop=entropy%2Cfaces%2Cfocalpoint&fit=crop&h=720&q=50&w=1200",
    location: "Discover the beautiful Simien Mountains",
    category: "Ethiopia 🇪🇹",
  },
  {
    image:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/ET_Gondar_asv2018-02_img03_Fasil_Ghebbi.jpg/1920px-ET_Gondar_asv2018-02_img03_Fasil_Ghebbi.jpg",
    location: "Explore the historic castles of Gondar",
    category: "Ethiopia 🇪🇹",
  },
  {
    image:
      "https://www.ena.et/documents/42142/0/addis.jpg/25ddd56d-03c9-087f-8bcc-a6a4b453f3f5?download=true&t=1765792782391&version=1.0",
    location: "Discover the capital city of Addis Ababa",
    category: "Ethiopia 🇪🇹",
  },
  {
    image:
      "https://visitethiopia.et/uploads/0000/152/2025/05/26/coffee-preparation.jpg",
    location: "Experience Ethiopia's traditional coffee ceremony",
    category: "Ethiopia 🇪🇹",
  },
  {
    image:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=2000&q=85",
    location: "Find hotels and compare prices",
    category: "Hotels 🏨",
  },
  {
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=2000&q=85",
    location: "Find your perfect holiday home",
    category: "Properties 🏡",
  },
  {
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=2000&q=85",
    location: "Find a vehicle for your journey",
    category: "Car Rentals 🚗",
  },
  {
    image:
      "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=2000&q=85",
    location: "Arrange convenient airport transfers",
    category: "Airport Transfers ✈️",
  },
];

export default function HomePage() {
  const router = useRouter();

  const [activeSlide, setActiveSlide] = useState(0);
  const [campaigns, setCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [activeAd, setActiveAd] = useState(0);
  const [activePhoto, setActivePhoto] = useState(0);
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, 6000);

    return () => clearInterval(timer);
  }, []);

  // Load paid and active advertising campaigns.
  useEffect(() => {
    let mounted = true;

    async function loadAdvertisingCampaigns() {
      if (!supabase) {
        console.error("Supabase configuration is missing.");
        return;
      }

      const now = new Date();

      const { data, error } = await supabase
        .from("advertising_campaigns")
        .select(
          "id, category, headline, description, image_url, image_urls, destination_url, starts_at, ends_at"
        )
        .eq("status", "active")
        .eq("payment_status", "paid");

      if (error) {
        console.error(
          "Could not load advertising campaigns:",
          error.message
        );
        return;
      }

      const currentlyRunning = (data || []).filter((campaign) => {
        const starts = campaign.starts_at
          ? new Date(campaign.starts_at)
          : null;

        const ends = campaign.ends_at
          ? new Date(campaign.ends_at)
          : null;

        return (!starts || starts <= now) && (!ends || ends >= now);
      });

      if (mounted) {
        setCampaigns(currentlyRunning as AdvertisingCampaign[]);
        setActiveAd(0);
        setActivePhoto(0);
      }
    }

    loadAdvertisingCampaigns();

    return () => {
      mounted = false;
    };
  }, []);

  // Rotate advertising campaigns.
  useEffect(() => {
    if (campaigns.length <= 1) return;

    const timer = setInterval(() => {
      setActiveAd((current) => (current + 1) % campaigns.length);
    }, 7000);

    return () => clearInterval(timer);
  }, [campaigns.length]);

  useEffect(() => {
    setActivePhoto(0);
  }, [activeAd]);

  const activeCampaign = campaigns[activeAd];

  const activeAdImages = activeCampaign
    ? [
        ...new Set(
          [
            ...(Array.isArray(activeCampaign.image_urls)
              ? activeCampaign.image_urls
              : []),
            activeCampaign.image_url,
          ].filter(
            (image): image is string =>
              typeof image === "string" && image.trim().length > 0
          )
        ),
      ].slice(0, 5)
    : [];

  useEffect(() => {
    if (activeAdImages.length <= 1) return;

    const timer = setInterval(() => {
      setActivePhoto((current) => (current + 1) % activeAdImages.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [activeAd, activeAdImages.length]);

  function getAdvertisingImage(imagePath: string | null) {
    if (!imagePath) return "";

    if (
      imagePath.startsWith("https://") ||
      imagePath.startsWith("http://")
    ) {
      return imagePath;
    }

    if (!supabase) return "";

    const { data } = supabase.storage
      .from("advertising")
      .getPublicUrl(imagePath);

    return data.publicUrl;
  }

  function searchHotels() {
    const params = new URLSearchParams();

    if (destination.trim()) {
      params.set("destination", destination.trim());
    }

    if (checkIn) params.set("check_in", checkIn);
    if (checkOut) params.set("check_out", checkOut);

    params.set("guests", guests);

    router.push(`/hotels?${params.toString()}`);
  }

  return (
    <main className="rate-home">
      {/* HEADER */}
      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="logo-button"
            aria-label="Rate-It home"
          >
            <img src="/logo.png" alt="Rate-It" className="site-logo" />
          </button>

          <nav className="main-nav">
            <button
              className="nav-link active"
              onClick={() => router.push("/")}
            >
              Home
            </button>

            <button
              className="nav-link"
              onClick={() => router.push("/hotels")}
            >
              Hotels
            </button>

            <button
              className="nav-link"
              onClick={() => router.push("/properties")}
            >
              Properties
            </button>

            <button
              className="nav-link"
              onClick={() => router.push("/cars")}
            >
              Cars
            </button>

            <button
              className="nav-link"
              onClick={() => router.push("/transfers")}
            >
              Transfers
            </button>

            <button
              className="nav-link"
              onClick={() =>
                document
                  .getElementById("destinations")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Destinations⌄
            </button>

            <button
              className="nav-link"
              onClick={() => router.push("/contact")}
            >
              Help
            </button>
          </nav>

          <div className="header-actions">
            <button
              className="search-icon"
              aria-label="Search hotels"
              onClick={() => router.push("/hotels")}
            >
              ⌕
            </button>

            <button
              className="login-button"
              onClick={() => router.push("/login")}
            >
              <span>♟</span>
              Login / Sign Up
            </button>
          </div>
        </div>
      </header>

      {/* HERO BANNER */}
      <section className="hero-section">
        {heroSlides.map((slide, index) => (
          <img
            key={`${slide.category}-${index}`}
            src={slide.image}
            alt={slide.location}
            aria-hidden="true"
            className={`hero-image ${
              activeSlide === index ? "hero-image-active" : ""
            }`}
          />
        ))}

        <div className="hero-overlay" />

        <div className="hero-content">
          <div className="hero-heading">
            <h1>Hotels. Rooms. Stays.</h1>

            <p className="hero-tagline">
              Discover. Compare. Stay.
            </p>

            <div className="gold-line" />

            <p className="hero-location">
              Across East Africa
            </p>
          </div>

          {/* SERVICE BUTTONS */}
          <div className="hero-services">
            {services.map((service) => (
              <button
                key={service.title}
                type="button"
                onClick={() => router.push(service.path)}
                className="hero-service-button"
              >
                <span>{service.icon}</span>
                {service.title}
              </button>
            ))}
          </div>

          {/* HOTEL SEARCH */}
          <div className="hotel-search">
            <div className="search-field">
              <span className="field-icon">📍</span>
              <div className="field-content">
                <label htmlFor="destination">Destination</label>
                <input
                  id="destination"
                  type="text"
                  placeholder="e.g. Kampala, Nairobi..."
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>
            </div>

            <div className="search-field">
              <span className="field-icon">▦</span>
              <div className="field-content">
                <label htmlFor="check-in">Check-In</label>
                <input
                  id="check-in"
                  type="date"
                  value={checkIn}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setCheckIn(e.target.value)}
                />
              </div>
            </div>

            <div className="search-field">
              <span className="field-icon">▦</span>
              <div className="field-content">
                <label htmlFor="check-out">Check-Out</label>
                <input
                  id="check-out"
                  type="date"
                  value={checkOut}
                  min={checkIn || new Date().toISOString().split("T")[0]}
                  onChange={(e) => setCheckOut(e.target.value)}
                />
              </div>
            </div>

            <div className="search-field guests-field">
              <span className="field-icon">♟</span>
              <div className="field-content">
                <label htmlFor="guests">Guests</label>
                <select
                  id="guests"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                    <option key={number} value={number}>
                      {number} {number === 1 ? "guest" : "guests"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              className="search-hotels-button"
              onClick={searchHotels}
            >
              <span>⌕</span>
              Search Hotels
            </button>
          </div>

          {/* SLIDESHOW INDICATORS */}
          <div className="slide-indicators">
            {heroSlides.map((slide, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Show slide ${index + 1}: ${slide.category}`}
                aria-pressed={activeSlide === index}
                onClick={() => setActiveSlide(index)}
                className={`slide-dot ${
                  activeSlide === index ? "slide-dot-active" : ""
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="trust-strip">
        <div className="trust-item">
          <span>🛡️</span>
          <strong>Trusted & Verified<br />Providers</strong>
        </div>

        <div className="trust-item">
          <span>📍</span>
          <strong>Across East Africa</strong>
        </div>

        <div className="trust-item">
          <span>🎧</span>
          <strong>Support When<br />You Need It</strong>
        </div>

        <div className="trust-item">
          <span>★</span>
          <strong>Great Prices<br />Best Value</strong>
        </div>
      </section>

      {/* FREE PROVIDER ANNOUNCEMENT */}
      <section className="provider-announcement">
        <div>
          <p className="eyebrow">FOR TRAVEL AND ACCOMMODATION PROVIDERS</p>
          <h2>
            List your hotel, property, rental car or airport transfer for FREE!
          </h2>
          <p>
            Grow your business and reach customers across East Africa
            with Rate-It.
          </p>
        </div>

        <button
          onClick={() => router.push("/providers/dashboard/signup")}
          className="blue-button"
        >
          Register as a Provider
        </button>
      </section>

      {/* RATE-IT ADVERTISING PARTNERS */}
      {campaigns.length > 0 && (
        <section className="content-section advertising-section">
          <div className="section-heading">
            <p className="eyebrow">Sponsored advertising</p>
            <h2>Rate-It Advertising Partners</h2>
            <p>
              Discover special offers, destinations and services
              from our advertising partners.
            </p>
          </div>

          {activeCampaign && (
            <div className="advertising-card">
              {activeAdImages.length > 0 && (
                <div className="advertising-gallery">
                  <img
                    src={getAdvertisingImage(
                      activeAdImages[
                        Math.min(activePhoto, activeAdImages.length - 1)
                      ]
                    )}
                    alt={activeCampaign.headline}
                    className="advertising-main-image"
                  />

                  {activeAdImages.length > 1 && (
                    <div className="advertising-thumbnails">
                      {activeAdImages.map((image, index) => (
                        <button
                          key={`${activeCampaign.id}-photo-${index}`}
                          type="button"
                          onClick={() => setActivePhoto(index)}
                          className={
                            activePhoto === index
                              ? "thumbnail active-thumbnail"
                              : "thumbnail"
                          }
                          aria-label={`View photo ${index + 1}`}
                        >
                          <img
                            src={getAdvertisingImage(image)}
                            alt=""
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="advertising-details">
                <span className="category-label">
                  {activeCampaign.category || "Featured partner"}
                </span>

                <h3>{activeCampaign.headline}</h3>

                {activeCampaign.description && (
                  <p>{activeCampaign.description}</p>
                )}

                {activeCampaign.destination_url && (
                  <a
                    href={activeCampaign.destination_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="blue-button advertising-link"
                  >
                    Discover more →
                  </a>
                )}
              </div>
            </div>
          )}

          {campaigns.length > 1 && (
            <div className="ad-indicators">
              {campaigns.map((campaign, index) => (
                <button
                  key={campaign.id}
                  type="button"
                  aria-label={`Show advertisement ${index + 1}`}
                  aria-pressed={activeAd === index}
                  onClick={() => setActiveAd(index)}
                  className={
                    activeAd === index
                      ? "ad-dot ad-dot-active"
                      : "ad-dot"
                  }
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* MARKETPLACE SERVICES */}
      <section className="content-section">
        <div className="section-heading">
          <p className="eyebrow">Explore Rate-It</p>
          <h2>Everything for your journey</h2>
          <p>
            Discover hotels, homes, rental cars and airport transfers
            across East Africa.
          </p>
        </div>

        <div className="service-grid">
          {services.map((service) => (
            <button
              key={service.title}
              type="button"
              onClick={() => router.push(service.path)}
              className="service-card"
            >
              <span className="service-icon">{service.icon}</span>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <span className="service-action">
                {service.action} →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* WHY RATE-IT */}
      <section className="content-section light-section">
        <div className="section-heading">
          <p className="eyebrow">The Rate-It experience</p>
          <h2>Why choose Rate-It?</h2>
        </div>

        <div className="service-grid">
          {[
            {
              title: "Discover",
              icon: "🔎",
              description:
                "Explore hotels, properties, vehicles and transfers.",
            },
            {
              title: "Compare",
              icon: "⚖️",
              description:
                "Compare available options and make informed choices.",
            },
            {
              title: "Book",
              icon: "✓",
              description:
                "Choose the services you need for your journey.",
            },
          ].map((item) => (
            <div key={item.title} className="service-card">
              <span className="service-icon">{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* EAST AFRICAN DESTINATIONS */}
      <section className="content-section" id="destinations">
        <div className="section-heading">
          <p className="eyebrow">Explore East Africa with Rate-It</p>
          <h2>Discover destinations across East Africa</h2>
          <p>
            Explore accommodation and travel services across
            Uganda, Kenya, Tanzania, Zanzibar, Rwanda and Ethiopia.
          </p>
        </div>

        <div className="country-grid">
          {countries.map((country) => (
            <button
              key={country.name}
              type="button"
              onClick={() => router.push(country.path)}
              className="country-card"
            >
              <span className="country-flag">{country.flag}</span>
              <h3>{country.name}</h3>
              <p>{country.description}</p>
              <span className="service-action">
                Explore {country.name} →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* PROVIDER LOGIN */}
      <section className="content-section light-section">
        <div className="section-heading">
          <p className="eyebrow">Rate-It Provider Access</p>
          <h2>Provider Login</h2>
          <p>
            Already registered with Rate-It? Choose your business
            category to access your provider account.
          </p>
        </div>

        <div className="service-grid">
          {providerOptions.map((provider) => (
            <div key={provider.title} className="service-card">
              <span className="service-icon">{provider.icon}</span>
              <h3>{provider.title}</h3>
              <p>{provider.description}</p>

              <button
                type="button"
                onClick={() => router.push(provider.path)}
                className="blue-button full-button"
              >
                {provider.title}
              </button>
            </div>
          ))}
        </div>

        <div className="provider-register-box">
          <h3>New to Rate-It?</h3>
          <p>
            Register your hotel or join as a car rental, property rental
            or airport transfer provider.
          </p>

          <div className="register-actions">
            <button
              onClick={() => router.push("/hotel/signup")}
              className="blue-button"
            >
              Register a Hotel
            </button>

            <button
              onClick={() =>
                router.push("/providers/dashboard/signup")
              }
              className="outline-button"
            >
              Register as a Provider
            </button>
          </div>

          <p className="free-listing">
            Provider listings are FREE.
          </p>
        </div>
      </section>

      {/* PROVIDER PROMOTION */}
      <section className="provider-banner">
        <div className="provider-banner-inner">
          <div>
            <h2>List your business on Rate-It for FREE!</h2>
            <p>
              Hotels, property rentals, car rentals and airport
              transfer providers are welcome to join Rate-It and
              showcase their services across East Africa.
            </p>
          </div>

          <div className="register-actions">
            <button
              onClick={() => router.push("/hotel/signup")}
              className="white-button"
            >
              List your hotel
            </button>

            <button
              onClick={() =>
                router.push("/providers/dashboard/signup")
              }
              className="white-button"
            >
              Register as a Provider
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <img src="/logo.png" alt="Rate-It" />
            <p>Discover. Compare. Stay.</p>
            <p>Across East Africa.</p>
          </div>

          <div className="footer-links">
            <button onClick={() => router.push("/about")}>
              About
            </button>

            <button onClick={() => router.push("/privacy")}>
              Privacy Policy
            </button>

            <button onClick={() => router.push("/terms")}>
              Terms and Conditions
            </button>

            <button onClick={() => router.push("/contact")}>
              Contact Us
            </button>

            <button onClick={() => router.push("/hotel/login")}>
              Hotel Login
            </button>

            <button
              onClick={() =>
                router.push("/providers/dashboard/login")
              }
            >
              Provider Login
            </button>

            <button
              onClick={() =>
                router.push("/providers/dashboard/signup")
              }
            >
              Provider Registration
            </button>
          </div>
        </div>

        <div className="copyright">
          © 2026 Rate-It. Discover. Compare. Stay.
        </div>
      </footer>

      {/* RESPONSIVE HOMEPAGE DESIGN */}
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        .rate-home {
          min-height: 100vh;
          background: #ffffff;
          color: #10234f;
          font-family: Arial, Helvetica, sans-serif;
          overflow: hidden;
        }

        .site-header {
          position: relative;
          z-index: 10;
          background: #ffffff;
          border-bottom: 1px solid #e5eaf2;
          box-shadow: 0 3px 14px rgba(10, 35, 80, 0.06);
        }

        .header-inner {
          max-width: 1500px;
          margin: 0 auto;
          min-height: 110px;
          padding: 10px 35px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 22px;
        }

        .logo-button {
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
          flex-shrink: 0;
        }

        .site-logo {
          width: auto;
          height: 83px;
          max-width: 210px;
          object-fit: contain;
          display: block;
        }

        .main-nav {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          flex: 1;
        }

        .nav-link {
          border: none;
          background: transparent;
          color: #0a2050;
          font-size: 15px;
          font-weight: 700;
          padding: 13px 15px;
          border-radius: 28px;
          cursor: pointer;
          white-space: nowrap;
        }

        .nav-link:hover,
        .nav-link.active {
          background: #0750b5;
          color: #ffffff;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 15px;
          flex-shrink: 0;
        }

        .search-icon {
          border: none;
          background: transparent;
          color: #08245c;
          font-size: 34px;
          cursor: pointer;
          line-height: 1;
        }

        .login-button {
          background: #0750b5;
          color: #ffffff;
          border: none;
          border-radius: 35px;
          padding: 14px 22px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }

        .login-button span {
          font-size: 20px;
          margin-right: 8px;
        }

        .hero-section {
          position: relative;
          min-height: 590px;
          padding: 35px 35px 55px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: #173a75;
        }

        .hero-image {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0;
          transition: opacity 1.5s ease-in-out;
          z-index: 0;
        }

        .hero-image-active {
          opacity: 1;
        }

        .hero-overlay {
          position: absolute;
          inset: 0;
          z-index: 1;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0.15) 0%,
            rgba(255, 255, 255, 0.05) 42%,
            rgba(4, 27, 67, 0.28) 100%
          );
        }

        .hero-content {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
        }

        .hero-heading {
          text-align: center;
          margin: 0 auto 32px;
          color: #071e54;
          text-shadow: 0 1px 8px rgba(255, 255, 255, 0.55);
        }

        .hero-heading h1 {
          margin: 0;
          font-size: clamp(38px, 5.4vw, 76px);
          line-height: 1.1;
          font-weight: 900;
          color: #071e54;
        }

        .hero-tagline {
          font-size: clamp(23px, 3.3vw, 45px);
          font-style: italic;
          font-weight: 800;
          margin: 5px 0 0;
          color: #071e54;
        }

        .gold-line {
          width: 230px;
          height: 8px;
          background: #edbb18;
          border-radius: 50%;
          margin: 15px auto;
          transform: skewX(-20deg);
        }

        .hero-location {
          font-size: clamp(17px, 2vw, 25px);
          font-weight: 800;
          margin: 0;
          color: #09265c;
        }

        .hero-services {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 22px;
          flex-wrap: wrap;
          margin: 135px auto 20px;
        }

        .hero-service-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-width: 185px;
          padding: 15px 23px;
          background: #0750b5;
          color: #ffffff;
          border: 2px solid rgba(255, 255, 255, 0.8);
          border-radius: 35px;
          font-size: 18px;
          font-weight: 800;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
          cursor: pointer;
          transition: transform 0.2s, background 0.2s;
        }

        .hero-service-button:hover {
          background: #063b89;
          transform: translateY(-3px);
        }

        .hero-service-button span {
          font-size: 24px;
        }

        .hotel-search {
          background: #ffffff;
          border-radius: 24px;
          padding: 12px;
          display: grid;
          grid-template-columns: 1.35fr 1fr 1fr 0.75fr 1.15fr;
          align-items: center;
          gap: 0;
          box-shadow: 0 10px 35px rgba(0, 0, 0, 0.23);
          max-width: 1400px;
          margin: 0 auto;
        }

        .search-field {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 10px 17px;
          border-right: 1px solid #e5e7eb;
        }

        .field-icon {
          color: #0750b5;
          font-size: 26px;
          flex-shrink: 0;
        }

        .field-content {
          display: flex;
          flex-direction: column;
          min-width: 0;
          width: 100%;
          gap: 4px;
        }

        .field-content label {
          font-size: 15px;
          color: #10234f;
          font-weight: 800;
        }

        .field-content input,
        .field-content select {
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: #475569;
          font-size: 14px;
          font-family: inherit;
        }

        .search-hotels-button {
          background: #0750b5;
          color: #ffffff;
          border: none;
          border-radius: 35px;
          padding: 18px 20px;
          font-size: 20px;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.2s;
        }

        .search-hotels-button:hover {
          background: #063b89;
        }

        .search-hotels-button span {
          font-size: 25px;
          margin-right: 8px;
        }

        .slide-indicators {
          display: flex;
          justify-content: center;
          gap: 7px;
          margin-top: 18px;
        }

        .slide-dot {
          width: 8px;
          height: 8px;
          border-radius: 20px;
          border: none;
          padding: 0;
          background: rgba(255, 255, 255, 0.7);
          cursor: pointer;
        }

        .slide-dot-active {
          width: 24px;
          background: #ffffff;
        }

        .trust-strip {
          background: #073b91;
          color: #ffffff;
          padding: 25px 30px;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          max-width: 100%;
          align-items: center;
        }

        .trust-item {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          min-height: 60px;
          padding: 5px 15px;
          border-right: 2px solid rgba(255, 255, 255, 0.7);
        }

        .trust-item:last-child {
          border-right: none;
        }

        .trust-item span {
          font-size: 37px;
        }

        .trust-item strong {
          font-size: 17px;
          line-height: 1.35;
        }

        .provider-announcement {
          max-width: 1250px;
          margin: 45px auto;
          padding: 30px;
          border-radius: 17px;
          background: #edf5ff;
          border: 1px solid #d4e4fa;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
        }

        .provider-announcement h2 {
          color: #09265c;
          font-size: 25px;
          margin: 8px 0;
        }

        .provider-announcement p:not(.eyebrow) {
          color: #52627c;
          line-height: 1.6;
          margin: 0;
        }

        .content-section {
          max-width: 1250px;
          margin: 0 auto;
          padding: 65px 25px;
        }

        .light-section,
        .advertising-section {
          max-width: none;
          padding-left: max(25px, calc((100% - 1200px) / 2));
          padding-right: max(25px, calc((100% - 1200px) / 2));
          background: #f7faff;
        }

        .section-heading {
          margin-bottom: 35px;
        }

        .section-heading h2 {
          font-size: clamp(26px, 3vw, 36px);
          color: #09265c;
          margin: 9px 0;
        }

        .section-heading p:not(.eyebrow) {
          color: #64748b;
          line-height: 1.7;
          font-size: 16px;
        }

        .eyebrow {
          color: #0750b5;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin: 0;
        }

        .service-grid,
        .country-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 22px;
        }

        .service-card,
        .country-card {
          text-align: left;
          padding: 27px;
          border: 1px solid #e1e8f2;
          border-radius: 15px;
          background: #ffffff;
          box-shadow: 0 5px 18px rgba(15, 45, 90, 0.05);
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .service-card:hover,
        .country-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(15, 45, 90, 0.1);
        }

        .service-icon {
          display: block;
          font-size: 40px;
          margin-bottom: 15px;
        }

        .service-card h3,
        .country-card h3 {
          color: #10234f;
          font-size: 21px;
          margin: 0 0 12px;
        }

        .service-card p,
        .country-card p {
          color: #64748b;
          line-height: 1.7;
          font-size: 15px;
          margin: 0;
        }

        .service-action {
          display: inline-block;
          margin-top: 20px;
          color: #0750b5;
          font-weight: 800;
        }

        .country-flag {
          font-size: 39px;
        }

        .provider-register-box {
          background: #ffffff;
          border: 1px solid #dce8f7;
          border-radius: 16px;
          padding: 30px;
          margin-top: 35px;
          text-align: center;
        }

        .provider-register-box h3 {
          font-size: 24px;
          color: #09265c;
          margin: 0 0 10px;
        }

        .provider-register-box p {
          color: #64748b;
          line-height: 1.7;
        }

        .register-actions {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .blue-button {
          display: inline-block;
          padding: 14px 23px;
          background: #0750b5;
          color: #ffffff;
          border: none;
          border-radius: 9px;
          font-weight: 800;
          font-size: 15px;
          cursor: pointer;
          text-decoration: none;
        }

        .blue-button:hover {
          background: #063b89;
        }

        .outline-button {
          padding: 13px 22px;
          border: 1px solid #0750b5;
          background: #ffffff;
          color: #0750b5;
          border-radius: 9px;
          font-weight: 800;
          font-size: 15px;
          cursor: pointer;
        }

        .free-listing {
          color: #15803d !important;
          font-weight: 800;
          margin-top: 20px;
        }

        .full-button {
          width: 100%;
          margin-top: 20px;
        }

        .provider-banner {
          background: #073b91;
          color: #ffffff;
          padding: 55px 25px;
        }

        .provider-banner-inner {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 30px;
          flex-wrap: wrap;
        }

        .provider-banner h2 {
          font-size: 30px;
          margin: 0 0 12px;
        }

        .provider-banner p {
          color: #e0eaff;
          line-height: 1.7;
          max-width: 700px;
          margin: 0;
        }

        .white-button {
          padding: 13px 21px;
          background: #ffffff;
          color: #073b91;
          border: none;
          border-radius: 8px;
          font-weight: 800;
          cursor: pointer;
        }

        .site-footer {
          background: #ffffff;
          border-top: 1px solid #e5eaf2;
          padding: 40px 25px 20px;
        }

        .footer-inner {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 30px;
          flex-wrap: wrap;
        }

        .footer-brand img {
          width: auto;
          height: 65px;
          max-width: 180px;
          object-fit: contain;
        }

        .footer-brand p {
          color: #64748b;
          margin: 5px 0;
        }

        .footer-links {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
        }

        .footer-links button {
          border: none;
          background: transparent;
          color: #0750b5;
          font-weight: 700;
          cursor: pointer;
          font-size: 14px;
        }

        .copyright {
          max-width: 1200px;
          margin: 30px auto 0;
          padding-top: 18px;
          border-top: 1px solid #e5eaf2;
          text-align: center;
          color: #64748b;
          font-size: 14px;
        }

        /* ADVERTISING */

        .advertising-card {
          display: grid;
          grid-template-columns: 1fr 1fr;
          align-items: center;
          gap: 25px;
          padding: 20px;
          background: #ffffff;
          border: 1px solid #e1e8f2;
          border-radius: 16px;
          box-shadow: 0 7px 25px rgba(15, 45, 90, 0.06);
        }

        .advertising-gallery {
          min-width: 0;
        }

        .advertising-main-image {
          display: block;
          width: 100%;
          height: 350px;
          object-fit: cover;
          border-radius: 12px;
          background: #e5e7eb;
        }

        .advertising-thumbnails {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          margin-top: 12px;
        }

        .thumbnail {
          flex: 0 0 65px;
          height: 60px;
          padding: 0;
          border: 2px solid transparent;
          border-radius: 7px;
          overflow: hidden;
          background: #e5e7eb;
          cursor: pointer;
        }

        .active-thumbnail {
          border-color: #0750b5;
        }

        .thumbnail img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .advertising-details {
          padding: 20px;
        }

        .category-label {
          display: inline-block;
          padding: 7px 12px;
          border-radius: 20px;
          background: #edf5ff;
          color: #0750b5;
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .advertising-details h3 {
          color: #09265c;
          font-size: 30px;
          line-height: 1.3;
          margin: 18px 0 12px;
        }

        .advertising-details p {
          color: #64748b;
          line-height: 1.7;
          font-size: 16px;
        }

        .advertising-link {
          margin-top: 15px;
        }

        .ad-indicators {
          display: flex;
          justify-content: center;
          gap: 9px;
          margin-top: 22px;
        }

        .ad-dot {
          width: 9px;
          height: 9px;
          border: none;
          border-radius: 20px;
          background: #cbd5e1;
          cursor: pointer;
        }

        .ad-dot-active {
          width: 25px;
          background: #0750b5;
        }

        @media (max-width: 1100px) {
          .header-inner {
            flex-wrap: wrap;
            justify-content: center;
          }

          .main-nav {
            order: 3;
            flex-basis: 100%;
          }

          .service-grid,
          .country-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .hotel-search {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }

          .search-field {
            border-right: none;
            border-bottom: 1px solid #e5e7eb;
          }

          .search-hotels-button {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 700px) {
          .header-inner {
            padding: 12px 15px;
            gap: 10px;
          }

          .site-logo {
            height: 58px;
            max-width: 160px;
          }

          .main-nav {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 5px;
            width: 100%;
          }

          .nav-link {
            padding: 9px 4px;
            font-size: 12px;
          }

          .header-actions {
            width: 100%;
            justify-content: center;
          }

          .login-button {
            padding: 11px 19px;
          }

          .hero-section {
            min-height: 780px;
            padding: 35px 13px 30px;
          }

          .hero-overlay {
            background: linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.55),
              rgba(255, 255, 255, 0.2) 45%,
              rgba(4, 27, 67, 0.38)
            );
          }

          .hero-heading {
            margin-bottom: 20px;
          }

          .hero-heading h1 {
            font-size: 36px;
          }

          .hero-tagline {
            font-size: 24px;
          }

          .gold-line {
            width: 160px;
          }

          .hero-services {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
            margin: 90px auto 17px;
          }

          .hero-service-button {
            min-width: 0;
            padding: 13px 7px;
            gap: 5px;
            font-size: 13px;
            border-radius: 30px;
          }

          .hero-service-button span {
            font-size: 19px;
          }

          .hotel-search {
            grid-template-columns: 1fr;
            padding: 12px;
            border-radius: 16px;
          }

          .search-field {
            padding: 12px 8px;
          }

          .search-hotels-button {
            grid-column: auto;
            padding: 14px;
            font-size: 17px;
          }

          .trust-strip {
            grid-template-columns: repeat(2, 1fr);
            padding: 18px 8px;
            gap: 10px 0;
          }

          .trust-item {
            justify-content: flex-start;
            padding: 10px;
            gap: 9px;
            border-right: none;
          }

          .trust-item:nth-child(odd) {
            border-right: 1px solid rgba(255, 255, 255, 0.5);
          }

          .trust-item span {
            font-size: 27px;
          }

          .trust-item strong {
            font-size: 12px;
          }

          .provider-announcement {
            margin: 25px 13px;
            padding: 23px;
            display: block;
          }

          .provider-announcement h2 {
            font-size: 22px;
          }

          .provider-announcement .blue-button {
            margin-top: 18px;
            width: 100%;
          }

          .content-section {
            padding: 45px 15px;
          }

          .service-grid,
          .country-grid {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .service-card,
          .country-card {
            padding: 22px;
          }

          .advertising-card {
            grid-template-columns: 1fr;
            padding: 12px;
          }

          .advertising-main-image {
            height: 250px;
          }

          .advertising-details {
            padding: 12px;
          }

          .advertising-details h3 {
            font-size: 24px;
          }

          .provider-banner {
            padding: 40px 18px;
          }

          .provider-banner h2 {
            font-size: 24px;
          }

          .provider-banner-inner {
            display: block;
          }

          .provider-banner .register-actions {
            margin-top: 22px;
          }

          .white-button {
            width: 100%;
          }

          .footer-inner {
            flex-direction: column;
            align-items: flex-start;
          }

          .footer-links {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
          }

          .footer-links button {
            text-align: left;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}