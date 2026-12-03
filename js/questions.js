export const LIK = ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"];
const q = (id, t, type, o = {}) => ({ id, t, type, ...o });

export const SECTIONS = [
  { id: "A", title: "Business information", intro: "A little about who you are and how your business runs.", qs: [
    q(1, "What type of business do you operate?", "single", { other: true, opts: ["Retail / E-commerce", "Food / Restaurant", "Fashion / Clothing", "Beauty / Cosmetics", "Hospitality", "Professional Services", "Education / Training", "Events / Entertainment", "Health / Wellness"] }),
    q(2, "How long has your business been operating?", "single", { opts: ["Less than 1 year", "1–2 years", "3–5 years", "6–10 years", "More than 10 years"] }),
    q(3, "How many people currently work in your business?", "single", { opts: ["Just me", "2–5", "6–10", "11–25", "26–50", "More than 50"] }),
    q(4, "Which social-media platforms does your business currently use?", "multi", { other: true, opts: ["Instagram", "Facebook", "TikTok", "X", "WhatsApp", "LinkedIn", "YouTube", "Snapchat"] })
  ]},
  { id: "B", title: "Current digital presence", intro: "How your business looks and behaves online today.", qs: [
    q(5, "How frequently does your business publish content on social media?", "single", { opts: ["Several times a day", "Once a day", "Several times a week", "Once a week", "Less than once a week", "Only when necessary"] }),
    q(6, "How would you rate your business's current social-media presence?", "scale", { labels: ["Very poor", "Poor", "Average", "Good", "Excellent"] }),
    q(7, "Our business maintains a consistent presence across the social-media platforms we use.", "likert"),
    q(8, "Our social-media activity generates meaningful interactions with existing or potential customers.", "likert"),
    q(9, "How do customers typically discover your business online?", "multi", { other: true, opts: ["Social-media posts", "Social-media advertisements", "Search engines", "WhatsApp referrals", "Recommendations from existing customers", "Business website", "Online directories", "Influencers/content creators"] })
  ]},
  { id: "C", title: "Business challenges", intro: "What gets in the way, and what it costs you.", qs: [
    q(10, "What are the biggest challenges your business faces in maintaining an effective social-media presence?", "multi", { max: 3, other: true, opts: ["Lack of time", "Lack of content ideas", "Difficulty creating content", "Inconsistent posting", "Low engagement", "Difficulty reaching new customers", "Difficulty converting followers into customers", "Managing multiple platforms", "Responding to customer enquiries", "Tracking performance", "Lack of technical knowledge", "Cost of advertising"] }),
    q(11, "How much time does your business typically spend managing its social-media presence each week?", "single", { opts: ["Less than 2 hours", "2–5 hours", "6–10 hours", "11–20 hours", "More than 20 hours", "We do not actively manage it"] }),
    q(12, "Managing our social-media presence takes significant time away from other business activities.", "likert"),
    q(13, "What is the single biggest difficulty you experience when trying to maintain your business's online presence?", "text")
  ]},
  { id: "D", title: "Digital business tools", intro: "The software and services you already rely on.", qs: [
    q(14, "Does your business currently use any digital tool to manage customers, products, bookings, orders, or other business activities?", "yesno"),
    q(15, "Which of the following tools does your business currently use?", "multi", { other: true, opts: ["Online store", "Business website", "Booking system", "Customer-management/CRM system", "Inventory-management system", "Online payment platform", "Social-media management tool", "Email marketing platform", "Messaging/WhatsApp business tools", "None"] }),
    q(16, "Using a centralized digital platform to manage different aspects of a business would make managing our online presence easier.", "likert"),
    q(17, "What digital tools or features would make it easier for your business to attract and interact with customers online?", "text")
  ]},
  { id: "E", title: "Social media and business growth", intro: "What social media actually does for your business.", qs: [
    q(18, "Our social-media presence contributes directly to customer acquisition.", "likert"),
    q(19, "Our social-media presence contributes to increased awareness of our brand.", "likert"),
    q(20, "We are able to accurately determine which social-media activities generate customers or sales for our business.", "likert"),
    q(21, "Approximately what percentage of your customers discover your business through social media?", "single", { opts: ["0%", "1–10%", "11–25%", "26–50%", "51–75%", "More than 75%", "I don't know"] })
  ]},
  { id: "F", title: "Expectations for Conexa", intro: "Conexa is the platform we are building. You do not need to have used it. Answer based on what you would expect.", qs: [
    q(22, "If a single platform could provide your business with a digital storefront, business information, customer interaction tools, and other business-management features, how likely would you be to use it?", "single", { opts: ["Very unlikely", "Unlikely", "Neutral", "Likely", "Very likely"] }),
    q(23, "What would be the most valuable feature of such a platform for your business?", "multi", { max: 3, other: true, opts: ["Digital business page", "Online store", "Product catalogue", "Booking system", "Customer management", "Order management", "Business analytics", "Social-media integration", "Automated customer communication", "Payment integration"] }),
    q(24, "In your opinion, what would make a digital platform genuinely useful for improving your business's social-media presence and customer engagement?", "text"),
    q(25, "If you could change or improve one thing about the way your business currently manages its online presence, what would it be and why?", "text")
  ]}
];
export const QUESTIONS = SECTIONS.flatMap(s => s.qs);
export const QMAP = Object.fromEntries(QUESTIONS.map(x => ["q" + x.id, x]));
