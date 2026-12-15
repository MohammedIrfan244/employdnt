import rawCatalogue from "../../docs/business.json";
import { PaymentChannel, PaymentPlanType } from "@/types/freelance-client";

export interface CatalogueModule {
  name: string;
  description: string;
}

export interface CatalogueService {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  industry_tags: string[];
  user_roles: string[];
  pages_or_modules: CatalogueModule[];
  features: {
    core: string[];
    advanced: string[];
  };
  integrations: string[];
  deliverables: string[];
  optional_addons: string[];
  delivery_type: string;
  pricing_model: string;
  complexity: "low" | "medium" | "high" | "very_high";
  basePriceInr: number;
  durationWeeks: number;
  advancedFeaturePriceInr: number;
}

// Budget-friendly INR pricing (₹1,000 – ₹15,000) & realistic durations (1 – 8 weeks)
const SERVICE_PRICING_MAP: Record<
  number,
  { basePriceInr: number; durationWeeks: number; advancedFeaturePriceInr: number }
> = {
  1: { basePriceInr: 1500, durationWeeks: 1, advancedFeaturePriceInr: 300 }, // Website Development
  2: { basePriceInr: 9500, durationWeeks: 5, advancedFeaturePriceInr: 600 }, // E-commerce & Marketplace
  3: { basePriceInr: 4500, durationWeeks: 3, advancedFeaturePriceInr: 400 }, // Booking & Reservation
  4: { basePriceInr: 7500, durationWeeks: 4, advancedFeaturePriceInr: 500 }, // POS & Billing
  5: { basePriceInr: 8000, durationWeeks: 4, advancedFeaturePriceInr: 500 }, // Inventory & Warehouse
  6: { basePriceInr: 12500, durationWeeks: 6, advancedFeaturePriceInr: 700 }, // Accounting & Financial
  7: { basePriceInr: 4000, durationWeeks: 2, advancedFeaturePriceInr: 400 }, // CRM & Lead Management
  8: { basePriceInr: 7500, durationWeeks: 4, advancedFeaturePriceInr: 500 }, // HR & Employee Management
  9: { basePriceInr: 12000, durationWeeks: 6, advancedFeaturePriceInr: 600 }, // Payroll & Statutory
  10: { basePriceInr: 13500, durationWeeks: 7, advancedFeaturePriceInr: 700 }, // GST & Business Compliance
  11: { basePriceInr: 7000, durationWeeks: 4, advancedFeaturePriceInr: 450 }, // Project, Task & Workflow
  12: { basePriceInr: 4500, durationWeeks: 2, advancedFeaturePriceInr: 400 }, // Document & Contract
  13: { basePriceInr: 4000, durationWeeks: 2, advancedFeaturePriceInr: 350 }, // Customer Support
  14: { basePriceInr: 4500, durationWeeks: 3, advancedFeaturePriceInr: 400 }, // Marketing & Loyalty
  15: { basePriceInr: 8000, durationWeeks: 4, advancedFeaturePriceInr: 500 }, // Procurement & Supplier
  16: { basePriceInr: 8500, durationWeeks: 5, advancedFeaturePriceInr: 500 }, // Order, Dispatch & Logistics
  17: { basePriceInr: 15000, durationWeeks: 8, advancedFeaturePriceInr: 800 }, // Industry / Enterprise
  18: { basePriceInr: 5000, durationWeeks: 3, advancedFeaturePriceInr: 450 }, // Reporting & Analytics
  19: { basePriceInr: 3500, durationWeeks: 2, advancedFeaturePriceInr: 400 }, // API Integration & Automation
  20: { basePriceInr: 1000, durationWeeks: 1, advancedFeaturePriceInr: 250 }, // Hosting, Maintenance & Tech
};

type RawService = Omit<CatalogueService, "basePriceInr" | "durationWeeks" | "advancedFeaturePriceInr">;

export const SERVICE_CATALOGUE: CatalogueService[] = (
  rawCatalogue.services as RawService[]
).map((svc) => {
  const pricing = SERVICE_PRICING_MAP[svc.id] || {
    basePriceInr: 3000,
    durationWeeks: 2,
    advancedFeaturePriceInr: 400,
  };
  return {
    ...svc,
    ...pricing,
  };
});

export const CATALOGUE_CATEGORIES: string[] = Array.from(
  new Set(SERVICE_CATALOGUE.map((s) => s.category))
);

export function formatPaymentTerms(params: {
  plan: PaymentPlanType;
  totalAmount: number;
  durationWeeks?: number;
  channel?: PaymentChannel;
  upiId?: string;
  upiMobile?: string;
}): string {
  const total = Math.max(0, Number(params.totalAmount) || 0);
  const weeks = Math.max(1, Number(params.durationWeeks) || 1);
  const upfront30 = Math.round(total * 0.3);
  const balance70 = total - upfront30;

  let planText = "";
  if (params.plan === "Upfront") {
    planText = `Upfront Plan: 100% full payment (₹${total.toLocaleString("en-IN")}) paid upfront before kickoff.`;
  } else if (params.plan === "Installment") {
    const installmentWeeks = Math.max(1, weeks - 1);
    const perWeek = Math.round(balance70 / installmentWeeks);
    planText = `Installment Plan: 30% upfront (₹${upfront30.toLocaleString("en-IN")}), and remaining 70% (₹${balance70.toLocaleString("en-IN")}) split across ${installmentWeeks} week${installmentWeeks > 1 ? "s" : ""} (~₹${perWeek.toLocaleString("en-IN")}/week).`;
  } else {
    planText = `Regular Plan: 30% upfront (₹${upfront30.toLocaleString("en-IN")}) and 70% post-launch (₹${balance70.toLocaleString("en-IN")}) upon delivery.`;
  }

  if (params.channel === "UPI") {
    const upiParts = [
      params.upiId ? `UPI ID: ${params.upiId}` : null,
      params.upiMobile ? `Mobile: ${params.upiMobile}` : null,
    ].filter(Boolean);
    return `${planText} Payment Method: UPI${upiParts.length ? ` (${upiParts.join(" | ")})` : ""}.`;
  }
  if (params.channel) {
    return `${planText} Payment Method: ${params.channel}.`;
  }
  return planText;
}

export function computeMilestoneAmount(
  totalAmount: number,
  plan: PaymentPlanType,
  durationWeeks: number,
  milestone: "upfront_30" | "post_launch_70" | "weekly_installment" | "full_100"
): number {
  const total = Math.max(0, Number(totalAmount) || 0);
  const upfront30 = Math.round(total * 0.3);
  const balance70 = total - upfront30;
  const weeks = Math.max(1, Number(durationWeeks) || 1);

  if (milestone === "full_100" || plan === "Upfront") return total;
  if (milestone === "upfront_30") return upfront30;
  if (milestone === "post_launch_70") return balance70;
  if (milestone === "weekly_installment") {
    const installmentWeeks = Math.max(1, weeks - 1);
    return Math.round(balance70 / installmentWeeks);
  }
  return total;
}
