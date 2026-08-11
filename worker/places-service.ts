export interface GooglePlaceMatch {
  placeId: string;
  displayName?: string;
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  editorialSummary?: string;
  weekdayDescriptions?: string[];
}

const FIELD_MASK = "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.googleMapsUri,places.editorialSummary,places.regularOpeningHours";

export async function resolveGooglePlace(fetcher: typeof fetch, apiKey: string, textQuery: string): Promise<GooglePlaceMatch | null> {
  const response = await fetcher("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELD_MASK },
    body: JSON.stringify({ textQuery }),
  });
  if (!response.ok) throw new Error(`Places API failed with ${response.status}`);
  const data = await response.json() as { places?: Array<Record<string, any>> };
  const place = data.places?.[0];
  if (!place?.id) return null;
  return {
    placeId: place.id,
    displayName: place.displayName?.text,
    formattedAddress: place.formattedAddress,
    nationalPhoneNumber: place.nationalPhoneNumber,
    websiteUri: place.websiteUri,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    googleMapsUri: place.googleMapsUri,
    editorialSummary: place.editorialSummary?.text,
    weekdayDescriptions: place.regularOpeningHours?.weekdayDescriptions,
  };
}
