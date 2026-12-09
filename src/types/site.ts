/** Business details the owners can edit. Shown in the header, footer and WhatsApp button. */
export interface SiteSettings {
  businessName: string;
  tagline: string;
  shopAddress: string;
  phone: string;
  email: string;
  /** International format, digits only, for example "2348012345678". Empty until set. */
  whatsappNumber: string;
  whatsappMessage: string;
}
