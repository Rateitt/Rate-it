"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Vehicle = {
  id: string | number;
  make?: string;
  model?: string;
  price_per_day?: number;
  currency?: string;
  country?: string;
  city?: string;
  pickup_location?: string;
  status?: string;
};

function getVehicleCountry(car: Vehicle): string {
  if (car.country?.trim()) {
    return car.country.trim();
  }

  const location = `${car.city || ""} ${car.pickup_location || ""}`.toLowerCase();

  if (location.includes("ethiopia")) return "Ethiopia";
  if (location.includes("kenya")) return "Kenya";
  if (location.includes("tanzania")) return "Tanzania";
  if (location.includes("rwanda")) return "Rwanda";
  if (location.includes("uganda")) return "Uganda";

  return "Uganda";
}

function getVehicleCurrency(car: Vehicle): string {
  if (car.currency?.trim()) {
    return car.currency.trim().toUpperCase();
  }

  const country = getVehicleCountry(car);

  switch (country.toLowerCase()) {
    case "ethiopia":
      return "ETB";
    case "kenya":
      return "KES";
    case "tanzania":
      return "TZS";
    case "rwanda":
      return "RWF";
    default:
      return "UGX";
  }
}

export default function CarBookingPage() {
  const params = useParams();
  const router = useRouter();
  const carId = params.id as string;

  const [car, setCar] = useState<Vehicle | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadCar() {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("id", carId)
        .single();

      if (error || !data) {
        setMessage("Vehicle could not be found.");
      } else {
        const vehicle = data as Vehicle;
        setCar(vehicle);
        setPickupLocation(
          vehicle.pickup_location || vehicle.city || ""
        );
      }

      setLoading(false);
    }

    if (carId) loadCar();
  }, [carId]);

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!car || !startDate || !endDate) {
      setMessage("Please complete all required fields.");
      return;
    }

    if (new Date(endDate) <= new Date(startDate)) {
      setMessage("Return date must be after pickup date.");
      return;
    }

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.push("/login");
      return;
    }

    const pickup = new Date(startDate);
    const returnDate = new Date(endDate);

    const days = Math.ceil(
      (returnDate.getTime() - pickup.getTime()) /
        (1000 * 60 * 60 * 24)
    );

    const totalPrice =
      days * Number(car.price_per_day || 0);

    const currency = getVehicleCurrency(car);

    setSubmitting(true);

    const { error } = await supabase
      .from("vehicle_bookings")
      .insert({
        vehicle_id: car.id,
        customer_user_id: authData.user.id,
        pickup_date: startDate,
        return_date: endDate,
        pickup_location: pickupLocation,
        rental_days: days,
        total_price: totalPrice,
        currency,
        status: "pending",
        payment_status: "unpaid",
        special_request: notes,
      });

    setSubmitting(false);

    if (error) {
      console.error("Car booking error:", error);
      setMessage(
        "We could not submit your booking. Please try again later."
      );
      return;
    }

    router.push("/cars/bookings");
  }

  if (loading) {
    return (
      <main className="p-10 text-center">
        Loading car details...
      </main>
    );
  }

  if (!car) {
    return (
      <main className="p-10 text-center">
        <p>{message || "Vehicle not found."}</p>
        <a href="/cars" className="text-blue-700 underline">
          Return to cars
        </a>
      </main>
    );
  }

  const currency = getVehicleCurrency(car);
  const country = getVehicleCountry(car);

  const rentalDays =
    startDate &&
    endDate &&
    new Date(endDate) > new Date(startDate)
      ? Math.ceil(
          (new Date(endDate).getTime() -
            new Date(startDate).getTime()) /
            (1000 * 60 * 60 * 24)
        )
      : 0;

  const estimatedTotal =
    rentalDays * Number(car.price_per_day || 0);

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border p-6 md:p-8">
        <a
          href={`/cars/${car.id}`}
          className="text-blue-700 text-sm"
        >
          ← Back to car details
        </a>

        <h1 className="text-3xl font-bold mt-5 mb-2">
          Book {car.make} {car.model}
        </h1>

        <p className="text-gray-500 mb-7">
          {car.city || "Location not specified"}
          {country ? `, ${country}` : ""}
          {" · "}
          {currency}{" "}
          {Number(car.price_per_day || 0).toLocaleString()} per day
        </p>

        <form onSubmit={handleBooking} className="space-y-5">
          <div>
            <label className="block font-semibold mb-2">
              Pickup date
            </label>
            <input
              type="date"
              required
              min={new Date().toISOString().split("T")[0]}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block font-semibold mb-2">
              Return date
            </label>
            <input
              type="date"
              required
              min={
                startDate ||
                new Date().toISOString().split("T")[0]
              }
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block font-semibold mb-2">
              Pickup location
            </label>
            <input
              type="text"
              required
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Enter pickup location"
            />
          </div>

          <div>
            <label className="block font-semibold mb-2">
              Special requests
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full border rounded-lg p-3"
              placeholder="Any additional information"
            />
          </div>

          {rentalDays > 0 && (
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="font-semibold">
                Estimated rental total
              </p>
              <p className="text-xl font-bold text-blue-800 mt-1">
                {currency}{" "}
                {estimatedTotal.toLocaleString()}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {rentalDays} rental day(s)
              </p>
            </div>
          )}

          {message && (
            <p className="text-red-600 text-sm">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold rounded-lg p-4"
          >
            {submitting
              ? "Submitting booking..."
              : "Submit booking"}
          </button>
        </form>
      </div>
    </main>
  );
}