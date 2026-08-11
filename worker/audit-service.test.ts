import { describe, expect, it } from "vitest";
import { buildApifyInput, hasPlaceGaps, mergePlaceSources, resolveGoogleShareInput, scorePublicProfile } from "./audit-service";

describe("audit service", () => {
  it("uses startUrls for a Maps URL", () => {
    expect(buildApifyInput("https://maps.google.com/example")).toMatchObject({
      startUrls: [{ url: "https://maps.google.com/example" }],
      maxCrawledPlacesPerSearch: 1,
      maxReviews: 20,
    });
  });

  it("resolves share.google profile links through explicit redirects into a searchable business query", async () => {
    const calls: string[] = [];
    const finalUrl = "https://www.google.com/search?kgmid=%2Fg%2F1pv1smbkf&q=Dr.+Siddhartha+Gogia&source=sh%2Fx%2Floc";
    const fetcher = async (url: string | URL | Request) => {
      calls.push(String(url));
      if (calls.length === 1) return { status: 302, url: String(url), headers: new Headers({ location: "https://www.google.com/share.google?q=VhqqCIJDmymUkIR36" }) } as Response;
      if (calls.length === 2) return { status: 301, url: String(url), headers: new Headers({ location: finalUrl }) } as Response;
      return { status: 200, url: finalUrl, headers: new Headers() } as Response;
    };
    await expect(resolveGoogleShareInput("https://share.google/VhqqCIJDmymUkIR36", fetcher)).resolves.toBe("Dr. Siddhartha Gogia");
    expect(calls).toHaveLength(2);
  });

  it("falls back to the Google Search page title when the redirect query is opaque", async () => {
    const fetcher = async () => ({
      status: 200,
      url: "https://www.google.com/search?q=EgRoF9hFGIG9zdIGIjAQaWA1t-_5XlNN1BbIq2euTraDh",
      headers: new Headers(),
      text: async () => "<html><title>Dr. Siddhartha Gogia - Google Search</title></html>",
    }) as Response;
    await expect(resolveGoogleShareInput("https://share.google/VhqqCIJDmymUkIR36", fetcher)).resolves.toBe("Dr. Siddhartha Gogia");
  });

  it("uses a URL expander fallback when Google returns an opaque redirect token", async () => {
    const fetcher = async (url: string | URL | Request) => {
      if (String(url).startsWith("https://unshorten.me/json/")) return {
        ok: true,
        json: async () => ({ resolved_url: "https://consent.google.com/ml?continue=https%3A%2F%2Fwww.google.com%2Fsearch%3Fkgmid%3D%252Fg%252F1pv1smbkf%26q%3DDr.%2BSiddhartha%2BGogia" }),
      } as Response;
      return { status: 200, url: "https://www.google.com/search?q=EgRoF9hFGIG9zdIGIjAQaWA1t-_5XlNN1BbIq2euTraDh", headers: new Headers(), text: async () => "<html><title>Google Search</title></html>" } as Response;
    };
    await expect(resolveGoogleShareInput("https://share.google/VhqqCIJDmymUkIR36", fetcher)).resolves.toBe("Dr. Siddhartha Gogia");
  });

  it("uses a city-qualified search for a business name", () => {
    expect(buildApifyInput("Peacock Salon", "Mumbai")).toMatchObject({
      searchStringsArray: ["Peacock Salon"],
      locationQuery: "Mumbai, India",
    });
  });

  it("scores only public profile signals", () => {
    const result = scorePublicProfile({
      title: "Peacock Salon", categoryName: "Beauty salon", description: "Short",
      imageUrls: ["1", "2"], reviewsCount: 12, totalScore: 4.4,
      openingHours: [{ day: "Monday", hours: "9-5" }], phone: "+91", website: "https://example.com",
      reviews: [{ text: "Great", responseFromOwnerText: null }], questionsAndAnswers: [],
      additionalInfo: {}, updatesFromCustomers: [], address: "Bandra",
    });
    expect(result.findings).toHaveLength(10);
    expect(result.findings.find(f => f.factor === "photos")?.status).toBe("bad");
    expect(JSON.stringify(result)).not.toMatch(/direction requests|clicks/i);
  });

  it("credits the real photo count when imageUrls is empty but imagesCount is populated", () => {
    const result = scorePublicProfile({
      title: "The Tivoli", categoryName: "Hotel", description: "", imageUrls: [], imagesCount: 7705,
      reviewsCount: 0, totalScore: 0, openingHours: [], reviews: [], questionsAndAnswers: [], additionalInfo: {},
    });
    expect(result.findings.find(f => f.factor === "photos")).toMatchObject({ status: "ok" });
  });

  it("counts real owner posts from ownerUpdates, not just customer updates", () => {
    const result = scorePublicProfile({
      title: "The Tivoli", categoryName: "Hotel", description: "", imageUrls: [],
      reviewsCount: 0, totalScore: 0, openingHours: [], reviews: [], questionsAndAnswers: [], additionalInfo: {},
      ownerUpdates: [{ text: "Post 1" }, { text: "Post 2" }],
    });
    const posts = result.findings.find(f => f.factor === "posts");
    expect(posts).toMatchObject({ status: "warn" });
    expect(posts?.finding).toMatch(/owner post/i);
    expect(posts?.finding).not.toMatch(/could not be confirmed/i);
  });

  it("still falls back to customer updates when there are no real owner posts", () => {
    const result = scorePublicProfile({
      title: "Peacock Salon", categoryName: "Beauty salon", description: "", imageUrls: [],
      reviewsCount: 0, totalScore: 0, openingHours: [], reviews: [], questionsAndAnswers: [], additionalInfo: {},
      updatesFromCustomers: { text: "A single customer update" },
    });
    const posts = result.findings.find(f => f.factor === "posts");
    expect(posts).toMatchObject({ status: "warn" });
    expect(posts?.finding).toMatch(/could not be confirmed/i);
  });

  it("passes the place ID through to the scored result", () => {
    const result = scorePublicProfile({
      title: "Peacock Salon", categoryName: "Beauty salon", description: "", imageUrls: [],
      reviewsCount: 0, totalScore: 0, openingHours: [], reviews: [], questionsAndAnswers: [], additionalInfo: {},
      placeId: "ChIJexample",
    });
    expect(result.placeId).toBe("ChIJexample");
  });
});

describe("hasPlaceGaps", () => {
  const complete = {
    placeId: "ChIJexample", description: "A complete, thorough description of the business and its services.",
    openingHours: [{ day: "Monday", hours: "9-5" }], address: "Bandra", phone: "+91", website: "https://example.com",
    reviewsCount: 12,
  };

  it("returns false when Apify's data has no meaningful gaps", () => {
    expect(hasPlaceGaps(complete)).toBe(false);
  });

  it("returns true when placeId is missing", () => {
    expect(hasPlaceGaps({ ...complete, placeId: undefined })).toBe(true);
  });

  it("returns true when opening hours are empty", () => {
    expect(hasPlaceGaps({ ...complete, openingHours: [] })).toBe(true);
  });

  it("returns true when a NAP field is missing", () => {
    expect(hasPlaceGaps({ ...complete, website: undefined })).toBe(true);
  });

  it("returns true when review count is zero", () => {
    expect(hasPlaceGaps({ ...complete, reviewsCount: 0 })).toBe(true);
  });
});

describe("mergePlaceSources", () => {
  const place = {
    title: "The Tivoli", categoryName: "Hotel", description: "", imageUrls: [], imagesCount: 0,
    openingHours: [], address: undefined, phone: undefined, website: undefined, reviewsCount: 0, totalScore: 0,
  };

  it("returns the original place unchanged when there is no Places API match", () => {
    expect(mergePlaceSources(place, null)).toEqual(place);
  });

  it("fills the place ID when Apify did not provide one", () => {
    const merged = mergePlaceSources(place, { placeId: "ChIJexample" });
    expect(merged.placeId).toBe("ChIJexample");
  });

  it("fills description from editorialSummary only when Apify's own description is empty", () => {
    const merged = mergePlaceSources(place, { placeId: "ChIJexample", editorialSummary: "Google's summary" });
    expect(merged.description).toBe("Google's summary");

    const withOwnText = mergePlaceSources({ ...place, description: "The owner's own words" }, { placeId: "ChIJexample", editorialSummary: "Google's summary" });
    expect(withOwnText.description).toBe("The owner's own words");
  });

  it("fills opening hours from weekdayDescriptions only when Apify's hours are empty", () => {
    const merged = mergePlaceSources(place, { placeId: "ChIJexample", weekdayDescriptions: ["Monday: 9-5", "Tuesday: 9-5"] });
    expect(merged.openingHours).toEqual(["Monday: 9-5", "Tuesday: 9-5"]);
  });

  it("fills NAP fields individually without overwriting present ones", () => {
    const merged = mergePlaceSources({ ...place, phone: "+91 present" }, {
      placeId: "ChIJexample", formattedAddress: "Real address", nationalPhoneNumber: "should not be used", websiteUri: "https://real.example",
    });
    expect(merged.address).toBe("Real address");
    expect(merged.phone).toBe("+91 present");
    expect(merged.website).toBe("https://real.example");
  });

  it("fills reviews count and rating when Apify's crawl returned zero", () => {
    const merged = mergePlaceSources(place, { placeId: "ChIJexample", userRatingCount: 10116, rating: 4.2 });
    expect(merged.reviewsCount).toBe(10116);
    expect(merged.totalScore).toBe(4.2);
  });
});
