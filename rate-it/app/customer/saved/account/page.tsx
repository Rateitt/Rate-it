"use client";

import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<CustomerProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

    const { data, error: profileError } = await supabase
      .from("customers")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      setError(profileError.message);
      setLoading(false);
      return;
    }

    setProfile({
      ...emptyProfile,
      ...(data || {}),
      full_name:
        data?.full_name || user.user_metadata?.full_name || "",
      email: user.email || "",
      phone: data?.phone || user.user_metadata?.phone || "",
      date_of_birth: data?.date_of_birth || "",
      profile_photo_url: data?.profile_photo_url || "",
      email_notifications: data?.email_notifications ?? true,
      sms_notifications: data?.sms_notifications ?? true,
    });

    setLoading(false);
  }

  function updateField(
    field: keyof CustomerProfile,
    value: string | boolean
  ) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function uploadProfilePhoto(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Your photo must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again before uploading a photo.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${user.id}/profile-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("customer-photos")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage
        .from("customer-photos")
        .getPublicUrl(filePath);

      const photoUrl = publicUrlData.publicUrl;

      const { error: saveError } = await supabase
        .from("customers")
        .upsert(
          {
            id: user.id,
            profile_photo_url: photoUrl,
          },
          { onConflict: "id" }
        );

      if (saveError) {
        throw saveError;
      }

      setProfile((previous) => ({
        ...previous,
        profile_photo_url: photoUrl,
      }));

      setMessage("Your profile photo has been uploaded successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not upload your profile photo."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function saveProfile() {
    setSaving(true);
    setError("");
    setMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Please log in again.");
      setSaving(false);
      return;
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        full_name: profile.full_name,
        phone: profile.phone,
      },
    });

    if (metadataError) {
      setError(metadataError.message);
      setSaving(false);
      return;
    }

    const { error: saveError } = await supabase
      .from("customers")
      .upsert(
        {
          id: user.id,
          full_name: profile.full_name,
          email: user.email,
          phone: profile.phone,
          date_of_birth: profile.date_of_birth || null,
          gender: profile.gender,
          nationality: profile.nationality,
          country_of_residence: profile.country_of_residence,
          alternative_phone: profile.alternative_phone,
          city: profile.city,
          residential_address: profile.residential_address,
          profile_photo_url: profile.profile_photo_url,
          preferred_currency: profile.preferred_currency,
          preferred_language: profile.preferred_language,
          email_notifications: profile.email_notifications,
          sms_notifications: profile.sms_notifications,
        },
        { onConflict: "id" }
      );

    if (saveError) {
      setError(saveError.message);
    } else {
      setMessage("Your personal information has been saved.");
    }

    setSaving(false);
  }

  async function changePassword() {
    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("Your password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    const { error: passwordError } = await supabase.auth.updateUser({
      password,
    });

    if (passwordError) {
      setError(passwordError.message);
      return;
    }

    setPassword("");
    setConfirmPassword("");
    setMessage("Your password has been changed successfully.");
  }

  async function signOut() {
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
          type="button"
          style={styles.backButton}
          onClick={() => router.push("/dashboard")}
        >
          ← Back to Dashboard
        </button>

        <h1 style={styles.heading}>My Account</h1>
        <p style={styles.subtitle}>
          Manage your personal information and account settings.
        </p>

        {message && <div style={styles.success}>{message}</div>}
        {error && <div style={styles.error}>{error}</div>}

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>Profile Photo</h2>

          <div style={styles.photoSection}>
            {profile.profile_photo_url ? (
              <img
                src={profile.profile_photo_url}
                alt="Customer profile"
                style={styles.photo}
              />
            ) : (
              <div style={styles.photoPlaceholder}>
                {profile.full_name
                  ? profile.full_name.charAt(0).toUpperCase()
                  : "?"}
              </div>
            )}

            <div>
              <button
                type="button"
                style={styles.secondaryButton}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Uploading photo..." : "Choose Photo"}
              </button>

              <p style={styles.helpText}>
                JPG, PNG or WebP. Maximum size: 5 MB.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={uploadProfilePhoto}
                style={{ display: "none" }}
              />
            </div>
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>Personal Information</h2>

          <div style={styles.grid}>
            <Field label="Full Name">
              <input
                style={styles.input}
                value={profile.full_name}
                onChange={(e) => updateField("full_name", e.target.value)}
                placeholder="Your full name"
              />
            </Field>

            <Field label="Email Address">
              <input
                style={{ ...styles.input, background: "#f1f5f9" }}
                value={profile.email}
                readOnly
              />
            </Field>

            <Field label="Date of Birth">
              <input
                type="date"
                style={styles.input}
                value={profile.date_of_birth}
                onChange={(e) =>
                  updateField("date_of_birth", e.target.value)
                }
              />
            </Field>

            <Field label="Gender">
              <select
                style={styles.input}
                value={profile.gender}
                onChange={(e) => updateField("gender", e.target.value)}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </Field>

            <Field label="Nationality">
              <input
                style={styles.input}
                value={profile.nationality}
                onChange={(e) => updateField("nationality", e.target.value)}
                placeholder="Your nationality"
              />
            </Field>

            <Field label="Country of Residence">
              <input
                style={styles.input}
                value={profile.country_of_residence}
                onChange={(e) =>
                  updateField("country_of_residence", e.target.value)
                }
                placeholder="Country"
              />
            </Field>

            <Field label="Phone Number">
              <input
                style={styles.input}
                value={profile.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="Your phone number"
              />
            </Field>

            <Field label="Alternative Phone Number">
              <input
                style={styles.input}
                value={profile.alternative_phone}
                onChange={(e) =>
                  updateField("alternative_phone", e.target.value)
                }
                placeholder="Alternative phone number"
              />
            </Field>

            <Field label="City">
              <input
                style={styles.input}
                value={profile.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="Your city"
              />
            </Field>

            <Field label="Preferred Currency">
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
            </Field>

            <Field label="Preferred Language">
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
            </Field>

            <Field label="Residential Address">
              <textarea
                style={styles.textarea}
                value={profile.residential_address}
                onChange={(e) =>
                  updateField("residential_address", e.target.value)
                }
                placeholder="Your residential address"
                rows={3}
              />
            </Field>
          </div>

          <button
            type="button"
            style={styles.primaryButton}
            onClick={saveProfile}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Personal Information"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>Notification Preferences</h2>

          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={profile.email_notifications}
              onChange={(e) =>
                updateField("email_notifications", e.target.checked)
              }
            />
            Receive email notifications
          </label>

          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={profile.sms_notifications}
              onChange={(e) =>
                updateField("sms_notifications", e.target.checked)
              }
            />
            Receive SMS notifications
          </label>

          <p style={styles.helpText}>
            These preferences are saved to your account. Actual email and SMS
            delivery will be connected separately.
          </p>

          <button
            type="button"
            style={styles.primaryButton}
            onClick={saveProfile}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Notification Preferences"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>Change Password</h2>

          <Field label="New Password">
            <input
              type="password"
              style={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
            />
          </Field>

          <Field label="Confirm New Password">
            <input
              type="password"
              style={styles.input}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
            />
          </Field>

          <button
            type="button"
            style={styles.primaryButton}
            onClick={changePassword}
          >
            Change Password
          </button>
        </section>

        <button
          type="button"
          style={styles.signOutButton}
          onClick={signOut}
        >
          Sign Out
        </button>
      </div>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      {children}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f8fafc",
    padding: "30px 16px",
    color: "#172033",
  },
  container: {
    maxWidth: "850px",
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
    fontSize: "30px",
    fontWeight: 700,
    margin: "0 0 8px",
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "25px",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "24px",
    marginBottom: "20px",
  },
  sectionHeading: {
    fontSize: "20px",
    fontWeight: 700,
    margin: "0 0 20px",
  },
  photoSection: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },
  photo: {
    width: "105px",
    height: "105px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "3px solid #e2e8f0",
  },
  photoPlaceholder: {
    width: "105px",
    height: "105px",
    borderRadius: "50%",
    background: "#dbeafe",
    color: "#1d4ed8",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "38px",
    fontWeight: 700,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "18px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    marginBottom: "16px",
  },
  label: {
    fontSize: "14px",
    fontWeight: 600,
    color: "#334155",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "15px",
    background: "#ffffff",
    color: "#172033",
  },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "15px",
    resize: "vertical",
    background: "#ffffff",
    color: "#172033",
  },
  primaryButton: {
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    padding: "12px 20px",
    borderRadius: "7px",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: "10px",
  },
  secondaryButton: {
    background: "#e2e8f0",
    color: "#172033",
    border: "none",
    padding: "11px 18px",
    borderRadius: "7px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "15px",
    fontSize: "15px",
  },
  helpText: {
    color: "#64748b",
    fontSize: "13px",
    marginTop: "8px",
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "13px",
    borderRadius: "7px",
    marginBottom: "18px",
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "13px",
    borderRadius: "7px",
    marginBottom: "18px",
  },
  signOutButton: {
    background: "#ffffff",
    color: "#dc2626",
    border: "1px solid #fecaca",
    padding: "12px 20px",
    borderRadius: "7px",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
    marginBottom: "30px",
  },
};