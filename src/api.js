const API = (process.env.REACT_APP_APIURL || "http://localhost:3856/api/").replace(/\/+$/, "");
/** Photos and ID proofs are addressed from the root of the backend. */
export const BACKEND = API.replace(/\/api$/, "");
const TOKEN_KEY = "abhyasi-admin-token";
/** The members' website, for the "Open website" links. */
export const SITE_URL = (process.env.REACT_APP_SITEURL || "https://www.abhyasimatrimony.com").replace(/\/+$/, "");

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

const send = async (method, path, body) => {
  const token = getToken();
  let response;
  try {
    response = await fetch(`${API}/${path}`, {
      method,
      headers: { ...(body && { "Content-Type": "application/json" }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("The server cannot be reached. Please check your internet connection.");
  }
  if (response.status === 401 && token) {
    setToken(null);
    window.location.assign("/login");
  }
  return response;
};

const request = async (method, path, body) => {
  const response = await send(method, path, body);
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  const { err, message } = data;
  throw new Error((typeof err === "string" && err) || err?.msg || message || "Something went wrong. Please try again.");
};

const query = (params = {}) => {
  const filled = Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "");
  return filled.length ? `?${new URLSearchParams(filled)}` : "";
};

/** Calls to the admin API; only admins get an answer. */
export const admin = {
  get: (path, params) => request("GET", `chAdmin/${path}${query(params)}`),
  post: (path, body = {}) => request("POST", `chAdmin/${path}`, body),
  patch: (path, body) => request("PATCH", `chAdmin/${path}`, body),
  put: (path, body) => request("PUT", `chAdmin/${path}`, body),
  delete: (path, body) => request("DELETE", `chAdmin/${path}`, body),
};

/** Saves the file that an address answers with. */
export const download = async (path, params, fileName) => {
  const response = await send("GET", `chAdmin/${path}${query(params)}`);
  if (!response.ok) throw new Error("The file could not be made. Please try again.");
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export const login = async (phoneNumber, password) => {
  const { token } = await request("POST", "auth/login", { phoneNumber, password });
  setToken(token);
  try {
    // Members can log in with the same form: let only admins stay.
    await admin.get("settings");
  } catch {
    setToken(null);
    throw new Error("This account has no access to the admin panel.");
  }
};

export const changePassword = (current_password, new_password) =>
  request("PATCH", "auth/changePassword", { current_password, new_password });

export const photoUrl = (memberId, photoId, width) => `${BACKEND}/api/profile/file/${memberId}/${photoId}?w=${width}`;
