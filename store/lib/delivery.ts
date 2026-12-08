import type { DeliveryRate } from "./types";

// Suggestions only — any city can be typed; the charge comes from shop.delivery_rates ('*' = everywhere else).
export const CITIES_BY_PROVINCE: Record<string, string[]> = {
  "Khyber Pakhtunkhwa": ["Abbottabad", "Peshawar", "Mansehra", "Haripur", "Mardan", "Swat", "Nowshera", "Kohat", "Dera Ismail Khan", "Battagram"],
  Punjab: ["Lahore", "Rawalpindi", "Faisalabad", "Multan", "Gujranwala", "Sialkot", "Bahawalpur", "Sargodha", "Sahiwal", "Jhelum", "Attock", "Gujrat"],
  "Islamabad Capital Territory": ["Islamabad"],
  Sindh: ["Karachi", "Hyderabad", "Sukkur", "Larkana", "Nawabshah", "Mirpur Khas"],
  Balochistan: ["Quetta", "Gwadar", "Turbat", "Khuzdar"],
  "Gilgit-Baltistan": ["Gilgit", "Skardu", "Hunza"],
  "Azad Kashmir": ["Muzaffarabad", "Mirpur", "Rawalakot"],
};
export const PROVINCES = Object.keys(CITIES_BY_PROVINCE);
export const ALL_CITIES = Object.values(CITIES_BY_PROVINCE).flat().sort();

export const rateFor = (rates: DeliveryRate[], city: string) =>
  rates.find((r) => r.city.toLowerCase() === city.trim().toLowerCase()) ?? rates.find((r) => r.city === "*");

export const CITY_KEY = "anmol-city"; // remembered between product page and checkout
