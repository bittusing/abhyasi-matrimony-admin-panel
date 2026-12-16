/** Same rule as the backend */
export const passwordRules = [
  { required: true, pattern: /^(?=.*[A-Za-z])(?=.*\d).{8,}$/, message: "At least 8 characters, with a letter and a number." },
];
