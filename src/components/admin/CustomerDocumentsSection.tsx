import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  Mail,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  api,
  type AdminCustomerItem,
  type CustomerDocumentItem,
  type RfqInquiryItem,
} from "@/lib/api";
import { PdfPreviewModal, triggerBlobDownload } from "@/components/admin/PdfPreviewModal";

const DOCUMENT_TYPE_OPTIONS = [
  "Commercial Quotation PDF",
  "Technical Specification PDF",
  "Product Catalogue PDF",
  "Company Profile PDF",
  "Material Test Certificate (MTC)",
  "Inspection Certificate",
  "Technical Documents",
  "Other",
] as const;

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

type DocSubTab = "send-pdf" | "create-quotation" | "history";

interface CustomerDocumentsSectionProps {
  customers: AdminCustomerItem[];
  rfqs: RfqInquiryItem[];
  documents: CustomerDocumentItem[];
  loadingDocuments: boolean;
  deletingDocId?: string | null | undefined;
  onRefreshDocuments: () => Promise<void> | void;
  onRequestDeleteDocument?: (target: {
    id: string;
    label: string;
    docKind?: string | undefined;
    customerLabel?: string | undefined;
    onAfterDelete?: (() => void) | undefined;
  }) => void;
  onOpenQuotationBuilder: (options: {
    customerId?: string | null;
    rfq?: RfqInquiryItem | null;
    revisionFromDoc?: CustomerDocumentItem | null;
  }) => void;
}

function formatBytes(bytes?: number | null): string {
  const n = Number(bytes || 0);
  if (n <= 0) return "0 KB";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatIstDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";
}

async function readAndValidatePdfFile(file: File): Promise<{ base64: string; blob: Blob }> {
  const nameLower = (file.name || "").toLowerCase();
  if (!nameLower.endsWith(".pdf")) {
    throw new Error("Only PDF (.pdf) documents are permitted.");
  }
  if (file.type && file.type !== "application/pdf" && file.type !== "application/x-pdf" && file.type !== "application/octet-stream") {
    throw new Error(`Unsupported MIME type "${file.type}". Please select a valid PDF file.`);
  }
  if (file.size <= 5) {
    throw new Error("The selected PDF file appears empty or corrupted.");
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(`PDF exceeds the 20 MB maximum limit (${formatBytes(file.size)}).`);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const header = String.fromCharCode(bytes[0] || 0, bytes[1] || 0, bytes[2] || 0, bytes[3] || 0, bytes[4] || 0);
  if (header !== "%PDF-") {
    throw new Error("Invalid PDF signature: file header does not start with %PDF-.");
  }

  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return {
    base64: btoa(binary),
    blob: new Blob([buffer], { type: "application/pdf" }),
  };
}

function getEmailStatusBadge(doc: CustomerDocumentItem) {
  const status = (doc.email_status || "skipped").toLowerCase();
  if (status === "sent") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Email Sent
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
        <AlertCircle className="h-3 w-3" />
        Email Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      Not Emailed
    </span>
  );
}

export function CustomerDocumentsSection({
  customers,
  rfqs,
  documents,
  loadingDocuments,
  deletingDocId = null,
  onRefreshDocuments,
  onRequestDeleteDocument,
  onOpenQuotationBuilder,
}: CustomerDocumentsSectionProps) {
  const [subTab, setSubTab] = useState<DocSubTab>("send-pdf");

  // Customer selection (explicit only, never auto-select all)
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);

  // Customer-specific RFQs loaded when a single customer is selected
  const [customerRfqs, setCustomerRfqs] = useState<RfqInquiryItem[]>([]);
  const [loadingCustomerRfqs, setLoadingCustomerRfqs] = useState(false);

  // Send PDF form state
  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState<string>("Commercial Quotation PDF");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [linkedRfqId, setLinkedRfqId] = useState<string>("");
  const [adminMessage, setAdminMessage] = useState("");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileBase64, setSelectedFileBase64] = useState<string>("");
  const [selectedFileBlob, setSelectedFileBlob] = useState<Blob | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Send workflow state
  const [sendingDoc, setSendingDoc] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendResult, setSendResult] = useState<{
    message: string;
    results: Array<{
      documentId: string;
      customerId: string;
      customerEmail: string;
      customerName?: string;
      storedOk: boolean;
      emailStatus: string;
      emailError?: string | null;
    }>;
  } | null>(null);

  // Quotation tab RFQ selection
  const [selectedQuotationCustomerId, setSelectedQuotationCustomerId] = useState<string>("");
  const [selectedQuotationRfqId, setSelectedQuotationRfqId] = useState<string>("");
  const [quotationCustomerRfqs, setQuotationCustomerRfqs] = useState<RfqInquiryItem[]>([]);
  const [loadingQuoteRfqs, setLoadingQuoteRfqs] = useState(false);

  // History filters & actions
  const [historySearch, setHistorySearch] = useState("");
  const [historyKindFilter, setHistoryKindFilter] = useState<"all" | "quotation" | "document">("all");
  const [historyEmailFilter, setHistoryEmailFilter] = useState<"all" | "sent" | "failed" | "skipped">("all");
  const [historyCustomerFilter, setHistoryCustomerFilter] = useState<string>("all");
  const [retryingDocId, setRetryingDocId] = useState<string | null>(null);
  const [historyBanner, setHistoryBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Attachment & PDF preview state
  const [loadingDocActionId, setLoadingDocActionId] = useState<string | null>(null);
  const [loadingRfqAttKey, setLoadingRfqAttKey] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{ blob: Blob; fileName: string; title?: string } | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    const activeCustomers = customers.filter((c) => (c.role || "customer") === "customer");
    if (!q) return activeCustomers;
    return activeCustomers.filter((c) => {
      return (
        (c.full_name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.id || "").toLowerCase().includes(q)
      );
    });
  }, [customers, customerSearch]);

  const singleSelectedCustomerId = selectedCustomerIds.length === 1 ? selectedCustomerIds[0] : null;
  const singleSelectedCustomer = useMemo(
    () => customers.find((c) => c.id === singleSelectedCustomerId) || null,
    [customers, singleSelectedCustomerId]
  );

  // Load RFQs whenever exactly 1 customer is selected in Send PDF tab
  useEffect(() => {
    let cancelled = false;
    if (!singleSelectedCustomerId) {
      setCustomerRfqs([]);
      setLinkedRfqId("");
      return;
    }

    const controller = new AbortController();
    setLoadingCustomerRfqs(true);
    api.admin
      .getCustomer(singleSelectedCustomerId, { signal: controller.signal })
      .then((res) => {
        if (!cancelled) {
          setCustomerRfqs(res.rfqs || []);
        }
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        const emailLower = (singleSelectedCustomer?.email || "").toLowerCase();
        setCustomerRfqs(
          rfqs.filter((r) => (r.email || "").toLowerCase() === emailLower)
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingCustomerRfqs(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [singleSelectedCustomerId, singleSelectedCustomer?.email, rfqs]);

  // Sync single customer selection into Quotation tab convenience default
  useEffect(() => {
    if (singleSelectedCustomerId && !selectedQuotationCustomerId) {
      setSelectedQuotationCustomerId(singleSelectedCustomerId);
    }
  }, [singleSelectedCustomerId, selectedQuotationCustomerId]);

  // Load RFQs for Quotation tab customer selector
  useEffect(() => {
    let cancelled = false;
    if (!selectedQuotationCustomerId) {
      setQuotationCustomerRfqs([]);
      setSelectedQuotationRfqId("");
      return;
    }

    const controller = new AbortController();
    setLoadingQuoteRfqs(true);
    api.admin
      .getCustomer(selectedQuotationCustomerId, { signal: controller.signal })
      .then((res) => {
        if (!cancelled) {
          const list = res.rfqs || [];
          setQuotationCustomerRfqs(list);
          const firstId = list[0]?.id;
          if (firstId && !list.some((r) => r.id === selectedQuotationRfqId)) {
            setSelectedQuotationRfqId(firstId);
          } else if (list.length === 0) {
            setSelectedQuotationRfqId("");
          }
        }
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setQuotationCustomerRfqs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingQuoteRfqs(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedQuotationCustomerId]);

  const selectedLinkedRfq = useMemo(
    () => customerRfqs.find((r) => r.id === linkedRfqId) || null,
    [customerRfqs, linkedRfqId]
  );

  const selectedQuotationRfq = useMemo(
    () => quotationCustomerRfqs.find((r) => r.id === selectedQuotationRfqId) || null,
    [quotationCustomerRfqs, selectedQuotationRfqId]
  );

  const filteredDocuments = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return documents.filter((doc) => {
      if (historyKindFilter !== "all" && doc.doc_kind !== historyKindFilter) return false;
      if (historyEmailFilter !== "all" && (doc.email_status || "skipped") !== historyEmailFilter) return false;
      if (historyCustomerFilter !== "all" && doc.customer_id !== historyCustomerFilter) return false;
      if (!q) return true;
      return (
        (doc.title || "").toLowerCase().includes(q) ||
        (doc.reference_number || "").toLowerCase().includes(q) ||
        (doc.document_type || "").toLowerCase().includes(q) ||
        (doc.file_name || "").toLowerCase().includes(q) ||
        (doc.rfq_reference || "").toLowerCase().includes(q) ||
        (doc.customer_name || "").toLowerCase().includes(q) ||
        (doc.customer_company || "").toLowerCase().includes(q) ||
        (doc.customer_email || "").toLowerCase().includes(q) ||
        (doc.customer_id || "").toLowerCase().includes(q)
      );
    });
  }, [documents, historySearch, historyKindFilter, historyEmailFilter, historyCustomerFilter]);

  function toggleCustomerSelection(id: string) {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleFileChange(file: File | null) {
    setFileError(null);
    setSelectedFile(null);
    setSelectedFileBase64("");
    setSelectedFileBlob(null);
    if (!file) return;

    try {
      const parsed = await readAndValidatePdfFile(file);
      setSelectedFile(file);
      setSelectedFileBase64(parsed.base64);
      setSelectedFileBlob(parsed.blob);
      if (!docTitle.trim()) {
        setDocTitle(file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim());
      }
    } catch (err: any) {
      setFileError(err?.message || "Invalid PDF file.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSendPdfDocument(e: React.FormEvent) {
    e.preventDefault();
    setSendError(null);
    setSendResult(null);

    if (selectedCustomerIds.length === 0) {
      setSendError("Please select at least one recipient customer from the customer list.");
      return;
    }
    if (!docTitle.trim()) {
      setSendError("Please enter a Document Title.");
      return;
    }
    if (!selectedFile || !selectedFileBase64) {
      setSendError("Please attach a valid PDF file (.pdf, max 20 MB).");
      return;
    }

    setSendingDoc(true);
    try {
      const res = await api.admin.sendDocument({
        customerIds: selectedCustomerIds,
        title: docTitle.trim(),
        documentType: docType,
        ...(referenceNumber.trim() ? { referenceNumber: referenceNumber.trim() } : {}),
        ...(singleSelectedCustomerId && linkedRfqId ? { rfqId: linkedRfqId } : {}),
        ...(adminMessage.trim() ? { adminMessage: adminMessage.trim() } : {}),
        fileName: selectedFile.name,
        mimeType: "application/pdf",
        fileDataBase64: selectedFileBase64,
        notifyEmail,
      });

      setSendResult({
        message: res.message,
        results: res.results,
      });

      // Reset file and form title after successful storage while keeping result summary visible
      setDocTitle("");
      setReferenceNumber("");
      setAdminMessage("");
      setLinkedRfqId("");
      setSelectedFile(null);
      setSelectedFileBase64("");
      setSelectedFileBlob(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      await onRefreshDocuments();
    } catch (err: any) {
      setSendError(err?.message || "Failed to send document.");
    } finally {
      setSendingDoc(false);
    }
  }

  async function handleDownloadRfqAttachment(rfqId: string, index: number, fileName: string, preview = false) {
    const key = `${rfqId}:${index}`;
    setLoadingRfqAttKey(key);
    try {
      const blob = await api.admin.getRfqAttachmentBlob(rfqId, index, preview);
      if (preview && fileName.toLowerCase().endsWith(".pdf")) {
        setPreviewState({ blob, fileName, title: `RFQ Attachment — ${fileName}` });
      } else {
        triggerBlobDownload(blob, fileName);
      }
    } catch (err: any) {
      setHistoryBanner({
        type: "error",
        text: err?.message || `Unable to download attachment ${fileName}.`,
      });
    } finally {
      setLoadingRfqAttKey(null);
    }
  }

  async function handleDocumentBlobAction(doc: CustomerDocumentItem, preview: boolean) {
    setLoadingDocActionId(`${doc.id}:${preview ? "p" : "d"}`);
    try {
      const blob = await api.admin.getDocumentBlob(doc.id, preview);
      if (preview) {
        setPreviewState({
          blob,
          fileName: doc.file_name,
          title: `${doc.title}${doc.doc_kind === "quotation" ? ` (v${doc.version})` : ""}`,
        });
      } else {
        triggerBlobDownload(blob, doc.file_name);
      }
    } catch (err: any) {
      setHistoryBanner({
        type: "error",
        text: err?.message || "Failed to load document PDF.",
      });
    } finally {
      setLoadingDocActionId(null);
    }
  }

  async function handleRetryDocumentEmail(documentId: string) {
    setRetryingDocId(documentId);
    setHistoryBanner(null);
    try {
      const res = await api.admin.retryDocumentEmail(documentId);
      if (res.emailSent) {
        setHistoryBanner({
          type: "success",
          text: res.message || "Email delivered successfully on retry.",
        });
      } else {
        setHistoryBanner({
          type: "error",
          text: res.error || res.message || "Email retry failed. Verify SMTP/Resend settings.",
        });
      }
      await onRefreshDocuments();
      if (sendResult) {
        setSendResult((prev) =>
          prev
            ? {
                ...prev,
                results: prev.results.map((r) =>
                  r.documentId === documentId
                    ? {
                        ...r,
                        emailStatus: res.emailStatus,
                        emailError: res.error || null,
                      }
                    : r
                ),
              }
            : null
        );
      }
    } catch (err: any) {
      setHistoryBanner({
        type: "error",
        text: err?.message || "Email retry request failed.",
      });
    } finally {
      await onRefreshDocuments();
      setRetryingDocId(null);
    }
  }

  const failedEmailCount = useMemo(
    () => documents.filter((d) => d.email_status === "failed").length,
    [documents]
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              Customer Documents & Quotations
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload private customer PDFs, inspect customer RFQ attachments, prepare Trishul Commercial Quotations with live preview, and track isolated portal & email delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("send-pdf")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-semibold transition-colors ${
              subTab === "send-pdf"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload & Send PDF
          </button>
          <button
            type="button"
            onClick={() => setSubTab("create-quotation")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-semibold transition-colors ${
              subTab === "create-quotation"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Create Quotation
          </button>
          <button
            type="button"
            onClick={() => setSubTab("history")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-semibold transition-colors ${
              subTab === "history"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Sent History ({documents.length})
            {failedEmailCount > 0 ? (
              <span className="ml-1 rounded bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
                {failedEmailCount} Failed
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {historyBanner ? (
        <div
          className={`flex items-start justify-between gap-3 rounded-sm border p-3.5 text-xs ${
            historyBanner.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          <div className="flex items-start gap-2">
            {historyBanner.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{historyBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setHistoryBanner(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* SUB-TAB 1: UPLOAD & SEND PDF DOCUMENT                            */}
      {/* ================================================================ */}
      {subTab === "send-pdf" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Panel: Explicit Customer Selector */}
          <div className="rounded-sm border border-border bg-card p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">1. Select Recipients</h3>
              </div>
              <span className="rounded-sm bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {selectedCustomerIds.length} Selected
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Search and select one or multiple customers. Each selected customer receives a private isolated document record and separate email without seeing other recipients.
            </p>

            {/* Search & Quick Selection Controls */}
            <div className="mt-3 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search name, email, company, customer ID..."
                  className="w-full rounded-sm border border-border bg-background py-2 pl-8 pr-3 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">
                  Showing {filteredCustomers.length} customer(s)
                </span>
                <div className="flex items-center gap-2">
                  {selectedCustomerIds.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setSelectedCustomerIds([])}
                      className="font-medium text-muted-foreground hover:text-foreground"
                    >
                      Clear selection
                    </button>
                  ) : null}
                  {filteredCustomers.length > 0 && filteredCustomers.length <= 25 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCustomerIds(
                          Array.from(new Set([...selectedCustomerIds, ...filteredCustomers.map((c) => c.id)]))
                        )
                      }
                      className="font-medium text-primary hover:underline"
                    >
                      Select filtered
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Customer List Checkboxes */}
            <div className="mt-3 max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
              {filteredCustomers.length === 0 ? (
                <div className="rounded-sm border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No registered customers match your search.
                </div>
              ) : (
                filteredCustomers.map((customer) => {
                  const isChecked = selectedCustomerIds.includes(customer.id);
                  return (
                    <label
                      key={customer.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-sm border p-2.5 transition-colors ${
                        isChecked
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCustomerSelection(customer.id)}
                        className="mt-1 h-3.5 w-3.5 accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {customer.full_name || "Unnamed Customer"}
                          </span>
                          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {customer.rfq_count || 0} RFQs
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {customer.company ? `${customer.company} • ` : ""}
                          {customer.email}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/80">
                          ID: {customer.id}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>

            {/* Single-Customer RFQs & Original Attachments */}
            {singleSelectedCustomer ? (
              <div className="mt-4 rounded-sm border border-border bg-muted/20 p-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground">
                    Customer RFQs & Uploaded Files
                  </h4>
                  {loadingCustomerRfqs ? <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> : null}
                </div>
                {customerRfqs.length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    No RFQ records linked to this customer yet.
                  </p>
                ) : (
                  <div className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                    {customerRfqs.map((r) => (
                      <div key={r.id} className="rounded-sm border border-border bg-card p-2 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-foreground">{r.reference}</span>
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                            {r.status}
                          </span>
                        </div>
                        <div className="mt-0.5 text-muted-foreground">
                          {r.items?.length || 0} line item(s) • {r.project_name || "Standard Inquiry"}
                        </div>
                        {r.attachments && r.attachments.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {r.attachments.map((att, idx) => (
                              <button
                                key={`${r.id}-att-${idx}`}
                                type="button"
                                disabled={!att.hasData || loadingRfqAttKey === `${r.id}:${idx}`}
                                onClick={() => handleDownloadRfqAttachment(r.id, idx, att.name, true)}
                                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-foreground hover:border-primary hover:text-primary disabled:opacity-50"
                              >
                                <Paperclip className="h-2.5 w-2.5" />
                                <span className="max-w-[140px] truncate">{att.name}</span>
                                <Download className="h-2.5 w-2.5" />
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Right Panel: Upload PDF Form */}
          <div className="rounded-sm border border-border bg-card p-5 lg:col-span-7">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                2. Prepare & Dispatch Private PDF Document
              </h3>
            </div>

            <form onSubmit={handleSendPdfDocument} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    Document Title <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="e.g., ASTM A182 F316L Flanges Catalogue"
                    className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    Document Type <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    Reference Number <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g., TMA-DOC-2026-014"
                    className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    Link to Customer RFQ <span className="text-muted-foreground font-normal">(single customer only)</span>
                  </label>
                  <select
                    disabled={!singleSelectedCustomerId || customerRfqs.length === 0}
                    value={linkedRfqId}
                    onChange={(e) => setLinkedRfqId(e.target.value)}
                    className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary disabled:opacity-60"
                  >
                    <option value="">
                      {!singleSelectedCustomerId
                        ? "Select exactly 1 customer to link an RFQ"
                        : customerRfqs.length === 0
                        ? "No RFQs found for customer"
                        : "Standalone Document (No RFQ Link)"}
                    </option>
                    {customerRfqs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.reference} ({r.status}) — {r.project_name || `${r.items?.length || 0} items`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Linked RFQ preview box */}
              {selectedLinkedRfq ? (
                <div className="rounded-sm border border-primary/20 bg-primary/5 p-3 text-xs">
                  <div className="font-semibold text-foreground">
                    Linked RFQ: {selectedLinkedRfq.reference} ({selectedLinkedRfq.items?.length || 0} line item(s))
                  </div>
                  {selectedLinkedRfq.attachments && selectedLinkedRfq.attachments.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-muted-foreground">Customer Files:</span>
                      {selectedLinkedRfq.attachments.map((att, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleDownloadRfqAttachment(selectedLinkedRfq.id, idx, att.name, true)}
                          className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 text-[11px] hover:border-primary"
                        >
                          <Download className="h-3 w-3 text-primary" />
                          {att.name}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Message to Customer <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={adminMessage}
                  onChange={(e) => setAdminMessage(e.target.value)}
                  placeholder="Enter delivery note, technical remarks, or instructions shown in email and customer portal..."
                  className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              {/* PDF Drop/Upload Control */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Upload PDF File (.pdf only, max 20 MB) <span className="text-destructive">*</span>
                </label>
                <div className="flex flex-col gap-3 rounded-sm border border-dashed border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-sm file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground hover:file:bg-primary/90"
                    />
                    {selectedFile ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                        <FileCheck2 className="h-3.5 w-3.5" />
                        <span className="font-medium">{selectedFile.name}</span>
                        <span className="text-muted-foreground">({formatBytes(selectedFile.size)}) — Verified %PDF- header</span>
                      </div>
                    ) : null}
                    {fileError ? (
                      <div className="flex items-center gap-1.5 text-xs text-destructive">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>{fileError}</span>
                      </div>
                    ) : null}
                  </div>

                  {selectedFileBlob && selectedFile ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewState({
                          blob: selectedFileBlob,
                          fileName: selectedFile.name,
                          title: `Upload Preview — ${docTitle || selectedFile.name}`,
                        })
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                    >
                      <Eye className="h-3.5 w-3.5 text-primary" />
                      Preview PDF
                    </button>
                  ) : null}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.checked)}
                  className="h-3.5 w-3.5 accent-primary"
                />
                <span>
                  Also send email notification with the PDF attached individually to each selected customer
                </span>
              </label>

              {sendError ? (
                <div className="flex items-start gap-2 rounded-sm border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{sendError}</span>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-[11px] text-muted-foreground">
                  Stored securely in private storage & Customer Portal (`My Documents & Quotations`).
                </span>
                <button
                  type="submit"
                  disabled={sendingDoc || selectedCustomerIds.length === 0 || !selectedFileBase64}
                  className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {sendingDoc ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Send PDF to {selectedCustomerIds.length || 0} Customer{selectedCustomerIds.length === 1 ? "" : "s"}
                </button>
              </div>
            </form>

            {/* Per-Recipient Send Result Matrix */}
            {sendResult ? (
              <div className="mt-5 rounded-sm border border-border bg-background p-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground">{sendResult.message}</h4>
                  <button
                    type="button"
                    onClick={() => setSubTab("history")}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    View Full History →
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {sendResult.results.map((r) => (
                    <div
                      key={r.documentId}
                      className="flex flex-col gap-2 rounded-sm border border-border bg-card p-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="font-semibold text-foreground">
                          {r.customerName || r.customerEmail}{" "}
                          <span className="font-normal text-muted-foreground">({r.customerEmail})</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          Portal Storage: {r.storedOk ? "Saved" : "Failed"} • Email:{" "}
                          <span
                            className={
                              r.emailStatus === "sent"
                                ? "font-semibold text-emerald-600 dark:text-emerald-400"
                                : r.emailStatus === "failed"
                                ? "font-semibold text-destructive"
                                : "font-medium text-muted-foreground"
                            }
                          >
                            {r.emailStatus}
                          </span>
                          {r.emailError ? ` — ${r.emailError}` : ""}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {r.emailStatus === "failed" ? (
                          <button
                            type="button"
                            disabled={retryingDocId === r.documentId}
                            onClick={() => handleRetryDocumentEmail(r.documentId)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/20 disabled:opacity-50"
                          >
                            {retryingDocId === r.documentId ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Mail className="h-3 w-3" />
                            )}
                            Retry Email
                          </button>
                        ) : null}

                        {onRequestDeleteDocument ? (
                          <button
                            type="button"
                            disabled={deletingDocId === r.documentId}
                            onClick={() =>
                              onRequestDeleteDocument({
                                id: r.documentId,
                                label: `${r.customerName || r.customerEmail}`,
                                docKind: "document",
                                customerLabel: r.customerEmail,
                                onAfterDelete: () =>
                                  setSendResult((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          results: prev.results.filter((item) => item.documentId !== r.documentId),
                                        }
                                      : null
                                  ),
                              })
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                            title="Delete sent document record"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* SUB-TAB 2: CREATE QUOTATION                                      */}
      {/* ================================================================ */}
      {subTab === "create-quotation" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-sm border border-border bg-card p-5 lg:col-span-5">
            <h3 className="text-sm font-bold text-foreground">
              1. Choose Customer & Linked RFQ
            </h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Select a registered customer to inspect their queries, attachments (PDF / Excel / BOQ), and prepare an official Trishul Commercial Quotation PDF.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">Customer</label>
                <select
                  value={selectedQuotationCustomerId}
                  onChange={(e) => setSelectedQuotationCustomerId(e.target.value)}
                  className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                >
                  <option value="">-- Select Customer --</option>
                  {customers
                    .filter((c) => (c.role || "customer") === "customer")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name} {c.company ? `(${c.company})` : ""} — {c.email}
                      </option>
                    ))}
                </select>
              </div>

              {selectedQuotationCustomerId ? (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">Customer RFQ / Query</label>
                    {loadingQuoteRfqs ? <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> : null}
                  </div>
                  <select
                    value={selectedQuotationRfqId}
                    onChange={(e) => setSelectedQuotationRfqId(e.target.value)}
                    className="w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="">Standalone Quotation (No RFQ linked)</option>
                    {quotationCustomerRfqs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.reference} — {r.status} — {r.project_name || `${r.items?.length || 0} item(s)`}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <button
                type="button"
                disabled={!selectedQuotationCustomerId}
                onClick={() =>
                  onOpenQuotationBuilder({
                    customerId: selectedQuotationCustomerId,
                    rfq: selectedQuotationRfq,
                  })
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                <FilePlus2 className="h-4 w-4" />
                Open Quotation Builder & Live PDF Preview
              </button>
            </div>
          </div>

          <div className="rounded-sm border border-border bg-card p-5 lg:col-span-7">
            <h3 className="text-sm font-bold text-foreground">
              2. Original Customer Query & Uploaded Attachments
            </h3>
            {!selectedQuotationCustomerId ? (
              <div className="mt-4 rounded-sm border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                Select a customer on the left to inspect their RFQ items and attached Excel/PDF files.
              </div>
            ) : !selectedQuotationRfq ? (
              <div className="mt-4 rounded-sm border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                No RFQ selected — clicking "Open Quotation Builder" will create a standalone Commercial Quotation for the selected customer.
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-muted/20 p-3">
                  <div>
                    <div className="font-mono text-sm font-bold text-foreground">
                      {selectedQuotationRfq.reference}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Submitted {formatIstDateTime(selectedQuotationRfq.created_at)} • Delivery:{" "}
                      {selectedQuotationRfq.delivery_port || selectedQuotationRfq.country || "—"} • Incoterm:{" "}
                      {selectedQuotationRfq.incoterm || "—"}
                    </div>
                  </div>
                  <span className="rounded bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                    {selectedQuotationRfq.status}
                  </span>
                </div>

                {selectedQuotationRfq.message ? (
                  <div className="rounded-sm border border-border bg-background p-3">
                    <div className="text-[11px] font-semibold text-muted-foreground">Customer Message:</div>
                    <p className="mt-1 whitespace-pre-wrap text-foreground">{selectedQuotationRfq.message}</p>
                  </div>
                ) : null}

                {/* Original Items Table */}
                <div>
                  <div className="mb-1.5 font-semibold text-foreground">
                    Requested Line Items ({selectedQuotationRfq.items?.length || 0})
                  </div>
                  <div className="overflow-x-auto rounded-sm border border-border">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                        <tr>
                          <th className="px-2.5 py-2">#</th>
                          <th className="px-2.5 py-2">Product</th>
                          <th className="px-2.5 py-2">Grade / Material</th>
                          <th className="px-2.5 py-2">Size / Rating</th>
                          <th className="px-2.5 py-2">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {(selectedQuotationRfq.items || []).map((item, i) => (
                          <tr key={i}>
                            <td className="px-2.5 py-2 font-mono">{i + 1}</td>
                            <td className="px-2.5 py-2 font-medium text-foreground">{item.product || "—"}</td>
                            <td className="px-2.5 py-2">{item.material || "—"}</td>
                            <td className="px-2.5 py-2">
                              {[item.size, item.rating, item.facing].filter(Boolean).join(" / ") || "—"}
                            </td>
                            <td className="px-2.5 py-2 font-semibold">
                              {item.quantity || "—"} {item.unit || ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Customer Uploaded Attachments (Excel / PDF / CAD) */}
                <div>
                  <div className="mb-1.5 font-semibold text-foreground">
                    Customer Uploaded Attachments ({selectedQuotationRfq.attachments?.length || 0})
                  </div>
                  {!selectedQuotationRfq.attachments || selectedQuotationRfq.attachments.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground">No attachments uploaded with this RFQ.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selectedQuotationRfq.attachments.map((att, idx) => {
                        const isPdf = att.name.toLowerCase().endsWith(".pdf");
                        const isExcel = /\.(xlsx?|csv)$/i.test(att.name);
                        const loading = loadingRfqAttKey === `${selectedQuotationRfq.id}:${idx}`;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={!att.hasData || loading}
                            onClick={() => handleDownloadRfqAttachment(selectedQuotationRfq.id, idx, att.name, isPdf)}
                            className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:bg-primary/5 disabled:opacity-50"
                          >
                            {loading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            ) : isExcel ? (
                              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Paperclip className="h-3.5 w-3.5 text-primary" />
                            )}
                            <span>{att.name}</span>
                            <span className="text-[10px] text-muted-foreground">({formatBytes(att.size)})</span>
                            <Download className="h-3 w-3 text-muted-foreground" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* SUB-TAB 3: SENT DOCUMENTS & QUOTATIONS HISTORY                   */}
      {/* ================================================================ */}
      {subTab === "history" ? (
        <div className="rounded-sm border border-border bg-card p-5">
          {/* Filters */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search quote #, title, customer, email, RFQ..."
                  className="w-full rounded-sm border border-border bg-background py-2 pl-8 pr-3 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <select
                value={historyKindFilter}
                onChange={(e) => setHistoryKindFilter(e.target.value as any)}
                className="rounded-sm border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary"
              >
                <option value="all">All Kinds</option>
                <option value="quotation">Commercial Quotations</option>
                <option value="document">Uploaded PDFs</option>
              </select>

              <select
                value={historyEmailFilter}
                onChange={(e) => setHistoryEmailFilter(e.target.value as any)}
                className="rounded-sm border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary"
              >
                <option value="all">All Email Statuses</option>
                <option value="sent">Email Sent</option>
                <option value="failed">Email Failed</option>
                <option value="skipped">Not Emailed</option>
              </select>

              <select
                value={historyCustomerFilter}
                onChange={(e) => setHistoryCustomerFilter(e.target.value)}
                className="max-w-[220px] rounded-sm border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary"
              >
                <option value="all">All Customers</option>
                {customers
                  .filter((c) => (c.role || "customer") === "customer")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.email})
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="button"
              disabled={loadingDocuments}
              onClick={() => onRefreshDocuments()}
              className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingDocuments ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* Table */}
          <div className="mt-4 overflow-x-auto rounded-sm border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5">Document / Quotation</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Ref / Version</th>
                  <th className="px-3 py-2.5">Delivery Status</th>
                  <th className="px-3 py-2.5">Sent At</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loadingDocuments && documents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                      <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />
                      Loading document records...
                    </td>
                  </tr>
                ) : filteredDocuments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                      No documents or quotations match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredDocuments.map((doc) => {
                    const isLatest = Boolean(doc.is_latest);
                    const isQuote = doc.doc_kind === "quotation";
                    const canRetry = doc.email_status === "failed" || doc.email_status === "skipped";
                    return (
                      <tr key={doc.id} className="hover:bg-muted/20">
                        <td className="px-3 py-3 align-top">
                          <div className="font-semibold text-foreground">{doc.title}</div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {doc.document_type} • {doc.file_name} ({formatBytes(doc.file_size)})
                          </div>
                          {doc.rfq_reference ? (
                            <div className="mt-0.5 font-mono text-[10px] text-primary">
                              RFQ: {doc.rfq_reference}
                            </div>
                          ) : null}
                          {doc.admin_message ? (
                            <div className="mt-1 max-w-xs truncate text-[11px] italic text-muted-foreground">
                              "{doc.admin_message}"
                            </div>
                          ) : null}
                        </td>

                        <td className="px-3 py-3 align-top">
                          <div className="font-medium text-foreground">
                            {doc.customer_name || "Customer"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {doc.customer_company ? `${doc.customer_company} • ` : ""}
                            {doc.customer_email}
                          </div>
                          <div className="font-mono text-[10px] text-muted-foreground/80">
                            {doc.customer_id}
                          </div>
                        </td>

                        <td className="px-3 py-3 align-top">
                          <div className="font-mono text-[11px] font-semibold text-foreground">
                            {doc.reference_number || "—"}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                              v{doc.version || 1}
                            </span>
                            {isQuote && isLatest ? (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                Latest
                              </span>
                            ) : isQuote ? (
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                Previous
                              </span>
                            ) : null}
                          </div>
                          {isQuote && doc.total_amount != null ? (
                            <div className="mt-1 font-mono text-[11px] font-semibold text-foreground">
                              {doc.currency || "USD"}{" "}
                              {Number(doc.total_amount).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </div>
                          ) : null}
                        </td>

                        <td className="px-3 py-3 align-top">
                          <div className="flex flex-col gap-1">
                            {getEmailStatusBadge(doc)}
                            <span className="text-[10px] text-muted-foreground">
                              Stored: {doc.stored_ok ? "Yes (Private)" : "Missing"}
                              {doc.email_provider ? ` • Via ${doc.email_provider}` : ""}
                            </span>
                            {doc.email_error ? (
                              <span
                                title={doc.email_error}
                                className="max-w-[200px] truncate text-[10px] text-destructive"
                              >
                                {doc.email_error}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-3 py-3 align-top text-[11px] text-muted-foreground">
                          <div>{formatIstDateTime(doc.created_at)}</div>
                          {doc.sent_by_admin_email ? (
                            <div className="mt-0.5 text-[10px]">By: {doc.sent_by_admin_email}</div>
                          ) : null}
                        </td>

                        <td className="px-3 py-3 text-right align-top">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={loadingDocActionId === `${doc.id}:p`}
                              onClick={() => handleDocumentBlobAction(doc, true)}
                              className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
                            >
                              {loadingDocActionId === `${doc.id}:p` ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Eye className="h-3 w-3 text-primary" />
                              )}
                              Preview
                            </button>

                            <button
                              type="button"
                              disabled={loadingDocActionId === `${doc.id}:d`}
                              onClick={() => handleDocumentBlobAction(doc, false)}
                              className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
                            >
                              {loadingDocActionId === `${doc.id}:d` ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              Download
                            </button>

                            {canRetry ? (
                              <button
                                type="button"
                                disabled={retryingDocId === doc.id}
                                onClick={() => handleRetryDocumentEmail(doc.id)}
                                className="inline-flex items-center gap-1 rounded-sm border border-destructive/30 bg-destructive/10 px-2 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/20 disabled:opacity-50"
                              >
                                {retryingDocId === doc.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Mail className="h-3 w-3" />
                                )}
                                Retry Email
                              </button>
                            ) : null}

                            {isQuote ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenQuotationBuilder({
                                    customerId: doc.customer_id,
                                    revisionFromDoc: doc,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-sm border border-primary/40 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                              >
                                <FilePlus2 className="h-3 w-3" />
                                Revise
                              </button>
                            ) : null}

                            {onRequestDeleteDocument ? (
                              <button
                                type="button"
                                disabled={deletingDocId === doc.id}
                                onClick={() =>
                                  onRequestDeleteDocument({
                                    id: doc.id,
                                    label: `${doc.title}${doc.reference_number ? ` (${doc.reference_number})` : ""}${
                                      isQuote ? ` v${doc.version || 1}` : ""
                                    }`,
                                    docKind: doc.doc_kind,
                                    customerLabel: doc.customer_name || doc.customer_email || doc.customer_id,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-sm border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] font-medium text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                                title={isQuote ? "Delete quotation revision" : "Delete sent document record"}
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Preview Modal */}
      {previewState ? (
        <PdfPreviewModal
          blob={previewState.blob}
          fileName={previewState.fileName}
          title={previewState.title}
          onClose={() => setPreviewState(null)}
        />
      ) : null}
    </div>
  );
}
