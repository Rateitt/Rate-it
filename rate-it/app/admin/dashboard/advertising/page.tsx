"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Campaign = {
  id: string;
  campaign_name: string;
  category: string;
  headline: string | null;
  description: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  destination_url: string | null;
  price: number;
  currency: string;
  payment_status: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  impressions: number;
  clicks: number;
  advertisers?: {
    organization_name: string;
  };
};

export default function AdvertisingAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [organization, setOrganization] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [campaignName, setCampaignName] = useState("");
  const [category, setCategory] = useState("Tourism Board");
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [price, setPrice] = useState("0");
  const [currency, setCurrency] = useState("USD");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [images, setImages] = useState<File[]>([]);

  useEffect(() => {
    async function checkAdminAndLoad() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error || !user || user.app_metadata?.role !== "admin") {
          window.location.replace("/admin/login");
          return;
        }

        await loadCampaigns();
      } catch {
        setMessage("Could not verify administrator access.");
      } finally {
        setLoading(false);
      }
    }

    checkAdminAndLoad();
  }, []);

  async function loadCampaigns() {
    const { data, error } = await supabase
      .from("advertising_campaigns")
      .select("*, advertisers(organization_name)")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load campaigns: " + error.message);
      return;
    }

    setCampaigns((data || []) as Campaign[]);
  }

  function handleImageSelection(files: FileList | null) {
    if (!files) return;

    const selected = Array.from(files);

    if (selected.length > 5) {
      setMessage("You can upload a maximum of 5 photos per advert.");
      return;
    }

    const invalid = selected.find(
      (file) => !file.type.startsWith("image/")
    );

    if (invalid) {
      setMessage("Please select image files only.");
      return;
    }

    const tooLarge = selected.find(
      (file) => file.size > 10 * 1024 * 1024
    );

    if (tooLarge) {
      setMessage("Each photo must be 10 MB or smaller.");
      return;
    }

    setMessage("");
    setImages(selected);
  }

  async function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const uploadedPaths: string[] = [];
    let advertiserId: string | null = null;
    let campaignCreated = false;

    try {
      if (
        !organization.trim() ||
        !email.trim() ||
        !campaignName.trim()
      ) {
        throw new Error(
          "Please complete the organisation, email and campaign name."
        );
      }

      if (images.length > 5) {
        throw new Error("A maximum of 5 photos is allowed.");
      }

      const campaignPrice = Number(price);

      if (!Number.isFinite(campaignPrice) || campaignPrice < 0) {
        throw new Error("Please enter a valid campaign price.");
      }

      if (
        startsAt &&
        endsAt &&
        new Date(endsAt) <= new Date(startsAt)
      ) {
        throw new Error(
          "The campaign end date must be after its start date."
        );
      }

      if (
        destinationUrl.trim() &&
        !/^https?:\/\//i.test(destinationUrl.trim())
      ) {
        throw new Error(
          "The advert website link must start with https:// or http://."
        );
      }

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (
        authError ||
        !user ||
        user.app_metadata?.role !== "admin"
      ) {
        throw new Error("Administrator access is required.");
      }

      const { data: advertiser, error: advertiserError } =
        await supabase
          .from("advertisers")
          .insert({
            organization_name: organization.trim(),
            contact_name: contactName.trim() || null,
            email: email.trim(),
            phone: phone.trim() || null,
          })
          .select("id")
          .single();

      if (advertiserError) throw advertiserError;

      advertiserId = advertiser.id;

      const imagePaths: string[] = [];

      for (const image of images) {
        const safeName = image.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "-"
        );

        const filePath = `${crypto.randomUUID()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("advertising")
          .upload(filePath, image, {
            upsert: false,
            contentType: image.type,
          });

        if (uploadError) throw uploadError;

        imagePaths.push(filePath);
        uploadedPaths.push(filePath);
      }

      const { error: campaignError } = await supabase
        .from("advertising_campaigns")
        .insert({
          advertiser_id: advertiser.id,
          campaign_name: campaignName.trim(),
          category,
          headline: headline.trim() || null,
          description: description.trim() || null,
          image_url: imagePaths[0] || null,
          image_urls: imagePaths,
          destination_url: destinationUrl.trim() || null,
          price: campaignPrice,
          currency,
          payment_status: "pending",
          status: "pending",
          starts_at: startsAt
            ? new Date(startsAt).toISOString()
            : null,
          ends_at: endsAt
            ? new Date(endsAt).toISOString()
            : null,
        });

      if (campaignError) throw campaignError;

      campaignCreated = true;

      setMessage(
        `Campaign created successfully with ${imagePaths.length} photo(s). It is awaiting approval and payment.`
      );

      setOrganization("");
      setContactName("");
      setEmail("");
      setPhone("");
      setCampaignName("");
      setCategory("Tourism Board");
      setHeadline("");
      setDescription("");
      setDestinationUrl("");
      setPrice("0");
      setCurrency("USD");
      setStartsAt("");
      setEndsAt("");
      setImages([]);

      const fileInput = document.getElementById(
        "advertising-images"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      await loadCampaigns();
    } catch (error) {
      if (!campaignCreated && uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from("advertising")
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error("Photo cleanup failed:", cleanupError);
        }
      }

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while creating the campaign."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateCampaign(
    id: string,
    field: "status" | "payment_status",
    value: string
  ) {
    setMessage("");

    const { error } = await supabase
      .from("advertising_campaigns")
      .update({
        [field]: value,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      setMessage("Update failed: " + error.message);
      return;
    }

    setMessage("Campaign updated successfully.");
    await loadCampaigns();
  }

  function getCampaignImages(campaign: Campaign) {
    if (campaign.image_urls?.length) {
      return campaign.image_urls.slice(0, 5);
    }

    return campaign.image_url
      ? [campaign.image_url]
      : [];
  }

  function getPublicImageUrl(path: string) {
    if (/^https?:\/\//i.test(path)) return path;

    const { data } = supabase.storage
      .from("advertising")
      .getPublicUrl(path);

    return data.publicUrl;
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Loading advertising management...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <header className="bg-gray-950 text-white px-6 py-6">
        <div className="max-w-7xl mx-auto">
          <a
            href="/admin/login/dashboard"
            className="text-blue-300"
          >
            ← Back to Admin Dashboard
          </a>

          <h1 className="text-3xl font-bold mt-3">
            Rate-It Advertising Partners
          </h1>

          <p className="text-gray-300 mt-2">
            Manage paid advertising campaigns and advertisers.
          </p>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 py-10">
        {message && (
          <div
            role="status"
            className="bg-blue-100 text-blue-900 p-4 rounded-lg mb-6"
          >
            {message}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border p-6 mb-10">
          <h2 className="text-2xl font-bold mb-2">
            Create Advertising Campaign
          </h2>

          <p className="text-gray-600 mb-6">
            Register the advertiser and enter the details of their advert.
            Upload up to five photos for each campaign.
          </p>

          <form onSubmit={createCampaign} className="space-y-5">
            <h3 className="font-bold text-lg">
              Advertiser Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Organisation or business name"
                className="border rounded-lg p-3 w-full"
              />

              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact person's name"
                className="border rounded-lg p-3 w-full"
              />

              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Advertiser email"
                className="border rounded-lg p-3 w-full"
              />

              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number"
                className="border rounded-lg p-3 w-full"
              />
            </div>

            <hr />

            <h3 className="font-bold text-lg">
              Campaign Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="Campaign name"
                className="border rounded-lg p-3 w-full"
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="border rounded-lg p-3 w-full"
              >
                <option>Tourism Board</option>
                <option>Airline</option>
                <option>Hotel or Resort</option>
                <option>Tour Operator</option>
                <option>Car Rental</option>
                <option>Travel Agency</option>
                <option>Other</option>
              </select>

              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Advert headline"
                className="border rounded-lg p-3 w-full"
              />

              <input
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
                placeholder="Website link for the advert (https://...)"
                type="url"
                className="border rounded-lg p-3 w-full"
              />
            </div>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Advert description"
              rows={3}
              className="border rounded-lg p-3 w-full"
            />

            <div>
              <label
                htmlFor="advertising-images"
                className="block font-medium mb-2"
              >
                Upload advert photos (maximum 5)
              </label>

              <input
                id="advertising-images"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  handleImageSelection(e.target.files)
                }
                className="border rounded-lg p-3 w-full"
              />

              <p className="text-sm text-gray-500 mt-2">
                Select up to 5 photos. Each photo must be
                10 MB or smaller. Photos are optional.
              </p>

              {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-4">
                  {images.map((file, index) => (
                    <div key={`${file.name}-${index}`}>
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Selected advert photo ${index + 1}`}
                        className="w-full h-28 object-cover rounded-lg border"
                      />

                      <p className="text-xs text-gray-500 mt-1 truncate">
                        Photo {index + 1}: {file.name}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Campaign price"
                className="border rounded-lg p-3 w-full"
              />

              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="border rounded-lg p-3 w-full"
              >
                <option value="USD">USD</option>
                <option value="UGX">UGX</option>
                <option value="KES">KES</option>
                <option value="TZS">TZS</option>
                <option value="RWF">RWF</option>
              </select>

              <div className="text-sm text-gray-500 flex items-center">
                New campaigns start as pending and unpaid.
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Campaign start
                </label>

                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="border rounded-lg p-3 w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Campaign end
                </label>

                <input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="border rounded-lg p-3 w-full"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="bg-blue-700 hover:bg-blue-800 text-white rounded-lg px-6 py-3 font-semibold disabled:opacity-50"
            >
              {saving ? "Creating campaign..." : "Create Campaign"}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-2xl font-bold mb-5">
            Advertising Campaigns
          </h2>

          {campaigns.length === 0 ? (
            <p className="text-gray-600">
              No advertising campaigns have been created yet.
            </p>
          ) : (
            <div className="space-y-5">
              {campaigns.map((campaign) => {
                const campaignImages = getCampaignImages(campaign);

                return (
                  <div
                    key={campaign.id}
                    className="border rounded-xl p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-lg">
                          {campaign.campaign_name}
                        </h3>

                        <p className="text-gray-600">
                          {campaign.advertisers?.organization_name || "Advertiser"}
                          {" · "}
                          {campaign.category}
                        </p>

                        <p className="text-sm text-gray-500 mt-1">
                          {campaign.headline || "No headline"}
                        </p>

                        <p className="text-sm mt-2">
                          {campaign.currency}{" "}
                          {Number(campaign.price).toLocaleString()}
                        </p>

                        <p className="text-sm text-gray-500 mt-1">
                          Impressions: {campaign.impressions} · Clicks: {campaign.clicks}
                        </p>

                        <p className="text-sm text-gray-500 mt-1">
                          Starts:{" "}
                          {campaign.starts_at
                            ? new Date(campaign.starts_at).toLocaleString()
                            : "Not set"}
                          {" · "}
                          Ends:{" "}
                          {campaign.ends_at
                            ? new Date(campaign.ends_at).toLocaleString()
                            : "Not set"}
                        </p>

                        {campaignImages.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 mt-4">
                            {campaignImages.map((path, index) => (
                              <img
                                key={`${path}-${index}`}
                                src={getPublicImageUrl(path)}
                                alt={`${campaign.campaign_name} photo ${index + 1}`}
                                className="w-full h-24 object-cover rounded-lg border"
                              />
                            ))}
                          </div>
                        )}

                        <p className="text-xs text-gray-500 mt-2">
                          {campaignImages.length} photo(s)
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 min-w-48">
                        <label className="text-sm font-medium">
                          Campaign status

                          <select
                            value={campaign.status}
                            onChange={(e) =>
                              updateCampaign(
                                campaign.id,
                                "status",
                                e.target.value
                              )
                            }
                            className="border rounded-lg p-2 w-full mt-1"
                          >
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="active">Active</option>
                            <option value="paused">Paused</option>
                            <option value="completed">Completed</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </label>

                        <label className="text-sm font-medium">
                          Payment status

                          <select
                            value={campaign.payment_status}
                            onChange={(e) =>
                              updateCampaign(
                                campaign.id,
                                "payment_status",
                                e.target.value
                              )
                            }
                            className="border rounded-lg p-2 w-full mt-1"
                          >
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="failed">Failed</option>
                            <option value="refunded">Refunded</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={loadCampaigns}
            className="mt-6 border rounded-lg px-5 py-3 font-semibold"
          >
            Refresh Campaigns
          </button>
        </div>
      </section>
    </main>
  );
}