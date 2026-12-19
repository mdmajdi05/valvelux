import { SITE } from "@/lib/site";
export type Faq = { q: string; a: string };
const N = SITE.name;

export const HOME_FAQS: Faq[] = [
  { q: "What information do I need to send to get a quote for an aircraft or turbine spare part?", a: `Send the part number exactly as printed, the engine, turbine or aircraft model it fits, the quantity, the condition you need and the delivery country. A drawing reference, stage or serial number helps when the part is configuration dependent. ${N} confirms availability, fitment, pricing and documentation by quote.` },
  { q: "Do you publish prices online?", a: "No. Every part is quoted individually because price depends on condition, quantity, documentation and current availability. Use the Request a Quote button on any part, category or brand page and the part details are carried into your request." },
  { q: "Can you source parts that are not listed on the website?", a: "Yes, you can send any part number, including ones that are not in the catalogue. A sourcing request for an unlisted part is treated like any other RFQ, and you will be told whether the part can be supplied and in what condition." },
  { q: "Which condition terms and documents should I ask for?", a: "Ask which condition applies (for example new, new surplus, overhauled or serviceable) and ask for its definition in writing. Then name the paperwork you need, such as a certificate of conformance or an authorised release certificate, before the quotation is issued." },
  { q: "Do you ship internationally?", a: `${N} quotes for delivery to international destinations. Tell us the delivery country, preferred incoterm and need-by date in your request so the quotation can include freight and export documentation requirements.` },
];

export const ABOUT_FAQS: Faq[] = [
  { q: `What does ${N} do?`, a: `${N} is a Houston, Texas based supplier of aircraft, gas turbine and engine spare parts for operators, MRO shops and industrial buyers. Buyers send a part number or requirement and receive a written quotation.` },
  { q: "Is this an online store?", a: "No. The website is a catalogue and quotation channel. There is no cart, checkout or online payment, so every order starts with a written quote that confirms the part, condition and documentation." },
  { q: "Where is the company located?", a: "The office is at 12436 FM 1960 Rd W Unit #1480, Houston, TX 77065, USA. Sales can be reached by phone on +1 713-766-0381 or by email at sales@valvelux.com." },
  { q: "Are you the manufacturer of the parts you quote?", a: `${N} is a supplier, not the manufacturer. Manufacturer names on this site identify the equipment a part relates to and do not state an authorised distributor relationship unless this is stated explicitly on the quote.` },
  { q: "How should procurement teams work with you?", a: "Send the requirement by quote form, email or phone, answer any clarifying questions about fitment and condition, and review the written quotation. Repeat buyers can send bulk lists as a spreadsheet by email after the first request." },
];

export const CONTACT_FAQS: Faq[] = [
  { q: "What is the fastest way to reach the sales team?", a: "For an urgent or AOG requirement, call +1 713-766-0381 and then send the part number by email to sales@valvelux.com so the request is on record. For routine quotes, the quote form is the most complete route." },
  { q: "What should I include in a contact enquiry?", a: "Include your company name, the country you are in, the part number or description, the equipment it is for and the quantity. Requests with a part number are answered fastest." },
  { q: "Can I send a bulk list of part numbers?", a: "Yes. Send one spreadsheet row per line item with part number, description, equipment, quantity and condition, and mark urgent lines. Use the Bulk Order option on the quote form, or email the list to sales." },
  { q: "Do you have a physical office I can visit?", a: "The registered office address is 12436 FM 1960 Rd W Unit #1480, Houston, TX 77065, USA. Please arrange visits in advance by phone or email." },
  { q: "Will my enquiry be kept confidential?", a: "Enquiries are used to prepare your quotation and manage the resulting order. Please do not include confidential engineering data in a first message; share drawings only when the sales team asks for them." },
];

export const QUALITY_FAQS: Faq[] = [
  { q: "What is a certificate of conformance?", a: "A certificate of conformance is a document from the supplier stating that the part delivered conforms to the stated part number and specification. It is not the same as an authorised release certificate, which is issued by an approved organisation." },
  { q: "What is an FAA Form 8130-3 or EASA Form 1?", a: "These are authorised release certificates used for aircraft parts. They state the work performed and the condition of the part. If your quality system needs one, say so in the RFQ so it can be confirmed before the quote is issued." },
  { q: "How is a part matched to my equipment?", a: "Fitment is checked against the part number, the equipment model and, where needed, the drawing or serial number you provide. Alternates are only offered when you can confirm they are acceptable under the manufacturer's data or your engineering approval." },
  { q: "What does overhauled mean?", a: "Overhauled is a condition term used when a part has been disassembled, inspected, repaired as needed and tested to a stated standard. Its exact meaning varies by shop, so request the overhaul standard and records in writing." },
  { q: "Can you provide traceability back to the manufacturer?", a: "Traceability is confirmed per part and per quote. Ask for it explicitly, especially for life-limited components, and the quotation will state what documentation can accompany the part." },
];

export const PRODUCTS_FAQS: Faq[] = [
  { q: "How do I search for a part number?", a: "Type the part number into the search box. Dashes and spaces are ignored, so HOT-8473F and HOT8473F return the same part. You can narrow results by category and brand." },
  { q: "Why are there no prices or add-to-cart buttons?", a: "Parts are quoted individually. Price depends on condition, quantity and current availability, so each listing has a Request a Quote button that sends the part details to sales." },
  { q: "What if I cannot find my part?", a: "Send the part number through the quote form anyway. The catalogue is a reference list, and parts that are not listed can still be sourced on request." },
  { q: "What does the condition shown on a listing mean?", a: "It describes the condition recorded for that listing, such as overhauled. Condition, documentation and availability are always confirmed in the written quotation before any order." },
  { q: "Can I request several parts at once?", a: "Yes. Choose Bulk Order Inquiry on the quote form, or email a spreadsheet of part numbers, quantities and equipment to sales." },
];

export const CATEGORIES_FAQS: Faq[] = [
  { q: "How are the categories organised?", a: "Categories group parts by turbine platform, product line or component type, so you can start from the equipment you operate or from the kind of part you need." },
  { q: "Which category should I choose for a gas turbine blade?", a: "Start with the platform category, for example the engine family the blade belongs to. If you are not sure, use the product search with the part number." },
  { q: "Can a part appear in more than one category?", a: "A part has one primary category on this site, but the same part can be relevant to several platforms. Ask in your quote if you need confirmation for a specific model." },
  { q: "Do category pages show stock?", a: "Category pages are a catalogue of part numbers and component types. Availability is confirmed by quote and is not displayed on the website." },
  { q: "How do I request something that fits none of the categories?", a: "Use the Request a Quote button and describe the part. Include the equipment model and part number if you have them." },
];

export const BRANDS_FAQS: Faq[] = [
  { q: "What do the brand pages represent?", a: "Brand pages group parts by the manufacturer or equipment brand named in the listing. They identify what a part relates to and do not imply an authorised distributor agreement." },
  { q: "Are you an authorised distributor of these brands?", a: `${N} does not claim authorised distributor status on this website. Source and documentation for each part are stated in the written quotation.` },
  { q: "What does Various mean as a manufacturer?", a: "Some listings are multi-manufacturer or the original manufacturer is not recorded. Request the quote and the manufacturer will be confirmed." },
  { q: "Can I request a brand that is not listed?", a: "Yes. Send the manufacturer and part number through the quote form and the sales team will confirm whether it can be sourced." },
  { q: "How do I find all parts for one brand?", a: "Open the brand page and select Browse parts, or filter the product list by brand." },
];

export const INDUSTRIES_FAQS: Faq[] = [
  { q: "Which industries do you supply?", a: "The site covers power generation, oil and gas, marine and offshore, industrial manufacturing, utilities and cogeneration, and government and defense power installations." },
  { q: "Do you supply aircraft operators as well as industrial turbine users?", a: "Many aeroderivative gas turbines share heritage with aircraft engines, and the catalogue covers both. State the engine or aircraft model in your request." },
  { q: "Can you support planned outages?", a: "Send the outage scope and the parts list as early as possible. Lead times are confirmed by quote and depend on condition and availability." },
  { q: "Do you handle emergency or AOG requests?", a: "Call +1 713-766-0381 and email the part number to sales@valvelux.com. Mark the request urgent and give a delivery location." },
  { q: "Can you work with government or defense paperwork requirements?", a: "State any NSN, CAGE or specification requirements in the request. Documentation that can accompany a part is confirmed before the quotation is issued." },
];

export const BLOG_FAQS: Faq[] = [
  { q: "What topics does the blog cover?", a: "Procurement guidance, part identification, documentation and condition terminology for aircraft and turbine spare parts." },
  { q: "How often is the blog updated?", a: "Articles are published as new guidance is written. Each article shows its published and updated dates." },
  { q: "Is the blog technical advice?", a: "Articles are general buying guidance. Always follow the manufacturer's manuals and your own regulator or quality system for fitment decisions." },
  { q: "Can I ask for an article on a topic?", a: "Yes. Send the topic to sales@valvelux.com." },
  { q: "Where can I request a quote after reading an article?", a: "Every article links to related categories and the quote form." },
];

export const QUOTE_FAQS: Faq[] = [
  { q: "How quickly will I receive a response?", a: "Response time depends on the part and on how complete the request is. Include the part number and equipment so that sales can answer without follow-up questions. For urgent needs, phone +1 713-766-0381 as well." },
  { q: "Do I need a part number to request a quote?", a: "A part number is best. If you do not have one, describe the part, the equipment and any markings, and say the identification is provisional until confirmed against the catalogue." },
  { q: "Can I attach a drawing or photograph?", a: "The form does not accept uploads. Submit the request and reply to the confirmation email with files when the sales team asks for them." },
  { q: "Is a quote a commitment to buy?", a: "No. A quotation states availability, condition, documentation, lead time and commercial terms. You decide whether to proceed." },
  { q: "What happens to my details?", a: "They are used to prepare and follow up on your quotation. Do not enter confidential engineering data in the first message." },
];

export const faqPageGroups: { title: string; faqs: Faq[] }[] = [
  { title: "Requesting a quote", faqs: QUOTE_FAQS },
  { title: "Quality and documentation", faqs: QUALITY_FAQS },
  { title: "Catalogue and search", faqs: PRODUCTS_FAQS },
  { title: "About the company", faqs: ABOUT_FAQS },
];

export const categoryFaqs = (name: string): Faq[] => [
  { q: `How do I request a quote for ${name} parts?`, a: `Use the Request a Quote button on this page or on a part listing. Include the part number, the equipment model and the quantity. Availability, condition, documentation and pricing are confirmed in the written quotation.` },
  { q: `What should I send if I do not know the exact ${name} part number?`, a: "Send the equipment model, the assembly the part belongs to, photographs showing any markings and the main dimensions. Identification from photographs is provisional until it is confirmed against the manufacturer's catalogue." },
  { q: `Are the ${name} listings in stock?`, a: "The listings are a reference catalogue. Stock is not shown on the website, and availability is confirmed by quote." },
  { q: `Can I order several ${name} parts at once?`, a: "Yes. Use the Bulk Order Inquiry option or email a spreadsheet to sales with one row per line item." },
  { q: `Which documents can accompany ${name} parts?`, a: "Documentation depends on the part and its condition. Ask for the paperwork you need, such as a certificate of conformance or release certificate, in the RFQ and it will be confirmed in the quotation." },
];

export const brandFaqs = (name: string): Faq[] => [
  { q: `Can you quote ${name} part numbers?`, a: `Yes. Send the ${name} part number and the equipment it is for and the sales team will confirm what can be supplied.` },
  { q: `Is ${N} an authorised ${name} distributor?`, a: `This website does not state any authorised distributor relationship with ${name}. The source of a part and its documentation are confirmed in each quotation.` },
  { q: `What condition are ${name} parts supplied in?`, a: "Condition is stated per part, for example new, overhauled or serviceable, and is confirmed in the quotation." },
  { q: `Do you handle ${name} obsolete or superseded part numbers?`, a: "Mention both the old and the new number if a supersession is involved. Whether they are interchangeable has to be checked against the manufacturer's data." },
  { q: `How do I search all ${name} parts?`, a: `Use Browse parts on this page to see ${name} listings, then narrow by category or search by part number.` },
];

export const industryFaqs = (name: string): Faq[] => [
  { q: `What kinds of parts do ${name} operators usually request?`, a: "The key part types are listed on this page. For any of them, send the part number, equipment model and quantity to receive a quotation." },
  { q: `Can you support an outage in the ${name} sector?`, a: "Send the parts list and outage dates as early as you can. Lead time is confirmed by quote for each line item." },
  { q: "Do you handle urgent breakdown requests?", a: "Call +1 713-766-0381 and email the part number to sales@valvelux.com, marking the request urgent." },
  { q: "What documentation can I ask for?", a: "Ask for the documents your quality system needs, such as certificates of conformance or test records, in the RFQ." },
  { q: "Can I request parts for several sites in one quote?", a: "Yes. List each line item with its delivery location in a bulk request." },
];

export const productFaqs = (p: { partNumber: string; manufacturer: string; condition: string }): Faq[] => [
  { q: `How do I get a quote for part number ${p.partNumber}?`, a: `Select Request a Quote on this page. The part number ${p.partNumber} and its listing details are filled in automatically. Add your quantity and delivery country and send it.` },
  { q: `Is ${p.partNumber} available now?`, a: "Availability is not shown online. The sales team confirms whether it can be supplied, in what condition and with what lead time." },
  { q: `What condition is ${p.partNumber}${p.condition ? ` (listed as ${p.condition.toLowerCase()})` : ""}?`, a: "The condition on this page is the listing record. Confirm the condition definition and the documentation in the written quotation." },
  { q: `Which equipment does ${p.partNumber} fit?`, a: "Fitment is not assumed from the listing. Give your equipment model and, where relevant, stage, drawing or serial number so fitment can be checked before quoting." },
  { q: `Can you supply cross-referenced or alternate numbers for ${p.partNumber}?`, a: "Cross-references on this page are listing records. An alternate is only suitable when the manufacturer's data or your own engineering approval supports it." },
];
