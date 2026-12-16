"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

type Hotel = {
  id: number;
  user_id: string | null;
  hotel_name: string;
  location: string | null;
  description: string | null;
  country: string | null;
  verification_status?: string | null;
};

type HotelPhoto = {
  id: number;
  image_url: string;
};

type Room = {
  id: number;
  hotel_id: number;
  room_name: string | null;
  description: string | null;
  price: number | null;
  available_rooms: number | null;
  created_at: string;
};

type Review = {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
};

export default function HotelDetailsPage() {
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [photos, setPhotos] = useState<HotelPhoto[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [roomErrorMessage, setRoomErrorMessage] = useState("");
  const [previousCountry, setPreviousCountry] = useState("");

  const [messageText, setMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [loggedInUserId, setLoggedInUserId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPreviousCountry(params.get("country") || "");

    async function loadHotel() {
      try {
        const parts = window.location.pathname.split("/").filter(Boolean);
        const hotelIdFromUrl = parts[parts.length - 1];

        if (!hotelIdFromUrl) {
          setErrorMessage("Hotel ID is missing from the URL.");
          setLoading(false);
          setRoomsLoading(false);
          setReviewsLoading(false);
          return;
        }

        const numericHotelId = Number(hotelIdFromUrl);

        if (!Number.isFinite(numericHotelId)) {
          setErrorMessage(`Invalid hotel ID: ${hotelIdFromUrl}`);
          setLoading(false);
          setRoomsLoading(false);
          setReviewsLoading(false);
          return;
        }

        const { data: hotelData, error: hotelError } = await supabase
          .from("hotels")
          .select(
            "id, user_id, hotel_name, location, description, country, verification_status"
          )
          .eq("id", numericHotelId)
          .maybeSingle();

        if (hotelError) {
          setErrorMessage(`Hotel error: ${hotelError.message}`);
          setLoading(false);
          setRoomsLoading(false);
          setReviewsLoading(false);
          return;
        }

        if (!hotelData) {
          setErrorMessage(`No hotel was found with ID ${numericHotelId}.`);
          setLoading(false);
          setRoomsLoading(false);
          setReviewsLoading(false);
          return;
        }

        setHotel(hotelData as Hotel);

        const { data: photoData, error: photoError } = await supabase
          .from("hotel_photos")
          .select("id, image_url")
          .eq("hotel_id", numericHotelId)
          .order("created_at", { ascending: false });

        if (!photoError) {
          setPhotos(photoData || []);
        } else {
          console.error("Photo error:", photoError);
        }

        const { data: roomData, error: roomError } = await supabase
          .from("rooms")
          .select(
            "id, hotel_id, room_name, description, price, available_rooms, created_at"
          )
          .eq("hotel_id", numericHotelId)
          .order("created_at", { ascending: false });

        if (roomError) {
          setRoomErrorMessage(`Room loading error: ${roomError.message}`);
          setRooms([]);
        } else {
          setRooms(roomData || []);
        }

        setRoomsLoading(false);

        const { data: reviewData, error: reviewError } = await supabase
          .from("reviews")
          .select("id, rating, review_text, created_at")
          .eq("service_type", "hotel")
          .eq("service_id", String(numericHotelId))
          .eq("status", "approved")
          .order("created_at", { ascending: false });

        if (reviewError) {
          console.error("Review loading error:", reviewError);
          setReviews([]);
        } else {
          setReviews((reviewData || []) as Review[]);
        }

        setReviewsLoading(false);

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          setLoggedInUserId(user.id);
        }

        setLoading(false);
      } catch (error) {
        console.error("Unexpected error:", error);
        setErrorMessage("Something went wrong while loading the hotel.");
        setLoading(false);
        setRoomsLoading(false);
        setReviewsLoading(false);
      }
    }

    loadHotel();
  }, []);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessageError("");
    setMessageSuccess(false);

    if (!messageText.trim()) {
      setMessageError("Please enter a message.");
      return;
    }

    if (!hotel?.user_id) {
      setMessageError("The hotel provider account could not be identified.");
      return;
    }

    setSendingMessage(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessageError("Please sign in before messaging this provider.");
        setSendingMessage(false);
        return;
      }

      if (user.id === hotel.user_id) {
        setMessageError("You cannot message your own hotel.");
        setSendingMessage(false);
        return;
      }

      const conversationId = crypto.randomUUID();

      const { error: insertError } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          receiver_id: hotel.user_id,
          service_type: "hotel",
          service_id: String(hotel.id),
          message: messageText.trim(),
        });

      if (insertError) {
        setMessageError(insertError.message);
        setSendingMessage(false);
        return;
      }

      setMessageText("");
      setMessageSuccess(true);
      setSendingMessage(false);
    } catch (error) {
      console.error("Message sending error:", error);
      setMessageError("Something went wrong while sending your message.");
      setSendingMessage(false);
    }
  }

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  const isVerified =
    hotel?.verification_status?.toLowerCase() === "approved";

  const backToHotelsUrl = previousCountry
    ? `/hotels?country=${encodeURIComponent(previousCountry)}`
    : "/hotels";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-5">
        <div className="rounded-xl border bg-white p-10 text-center">
          <h2 className="text-xl font-bold">Loading hotel...</h2>
          <p className="mt-2 text-gray-600">
            Please wait while we load the hotel information.
          </p>
        </div>
      </main>
    );
  }

  if (!hotel) {
    return (
      <main className="min-h-screen bg-gray-50 p-5 sm:p-10">
        <div className="mx-auto max-w-2xl rounded-xl border bg-white p-10 text-center">
          <h1 className="text-2xl font-bold">Hotel could not be loaded</h1>
          <p className="mt-4 text-red-700">{errorMessage}</p>
          <Link
            href={backToHotelsUrl}
            className="mt-6 inline-block rounded-lg bg-black px-5 py-3 text-white"
          >
            Back to Hotels
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 font-sans">
      <header className="border-b bg-white px-5 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Link href="/" className="text-2xl font-bold text-black">
            Rate-It
          </Link>

          <Link href={backToHotelsUrl} className="text-gray-700 hover:underline">
            ← Back to Hotels
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          {photos.length > 0 ? (
            <div
              className="grid gap-1 bg-gray-100"
              style={{
                gridTemplateColumns:
                  photos.length === 1
                    ? "1fr"
                    : "repeat(auto-fit, minmax(250px, 1fr))",
              }}
            >
              {photos.map((photo) => (
                <img
                  key={photo.id}
                  src={photo.image_url}
                  alt={hotel.hotel_name}
                  className="block h-72 w-full object-cover"
                />
              ))}
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center bg-gray-100 text-lg text-gray-500">
              Hotel photo
            </div>
          )}

          <div className="p-6 sm:p-9">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold">{hotel.hotel_name}</h1>

              {isVerified && (
                <span
                  title="This hotel has been verified by Rate-It"
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-sm font-semibold text-blue-700"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="#2563eb"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.03 7.97a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06 0l-2.5-2.5a.75.75 0 1 1 1.06-1.06L11 13.94l3.97-3.97a.75.75 0 0 1 1.06 0Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>Verified</span>
                </span>
              )}
            </div>

            <p className="mt-3 text-gray-600">
              📍 {hotel.location || "Location not provided"}
              {hotel.country ? `, ${hotel.country}` : ""}
            </p>

            <hr className="my-7 border-gray-200" />

            <h2 className="text-xl font-bold">About this hotel</h2>
            <p className="mt-3 whitespace-pre-wrap leading-7 text-gray-600">
              {hotel.description || "Discover this hotel on Rate-It."}
            </p>

            <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 p-6">
              <h2 className="text-xl font-bold">Contact the hotel</h2>
              <p className="mt-2 text-gray-700">
                Have a question about this hotel? Send a message directly to
                the provider.
              </p>

              {!loggedInUserId ? (
                <div className="mt-5">
                  <Link
                    href="/login"
                    className="inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
                  >
                    Sign in to message provider
                  </Link>
                </div>
              ) : loggedInUserId === hotel.user_id ? (
                <p className="mt-5 font-medium text-gray-700">
                  This is your hotel listing.
                </p>
              ) : (
                <form onSubmit={sendMessage} className="mt-5 space-y-4">
                  <textarea
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    placeholder="Write your message to the hotel provider..."
                    rows={4}
                    maxLength={3000}
                    required
                    className="w-full rounded-lg border border-gray-300 bg-white p-4 outline-none focus:border-blue-600"
                  />

                  {messageError && (
                    <p className="text-sm font-medium text-red-700">
                      {messageError}
                    </p>
                  )}

                  {messageSuccess && (
                    <div className="rounded-lg bg-green-100 p-4 text-green-800">
                      Your message has been sent successfully.
                      <Link
                        href="/customer/messages"
                        className="ml-2 font-bold underline"
                      >
                        View Messages
                      </Link>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={sendingMessage}
                    className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-gray-400"
                  >
                    {sendingMessage ? "Sending..." : "Message Provider"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <section className="mt-9 rounded-xl border bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-bold">Customer Reviews</h2>

          {reviewsLoading ? (
            <p className="mt-4 text-gray-600">Loading customer reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="mt-4 text-gray-600">
              No approved customer reviews yet. Be the first to share your
              experience after completing a booking.
            </p>
          ) : (
            <>
              <div className="mt-4 border-b pb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-3xl font-bold">
                    {averageRating.toFixed(1)}
                  </span>
                  <span className="text-xl tracking-wide text-yellow-500">
                    {"★".repeat(Math.round(averageRating))}
                    {"☆".repeat(5 - Math.round(averageRating))}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Based on {reviews.length} approved review
                  {reviews.length === 1 ? "" : "s"}
                </p>
              </div>

              <div className="mt-5 space-y-5">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="border-b pb-5 last:border-b-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">Verified guest</span>
                      <span className="text-sm text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div
                      className="mt-2 text-lg tracking-wide text-yellow-500"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </div>

                    {review.review_text && (
                      <p className="mt-2 whitespace-pre-wrap leading-7 text-gray-700">
                        {review.review_text}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="mt-9">
          <h2 className="mb-5 text-2xl font-bold">Available rooms</h2>

          {roomsLoading ? (
            <div className="rounded-xl border bg-white p-8 text-gray-600">
              Loading available rooms...
            </div>
          ) : roomErrorMessage ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-red-700">
              <h3 className="font-bold">Could not load rooms</h3>
              <p className="mt-2">{roomErrorMessage}</p>
            </div>
          ) : rooms.length === 0 ? (
            <div className="rounded-xl border bg-white p-8 text-gray-600">
              No rooms are currently listed for this hotel.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => {
                const unavailable =
                  room.available_rooms !== null &&
                  room.available_rooms <= 0;

                return (
                  <article
                    key={room.id}
                    className="rounded-xl border bg-white p-6 shadow-sm"
                  >
                    <h3 className="text-xl font-bold">
                      {room.room_name || "Room"}
                    </h3>

                    {room.description && (
                      <p className="mt-3 leading-6 text-gray-600">
                        {room.description}
                      </p>
                    )}

                    <p className="mt-5 text-xl font-bold">
                      {room.price !== null
                        ? `${Number(room.price).toLocaleString()} per night`
                        : "Price not provided"}
                    </p>

                    <p
                      className={`mt-2 font-semibold ${
                        unavailable ? "text-red-700" : "text-green-700"
                      }`}
                    >
                      {room.available_rooms !== null
                        ? unavailable
                          ? "No rooms available"
                          : `${room.available_rooms} room${
                              room.available_rooms === 1 ? "" : "s"
                            } available`
                        : "Availability not provided"}
                    </p>

                    <Link
                      href={`/hotels/${hotel.id}/book?room=${room.id}`}
                      aria-disabled={unavailable}
                      className={`mt-5 block rounded-lg px-4 py-3 text-center font-bold text-white ${
                        unavailable
                          ? "pointer-events-none bg-gray-400"
                          : "bg-black hover:bg-gray-800"
                      }`}
                    >
                      Book Now
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}