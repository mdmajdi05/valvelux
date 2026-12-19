import { z } from "zod";
export const INQUIRY_TYPES = ["Request a Quote", "Request Product Information", "General Inquiry", "Bulk Order Inquiry", "Product Availability Inquiry", "Technical Specification Inquiry", "Contact Sales Team"] as const;

const base = {
  name: z.string().trim().min(2, "Enter your full name").max(120),
  company: z.string().trim().min(2, "Enter your company name").max(160),
  email: z.string().trim().email("Enter a valid business email").max(160),
  phone: z.string().trim().min(5, "Enter a phone number").max(40),
  country: z.string().trim().min(2, "Enter your country").max(80),
  website: z.string().max(0).optional(), // honeypot
};
export const quoteSchema = z.object({
  ...base,
  inquiryType: z.enum(INQUIRY_TYPES),
  product: z.string().trim().max(200).optional().default(""),
  partNumber: z.string().trim().min(1, "Enter the part number / MPN").max(120),
  quantity: z.string().trim().min(1, "Enter the quantity").max(40),
  message: z.string().trim().max(3000).optional().default(""),
});
export const contactSchema = z.object({ ...base, phone: z.string().trim().max(40).optional().default(""), country: z.string().trim().max(80).optional().default(""), message: z.string().trim().min(10, "Tell us a little more").max(3000) });
export type QuoteInput = z.infer<typeof quoteSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
