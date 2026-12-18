"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  service_type: string | null;
  service_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
};

type Conversation = {
  id: string;
  messages: Message[];
  otherUserId: string;
  serviceType: string;
};

export default function CustomerMessagesPage() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [userId, setUserId] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadMessages = useCallback(async (currentUserId: string) => {
    const { data, error: queryError } = await supabase
      .from("messages")
      .select(
        "id, conversation_id, sender_id, receiver_id, service_type, service_id, message, is_read, created_at"
      )
      .or(
        `sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`
      )
      .order("created_at", { ascending: true });

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    const rows = (data || []) as Message[];
    const grouped = new Map<string, Message[]>();

    rows.forEach((message) => {
      if (!message.conversation_id) return;

      const existing = grouped.get(message.conversation_id) || [];
      existing.push(message);
      grouped.set(message.conversation_id, existing);
    });

    const result: Conversation[] = [];

    grouped.forEach((messages, id) => {
      const latest = messages[messages.length - 1];
      const otherMessage = messages.find(
        (message) => message.sender_id !== currentUserId
      );

      result.push({
        id,
        messages,
        otherUserId: otherMessage
          ? otherMessage.sender_id
          : latest.receiver_id,
        serviceType: latest.service_type || "Service",
      });
    });

    result.sort((a, b) => {
      const aDate = new Date(
        a.messages[a.messages.length - 1].created_at
      ).getTime();

      const bDate = new Date(
        b.messages[b.messages.length - 1].created_at
      ).getTime();

      return bDate - aDate;
    });

    setConversations(result);

    setSelectedId((current) => {
      if (current && result.some((item) => item.id === current)) {
        return current;
      }
      return result[0]?.id || "";
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let active = true;

    async function start() {
      const { data, error: authError } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !data.user) {
        router.push("/login");
        return;
      }

      const currentUserId = data.user.id;
      setUserId(currentUserId);

      await loadMessages(currentUserId);

      if (!active) return;

      channel = supabase
        .channel("customer-messages-live")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "messages",
          },
          () => {
            loadMessages(currentUserId);
          }
        )
        .subscribe();
    }

    start();

    return () => {
      active = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [router, loadMessages]);

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedId, selectedConversation?.messages.length]);

  function providerLabel(serviceType: string) {
    const type = serviceType.toLowerCase().replaceAll("_", " ");

    if (type.includes("hotel")) return "Hotel";
    if (type.includes("property")) return "Property provider";
    if (type.includes("car")) return "Car provider";
    if (type.includes("transfer")) return "Transfer provider";

    return "Service provider";
  }

  async function openConversation(conversation: Conversation) {
    setSelectedId(conversation.id);
    setError("");
    setSuccess("");

    const unreadIds = conversation.messages
      .filter(
        (message) =>
          message.receiver_id === userId &&
          message.sender_id !== userId &&
          !message.is_read
      )
      .map((message) => message.id);

    if (unreadIds.length > 0) {
      const { error: updateError } = await supabase
        .from("messages")
        .update({ is_read: true })
        .in("id", unreadIds)
        .eq("receiver_id", userId);

      if (updateError) {
        setError(updateError.message);
      } else {
        await loadMessages(userId);
      }
    }
  }

  async function sendMessage() {
    if (!newMessage.trim() || !selectedConversation || sending) return;

    const lastMessage =
      selectedConversation.messages[
        selectedConversation.messages.length - 1
      ];

    const receiverId = selectedConversation.messages
      .map((message) =>
        message.sender_id === userId
          ? message.receiver_id
          : message.sender_id
      )
      .find((id) => id !== userId);

    if (!receiverId) {
      setError("The recipient for this conversation could not be found.");
      return;
    }

    setSending(true);
    setError("");
    setSuccess("");

    const messageText = newMessage.trim();

    const { error: insertError } = await supabase.from("messages").insert({
      conversation_id: selectedConversation.id,
      sender_id: userId,
      receiver_id: receiverId,
      service_type: lastMessage.service_type,
      service_id: lastMessage.service_id,
      message: messageText,
      is_read: false,
    });

    if (insertError) {
      setError(insertError.message);
      setSending(false);
      return;
    }

    setNewMessage("");
    setSuccess("Message sent.");

    await loadMessages(userId);
    setSending(false);
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-900">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">My Messages</h1>
            <p className="mt-1 text-sm text-gray-600">
              Messages with hotels and other service providers.
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100"
          >
            Back
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            Loading messages...
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold">No messages yet</h2>
            <p className="mt-2 text-sm text-gray-600">
              Messages you send to service providers and their replies will
              appear here.
            </p>
          </div>
        ) : (
          <div className="grid min-h-[600px] grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:grid-cols-[280px_1fr]">
            <aside className="border-b border-gray-200 md:border-b-0 md:border-r">
              <div className="border-b border-gray-200 p-4">
                <h2 className="font-semibold">Conversations</h2>
              </div>

              <div className="max-h-[600px] overflow-y-auto">
                {conversations.map((conversation) => {
                  const latest =
                    conversation.messages[
                      conversation.messages.length - 1
                    ];

                  const unread = conversation.messages.some(
                    (message) =>
                      message.receiver_id === userId &&
                      !message.is_read
                  );

                  const senderLabel =
                    latest.sender_id === userId
                      ? "You"
                      : providerLabel(conversation.serviceType);

                  return (
                    <button
                      key={conversation.id}
                      onClick={() => openConversation(conversation)}
                      className={`w-full border-b border-gray-100 p-4 text-left hover:bg-gray-50 ${
                        selectedId === conversation.id ? "bg-blue-50" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold capitalize">
                          {conversation.serviceType.replaceAll("_", " ")}
                        </span>

                        {unread && (
                          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                        )}
                      </div>

                      <p className="mt-1 truncate text-sm text-gray-600">
                        <span className="font-semibold">{senderLabel}:</span>{" "}
                        {latest.message}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {formatDate(latest.created_at)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="flex min-h-[500px] flex-col">
              {selectedConversation ? (
                <>
                  <div className="border-b border-gray-200 p-4">
                    <h2 className="font-semibold capitalize">
                      {selectedConversation.serviceType.replaceAll("_", " ")}
                    </h2>

                    <p className="text-xs text-gray-500">
                      Conversation with service provider
                    </p>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4">
                    {selectedConversation.messages.map((message) => {
                      const isMine = message.sender_id === userId;

                      const senderLabel = isMine
                        ? "You"
                        : providerLabel(selectedConversation.serviceType);

                      return (
                        <div
                          key={message.id}
                          className={`flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                              isMine
                                ? "bg-blue-600 text-white"
                                : "border border-gray-200 bg-white text-gray-900"
                            }`}
                          >
                            <p
                              className={`mb-1 text-xs font-bold ${
                                isMine ? "text-blue-100" : "text-gray-500"
                              }`}
                            >
                              {senderLabel}
                            </p>

                            <p className="whitespace-pre-wrap break-words text-sm">
                              {message.message}
                            </p>

                            <p
                              className={`mt-2 text-right text-xs ${
                                isMine ? "text-blue-100" : "text-gray-400"
                              }`}
                            >
                              {formatDate(message.created_at)}
                            </p>
                          </div>
                        </div>
                      );
                    })}

                    <div ref={bottomRef} />
                  </div>

                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      sendMessage();
                    }}
                    className="flex gap-2 border-t border-gray-200 p-3"
                  >
                    <input
                      value={newMessage}
                      onChange={(event) => setNewMessage(event.target.value)}
                      placeholder="Write a message..."
                      className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />

                    <button
                      type="submit"
                      disabled={!newMessage.trim() || sending}
                      className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sending ? "Sending..." : "Send"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-center text-gray-500">
                  Select a conversation to view your messages.
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}