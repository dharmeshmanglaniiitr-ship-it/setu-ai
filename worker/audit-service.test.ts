import { describe, expect, it } from "vitest";
import { buildApifyInput, scorePublicProfile } from "./audit-service";

describe("audit service", () => {
  it("uses startUrls for a Maps URL", () => {
    expect(buildApifyInput("https://maps.google.com/example")).toMatchObject({
      startUrls: [{ url: "https://maps.google.com/example" }],
      maxCrawledPlacesPerSearch: 1,
      maxReviews: 20,
    });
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
});
