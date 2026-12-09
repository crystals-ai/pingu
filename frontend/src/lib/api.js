import axios from "axios";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
export const api = axios.create({ baseURL: API });
export const adminApi = (passcode) =>
  axios.create({ baseURL: API, headers: { "X-Admin-Passcode": passcode } });

export const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
export const finalPrice = (item) => item.discount_price ?? item.price;
export const defaultOptions = (item) =>
  Object.fromEntries((item.attributes || []).map((a) => [a.name, a.options[0]]));
