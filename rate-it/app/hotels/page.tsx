"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Hotel = {
  id: number;
  hotel_name: string;
  location: string | null;
  description: string | null;
  verification_status: string | null;
  country: string | null;
};

type HotelPhoto = {
  id: number;
  hotel_id: number;
  image_url: string;
};

type HotelReview = {
  id: string;
  service_id: string;
  rating: number;
};

const countries = [
  "Uganda",
  "Kenya",
  "Tanzania",
  "Rwanda",
  "Ethiopia",
];

export default function HotelsPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [photos, setPhotos] = useState<HotelPhoto[]>([]);
  const [reviews, setReviews] = useState<HotelReview[]>([]);
  const [featuredHotelIds, setFeaturedHotelIds] = useState<number[]>([]);
  const [savedHotelIds, setSavedHotelIds] = useState<string[]>([]);
  const [savingHotelIds, setSavingHotelIds] = useState<string[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSearch(params.get("destination") || "");
    setCountry(params.get("country") || "");
  }, []);

  useEffect(() => {
    async function loadCatalogData() {
      setLoading(true);

      try {
        const [
          { data: hotelsData, error: hotelsError },
          { data: photosData, error: photosError },
          { data: reviewsData, error: reviewsError },
          premiumResponse,
          {
            data: { user },
          },
        ] = await Promise.all([
          supabase
            .from("hotels")
            .select(
              "id, hotel_name, location, description, verification_status, country"
            )
            .order("created_at", { ascending: false }),

          supabase
            .from("hotel_photos")
            .select("id, hotel_id, image_url"),

          supabase
            .from("reviews")
            .select("id, service_id, rating")
            .eq("service_type", "hotel")
            .eq("status", "approved"),

          fetch("/api/premium/featured-hotels", {
            cache: "no-store",
          }),

          supabase.auth.getUser(),
        ]);

        if (hotelsError) throw hotelsError;
        if (photosError) throw photosError;

        if (reviewsError) {
          console.error("Could not load hotel reviews:", reviewsError);
        } else {
          setReviews((reviewsData || []) as HotelReview[]);
        }

        const uniqueHotels: Hotel[] = [];
        const seenHotels = new Set<string>();

        for (const hotel of hotelsData || []) {
          const hotelKey = [
            hotel.hotel_name?.trim().toLowerCase() || "",
            hotel.location?.trim().toLowerCase() || "",
            hotel.country?.trim().toLowerCase() || "",
          ].join("|");

          if (!seenHotels.has(hotelKey)) {
            seenHotels.add(hotelKey);
            uniqueHotels.push(hotel as Hotel);
          }
        }

        setHotels(uniqueHotels);
        setPhotos((photosData || []) as HotelPhoto[]);

        if (user) {
          setCurrentUserId(user.id);

          const { data: savedItems, error: savedError } = await supabase
            .from("saved_items")
            .select("service_id")
            .eq("user_id", user.id)
            .eq("service_type", "hotel");

          if (savedError) {
            console.error("Could not load saved hotels:", savedError);
          } else {
            setSavedHotelIds(
              (savedItems || []).map((item) => String(item.service_id))
            );
          }
        }

        if (premiumResponse.ok) {
          const premiumData = await premiumResponse.json();

          setFeaturedHotelIds(
            Array.isArray(premiumData.hotelIds)
              ? premiumData.hotelIds.map(Number)
              : []
          );
        } else {
          console.error("Could not load Premium hotel listings.");
          setFeaturedHotelIds([]);
        }
      } catch (error) {
        console.error("Catalog synchronization failed:", error);
      } finally {
        setLoading(false);
      }
    }

    loadCatalogData();
  }, []);

  async function toggleSavedHotel(hotelId: number) {
    const id = String(hotelId);

    if (savingHotelIds.includes(id)) return;

    setSavingHotelIds((current) => [...current, id]);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        window.location.href = "/login";
        return;
      }

      setCurrentUserId(user.id);

      const isSaved = savedHotelIds.includes(id);

      if (isSaved) {
        const { error } = await supabase
          .from("saved_items")
          .delete()
          .eq("user_id", user.id)
          .eq("service_type", "hotel")
          .eq("service_id", id);

        if (error) throw error;

        setSavedHotelIds((current) =>
          current.filter((savedId) => savedId !== id)
        );
      } else {
        const { error } = await supabase
          .from("saved_items")
          .insert({
            user_id: user.id,
            service_type: "hotel",
            service_id: id,
          });

        if (error) throw error;

        setSavedHotelIds((current) => [...current, id]);
      }
    } catch (error: any) {
      console.error("Could not update saved hotel:", error);
      alert(error.message || "Could not update your saved hotels. Please try again.");
    } finally {
      setSavingHotelIds((current) =>
        current.filter((savedId) => savedId !== id)
      );
    }
  }

  const searchText = search.trim().toLowerCase();
  const selectedCountry = country.trim().toLowerCase();

  const filteredHotels = hotels
    .filter((hotel) => {
      if (selectedCountry) {
        const hotelCountry = (hotel.country || "").trim().toLowerCase();
        const hotelLocation = (hotel.location || "").trim().toLowerCase();

        const matchesCountry = hotelCountry
          ? hotelCountry === selectedCountry
          : hotelLocation === selectedCountry ||
            hotelLocation.endsWith(`, ${selectedCountry}`);

        if (!matchesCountry) return false;
      }

      if (!searchText) return true;

      return (
        hotel.hotel_name?.toLowerCase().includes(searchText) ||
        hotel.location?.toLowerCase().includes(searchText) ||
        hotel.description?.toLowerCase().includes(searchText)
      );
    })
    .sort((a, b) => {
      const aPremium = featuredHotelIds.includes(a.id);
      const bPremium = featuredHotelIds.includes(b.id);

      if (aPremium === bPremium) return 0;
      return aPremium ? -1 : 1;
    });

  function getHotelImage(hotelId: number) {
    const foundPhoto = photos.find(
      (photo) => photo.hotel_id === hotelId
    );

    return foundPhoto
      ? foundPhoto.image_url
      : "https://images.unsplash.com/photo-1566073771259-6a8506099945";
  }

  function getHotelReviews(hotelId: number) {
    return reviews.filter(
      (review) => review.service_id === String(hotelId)
    );
  }

  function getAverageRating(hotelReviews: HotelReview[]) {
    if (hotelReviews.length === 0) return 0;

    const total = hotelReviews.reduce(
      (sum, review) => sum + review.rating,
      0
    );

    return total / hotelReviews.length;
  }

  function updateCountry(value: string) {
    setCountry(value);

    const params = new URLSearchParams(window.location.search);

    if (value) {
      params.set("country", value);
    } else {
      params.delete("country");
    }

    const query = params.toString();

    window.history.replaceState(
      {},
      "",
      query ? `/hotels?${query}` : "/hotels"
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f7f7f7",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <head>
        <title>Find Hotels Across East Africa | Rate-It</title>
        <meta
          name="description"
          content="Discover and compare hotels across Uganda, Kenya, Tanzania, Rwanda and Ethiopia. Explore hotel locations and find your next stay with Rate-It."
        />
        <meta name="robots" content="index, follow" />
        <link
          rel="canonical"
          href="https://rate-it-three.vercel.app/hotels"
        />
      </head>

      <header
        style={{
          background: "#fff",
          borderBottom: "1px solid #e5e5e5",
          padding: "18px 30px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "20px",
          flexWrap: "wrap",
        }}
      >
        <Link
          href="/"
          style={{
            textDecoration: "none",
            color: "#000",
            fontSize: "26px",
            fontWeight: "bold",
          }}
        >
          Rate-It
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <Link
            href="/customer/dashboard"
            style={{
              textDecoration: "none",
              color: "#333",
              fontWeight: 600,
            }}
          >
            My Account
          </Link>

          <Link
            href="/login"
            style={{
              textDecoration: "none",
              color: "#333",
              padding: "10px 15px",
            }}
          >
            Sign In
          </Link>
        </div>
      </header>

      <section
        style={{
          background: "#000",
          color: "#fff",
          padding: "45px 20px",
          textAlign: "center",
        }}
      >
        <h1 style={{ fontSize: "34px", margin: "0 0 10px" }}>
          {country
            ? `Hotels in ${country}`
            : search
              ? `Hotels in ${search}`
              : "Find your stay"}
        </h1>

        <p style={{ margin: "0 0 25px", color: "#ccc" }}>
          Discover and compare hotels on Rate-It
        </p>

        <div
          style={{
            width: "100%",
            maxWidth: "600px",
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <select
            value={country}
            onChange={(event) => updateCountry(event.target.value)}
            style={{
              width: "100%",
              padding: "16px",
              borderRadius: "8px",
              border: "none",
              fontSize: "16px",
              boxSizing: "border-box",
              background: "#fff",
            }}
          >
            <option value="">All countries</option>

            {countries.map((item) => (
              <option key={item} value={item}>
                {item === "Tanzania"
                  ? "Tanzania (including Zanzibar)"
                  : item}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by hotel or destination"
            style={{
              width: "100%",
              padding: "16px",
              borderRadius: "8px",
              border: "none",
              fontSize: "16px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
      </section>

      <section
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "35px 20px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "25px",
            gap: "15px",
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "24px" }}>
            {country
              ? `Hotels in ${country}`
              : search
                ? `Available hotels for ${search}`
                : "Hotels"}
          </h2>

          <span style={{ color: "#666", fontSize: "14px" }}>
            {filteredHotels.length} result
            {filteredHotels.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div
            style={{
              background: "#fff",
              padding: "40px",
              borderRadius: "12px",
              textAlign: "center",
            }}
          >
            Loading hotels...
          </div>
        ) : filteredHotels.length === 0 ? (
          <div
            style={{
              background: "#fff",
              padding: "50px 25px",
              borderRadius: "12px",
              textAlign: "center",
              border: "1px solid #e5e5e5",
            }}
          >
            <h3 style={{ marginBottom: "10px" }}>
              No hotels found{" "}
              {country
                ? `in ${country}`
                : search
                  ? `matching ${search}`
                  : ""}
            </h3>

            <p style={{ color: "#666", margin: 0 }}>
              {country
                ? `There are currently no hotel listings for ${country}. Please check back later.`
                : search
                  ? `There are currently no hotel listings matching ${search}. Try another destination or check back later.`
                  : "Hotels will appear here when they are available."}
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            {filteredHotels.map((hotel) => {
              const isPremium = featuredHotelIds.includes(hotel.id);
              const isSaved = savedHotelIds.includes(String(hotel.id));
              const isSaving = savingHotelIds.includes(String(hotel.id));

              const isVerified =
                (hotel.verification_status || "")
                  .trim()
                  .toLowerCase() === "approved";

              const hotelReviews = getHotelReviews(hotel.id);
              const averageRating = getAverageRating(hotelReviews);

              return (
                <article
                  key={hotel.id}
                  style={{
                    background: "#fff",
                    borderRadius: "12px",
                    overflow: "hidden",
                    border: isPremium
                      ? "2px solid #d4a017"
                      : "1px solid #e5e5e5",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      height: "190px",
                      width: "100%",
                      background: "#e9e9e9",
                      position: "relative",
                    }}
                  >
                    <img
                      src={getHotelImage(hotel.id)}
                      alt={hotel.hotel_name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />

                    {isPremium && (
                      <span
                        style={{
                          position: "absolute",
                          top: "12px",
                          left: "12px",
                          background: "#d4a017",
                          color: "#fff",
                          padding: "7px 12px",
                          borderRadius: "5px",
                          fontSize: "12px",
                          fontWeight: "bold",
                        }}
                      >
                        PREMIUM
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleSavedHotel(hotel.id)}
                      disabled={isSaving}
                      aria-label={
                        isSaved
                          ? `Remove ${hotel.hotel_name} from saved hotels`
                          : `Save ${hotel.hotel_name}`
                      }
                      title={
                        isSaved ? "Remove from Saved" : "Save for later"
                      }
                      style={{
                        position: "absolute",
                        top: "10px",
                        right: "10px",
                        width: "42px",
                        height: "42px",
                        borderRadius: "50%",
                        border: "none",
                        background: "#fff",
                        color: isSaved ? "#e11d48" : "#333",
                        fontSize: "25px",
                        cursor: isSaving ? "wait" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                        opacity: isSaving ? 0.6 : 1,
                      }}
                    >
                      {isSaved ? "♥" : "♡"}
                    </button>
                  </div>

                  <div
                    style={{
                      padding: "20px",
                      display: "flex",
                      flexDirection: "column",
                      flex: 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <h3
                        style={{
                          margin: 0,
                          fontSize: "20px",
                          fontWeight: "bold",
                        }}
                      >
                        {hotel.hotel_name}
                      </h3>

                      {isVerified && (
                        <span
                          title="This hotel has been verified by Rate-It"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            padding: "4px 9px",
                            borderRadius: "999px",
                            fontSize: "12px",
                            fontWeight: "600",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            aria-hidden="true"
                          >
                            <path
                              fill="#2563eb"
                              fillRule="evenodd"
                              d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.03 7.97a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06 0l-2.5-2.5a.75.75 0 1 1 1.06-1.06L11 13.94l3.97-3.97a.75.75 0 0 1 1.06 0Z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Verified
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "7px",
                        marginBottom: "12px",
                      }}
                    >
                      {hotelReviews.length > 0 ? (
                        <>
                          <span
                            style={{
                              color: "#e5a000",
                              fontSize: "19px",
                              letterSpacing: "1px",
                            }}
                          >
                            {"★".repeat(Math.round(averageRating))}
                            {"☆".repeat(5 - Math.round(averageRating))}
                          </span>

                          <strong style={{ fontSize: "14px" }}>
                            {averageRating.toFixed(1)}/5
                          </strong>

                          <span
                            style={{
                              color: "#666",
                              fontSize: "13px",
                            }}
                          >
                            ({hotelReviews.length}{" "}
                            {hotelReviews.length === 1
                              ? "review"
                              : "reviews"})
                          </span>
                        </>
                      ) : (
                        <span
                          style={{
                            color: "#777",
                            fontSize: "13px",
                          }}
                        >
                          No customer reviews yet
                        </span>
                      )}
                    </div>

                    <p
                      style={{
                        margin: "0 0 10px",
                        color: "#666",
                        fontSize: "14px",
                      }}
                    >
                      📍 {hotel.location || "Location not provided"}
                      {hotel.country ? `, ${hotel.country}` : ""}
                    </p>

                    <p
                      style={{
                        color: "#555",
                        fontSize: "14px",
                        lineHeight: "1.5",
                        minHeight: "42px",
                        flex: 1,
                      }}
                    >
                      {hotel.description ||
                        "Discover this hotel on Rate-It."}
                    </p>

                    <Link
                      href={`/hotels/${hotel.id}`}
                      style={{
                        display: "block",
                        textAlign: "center",
                        background: "#000",
                        color: "#fff",
                        textDecoration: "none",
                        padding: "13px",
                        borderRadius: "8px",
                        marginTop: "15px",
                        fontWeight: "bold",
                      }}
                    >
                      View Hotel
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}