"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type CustomerProfile = {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  nationality: string;
  country_of_residence: string;
  alternative_phone: string;
  city: string;
  residential_address: string;
  profile_photo_url: string;
  preferred_currency: string;
  preferred_language: string;
  email_notifications: boolean;
  sms_notifications: boolean;
};

const emptyProfile: CustomerProfile = {
  full_name: "",
  email: "",
  phone: "",
  date_of_birth: "",
  gender: "",
  nationality: "",
  country_of_residence: "",
  alternative_phone: "",
  city: "",
  residential_address: "",
  profile_photo_url: "",
  preferred_currency: "UGX",
  preferred_language: "English",
  email_notifications: true,
  sms_notifications: true,
};

export default function CustomerAccountPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile>(emptyProfile);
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

    const { data: customer, error: lookupError } = await supabase
      .from("customers")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (lookupError) {
      setError(lookupError.message);
    }

    setProfile({
      full_name:
        customer?.full_name ||
        metadata.full_name ||
        metadata.name ||
        "",
      email: user.email || "",
      phone: customer?.phone || metadata.phone || "",
      date_of_birth: customer?.date_of_birth || "",
      gender: customer?.gender || "",
      nationality: customer?.nationality || "",
      country_of_residence: customer?.country_of_residence || "",
      alternative_phone: customer?.alternative_phone || "",
      city: customer?.city || "",
      residential_address: customer?.residential_address || "",
      profile_photo_url: customer?.profile_photo_url || "",
      preferred_currency: customer?.preferred_currency || "UGX",
      preferred_language: customer?.preferred_language || "English",
      email_notifications: customer?.email_notifications ?? true,
      sms_notifications: customer?.sms_notifications ?? true,
    });

    setLoading(false);
  }

  function updateField<K extends keyof CustomerProfile>(
    field: K,
    value: CustomerProfile[K]
  ) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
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

    if (!profile.full_name.trim()) {
      setError("Please enter your full name.");
      setSaving(false);
      return;
    }

    const fullName = profile.full_name.trim();
    const phone = profile.phone.trim();

    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        phone,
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
          phone,
          date_of_birth: profile.date_of_birth || null,
          gender: profile.gender || null,
          nationality: profile.nationality.trim() || null,
          country_of_residence:
            profile.country_of_residence.trim() || null,
          alternative_phone: profile.alternative_phone.trim() || null,
          city: profile.city.trim() || null,
          residential_address:
            profile.residential_address.trim() || null,
          profile_photo_url: profile.profile_photo_url.trim() || null,
          preferred_currency: profile.preferred_currency,
          preferred_language: profile.preferred_language,
          email_notifications: profile.email_notifications,
          sms_notifications: profile.sms_notifications,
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

    setMessage("Your personal information has been saved successfully.");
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

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(logoutError.message);
      setSaving(false);
      return;
    }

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
          Manage your Rate-It personal information and preferences.
        </p>

        {message && <div style={styles.success}>{message}</div>}
        {error && <div style={styles.error}>{error}</div>}

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Personal Information</h2>

          <label style={styles.label}>Full Name *</label>
          <input
            style={styles.input}
            type="text"
            value={profile.full_name}
            onChange={(e) => updateField("full_name", e.target.value)}
            placeholder="Enter your full name"
          />

          <label style={styles.label}>Date of Birth</label>
          <input
            style={styles.input}
            type="date"
            value={profile.date_of_birth}
            onChange={(e) => updateField("date_of_birth", e.target.value)}
          />

          <label style={styles.label}>Gender</label>
          <select
            style={styles.input}
            value={profile.gender}
            onChange={(e) => updateField("gender", e.target.value)}
          >
            <option value="">Select gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>

          <label style={styles.label}>Nationality</label>
          <input
            style={styles.input}
            type="text"
            value={profile.nationality}
            onChange={(e) => updateField("nationality", e.target.value)}
            placeholder="Enter your nationality"
          />

          <label style={styles.label}>Profile Photo URL</label>
          <input
            style={styles.input}
            type="url"
            value={profile.profile_photo_url}
            onChange={(e) =>
              updateField("profile_photo_url", e.target.value)
            }
            placeholder="Paste your profile photo URL"
          />

          {profile.profile_photo_url && (
            <div style={styles.photoPreview}>
              <img
                src={profile.profile_photo_url}
                alt="Profile preview"
                style={styles.photo}
              />
            </div>
          )}
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Contact Information</h2>

          <label style={styles.label}>Email Address</label>
          <input
            style={{ ...styles.input, background: "#f1f5f9" }}
            type="email"
            value={profile.email}
            readOnly
          />
          <p style={styles.helper}>
            Your registered email address is managed through your login account.
          </p>

          <label style={styles.label}>Primary Phone Number</label>
          <input
            style={styles.input}
            type="tel"
            value={profile.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="Enter your phone number"
          />

          <label style={styles.label}>Alternative Phone Number</label>
          <input
            style={styles.input}
            type="tel"
            value={profile.alternative_phone}
            onChange={(e) =>
              updateField("alternative_phone", e.target.value)
            }
            placeholder="Enter an alternative phone number"
          />
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Address Information</h2>

          <label style={styles.label}>Country of Residence</label>
          <input
            style={styles.input}
            type="text"
            value={profile.country_of_residence}
            onChange={(e) =>
              updateField("country_of_residence", e.target.value)
            }
            placeholder="Enter your country"
          />

          <label style={styles.label}>City or Town</label>
          <input
            style={styles.input}
            type="text"
            value={profile.city}
            onChange={(e) => updateField("city", e.target.value)}
            placeholder="Enter your city or town"
          />

          <label style={styles.label}>Residential Address</label>
          <textarea
            style={{ ...styles.input, minHeight: "90px", resize: "vertical" }}
            value={profile.residential_address}
            onChange={(e) =>
              updateField("residential_address", e.target.value)
            }
            placeholder="Enter your residential address"
          />
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Preferences</h2>

          <label style={styles.label}>Preferred Currency</label>
          <select
            style={styles.input}
            value={profile.preferred_currency}
            onChange={(e) =>
              updateField("preferred_currency", e.target.value)
            }
          >
            <option value="UGX">UGX - Ugandan Shilling</option>
            <option value="KES">KES - Kenyan Shilling</option>
            <option value="TZS">TZS - Tanzanian Shilling</option>
            <option value="RWF">RWF - Rwandan Franc</option>
            <option value="ETB">ETB - Ethiopian Birr</option>
            <option value="USD">USD - US Dollar</option>
          </select>

          <label style={styles.label}>Preferred Language</label>
          <select
            style={styles.input}
            value={profile.preferred_language}
            onChange={(e) =>
              updateField("preferred_language", e.target.value)
            }
          >
            <option value="English">English</option>
            <option value="Swahili">Swahili</option>
            <option value="French">French</option>
            <option value="Amharic">Amharic</option>
          </select>

          <div style={styles.preferenceRow}>
            <div>
              <strong>Email Notifications</strong>
              <p style={styles.helper}>
                Receive account and booking updates by email.
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.email_notifications}
              onChange={(e) =>
                updateField("email_notifications", e.target.checked)
              }
              style={styles.checkbox}
            />
          </div>

          <div style={styles.preferenceRow}>
            <div>
              <strong>SMS Notifications</strong>
              <p style={styles.helper}>
                Receive updates by text message.
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.sms_notifications}
              onChange={(e) =>
                updateField("sms_notifications", e.target.checked)
              }
              style={styles.checkbox}
            />
          </div>
        </section>

        <button
          onClick={saveProfile}
          disabled={saving}
          style={styles.primaryButton}
        >
          {saving ? "Saving..." : "Save Personal Information"}
        </button>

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

          <button
            onClick={logout}
            disabled={saving}
            style={styles.logoutButton}
          >
            {saving ? "Please wait..." : "Sign Out"}
          </button>
        </section>
      </div>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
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
    background: "#ffffff",
    color: "#0f172a",
  },
  helper: {
    color: "#64748b",
    fontSize: "12px",
    marginTop: "-12px",
    marginBottom: "18px",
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
    marginBottom: "20px",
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
  photoPreview: {
    marginBottom: "18px",
  },
  photo: {
    width: "90px",
    height: "90px",
    objectFit: "cover",
    borderRadius: "50%",
    border: "2px solid #e2e8f0",
  },
  preferenceRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    padding: "15px 0",
    borderTop: "1px solid #e2e8f0",
  },
  checkbox: {
    width: "20px",
    height: "20px",
    cursor: "pointer",
  },
};