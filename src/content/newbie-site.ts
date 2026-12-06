const instagram = "https://www.instagram.com/thenewbieparent";
const facebook = "https://www.facebook.com/thenewbieparent";

/**
 * Contact details and integration points. Everything is optional: when a value
 * is absent the forms and calls to action fall back to the social channels.
 *
 * NEXT_PUBLIC_FORM_ENDPOINT  e.g. https://formspree.io/f/xxxxxxx
 * NEXT_PUBLIC_CONTACT_EMAIL  e.g. hello@thenewbieparent.co.uk
 * NEXT_PUBLIC_DONATION_URL   e.g. a JustGiving or Stripe Payment Link
 */
export const siteConfig = {
  formEndpoint: process.env.NEXT_PUBLIC_FORM_ENDPOINT?.trim() || null,
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
  donationUrl: process.env.NEXT_PUBLIC_DONATION_URL?.trim() || null,
  social: { instagram, facebook },
};

export const contactChannels = {
  instagram,
  facebook,
  youtube: "https://www.youtube.com/playlist?list=PLgXAdSzPEizOGVTiSwH_MJLQv3qdajEbI",
  tiktok: "https://www.tiktok.com/@thenewbieparent",
};
