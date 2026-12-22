// City registry — add Chattogram, Cox's Bazar, Sylhet, Khulna, Barishal here later
import { DHAKA_CITY } from './dhaka.js';

export const CITIES = {
  dhaka: DHAKA_CITY,
};

export const FUTURE_CITIES = [
  { id: 'chattogram', name: 'Chattogram', nameBn: 'চট্টগ্রাম', status: 'Planned V1.2' },
  { id: 'coxsbazar', name: "Cox's Bazar Marine Drive", nameBn: 'কক্সবাজার মেরিন ড্রাইভ', status: 'Planned V1.4' },
  { id: 'sylhet', name: 'Sylhet Tea Gardens', nameBn: 'সিলেট চা বাগান', status: 'Planned V1.6' },
  { id: 'khulna', name: 'Khulna', nameBn: 'খুলনা', status: 'Planned V1.8' },
  { id: 'barishal', name: 'Barishal', nameBn: 'বরিশাল', status: 'Planned V2.0' },
];

export function getCity(id = 'dhaka') {
  return CITIES[id] || DHAKA_CITY;
}
