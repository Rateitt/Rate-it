"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
} from "react";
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
  sms_notifications: false,
};

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f5f7fb",
    padding: "32px 16px",
    color: "#172033",
  },
  container: {
    maxWidth: "850px",
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "24px",
  },
  title: {
    fontSize: "28px",
    fontWeight: 800,
    margin: 0,
  },
  subtitle: {
    color: "#64748b",
    marginTop: "7px",
    fontSize: "14px",
  },
  card: {
    background: "#ffffff",
    borderRadius: "14px",
    padding: "24px",
    marginBottom: "20px",
    border: "1px solid #e5eaf2",
    boxShadow: "0 3px 12px rgba(15,23,42,0.04)",
  },
  sectionTitle: {
    fontSize: "19px",
    fontWeight: 750,
    margin: "0 0 18px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
  },
  label: {
    fontSize: "13px",
    fontWeight: 650,
    color: "#334155",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#ffffff",
    color: "#172033",
    outlineColor: "#2563eb",
  },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    minHeight: "90px",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "14px",
    resize: "vertical",
    fontFamily: "inherit",
  },
  primaryButton: {
    background: "#0f766e",
    color: "#ffffff",
    border: 0,
    borderRadius: "8px",
    padding: "12px 20px",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    background: "#ffffff",
    color: "#334155",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    padding: "11px 16px",
    fontWeight: 650,
    cursor: "pointer",
  },
  dangerButton: {
    background: "#dc2626",
    color: "#ffffff",
    border: 0,
    borderRadius: "8px",
    padding: "12px 18px",
    fontWeight: 700,
    cursor: "pointer",
  },
  message: {
    padding: "12px 14px",
    borderRadius: "8px",
    marginBottom: "16px",
    fontSize: "14px",
    overflowWrap: "anywhere",
  },
  photo: {
    width: "110px",
    height: "110px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "3px solid #e2e8f0",
    background: "#f1f5f9",
  },
  checkboxRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "14px",
    fontSize: "14px",
  },
};

function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return String(error);
}

export default function CustomerAccountPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<CustomerProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    loadAccount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAccount() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/customer/login");
        return;
      }

      const { data, error: profileError } = await supabase
        .from("customers")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      setProfile({
        ...emptyProfile,
        ...(data || {}),
        email: data?.email || user.email || "",
        full_name:
          data?.full_name ||
          user.user_metadata?.full_name ||
          "",
      });
    } catch (err) {
      setError(`Could not load your account: ${getErrorMessage(err)}`);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleCheckboxChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, checked } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: checked,
    }));
  }

  async function saveProfile() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in again.");

      const fullName =
        profile.full_name.trim() ||
        user.user_metadata?.full_name ||
        "";

      if (!fullName) {
        throw new Error("Please enter your full name before saving.");
      }

      const email = profile.email.trim() || user.email || "";

      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName,
        },
      });

      if (metadataError) throw metadataError;

      const { error: saveError } = await supabase
        .from("customers")
        .upsert(
          {
            id: user.id,
            full_name: fullName,
            email,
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

      if (saveError) throw saveError;

      setProfile((previous) => ({
        ...previous,
        full_name: fullName,
        email,
      }));

      setSuccess("Your account details have been saved successfully.");
    } catch (err) {
      setError(`Could not save your account: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  }

  async function uploadProfilePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Your profile photo must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setUploadingPhoto(true);

    let stage = "Checking your account";

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in again.");

      const fullName =
        profile.full_name.trim() ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "";

      if (!fullName) {
        throw new Error(
          "Please enter your full name in your account before uploading a photo."
        );
      }

      const email = profile.email.trim() || user.email || "";

      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${user.id}/profile-${Date.now()}.${extension}`;

      stage = "Uploading photo to Supabase Storage";

      const { error: uploadError } = await supabase.storage
        .from("customer-photos")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      stage = "Getting the uploaded photo URL";

      const { data: publicUrlData } = supabase.storage
        .from("customer-photos")
        .getPublicUrl(filePath);

      const photoUrl = publicUrlData.publicUrl;

      if (!photoUrl) {
        throw new Error("Supabase did not return a public photo URL.");
      }

      stage = "Saving your photo to your customer account";

      const { error: savePhotoError } = await supabase
        .from("customers")
        .upsert(
          {
            id: user.id,
            full_name: fullName,
            email,
            profile_photo_url: photoUrl,
          },
          { onConflict: "id" }
        );

      if (savePhotoError) throw savePhotoError;

      setProfile((previous) => ({
        ...previous,
        full_name: fullName,
        email,
        profile_photo_url: photoUrl,
      }));

      setSuccess("Your profile photo has been uploaded successfully.");
    } catch (err) {
      setError(`${stage}: ${getErrorMessage(err)}`);
    } finally {
      setUploadingPhoto(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function changePassword() {
    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Your new password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Your new passwords do not match.");
      return;
    }

    setChangingPassword(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user?.email) throw new Error("Please sign in again.");

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

      if (verifyError) {
        throw new Error("Your current password is incorrect.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setSuccess("Your password has been changed successfully.");
    } catch (err) {
      setError(`Could not change your password: ${getErrorMessage(err)}`);
    } finally {
      setChangingPassword(false);
    }
  }

  async function signOut() {
    setError("");

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(`Could not sign out: ${signOutError.message}`);
      return;
    }

    router.replace("/customer/login");
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <p>Loading your account...</p>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>My Account</h1>
            <p style={styles.subtitle}>
              Manage your personal details and account settings.
            </p>
          </div>

          <button
            type="button"
            style={styles.secondaryButton}
            onClick={() => router.push("/customer/saved")}
          >
            Back to Saved
          </button>
        </header>

        {error && (
          <div
            role="alert"
            style={{
              ...styles.message,
              background: "#fef2f2",
              color: "#b91c1c",
              border: "1px solid #fecaca",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            style={{
              ...styles.message,
              background: "#ecfdf5",
              color: "#047857",
              border: "1px solid #a7f3d0",
            }}
          >
            {success}
          </div>
        )}

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Profile Photo</h2>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "20px",
              flexWrap: "wrap",
            }}
          >
            {profile.profile_photo_url ? (
              <img
                src={profile.profile_photo_url}
                alt="Customer profile"
                style={styles.photo}
              />
            ) : (
              <div
                style={{
                  ...styles.photo,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "34px",
                  color: "#94a3b8",
                }}
              >
                👤
              </div>
            )}

            <div>
              <p style={{ fontSize: "14px", color: "#64748b" }}>
                Choose a JPG, PNG or WebP image. Maximum size: 5 MB.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={uploadProfilePhoto}
                style={{ display: "none" }}
                id="customer-profile-photo"
              />

              <button
                type="button"
                style={styles.primaryButton}
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingPhoto ? "Uploading..." : "Choose Profile Photo"}
              </button>
            </div>
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Personal Information</h2>

          <div style={styles.grid}>
            <label style={styles.field}>
              <span style={styles.label}>Full Name</span>
              <input
                style={styles.input}
                name="full_name"
                value={profile.full_name}
                onChange={handleChange}
                placeholder="Your full name"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Email Address</span>
              <input
                style={styles.input}
                type="email"
                name="email"
                value={profile.email}
                onChange={handleChange}
                placeholder="Your email address"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Phone Number</span>
              <input
                style={styles.input}
                name="phone"
                value={profile.phone}
                onChange={handleChange}
                placeholder="Phone number"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Alternative Phone</span>
              <input
                style={styles.input}
                name="alternative_phone"
                value={profile.alternative_phone}
                onChange={handleChange}
                placeholder="Alternative phone number"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Date of Birth</span>
              <input
                style={styles.input}
                type="date"
                name="date_of_birth"
                value={profile.date_of_birth}
                onChange={handleChange}
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Gender</span>
              <select
                style={styles.input}
                name="gender"
                value={profile.gender}
                onChange={handleChange}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Nationality</span>
              <input
                style={styles.input}
                name="nationality"
                value={profile.nationality}
                onChange={handleChange}
                placeholder="Nationality"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Country of Residence</span>
              <input
                style={styles.input}
                name="country_of_residence"
                value={profile.country_of_residence}
                onChange={handleChange}
                placeholder="Country of residence"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>City</span>
              <input
                style={styles.input}
                name="city"
                value={profile.city}
                onChange={handleChange}
                placeholder="City"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Preferred Currency</span>
              <select
                style={styles.input}
                name="preferred_currency"
                value={profile.preferred_currency}
                onChange={handleChange}
              >
                <option value="UGX">UGX - Ugandan Shilling</option>
                <option value="KES">KES - Kenyan Shilling</option>
                <option value="TZS">TZS - Tanzanian Shilling</option>
                <option value="RWF">RWF - Rwandan Franc</option>
                <option value="ETB">ETB - Ethiopian Birr</option>
                <option value="USD">USD - US Dollar</option>
              </select>
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Preferred Language</span>
              <select
                style={styles.input}
                name="preferred_language"
                value={profile.preferred_language}
                onChange={handleChange}
              >
                <option value="English">English</option>
                <option value="Swahili">Swahili</option>
                <option value="French">French</option>
              </select>
            </label>
          </div>

          <label style={{ ...styles.field, marginTop: "16px" }}>
            <span style={styles.label}>Residential Address</span>
            <textarea
              style={styles.textarea}
              name="residential_address"
              value={profile.residential_address}
              onChange={handleChange}
              placeholder="Your residential address"
            />
          </label>

          <button
            type="button"
            style={{ ...styles.primaryButton, marginTop: "20px" }}
            disabled={saving}
            onClick={saveProfile}
          >
            {saving ? "Saving..." : "Save Account Details"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Notification Preferences</h2>

          <p style={{ color: "#64748b", fontSize: "14px" }}>
            Choose how you would like to receive notifications from Rate-It.
            These settings save your preferences; actual email and SMS delivery
            must be connected separately.
          </p>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              name="email_notifications"
              checked={profile.email_notifications}
              onChange={handleCheckboxChange}
            />
            Receive email notifications
          </label>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              name="sms_notifications"
              checked={profile.sms_notifications}
              onChange={handleCheckboxChange}
            />
            Receive SMS notifications
          </label>

          <button
            type="button"
            style={styles.primaryButton}
            disabled={saving}
            onClick={saveProfile}
          >
            {saving ? "Saving..." : "Save Notification Preferences"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Change Password</h2>

          <div style={styles.grid}>
            <label style={styles.field}>
              <span style={styles.label}>Current Password</span>
              <input
                style={styles.input}
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Current password"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>New Password</span>
              <input
                style={styles.input}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="New password"
              />
            </label>

            <label style={styles.field}>
              <span style={styles.label}>Confirm New Password</span>
              <input
                style={styles.input}
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
              />
            </label>
          </div>

          <button
            type="button"
            style={{ ...styles.primaryButton, marginTop: "18px" }}
            disabled={changingPassword}
            onClick={changePassword}
          >
            {changingPassword ? "Changing Password..." : "Update Password"}
          </button>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Sign Out</h2>

          <p style={{ color: "#64748b", fontSize: "14px" }}>
            Sign out of your Rate-It customer account on this device.
          </p>

          <button
            type="button"
            style={styles.dangerButton}
            onClick={signOut}
          >
            Sign Out
          </button>
        </section>
      </div>
    </main>
  );
}