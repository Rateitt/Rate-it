"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Advertiser = {
  id: string;
  organization_name: string;
  contact_name: string | null;
  email: string;
  phone: string | null;
};

type Campaign = {
  id: string;
  advertiser_id: string;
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
  advertisers?: Advertiser;
};

type FormMode = "create" | "edit" | "rerun";

function toLocalDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

export default function AdvertisingAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [mode, setMode] = useState<FormMode>("create");
  const [editingCampaign, setEditingCampaign] =
    useState<Campaign | null>(null);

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
  const [existingImages, setExistingImages] = useState<string[]>([]);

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
      .select("*, advertisers(*)")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load campaigns: " + error.message);
      return;
    }

    setCampaigns((data || []) as Campaign[]);
  }

  function resetForm() {
    setMode("create");
    setEditingCampaign(null);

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
    setExistingImages([]);

    const fileInput = document.getElementById(
      "advertising-images"
    ) as HTMLInputElement | null;

    if (fileInput) fileInput.value = "";
  }

  function openCampaignEditor(
    campaign: Campaign,
    selectedMode: "edit" | "rerun"
  ) {
    const advertiser = campaign.advertisers;

    if (!advertiser) {
      setMessage(
        "Advertiser details could not be loaded. Please refresh and try again."
      );
      return;
    }

    setMode(selectedMode);
    setEditingCampaign(campaign);

    setOrganization(advertiser.organization_name || "");
    setContactName(advertiser.contact_name || "");
    setEmail(advertiser.email || "");
    setPhone(advertiser.phone || "");

    setCampaignName(campaign.campaign_name);
    setCategory(campaign.category);
    setHeadline(campaign.headline || "");
    setDescription(campaign.description || "");
    setDestinationUrl(campaign.destination_url || "");
    setPrice(String(campaign.price));
    setCurrency(campaign.currency);

    setStartsAt(
      selectedMode === "edit"
        ? toLocalDateTime(campaign.starts_at)
        : ""
    );

    setEndsAt(
      selectedMode === "edit"
        ? toLocalDateTime(campaign.ends_at)
        : ""
    );

    setImages([]);
    setExistingImages(
      campaign.image_urls?.length
        ? campaign.image_urls.slice(0, 5)
        : campaign.image_url
          ? [campaign.image_url]
          : []
    );

    const fileInput = document.getElementById(
      "advertising-images"
    ) as HTMLInputElement | null;

    if (fileInput) fileInput.value = "";

    setMessage(
      selectedMode === "edit"
        ? "Campaign loaded for editing. Make your changes below."
        : "Campaign details loaded. Choose the new start and end dates and times."
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleImageSelection(files: FileList | null) {
    if (!files) return;

    const selected = Array.from(files);

    if (selected.length + existingImages.length > 5) {
      setMessage(
        "You can have a maximum of 5 photos in total. Remove some existing photos first if necessary."
      );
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

  function removeExistingImage(index: number) {
    setExistingImages((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function saveCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    const uploadedPaths: string[] = [];
    let campaignSaved = false;

    try {
      if (!organization.trim() || !email.trim() || !campaignName.trim()) {
        throw new Error(
          "Please complete the organisation, email and campaign name."
        );
      }

      if (images.length + existingImages.length > 5) {
        throw new Error("A maximum of 5 photos is allowed.");
      }

      const campaignPrice = Number(price);

      if (!Number.isFinite(campaignPrice) || campaignPrice < 0) {
        throw new Error("Please enter a valid campaign price.");
      }

      if (!startsAt || !endsAt) {
        throw new Error(
          "Please select both the campaign start and end date and time."
        );
      }

      if (new Date(endsAt) <= new Date(startsAt)) {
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

      let advertiserId: string;

      if (mode === "create") {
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
      } else {
        if (!editingCampaign) {
          throw new Error("No campaign has been selected.");
        }

        advertiserId = editingCampaign.advertiser_id;

        const { error: advertiserError } = await supabase
          .from("advertisers")
          .update({
            organization_name: organization.trim(),
            contact_name: contactName.trim() || null,
            email: email.trim(),
            phone: phone.trim() || null,
          })
          .eq("id", advertiserId);

        if (advertiserError) throw advertiserError;
      }

      const uploadedImagePaths: string[] = [];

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

        uploadedImagePaths.push(filePath);
        uploadedPaths.push(filePath);
      }

      const finalImagePaths = [
        ...existingImages,
        ...uploadedImagePaths,
      ];

      const campaignData = {
        advertiser_id: advertiserId,
        campaign_name: campaignName.trim(),
        category,
        headline: headline.trim() || null,
        description: description.trim() || null,
        image_url: finalImagePaths[0] || null,
        image_urls: finalImagePaths,
        destination_url: destinationUrl.trim() || null,
        price: campaignPrice,
        currency,
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (mode === "edit") {
        if (!editingCampaign) {
          throw new Error("No campaign selected for editing.");
        }

        const { error } = await supabase
          .from("advertising_campaigns")
          .update(campaignData)
          .eq("id", editingCampaign.id);

        if (error) throw error;

        campaignSaved = true;
        setMessage("Campaign edited successfully.");
      } else {
        const { error } = await supabase
          .from("advertising_campaigns")
          .insert({
            ...campaignData,
            payment_status: "pending",
            status: "pending",
          });

        if (error) throw error;

        campaignSaved = true;

        setMessage(
          mode === "rerun"
            ? "Campaign scheduled again successfully! The new campaign is Pending and Unpaid until you confirm payment and activate it. The previous campaign remains in your history."
            : `Campaign created successfully with ${finalImagePaths.length} photo(s). It is awaiting approval and payment.`
        );
      }

      resetForm();
      await loadCampaigns();
    } catch (error) {
      if (!campaignSaved && uploadedPaths.length > 0) {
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
          : "Something went wrong while saving the campaign."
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

    return campaign.image_url ? [campaign.image_url] : [];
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

        <div
          id="campaign-form"
          className="bg-white rounded-xl shadow-sm border p-6 mb-10"
        >
          <h2 className="text-2xl font-bold mb-2">
            {mode === "edit"
              ? "Edit Advertising Campaign"
              : mode === "rerun"
                ? "Run Advertising Campaign Again"
                : "Create Advertising Campaign"}
          </h2>

          <p className="text-gray-600 mb-6">
            {mode === "edit"
              ? "Update the existing campaign details."
              : mode === "rerun"
                ? "The previous campaign details have been copied. Choose new dates and times for this new campaign."
                : "Register the advertiser and enter the details of their advert. Upload up to five photos."}
          </p>

          {mode === "rerun" && (
            <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg p-4 mb-6">
              <strong>Repeat campaign:</strong> Advertiser details,
              description and photos have been carried over.
              The new campaign will start Pending and Unpaid.
            </div>
          )}

          <form onSubmit={saveCampaign} className="space-y-5">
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
                Advert photos (maximum 5 in total)
              </label>

              {existingImages.length > 0 && (
                <>
                  <p className="text-sm text-gray-600 mb-2">
                    Existing photos. Remove any you no longer want.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-4">
                    {existingImages.map((path, index) => (
                      <div key={`${path}-${index}`}>
                        <img
                          src={getPublicImageUrl(path)}
                          alt={`Existing advert photo ${index + 1}`}
                          className="w-full h-28 object-cover rounded-lg border"
                        />

                        <button
                          type="button"
                          onClick={() => removeExistingImage(index)}
                          className="text-red-600 text-sm font-semibold mt-2"
                        >
                          Remove photo
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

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
                Select additional photos if needed. Each photo must be
                10 MB or smaller.
              </p>

              {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-4">
                  {images.map((file, index) => (
                    <div key={`${file.name}-${index}`}>
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`New advert photo ${index + 1}`}
                        className="w-full h-28 object-cover rounded-lg border"
                      />
                      <p className="text-xs text-gray-500 mt-1 truncate">
                        {file.name}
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
                {mode === "edit"
                  ? "Editing the existing campaign."
                  : mode === "rerun"
                    ? "A new campaign will be Pending and Unpaid."
                    : "New campaigns start as Pending and Unpaid."}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Campaign start
                </label>

                <input
                  required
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
                  required
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="border rounded-lg p-3 w-full"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-700 hover:bg-blue-800 text-white rounded-lg px-6 py-3 font-semibold disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : mode === "edit"
                    ? "Save Changes"
                    : mode === "rerun"
                      ? "Schedule Campaign Again"
                      : "Create Campaign"}
              </button>

              {mode !== "create" && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="border rounded-lg px-6 py-3 font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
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

                        <button
                          type="button"
                          onClick={() =>
                            openCampaignEditor(campaign, "edit")
                          }
                          className="bg-gray-800 hover:bg-gray-900 text-white rounded-lg px-4 py-2 font-semibold"
                        >
                          Edit Campaign
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openCampaignEditor(campaign, "rerun")
                          }
                          className="bg-blue-700 hover:bg-blue-800 text-white rounded-lg px-4 py-2 font-semibold"
                        >
                          ↻ Run Again
                        </button>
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