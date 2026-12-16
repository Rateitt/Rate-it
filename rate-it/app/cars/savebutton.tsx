"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export default function SaveButton({ carId }: { carId: string }) {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSaved() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active || !user) return;

      setUserId(user.id);

      const { data } = await supabase
        .from("saved_items")
        .select("id")
        .eq("user_id", user.id)
        .eq("service_type", "car_rental")
        .eq("service_id", carId)
        .maybeSingle();

      if (active) {
        setSaved(Boolean(data));
      }
    }

    void checkSaved();

    return () => {
      active = false;
    };
  }, [carId]);

  async function toggleSaved() {
    if (loading) return;

    if (!userId) {
      router.push("/login");
      return;
    }

    setLoading(true);

    if (saved) {
      const { error } = await supabase
        .from("saved_items")
        .delete()
        .eq("user_id", userId)
        .eq("service_type", "car_rental")
        .eq("service_id", carId);

      if (error) {
        alert(error.message);
      } else {
        setSaved(false);
      }
    } else {
      const { error } = await supabase.from("saved_items").insert({
        user_id: userId,
        service_type: "car_rental",
        service_id: carId,
      });

      if (error) {
        alert(error.message);
      } else {
        setSaved(true);
      }
    }

    setLoading(false);
  }

  return (
    <button
      type="button"
      onClick={toggleSaved}
      disabled={loading}
      aria-label={saved ? "Remove from saved cars" : "Save car"}
      className={`rounded-lg px-4 py-3 text-sm font-semibold border ${
        saved
          ? "bg-red-50 text-red-700 border-red-200"
          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
      } disabled:opacity-50`}
    >
      {loading ? "Please wait..." : saved ? "♥ Saved" : "♡ Save"}
    </button>
  );
}