// FAKE: synthetic businesses and invoices for the Commons demo. No real business is described; the
// labels are trade types, never names. Amounts are integer pence.
import type { Debt } from "./netting";

export const STREET_BUSINESSES: Record<string, string> = {
  bakery: "Bakery",
  bikes: "Bike repair",
  cafe: "Café",
  grocer: "Greengrocer",
  laundry: "Launderette",
  printer: "Print shop",
};

export interface Invoice extends Debt { id: string; forWhat: string; daysOverdue: number }

export const STREET_INVOICES: Invoice[] = [
  { id: "inv-01", from: "cafe", to: "bakery", amountPence: 90000, forWhat: "Bread and pastries, October", daysOverdue: 34 },
  { id: "inv-02", from: "bakery", to: "printer", amountPence: 70000, forWhat: "Boxes and labels", daysOverdue: 41 },
  { id: "inv-03", from: "printer", to: "cafe", amountPence: 80000, forWhat: "Catering for an open day", daysOverdue: 27 },
  { id: "inv-04", from: "grocer", to: "bikes", amountPence: 45000, forWhat: "Delivery bike servicing", daysOverdue: 19 },
  { id: "inv-05", from: "bikes", to: "laundry", amountPence: 30000, forWhat: "Workwear cleaning", daysOverdue: 52 },
  { id: "inv-06", from: "laundry", to: "grocer", amountPence: 50000, forWhat: "Staff fruit boxes", daysOverdue: 23 },
  { id: "inv-07", from: "cafe", to: "grocer", amountPence: 60000, forWhat: "Produce, November", daysOverdue: 16 },
  { id: "inv-08", from: "grocer", to: "cafe", amountPence: 25000, forWhat: "Lunch orders", daysOverdue: 30 },
  { id: "inv-09", from: "laundry", to: "printer", amountPence: 40000, forWhat: "Leaflets", daysOverdue: 12 },
];
