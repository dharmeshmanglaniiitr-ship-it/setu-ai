import { AUDIT_FACTORS, computeAuditScore, type AuditResult, type AuditStatus, type Finding } from "../src/lib/audit";
import type { GooglePlaceMatch } from "./places-service";

type Place = Record<string, any>;

export function hasPlaceGaps(place: Place): boolean {
  const hoursCount = Array.isArray(place.openingHours) ? place.openingHours.length : Object.keys(place.openingHours || {}).length;
  return !place.placeId
    || !String(place.description || "").trim()
    || hoursCount === 0
    || !place.address || !place.phone || !place.website
    || !(Number(place.reviewsCount || 0) > 0);
}

export function mergePlaceSources(place: Place, match?: GooglePlaceMatch | null): Place {
  if (!match) return place;
  const merged: Place = { ...place };
  if (!merged.placeId && match.placeId) merged.placeId = match.placeId;
  if (!String(merged.description || "").trim() && match.editorialSummary) merged.description = match.editorialSummary;
  const hoursCount = Array.isArray(merged.openingHours) ? merged.openingHours.length : Object.keys(merged.openingHours || {}).length;
  if (hoursCount === 0 && match.weekdayDescriptions?.length) merged.openingHours = match.weekdayDescriptions;
  if (!merged.address && match.formattedAddress) merged.address = match.formattedAddress;
  if (!merged.phone && match.nationalPhoneNumber) merged.phone = match.nationalPhoneNumber;
  if (!merged.website && match.websiteUri) merged.website = match.websiteUri;
  if (!(Number(merged.reviewsCount || 0) > 0) && match.userRatingCount) merged.reviewsCount = match.userRatingCount;
  if (!(Number(merged.totalScore || 0) > 0) && match.rating) merged.totalScore = match.rating;
  return merged;
}

export async function resolveGoogleShareInput(query: string, fetcher: typeof fetch = fetch): Promise<string> {
  let inputUrl: URL;
  try { inputUrl = new URL(query); } catch { return query; }
  if (inputUrl.hostname !== "share.google") return query;
  const isOpaque = (value: string) => value.length > 30 && /^[A-Za-z0-9_-]+$/.test(value);
  let current = inputUrl;
  for (let redirects = 0; redirects < 6; redirects++) {
    const response = await fetcher(current, {
      redirect: "manual",
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126 Safari/537.36", "accept-language": "en-IN,en;q=0.9" },
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      current = new URL(location, current);
      const redirectQuery = current.searchParams.get("q")?.trim();
      if (redirectQuery && current.pathname !== "/share.google" && !isOpaque(redirectQuery)) return redirectQuery;
      continue;
    }
    current = new URL(response.url || current.href);
    const finalQuery = current.searchParams.get("q")?.trim();
    if (finalQuery && !isOpaque(finalQuery)) return finalQuery;
    const html = await response.text();
    const title = html.match(/<title[^>]*>(.*?)\s+-\s+Google Search<\/title>/i)?.[1]
      ?.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
    if (title) return title;
    break;
  }
  try {
    const expanded = await fetcher(`https://unshorten.me/json/${encodeURIComponent(query)}`, { headers: { accept: "application/json" } });
    if (expanded.ok) {
      const data = await expanded.json() as { resolved_url?: string };
      let expandedUrl = data.resolved_url ? new URL(data.resolved_url) : undefined;
      for (let nested = 0; expandedUrl && nested < 3; nested++) {
        const expandedQuery = expandedUrl.searchParams.get("q")?.trim();
        if (expandedQuery && !isOpaque(expandedQuery)) return expandedQuery;
        const continuation = expandedUrl.searchParams.get("continue");
        expandedUrl = continuation ? new URL(continuation) : undefined;
      }
    }
  } catch { /* The direct resolver remains the fallback. */ }
  return current.href;
}

export function buildApifyInput(query: string, city?: string) {
  const common = { maxCrawledPlacesPerSearch: 1, scrapePlaceDetailPage: true, maxReviews: 20, reviewsSort: "newest", language: "en", countryCode: "in" };
  if (/^https?:\/\//i.test(query)) return { ...common, startUrls: [{ url: query }] };
  return { ...common, searchStringsArray: [query], locationQuery: `${city || "India"}${city ? ", India" : ""}` };
}

function item(factor: typeof AUDIT_FACTORS[number], status: AuditStatus, finding: string, fix: string, impact: string): Finding {
  return { factor: factor.key, label: factor.label, weight: factor.weight, status, finding, fix, impact };
}

export function scorePublicProfile(place: Place): Omit<AuditResult, "auditToken"> {
  const f = Object.fromEntries(AUDIT_FACTORS.map(x => [x.key, x])) as Record<string, typeof AUDIT_FACTORS[number]>;
  const description = String(place.description || "");
  const photos = Math.max(Array.isArray(place.imageUrls) ? place.imageUrls.length : 0, Number(place.imagesCount || 0));
  const reviews = Number(place.reviewsCount || 0);
  const rating = Number(place.totalScore || 0);
  const reviewRows = Array.isArray(place.reviews) ? place.reviews : [];
  const responses = reviewRows.length ? reviewRows.filter((r: Place) => r.responseFromOwnerText || r.responseFromOwner).length / reviewRows.length : 0;
  const ownerPosts = Array.isArray(place.ownerUpdates) ? place.ownerUpdates.length : 0;
  const customerUpdates = Array.isArray(place.updatesFromCustomers) ? place.updatesFromCustomers.length : (place.updatesFromCustomers ? 1 : 0);
  const posts = ownerPosts + customerUpdates;
  const hours = Array.isArray(place.openingHours) ? place.openingHours.length : Object.keys(place.openingHours || {}).length;
  const qa = Array.isArray(place.questionsAndAnswers) ? place.questionsAndAnswers : [];
  const answeredQa = qa.filter((q: Place) => q.answer || q.answers?.length).length;
  const services = place.additionalInfo?.Services || place.services || place.menu;
  const findings: Finding[] = [
    item(f.category, place.categoryName ? "ok" : "bad", place.categoryName ? `Primary category is set to ${place.categoryName}.` : "No specific primary category was visible.", "Choose the single most specific category for the main service.", "+ reach"),
    item(f.description, description.length >= 700 ? "ok" : description.length >= 200 ? "warn" : "bad", description ? `The public description is ${description.length} characters long.` : "No public business description was found.", "Add a clear description covering services, area and what makes the business useful.", "+ trust"),
    item(f.photos, photos >= 15 ? "ok" : photos >= 6 ? "warn" : "bad", `${photos} public photos were found.`, "Add at least 15 varied photos, then publish fresh photos regularly.", "+ trust"),
    item(f.posts, posts > 0 ? "warn" : "bad",
      ownerPosts > 0
        ? `${ownerPosts} recent owner post${ownerPosts === 1 ? "" : "s"} were visible.`
        : customerUpdates > 0
          ? `${customerUpdates} public customer update${customerUpdates === 1 ? "" : "s"} were visible; recent owner post cadence could not be confirmed.`
          : "No recent public post activity was visible.",
      "Publish one helpful offer, update or customer story every week.", "+ calls"),
    item(f.reviews, reviews >= 50 && rating >= 4.2 ? "ok" : reviews >= 10 && rating >= 4 ? "warn" : "bad", `${reviews} reviews with a ${rating || "not visible"} rating were found.`, "Ask recent happy customers for honest Google reviews.", "+ trust"),
    item(f.responses, responses >= .9 ? "ok" : responses >= .5 ? "warn" : "bad", reviewRows.length ? `${Math.round(responses * 100)}% of the sampled reviews had an owner response.` : "Review-response coverage was not visible in the public sample.", "Reply personally to every new review, including critical feedback.", "+ trust"),
    item(f.hours, hours >= 7 ? "ok" : hours > 0 ? "warn" : "bad", hours ? `Public opening hours were listed for ${hours} day entries.` : "Complete public opening hours were not found.", "Add complete regular and holiday hours.", "+ walk-ins"),
    item(f.services, services ? "warn" : "bad", services ? "Some service information was visible, but completeness could not be confirmed." : "A public services or menu list was not found.", "List every core service, and add prices where appropriate.", "+ reach"),
    item(f.qa, qa.length && answeredQa === qa.length ? "ok" : qa.length ? "warn" : "bad", qa.length ? `${answeredQa} of ${qa.length} visible questions had answers.` : "No answered public questions were found.", "Answer every question and add useful customer FAQs.", "+ trust"),
    item(f.nap, place.address && place.phone && place.website ? "ok" : place.address && place.phone ? "warn" : "bad", `Address ${place.address ? "is visible" : "was not found"}; phone ${place.phone ? "is visible" : "was not found"}; website ${place.website ? "is linked" : "is not linked"}.`, "Keep name, address and phone consistent and add the best website or booking link.", "+ calls"),
  ];
  return { score: computeAuditScore(findings), biz: String(place.title || "Local business"), category: String(place.categoryName || "Local business"), source: "apify", findings, placeId: place.placeId || undefined };
}

export async function fetchApifyPlace(token: string, query: string, city?: string): Promise<Place> {
  const normalizedQuery = await resolveGoogleShareInput(query);
  const actor = encodeURIComponent("compass/crawler-google-places");
  const url = `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=90`;
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(buildApifyInput(normalizedQuery, city)) });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Apify failed with ${response.status}; normalized=${normalizedQuery}; detail=${detail}`);
  }
  const rows = await response.json() as Place[];
  if (!rows.length) throw new Error("No Google listing found");
  return rows[0];
}
