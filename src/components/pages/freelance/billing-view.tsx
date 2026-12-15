"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import Select from "@/components/ui/select";
import Badge from "@/components/ui/badge";
import BillGenerator from "@/components/freelance/documents/bill-generator-modal";
import { IClientBill, IFreelanceClient } from "@/types/freelance-client";
import { ArrowLeft, Receipt, CheckCircle2 } from "lucide-react";

export default function BillingView() {
  const [clients, setClients] = useState<IFreelanceClient[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const fetchClients = useCallback(async () => {
    try {
      const res = await fetch("/api/freelance/clients");
      const json = await res.json();
      if (json.success && json.data?.clients) {
        const list: IFreelanceClient[] = json.data.clients;
        setClients(list);
        if (!selectedClientId && list.length > 0 && list[0]._id) {
          setSelectedClientId(list[0]._id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedClientId]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const selectedClient = clients.find((c) => c._id === selectedClientId);

  const handleSaveBill = async (bill: IClientBill) => {
    if (!selectedClient?._id) return;
    const nextBills = [...(selectedClient.bills || []), bill];
    const res = await fetch(`/api/freelance/clients/${selectedClient._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bills: nextBills }),
    });
    if (res.ok) {
      await fetchClients();
    }
  };

  const toggleBillStatus = async (billIndex: number) => {
    if (!selectedClient?._id || !selectedClient.bills) return;
    const nextBills = selectedClient.bills.map((b, idx) =>
      idx === billIndex
        ? { ...b, status: b.status === "Paid" ? "Unpaid" : "Paid" }
        : b
    );
    const res = await fetch(`/api/freelance/clients/${selectedClient._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bills: nextBills }),
    });
    if (res.ok) {
      await fetchClients();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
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
            <h1 className="text-xl font-bold text-[var(--foreground)] tracking-tight flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-400" />
              Bill &amp; Invoice Generator
            </h1>
          </div>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Standalone billing module — pick any client and stage to generate a printable UPI/Bank/Cash bill anytime.
          </p>
        </div>

        <Link href="/freelance/catalogue">
          <Button variant="secondary" size="sm" className="text-xs">
            Open Catalogue
          </Button>
        </Link>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-xs text-[var(--muted)]">
          Loading clients...
        </Card>
      ) : clients.length === 0 ? (
        <Card className="p-8 text-center text-xs text-[var(--muted)]">
          No clients found yet. Add a client in Freelance CRM first.
        </Card>
      ) : (
        <>
          <Card className="p-4 border-[var(--border)] space-y-4">
            <div className="max-w-md">
              <label className="text-xs font-semibold text-[var(--foreground)] block mb-1">
                Select Client / Project
              </label>
              <Select
                value={selectedClientId}
                onChange={setSelectedClientId}
                options={clients.map((c) => ({
                  value: c._id || "",
                  label: `${c.companyName} (${c.currentStage})`,
                }))}
              />
            </div>

            {selectedClient && (
              <BillGenerator
                client={selectedClient}
                onSaveBill={handleSaveBill}
              />
            )}
          </Card>

          {selectedClient && (selectedClient.bills?.length || 0) > 0 && (
            <Card className="p-4 border-[var(--border)] space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Saved Bills for {selectedClient.companyName}
              </h2>
              <div className="space-y-2">
                {selectedClient.bills!.map((b, idx) => (
                  <div
                    key={`${b.billNumber}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--surface-hover)]/30 border border-[var(--border)] text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--foreground)]">
                        {b.billNumber} · ₹{b.amountDue.toLocaleString("en-IN")}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {b.milestoneLabel} · Stage: {b.stage} · {b.paymentChannel}
                        {b.upiId ? ` (${b.upiId})` : ""} · {b.issuedDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={b.status === "Paid" ? "offer" : "interview"}
                        className="text-[10px]"
                      >
                        {b.status}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleBillStatus(idx)}
                        className="text-xs h-7 px-2 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        {b.status === "Paid" ? "Mark Unpaid" : "Mark Paid"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
