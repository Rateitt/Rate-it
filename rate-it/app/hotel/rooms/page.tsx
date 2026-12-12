"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type Hotel = {
  id: number;
  hotel_name: string;
};

type Room = {
  id: number;
  hotel_id: number;
  room_name: string;
  description: string | null;
  price: number;
  available_rooms: number;
  created_at: string;
};

export default function HotelRoomsPage() {
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const [roomName, setRoomName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [availableRooms, setAvailableRooms] = useState("");

  useEffect(() => {
    loadHotelAndRooms();
  }, []);

  async function loadHotelAndRooms() {
    setLoading(true);
    setMessage("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setMessage("Please log in to manage your rooms.");
      setLoading(false);
      return;
    }

    const { data: hotelData, error: hotelError } = await supabase
      .from("hotels")
      .select("id, hotel_name")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (hotelError || !hotelData) {
      setMessage("Your hotel could not be found.");
      setLoading(false);
      return;
    }

    setHotel(hotelData);

    const { data: roomData, error: roomError } = await supabase
      .from("rooms")
      .select("*")
      .eq("hotel_id", hotelData.id)
      .order("created_at", { ascending: false });

    if (roomError) {
      setMessage(roomError.message);
    } else {
      setRooms((roomData || []) as Room[]);
    }

    setLoading(false);
  }

  function resetForm() {
    setRoomName("");
    setDescription("");
    setPrice("");
    setAvailableRooms("");
    setEditingId(null);
  }

  async function saveRoom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!hotel) return;

    const numericPrice = Number(price);
    const numericAvailable = Number(availableRooms);

    if (
      !roomName.trim() ||
      !price.trim() ||
      !availableRooms.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0 ||
      !Number.isInteger(numericAvailable) ||
      numericAvailable < 0
    ) {
      setMessage("Enter a room name, valid price and available room quantity.");
      return;
    }

    setSaving(true);
    setMessage("");

    const roomDetails = {
      hotel_id: hotel.id,
      room_name: roomName.trim(),
      description: description.trim() || null,
      price: numericPrice,
      available_rooms: numericAvailable,
    };

    const result = editingId
      ? await supabase
          .from("rooms")
          .update(roomDetails)
          .eq("id", editingId)
          .eq("hotel_id", hotel.id)
      : await supabase.from("rooms").insert(roomDetails);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setMessage(editingId ? "Room updated successfully." : "Room added successfully.");
      resetForm();
      await loadHotelAndRooms();
    }

    setSaving(false);
  }

  function startEditing(room: Room) {
    setEditingId(room.id);
    setRoomName(room.room_name);
    setDescription(room.description || "");
    setPrice(String(room.price));
    setAvailableRooms(String(room.available_rooms));
    setMessage("");
  }

  async function deleteRoom(room: Room) {
    if (!hotel) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${room.room_name}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("rooms")
      .delete()
      .eq("id", room.id)
      .eq("hotel_id", hotel.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Room deleted successfully.");
      if (editingId === room.id) resetForm();
      await loadHotelAndRooms();
    }
  }

  if (loading) {
    return <main className="p-6">Loading your rooms...</main>;
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-2 text-2xl font-bold text-gray-900">
          Hotel Rooms
        </h1>

        <p className="mb-6 text-gray-600">
          {hotel?.hotel_name || "Manage your hotel rooms"}
        </p>

        {message && (
          <div className="mb-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
            {message}
          </div>
        )}

        {hotel && (
          <form
            onSubmit={saveRoom}
            className="mb-8 space-y-4 rounded-xl border bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              {editingId ? "Edit Room" : "Add New Room"}
            </h2>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Room Name
              </label>
              <input
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Deluxe Double Room"
                className="w-full rounded-lg border p-3 text-gray-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the room and its facilities"
                rows={3}
                className="w-full rounded-lg border p-3 text-gray-900"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Price per Night
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Enter price"
                  className="w-full rounded-lg border p-3 text-gray-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Available Rooms
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={availableRooms}
                  onChange={(e) => setAvailableRooms(e.target.value)}
                  placeholder="Enter quantity"
                  className="w-full rounded-lg border p-3 text-gray-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Room"
                  : "Add Room"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border px-6 py-3 font-semibold text-gray-700"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        <h2 className="mb-4 text-xl font-semibold text-gray-900">
          Your Rooms ({rooms.length})
        </h2>

        {rooms.length === 0 ? (
          <div className="rounded-xl border bg-white p-6 text-center text-gray-600">
            No rooms have been added yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="rounded-xl border bg-white p-5 shadow-sm"
              >
                <h3 className="text-lg font-bold text-gray-900">
                  {room.room_name}
                </h3>

                {room.description && (
                  <p className="mt-2 text-sm text-gray-600">
                    {room.description}
                  </p>
                )}

                <p className="mt-3 font-semibold text-gray-900">
                  Price: {Number(room.price).toLocaleString()}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Available rooms: {room.available_rooms}
                </p>

                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => startEditing(room)}
                    className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-800"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => deleteRoom(room)}
                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}