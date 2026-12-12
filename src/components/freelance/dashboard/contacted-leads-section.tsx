"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import { IFreelanceClient } from "@/types/freelance-client";
import { formatClientDate } from "@/lib/date-utils";
import {
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  Calendar,
  Copy,
  Check,
  Search,
  ExternalLink,
  Send,
  Eye,
  FileSpreadsheet,
  FileText,
  Download,
  X,
  ArrowUpRight,
} from "lucide-react";

interface ContactedLeadsSectionProps {
  clients: IFreelanceClient[];
  todayString?: string;
  onOpenQuickAddLead?: () => void;
}

type CopyFormat = "text" | "tsv" | "csv";

export default function ContactedLeadsSection({
  clients,
  todayString,
  onOpenQuickAddLead,
}: ContactedLeadsSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week">("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  // Copy feedbacks
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [copiedBatch, setCopiedBatch] = useState<CopyFormat | null>(null);

  // Preview modal
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewFormat, setPreviewFormat] = useState<CopyFormat>("text");
  const [previewCopied, setPreviewCopied] = useState(false);

  // Calculate today and 7-day bounds purely from hydrated todayString to avoid SSR/prerender Date mismatches
  const todayDateStr = todayString || "";

  const sevenDaysAgoStr = useMemo(() => {
    if (!todayString) return "";
    const [y, m, d] = todayString.split("-").map(Number);
    if (!y || !m || !d) return "";
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() - 7);
    return dt.toISOString().split("T")[0];
  }, [todayString]);

  // Filter clients
  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      // Date filter
      if (dateFilter === "today") {
        if (!todayDateStr || client.outreachDate !== todayDateStr) {
          return false;
        }
      }
      if (dateFilter === "week") {
        if (!sevenDaysAgoStr || !client.outreachDate || client.outreachDate < sevenDaysAgoStr) {
          return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchComp = client.companyName.toLowerCase().includes(q);
        const matchContact = client.contactName.toLowerCase().includes(q);
        const matchEmail = client.email?.toLowerCase().includes(q) || false;
        const matchPhone = client.mobile?.toLowerCase().includes(q) || false;
        const matchLocation = client.location?.toLowerCase().includes(q) || false;
        const matchNotes = client.initialNotes?.toLowerCase().includes(q) || false;
        const matchSource = client.leadSource.toLowerCase().includes(q);
        if (
          !matchComp &&
          !matchContact &&
          !matchEmail &&
          !matchPhone &&
          !matchLocation &&
          !matchNotes &&
          !matchSource
        ) {
          return false;
        }
      }

      return true;
    });
  }, [clients, dateFilter, searchQuery, todayDateStr, sevenDaysAgoStr]);

  // Counts for filter pills
  const todayCount = useMemo(() => {
    if (!todayDateStr) return 0;
    return clients.filter((c) => c.outreachDate === todayDateStr).length;
  }, [clients, todayDateStr]);

  const weekCount = useMemo(() => {
    if (!sevenDaysAgoStr) return 0;
    return clients.filter((c) => c.outreachDate && c.outreachDate >= sevenDaysAgoStr).length;
  }, [clients, sevenDaysAgoStr]);

  // Format a single client as clean text
  const formatSingleClientText = (c: IFreelanceClient): string => {
    const lines: string[] = [
      `Company: ${c.companyName}`,
      `Contact: ${c.contactName}`,
    ];
    if (c.email) lines.push(`Email: ${c.email}`);
    if (c.mobile) lines.push(`Phone: ${c.mobile}`);
    if (c.website) lines.push(`Website: ${c.website}`);
    if (c.location) lines.push(`Location: ${c.location}`);
    lines.push(`Source: ${c.leadSource}`);
    lines.push(`Outreach Date: ${c.outreachDate}`);
    lines.push(`Stage: ${c.currentStage}`);
    if (c.initialNotes) lines.push(`Notes: ${c.initialNotes}`);
    return lines.join("\n");
  };

  // Format multiple clients into desired format
  const formatBatchOutput = (items: IFreelanceClient[], format: CopyFormat): string => {
    if (items.length === 0) return "No leads to display.";

    if (format === "text") {
      const header = `=== CONTACTED BUSINESSES LEADS (${items.length}) ===\nGenerated on: ${todayDateStr || "Today"}\n\n`;
      const body = items
        .map((c, idx) => {
          return [
            `${idx + 1}. ${c.companyName}`,
            `   Contact: ${c.contactName}`,
            c.email ? `   Email: ${c.email}` : null,
            c.mobile ? `   Phone: ${c.mobile}` : null,
            c.website ? `   Website: ${c.website}` : null,
            c.location ? `   Location: ${c.location}` : null,
            `   Outreach Date: ${c.outreachDate} (via ${c.leadSource})`,
            `   Stage: ${c.currentStage}`,
            c.initialNotes ? `   Notes: ${c.initialNotes}` : null,
          ]
            .filter(Boolean)
            .join("\n");
        })
        .join("\n\n");
      return header + body;
    }

    if (format === "tsv") {
      // Tab-separated: Perfect for pasting directly into Google Sheets or Excel
      const headers = [
        "Company Name",
        "Contact Person",
        "Email",
        "Phone / Mobile",
        "Website",
        "Location",
        "Lead Source",
        "Outreach Date",
        "Current Stage",
        "Notes",
      ].join("\t");

      const rows = items.map((c) =>
        [
          c.companyName || "",
          c.contactName || "",
          c.email || "",
          c.mobile || "",
          c.website || "",
          c.location || "",
          c.leadSource || "",
          c.outreachDate || "",
          c.currentStage || "",
          (c.initialNotes || "").replace(/[\t\n\r]/g, " "),
        ].join("\t")
      );

      return [headers, ...rows].join("\n");
    }

    if (format === "csv") {
      const escapeCsv = (str: string) => `"${str.replace(/"/g, '""')}"`;
      const headers = [
        "Company Name",
        "Contact Person",
        "Email",
        "Phone",
        "Website",
        "Location",
        "Lead Source",
        "Outreach Date",
        "Current Stage",
        "Notes",
      ]
        .map(escapeCsv)
        .join(",");

      const rows = items.map((c) =>
        [
          c.companyName || "",
          c.contactName || "",
          c.email || "",
          c.mobile || "",
          c.website || "",
          c.location || "",
          c.leadSource || "",
          c.outreachDate || "",
          c.currentStage || "",
          c.initialNotes || "",
        ]
          .map(escapeCsv)
          .join(",")
      );

      return [headers, ...rows].join("\n");
    }

    return "";
  };

  // Copy handler with visual feedback
  const handleCopySingle = async (c: IFreelanceClient) => {
    const text = formatSingleClientText(c);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(c._id || c.companyName);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback
    }
  };

  const handleCopyField = async (
    fieldVal: string,
    id: string,
    type: "email" | "phone"
  ) => {
    try {
      await navigator.clipboard.writeText(fieldVal);
      if (type === "email") {
        setCopiedEmail(id);
        setTimeout(() => setCopiedEmail(null), 1800);
      } else {
        setCopiedPhone(id);
        setTimeout(() => setCopiedPhone(null), 1800);
      }
    } catch {
      // fallback
    }
  };

  const handleCopyBatch = async (format: CopyFormat) => {
    const text = formatBatchOutput(filteredClients, format);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBatch(format);
      setTimeout(() => setCopiedBatch(null), 2500);
    } catch {
      // fallback
    }
  };

  const handleDownloadFile = () => {
    const text = formatBatchOutput(filteredClients, previewFormat);
    const ext = previewFormat === "csv" ? "csv" : previewFormat === "tsv" ? "tsv" : "txt";
    const mime = previewFormat === "csv" ? "text/csv" : "text/plain";
    const blob = new Blob([text], { type: `${mime};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `contacted_leads_${previewFormat}_${todayDateStr}.${ext}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="p-5 border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-xs">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Building2 className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-[var(--foreground)] tracking-tight">
              Contacted Businesses Directory
            </h2>
            <Badge variant="applied" className="text-[10px] py-0.5 px-2 font-mono">
              {filteredClients.length} of {clients.length} Leads
            </Badge>
          </div>
          <p className="text-xs text-[var(--muted)]">
            Quickly view contact records, phone numbers, and copy formatted details in 1-click for follow-ups or spreadsheets.
          </p>
        </div>

        {/* Global Batch Copy Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Copy All Text Button */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleCopyBatch("text")}
            disabled={filteredClients.length === 0}
            className="text-xs flex items-center gap-1.5 h-8 font-medium"
            title="Copy all visible leads as readable formatted text"
          >
            {copiedBatch === "text" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Copied Text!</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5 text-zinc-400" />
                <span>Copy All (Text)</span>
              </>
            )}
          </Button>

          {/* Copy for Google Sheets / Excel (TSV) */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleCopyBatch("tsv")}
            disabled={filteredClients.length === 0}
            className="text-xs flex items-center gap-1.5 h-8 font-medium"
            title="Copy as Tab-Separated Values — paste directly into Google Sheets or Excel"
          >
            {copiedBatch === "tsv" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Copied for Sheets!</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy for Sheets (TSV)</span>
              </>
            )}
          </Button>

          {/* Preview / Export Modal Trigger */}
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              setPreviewCopied(false);
              setIsPreviewOpen(true);
            }}
            disabled={filteredClients.length === 0}
            className="text-xs flex items-center gap-1.5 h-8 font-medium"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Format &amp; Export</span>
          </Button>
        </div>
      </div>

      {/* Filter and Quick Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-0.5">
        {/* Date Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setDateFilter("all")}
            className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              dateFilter === "all"
                ? "bg-[var(--foreground)] text-[var(--background)] font-bold shadow-xs"
                : "bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--border)]"
            }`}
          >
            All Contacted ({clients.length})
          </button>
          <button
            type="button"
            onClick={() => setDateFilter("today")}
            className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              dateFilter === "today"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold shadow-xs"
                : "bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--border)]"
            }`}
          >
            Contacted Today ({todayCount})
          </button>
          <button
            type="button"
            onClick={() => setDateFilter("week")}
            className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
              dateFilter === "week"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold shadow-xs"
                : "bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--border)]"
            }`}
          >
            Past 7 Days ({weekCount})
          </button>
        </div>

        {/* Search & View Switcher */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <Input
              placeholder="Search company, phone, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs h-7.5"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center rounded-lg border border-[var(--border)] p-0.5 bg-[var(--surface-hover)] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`px-2 py-1 text-[11px] rounded font-medium cursor-pointer transition-colors ${
                viewMode === "cards"
                  ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-2 py-1 text-[11px] rounded font-medium cursor-pointer transition-colors ${
                viewMode === "table"
                  ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Leads Content Area */}
      {filteredClients.length === 0 ? (
        <div className="p-8 text-center border border-dashed border-[var(--border)] rounded-xl space-y-2">
          <Building2 className="w-8 h-8 text-[var(--muted)] mx-auto opacity-50" />
          <p className="text-xs font-medium text-[var(--foreground)]">
            No contacted businesses found matching your criteria
          </p>
          <p className="text-[11px] text-[var(--muted)]">
            {searchQuery || dateFilter !== "all"
              ? "Try resetting your search query or date filter."
              : "Log your first client outreach using the + Add Lead button above."}
          </p>
          {onOpenQuickAddLead && !searchQuery && dateFilter === "all" && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onOpenQuickAddLead}
              className="text-xs mt-1"
            >
              + Add Lead
            </Button>
          )}
        </div>
      ) : viewMode === "cards" ? (
        /* Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredClients.map((client) => {
            const isCopied = copiedId === (client._id || client.companyName);

            return (
              <div
                key={client._id}
                className="p-3.5 bg-zinc-950/40 hover:bg-zinc-900/50 border border-[var(--border)] hover:border-zinc-700/80 rounded-xl transition-all space-y-2.5 flex flex-col justify-between"
              >
                {/* Header: Company & Stage */}
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <Link
                      href={`/freelance/clients/${client._id}`}
                      className="text-xs font-bold text-[var(--foreground)] hover:text-[var(--accent)] transition-colors flex items-center gap-1 truncate"
                    >
                      <span className="truncate">{client.companyName}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" />
                    </Link>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                      <User className="w-3 h-3 text-zinc-400 shrink-0" />
                      <span className="truncate">{client.contactName}</span>
                      {client.location && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-0.5 truncate">
                            <MapPin className="w-2.5 h-2.5 shrink-0" />
                            {client.location}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="applied" className="text-[10px] py-0 px-2">
                      {client.currentStage}
                    </Badge>
                  </div>
                </div>

                {/* Contact Pill Row: Email, Mobile, Website */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {client.email ? (
                    <div className="inline-flex items-center gap-1 bg-zinc-900/80 border border-zinc-800 rounded-md px-2 py-0.5 text-zinc-300">
                      <Mail className="w-3 h-3 text-sky-400" />
                      <a
                        href={`mailto:${client.email}`}
                        className="hover:underline hover:text-white truncate max-w-[130px]"
                        title={client.email}
                      >
                        {client.email}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyField(client.email!, client._id || "", "email")}
                        className="ml-0.5 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                        title="Copy email address"
                      >
                        {copiedEmail === client._id ? (
                          <Check className="w-2.5 h-2.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-2.5 h-2.5" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-zinc-600 italic">No email</span>
                  )}

                  {client.mobile ? (
                    <div className="inline-flex items-center gap-1 bg-zinc-900/80 border border-zinc-800 rounded-md px-2 py-0.5 text-zinc-300">
                      <Phone className="w-3 h-3 text-emerald-400" />
                      <a
                        href={`tel:${client.mobile}`}
                        className="hover:underline hover:text-white"
                        title={client.mobile}
                      >
                        {client.mobile}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyField(client.mobile!, client._id || "", "phone")}
                        className="ml-0.5 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                        title="Copy phone number"
                      >
                        {copiedPhone === client._id ? (
                          <Check className="w-2.5 h-2.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-2.5 h-2.5" />
                        )}
                      </button>
                    </div>
                  ) : null}

                  {client.website ? (
                    <div className="inline-flex items-center gap-1 bg-zinc-900/80 border border-zinc-800 rounded-md px-2 py-0.5 text-zinc-300">
                      <Globe className="w-3 h-3 text-amber-400" />
                      <a
                        href={
                          client.website.startsWith("http")
                            ? client.website
                            : `https://${client.website}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline hover:text-white truncate max-w-[110px]"
                        title={client.website}
                      >
                        {client.website.replace(/^https?:\/\/(www\.)?/, "")}
                      </a>
                      <ExternalLink className="w-2.5 h-2.5 text-zinc-500" />
                    </div>
                  ) : null}
                </div>

                {/* Notes or context */}
                {client.initialNotes && (
                  <p className="text-[11px] text-[var(--muted)] line-clamp-1 italic bg-zinc-900/40 p-1.5 rounded border border-zinc-800/40">
                    &ldquo;{client.initialNotes}&rdquo;
                  </p>
                )}

                {/* Card Footer: Outreach Date & Single Copy Button */}
                <div className="flex items-center justify-between pt-1 border-t border-zinc-800/60 text-[11px] text-[var(--muted)]">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 text-zinc-500" />
                    <span>Outreached: {formatClientDate(client.outreachDate)}</span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-400">{client.leadSource}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Link
                      href={`/freelance/email-studio?company=${encodeURIComponent(
                        client.companyName
                      )}&recipient=${encodeURIComponent(client.contactName)}`}
                      title="Compose email pitch"
                    >
                      <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[10px]">
                        <Send className="w-3 h-3 text-zinc-400 hover:text-white" />
                      </Button>
                    </Link>

                    {/* Single Lead Copy Button */}
                    <Button
                      type="button"
                      variant={isCopied ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => handleCopySingle(client)}
                      className={`h-6 px-2 text-[10px] flex items-center gap-1 font-medium transition-all ${
                        isCopied
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : "text-zinc-300 hover:text-white hover:bg-zinc-800/80"
                      }`}
                      title="Copy full business contact card to clipboard"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-2.5 h-2.5 text-emerald-400" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5 text-zinc-400" />
                          <span>Copy Details</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Compact Table View */
        <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900/60 text-[var(--muted)] border-b border-[var(--border)] text-[10px] uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-2.5 px-3">Business</th>
                <th className="py-2.5 px-3">Contact</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Phone</th>
                <th className="py-2.5 px-3">Outreached</th>
                <th className="py-2.5 px-3">Stage</th>
                <th className="py-2.5 px-3 text-right">Copy / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredClients.map((client) => {
                const isCopied = copiedId === (client._id || client.companyName);

                return (
                  <tr
                    key={client._id}
                    className="hover:bg-zinc-900/40 transition-colors group"
                  >
                    <td className="py-2.5 px-3 font-semibold text-[var(--foreground)]">
                      <Link
                        href={`/freelance/clients/${client._id}`}
                        className="hover:text-[var(--accent)] hover:underline"
                      >
                        {client.companyName}
                      </Link>
                      {client.location && (
                        <span className="block text-[10px] text-[var(--muted)] font-normal">
                          {client.location}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-[var(--muted)]">
                      {client.contactName}
                    </td>

                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-300">
                      {client.email ? (
                        <div className="flex items-center gap-1">
                          <a
                            href={`mailto:${client.email}`}
                            className="hover:underline hover:text-white"
                          >
                            {client.email}
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyField(client.email!, client._id || "", "email")
                            }
                            className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                            title="Copy email"
                          >
                            {copiedEmail === client._id ? (
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-zinc-600 italic">None</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-300">
                      {client.mobile ? (
                        <div className="flex items-center gap-1">
                          <a
                            href={`tel:${client.mobile}`}
                            className="hover:underline hover:text-white"
                          >
                            {client.mobile}
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyField(client.mobile!, client._id || "", "phone")
                            }
                            className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                            title="Copy phone"
                          >
                            {copiedPhone === client._id ? (
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-zinc-600 italic">None</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-[11px] text-[var(--muted)]">
                      {formatClientDate(client.outreachDate)}
                    </td>

                    <td className="py-2.5 px-3">
                      <Badge variant="applied" className="text-[10px] py-0 px-1.5">
                        {client.currentStage}
                      </Badge>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleCopySingle(client)}
                          className={`h-6 px-2 text-[10px] flex items-center gap-1 ${
                            isCopied ? "bg-emerald-500/20 text-emerald-300" : ""
                          }`}
                          title="Copy details"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </Button>
                        <Link href={`/freelance/clients/${client._id}`}>
                          <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[10px]">
                            <ArrowUpRight className="w-3 h-3" />
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Format & Export Preview Modal */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Export &amp; Copy Contacted Businesses ({filteredClients.length} Leads)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Controls: Format Selector */}
            <div className="p-4 bg-zinc-950/60 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-medium">Format:</span>
                <div className="flex items-center rounded-lg border border-zinc-700/80 p-0.5 bg-zinc-900">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFormat("text");
                      setPreviewCopied(false);
                    }}
                    className={`px-2.5 py-1 text-xs rounded font-medium cursor-pointer transition-colors ${
                      previewFormat === "text"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Readable Text
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFormat("tsv");
                      setPreviewCopied(false);
                    }}
                    className={`px-2.5 py-1 text-xs rounded font-medium cursor-pointer transition-colors ${
                      previewFormat === "tsv"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Sheets / Excel (TSV)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFormat("csv");
                      setPreviewCopied(false);
                    }}
                    className={`px-2.5 py-1 text-xs rounded font-medium cursor-pointer transition-colors ${
                      previewFormat === "csv"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    CSV File
                  </button>
                </div>
              </div>

              <span className="text-[11px] text-zinc-400">
                {previewFormat === "tsv"
                  ? "✓ Paste directly into Google Sheets columns"
                  : previewFormat === "text"
                  ? "✓ Easy to read, print, or paste in emails/notes"
                  : "✓ Comma-separated for CRM import/export"}
              </span>
            </div>

            {/* Modal Content: Pre/Textarea */}
            <div className="p-4 flex-1 overflow-auto">
              <textarea
                readOnly
                value={formatBatchOutput(filteredClients, previewFormat)}
                rows={14}
                className="w-full h-full min-h-[260px] p-3 font-mono text-xs text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl resize-none focus:outline-none focus:border-emerald-500/40 select-all"
              />
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDownloadFile}
                className="text-xs flex items-center gap-1.5 text-zinc-300 hover:text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download as .{previewFormat === "csv" ? "csv" : previewFormat === "tsv" ? "tsv" : "txt"}</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsPreviewOpen(false)}
                  className="text-xs"
                >
                  Close
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    const text = formatBatchOutput(filteredClients, previewFormat);
                    try {
                      await navigator.clipboard.writeText(text);
                      setPreviewCopied(true);
                      setTimeout(() => setPreviewCopied(false), 2500);
                    } catch {
                      // fallback
                    }
                  }}
                  className="text-xs flex items-center gap-1.5 font-bold"
                >
                  {previewCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied to Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy All to Clipboard</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
