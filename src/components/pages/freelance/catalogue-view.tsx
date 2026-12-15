"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import {
  SERVICE_CATALOGUE,
  CATALOGUE_CATEGORIES,
  CatalogueService,
} from "@/lib/service-catalogue";
import {
  Search,
  Layers,
  Clock,
  IndianRupee,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Plus,
} from "lucide-react";

const COMPLEXITY_VARIANT: Record<
  CatalogueService["complexity"],
  "offer" | "interview" | "applied" | "default"
> = {
  low: "offer",
  medium: "interview",
  high: "applied",
  very_high: "default",
};

export default function CatalogueView() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [expandedId, setExpandedId] = useState<number | null>(1);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SERVICE_CATALOGUE.filter((svc) => {
      if (selectedCategory !== "All" && svc.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        svc.industry_tags.some((t) => t.toLowerCase().includes(q)) ||
        svc.features.core.some((f) => f.toLowerCase().includes(q)) ||
        svc.features.advanced.some((f) => f.toLowerCase().includes(q)) ||
        svc.pages_or_modules.some((m) => m.name.toLowerCase().includes(q))
      );
    });
  }, [search, selectedCategory]);

  const handleCopyPitch = async (svc: CatalogueService) => {
    const lines = [
      `*${svc.name}* (${svc.category})`,
      `${svc.description}`,
      `Starting Price: ₹${svc.basePriceInr.toLocaleString("en-IN")} | Timeline: ~${svc.durationWeeks} week${svc.durationWeeks > 1 ? "s" : ""}`,
      "",
      "Included Core Features:",
      ...svc.features.core.map((f) => `• ${f}`),
      "",
      "Optional Advanced Add-ons:",
      ...svc.features.advanced.slice(0, 5).map((f) => `• ${f} (+₹${svc.advancedFeaturePriceInr})`),
      "",
      "Deliverables: " + svc.deliverables.join(", "),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedId(svc.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/freelance"
              className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              CRM
            </Link>
            <span className="text-[var(--muted)]">/</span>
            <h1 className="text-xl font-bold text-[var(--foreground)] tracking-tight">
              Software &amp; Services Catalogue
            </h1>
            <Badge variant="applied" className="text-[10px]">
              {SERVICE_CATALOGUE.length} Solutions
            </Badge>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Browse features, modules, and scope while talking to a client (₹1,000 – ₹15,000 · 1 – 8 weeks).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/freelance/billing">
            <Button variant="secondary" size="sm" className="text-xs">
              Bill Generator
            </Button>
          </Link>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <Input
            placeholder="Search software, feature, or industry (e.g. textile, POS, booking)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-9"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === "All"
                ? "bg-[var(--foreground)] text-[var(--background)] font-bold"
                : "bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--border)]"
            }`}
          >
            All ({SERVICE_CATALOGUE.length})
          </button>
          {CATALOGUE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? "bg-[var(--accent-light)] text-[var(--accent-text)] border border-[var(--accent-border)] font-bold"
                  : "bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--border)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalogue List */}
      <div className="space-y-3">
        {filteredServices.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[var(--muted)]">
            No matching software packages found. Try clearing your search.
          </Card>
        ) : (
          filteredServices.map((svc) => {
            const isExpanded = expandedId === svc.id;
            return (
              <Card
                key={svc.id}
                className="border-[var(--border)] overflow-hidden transition-colors"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div
                    className="space-y-1 flex-1 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : svc.id)}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono text-[var(--muted)]">
                        #{svc.id}
                      </span>
                      <h2 className="text-sm font-semibold text-[var(--foreground)]">
                        {svc.name}
                      </h2>
                      <Badge variant="default" className="text-[10px]">
                        {svc.category}
                      </Badge>
                      <Badge
                        variant={COMPLEXITY_VARIANT[svc.complexity]}
                        className="text-[10px]"
                      >
                        {svc.complexity.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--muted)]">{svc.description}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[var(--foreground)]/80">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                        <IndianRupee className="w-3 h-3" />
                        {svc.basePriceInr.toLocaleString("en-IN")} base
                      </span>
                      <span className="inline-flex items-center gap-1 text-sky-400">
                        <Clock className="w-3 h-3" />
                        {svc.durationWeeks} week{svc.durationWeeks > 1 ? "s" : ""}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                        <Layers className="w-3 h-3" />
                        {svc.features.core.length} core · {svc.features.advanced.length} advanced features
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleCopyPitch(svc)}
                      className="text-xs h-8 px-2.5 flex items-center gap-1"
                    >
                      {copiedId === svc.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Pitch</span>
                        </>
                      )}
                    </Button>
                    <Link href={`/freelance?addService=${svc.id}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        className="text-xs h-8 px-2.5 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Quote Client</span>
                      </Button>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : svc.id)}
                      className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
                      aria-label={isExpanded ? "Collapse" : "Expand"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-[var(--border)] bg-[var(--surface-hover)]/20 space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Core Features */}
                      <div className="space-y-1.5">
                        <h3 className="font-semibold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Core Features (Included in ₹{svc.basePriceInr.toLocaleString("en-IN")})
                        </h3>
                        <ul className="space-y-1 text-[var(--foreground)]/90">
                          {svc.features.core.map((f) => (
                            <li key={f} className="flex items-start gap-1.5">
                              <span className="text-emerald-400 mt-0.5">•</span>
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Advanced Features */}
                      <div className="space-y-1.5">
                        <h3 className="font-semibold text-amber-400 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Advanced Features (+₹{svc.advancedFeaturePriceInr}/feature)
                        </h3>
                        <ul className="space-y-1 text-[var(--foreground)]/90">
                          {svc.features.advanced.map((f) => (
                            <li key={f} className="flex items-start gap-1.5">
                              <span className="text-amber-400 mt-0.5">+</span>
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Pages / Modules */}
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-[var(--foreground)]">
                        Pages &amp; Modules
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {svc.pages_or_modules.map((m) => (
                          <div
                            key={m.name}
                            className="p-2 rounded-lg bg-[var(--surface)] border border-[var(--border)]"
                          >
                            <div className="font-medium text-[var(--foreground)]">
                              {m.name}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {m.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Deliverables, Integrations, Industry Tags */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] text-[11px]">
                      <div>
                        <span className="font-semibold text-[var(--foreground)] block mb-1">
                          Deliverables
                        </span>
                        <span className="text-[var(--muted)]">
                          {svc.deliverables.join(", ")}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--foreground)] block mb-1">
                          Integrations
                        </span>
                        <span className="text-[var(--muted)]">
                          {svc.integrations.join(", ")}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--foreground)] block mb-1">
                          Industries / Use Cases
                        </span>
                        <span className="text-[var(--muted)]">
                          {svc.industry_tags.join(", ")}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
