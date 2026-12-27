// Shape and factories for the experience editor.
//
// Kept OUT of the "use client" component: a server component cannot call a
// function exported from a client module (it throws at render time), and the
// /new page builds its initial state on the server.
export interface ExperienceFormState {
  id?: string;
  title: string;
  slug: string;
  category: string;
  region: string;
  country: string;
  community: string;
  summary: string;
  description: string;
  duration: string;
  pricePerPerson: string;
  currency: string;
  communityShare: string;
  capacity: string;
  includes: string[];
  image: string;
  verified: boolean;
  published: boolean;
  sortOrder: string;
}

export const EXPERIENCE_CATEGORIES = [
  { value: "stay", label: "Village stay" },
  { value: "workshop", label: "Craft workshop" },
  { value: "walk", label: "Guided walk" },
  { value: "meal", label: "Meal with a family" },
  { value: "performance", label: "Music & performance" },
  { value: "experience", label: "Other experience" },
];

export function newExperienceState(): ExperienceFormState {
  return {
    title: "",
    slug: "",
    category: "experience",
    region: "",
    country: "Zimbabwe",
    community: "",
    summary: "",
    description: "",
    duration: "",
    pricePerPerson: "",
    currency: "USD",
    communityShare: "70",
    capacity: "",
    includes: [],
    image: "",
    verified: false,
    published: true,
    sortOrder: "0",
  };
}
