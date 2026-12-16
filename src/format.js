const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const formatDate = (date) => (date ? dateFormat.format(new Date(date)) : "–");
export const formatTime = (date) => (date ? timeFormat.format(new Date(date)) : "–");
export const formatMoney = (amount, currency) =>
  amount === 0 ? "Free" : new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
export const profileCode = (heartsId) => (heartsId ? `ABH-${heartsId}` : "–");
export const phoneOf = ({ countryCode, phoneNumber } = {}) => [countryCode, phoneNumber].filter(Boolean).join(" ") || "–";

export const ageOf = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  const today = new Date();
  const hadBirthday = today.getMonth() > birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  return today.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1);
};

const STEPS = {
  personaldetails: "Personal details",
  careerdetails: "Education and career",
  socialdetails: "Social details",
  kycverification: "Aadhaar check",
  srcmdetails: "Heartfulness details",
  familydetails: "Family details",
  partnerpreferences: "Partner preference",
  aboutyou: "Photo and introduction",
};

/** Where a member is between registering and being visible to others */
export const statusOf = ({ isVerified, screenName = "" }) => {
  if (isVerified) return { color: "green", text: "Verified" };
  if (screenName.toLowerCase() === "underverification") return { color: "gold", text: "Waiting for you" };
  return { color: "default", text: "Form incomplete", step: STEPS[screenName.toLowerCase()] || "Not started" };
};
