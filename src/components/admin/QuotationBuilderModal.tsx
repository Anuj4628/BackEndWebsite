import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  api,
  type AdminCustomerItem,
  type CustomerDocumentItem,
  type QuotationLineItem,
  type QuotationPayload,
  type RfqInquiryItem,
} from "@/lib/api";
import { PdfPreviewModal } from "./PdfPreviewModal";

interface QuotationBuilderModalProps {
  customers: AdminCustomerItem[];
  initialCustomerId?: string | null | undefined;
  initialRfq?: RfqInquiryItem | null | undefined;
  revisionFromDoc?: CustomerDocumentItem | null | undefined;
  onClose: () => void;
  onSuccess: (result: {
    document: CustomerDocumentItem;
    rfqStatus?: string | null | undefined;
    emailSent: boolean;
    message: string;
  }) => void;
}

const CURRENCIES = ["USD", "EUR", "INR", "GBP", "AED", "SAR", "SGD"];
const UNITS = ["pcs", "nos", "mtr", "kg", "sets", "lengths", "tonnes"];
const QUOTE_RFQ_STATUSES = [
  "Quotation Sent",
  "Quotation Prepared",
  "Awaiting Customer Response",
  "Responded",
  "Resolved",
];

function emptyQuoteLine(): QuotationLineItem {
  return {
    description: "",
    materialGrade: "",
    enquiryQty: "",
    offeredQty: "",
    unit: "pcs",
    theoWeight: "",
    ratePerKg: "",
    ratePerUnit: "",
    manualTotal: "",
    remarks: "",
  };
}

function toNum(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function formatLineDescriptionFromRfq(item: NonNullable<RfqInquiryItem["items"]>[number]): string {
  const parts = [
    item.product || "",
    item.size ? `Size: ${item.size}` : "",
    item.rating ? `Class/Sch: ${item.rating}` : "",
    item.facing ? `Facing: ${item.facing}` : "",
    item.cutLength ? `Cut: ${item.cutLength}` : "",
    Array.isArray(item.processing) && item.processing.length > 0 ? item.processing.join(", ") : "",
  ].filter(Boolean);
  return parts.join(" · ") || "Piping Component";
}

function mapRfqItemsToQuotationLines(rfq: RfqInquiryItem): QuotationLineItem[] {
  if (!Array.isArray(rfq.items) || rfq.items.length === 0) {
    return [emptyQuoteLine()];
  }
  return rfq.items.map((item) => ({
    description: formatLineDescriptionFromRfq(item),
    materialGrade: item.material || "",
    enquiryQty: item.quantity ? String(item.quantity) : "",
    offeredQty: item.quantity ? String(item.quantity) : "",
    unit: item.unit || "pcs",
    theoWeight: "",
    ratePerKg: "",
    ratePerUnit: "",
    manualTotal: "",
    remarks: "",
  }));
}

function computeLineAmount(line: QuotationLineItem): number {
  if (line.manualTotal !== undefined && line.manualTotal !== null && String(line.manualTotal).trim() !== "") {
    return Math.round(toNum(line.manualTotal) * 100) / 100;
  }
  const rateUnit = toNum(line.ratePerUnit);
  const offQty = toNum(line.offeredQty);
  if (rateUnit > 0) {
    return Math.round(offQty * rateUnit * 100) / 100;
  }
  const rateKg = toNum(line.ratePerKg);
  const wt = toNum(line.theoWeight);
  if (rateKg > 0 && wt > 0) {
    return Math.round(wt * rateKg * 100) / 100;
  }
  return 0;
}

export function QuotationBuilderModal({
  customers,
  initialCustomerId,
  initialRfq,
  revisionFromDoc,
  onClose,
  onSuccess,
}: QuotationBuilderModalProps) {
  const defaultCustId =
    revisionFromDoc?.customer_id ||
    initialCustomerId ||
    customers.find(
      (c) =>
        initialRfq &&
        (c.email?.toLowerCase() === initialRfq.email?.toLowerCase()),
    )?.id ||
    "";

  const [customerId, setCustomerId] = useState(defaultCustId);
  const [customerRfqs, setCustomerRfqs] = useState<RfqInquiryItem[]>(initialRfq ? [initialRfq] : []);
  const [loadingRfqs, setLoadingRfqs] = useState(false);
  const [linkedRfqId, setLinkedRfqId] = useState<string>(
    revisionFromDoc?.rfq_id || initialRfq?.id || "",
  );

  const [quotationNumber, setQuotationNumber] = useState<string>(
    revisionFromDoc?.reference_number || "",
  );
  const [quotationDate, setQuotationDate] = useState<string>(
    new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
  );
  const [currency, setCurrency] = useState<string>(
    revisionFromDoc?.currency || revisionFromDoc?.quotation_payload?.currency || "USD",
  );
  const [customerCompany, setCustomerCompany] = useState<string>(
    revisionFromDoc?.quotation_payload?.customerCompany ||
      revisionFromDoc?.customer_company ||
      initialRfq?.company ||
      "",
  );
  const [customerAddress, setCustomerAddress] = useState<string>(
    revisionFromDoc?.quotation_payload?.customerAddress ||
      (initialRfq?.country ? `${initialRfq.delivery_port ? `${initialRfq.delivery_port}, ` : ""}${initialRfq.country}` : ""),
  );
  const [contactPerson, setContactPerson] = useState<string>(
    revisionFromDoc?.quotation_payload?.contactPerson ||
      revisionFromDoc?.customer_name ||
      initialRfq?.contact_name ||
      "",
  );
  const [customerEmail, setCustomerEmail] = useState<string>(
    revisionFromDoc?.quotation_payload?.customerEmail ||
      revisionFromDoc?.customer_email ||
      initialRfq?.email ||
      "",
  );
  const [customerPhone, setCustomerPhone] = useState<string>(
    revisionFromDoc?.quotation_payload?.customerPhone || initialRfq?.phone || "",
  );
  const [rfqReference, setRfqReference] = useState<string>(
    revisionFromDoc?.rfq_reference || initialRfq?.reference || "",
  );
  const [materialGrade, setMaterialGrade] = useState<string>(
    revisionFromDoc?.quotation_payload?.materialGrade ||
      (initialRfq?.items
        ?.map((i) => i.material)
        .filter(Boolean)
        .slice(0, 3)
        .join(", ") || ""),
  );

  const [items, setItems] = useState<QuotationLineItem[]>(() => {
    if (revisionFromDoc?.quotation_payload?.items?.length) {
      return revisionFromDoc.quotation_payload.items.map((it) => ({
        description: it.description || "",
        materialGrade: it.materialGrade || "",
        enquiryQty: it.enquiryQty || "",
        offeredQty: it.offeredQty ?? "",
        unit: it.unit || "pcs",
        theoWeight: it.theoWeight ?? "",
        ratePerKg: it.ratePerKg ?? "",
        ratePerUnit: it.ratePerUnit ?? "",
        manualTotal: it.manualTotal ?? "",
        remarks: it.remarks || "",
      }));
    }
    if (initialRfq) return mapRfqItemsToQuotationLines(initialRfq);
    return [emptyQuoteLine()];
  });

  const [freightAmount, setFreightAmount] = useState<string>(
    revisionFromDoc?.quotation_payload?.freightAmount !== undefined
      ? String(revisionFromDoc.quotation_payload.freightAmount)
      : "",
  );
  const [packingAmount, setPackingAmount] = useState<string>(
    revisionFromDoc?.quotation_payload?.packingAmount !== undefined
      ? String(revisionFromDoc.quotation_payload.packingAmount)
      : "",
  );
  const [otherCharges, setOtherCharges] = useState<string>(
    revisionFromDoc?.quotation_payload?.otherCharges !== undefined
      ? String(revisionFromDoc.quotation_payload.otherCharges)
      : "",
  );
  const [taxLabel, setTaxLabel] = useState<string>(
    revisionFromDoc?.quotation_payload?.taxLabel || "GST / IGST",
  );
  const [taxRatePercent, setTaxRatePercent] = useState<string>(
    revisionFromDoc?.quotation_payload?.taxRatePercent !== undefined
      ? String(revisionFromDoc.quotation_payload.taxRatePercent)
      : "",
  );
  const [taxNote, setTaxNote] = useState<string>(
    revisionFromDoc?.quotation_payload?.taxNote || "",
  );

  const [paymentTerms, setPaymentTerms] = useState<string>(
    revisionFromDoc?.quotation_payload?.paymentTerms || "",
  );
  const [deliveryTerms, setDeliveryTerms] = useState<string>(
    revisionFromDoc?.quotation_payload?.deliveryTerms ||
      (initialRfq
        ? [initialRfq.incoterm, initialRfq.delivery_port, initialRfq.target_lead_time]
            .filter(Boolean)
            .join(" · ")
        : ""),
  );
  const [freightTerms, setFreightTerms] = useState<string>(
    revisionFromDoc?.quotation_payload?.freightTerms || "",
  );
  const [validity, setValidity] = useState<string>(
    revisionFromDoc?.quotation_payload?.validity || "",
  );
  const [technicalNotes, setTechnicalNotes] = useState<string>(
    revisionFromDoc?.quotation_payload?.technicalNotes ||
      (initialRfq?.certification
        ? `Certification: ${initialRfq.certification}${initialRfq.testing?.length ? ` · Testing: ${initialRfq.testing.join(", ")}` : ""}`
        : ""),
  );
  const [signatoryName, setSignatoryName] = useState<string>(
    revisionFromDoc?.quotation_payload?.signatoryName || "Export & Technical Sales Desk",
  );
  const [signatoryTitle, setSignatoryTitle] = useState<string>(
    revisionFromDoc?.quotation_payload?.signatoryTitle || "Authorized Signatory",
  );
  const [adminMessage, setAdminMessage] = useState<string>(
    revisionFromDoc?.admin_message || "",
  );
  const [rfqStatus, setRfqStatus] = useState<string>("Quotation Sent");

  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<{ text: string; isWarn: boolean } | null>(null);

  useEffect(() => {
    if (!quotationNumber) {
      api.admin
        .getNextQuotationNumber()
        .then((res) => {
          if (res?.quotationNumber) setQuotationNumber(res.quotationNumber);
        })
        .catch(() => {});
    }
  }, [quotationNumber]);

  // When customer changes, load customer metadata & RFQs
  useEffect(() => {
    if (!customerId) {
      setCustomerRfqs([]);
      return;
    }
    const cust = customers.find((c) => c.id === customerId);
    if (cust && !initialRfq && !revisionFromDoc) {
      setCustomerCompany(cust.company || cust.full_name || "");
      setContactPerson(cust.full_name || "");
      setCustomerEmail(cust.email || "");
      setCustomerPhone(cust.phone || "");
    }

    setLoadingRfqs(true);
    api.admin
      .getCustomer(customerId)
      .then((res) => {
        const loadedRfqs = res.rfqs || [];
        setCustomerRfqs(loadedRfqs);
      })
      .catch(() => {
        setCustomerRfqs(initialRfq ? [initialRfq] : []);
      })
      .finally(() => setLoadingRfqs(false));
  }, [customerId]);

  const financials = useMemo(() => {
    const subtotal =
      Math.round(items.reduce((acc, item) => acc + computeLineAmount(item), 0) * 100) / 100;
    const freight = Math.round(toNum(freightAmount) * 100) / 100;
    const packing = Math.round(toNum(packingAmount) * 100) / 100;
    const other = Math.round(toNum(otherCharges) * 100) / 100;
    const taxPct = toNum(taxRatePercent);
    const preTax = Math.round((subtotal + freight + packing + other) * 100) / 100;
    const taxAmt = taxPct > 0 ? Math.round(preTax * (taxPct / 100) * 100) / 100 : 0;
    const grandTotal = Math.round((preTax + taxAmt) * 100) / 100;
    return { subtotal, freight, packing, other, taxPct, taxAmt, grandTotal };
  }, [items, freightAmount, packingAmount, otherCharges, taxRatePercent]);

  const handleLinkRfq = (rfqIdValue: string) => {
    setLinkedRfqId(rfqIdValue);
    if (!rfqIdValue) {
      setRfqReference("");
      return;
    }
    const found = customerRfqs.find((r) => r.id === rfqIdValue);
    if (found) {
      setRfqReference(found.reference);
      if (found.company) setCustomerCompany(found.company);
      if (found.contact_name) setContactPerson(found.contact_name);
      if (found.email) setCustomerEmail(found.email);
      if (found.phone) setCustomerPhone(found.phone);
      if (found.country || found.delivery_port) {
        setCustomerAddress([found.delivery_port, found.country].filter(Boolean).join(", "));
      }
      if (found.incoterm || found.delivery_port || found.target_lead_time) {
        setDeliveryTerms(
          [found.incoterm, found.delivery_port, found.target_lead_time].filter(Boolean).join(" · "),
        );
      }
      if (found.certification || found.testing?.length) {
        setTechnicalNotes(
          `Certification: ${found.certification || "EN 10204 3.1"}${
            found.testing?.length ? ` · Testing: ${found.testing.join(", ")}` : ""
          }`,
        );
      }
      const grades = (found.items || [])
        .map((i) => i.material)
        .filter(Boolean)
        .slice(0, 3)
        .join(", ");
      if (grades) setMaterialGrade(grades);
      setItems(mapRfqItemsToQuotationLines(found));
    }
  };

  const updateLine = (idx: number, patch: Partial<QuotationLineItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const buildPayload = (saveOnly = false): QuotationPayload => ({
    customerId,
    rfqId: linkedRfqId || null,
    rfqReference: rfqReference || null,
    quotationNumber: quotationNumber.trim(),
    quotationDate: quotationDate.trim(),
    currency,
    customerCompany: customerCompany.trim(),
    customerAddress: customerAddress.trim(),
    contactPerson: contactPerson.trim(),
    customerEmail: customerEmail.trim(),
    customerPhone: customerPhone.trim(),
    materialGrade: materialGrade.trim(),
    freightAmount: freightAmount.trim() === "" ? 0 : toNum(freightAmount),
    packingAmount: packingAmount.trim() === "" ? 0 : toNum(packingAmount),
    otherCharges: otherCharges.trim() === "" ? 0 : toNum(otherCharges),
    taxRatePercent: taxRatePercent.trim() === "" ? 0 : toNum(taxRatePercent),
    taxLabel: taxLabel.trim() || "Applicable Taxes / GST",
    taxNote: taxNote.trim(),
    paymentTerms: paymentTerms.trim(),
    deliveryTerms: deliveryTerms.trim(),
    freightTerms: freightTerms.trim(),
    validity: validity.trim(),
    technicalNotes: technicalNotes.trim(),
    signatoryName: signatoryName.trim(),
    signatoryTitle: signatoryTitle.trim(),
    adminMessage: adminMessage.trim(),
    rfqStatus: saveOnly ? "Quotation Prepared" : rfqStatus,
    saveOnly,
    items,
  });

  const validateForm = () => {
    if (!customerId) return "Please select a registered customer.";
    if (!quotationNumber.trim()) return "Quotation Number is required.";
    if (items.length === 0 || !items.some((it) => it.description.trim())) {
      return "Please enter at least one quotation line item with description.";
    }
    return null;
  };

  const handlePreview = async () => {
    setError(null);
    const vErr = validateForm();
    if (vErr) {
      setError(vErr);
      return;
    }
    setPreviewBusy(true);
    try {
      const blob = await api.admin.previewQuotationPdf(buildPayload(true));
      setPreviewBlob(blob);
    } catch (err: any) {
      setError(err?.message || "Failed to generate PDF preview.");
    } finally {
      setPreviewBusy(false);
    }
  };

  const handleSubmitQuotation = async (saveOnly: boolean) => {
    if (sending) return;
    setError(null);
    setResultMessage(null);
    const vErr = validateForm();
    if (vErr) {
      setError(vErr);
      return;
    }

    setSending(true);
    try {
      const res = await api.admin.sendQuotation(buildPayload(saveOnly));
      setResultMessage({
        text: res.message,
        isWarn: !saveOnly && !res.emailSent,
      });
      onSuccess({
        document: res.document,
        rfqStatus: res.rfqStatus ?? null,
        emailSent: res.emailSent,
        message: res.message,
      });
    } catch (err: any) {
      setError(err?.message || "Failed to generate and send quotation.");
    } finally {
      setSending(false);
    }
  };

  const selectedCustomer = customers.find((c) => c.id === customerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-md border border-border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border bg-card px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                {revisionFromDoc
                  ? `Create Quotation Revision (v${(revisionFromDoc.version || 1) + 1})`
                  : "Commercial Quotation Builder"}
              </h2>
              {rfqReference ? (
                <span className="rounded border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                  RFQ: {rfqReference}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Generate navy-blue Trishul Commercial Quotation PDF, preview before dispatch, save to customer portal &amp; email PDF attachment.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Builder Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error ? (
            <div className="flex items-center gap-2 rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {resultMessage ? (
            <div
              className={`flex items-center justify-between gap-3 rounded border p-3 text-xs ${
                resultMessage.isWarn
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {resultMessage.isWarn ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{resultMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded bg-background px-3 py-1 text-xs font-semibold text-foreground border border-border hover:border-primary"
              >
                Done &amp; Close
              </button>
            </div>
          ) : null}

          {/* 1. Recipient Customer & Optional Linked RFQ */}
          <div className="grid gap-4 md:grid-cols-2 rounded-md border border-border bg-muted/20 p-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                Recipient Customer *
              </label>
              <select
                value={customerId}
                disabled={Boolean(revisionFromDoc)}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary disabled:opacity-60"
              >
                <option value="">— Select Registered Customer —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} {c.company ? `(${c.company})` : ""} — {c.email}
                  </option>
                ))}
              </select>
              {selectedCustomer ? (
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  Customer ID: {selectedCustomer.id} · Account: {selectedCustomer.email}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                Link &amp; Prefill from Customer RFQ (Optional)
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={linkedRfqId}
                  disabled={!customerId || loadingRfqs || Boolean(revisionFromDoc)}
                  onChange={(e) => handleLinkRfq(e.target.value)}
                  className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary disabled:opacity-60"
                >
                  <option value="">
                    {loadingRfqs
                      ? "Loading customer RFQs..."
                      : "Standalone Quotation (No linked RFQ)"}
                  </option>
                  {customerRfqs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.reference} — {r.items?.[0]?.product || "Enquiry"} ({r.status})
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Selecting an RFQ imports its customer specs &amp; line items without modifying the customer&apos;s original query.
              </p>
            </div>
          </div>

          {/* 2. Quotation Header & Customer Contact Details */}
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Quotation Number *
              </label>
              <input
                type="text"
                value={quotationNumber}
                onChange={(e) => setQuotationNumber(e.target.value)}
                placeholder="e.g. TMA-QTN-2026-0001"
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs font-mono text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Quotation Date *
              </label>
              <input
                type="text"
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Currency *
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                RFQ Reference #
              </label>
              <input
                type="text"
                value={rfqReference}
                onChange={(e) => setRfqReference(e.target.value)}
                placeholder="Optional RFQ ref"
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs font-mono text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Customer / Company Name
              </label>
              <input
                type="text"
                value={customerCompany}
                onChange={(e) => setCustomerCompany(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Kind Attention (Contact Person)
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Customer Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Customer Phone
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Customer Address / Destination
              </label>
              <input
                type="text"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="Enter customer billing/shipping address if available"
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Primary Material Grade
              </label>
              <input
                type="text"
                value={materialGrade}
                onChange={(e) => setMaterialGrade(e.target.value)}
                placeholder="e.g. Duplex 2205 / Inconel 625"
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Quotation Validity
              </label>
              <input
                type="text"
                value={validity}
                onChange={(e) => setValidity(e.target.value)}
                placeholder="e.g. 15 Days (leave blank if pending)"
                className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* 3. Item-Wise Editable Quotation Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground font-mono">
                  Item-Wise Commercial Table ({items.length})
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Amount calculates from <span className="font-mono">Offered Qty × Rate/Unit</span> (or <span className="font-mono">Theo. Wt × Rate/kg</span> if Rate/Unit is blank). Leave prices empty if pending.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, emptyQuoteLine()])}
                className="inline-flex items-center gap-1 rounded-sm border border-primary/50 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line Item
              </button>
            </div>

            <div className="overflow-x-auto rounded-md border border-border bg-background/50">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/50 font-mono text-[10px] uppercase text-muted-foreground">
                    <th className="p-2 text-center w-8">#</th>
                    <th className="p-2 min-w-[200px]">Item Description / Size &amp; Spec *</th>
                    <th className="p-2 min-w-[120px]">Material Grade</th>
                    <th className="p-2 w-20">Enq. Qty</th>
                    <th className="p-2 w-20">Off. Qty</th>
                    <th className="p-2 w-20">Unit</th>
                    <th className="p-2 w-24">Theo. Wt (kg)</th>
                    <th className="p-2 w-24">Rate/kg</th>
                    <th className="p-2 w-24">Rate/Unit</th>
                    <th className="p-2 w-28 text-right">Amount ({currency})</th>
                    <th className="p-2 min-w-[120px]">Remarks</th>
                    <th className="p-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((line, idx) => {
                    const computedAmt = computeLineAmount(line);
                    return (
                      <tr key={idx} className="hover:bg-muted/10 align-top">
                        <td className="p-2 text-center font-mono text-muted-foreground pt-3">
                          {idx + 1}
                        </td>
                        <td className="p-1.5">
                          <textarea
                            rows={2}
                            value={line.description}
                            onChange={(e) => updateLine(idx, { description: e.target.value })}
                            placeholder="Product, size, class/schedule, standard..."
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-primary resize-y"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={line.materialGrade || ""}
                            onChange={(e) => updateLine(idx, { materialGrade: e.target.value })}
                            placeholder="Grade"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={line.enquiryQty || ""}
                            onChange={(e) => updateLine(idx, { enquiryQty: e.target.value })}
                            placeholder="0"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-right font-mono text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={line.offeredQty}
                            onChange={(e) => updateLine(idx, { offeredQty: e.target.value })}
                            placeholder="0"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-right font-mono text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5">
                          <select
                            value={line.unit}
                            onChange={(e) => updateLine(idx, { unit: e.target.value })}
                            className="w-full rounded border border-border bg-card px-1.5 py-1 text-xs text-foreground outline-none focus:border-primary"
                          >
                            {UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={line.theoWeight ?? ""}
                            onChange={(e) => updateLine(idx, { theoWeight: e.target.value })}
                            placeholder="Optional"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-right font-mono text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={line.ratePerKg ?? ""}
                            onChange={(e) => updateLine(idx, { ratePerKg: e.target.value })}
                            placeholder="0.00"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-right font-mono text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={line.ratePerUnit ?? ""}
                            onChange={(e) => updateLine(idx, { ratePerUnit: e.target.value })}
                            placeholder="0.00"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-right font-mono text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5 text-right font-mono">
                          <div className="pt-1 font-bold text-primary">
                            {computedAmt.toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={line.remarks || ""}
                            onChange={(e) => updateLine(idx, { remarks: e.target.value })}
                            placeholder="Notes / cert"
                            className="w-full rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-primary"
                          />
                        </td>
                        <td className="p-1.5 text-center pt-2">
                          <button
                            type="button"
                            disabled={items.length === 1}
                            onClick={() =>
                              setItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="rounded p-1 text-muted-foreground hover:text-red-400 disabled:opacity-30"
                            title="Remove line item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Commercial Charges, Taxes & Live Totals */}
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {/* Terms & Notes */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Payment Terms
                </label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  placeholder="e.g. 30% Advance, 70% before dispatch"
                  className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Delivery Schedule &amp; Incoterm
                </label>
                <input
                  type="text"
                  value={deliveryTerms}
                  onChange={(e) => setDeliveryTerms(e.target.value)}
                  placeholder="e.g. FOB Nhava Sheva · 4–6 Weeks"
                  className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Freight &amp; Dispatch Scope
                </label>
                <input
                  type="text"
                  value={freightTerms}
                  onChange={(e) => setFreightTerms(e.target.value)}
                  placeholder="e.g. At actuals / Included / Sea Freight"
                  className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Taxes &amp; Duties Note
                </label>
                <input
                  type="text"
                  value={taxNote}
                  onChange={(e) => setTaxNote(e.target.value)}
                  placeholder="e.g. GST 18% extra or Export LUT zero-rated"
                  className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Technical &amp; Commercial Notes (Printed on Quotation PDF)
                </label>
                <textarea
                  rows={2}
                  value={technicalNotes}
                  onChange={(e) => setTechnicalNotes(e.target.value)}
                  placeholder="EN 10204 3.1 MTC, NACE MR0175, TPI witness scope, packing standards..."
                  className="w-full rounded-sm border border-border bg-background p-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Authorized Signatory Name
                </label>
                <input
                  type="text"
                  value={signatoryName}
                  onChange={(e) => setSignatoryName(e.target.value)}
                  className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Signatory Title
                </label>
                <input
                  type="text"
                  value={signatoryTitle}
                  onChange={(e) => setSignatoryTitle(e.target.value)}
                  className="w-full rounded-sm border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Summary Calculation Panel */}
            <div className="rounded-md border border-border bg-muted/20 p-4 space-y-3">
              <h4 className="font-mono text-xs font-bold uppercase text-foreground">
                Commercial Totals &amp; Charges
              </h4>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-muted-foreground mb-1">
                    Freight ({currency})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={freightAmount}
                    onChange={(e) => setFreightAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-xs font-mono text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-muted-foreground mb-1">
                    Packing ({currency})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={packingAmount}
                    onChange={(e) => setPackingAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-xs font-mono text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-muted-foreground mb-1">
                    Testing / Other ({currency})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={otherCharges}
                    onChange={(e) => setOtherCharges(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-xs font-mono text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-muted-foreground mb-1">
                      Tax Label
                    </label>
                    <input
                      type="text"
                      value={taxLabel}
                      onChange={(e) => setTaxLabel(e.target.value)}
                      className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-muted-foreground mb-1">
                      Tax %
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={taxRatePercent}
                      onChange={(e) => setTaxRatePercent(e.target.value)}
                      placeholder="0"
                      className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs font-mono text-foreground outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Items Sub-Total</span>
                  <span className="font-mono text-foreground">
                    {currency} {financials.subtotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                {financials.freight + financials.packing + financials.other > 0 ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Freight / Packing / Other</span>
                    <span className="font-mono text-foreground">
                      {currency}{" "}
                      {(financials.freight + financials.packing + financials.other).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                ) : null}
                {financials.taxAmt > 0 ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      {taxLabel || "Tax"} ({financials.taxPct}%)
                    </span>
                    <span className="font-mono text-foreground">
                      {currency} {financials.taxAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-border pt-2 text-sm font-bold text-primary">
                  <span>GRAND TOTAL</span>
                  <span className="font-mono">
                    {currency} {financials.grandTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Customer Email Message & Linked RFQ Status */}
          <div className="grid gap-4 md:grid-cols-[2fr_1fr] rounded-md border border-border bg-muted/10 p-4">
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                Customer-Facing Cover Message (Included in Email &amp; Customer Dashboard)
              </label>
              <textarea
                rows={2}
                value={adminMessage}
                onChange={(e) => setAdminMessage(e.target.value)}
                placeholder="Please find attached our formal Commercial Quotation for your review..."
                className="w-full rounded-sm border border-border bg-background p-2 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>

            {linkedRfqId ? (
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Update Linked RFQ Status On Send
                </label>
                <select
                  value={rfqStatus}
                  onChange={(e) => setRfqStatus(e.target.value)}
                  className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground outline-none focus:border-primary"
                >
                  {QUOTE_RFQ_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={previewBusy || sending}
              onClick={handlePreview}
              className="inline-flex items-center gap-1.5 rounded-sm border border-primary/50 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary hover:bg-primary/20 disabled:opacity-50"
            >
              {previewBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              Preview PDF
            </button>

            <button
              type="button"
              disabled={sending || previewBusy}
              onClick={() => handleSubmitQuotation(true)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save Draft Only
            </button>

            <button
              type="button"
              disabled={sending || previewBusy}
              onClick={() => handleSubmitQuotation(false)}
              className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow hover:opacity-90 disabled:opacity-50"
            >
              {sending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating &amp; Sending…
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send Quotation PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <PdfPreviewModal
        blob={previewBlob}
        fileName={`${quotationNumber || "Trishul-Quotation"}-Preview.pdf`}
        title={`Commercial Quotation Preview — ${quotationNumber || "Draft"}`}
        onClose={() => setPreviewBlob(null)}
      />
    </div>
  );
}
