import { describe, expect, it, vi } from "vitest";
import { resolveGooglePlace } from "./places-service";

describe("Google Places API service", () => {
  it("sends an authenticated text search with a restrictive field mask", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ places: [] }), { status: 200 }));
    await resolveGooglePlace(fetcher, "test-key", "Peacock Salon, Bandra");
    expect(fetcher).toHaveBeenCalledWith(
      "https://places.googleapis.com/v1/places:searchText",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "X-Goog-Api-Key": "test-key" }),
        body: JSON.stringify({ textQuery: "Peacock Salon, Bandra" }),
      }),
    );
    const headers = fetcher.mock.calls[0][1].headers as Record<string, string>;
    expect(headers["X-Goog-FieldMask"]).toContain("places.id");
  });

  it("returns the best match's place ID and core public fields", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      places: [{
        id: "ChIJexamplePlaceId",
        displayName: { text: "Peacock Salon", languageCode: "en" },
        formattedAddress: "12 Turner Rd, Bandra West, Mumbai",
        nationalPhoneNumber: "080 1234 5678",
        websiteUri: "https://peacocksalon.example",
        rating: 4.6,
        userRatingCount: 214,
        googleMapsUri: "https://maps.google.com/?cid=123",
      }],
    }), { status: 200 }));
    await expect(resolveGooglePlace(fetcher, "test-key", "Peacock Salon, Bandra")).resolves.toEqual({
      placeId: "ChIJexamplePlaceId",
      displayName: "Peacock Salon",
      formattedAddress: "12 Turner Rd, Bandra West, Mumbai",
      nationalPhoneNumber: "080 1234 5678",
      websiteUri: "https://peacocksalon.example",
      rating: 4.6,
      userRatingCount: 214,
      googleMapsUri: "https://maps.google.com/?cid=123",
    });
  });

  it("extracts editorial summary and weekday hours when present", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      places: [{
        id: "ChIJexamplePlaceId",
        editorialSummary: { text: "Stylish hotel offering cozy rooms.", languageCode: "en" },
        regularOpeningHours: { weekdayDescriptions: ["Monday: Open 24 hours", "Tuesday: Open 24 hours"] },
      }],
    }), { status: 200 }));
    const result = await resolveGooglePlace(fetcher, "test-key", "The Tivoli");
    expect(result).toMatchObject({
      editorialSummary: "Stylish hotel offering cozy rooms.",
      weekdayDescriptions: ["Monday: Open 24 hours", "Tuesday: Open 24 hours"],
    });
  });

  it("requests the editorial summary and opening hours fields in the mask", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ places: [] }), { status: 200 }));
    await resolveGooglePlace(fetcher, "test-key", "Peacock Salon");
    const headers = fetcher.mock.calls[0][1].headers as Record<string, string>;
    expect(headers["X-Goog-FieldMask"]).toContain("places.editorialSummary");
    expect(headers["X-Goog-FieldMask"]).toContain("places.regularOpeningHours");
  });

  it("returns null when no place matches", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ places: [] }), { status: 200 }));
    await expect(resolveGooglePlace(fetcher, "test-key", "an unmatched query")).resolves.toBeNull();
  });

  it("throws when the Places API rejects the request", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("invalid key", { status: 403 }));
    await expect(resolveGooglePlace(fetcher, "bad-key", "Peacock Salon")).rejects.toThrow(/403/);
  });
});
