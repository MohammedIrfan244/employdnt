"use client";

import React, { useState } from "react";
import {
  SERVICE_CATALOGUE,
  CatalogueService,
  formatPaymentTerms,
} from "@/lib/service-catalogue";
import {
  ISelectedCatalogueService,
  PaymentChannel,
  PaymentPlanType,
} from "@/types/freelance-client";
import Badge from "@/components/ui/badge";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import { Check, ChevronDown, ChevronUp, IndianRupee, Clock, Layers } from "lucide-react";

interface CatalogueProjectSelectorProps {
  selectedServices: ISelectedCatalogueService[];
  onChangeServices: (services: ISelectedCatalogueService[]) => void;
  paymentPlan: PaymentPlanType;
  onChangePaymentPlan: (plan: PaymentPlanType) => void;
  paymentChannel: PaymentChannel;
  onChangePaymentChannel: (channel: PaymentChannel) => void;
  upiId: string;
  onChangeUpiId: (val: string) => void;
  upiMobile: string;
  onChangeUpiMobile: (val: string) => void;
  compact?: boolean;
}

export default function CatalogueProjectSelector({
  selectedServices,
  onChangeServices,
  paymentPlan,
  onChangePaymentPlan,
  paymentChannel,
  onChangePaymentChannel,
  upiId,
  onChangeUpiId,
  upiMobile,
  onChangeUpiMobile,
  compact = false,
}: CatalogueProjectSelectorProps) {
  const [expandedServiceId, setExpandedServiceId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const filteredCatalogue = SERVICE_CATALOGUE.filter((svc) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      svc.name.toLowerCase().includes(q) ||
      svc.category.toLowerCase().includes(q) ||
      svc.industry_tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const isSelected = (serviceId: number) =>
    selectedServices.some((s) => s.serviceId === serviceId);

  const toggleService = (svc: CatalogueService) => {
    if (isSelected(svc.id)) {
      onChangeServices(selectedServices.filter((s) => s.serviceId !== svc.id));
      if (expandedServiceId === svc.id) setExpandedServiceId(null);
    } else {
      const next: ISelectedCatalogueService = {
        serviceId: svc.id,
        slug: svc.slug,
        name: svc.name,
        category: svc.category,
        selectedCoreFeatures: [...svc.features.core],
        selectedAdvancedFeatures: [],
        deliverables: [...svc.deliverables],
        priceInr: svc.basePriceInr,
        durationWeeks: svc.durationWeeks,
      };
      onChangeServices([...selectedServices, next]);
      setExpandedServiceId(svc.id);
    }
  };

  const toggleFeature = (
    svc: CatalogueService,
    feature: string,
    kind: "core" | "advanced"
  ) => {
    onChangeServices(
      selectedServices.map((item) => {
        if (item.serviceId !== svc.id) return item;
        if (kind === "core") {
          const exists = item.selectedCoreFeatures.includes(feature);
          const nextCore = exists
            ? item.selectedCoreFeatures.filter((f) => f !== feature)
            : [...item.selectedCoreFeatures, feature];
          return { ...item, selectedCoreFeatures: nextCore };
        }
        const exists = item.selectedAdvancedFeatures.includes(feature);
        const nextAdv = exists
          ? item.selectedAdvancedFeatures.filter((f) => f !== feature)
          : [...item.selectedAdvancedFeatures, feature];
        const nextPrice =
          svc.basePriceInr + nextAdv.length * svc.advancedFeaturePriceInr;
        return {
          ...item,
          selectedAdvancedFeatures: nextAdv,
          priceInr: nextPrice,
        };
      })
    );
  };

  const updateServiceField = (
    serviceId: number,
    field: "priceInr" | "durationWeeks",
    value: number
  ) => {
    onChangeServices(
      selectedServices.map((item) =>
        item.serviceId === serviceId
          ? { ...item, [field]: Math.max(field === "durationWeeks" ? 1 : 0, value) }
          : item
      )
    );
  };

  const totalAmount = selectedServices.reduce((sum, s) => sum + (Number(s.priceInr) || 0), 0);
  const totalWeeks = selectedServices.reduce(
    (max, s) => Math.max(max, Number(s.durationWeeks) || 1),
    selectedServices.length > 0 ? 1 : 0
  );

  const termsPreview =
    totalAmount > 0
      ? formatPaymentTerms({
          plan: paymentPlan,
          totalAmount,
          durationWeeks: totalWeeks || 1,
          channel: paymentChannel,
          upiId,
          upiMobile,
        })
      : null;

  return (
    <div className="space-y-3">
      {/* Search Catalogue */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--foreground)] flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          Select Software &amp; Features from Catalogue
        </span>
        {selectedServices.length > 0 && (
          <Badge variant="offer" className="text-[10px]">
            {selectedServices.length} selected · ₹{totalAmount.toLocaleString("en-IN")} · {totalWeeks}w
          </Badge>
        )}
      </div>

      <Input
        placeholder="Filter catalogue (e.g. Website, POS, Inventory, textile)..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="text-xs h-8"
      />

      {/* Services List */}
      <div
        className={`space-y-2 overflow-y-auto pr-1 ${
          compact ? "max-h-56" : "max-h-80"
        }`}
      >
        {filteredCatalogue.map((svc) => {
          const selectedItem = selectedServices.find((s) => s.serviceId === svc.id);
          const selected = Boolean(selectedItem);
          const expanded = expandedServiceId === svc.id;

          return (
            <div
              key={svc.id}
              className={`rounded-xl border transition-colors ${
                selected
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="p-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleService(svc)}
                  className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      selected
                        ? "bg-emerald-500 border-emerald-500 text-black"
                        : "border-zinc-600"
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                      {svc.name}
                    </div>
                    <div className="text-[10px] text-[var(--muted)] flex items-center gap-2">
                      <span>{svc.category}</span>
                      <span>·</span>
                      <span className="text-emerald-400">
                        ₹{(selectedItem?.priceInr ?? svc.basePriceInr).toLocaleString("en-IN")}
                      </span>
                      <span>·</span>
                      <span>{selectedItem?.durationWeeks ?? svc.durationWeeks}w</span>
                    </div>
                  </div>
                </button>

                {selected && (
                  <button
                    type="button"
                    onClick={() => setExpandedServiceId(expanded ? null : svc.id)}
                    className="text-[11px] text-[var(--accent-text)] hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    <span>Features</span>
                    {expanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {selected && expanded && selectedItem && (
                <div className="px-3 pb-3 pt-2 border-t border-[var(--border)] space-y-2.5 text-[11px]">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--muted)] block mb-0.5">
                        Price (INR)
                      </label>
                      <div className="relative">
                        <IndianRupee className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                        <Input
                          type="number"
                          value={selectedItem.priceInr}
                          onChange={(e) =>
                            updateServiceField(svc.id, "priceInr", Number(e.target.value))
                          }
                          className="pl-6 h-7 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--muted)] block mb-0.5">
                        Duration (Weeks)
                      </label>
                      <div className="relative">
                        <Clock className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                        <Input
                          type="number"
                          min={1}
                          max={12}
                          value={selectedItem.durationWeeks}
                          onChange={(e) =>
                            updateServiceField(svc.id, "durationWeeks", Number(e.target.value))
                          }
                          className="pl-6 h-7 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-emerald-400 block">
                      Core Features (included)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {svc.features.core.map((feat) => {
                        const checked = selectedItem.selectedCoreFeatures.includes(feat);
                        return (
                          <label
                            key={feat}
                            className="flex items-start gap-1.5 cursor-pointer text-[var(--foreground)]/90"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleFeature(svc, feat, "core")}
                              className="mt-0.5 accent-emerald-500"
                            />
                            <span>{feat}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-amber-400 block">
                      Advanced Add-on Features (+₹{svc.advancedFeaturePriceInr} each)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {svc.features.advanced.map((feat) => {
                        const checked = selectedItem.selectedAdvancedFeatures.includes(feat);
                        return (
                          <label
                            key={feat}
                            className="flex items-start gap-1.5 cursor-pointer text-[var(--foreground)]/90"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleFeature(svc, feat, "advanced")}
                              className="mt-0.5 accent-amber-500"
                            />
                            <span>{feat}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Payment Plan & Channel */}
      <div className="p-3 rounded-xl bg-[var(--surface-hover)]/30 border border-[var(--border)] space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
              Payment Plan
            </label>
            <Select
              value={paymentPlan}
              onChange={(val) => onChangePaymentPlan(val as PaymentPlanType)}
              options={[
                { value: "Regular", label: "Regular (30% upfront · 70% post-launch)" },
                { value: "Installment", label: "Installment (30% upfront · weekly split)" },
                { value: "Upfront", label: "Upfront (100% upfront)" },
              ]}
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
              Payment Method
            </label>
            <Select
              value={paymentChannel}
              onChange={(val) => onChangePaymentChannel(val as PaymentChannel)}
              options={[
                { value: "UPI", label: "UPI (Include UPI ID & Mobile)" },
                { value: "Bank Transfer", label: "Bank Transfer" },
                { value: "Cash", label: "Cash" },
              ]}
            />
          </div>
        </div>

        {paymentChannel === "UPI" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] text-[var(--muted)] block mb-0.5">
                UPI Payment ID
              </label>
              <Input
                placeholder="e.g. irfan@okicici"
                value={upiId}
                onChange={(e) => onChangeUpiId(e.target.value)}
                className="text-xs h-8"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--muted)] block mb-0.5">
                UPI Mobile Number
              </label>
              <Input
                placeholder="e.g. +91 98765 43210"
                value={upiMobile}
                onChange={(e) => onChangeUpiMobile(e.target.value)}
                className="text-xs h-8"
              />
            </div>
          </div>
        )}

        {termsPreview && (
          <p className="text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2">
            {termsPreview}
          </p>
        )}
      </div>
    </div>
  );
}
