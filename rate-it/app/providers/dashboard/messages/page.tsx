"use client";

import { useCallback, useEffect, useState } from "react";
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
  messages: Message[];
  latest: Message;
  unread: number;
};

export default function ProviderMessagesPage() {
  const [userId, setUserId] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(
        `sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`
      )
      .order("created_at", { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    const grouped = new Map<string, Message[]>();

    (data || []).forEach((message: Message) => {
      const existing = grouped.get(message.conversation_id) || [];
      existing.push(message);
      grouped.set(message.conversation_id, existing);
    });

    const result: Conversation[] = Array.from(grouped.entries()).map(
      ([id, messages]) => ({
        id,
        messages,
        latest: messages[messages.length - 1],
        unread: messages.filter(
          (message) =>
            message.receiver_id === currentUserId && !message.is_read
        ).length,
      })
    );

    result.sort(
      (a, b) =>
        new Date(b.latest.created_at).getTime() -
        new Date(a.latest.created_at).getTime()
    );

    setConversations(result);

    setSelected((current) => {
      if (!current) return null;

      return result.find(
        (conversation) => conversation.id === current.id
      ) || null;
    });
  }, []);

  useEffect(() => {
    async function initialize() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        window.location.href = "/login";
        return;
      }

      setUserId(data.user.id);
      await loadMessages(data.user.id);
      setLoading(false);
    }

    initialize();
  }, [loadMessages]);

  // Automatically receive new customer messages.
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`provider-messages-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `receiver_id=eq.${userId}`,
        },
        () => {
          loadMessages(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, loadMessages]);

  async function openConversation(conversation: Conversation) {
    setSelected(conversation);

    const unreadIds = conversation.messages
      .filter(
        (message) =>
          message.receiver_id === userId && !message.is_read
      )
      .map((message) => message.id);

    if (unreadIds.length > 0) {
      const { error } = await supabase
        .from("messages")
        .update({ is_read: true })
        .in("id", unreadIds);

      if (error) {
        setError(error.message);
        return;
      }

      await loadMessages(userId);
    }
  }

  async function sendReply() {
    if (!selected || !reply.trim() || sending) return;

    const lastMessage = selected.latest;

    const customerId =
      lastMessage.sender_id === userId
        ? selected.messages.find(
            (message) => message.sender_id !== userId
          )?.sender_id
        : lastMessage.sender_id;

    if (!customerId) {
      setError("Could not identify the customer in this conversation.");
      return;
    }

    setSending(true);
    setError("");

    const { error } = await supabase.from("messages").insert({
      conversation_id: selected.id,
      sender_id: userId,
      receiver_id: customerId,
      service_type: lastMessage.service_type,
      service_id: lastMessage.service_id,
      message: reply.trim(),
    });

    if (error) {
      setError(error.message);
    } else {
      setReply("");
      await loadMessages(userId);
    }

    setSending(false);
  }

  const serviceName = (type: string) => {
    const names: Record<string, string> = {
      hotel: "Hotel",
      property_rental: "Home",
      car_rental: "Car rental",
      airport_transfer: "Airport transfer",
    };

    return names[type] || type;
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleString();

  if (loading) {
    return <main style={styles.page}>Loading messages...</main>;
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.heading}>Messages</h1>
          <p style={styles.subtitle}>
            Communicate with customers about your services.
          </p>
        </div>

        <button
          style={styles.backButton}
          onClick={() =>
            (window.location.href = "/providers/dashboard")
          }
        >
          Back to Dashboard
        </button>
      </header>

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.layout}>
        <section style={styles.sidebar}>
          <div style={styles.sectionTitle}>
            Conversations ({conversations.length})
          </div>

          {conversations.length === 0 && (
            <p style={styles.empty}>No customer messages yet.</p>
          )}

          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              onClick={() => openConversation(conversation)}
              style={{
                ...styles.conversation,
                ...(selected?.id === conversation.id
                  ? styles.activeConversation
                  : {}),
              }}
            >
              <strong>
                {serviceName(conversation.latest.service_type)}
              </strong>

              <span style={styles.small}>
                Service ID: {conversation.latest.service_id}
              </span>

              <span style={styles.preview}>
                {conversation.latest.message}
              </span>

              <span style={styles.small}>
                {formatDate(conversation.latest.created_at)}
              </span>

              {conversation.unread > 0 && (
                <span style={styles.unread}>
                  {conversation.unread} unread
                </span>
              )}
            </button>
          ))}
        </section>

        <section style={styles.chat}>
          {!selected ? (
            <div style={styles.emptyChat}>
              Select a conversation to read and reply.
            </div>
          ) : (
            <>
              <div style={styles.chatHeader}>
                <strong>
                  {serviceName(selected.latest.service_type)}
                </strong>

                <span style={styles.small}>
                  Service ID: {selected.latest.service_id}
                </span>
              </div>

              <div style={styles.messageList}>
                {selected.messages.map((message) => {
                  const own = message.sender_id === userId;

                  return (
                    <div
                      key={message.id}
                      style={{
                        ...styles.messageRow,
                        justifyContent: own
                          ? "flex-end"
                          : "flex-start",
                      }}
                    >
                      <div
                        style={{
                          ...styles.bubble,
                          ...(own
                            ? styles.ownBubble
                            : styles.customerBubble),
                        }}
                      >
                        <p style={styles.messageText}>
                          {message.message}
                        </p>

                        <span style={styles.messageTime}>
                          {formatDate(message.created_at)}
                        </span>

                        <span style={styles.senderLabel}>
                          {own ? "You" : "Customer"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={styles.replyArea}>
                <textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Write your reply..."
                  rows={3}
                  style={styles.textarea}
                />

                <button
                  onClick={sendReply}
                  disabled={!reply.trim() || sending}
                  style={styles.sendButton}
                >
                  {sending ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "24px",
    background: "#f5f7fb",
    color: "#172033",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
    marginBottom: "24px",
  },
  heading: {
    margin: 0,
    fontSize: "28px",
  },
  subtitle: {
    color: "#64748b",
    marginTop: "8px",
  },
  backButton: {
    border: "1px solid #cbd5e1",
    background: "#fff",
    padding: "10px 16px",
    borderRadius: "8px",
    cursor: "pointer",
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "8px",
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(250px, 340px) minmax(0, 1fr)",
    gap: "16px",
    alignItems: "stretch",
  },
  sidebar: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "14px",
    minHeight: "450px",
  },
  sectionTitle: {
    fontWeight: 700,
    marginBottom: "12px",
  },
  conversation: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "6px",
    width: "100%",
    textAlign: "left",
    padding: "13px",
    marginBottom: "8px",
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
    background: "#fff",
    cursor: "pointer",
    color: "#172033",
  },
  activeConversation: {
    border: "2px solid #2563eb",
    background: "#eff6ff",
  },
  small: {
    fontSize: "12px",
    color: "#64748b",
  },
  preview: {
    fontSize: "13px",
    overflowWrap: "anywhere",
  },
  unread: {
    color: "#1d4ed8",
    fontSize: "12px",
    fontWeight: 700,
  },
  chat: {
    display: "flex",
    flexDirection: "column",
    minHeight: "450px",
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    overflow: "hidden",
  },
  empty: {
    color: "#64748b",
    fontSize: "14px",
  },
  emptyChat: {
    display: "grid",
    placeItems: "center",
    flex: 1,
    color: "#64748b",
    padding: "30px",
  },
  chatHeader: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    padding: "16px",
    borderBottom: "1px solid #e2e8f0",
  },
  messageList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    padding: "16px",
    flex: 1,
    minHeight: "280px",
    maxHeight: "500px",
    overflowY: "auto",
  },
  messageRow: {
    display: "flex",
    width: "100%",
  },
  bubble: {
    maxWidth: "80%",
    padding: "11px 14px",
    borderRadius: "12px",
    overflowWrap: "anywhere",
  },
  ownBubble: {
    background: "#dbeafe",
  },
  customerBubble: {
    background: "#f1f5f9",
  },
  messageText: {
    margin: "0 0 8px",
    whiteSpace: "pre-wrap",
  },
  messageTime: {
    display: "block",
    fontSize: "10px",
    color: "#64748b",
  },
  senderLabel: {
    display: "block",
    fontSize: "11px",
    fontWeight: 700,
    marginTop: "4px",
  },
  replyArea: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    padding: "14px",
    borderTop: "1px solid #e2e8f0",
  },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    resize: "vertical",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    padding: "12px",
    font: "inherit",
  },
  sendButton: {
    alignSelf: "flex-end",
    border: "none",
    borderRadius: "8px",
    padding: "11px 20px",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
};