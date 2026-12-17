"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type CustomerProfile = {
  full_name: string;
  email: string;
  phone: string;
};

export default function CustomerAccountPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile>({
    full_name: "",
    email: "",
    phone: "",
  });

  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadAccount();
  }, []);

  async function loadAccount() {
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

    const metadata = user.user_metadata || {};

    let fullName = metadata.full_name || metadata.name || "";
    let phone = metadata.phone || "";

    const { data: customer, error: lookupError } = await supabase
      .from("customers")
      .select("full_name, email, phone")
      .eq("id", user.id)
      .maybeSingle();

    if (lookupError) {
      setError(lookupError.message);
    }

    if (customer) {
      fullName = customer.full_name || fullName;
      phone = customer.phone || phone;
    }

    setProfile({
      full_name: fullName,
      email: user.email || "",
      phone: phone,
    });

    setLoading(false);
  }

  async function saveProfile() {
    setSaving(true);
    setMessage("");
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Please sign in again.");
      setSaving(false);
      return;
    }

    const fullName = profile.full_name.trim();
    const phone = profile.phone.trim();

    if (!fullName) {
      setError("Please enter your full name.");
      setSaving(false);
      return;
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        phone: phone,
      },
    });

    if (metadataError) {
      setError(metadataError.message);
      setSaving(false);
      return;
    }

    const { error: profileError } = await supabase
      .from("customers")
      .upsert(
        {
          id: user.id,
          full_name: fullName,
          email: user.email || "",
          phone: phone,
        },
        {
          onConflict: "id",
        }
      );

    if (profileError) {
      setError(profileError.message);
      setSaving(false);
      return;
    }

    setMessage("Your account details have been saved.");
    setSaving(false);
  }

  async function changePassword() {
    setMessage("");
    setError("");

    if (newPassword.length < 6) {
      setError("Your new password must be at least 6 characters.");
      return;
    }

    setSaving(true);

    const { error: passwordError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (passwordError) {
      setError(passwordError.message);
    } else {
      setMessage("Your password has been updated.");
      setNewPassword("");
    }

    setSaving(false);
  }

  async function logout() {
    setSaving(true);

    await supabase.auth.signOut();

    router.replace("/login");
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <p>Loading your account...</p>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <button
          onClick={() => router.push("/dashboard")}
          style={styles.backButton}
        >
          ← Back to Dashboard
        </button>

        <h1 style={styles.heading}>My Account</h1>

        <p style={styles.subtitle}>
          Manage your Rate-It customer account.
        </p>

        {message && <div style={styles.success}>{message}</div>}
        {error && <div style={styles.error}>{error}</div>}

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Personal Information</h2>

          <label style={styles.label}>Full Name</label>

          <input
            style={styles.input}
            type="text"
            value={profile.full_name}
            onChange={(e) =>
              setProfile({ ...profile, full_name: e.target.value })
            }
            placeholder="Enter your full name"
          />

          <label style={styles.label}>Email Address</label>

          <input
            style={{ ...styles.input, background: "#f1f5f9" }}
            type="email"
            value={profile.email}
            readOnly
          />

          <label style={styles.label}>Phone Number</label>

          <input
            style={styles.input}
            type="tel"
            value={profile.phone}
            onChange={(e) =>
              setProfile({ ...profile, phone: e.target.value })
            }
            placeholder="Enter your phone number"
          />

          <button
            onClick={saveProfile}
            disabled={saving}
            style={styles.primaryButton}
          >
            {saving ? "Saving..." : "Save Account Details"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Change Password</h2>

          <label style={styles.label}>New Password</label>

          <input
            style={styles.input}
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter a new password"
          />

          <button
            onClick={changePassword}
            disabled={saving}
            style={styles.primaryButton}
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Account Access</h2>

          <p style={styles.subtitle}>
            Sign out of your Rate-It customer account.
          </p>

          <button onClick={logout} style={styles.logoutButton}>
            Sign Out
          </button>
        </section>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f8fafc",
    padding: "30px 16px",
    color: "#0f172a",
  },
  container: {
    maxWidth: "650px",
    margin: "0 auto",
  },
  backButton: {
    border: "none",
    background: "transparent",
    color: "#2563eb",
    cursor: "pointer",
    fontSize: "15px",
    marginBottom: "20px",
  },
  heading: {
    fontSize: "28px",
    fontWeight: 800,
    margin: "0 0 8px",
  },
  subtitle: {
    color: "#64748b",
    fontSize: "14px",
    marginBottom: "20px",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "20px",
  },
  sectionTitle: {
    fontSize: "19px",
    fontWeight: 700,
    margin: "0 0 20px",
  },
  label: {
    display: "block",
    fontSize: "14px",
    fontWeight: 600,
    marginBottom: "7px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    marginBottom: "18px",
    fontSize: "15px",
  },
  primaryButton: {
    width: "100%",
    padding: "13px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontWeight: 700,
    cursor: "pointer",
  },
  logoutButton: {
    padding: "12px 20px",
    background: "#dc2626",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontWeight: 700,
    cursor: "pointer",
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "15px",
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "15px",
  },
};