const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const formatDate = (date) => (date ? dateFormat.format(new Date(date)) : "–");
export const formatTime = (date) => (date ? timeFormat.format(new Date(date)) : "–");
export const formatMoney = (amount, currency) =>
  amount === 0 ? "Free" : new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
export const profileCode = (heartsId) => (heartsId ? `ABH-${heartsId}` : "–");
export const phoneOf = ({ countryCode, phoneNumber } = {}) => [countryCode, phoneNumber].filter(Boolean).join(" ") || "–";

export const genderOf = (gender) => ({ M: "Male", F: "Female" })[gender];
export const initialOf = (name) => (name || "?").trim().charAt(0).toUpperCase() || "?";
export const plural = (count, one, many = `${one}s`) => `${Number(count || 0).toLocaleString("en-IN")} ${count === 1 ? one : many}`;
export const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

/** "5 min ago", "3 days ago", then the date */
export const timeAgo = (date) => {
  if (!date) return "–";
  const seconds = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
  if (seconds < 30 * 86400) return plural(Math.floor(seconds / 86400), "day") + " ago";
  return formatDate(date);
};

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
export const statusOf = ({ isVerified, screenName } = {}) => {
  const screen = String(screenName || "").toLowerCase();
  if (isVerified) return { color: "green", tone: "good", text: "Verified" };
  if (screen === "underverification") return { color: "gold", tone: "warning", text: "Waiting for you" };
  return { color: "default", tone: "neutral", text: "Form incomplete", step: STEPS[screen] || "Not started" };
};
