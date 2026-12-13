export const PARANOIA_CONTACT_EMAIL = 'contact@ergonomia.re';
export const PARANOIA_PHONE = { href: 'tel:+262693655544', fr: '06 93 65 55 44', en: '+262 693 65 55 44' } as const;
export const PARANOIA_CONTACT_SUBJECT = '[Paranoia] Question sur les essais prévus';
export const PARANOIA_CONTACT_MAILTO = `mailto:${PARANOIA_CONTACT_EMAIL}?subject=${encodeURIComponent(PARANOIA_CONTACT_SUBJECT)}`;
/** Primary CTA: in-page form (webviews block mailto). */
export const PARANOIA_CONTACT_HREF = '/pilote#contact';
export const PARANOIA_CONTACT_HREF_EN = '/en#contact';
