import { describe, expect, it } from "vitest";
import { buildApifyInput, resolveGoogleShareInput, scorePublicProfile } from "./audit-service";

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
});
