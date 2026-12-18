"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

type SavedRecord = {
  id: string;
  user_id: string;
  service_type: string;
  service_id: string;
  created_at: string;
};

type SavedItem = {
  id: string;
  savedRecordId: string;
  serviceType: string;
  serviceId: string;
  name: string;
  location: string;
  price: string;
  url: string;
};

function getValue(item: any, fields: string[]): string {
  for (const field of fields) {
    const value = item?.[field];

    if (value !== null && value !== undefined && String(value).trim()) {
      return String(value).trim();
    }
  }

  return "";
}

function categoryName(type: string): string {
  const names: Record<string, string> = {
    hotel: "Hotel",
    property_rental: "Property Rental",
    car_rental: "Car Rental",
    airport_transfer: "Airport Transfer",
  };

  return names[type] || type;
}

export default function SavedPage() {
  const router = useRouter();

  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    loadSavedItems();
  }, []);

  async function loadSavedItems() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/login");
      return;
    }

    const { data: savedRecords, error: savedError } = await supabase
      .from("saved_items")
      .select("id, user_id, service_type, service_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (savedError) {
      setError(savedError.message);
      setLoading(false);
      return;
    }

    const records = (savedRecords || []) as SavedRecord[];

    if (records.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }

    const idsFor = (type: string) =>
      records
        .filter((record) => record.service_type === type)
        .map((record) => record.service_id);

    const hotelIds = idsFor("hotel");
    const propertyIds = idsFor("property_rental");
    const vehicleIds = idsFor("car_rental");
    const transferIds = idsFor("airport_transfer");

    const [
      hotelResult,
      propertyResult,
      vehicleResult,
      transferResult,
    ] = await Promise.all([
      hotelIds.length
        ? supabase.from("hotels").select("*").in("id", hotelIds)
        : Promise.resolve({ data: [], error: null }),

      propertyIds.length
        ? supabase.from("properties").select("*").in("id", propertyIds)
        : Promise.resolve({ data: [], error: null }),

      vehicleIds.length
        ? supabase.from("vehicles").select("*").in("id", vehicleIds)
        : Promise.resolve({ data: [], error: null }),

      transferIds.length
        ? supabase.from("transfer_services").select("*").in("id", transferIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    const queryErrors = [
      hotelResult.error,
      propertyResult.error,
      vehicleResult.error,
      transferResult.error,
    ].filter(Boolean);

    if (queryErrors.length) {
      setError(
        queryErrors.map((item: any) => item.message).join(" | ")
      );
    }

    const hotels = hotelResult.data || [];
    const properties = propertyResult.data || [];
    const vehicles = vehicleResult.data || [];
    const transfers = transferResult.data || [];

    const result: SavedItem[] = [];

    for (const record of records) {
      const serviceId = String(record.service_id);
      let service: any = null;
      let name = "";
      let location = "";
      let price = "";
      let url = "";

      if (record.service_type === "hotel") {
        service = hotels.find(
          (item: any) => String(item.id) === serviceId
        );

        if (service) {
          name = getValue(service, ["hotel_name", "name", "title"]);
          location = getValue(service, ["location", "city", "country"]);
          price = getValue(service, [
            "price_per_night",
            "price",
            "room_price",
          ]);
          url = `/hotels/${encodeURIComponent(serviceId)}`;
        }
      }

      if (record.service_type === "property_rental") {
        service = properties.find(
          (item: any) => String(item.id) === serviceId
        );

        if (service) {
          name = getValue(service, [
            "property_name",
            "name",
            "title",
            "property_title",
          ]);
          location = getValue(service, [
            "location",
            "city",
            "address",
            "country",
          ]);

          const amount = getValue(service, [
            "price_per_night",
            "price_per_day",
            "nightly_price",
            "price",
          ]);

          const currency = getValue(service, ["currency"]) || "UGX";
          price = amount ? `${currency} ${Number(amount).toLocaleString()}` : "";
          url = `/properties/${encodeURIComponent(serviceId)}`;
        }
      }

      if (record.service_type === "car_rental") {
        service = vehicles.find(
          (item: any) => String(item.id) === serviceId
        );

        if (service) {
          name = `${getValue(service, ["make"])} ${getValue(
            service,
            ["model"]
          )}`.trim() || "Rental Car";

          location = [
            getValue(service, ["city", "pickup_location"]),
            getValue(service, ["country"]),
          ]
            .filter(Boolean)
            .join(", ");

          const amount = getValue(service, ["price_per_day"]);
          const currency = getValue(service, ["currency"]) || "UGX";

          price = amount
            ? `${currency} ${Number(amount).toLocaleString()} per day`
            : "";

          url = `/cars/${encodeURIComponent(serviceId)}`;
        }
      }

      if (record.service_type === "airport_transfer") {
        service = transfers.find(
          (item: any) => String(item.id) === serviceId
        );

        if (service) {
          name = getValue(service, [
            "service_name",
            "vehicle_type",
            "name",
          ]) || "Airport Transfer";

          location = [
            getValue(service, ["airport_name", "pickup_location"]),
            getValue(service, ["country"]),
          ]
            .filter(Boolean)
            .join(", ");

          const amount = getValue(service, ["price"]);
          const currency = getValue(service, ["currency"]) || "UGX";

          price = amount
            ? `${currency} ${Number(amount).toLocaleString()} per trip`
            : "";

          url = `/transfers?destination=${encodeURIComponent(name)}`;
        }
      }

      if (service) {
        result.push({
          id: `${record.service_type}-${serviceId}`,
          savedRecordId: record.id,
          serviceType: record.service_type,
          serviceId,
          name: name || categoryName(record.service_type),
          location: location || "Location not specified",
          price,
          url,
        });
      }
    }

    setItems(result);
    setLoading(false);
  }

  async function removeSavedItem(item: SavedItem) {
    const confirmed = window.confirm(
      `Remove ${item.name} from your saved items?`
    );

    if (!confirmed) return;

    setRemoving(item.savedRecordId);
    setError("");

    const { error: deleteError } = await supabase
      .from("saved_items")
      .delete()
      .eq("id", item.savedRecordId);

    if (deleteError) {
      setError(deleteError.message);
      setRemoving(null);
      return;
    }

    setItems((current) =>
      current.filter(
        (saved) => saved.savedRecordId !== item.savedRecordId
      )
    );

    setRemoving(null);
  }

  const filteredItems =
    activeFilter === "all"
      ? items
      : items.filter((item) => item.serviceType === activeFilter);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">Loading your saved items...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <div className="max-w-6xl mx-auto px-5 py-8">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <Link href="/" className="text-2xl font-bold text-blue-700">
              Rate-It
            </Link>
            <h1 className="text-3xl font-bold mt-4">My Saved Items</h1>
            <p className="text-gray-500 mt-2">
              Keep the places and services you like in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-blue-700 text-white px-5 py-3 font-semibold hover:bg-blue-800"
            >
              Customer Dashboard
            </Link>

            <Link
              href="/customer/saved/account"
              className="rounded-lg border bg-white px-5 py-3 font-semibold hover:bg-gray-100"
            >
              My Account
            </Link>
          </div>
        </header>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6">
            {error}
          </div>
        )}

        <section className="bg-white border rounded-xl p-5 mb-7">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h2 className="font-bold text-xl">Your saved collection</h2>
              <p className="text-gray-500 text-sm mt-1">
                {items.length} saved {items.length === 1 ? "item" : "items"}
              </p>
            </div>

            <Link
              href="/"
              className="bg-blue-700 text-white px-5 py-3 rounded-lg font-semibold hover:bg-blue-800"
            >
              Explore Rate-It
            </Link>
          </div>
        </section>

        <div className="flex flex-wrap gap-2 mb-7">
          {[
            { value: "all", label: "All saved" },
            { value: "hotel", label: "Hotels" },
            { value: "property_rental", label: "Homes" },
            { value: "car_rental", label: "Cars" },
            { value: "airport_transfer", label: "Transfers" },
          ].map((filter) => (
            <button
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`px-4 py-2 rounded-full border text-sm font-semibold ${
                activeFilter === filter.value
                  ? "bg-blue-700 text-white border-blue-700"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {filteredItems.length === 0 ? (
          <div className="bg-white border rounded-xl p-12 text-center">
            <div className="text-5xl mb-4">♡</div>
            <h2 className="text-xl font-bold mb-2">
              {items.length === 0
                ? "You haven't saved anything yet"
                : "No saved items in this category"}
            </h2>
            <p className="text-gray-500 mb-6">
              Save hotels, homes, rental cars and airport transfers to
              find them easily later.
            </p>
            <Link
              href="/hotels"
              className="inline-block bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold"
            >
              Explore listings
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="bg-white border rounded-xl p-5 shadow-sm"
              >
                <div className="flex justify-between items-start gap-3 mb-4">
                  <span className="bg-blue-50 text-blue-700 rounded-full px-3 py-1 text-xs font-bold">
                    {categoryName(item.serviceType)}
                  </span>

                  <span className="text-red-500 text-xl" aria-hidden="true">
                    ♥
                  </span>
                </div>

                <h3 className="text-xl font-bold mb-2">{item.name}</h3>

                <p className="text-gray-500 text-sm mb-3">
                  {item.location}
                </p>

                {item.price && (
                  <p className="text-blue-800 font-bold mb-5">
                    {item.price}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-5">
                  <Link
                    href={item.url}
                    className="flex-1 text-center bg-blue-700 hover:bg-blue-800 text-white px-4 py-3 rounded-lg text-sm font-semibold"
                  >
                    View listing
                  </Link>

                  <button
                    onClick={() => removeSavedItem(item)}
                    disabled={removing === item.savedRecordId}
                    className="border border-red-200 text-red-600 hover:bg-red-50 px-4 py-3 rounded-lg text-sm font-semibold disabled:opacity-50"
                  >
                    {removing === item.savedRecordId
                      ? "Removing..."
                      : "Remove"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}