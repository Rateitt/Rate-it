"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabase";

type Hotel = {
  id: number;
  hotel_name: string;
  location: string | null;
  country: string | null;
};

type Room = {
  id: number;
  hotel_id: number;
  room_name: string | null;
  description: string | null;
  price: number | null;
  available_rooms: number | null;
};

function getCurrencyFromCountry(
  country: string | null,
  location: string | null
): string | null {
  const value = `${country || ""} ${location || ""}`.toLowerCase();

  if (/\buganda\b/.test(value)) return "UGX";
  if (/\bkenya\b/.test(value)) return "KES";
  if (/\btanzania\b|\bzanzibar\b/.test(value)) return "TZS";
  if (/\brwanda\b/.test(value)) return "RWF";
  if (/\bethiopia\b/.test(value)) return "ETB";

  return null;
}

export default function BookingPage() {
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");

  const [customerId, setCustomerId] = useState<string | null>(null);
  const [currency, setCurrency] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [roomsBooked, setRoomsBooked] = useState(1);

  const [paymentMethod, setPaymentMethod] = useState("pay_at_hotel");

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [bookingId, setBookingId] = useState<number | null>(null);

  const room =
    rooms.find((item) => String(item.id) === selectedRoomId) || null;

  useEffect(() => {
    async function loadBookingInformation() {
      try {
        setLoading(true);
        setErrorMessage("");

        const parts = window.location.pathname.split("/").filter(Boolean);
        const hotelIdFromUrl = parts[parts.length - 2];
        const roomIdFromUrl = new URLSearchParams(
          window.location.search
        ).get("room");

        const hotelId = Number(hotelIdFromUrl);

        if (!hotelIdFromUrl || !Number.isInteger(hotelId) || hotelId <= 0) {
          setErrorMessage("Invalid hotel ID.");
          setLoading(false);
          return;
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          setErrorMessage("Please sign in before making a booking.");
          setLoading(false);
          return;
        }

        setCustomerId(user.id);

        const { data: hotelData, error: hotelError } = await supabase
          .from("hotels")
          .select("id, hotel_name, location, country")
          .eq("id", hotelId)
          .maybeSingle();

        if (hotelError || !hotelData) {
          setErrorMessage(hotelError?.message || "Hotel not found.");
          setLoading(false);
          return;
        }

        setHotel(hotelData);
        setCurrency(
          getCurrencyFromCountry(hotelData.country, hotelData.location)
        );

        const { data: roomData, error: roomError } = await supabase
          .from("rooms")
          .select(
            "id, hotel_id, room_name, description, price, available_rooms"
          )
          .eq("hotel_id", hotelId)
          .order("created_at", { ascending: false });

        if (roomError) {
          setErrorMessage(`Room error: ${roomError.message}`);
          setLoading(false);
          return;
        }

        const availableRoomList = (roomData || []) as Room[];
        setRooms(availableRoomList);

        if (roomIdFromUrl) {
          const matchingRoom = availableRoomList.find(
            (item) => String(item.id) === roomIdFromUrl
          );

          if (matchingRoom) {
            setSelectedRoomId(String(matchingRoom.id));
          }
        } else if (availableRoomList.length > 0) {
          setSelectedRoomId(String(availableRoomList[0].id));
        }

        const { data: customerData } = await supabase
          .from("customers")
          .select("full_name, email, phone")
          .eq("id", user.id)
          .maybeSingle();

        if (customerData) {
          setFullName(customerData.full_name || "");
          setEmail(customerData.email || user.email || "");
          setPhone(customerData.phone || "");
        } else {
          setEmail(user.email || "");
        }

        setLoading(false);
      } catch (error) {
        console.error("Booking page error:", error);
        setErrorMessage("Something went wrong while loading the booking page.");
        setLoading(false);
      }
    }

    loadBookingInformation();
  }, []);

  function calculateNights() {
    if (!checkIn || !checkOut) return 0;

    const start = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${checkOut}T00:00:00`);

    const difference = end.getTime() - start.getTime();

    return difference > 0
      ? Math.round(difference / (1000 * 60 * 60 * 24))
      : 0;
  }

  const nights = calculateNights();

  const pricePerNight =
    room?.price != null ? Number(room.price) : 0;

  const totalPrice = nights * pricePerNight * roomsBooked;

  function formatMoney(amount: number) {
    return currency
      ? `${currency} ${amount.toLocaleString()}`
      : amount.toLocaleString();
  }

  async function handleBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!customerId) {
      setErrorMessage("Please sign in again.");
      return;
    }

    if (!hotel || !room) {
      setErrorMessage("Please select a room.");
      return;
    }

    if (!currency) {
      setErrorMessage("The hotel's country could not be identified.");
      return;
    }

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setErrorMessage("Please complete all your guest details.");
      return;
    }

    if (!checkIn || !checkOut || nights <= 0) {
      setErrorMessage("Please select valid check-in and check-out dates.");
      return;
    }

    if (guests < 1 || roomsBooked < 1) {
      setErrorMessage("Please select valid guest and room quantities.");
      return;
    }

    if (
      room.available_rooms !== null &&
      roomsBooked > room.available_rooms
    ) {
      setErrorMessage(
        `Only ${room.available_rooms} rooms are currently available.`
      );
      return;
    }

    if (paymentMethod !== "pay_at_hotel") {
      setErrorMessage("Please select Pay at Hotel.");
      return;
    }

    setBooking(true);

    try {
      const { error: customerError } = await supabase
        .from("customers")
        .upsert(
          {
            id: customerId,
            full_name: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
          },
          { onConflict: "id" }
        );

      if (customerError) {
        console.error("Customer profile update error:", customerError);
      }

      const { data, error } = await supabase.rpc(
        "create_hotel_booking",
        {
          p_hotel_id: hotel.id,
          p_room_id: room.id,
          p_customer_id: customerId,
          p_customer_name: fullName.trim(),
          p_customer_email: email.trim(),
          p_customer_phone: phone.trim(),
          p_check_in: checkIn,
          p_check_out: checkOut,
          p_guests: guests,
          p_rooms_booked: roomsBooked,
          p_price_per_night: pricePerNight,
          p_total_price: totalPrice,
          p_currency: currency,
        }
      );

      if (error) {
        console.error("Booking creation error:", error);

        setErrorMessage(
          error.message.includes("Not enough rooms available")
            ? "Sorry, there are not enough rooms available. Please reduce the quantity or choose another room."
            : `Booking could not be created: ${error.message}`
        );

        setBooking(false);
        return;
      }

      const newBookingId = Number(data);

      if (!Number.isFinite(newBookingId)) {
        setErrorMessage(
          "The booking response was invalid. Please check your bookings before trying again."
        );
        setBooking(false);
        return;
      }

      setBookingId(newBookingId);

      setRooms((previousRooms) =>
        previousRooms.map((item) =>
          item.id === room.id && item.available_rooms !== null
            ? {
                ...item,
                available_rooms: Math.max(
                  0,
                  item.available_rooms - roomsBooked
                ),
              }
            : item
        )
      );

      setSuccessMessage(
        "Your booking request has been created successfully. Payment will be made directly to the hotel."
      );
    } catch (error) {
      console.error("Unexpected booking error:", error);
      setErrorMessage("Something went wrong while creating your booking.");
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return (
      <main style={{ padding: 40, textAlign: "center" }}>
        Loading booking...
      </main>
    );
  }

  if (!hotel) {
    return (
      <main style={{ padding: 40, textAlign: "center" }}>
        <h1>Booking unavailable</h1>
        <p>{errorMessage || "Hotel not found."}</p>
        <Link href="/hotels">Back to Hotels</Link>
      </main>
    );
  }

  if (successMessage) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#f7f7f7",
          padding: "40px 20px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: 650,
            margin: "0 auto",
            background: "#ffffff",
            padding: 35,
            borderRadius: 14,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 50 }}>✓</div>
          <h1>Booking Confirmed</h1>
          <p>{successMessage}</p>

          <h3>Booking ID: #{bookingId}</h3>

          <div
            style={{
              background: "#f7f7f7",
              padding: 20,
              borderRadius: 10,
              textAlign: "left",
              lineHeight: 1.9,
            }}
          >
            <p><strong>Guest:</strong> {fullName}</p>
            <p><strong>Email:</strong> {email}</p>
            <p><strong>Phone:</strong> {phone}</p>
            <p><strong>Hotel:</strong> {hotel.hotel_name}</p>
            <p><strong>Country:</strong> {hotel.country || "Not provided"}</p>
            <p><strong>Room:</strong> {room?.room_name}</p>
            <p><strong>Check-in:</strong> {checkIn}</p>
            <p><strong>Check-out:</strong> {checkOut}</p>
            <p><strong>Guests:</strong> {guests}</p>
            <p><strong>Rooms:</strong> {roomsBooked}</p>
            <p><strong>Nights:</strong> {nights}</p>
            <p><strong>Total:</strong> {formatMoney(totalPrice)}</p>
            <p><strong>Payment:</strong> Pay at hotel</p>
            <p><strong>Payment status:</strong> Unpaid</p>
          </div>

          <Link
            href="/hotels"
            style={{
              display: "inline-block",
              marginTop: 25,
              background: "#000",
              color: "#fff",
              padding: "13px 25px",
              borderRadius: 8,
              textDecoration: "none",
              fontWeight: "bold",
            }}
          >
            Back to Hotels
          </Link>
        </div>
      </main>
    );
  }

  if (rooms.length === 0) {
    return (
      <main
        style={{
          minHeight: "100vh",
          padding: 40,
          textAlign: "center",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <h1>No rooms available</h1>
        <p>This hotel has not added any rooms yet.</p>
        <Link href={`/hotels/${hotel.id}`}>Back to Hotel</Link>
      </main>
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
      <header
        style={{
          background: "#fff",
          borderBottom: "1px solid #e5e5e5",
          padding: "18px 30px",
        }}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 15,
          }}
        >
          <Link
            href="/hotels"
            style={{
              textDecoration: "none",
              color: "#000",
              fontSize: 26,
              fontWeight: "bold",
            }}
          >
            Rate-It
          </Link>

          <Link
            href={`/hotels/${hotel.id}`}
            style={{ textDecoration: "none", color: "#333" }}
          >
            ← Back to Hotel
          </Link>
        </div>
      </header>

      <section
        style={{
          maxWidth: 1000,
          margin: "0 auto",
          padding: "40px 20px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 25,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 30,
              borderRadius: 14,
              border: "1px solid #e5e5e5",
            }}
          >
            <h1 style={{ fontSize: 30, marginTop: 0 }}>
              Complete your booking
            </h1>

            <p style={{ color: "#666" }}>{hotel.hotel_name}</p>

            <form onSubmit={handleBooking}>
              <h2 style={{ fontSize: 21, marginTop: 28 }}>
                Select your room
              </h2>

              <label
                style={{
                  display: "block",
                  fontWeight: "bold",
                  marginBottom: 8,
                }}
              >
                Available room types
              </label>

              <select
                value={selectedRoomId}
                onChange={(event) => {
                  setSelectedRoomId(event.target.value);
                  setRoomsBooked(1);
                }}
                required
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 13,
                  border: "1px solid #ccc",
                  borderRadius: 8,
                  marginBottom: 18,
                  fontSize: 15,
                  background: "#fff",
                }}
              >
                {rooms.map((item) => (
                  <option
                    key={item.id}
                    value={String(item.id)}
                    disabled={
                      item.available_rooms !== null &&
                      item.available_rooms < 1
                    }
                  >
                    {item.room_name || "Room"} —{" "}
                    {formatMoney(Number(item.price || 0))}
                    {item.available_rooms !== null
                      ? ` (${item.available_rooms} available)`
                      : ""}
                  </option>
                ))}
              </select>

              {room && (
                <div
                  style={{
                    background: "#f7f7f7",
                    padding: 18,
                    borderRadius: 10,
                    marginBottom: 25,
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>
                    {room.room_name || "Selected room"}
                  </h3>

                  {room.description && (
                    <p style={{ color: "#666", lineHeight: 1.5 }}>
                      {room.description}
                    </p>
                  )}

                  <p style={{ fontWeight: "bold", fontSize: 20 }}>
                    {formatMoney(pricePerNight)} per night
                  </p>

                  <p style={{ color: "#555" }}>
                    Available rooms:{" "}
                    {room.available_rooms ?? "Not specified"}
                  </p>
                </div>
              )}

              <h2 style={{ fontSize: 21 }}>Guest details</h2>

              <label style={labelStyle}>Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                placeholder="Enter your full name"
                style={inputStyle}
              />

              <label style={labelStyle}>Email address</label>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                placeholder="Enter your email"
                style={inputStyle}
              />

              <label style={labelStyle}>Phone number</label>
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                placeholder="Enter your phone number"
                style={{ ...inputStyle, marginBottom: 25 }}
              />

              <h2 style={{ fontSize: 21 }}>Stay details</h2>

              <label style={labelStyle}>Check-in</label>
              <input
                type="date"
                value={checkIn}
                onChange={(event) => setCheckIn(event.target.value)}
                min={new Date().toISOString().split("T")[0]}
                required
                style={inputStyle}
              />

              <label style={labelStyle}>Check-out</label>
              <input
                type="date"
                value={checkOut}
                onChange={(event) => setCheckOut(event.target.value)}
                min={checkIn || new Date().toISOString().split("T")[0]}
                required
                style={inputStyle}
              />

              <label style={labelStyle}>Number of guests</label>
              <input
                type="number"
                min="1"
                value={guests}
                onChange={(event) =>
                  setGuests(Math.max(1, Number(event.target.value)))
                }
                required
                style={inputStyle}
              />

              <label style={labelStyle}>Number of rooms</label>
              <input
                type="number"
                min="1"
                max={room?.available_rooms ?? undefined}
                value={roomsBooked}
                onChange={(event) =>
                  setRoomsBooked(Math.max(1, Number(event.target.value)))
                }
                required
                style={{ ...inputStyle, marginBottom: 25 }}
              />

              <h2 style={{ fontSize: 21 }}>Payment</h2>

              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 10,
                  padding: 16,
                  marginBottom: 25,
                  background: "#fafafa",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    gap: 12,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="pay_at_hotel"
                    checked={paymentMethod === "pay_at_hotel"}
                    onChange={() => setPaymentMethod("pay_at_hotel")}
                  />
                  <span>
                    <strong>Pay at hotel</strong>
                    <span
                      style={{
                        display: "block",
                        color: "#666",
                        fontSize: 14,
                        marginTop: 5,
                        lineHeight: 1.5,
                      }}
                    >
                      Pay the hotel directly when you arrive.
                    </span>
                  </span>
                </label>
              </div>

              {errorMessage && (
                <div
                  style={{
                    background: "#fff0f0",
                    border: "1px solid #ffcccc",
                    color: "#b00020",
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 18,
                  }}
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  booking ||
                  !room ||
                  (room.available_rooms !== null &&
                    room.available_rooms < 1)
                }
                style={{
                  width: "100%",
                  padding: 15,
                  borderRadius: 8,
                  border: "none",
                  background: booking ? "#555" : "#000",
                  color: "#fff",
                  fontSize: 16,
                  fontWeight: "bold",
                  cursor: booking ? "not-allowed" : "pointer",
                }}
              >
                {booking ? "Creating booking..." : "Confirm Booking"}
              </button>
            </form>
          </div>

          <div
            style={{
              background: "#fff",
              padding: 30,
              borderRadius: 14,
              border: "1px solid #e5e5e5",
              height: "fit-content",
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: 24 }}>
              Booking summary
            </h2>

            <p><strong>Guest:</strong> {fullName || "Not entered"}</p>
            <p><strong>Email:</strong> {email || "Not entered"}</p>
            <p><strong>Phone:</strong> {phone || "Not entered"}</p>
            <p><strong>Hotel:</strong> {hotel.hotel_name}</p>
            <p><strong>Country:</strong> {hotel.country || "Not provided"}</p>
            <p><strong>Location:</strong> {hotel.location || "Not provided"}</p>
            <p><strong>Room:</strong> {room?.room_name || "Select a room"}</p>

            <hr style={dividerStyle} />

            <p><strong>Check-in:</strong> {checkIn || "—"}</p>
            <p><strong>Check-out:</strong> {checkOut || "—"}</p>
            <p><strong>Nights:</strong> {nights || "—"}</p>
            <p><strong>Guests:</strong> {guests}</p>
            <p><strong>Rooms:</strong> {roomsBooked}</p>
            <p>
              <strong>Price per night:</strong>{" "}
              {formatMoney(pricePerNight)}
            </p>

            <hr style={dividerStyle} />

            <p style={{ fontSize: 25, fontWeight: "bold" }}>
              Total: {totalPrice > 0 ? formatMoney(totalPrice) : "—"}
            </p>

            <p><strong>Payment method:</strong> Pay at hotel</p>

            <p
              style={{
                color: "#666",
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              Payment is made directly to the hotel.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontWeight: "bold",
  marginBottom: 7,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: 13,
  border: "1px solid #ccc",
  borderRadius: 8,
  marginBottom: 18,
  fontSize: 15,
};

const dividerStyle: React.CSSProperties = {
  border: 0,
  borderTop: "1px solid #eee",
  margin: "20px 0",
};