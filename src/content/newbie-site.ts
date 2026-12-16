const instagram = "https://www.instagram.com/thepeter_family_/";
const youtube = "https://youtube.com/@dpetersfamily";
const tiktok = "https://www.tiktok.com/@dpetersfamily";
const spotify = "https://open.spotify.com/show/1nwlTEziPbQ8Fq3Zyapfnt";

export const organisation = {
  publicName: "The Newbie Parent",
  registeredName: "The Newbie Parent CIC",
  website: "www.thenewbieparent.com",
  legalForm: "Community Interest Company (CIC), limited by guarantee",
  registrationStatus: "Successfully incorporated in the UK",
  companyNumber: "17618930",
  registeredOffice: {
    line1: "167-169 Great Portland Street",
    line2: "5th Floor",
    city: "London",
    postcode: "W1W 5PF",
    country: "United Kingdom",
  },
  contactEmail: "enquiries@thenewbieparent.com",
} as const;

/**
 * Contact details and integration points. Everything is optional: when a value
 * is absent the forms and calls to action fall back to the social channels.
 *
 * NEXT_PUBLIC_FORM_ENDPOINT  e.g. https://formspree.io/f/xxxxxxx
 * NEXT_PUBLIC_CONTACT_EMAIL  overrides enquiries@thenewbieparent.com
 * NEXT_PUBLIC_DONATION_URL   e.g. a JustGiving or Stripe Payment Link
 */
export const siteConfig = {
  formEndpoint: process.env.NEXT_PUBLIC_FORM_ENDPOINT?.trim() || null,
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || organisation.contactEmail,
  donationUrl: process.env.NEXT_PUBLIC_DONATION_URL?.trim() || null,
  social: { instagram, youtube, tiktok, spotify },
};

export const contactChannels = {
  instagram,
  youtube,
  tiktok,
  spotify,
};
