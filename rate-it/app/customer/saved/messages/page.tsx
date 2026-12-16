"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  service_type: string;
  service_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

type Conversation = {
  id: string;
  otherUserId: string;
  serviceType: string;
  serviceId: string;
  latestMessage: Message;
  unreadCount: number;
};

const serviceNames: Record<string, string> = {
  hotel: "Hotel",
  property_rental: "Property Rental",
  car_rental: "Car Rental",
  airport_transfer: "Airport Transfer",
};

export default function CustomerMessagesPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async (currentUserId: string) => {
    const { data, error: messageError } = await supabase
      .from("messages")
      .select("*")
      .or(
        `sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`
      )
      .order("created_at", { ascending: true });

    if (messageError) {
      setError(messageError.message);
      return;
    }

    const allMessages = (data || []) as Message[];
    setMessages(allMessages);

    const grouped = new Map<string, Conversation>();

    for (const item of allMessages) {
      const otherUserId =
        item.sender_id === currentUserId
          ? item.receiver_id
          : item.sender_id;

      const existing = grouped.get(item.conversation_id);

      if (!existing) {
        grouped.set(item.conversation_id, {
          id: item.conversation_id,
          otherUserId,
          serviceType: item.service_type,
          serviceId: item.service_id,
          latestMessage: item,
          unreadCount:
            item.receiver_id === currentUserId && !item.is_read ? 1 : 0,
        });
      } else {
        existing.latestMessage = item;

        if (
          item.receiver_id === currentUserId &&
          !item.is_read
        ) {
          existing.unreadCount += 1;
        }
      }
    }

    const list = Array.from(grouped.values()).sort(
      (a, b) =>
        new Date(b.latestMessage.created_at).getTime() -
        new Date(a.latestMessage.created_at).getTime()
    );

    setConversations(list);

    setSelected((current) => {
      if (current && !grouped.has(current)) {
        return null;
      }

      return current;
    });
  }, []);

  // Load the customer's account and messages.
  useEffect(() => {
    let active = true;

    async function initialize() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);

      await loadMessages(user.id);

      if (active) {
        setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [router, loadMessages]);

  // Automatically receive provider replies.
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`customer-messages-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `receiver_id=eq.${userId}`,
        },
        () => {
          void loadMessages(userId);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, loadMessages]);

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selected
  );

  const conversationMessages = selected
    ? messages.filter((item) => item.conversation_id === selected)
    : [];

  async function openConversation(conversation: Conversation) {
    setSelected(conversation.id);
    setError("");

    const unreadIds = messages
      .filter(
        (item) =>
          item.conversation_id === conversation.id &&
          item.receiver_id === userId &&
          !item.is_read
      )
      .map((item) => item.id);

    if (unreadIds.length > 0) {
      const { error: updateError } = await supabase
        .from("messages")
        .update({ is_read: true })
        .in("id", unreadIds);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setMessages((current) =>
        current.map((item) =>
          unreadIds.includes(item.id)
            ? { ...item, is_read: true }
            : item
        )
      );

      setConversations((current) =>
        current.map((item) =>
          item.id === conversation.id
            ? { ...item, unreadCount: 0 }
            : item
        )
      );
    }
  }

  async function sendReply() {
    if (!selectedConversation || !reply.trim() || sending) return;

    setSending(true);
    setError("");

    const { error: sendError } = await supabase.from("messages").insert({
      conversation_id: selectedConversation.id,
      sender_id: userId,
      receiver_id: selectedConversation.otherUserId,
      service_type: selectedConversation.serviceType,
      service_id: selectedConversation.serviceId,
      message: reply.trim(),
    });

    if (sendError) {
      setError(sendError.message);
      setSending(false);
      return;
    }

    setReply("");
    await loadMessages(userId);
    setSending(false);
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Loading messages...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Messages
            </h1>
            <p className="text-gray-500 mt-1">
              Your conversations with Rate-It providers.
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border bg-white px-5 py-3 font-semibold"
          >
            Back to dashboard
          </button>
        </header>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <section className="bg-white rounded-xl border overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="font-bold text-lg">Conversations</h2>
            </div>

            {conversations.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <p className="font-semibold">No messages yet.</p>
                <p className="text-sm mt-2">
                  Your provider conversations will appear here.
                </p>
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => void openConversation(conversation)}
                  className={`w-full text-left p-4 border-b hover:bg-blue-50 ${
                    selected === conversation.id ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="flex justify-between gap-2">
                    <strong className="text-sm">
                      {serviceNames[conversation.serviceType] ||
                        conversation.serviceType}
                    </strong>

                    {conversation.unreadCount > 0 && (
                      <span className="bg-blue-700 text-white rounded-full px-2 py-1 text-xs">
                        {conversation.unreadCount}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 mt-1">
                    Service ID: {conversation.serviceId}
                  </p>

                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                    {conversation.latestMessage.message}
                  </p>

                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(
                      conversation.latestMessage.created_at
                    ).toLocaleString()}
                  </p>
                </button>
              ))
            )}
          </section>

          <section className="md:col-span-2 bg-white rounded-xl border flex flex-col min-h-[550px]">
            {!selectedConversation ? (
              <div className="flex-1 flex items-center justify-center p-8 text-center text-gray-500">
                Select a conversation to read your messages.
              </div>
            ) : (
              <>
                <div className="p-4 border-b">
                  <h2 className="font-bold text-lg">
                    {serviceNames[selectedConversation.serviceType] ||
                      selectedConversation.serviceType}
                  </h2>

                  <p className="text-sm text-gray-500">
                    Service ID: {selectedConversation.serviceId}
                  </p>
                </div>

                <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                  {conversationMessages.map((item) => {
                    const mine = item.sender_id === userId;

                    return (
                      <div
                        key={item.id}
                        className={`flex ${
                          mine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                            mine
                              ? "bg-blue-700 text-white"
                              : "bg-gray-100 text-gray-900"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {item.message}
                          </p>

                          <p
                            className={`text-xs mt-2 ${
                              mine ? "text-blue-100" : "text-gray-400"
                            }`}
                          >
                            {new Date(item.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 border-t">
                  <textarea
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder="Write your message..."
                    rows={3}
                    className="w-full rounded-lg border p-3 outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  <button
                    onClick={sendReply}
                    disabled={sending || !reply.trim()}
                    className="mt-3 rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white disabled:opacity-50"
                  >
                    {sending ? "Sending..." : "Send message"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}