"use client";

import React, { useState, useEffect } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import {
  FREELANCE_STAGES,
  FreelanceStage,
  IClientBill,
  IFreelanceClient,
  PaymentChannel,
  PaymentPlanType,
} from "@/types/freelance-client";
import { computeMilestoneAmount } from "@/lib/service-catalogue";
import { Printer, Check, Receipt, X } from "lucide-react";

type MilestonePreset =
  | "upfront_30"
  | "weekly_installment"
  | "post_launch_70"
  | "full_100"
  | "custom";

interface BillGeneratorProps {
  client: IFreelanceClient;
  developerName?: string;
  onSaveBill?: (bill: IClientBill) => Promise<void>;
  onClose?: () => void;
  isModal?: boolean;
}

export default function BillGenerator({
  client,
  developerName = "Mohammed Irfan",
  onSaveBill,
  onClose,
  isModal = false,
}: BillGeneratorProps) {
  const defaultTotal =
    client.contract?.agreedAmount || client.scoping?.budgetEstimate || 1500;
  const defaultPlan: PaymentPlanType =
    client.contract?.paymentPlan || client.scoping?.paymentPlan || "Regular";
  const defaultChannel: PaymentChannel =
    client.contract?.paymentChannel || client.scoping?.paymentChannel || "UPI";
  const defaultWeeks =
    client.scoping?.durationWeeks || client.scoping?.sowData?.timelineWeeks || 2;

  const [stage, setStage] = useState<FreelanceStage>(client.currentStage);
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlanType>(defaultPlan);
  const [paymentChannel, setPaymentChannel] = useState<PaymentChannel>(defaultChannel);
  const [upiId, setUpiId] = useState(
    client.contract?.upiId || client.scoping?.upiId || ""
  );
  const [upiMobile, setUpiMobile] = useState(
    client.contract?.upiMobile || client.scoping?.upiMobile || ""
  );
  const [totalProjectAmount, setTotalProjectAmount] = useState<number>(defaultTotal);
  const [milestonePreset, setMilestonePreset] = useState<MilestonePreset>(
    defaultPlan === "Upfront"
      ? "full_100"
      : client.currentStage === "Launch" || client.currentStage === "Post-launch"
        ? "post_launch_70"
        : "upfront_30"
  );
  const [customAmount, setCustomAmount] = useState<number>(defaultTotal);
  const [billNumber, setBillNumber] = useState(() => {
    const seq = ((client.bills?.length || 0) + 1).toString().padStart(2, "0");
    return `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${seq}`;
  });
  const [issuedDate, setIssuedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setStage(client.currentStage);
    const tot = client.contract?.agreedAmount || client.scoping?.budgetEstimate || 1500;
    const pl = client.contract?.paymentPlan || client.scoping?.paymentPlan || "Regular";
    const ch = client.contract?.paymentChannel || client.scoping?.paymentChannel || "UPI";
    setTotalProjectAmount(tot);
    setPaymentPlan(pl);
    setPaymentChannel(ch);
    setUpiId(client.contract?.upiId || client.scoping?.upiId || "");
    setUpiMobile(client.contract?.upiMobile || client.scoping?.upiMobile || "");
  }, [client]);

  const amountDue =
    milestonePreset === "custom"
      ? Number(customAmount) || 0
      : computeMilestoneAmount(
          totalProjectAmount,
          paymentPlan,
          defaultWeeks,
          milestonePreset
        );

  const milestoneLabelMap: Record<MilestonePreset, string> = {
    upfront_30: "Upfront Deposit (30%)",
    weekly_installment: "Weekly Installment Payment",
    post_launch_70: "Post-Launch Final Balance (70%)",
    full_100: "Full Project Payment (100% Upfront)",
    custom: "Custom Milestone Payment",
  };

  const currentBill: IClientBill = {
    billNumber,
    issuedDate,
    stage,
    milestoneLabel: milestoneLabelMap[milestonePreset],
    totalProjectAmount,
    amountDue,
    currency: "INR",
    paymentPlan,
    paymentChannel,
    upiId: paymentChannel === "UPI" ? upiId.trim() : undefined,
    upiMobile: paymentChannel === "UPI" ? upiMobile.trim() : undefined,
    status: "Unpaid",
    notes: notes.trim() || undefined,
    items: client.scoping?.selectedServices?.map((s) => ({
      label: s.name,
      amount: s.priceInr,
    })),
  };

  const handlePrintBill = () => {
    const el = document.getElementById("printable-bill-paper");
    if (!el) return;
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${billNumber} - ${client.companyName}</title>
          <style>
            @page { size: A4 portrait; margin: 14mm 16mm; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #18181b; font-size: 10.5pt; line-height: 1.5; }
            .wrap { max-width: 720px; margin: 0 auto; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #18181b; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20pt; font-weight: 800; letter-spacing: -0.02em; }
            .muted { color: #52525b; font-size: 9.5pt; }
            .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #e4e4e7; border-radius: 6px; padding: 12px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            th, td { border-bottom: 1px solid #e4e4e7; padding: 8px 6px; text-align: left; }
            th { background: #f4f4f5; font-size: 9.5pt; text-transform: uppercase; }
            .right { text-align: right; }
            .total-box { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 6px; padding: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
            .upi-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 12px; margin-bottom: 16px; }
          </style>
        </head>
        <body>${el.innerHTML}</body>
      </html>
    `);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1000);
    }, 200);
  };

  const handleSave = async () => {
    if (!onSaveBill) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveBill(currentBill);
      setSavedNotice("Bill saved to client record");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {isModal && (
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-[var(--foreground)]">
              Bill / Invoice Generator — {client.companyName}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Controls */}
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Bill Number
              </label>
              <Input
                value={billNumber}
                onChange={(e) => setBillNumber(e.target.value)}
                className="text-xs h-8"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Issued Date
              </label>
              <Input
                type="date"
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                className="text-xs h-8"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Project Stage
              </label>
              <Select
                value={stage}
                onChange={(val) => setStage(val as FreelanceStage)}
                options={FREELANCE_STAGES.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Payment Plan
              </label>
              <Select
                value={paymentPlan}
                onChange={(val) => setPaymentPlan(val as PaymentPlanType)}
                options={[
                  { value: "Regular", label: "Regular (30% / 70%)" },
                  { value: "Installment", label: "Installment (30% + weekly)" },
                  { value: "Upfront", label: "Upfront (100%)" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Milestone to Bill
              </label>
              <Select
                value={milestonePreset}
                onChange={(val) => setMilestonePreset(val as MilestonePreset)}
                options={[
                  { value: "upfront_30", label: "Upfront Deposit (30%)" },
                  { value: "weekly_installment", label: "Weekly Installment" },
                  { value: "post_launch_70", label: "Post-Launch Balance (70%)" },
                  { value: "full_100", label: "Full Payment (100%)" },
                  { value: "custom", label: "Custom Amount" },
                ]}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Total Project Value (₹)
              </label>
              <Input
                type="number"
                value={totalProjectAmount}
                onChange={(e) => setTotalProjectAmount(Number(e.target.value))}
                className="text-xs h-8"
              />
            </div>
          </div>

          {milestonePreset === "custom" && (
            <div>
              <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                Custom Bill Amount (₹)
              </label>
              <Input
                type="number"
                value={customAmount}
                onChange={(e) => setCustomAmount(Number(e.target.value))}
                className="text-xs h-8"
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
              Payment Method
            </label>
            <Select
              value={paymentChannel}
              onChange={(val) => setPaymentChannel(val as PaymentChannel)}
              options={[
                { value: "UPI", label: "UPI" },
                { value: "Bank Transfer", label: "Bank Transfer" },
                { value: "Cash", label: "Cash" },
              ]}
            />
          </div>

          {paymentChannel === "UPI" && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                  UPI Payment ID
                </label>
                <Input
                  placeholder="e.g. irfan@okicici"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="text-xs h-8"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
                  UPI Mobile Number
                </label>
                <Input
                  placeholder="e.g. +91 98765 43210"
                  value={upiMobile}
                  onChange={(e) => setUpiMobile(e.target.value)}
                  className="text-xs h-8"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] font-medium text-[var(--foreground)] block mb-1">
              Bill Notes (Optional)
            </label>
            <Textarea
              rows={2}
              placeholder="Any payment note or due reminder..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="text-xs"
            />
          </div>

          {savedNotice && (
            <p className="text-xs text-emerald-400">{savedNotice}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handlePrintBill}
              className="text-xs flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </Button>
            {onSaveBill && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleSave}
                disabled={saving}
                className="text-xs flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                {saving ? "Saving..." : "Save Bill to Client"}
              </Button>
            )}
          </div>
        </div>

        {/* Printable Invoice Preview */}
        <div className="bg-white text-zinc-900 rounded-xl p-5 border border-zinc-200 text-xs overflow-y-auto max-h-[65vh]">
          <div id="printable-bill-paper" className="wrap space-y-4">
            <div className="header flex justify-between items-start border-b-2 border-zinc-900 pb-3">
              <div>
                <div className="title text-xl font-black text-zinc-950">INVOICE</div>
                <div className="muted text-zinc-500">
                  From: {developerName}
                </div>
              </div>
              <div className="text-right space-y-0.5">
                <div className="font-bold text-zinc-900">{billNumber}</div>
                <div className="muted text-zinc-600">Date: {issuedDate}</div>
                <div className="muted text-zinc-600">Stage: {stage}</div>
              </div>
            </div>

            <div className="grid2 grid grid-cols-2 gap-3 p-3 bg-zinc-50 border border-zinc-200 rounded">
              <div>
                <div className="text-[10px] uppercase font-bold text-zinc-500">
                  Billed To
                </div>
                <div className="font-bold text-zinc-900">{client.companyName}</div>
                <div className="text-zinc-700">{client.contactName}</div>
                {client.mobile && <div className="text-zinc-600">{client.mobile}</div>}
                {client.location && <div className="text-zinc-600">{client.location}</div>}
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-zinc-500">
                  Payment Terms
                </div>
                <div className="font-semibold text-zinc-900">{paymentPlan} Plan</div>
                <div className="text-zinc-700">Method: {paymentChannel}</div>
                <div className="text-zinc-600">
                  Project Total: ₹{totalProjectAmount.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-zinc-100 border-b border-zinc-200">
                  <th className="p-2 text-left">Description</th>
                  <th className="p-2 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-zinc-200">
                  <td className="p-2 font-medium text-zinc-900">
                    {milestoneLabelMap[milestonePreset]} ({stage} Stage)
                  </td>
                  <td className="p-2 text-right font-bold text-zinc-950">
                    ₹{amountDue.toLocaleString("en-IN")}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="total-box p-3 bg-emerald-50 border border-emerald-200 rounded flex justify-between items-center">
              <span className="font-bold text-emerald-900 uppercase">Amount Due Now</span>
              <span className="text-lg font-black text-emerald-700">
                ₹{amountDue.toLocaleString("en-IN")} INR
              </span>
            </div>

            {paymentChannel === "UPI" && (upiId || upiMobile) && (
              <div className="upi-box p-3 bg-blue-50 border border-blue-200 rounded space-y-1">
                <div className="font-bold text-blue-900 uppercase text-[11px]">
                  Pay via UPI
                </div>
                {upiId && (
                  <div>
                    <span className="font-semibold">UPI ID:</span> {upiId}
                  </div>
                )}
                {upiMobile && (
                  <div>
                    <span className="font-semibold">UPI Mobile:</span> {upiMobile}
                  </div>
                )}
              </div>
            )}

            {notes && (
              <div className="text-[11px] text-zinc-600 pt-1">
                <span className="font-semibold">Notes:</span> {notes}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
