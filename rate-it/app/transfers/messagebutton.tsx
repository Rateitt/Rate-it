"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Props = {
  transferId: string;
  providerId?: string;
};

export default function MessageButton({ transferId, providerId }: Props) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [loginRequired, setLoginRequired] = useState(false);

  async function sendMessage() {
    setNotice("");
    setLoginRequired(false);

    if (!providerId) {
      setNotice("Provider details are unavailable for this transfer.");
      return;
    }

    if (!message.trim()) {
      setNotice("Please enter a message.");
      return;
    }

    setLoading(true);

    const { data, error: authError } = await supabase.auth.getUser();

    if (authError || !data.user) {
      setLoginRequired(true);
      setNotice("Please sign in before messaging the provider.");
      setLoading(false);
      return;
    }

    if (data.user.id === providerId) {
      setNotice("You cannot message your own transfer service.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("messages").insert({
      conversation_id: crypto.randomUUID(),
      sender_id: data.user.id,
      receiver_id: providerId,
      service_type: "airport_transfer",
      service_id: transferId,
      message: message.trim(),
    });

    if (error) {
      setNotice(error.message);
      setLoading(false);
      return;
    }

    setMessage("");
    setNotice("Message sent successfully.");
    setLoading(false);
  }

  return (
    <div className="w-full mt-3">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setNotice("");
        }}
        className="w-full rounded-lg border border-blue-700 text-blue-700 px-4 py-3 font-semibold hover:bg-blue-50"
      >
        Message Provider
      </button>

      {open && (
        <div className="mt-3 rounded-xl border bg-gray-50 p-4">
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write your message to the transfer provider..."
            rows={4}
            maxLength={2000}
            className="w-full rounded-lg border p-3 text-gray-900"
          />

          {notice && (
            <p className="text-sm mt-2 text-blue-700">{notice}</p>
          )}

          {loginRequired && (
            <Link
              href="/login"
              className="inline-block mt-2 text-sm font-semibold text-blue-700 underline"
            >
              Sign in
            </Link>
          )}

          {notice === "Message sent successfully." && (
            <Link
              href="/customer/messages"
              className="inline-block mt-2 text-sm font-semibold text-blue-700 underline"
            >
              Open Messages
            </Link>
          )}

          <button
            type="button"
            onClick={sendMessage}
            disabled={loading}
            className="mt-3 w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Message"}
          </button>
        </div>
      )}
    </div>
  );
}