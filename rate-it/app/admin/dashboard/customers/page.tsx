"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Customer = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  booking_count: number;
  rating_count: number;
  booking_countries: string[];
};

export default function CustomerManagementPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadCustomers(searchTerm = "") {
    setLoading(true);
    setErrorMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setErrorMessage("Your session has expired. Please sign in again.");
        setCustomers([]);
        return;
      }

      const response = await fetch(
        `/api/admin/customers?q=${encodeURIComponent(searchTerm)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading customers."
      );
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadCustomers(search.trim());
  }

  function clearSearch() {
    setSearch("");
    loadCustomers("");
  }

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <header className="bg-gray-950 text-white px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Customer Management
            </h1>
            <p className="text-gray-300 mt-1">
              View and monitor registered Rate-It customers.
            </p>
          </div>

          <Link
            href="/admin/login/dashboard"
            className="border border-gray-500 rounded-lg px-5 py-3 hover:bg-gray-800"
          >
            Back to Admin Dashboard
          </Link>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h2 className="text-2xl font-bold">
                Registered Customers
              </h2>
              <p className="text-gray-600 mt-1">
                Search customer profiles and review their activity.
              </p>
            </div>

            <div className="bg-blue-50 text-blue-800 rounded-lg px-4 py-3">
              <span className="text-sm">Customers displayed: </span>
              <strong>{customers.length}</strong>
            </div>
          </div>

          <form
            onSubmit={handleSearch}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer name, email or phone..."
              className="flex-1 border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              type="submit"
              disabled={loading}
              className="bg-blue-700 text-white rounded-lg px-6 py-3 font-semibold hover:bg-blue-800 disabled:opacity-50"
            >
              Search
            </button>

            <button
              type="button"
              onClick={clearSearch}
              disabled={loading}
              className="border border-gray-300 rounded-lg px-6 py-3 font-semibold hover:bg-gray-100 disabled:opacity-50"
            >
              Clear
            </button>
          </form>
        </div>

        {errorMessage && (
          <div className="bg-red-100 text-red-800 border border-red-200 rounded-lg p-4 mb-6">
            {errorMessage}
          </div>
        )}

        <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-bold">
              Customer Records
            </h2>
          </div>

          {loading ? (
            <div className="p-10 text-center text-gray-600">
              Loading customer records...
            </div>
          ) : customers.length === 0 ? (
            <div className="p-10 text-center text-gray-600">
              No customers found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-600 text-sm">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Email</th>
                    <th className="px-5 py-4">Phone</th>
                    <th className="px-5 py-4">Booking Countries</th>
                    <th className="px-5 py-4">Bookings</th>
                    <th className="px-5 py-4">Ratings</th>
                    <th className="px-5 py-4">Registered</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-semibold">
                        <Link
                          href={`/admin/dashboard/customers/${customer.id}`}
                          className="text-blue-700 hover:text-blue-900 hover:underline"
                        >
                          {customer.full_name || "View Customer"}
                        </Link>
                      </td>

                      <td className="px-5 py-4">
                        {customer.email || "Not provided"}
                      </td>

                      <td className="px-5 py-4">
                        {customer.phone || "Not provided"}
                      </td>

                      <td className="px-5 py-4 min-w-48">
                        {customer.booking_countries?.length ? (
                          <div className="flex flex-wrap gap-2">
                            {customer.booking_countries.map((country) => (
                              <span
                                key={country}
                                className="inline-block bg-blue-50 text-blue-800 border border-blue-100 rounded-full px-3 py-1 text-sm"
                              >
                                {country}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-500 text-sm">
                            No hotel bookings yet
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {customer.booking_count}
                      </td>

                      <td className="px-5 py-4">
                        {customer.rating_count}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {new Date(customer.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}