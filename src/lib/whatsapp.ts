export interface EnquiryPayload {
  name: string;
  email: string;
  phone?: string;
  organisation?: string;
  enquiryType: string;
  message: string;
}

export const OWNER_WHATSAPP_NUMBER = "919825901278";

/**
 * Formats an OxyGenX AER enquiry into the structured WhatsApp chat template.
 */
export function buildWhatsAppEnquiryMessage(data: EnquiryPayload): string {
  const lines = [
    "*New OxyGenX AER Enquiry*",
    "",
    `Name : ${data.name.trim()}`,
    `Email : ${data.email.trim()}`,
    `Phone number : ${data.phone?.trim() || "Not provided"}`,
    `Organisation : ${data.organisation?.trim() || "Not provided"}`,
    `Enquiry type : ${data.enquiryType.trim() || "Product demo"}`,
    `Message : ${data.message.trim()}`,
  ];

  return lines.join("\n");
}

/**
 * Builds a wa.me deep link pre-filled with the formatted enquiry payload.
 */
export function buildWhatsAppEnquiryUrl(
  data: EnquiryPayload,
  phoneNumber: string = OWNER_WHATSAPP_NUMBER
): string {
  const digits = phoneNumber.replace(/\D/g, "") || OWNER_WHATSAPP_NUMBER;
  const text = buildWhatsAppEnquiryMessage(data);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
