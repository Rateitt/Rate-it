"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabase";

export default function ProviderSignupPage() {
  const router = useRouter();

  const [businessName, setBusinessName] = useState("");
  const [providerType, setProviderType] = useState("property_rental");
  const [country, setCountry] = useState("Uganda");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    const profile = {
      business_name: businessName.trim(),
      provider_type: providerType,
      country,
      contact_name: contactName.trim(),
      phone: phone.trim(),
      email: cleanEmail,
      business_address: businessAddress.trim(),
      verification_status: "pending",
    };

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            ...profile,
          },
        },
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("Account creation could not be completed.");
      }

      // When email confirmation is enabled, the profile
      // will be created after the provider confirms and logs in.
      if (!data.session) {
        setMessage(
          "Your provider account has been created. Please check your email, confirm your address, and then log in. Your provider profile will be completed when you log in."
        );
        return;
      }

      // Save the profile when signup immediately creates a session.
      const { data: existingProfile, error: lookupError } =
        await supabase
          .from("providers")
          .select("user_id")
          .eq("user_id", data.user.id)
          .maybeSingle();

      if (lookupError) throw lookupError;

      if (!existingProfile) {
        const { error: profileError } = await supabase
          .from("providers")
          .insert({
            user_id: data.user.id,
            ...profile,
          });

        if (profileError) {
          throw new Error(
            `Your authentication account was created, but your provider profile could not be saved: ${profileError.message}. Please log in again to retry.`
          );
        }
      }

      router.push("/providers/dashboard");
      router.refresh();
    } catch (error: unknown) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-xl rounded-xl bg-white p-6 shadow">
        <h1 className="mb-2 text-2xl font-bold">
          Register as a Provider
        </h1>

        <p className="mb-6 text-gray-600">
          Join Rate-It and list your services on our marketplace.
        </p>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="mb-1 block font-medium">
              Business Name
            </label>
            <input
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Enter business name"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Provider Type
            </label>
            <select
              value={providerType}
              onChange={(e) => setProviderType(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="hotel">Hotel</option>
              <option value="property_rental">Property Rental</option>
              <option value="car_rental">Car Rental</option>
              <option value="airport_transfer">Airport Transfer</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-medium">Country</label>
            <select
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="Uganda">Uganda 🇺🇬</option>
              <option value="Kenya">Kenya 🇰🇪</option>
              <option value="Tanzania">Tanzania 🇹🇿 (including Zanzibar)</option>
              <option value="Rwanda">Rwanda 🇷🇼</option>
              <option value="Ethiopia">Ethiopia 🇪🇹</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Contact Person
            </label>
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Full name"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Phone Number
            </label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Phone number"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Email Address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Email address"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">
              Business Address
            </label>
            <input
              required
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="City and business address"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium">Password</label>
            <input
              required
              type="password"
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Create a password"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Register as Provider"}
          </button>
        </form>
      </div>
    </main>
  );
}