"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabase";

export default function ProviderLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      if (loginError) throw loginError;

      if (!data.user) {
        throw new Error("Login failed. Please try again.");
      }

      // Check whether this provider already has a profile.
      const { data: existingProfile, error: lookupError } =
        await supabase
          .from("providers")
          .select("user_id")
          .eq("user_id", data.user.id)
          .maybeSingle();

      if (lookupError) throw lookupError;

      // Restore a missing profile using the metadata saved at signup.
      if (!existingProfile) {
        const metadata = data.user.user_metadata || {};

        const businessName = metadata.business_name;
        const providerType = metadata.provider_type;

        if (!businessName || !providerType) {
          throw new Error(
            "Your provider profile is missing. Please contact Rate-It support for assistance."
          );
        }

        const { error: createError } = await supabase
          .from("providers")
          .insert({
            user_id: data.user.id,
            business_name: businessName,
            provider_type: providerType,
            country: metadata.country || "Uganda",
            contact_name: metadata.contact_name || "",
            phone: metadata.phone || "",
            email: data.user.email || "",
            business_address: metadata.business_address || "",
            verification_status: "pending",
          });

        if (createError) {
          throw new Error(
            `Your login succeeded, but your provider profile could not be restored: ${createError.message}`
          );
        }
      }

      router.push("/providers/dashboard");
      router.refresh();
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-3xl font-bold text-gray-900">
          Provider Login
        </h1>

        <p className="mb-8 text-center text-gray-600">
          Sign in to manage your services and bookings.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block font-medium text-gray-700"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-blue-600"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block font-medium text-gray-700"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-blue-600"
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Don&apos;t have a provider account?{" "}
          <Link
            href="/providers/dashboard/signup"
            className="font-semibold text-blue-600 hover:underline"
          >
            Register here
          </Link>
        </p>
      </div>
    </main>
  );
}