export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  apartment: "Apartment",
  townhouse: "Townhouse",
  house: "House",
  cluster: "Cluster home",
  duplex: "Duplex",
  cottage: "Cottage",
  granny_flat: "Granny flat",
  studio: "Studio / bachelor",
  room: "Room / shared",
  penthouse: "Penthouse",
  other: "Other",
};

export const FURNISHING_LABELS: Record<string, string> = {
  furnished: "Furnished",
  semi_furnished: "Semi-furnished",
  unfurnished: "Unfurnished",
};

export const PROVINCE_OPTIONS: { code: string; name: string }[] = [
  { code: "EC", name: "Eastern Cape" },
  { code: "FS", name: "Free State" },
  { code: "GP", name: "Gauteng" },
  { code: "KZN", name: "KwaZulu-Natal" },
  { code: "LP", name: "Limpopo" },
  { code: "MP", name: "Mpumalanga" },
  { code: "NC", name: "Northern Cape" },
  { code: "NW", name: "North West" },
  { code: "WC", name: "Western Cape" },
];

export function provinceName(code: string): string {
  return PROVINCE_OPTIONS.find((province) => province.code === code)?.name ?? code;
}

export function formatRand(value: number): string {
  return `R ${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;
}

export function formatDate(value: string | null): string {
  if (!value) return "Immediately";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    date,
  );
}

export function formatListingPlace(address: { suburb: string; city: string; province: string }): string {
  const parts =
    address.suburb.toLowerCase() === address.city.toLowerCase() ? [address.city] : [address.suburb, address.city];
  return `${parts.join(", ")}, ${address.province}`;
}
