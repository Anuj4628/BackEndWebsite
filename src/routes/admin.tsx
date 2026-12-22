import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  FileText,
  Shield,
  LogOut,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  Edit2,
  Phone,
  Mail,
  Building2,
  X,
  ExternalLink,
  Lock,
  KeyRound,
  Filter,
  Check,
  ChevronRight,
  Database,
  Trash2,
  MessageSquare,
  Send,
  RefreshCw,
  FilePlus2,
  Paperclip,
  Download,
  Package,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  api,
  type AdminCustomerItem,
  type CustomerDocumentItem,
  type RfqInquiryItem,
} from "@/lib/api";
import type { StockRow } from "@/lib/stock.functions";
import { BrandLogo } from "@/components/site/BrandLogo";
import { CustomerDocumentsSection } from "@/components/admin/CustomerDocumentsSection";
import {
  AdminStockSection,
  type StockAuditLogItem,
  type StockLastUpdateMeta,
} from "@/components/admin/AdminStockSection";
import { QuotationBuilderModal } from "@/components/admin/QuotationBuilderModal";
import { PdfPreviewModal, triggerBlobDownload } from "@/components/admin/PdfPreviewModal";
import { DeleteConfirmModal } from "@/components/admin/DeleteConfirmModal";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Owner Admin Console | Trishul Metals & Alloys" },
      { name: "description", content: "Owner administration console for Trishul Metals & Alloys." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminConsolePage,
});

type AdminSectionKey = "overview" | "rfqs" | "customers" | "documents" | "stock" | "settings";

function formatKolkataTime(isoString?: string | null) {
  if (!isoString) return "Never";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return (
      new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(d) + " IST"
    );
  } catch {
    return isoString;
  }
}

function getRfqStatusBadge(status?: string | null) {
  const s = (status || "Pending").toLowerCase();
  if (
    s === "resolved" ||
    s === "quotation sent" ||
    s.includes("responded") ||
    s.includes("quoted") ||
    s.includes("approved")
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        {status || "Resolved"}
      </span>
    );
  }
  if (s === "quotation prepared") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-400">
        <FileText className="h-3 w-3" />
        {status}
      </span>
    );
  }
  if (s === "in progress" || s.includes("progress") || s.includes("review")) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
        <Clock className="h-3 w-3" />
        {status || "In Progress"}
      </span>
    );
  }
  if (s === "awaiting customer response" || s.includes("awaiting")) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-400">
        <Mail className="h-3 w-3" />
        {status || "Awaiting Customer Response"}
      </span>
    );
  }
  if (s === "rejected" || s.includes("closed") || s.includes("cancelled")) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-400">
        <AlertCircle className="h-3 w-3" />
        {status || "Rejected"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-400">
      <Clock className="h-3 w-3" />
      {status || "Pending"}
    </span>
  );
}

function AdminConsolePage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, login, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminSectionKey>("overview");
  const [loadingData, setLoadingData] = useState(false);

  // Admin login credentials (for non-authenticated state)
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Overview stats & recent items
  const [overviewStats, setOverviewStats] = useState<{
    totalCustomers: number;
    totalRfqs: number;
    pendingRfqs: number;
  }>({ totalCustomers: 0, totalRfqs: 0, pendingRfqs: 0 });
  const [recentRfqs, setRecentRfqs] = useState<any[]>([]);

  // RFQ Queries Management
  const [rfqs, setRfqs] = useState<RfqInquiryItem[]>([]);
  const [rfqSearch, setRfqSearch] = useState("");
  const [rfqStatusFilter, setRfqStatusFilter] = useState("all");
  const [selectedRfq, setSelectedRfq] = useState<RfqInquiryItem | null>(null);
  const [updatingRfqId, setUpdatingRfqId] = useState<string | null>(null);
  const [deletingRfqId, setDeletingRfqId] = useState<string | null>(null);

  // RFQ Detail Modal & Action State
  const [rfqHistory, setRfqHistory] = useState<any[]>([]);
  const [loadingRfqHistory, setLoadingRfqHistory] = useState(false);
  const [adminStatusDraft, setAdminStatusDraft] = useState("Pending");
  const [adminResponseDraft, setAdminResponseDraft] = useState("");
  const [adminNotesDraft, setAdminNotesDraft] = useState("");
  const [notifyCustomerDraft, setNotifyCustomerDraft] = useState(true);
  const [savingRfqAction, setSavingRfqAction] = useState(false);
  const [rfqActionMessage, setRfqActionMessage] = useState<string | null>(null);
  const [rfqActionError, setRfqActionError] = useState<string | null>(null);
  const [retryingNotification, setRetryingNotification] = useState(false);

  // Customer Documents & Commercial Quotations
  const queryClient = useQueryClient();
  const [documents, setDocuments] = useState<CustomerDocumentItem[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);

  // Live Stock Management
  const [stockItems, setStockItems] = useState<StockRow[]>([]);
  const [recentStockLogs, setRecentStockLogs] = useState<StockAuditLogItem[]>([]);
  const [stockLastUpdate, setStockLastUpdate] = useState<StockLastUpdateMeta | null>(null);
  const [loadingStock, setLoadingStock] = useState(false);
  const [deletingStockId, setDeletingStockId] = useState<string | null>(null);
  const [quotationBuilderContext, setQuotationBuilderContext] = useState<{
    customerId?: string | null;
    rfq?: RfqInquiryItem | null;
    revisionFromDoc?: CustomerDocumentItem | null;
  } | null>(null);
  const [adminDocPreview, setAdminDocPreview] = useState<{
    blob: Blob;
    fileName: string;
    title?: string;
  } | null>(null);
  const [loadingRfqAttKey, setLoadingRfqAttKey] = useState<string | null>(null);
  const [adminQuotationToast, setAdminQuotationToast] = useState<string | null>(null);

  // Unified Delete Confirmation & Feedback State
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "rfq" | "customer" | "document" | "rfq_response" | "rfq_history" | "stock";
    id: string;
    secondaryId?: string | undefined;
    recordTitle: string;
    recordType: string;
    safetyNote: string;
    onAfterDelete?: (() => void) | undefined;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [deletingDocumentId, setDeletingDocumentId] = useState<string | null>(null);
  const [adminActionBanner, setAdminActionBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Customers Management
  const [customers, setCustomers] = useState<AdminCustomerItem[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerStatusFilter, setCustomerStatusFilter] = useState("all");
  const [customerMethodFilter, setCustomerMethodFilter] = useState("all");
  const [deletingCustomerId, setDeletingCustomerId] = useState<string | null>(null);

  // Customer Details modal
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerItem | null>(null);
  const [customerHistory, setCustomerHistory] = useState<RfqInquiryItem[]>([]);
  const [loadingCustomerHistory, setLoadingCustomerHistory] = useState(false);

  // Edit Customer Contact modal
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomerItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCompany, setEditCompany] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "inactive">("active");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Security / Settings state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Admin Forgot Password state
  const [showAdminForgot, setShowAdminForgot] = useState(false);
  const [adminForgotEmail, setAdminForgotEmail] = useState("admin@trishulmetal.com");
  const [adminForgotBusy, setAdminForgotBusy] = useState(false);
  const [adminForgotSuccess, setAdminForgotSuccess] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    configured: boolean;
    provider: string;
    fromAddress: string;
    smtpHost: string | null;
  } | null>(null);

  const handleAdminForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminForgotBusy) return;
    setAdminForgotBusy(true);
    try {
      await api.auth.forgotPassword(adminForgotEmail.trim());
      setAdminForgotSuccess(true);
    } catch {
      setAdminForgotSuccess(true);
    } finally {
      setAdminForgotBusy(false);
    }
  };

  const refreshDocuments = async () => {
    if (!user || user.role !== "admin") return;
    setLoadingDocuments(true);
    try {
      const docsRes = await api.admin.getDocuments();
      setDocuments(docsRes.documents || []);
    } catch (err) {
      console.error("[Admin Documents Fetch Error]:", err);
    } finally {
      setLoadingDocuments(false);
    }
  };

  const refreshStock = async () => {
    if (!user || user.role !== "admin") return;
    setLoadingStock(true);
    try {
      const stockRes = await api.admin.getStock();
      setStockItems((stockRes.stock || []) as StockRow[]);
      setRecentStockLogs((stockRes.recentLogs || []) as StockAuditLogItem[]);
      setStockLastUpdate(stockRes.lastUpdate || null);
    } catch (err) {
      console.error("[Admin Stock Fetch Error]:", err);
    } finally {
      setLoadingStock(false);
    }
  };

  const fetchingAdminDataRef = useRef(false);

  const fetchAdminData = async () => {
    if (!user || user.role !== "admin" || fetchingAdminDataRef.current) return;
    fetchingAdminDataRef.current = true;
    setLoadingData(true);
    try {
      api.admin.getEmailStatus().then(setEmailStatus).catch(() => null);

      const [ovRes, rfqsRes, custRes, docsRes, stockRes] = await Promise.all([
        api.admin.getOverview().catch(() => null),
        api.admin.getRfqs().catch(() => ({ rfqs: [] })),
        api.admin.getCustomers({ limit: 100 }).catch(() => ({ customers: [] })),
        api.admin.getDocuments().catch(() => ({ documents: [] })),
        api.admin.getStock().catch(() => ({ stock: [], recentLogs: [], lastUpdate: null })),
      ]);

      if (ovRes) {
        setOverviewStats({
          totalCustomers: ovRes.stats?.totalCustomers || 0,
          totalRfqs: ovRes.stats?.totalRfqs || 0,
          pendingRfqs: ovRes.stats?.pendingRfqs || 0,
        });
        setRecentRfqs(ovRes.recentRfqs || []);
      }
      setRfqs(rfqsRes.rfqs || []);
      setCustomers(custRes.customers || []);
      setDocuments(docsRes.documents || []);
      setStockItems((stockRes.stock || []) as StockRow[]);
      setRecentStockLogs((stockRes.recentLogs || []) as StockAuditLogItem[]);
      setStockLastUpdate(stockRes.lastUpdate || null);
    } catch (err) {
      console.error("[Admin Data Fetch Error]:", err);
    } finally {
      fetchingAdminDataRef.current = false;
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "admin") {
      void fetchAdminData();
    }
  }, [user?.id, user?.role]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginError(null);
    setLoginBusy(true);
    try {
      const rawInput = adminUsername.trim().toLowerCase();
      const cleanUsername = rawInput || "admin";
      const cleanPassword = adminPassword.trim();
      const loggedUser = await login(cleanUsername, cleanPassword || adminPassword);
      if (loggedUser.role !== "admin") {
        setLoginError("This account does not have Owner Administrator privileges.");
      } else {
        setAdminPassword("");
      }
    } catch (err: any) {
      // Retain entered password so user can click Show Password eye icon on mobile and fix any typo
      const status = err?.status;
      const code = err?.data?.code;
      const msg = err?.data?.error || err?.message || "";
      if (status === 401 || code === "INVALID_CREDENTIALS") {
        setLoginError("Incorrect administrator username or password. Please verify your credentials and try again.");
      } else if (status === 404 || code === "ACCOUNT_NOT_FOUND") {
        setLoginError("Administrator account not found. Please verify your username.");
      } else if (msg.toLowerCase().includes("fetch") || msg.toLowerCase().includes("network")) {
        setLoginError("Network connection error: Unable to connect to authentication server. Please check your connection.");
      } else {
        setLoginError(msg || "Failed to authenticate administrator. Please check your credentials and try again.");
      }
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    void navigate({ to: "/" });
  };

  const handleDeleteRfq = (rfqId: string, reference: string) => {
    setDeleteModalError(null);
    setDeleteTarget({
      kind: "rfq",
      id: rfqId,
      recordTitle: reference,
      recordType: "Customer RFQ / Inquiry",
      safetyNote:
        "This removes the inquiry from active review queues while preserving any already sent quotation PDFs and the customer's account.",
    });
  };

  const handleDeleteCustomer = (customerId: string, customerEmail?: string, customerName?: string) => {
    const label = customerName ? `${customerName} (${customerEmail || ""})` : customerEmail || customerId;
    setDeleteModalError(null);
    setDeleteTarget({
      kind: "customer",
      id: customerId,
      recordTitle: label,
      recordType: "Registered Customer Account",
      safetyNote:
        "Active purchase orders are protected from deletion. Customers with historical transactions or RFQs are safely archived so historical records stay intact.",
    });
  };

  const handleRequestDeleteDocument = (target: {
    id: string;
    label: string;
    docKind?: string | undefined;
    customerLabel?: string | undefined;
    onAfterDelete?: (() => void) | undefined;
  }) => {
    const isQuote = target.docKind === "quotation";
    setDeleteModalError(null);
    setDeleteTarget({
      kind: "document",
      id: target.id,
      recordTitle: target.customerLabel ? `${target.label} — ${target.customerLabel}` : target.label,
      recordType: isQuote ? "Commercial Quotation PDF" : "Sent Customer Document",
      safetyNote: isQuote
        ? "Deleting this quotation removes it from Admin History and Customer Portal without deleting the linked RFQ or customer account."
        : "Deleting this sent document removes it from Admin History and Customer Portal without deleting the customer account or RFQs.",
      ...(target.onAfterDelete ? { onAfterDelete: target.onAfterDelete } : {}),
    });
  };

  const handleRequestDeleteStock = (item: StockRow) => {
    const label = `${item.grade} — ${item.product || item.category} (${item.size})`;
    setDeleteModalError(null);
    setDeleteTarget({
      kind: "stock",
      id: item.id,
      recordTitle: label,
      recordType: "Live Stock Inventory Line",
      safetyNote:
        "Deleting this record removes the stock line from the database and public /stock feed immediately while preserving RFQs and customer data.",
    });
  };

  const executeConfirmedDelete = async () => {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteModalError(null);
    setAdminActionBanner(null);

    try {
      if (deleteTarget.kind === "rfq") {
        setDeletingRfqId(deleteTarget.id);
        await api.admin.deleteRfq(deleteTarget.id);
        setRfqs((prev) => prev.filter((r) => r.id !== deleteTarget.id && r.reference !== deleteTarget.id));
        setRecentRfqs((prev) => prev.filter((r) => r.id !== deleteTarget.id && r.reference !== deleteTarget.id));
        setCustomerHistory((prev) => prev.filter((r) => r.id !== deleteTarget.id && r.reference !== deleteTarget.id));
        setDocuments((prev) =>
          prev.map((d) => (d.rfq_id === deleteTarget.id ? { ...d, rfq_id: null } : d))
        );
        setOverviewStats((prev) => ({
          ...prev,
          totalRfqs: Math.max(0, prev.totalRfqs - 1),
        }));
        if (selectedRfq && (selectedRfq.id === deleteTarget.id || selectedRfq.reference === deleteTarget.id)) {
          setSelectedRfq(null);
        }
      } else if (deleteTarget.kind === "customer") {
        setDeletingCustomerId(deleteTarget.id);
        await api.admin.deleteCustomer(deleteTarget.id);
        setCustomers((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        if (selectedCustomer && selectedCustomer.id === deleteTarget.id) {
          setSelectedCustomer(null);
        }
        if (editingCustomer && editingCustomer.id === deleteTarget.id) {
          setEditingCustomer(null);
        }
        setOverviewStats((prev) => ({
          ...prev,
          totalCustomers: Math.max(0, prev.totalCustomers - 1),
        }));
      } else if (deleteTarget.kind === "document") {
        setDeletingDocumentId(deleteTarget.id);
        await api.admin.deleteDocument(deleteTarget.id);
        await refreshDocuments();
        deleteTarget.onAfterDelete?.();
      } else if (deleteTarget.kind === "rfq_response") {
        await api.admin.deleteRfqResponse(deleteTarget.id);
        setAdminResponseDraft("");
        setSelectedRfq((prev) => (prev && prev.id === deleteTarget.id ? { ...prev, admin_response: null } : prev));
        setRfqs((prev) =>
          prev.map((r) => (r.id === deleteTarget.id ? { ...r, admin_response: null } : r))
        );
        setRfqActionMessage("Record deleted successfully.");
      } else if (deleteTarget.kind === "rfq_history" && deleteTarget.secondaryId) {
        await api.admin.deleteRfqHistoryEntry(deleteTarget.id, deleteTarget.secondaryId);
        setRfqHistory((prev) => prev.filter((entry) => entry.id !== deleteTarget.secondaryId));
        setRfqActionMessage("Record deleted successfully.");
      } else if (deleteTarget.kind === "stock") {
        setDeletingStockId(deleteTarget.id);
        await api.admin.deleteStock(deleteTarget.id);
        await Promise.all([
          refreshStock(),
          queryClient.invalidateQueries({ queryKey: ["stock-items"] }),
        ]);
      }

      setAdminActionBanner({ type: "success", text: "Record deleted successfully." });
      setDeleteTarget(null);
    } catch (err: any) {
      const msg = err?.message || "Failed to delete record.";
      setDeleteModalError(msg);
      setAdminActionBanner({ type: "error", text: msg });
    } finally {
      setDeleteBusy(false);
      setDeletingRfqId(null);
      setDeletingCustomerId(null);
      setDeletingDocumentId(null);
      setDeletingStockId(null);
    }
  };

  const handleUpdateRfqStatus = async (rfqId: string, newStatus: string) => {
    setUpdatingRfqId(rfqId);
    try {
      await api.admin.updateRfqStatus(rfqId, { status: newStatus });
      setRfqs((prev) => prev.map((r) => (r.id === rfqId ? { ...r, status: newStatus } : r)));
      if (selectedRfq && selectedRfq.id === rfqId) {
        setSelectedRfq((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      setRecentRfqs((prev) => prev.map((r) => (r.id === rfqId ? { ...r, status: newStatus } : r)));
    } catch (err) {
      console.error("[Failed to update RFQ status]:", err);
    } finally {
      setUpdatingRfqId(null);
    }
  };

  useEffect(() => {
    if (selectedRfq) {
      setAdminStatusDraft(selectedRfq.status || "Pending");
      setAdminResponseDraft(selectedRfq.admin_response || "");
      setAdminNotesDraft(selectedRfq.admin_notes || "");
      setNotifyCustomerDraft(true);
      setRfqActionMessage(null);
      setRfqActionError(null);
      setLoadingRfqHistory(true);
      api.admin
        .getRfqHistory(selectedRfq.id)
        .then((res) => setRfqHistory(res.history || []))
        .catch(() => setRfqHistory([]))
        .finally(() => setLoadingRfqHistory(false));
    } else {
      setRfqHistory([]);
      setRfqActionMessage(null);
      setRfqActionError(null);
    }
  }, [selectedRfq?.id]);

  const handleSaveRfqDetails = async () => {
    if (!selectedRfq) return;
    setSavingRfqAction(true);
    setRfqActionMessage(null);
    setRfqActionError(null);
    try {
      const res = await api.admin.updateRfqStatus(selectedRfq.id, {
        status: adminStatusDraft,
        admin_response: adminResponseDraft,
        admin_notes: adminNotesDraft,
        notify_customer: notifyCustomerDraft,
      });

      const updatedRfq: RfqInquiryItem = {
        ...selectedRfq,
        status: adminStatusDraft,
        admin_response: adminResponseDraft,
        admin_notes: adminNotesDraft,
      };

      setSelectedRfq(updatedRfq);
      setRfqs((prev) => prev.map((r) => (r.id === selectedRfq.id ? updatedRfq : r)));
      setRecentRfqs((prev) => prev.map((r) => (r.id === selectedRfq.id ? updatedRfq : r)));

      // Reload audit history
      const hist = await api.admin.getRfqHistory(selectedRfq.id);
      setRfqHistory(hist.history || []);

      if (res.emailSent) {
        setRfqActionMessage(`Status and response updated. Customer notified via real email (${selectedRfq.email}).`);
      } else if (notifyCustomerDraft) {
        const errorDetail = res.emailError || "Email service not configured in environment";
        setRfqActionMessage(`Status updated to "${adminStatusDraft}". Note: Customer email was not delivered (${errorDetail}).`);
      } else {
        setRfqActionMessage("Status and response saved (customer email notification skipped).");
      }
    } catch (err: any) {
      setRfqActionError(err?.message || "Failed to update inquiry.");
    } finally {
      setSavingRfqAction(false);
    }
  };

  const handleRetryNotification = async () => {
    if (!selectedRfq) return;
    setRetryingNotification(true);
    setRfqActionMessage(null);
    setRfqActionError(null);
    try {
      const res = await api.admin.retryRfqNotification(selectedRfq.id);
      const hist = await api.admin.getRfqHistory(selectedRfq.id);
      setRfqHistory(hist.history || []);
      setRfqActionMessage(res.message || "Notification email re-sent successfully.");
    } catch (err: any) {
      setRfqActionError(err?.message || "Failed to re-send notification email.");
    } finally {
      setRetryingNotification(false);
    }
  };

  const openCustomerDetails = async (customer: AdminCustomerItem) => {
    setSelectedCustomer(customer);
    setLoadingCustomerHistory(true);
    try {
      const res = await api.admin.getCustomer(customer.id);
      setCustomerHistory(res.rfqs || []);
    } catch (err) {
      console.error("[Failed to load customer inquiry history]:", err);
      setCustomerHistory([]);
    } finally {
      setLoadingCustomerHistory(false);
    }
  };

  const openEditCustomer = (customer: AdminCustomerItem) => {
    setEditingCustomer(customer);
    setEditName(customer.full_name || "");
    setEditEmail(customer.email || "");
    setEditPhone(customer.phone || "");
    setEditCompany(customer.company || "");
    setEditStatus(customer.status || "active");
    setEditError(null);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setEditError(null);
    setEditBusy(true);
    try {
      const res = await api.admin.updateCustomer(editingCustomer.id, {
        full_name: editName,
        email: editEmail,
        phone: editPhone || null,
        company: editCompany || null,
        status: editStatus,
      });
      // Update local state
      setCustomers((prev) => prev.map((c) => (c.id === editingCustomer.id ? { ...c, ...res.customer } : c)));
      if (selectedCustomer && selectedCustomer.id === editingCustomer.id) {
        setSelectedCustomer((prev) => (prev ? { ...prev, ...res.customer } : null));
      }
      setEditingCustomer(null);
    } catch (err: any) {
      setEditError(err?.message || "Failed to update customer details.");
    } finally {
      setEditBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setPasswordBusy(true);
    try {
      await api.admin.changePassword({
        currentPassword,
        newPassword,
      });
      setPasswordMessage("Administrator password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordMessage(null), 5000);
    } catch (err: any) {
      setPasswordError(err?.message || "Failed to update password. Verify current password.");
    } finally {
      setPasswordBusy(false);
    }
  };

  // Filtered RFQs
  const filteredRfqs = useMemo(() => {
    return rfqs.filter((r) => {
      const matchesSearch =
        !rfqSearch.trim() ||
        r.reference?.toLowerCase().includes(rfqSearch.toLowerCase()) ||
        r.contact_name?.toLowerCase().includes(rfqSearch.toLowerCase()) ||
        r.company?.toLowerCase().includes(rfqSearch.toLowerCase()) ||
        r.email?.toLowerCase().includes(rfqSearch.toLowerCase()) ||
        r.phone?.toLowerCase().includes(rfqSearch.toLowerCase()) ||
        r.items?.some((i) => i.product?.toLowerCase().includes(rfqSearch.toLowerCase()));

      const rStatus = (r.status || "").toLowerCase();
      const filterLower = rfqStatusFilter.toLowerCase();
      const matchesStatus =
        rfqStatusFilter === "all" ||
        (filterLower === "pending" &&
          (rStatus === "pending" ||
            rStatus === "new" ||
            rStatus === "submitted" ||
            rStatus === "pending review")) ||
        rStatus === filterLower;

      return matchesSearch && matchesStatus;
    });
  }, [rfqs, rfqSearch, rfqStatusFilter]);

  // Filtered Customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const term = customerSearch.trim().toLowerCase();
      const matchesSearch =
        !term ||
        c.full_name?.toLowerCase().includes(term) ||
        c.email?.toLowerCase().includes(term) ||
        c.company?.toLowerCase().includes(term) ||
        c.phone?.toLowerCase().includes(term);

      const matchesStatus =
        customerStatusFilter === "all" || c.status?.toLowerCase() === customerStatusFilter.toLowerCase();

      const matchesMethod =
        customerMethodFilter === "all" || c.login_method?.toLowerCase() === customerMethodFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [customers, customerSearch, customerStatusFilter, customerMethodFilter]);

  // Loading state
  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Verifying Administrator Access…
          </p>
        </div>
      </div>
    );
  }

  // Not logged in or not admin -> Admin Login Form
  if (!user || user.role !== "admin") {
    return (
      <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
        <div
          data-reveal="card"
          className="surface-panel trishul-spotlight-card w-full max-w-md rounded-md border border-border bg-card/90 p-8 shadow-2xl backdrop-blur"
        >
          <div className="mx-auto mb-5 flex h-12 items-center justify-center overflow-hidden">
            <BrandLogo
              priority
              className="h-10 max-h-10 w-auto max-w-[200px] object-contain drop-shadow-sm"
              style={{ maxHeight: "42px", height: "42px", width: "auto" }}
            />
          </div>

          <div className="text-center">
            <h1 className="font-serif text-2xl font-bold text-foreground">Owner Administrator Portal</h1>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Sign in with your administrator credentials to access the owner console.
            </p>
          </div>

          {loginError ? (
            <div className="mt-5 flex items-center gap-2 rounded-sm border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          ) : null}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Administrator Username / Email
              </label>
              <input
                type="text"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                placeholder="admin or admin@trishulmetal.com (default: admin)"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-zinc-400 outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Password</label>
              <div className="relative mt-1.5">
                <input
                  type={showAdminPassword ? "text" : "password"}
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="current-password"
                  className="w-full rounded-sm border border-border bg-card px-3.5 py-2.5 pr-10 text-sm text-foreground placeholder:text-zinc-400 outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 transition-colors"
                  aria-label={showAdminPassword ? "Hide password" : "Show password"}
                >
                  {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminForgot(true);
                    setAdminForgotSuccess(false);
                  }}
                  className="text-xs text-primary hover:underline transition-colors"
                >
                  Forgot administrator password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-sm bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow transition hover:opacity-90 disabled:opacity-50"
            >
              {loginBusy ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  Authenticating…
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In as Administrator
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-border/60 pt-4 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-primary">
              &larr; Return to Trishul Metals Public Site
            </Link>
          </div>

          {/* Admin Forgot Password Modal */}
          {showAdminForgot && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-sm border border-border bg-card p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                    Admin Password Recovery
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAdminForgot(false)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {adminForgotSuccess ? (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-sm border border-primary/30 bg-primary/10 p-3.5 text-xs text-primary">
                      <p className="font-semibold text-foreground">Password reset link dispatched</p>
                      <p className="mt-1 leading-relaxed text-zinc-300">
                        If an administrator account exists for {adminForgotEmail}, a secure password reset link has been dispatched. Please check your inbox and spam folder.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAdminForgot(false);
                        setAdminForgotSuccess(false);
                      }}
                      className="w-full rounded-sm bg-primary py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90"
                    >
                      Back to Administrator Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleAdminForgotPassword} className="mt-4 space-y-3">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Enter the registered administrator email. A secure 30-minute single-use reset link will be generated.
                    </p>

                    <div>
                      <label className="block text-xs font-medium text-foreground">Administrator Email *</label>
                      <input
                        type="email"
                        required
                        value={adminForgotEmail}
                        onChange={(e) => setAdminForgotEmail(e.target.value)}
                        className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-zinc-400 outline-none focus:border-primary"
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAdminForgot(false)}
                        className="flex-1 rounded-sm border border-border py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={adminForgotBusy}
                        className="flex-1 rounded-sm bg-primary py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90 disabled:opacity-50"
                      >
                        {adminForgotBusy ? "Sending…" : "Send Reset Link"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Authenticated Owner Admin Console
  return (
    <div className="min-h-screen bg-background">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-3 sm:px-6 md:px-8 backdrop-blur">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0 group" title="Return to Trishul Metals Home">
            <div className="flex h-9 max-h-9 items-center overflow-hidden shrink-0">
              <BrandLogo
                priority
                className="h-8 sm:h-9 max-h-9 w-auto max-w-[150px] sm:max-w-[175px] object-contain drop-shadow-sm select-none transition-opacity group-hover:opacity-90 block"
                style={{ maxHeight: "36px", height: "36px", width: "auto", display: "block" }}
              />
            </div>
            <span className="shrink-0 rounded bg-primary/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary border border-primary/30">
              Owner Console
            </span>
          </Link>
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-mono text-emerald-400 sm:flex shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            MySQL: trishul_db
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/portal"
            className="hidden items-center gap-1.5 rounded-sm border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary sm:flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Customer Portal View
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-sm border border-border px-2.5 sm:px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-red-500/50 hover:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Layout: Responsive Sidebar & Content */}
      <div className="flex min-h-[calc(100vh-4rem)] flex-col md:flex-row">
        {/* Mobile Navigation Tab Bar */}
        <div className="flex md:hidden overflow-x-auto border-b border-border bg-card/60 px-3 py-2 gap-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "overview"
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("rfqs")}
            className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "rfqs"
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Queries / RFQs
            {overviewStats.totalRfqs > 0 ? (
              <span className="ml-1 rounded-full bg-primary/20 px-1.5 py-0.2 text-[10px] font-bold text-primary">
                {overviewStats.totalRfqs}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("customers")}
            className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "customers"
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Customers
            {overviewStats.totalCustomers > 0 ? (
              <span className="ml-1 rounded-full bg-muted px-1.5 py-0.2 text-[10px] font-bold text-foreground">
                {overviewStats.totalCustomers}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("documents")}
            className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "documents"
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Documents &amp; Quotes
            {documents.length > 0 ? (
              <span className="ml-1 rounded-full bg-muted px-1.5 py-0.2 text-[10px] font-bold text-foreground">
                {documents.length}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("stock")}
            className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "stock"
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Manage Stock
            {stockItems.length > 0 ? (
              <span className="ml-1 rounded-full bg-muted px-1.5 py-0.2 text-[10px] font-bold text-foreground">
                {stockItems.length}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "settings"
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>

        {/* Desktop Sidebar Navigation */}
        <aside className="hidden md:block w-56 shrink-0 border-r border-border bg-card/40 p-4">
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`flex w-full items-center gap-2.5 rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === "overview"
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("rfqs")}
              className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === "rfqs"
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4" />
                Queries / RFQs
              </div>
              {overviewStats.totalRfqs > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    activeTab === "rfqs"
                      ? "bg-primary-foreground text-primary"
                      : "bg-primary/20 text-primary"
                  }`}
                >
                  {overviewStats.totalRfqs}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("customers")}
              className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === "customers"
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4" />
                Customers
              </div>
              {overviewStats.totalCustomers > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    activeTab === "customers"
                      ? "bg-primary-foreground text-primary"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {overviewStats.totalCustomers}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("documents")}
              className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === "documents"
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FilePlus2 className="h-4 w-4" />
                Documents &amp; Quotes
              </div>
              {documents.length > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    activeTab === "documents"
                      ? "bg-primary-foreground text-primary"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {documents.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("stock")}
              className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === "stock"
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Package className="h-4 w-4" />
                Manage Stock
              </div>
              {stockItems.length > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    activeTab === "stock"
                      ? "bg-primary-foreground text-primary"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {stockItems.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`flex w-full items-center gap-2.5 rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                activeTab === "settings"
                  ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <KeyRound className="h-4 w-4" />
              Security / Settings
            </button>
          </nav>
        </aside>

        {/* Dynamic Body Content */}
        <main className="flex-1 p-4 sm:p-6 md:p-8">
          {adminActionBanner ? (
            <div
              className={`mb-5 flex items-center justify-between gap-3 rounded-sm border px-4 py-3 text-xs ${
                adminActionBanner.type === "success"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
              }`}
            >
              <div className="flex items-center gap-2">
                {adminActionBanner.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span className="font-medium">{adminActionBanner.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setAdminActionBanner(null)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {/* ======================================================== */}
          {/* 1. OVERVIEW SECTION                                      */}
          {/* ======================================================== */}
          {activeTab === "overview" ? (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-foreground">Console Overview</h1>
                <p className="text-xs text-muted-foreground">
                  Essential business activity metrics and recent customer queries.
                </p>
              </div>

              {/* Top Metric Cards */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div
                  data-reveal="card"
                  className="surface-panel trishul-spotlight-card trishul-tilt-enabled rounded-md border border-border bg-card p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-xs uppercase tracking-wider">Total Customers</span>
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div className="mt-3 text-3xl font-bold text-foreground">
                    {overviewStats.totalCustomers}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">Registered customer accounts</p>
                </div>

                <div
                  data-reveal="card"
                  className="surface-panel trishul-spotlight-card trishul-tilt-enabled rounded-md border border-border bg-card p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-xs uppercase tracking-wider">Total Queries / RFQs</span>
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="mt-3 text-3xl font-bold text-foreground">
                    {overviewStats.totalRfqs}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">Customer RFQs submitted</p>
                </div>

                <div
                  data-reveal="card"
                  className="surface-panel trishul-spotlight-card trishul-tilt-enabled rounded-md border border-border bg-card p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-xs uppercase tracking-wider">New / Pending Queries</span>
                    <Clock className="h-5 w-5 text-amber-400" />
                  </div>
                  <div className="mt-3 text-3xl font-bold text-amber-400">
                    {overviewStats.pendingRfqs}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">Awaiting quotation or response</p>
                </div>
              </div>

              {/* Recent Customer Queries */}
              <div className="surface-panel trishul-spotlight-card rounded-md border border-border bg-card shadow-sm">
                <div className="flex items-center justify-between border-b border-border p-4">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Recent Customer Queries</h2>
                    <p className="text-xs text-muted-foreground">Latest inquiries requiring review and quotation</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("rfqs")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    View All Queries &rarr;
                  </button>
                </div>

                {recentRfqs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No customer queries logged yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                          <th className="px-4 py-2.5">Reference #</th>
                          <th className="px-4 py-2.5">Customer & Company</th>
                          <th className="px-4 py-2.5">Product & Grade</th>
                          <th className="px-4 py-2.5">Quantity</th>
                          <th className="px-4 py-2.5">Date (IST)</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {recentRfqs.map((r) => {
                          const firstItem = r.items?.[0] || {};
                          return (
                            <tr key={r.id} className="hover:bg-muted/20">
                              <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-primary">
                                {r.reference}
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-medium text-foreground">{r.contact_name || "Customer"}</div>
                                <div className="text-muted-foreground">{r.company || r.email}</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-medium text-foreground">
                                  {firstItem.product || "Custom Order"}
                                </div>
                                <div className="text-muted-foreground">{firstItem.material || "Standard"}</div>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3">
                                {firstItem.quantity ? `${firstItem.quantity} ${firstItem.unit || "pcs"}` : "—"}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                                {formatKolkataTime(r.created_at)}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3">{getRfqStatusBadge(r.status)}</td>
                              <td className="whitespace-nowrap px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRfq(r)}
                                    className="rounded border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingRfqId === r.id}
                                    onClick={() => handleDeleteRfq(r.id, r.reference)}
                                    className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-2 py-1 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                                    title="Delete enquiry"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* ======================================================== */}
          {/* 2. QUERIES / RFQS MANAGEMENT                             */}
          {/* ======================================================== */}
          {activeTab === "rfqs" ? (
            <div className="space-y-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-foreground">Query / RFQ Management</h1>
                  <p className="text-xs text-muted-foreground">
                    Directly manage customer inquiries, update status, and review technical specifications.
                  </p>
                </div>

                {/* Filter and Search */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={rfqSearch}
                      onChange={(e) => setRfqSearch(e.target.value)}
                      placeholder="Search ref, customer, product…"
                      className="w-56 rounded-sm border border-border bg-card py-1.5 pl-8 pr-3 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <select
                    value={rfqStatusFilter}
                    onChange={(e) => setRfqStatusFilter(e.target.value)}
                    className="rounded-sm border border-border bg-card px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="all">All Statuses</option>
                    <option value="Pending">Pending / New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Awaiting Customer Response">Awaiting Customer Response</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {filteredRfqs.length === 0 ? (
                <div className="rounded-md border border-border bg-card p-12 text-center text-xs text-muted-foreground">
                  No inquiries found matching your filters.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-md border border-border bg-card shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="px-4 py-3">Reference #</th>
                        <th className="px-4 py-3">Customer Details</th>
                        <th className="px-4 py-3">Product & Grade</th>
                        <th className="px-4 py-3">Quantity</th>
                        <th className="px-4 py-3">Submission Date (IST)</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredRfqs.map((rfq) => {
                        const firstItem = rfq.items?.[0] || {};
                        const extraItemsCount = (rfq.items?.length || 1) - 1;

                        return (
                          <tr key={rfq.id} className="hover:bg-muted/20">
                            {/* Ref */}
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-primary">
                              {rfq.reference}
                            </td>

                            {/* Customer */}
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-foreground">{rfq.contact_name || "Customer"}</div>
                              <div className="text-[11px] text-muted-foreground">{rfq.company || "Individual"}</div>
                              <div className="text-[10px] text-muted-foreground font-mono">
                                {rfq.email} {rfq.phone ? `• ${rfq.phone}` : ""}
                              </div>
                            </td>

                            {/* Product & Grade */}
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-foreground">
                                {firstItem.product || "Custom Metal Product"}
                                {extraItemsCount > 0 ? (
                                  <span className="ml-1.5 rounded-full border border-border bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground">
                                    +{extraItemsCount}
                                  </span>
                                ) : null}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                {firstItem.material ? (
                                  <span className="rounded bg-primary/10 px-1 py-0.5 font-mono text-primary">
                                    {firstItem.material}
                                  </span>
                                ) : null}
                                {firstItem.size ? <span>{firstItem.size}</span> : null}
                              </div>
                            </td>

                            {/* Quantity */}
                            <td className="whitespace-nowrap px-4 py-3.5 font-medium text-foreground">
                              {firstItem.quantity ? `${firstItem.quantity} ${firstItem.unit || "pcs"}` : "Per MTO"}
                            </td>

                            {/* Date (IST) */}
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-muted-foreground">
                              {formatKolkataTime(rfq.created_at)}
                            </td>

                            {/* Status with Quick Update Dropdown */}
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <select
                                value={rfq.status}
                                disabled={updatingRfqId === rfq.id}
                                onChange={(e) => handleUpdateRfqStatus(rfq.id, e.target.value)}
                                className="rounded border border-border bg-card px-2 py-1 text-xs font-medium text-foreground outline-none focus:border-primary"
                              >
                                <option value="New">New</option>
                                <option value="Submitted">Submitted</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Quotation Prepared">Quotation Prepared</option>
                                <option value="Quotation Sent">Quotation Sent</option>
                                <option value="Responded">Responded</option>
                                <option value="Closed">Closed</option>
                              </select>
                            </td>

                            {/* Actions */}
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedRfq(rfq)}
                                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                                >
                                  <Eye className="h-3 w-3" />
                                  View Details
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingRfqId === rfq.id}
                                  onClick={() => handleDeleteRfq(rfq.id, rfq.reference)}
                                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-xs font-medium text-muted-foreground hover:border-red-500/50 hover:text-red-400"
                                  title="Delete enquiry"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {/* ======================================================== */}
          {/* 3. CUSTOMER MANAGEMENT (REGISTERED DIRECTORY)            */}
          {/* ======================================================== */}
          {activeTab === "customers" ? (
            <div className="space-y-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-foreground">Registered Customers Directory</h1>
                  <p className="text-xs text-muted-foreground">
                    Accounts stored securely in MySQL &ldquo;users&rdquo; table. Passwords and hashes are strictly protected.
                  </p>
                </div>

                {/* Filter and Search */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Search name, email, company, phone…"
                      className="w-64 rounded-sm border border-border bg-card py-1.5 pl-8 pr-3 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <select
                    value={customerStatusFilter}
                    onChange={(e) => setCustomerStatusFilter(e.target.value)}
                    className="rounded-sm border border-border bg-card px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>

                  <select
                    value={customerMethodFilter}
                    onChange={(e) => setCustomerMethodFilter(e.target.value)}
                    className="rounded-sm border border-border bg-card px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="all">All Login Methods</option>
                    <option value="password">Password</option>
                  </select>
                </div>
              </div>

              {filteredCustomers.length === 0 ? (
                <div className="rounded-md border border-border bg-card p-12 text-center text-xs text-muted-foreground">
                  No customer accounts match your search.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-md border border-border bg-card shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="px-4 py-3">Customer Full Name</th>
                        <th className="px-4 py-3">Work Email</th>
                        <th className="px-4 py-3">Phone / Mobile Number</th>
                        <th className="px-4 py-3">Company / Org</th>
                        <th className="px-4 py-3">Login Method</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Registered (IST)</th>
                        <th className="px-4 py-3">Last Login (IST)</th>
                        <th className="px-4 py-3 text-center">Total Queries</th>
                        <th className="sticky right-0 z-10 bg-card border-l border-border/80 px-4 py-3 text-right shadow-[-4px_0_8px_rgba(0,0,0,0.35)]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredCustomers.map((cust) => (
                        <tr key={cust.id} className="hover:bg-muted/20">
                          {/* Name */}
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-foreground">
                            {cust.full_name || "—"}
                          </td>

                          {/* Email */}
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                            {cust.email}
                          </td>

                          {/* Phone */}
                          <td className="whitespace-nowrap px-4 py-3">
                            {cust.phone ? (
                              <span className="font-mono text-foreground">{cust.phone}</span>
                            ) : (
                              <span className="text-muted-foreground/60">—</span>
                            )}
                          </td>

                          {/* Company */}
                          <td className="whitespace-nowrap px-4 py-3 text-foreground">
                            {cust.company || <span className="text-muted-foreground/60">—</span>}
                          </td>

                          {/* Method */}
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase font-semibold ${
                                cust.login_method === "google"
                                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                                  : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                              }`}
                            >
                              {cust.login_method || "password"}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                cust.status === "inactive"
                                  ? "bg-red-500/10 text-red-400 border border-red-500/30"
                                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                              }`}
                            >
                              {cust.status || "active"}
                            </span>
                          </td>

                          {/* Registered (IST) */}
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                            {formatKolkataTime(cust.created_at)}
                          </td>

                          {/* Last Login (IST) */}
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                            {formatKolkataTime(cust.last_login_at)}
                          </td>

                          {/* Total RFQs */}
                          <td className="whitespace-nowrap px-4 py-3 text-center">
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                              {cust.rfq_count || 0}
                            </span>
                          </td>

                          {/* Actions - Sticky right for guaranteed visibility */}
                          <td className="sticky right-0 z-10 bg-card border-l border-border/80 whitespace-nowrap px-4 py-3 text-right shadow-[-4px_0_8px_rgba(0,0,0,0.35)]">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openCustomerDetails(cust)}
                                className="rounded border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
                                title="View customer profile & full inquiry history"
                              >
                                History
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditCustomer(cust)}
                                className="rounded border border-border bg-background p-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
                                title="Edit contact info & account status"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={deletingCustomerId === cust.id}
                                onClick={() => handleDeleteCustomer(cust.id, cust.email, cust.full_name)}
                                className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-colors"
                                title="Permanently delete this customer account"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {/* ======================================================== */}
          {/* 3B. CUSTOMER DOCUMENTS & QUOTATIONS                      */}
          {/* ======================================================== */}
          {activeTab === "documents" ? (
            <div className="space-y-4">
              {adminQuotationToast ? (
                <div className="flex items-center justify-between gap-2 rounded-sm border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{adminQuotationToast}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminQuotationToast(null)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
              <CustomerDocumentsSection
                customers={customers}
                rfqs={rfqs}
                documents={documents}
                loadingDocuments={loadingDocuments}
                deletingDocId={deletingDocumentId}
                onRefreshDocuments={refreshDocuments}
                onRequestDeleteDocument={handleRequestDeleteDocument}
                onOpenQuotationBuilder={(ctx) => setQuotationBuilderContext(ctx)}
              />
            </div>
          ) : null}

          {/* ======================================================== */}
          {/* 3B. MANAGE LIVE STOCK                                    */}
          {/* ======================================================== */}
          {activeTab === "stock" ? (
            <AdminStockSection
              stockItems={stockItems}
              loadingStock={loadingStock}
              recentLogs={recentStockLogs}
              lastUpdate={stockLastUpdate}
              deletingStockId={deletingStockId}
              onRefreshStock={refreshStock}
              onRequestDeleteStock={handleRequestDeleteStock}
            />
          ) : null}

          {/* ======================================================== */}
          {/* 4. SECURITY / SETTINGS                                   */}
          {/* ======================================================== */}
          {activeTab === "settings" ? (
            <div className="mx-auto max-w-xl space-y-6">
              <div>
                <h1 className="text-xl font-bold text-foreground">Security &amp; Administrator Settings</h1>
                <p className="text-xs text-muted-foreground">
                  Update owner credentials and review system security settings.
                </p>
              </div>

              {/* Change Password Card */}
              <div className="rounded-md border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center gap-3 border-b border-border pb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Change Owner Password</h2>
                    <p className="text-xs text-muted-foreground">Set a secure password for administrator sign in</p>
                  </div>
                </div>

                {passwordMessage ? (
                  <div className="mt-4 flex items-center gap-2 rounded-sm border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-400">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{passwordMessage}</span>
                  </div>
                ) : null}

                {passwordError ? (
                  <div className="mt-4 flex items-center gap-2 rounded-sm border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                ) : null}

                <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                  <div>
                    <label className="font-mono text-xs uppercase text-muted-foreground">
                      Current Password (if set)
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current administrator password"
                      className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="font-mono text-xs uppercase text-muted-foreground">New Password *</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="font-mono text-xs uppercase text-muted-foreground">Confirm New Password *</label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={passwordBusy}
                      className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow transition hover:opacity-90 disabled:opacity-50"
                    >
                      {passwordBusy ? (
                        <>
                          <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                          Updating…
                        </>
                      ) : (
                        "Update Administrator Password"
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Console Info Card */}
              <div className="rounded-md border border-border bg-card p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-foreground">Console Environment</h3>
                <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span>Admin Account:</span>
                    <span className="font-mono text-foreground">{user.email}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span>Database Engine:</span>
                    <span className="font-mono text-foreground">MySQL (trishul_db on 127.0.0.1:3306)</span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span>Role Privileges:</span>
                    <span className="font-mono uppercase text-primary">Owner Administrator</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span>Session Status:</span>
                    <span className="font-mono text-emerald-400">Authenticated &amp; Encrypted</span>
                  </div>
                </div>

                <div className="mt-5 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out of Admin Console
                  </button>
                </div>
              </div>

              {/* Email Notification Provider Status Card */}
              <div className="rounded-md border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Email Notification Provider</h3>
                    <p className="text-[11px] text-muted-foreground">Real email dispatch status for status updates &amp; password resets</p>
                  </div>
                  {emailStatus?.configured ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400 uppercase">
                      <CheckCircle2 className="h-3 w-3" /> Active ({emailStatus.provider})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-400 uppercase">
                      <AlertCircle className="h-3 w-3" /> Needs Configuration
                    </span>
                  )}
                </div>
                <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span>Provider Engine:</span>
                    <span className="font-mono uppercase text-foreground">{emailStatus?.provider || "unconfigured"}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span>From Address:</span>
                    <span className="font-mono text-foreground">{emailStatus?.fromAddress || "export@trishulmetal.com"}</span>
                  </div>
                  {emailStatus?.smtpHost ? (
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span>SMTP Host:</span>
                      <span className="font-mono text-foreground">{emailStatus.smtpHost}</span>
                    </div>
                  ) : null}
                </div>
                {!emailStatus?.configured && (
                  <div className="mt-4 rounded-sm border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-300">
                    <p className="font-semibold text-amber-200">Real email delivery requires environment variables in Vercel:</p>
                    <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-[10px] text-amber-300/90 font-mono">
                      <li>Option A: RESEND_API_KEY (Recommended)</li>
                      <li>Option B: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* ======================================================== */}
      {/* RFQ DETAIL MODAL (ADMIN)                                 */}
      {/* ======================================================== */}
      {selectedRfq ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-primary">{selectedRfq.reference}</span>
                  {getRfqStatusBadge(selectedRfq.status)}
                </div>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  Submitted: {formatKolkataTime(selectedRfq.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRfq(null)}
                className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Admin Action & Status Updater */}
            <div className="mt-4 rounded-md border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-mono">
                  Manage Request Status &amp; Customer Response
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Status:</span>
                  <select
                    value={adminStatusDraft}
                    onChange={(e) => setAdminStatusDraft(e.target.value)}
                    className="rounded border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground outline-none focus:border-primary"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Quotation Prepared">Quotation Prepared</option>
                    <option value="Quotation Sent">Quotation Sent</option>
                    <option value="Awaiting Customer Response">Awaiting Customer Response</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {/* Customer Response */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-medium text-foreground">
                    Customer-Facing Response / Reply:
                  </label>
                  {selectedRfq.admin_response ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteModalError(null);
                        setDeleteTarget({
                          kind: "rfq_response",
                          id: selectedRfq.id,
                          recordTitle: `Admin Response on ${selectedRfq.reference}`,
                          recordType: "Saved Admin Response",
                          safetyNote:
                            "Deletes only the saved Customer-Facing Admin Response message. The customer's original RFQ, items, attachments, and account remain untouched.",
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                      Delete Response
                    </button>
                  ) : null}
                </div>
                <textarea
                  value={adminResponseDraft}
                  onChange={(e) => setAdminResponseDraft(e.target.value)}
                  placeholder="Type official response to customer (pricing, delivery time, material specifications)..."
                  rows={3}
                  className="w-full rounded border border-border bg-card p-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                />
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="notifyCustomerCheckbox"
                    checked={notifyCustomerDraft}
                    onChange={(e) => setNotifyCustomerDraft(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary"
                  />
                  <label htmlFor="notifyCustomerCheckbox" className="text-xs text-muted-foreground select-none cursor-pointer">
                    Send branded email notification to customer on update ({selectedRfq.email})
                  </label>
                </div>
              </div>

              {/* Internal Staff Notes */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-foreground">
                    Internal Private Notes:
                  </label>
                  <span className="text-[10px] text-amber-500 font-mono">
                    Staff Only — Never sent to customer
                  </span>
                </div>
                <textarea
                  value={adminNotesDraft}
                  onChange={(e) => setAdminNotesDraft(e.target.value)}
                  placeholder="Private notes (supplier costs, dispatch remarks, mill certificates)..."
                  rows={2}
                  className="w-full rounded border border-border bg-card/60 p-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                />
              </div>

              {/* Action Buttons & Feedback */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/50">
                <div className="text-xs">
                  {rfqActionMessage ? (
                    <span className="text-emerald-400 font-medium inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {rfqActionMessage}
                    </span>
                  ) : null}
                  {rfqActionError ? (
                    <span className="text-red-400 font-medium inline-flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {rfqActionError}
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={savingRfqAction}
                  onClick={handleSaveRfqDetails}
                  className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition disabled:opacity-50"
                >
                  {savingRfqAction ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Save &amp; Update Request
                </button>
              </div>
            </div>

            {/* Customer Details */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-sm border border-border/60 bg-muted/10 p-3 text-xs">
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Customer Name:</span>
                <span className="font-medium text-foreground">{selectedRfq.contact_name || "—"}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Company:</span>
                <span className="font-medium text-foreground">{selectedRfq.company || "—"}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Work Email:</span>
                <span className="font-medium text-foreground">{selectedRfq.email}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Phone Number:</span>
                <span className="font-medium text-foreground">{selectedRfq.phone || "—"}</span>
              </div>
              {selectedRfq.incoterm ? (
                <div>
                  <span className="block font-mono text-[10px] uppercase text-muted-foreground">Incoterm:</span>
                  <span className="font-medium text-foreground">{selectedRfq.incoterm}</span>
                </div>
              ) : null}
              {selectedRfq.delivery_port ? (
                <div>
                  <span className="block font-mono text-[10px] uppercase text-muted-foreground">Destination Port:</span>
                  <span className="font-medium text-foreground">{selectedRfq.delivery_port}</span>
                </div>
              ) : null}
              {selectedRfq.target_lead_time ? (
                <div>
                  <span className="block font-mono text-[10px] uppercase text-muted-foreground">Required Delivery:</span>
                  <span className="font-medium text-foreground">{selectedRfq.target_lead_time}</span>
                </div>
              ) : null}
              {selectedRfq.certification ? (
                <div>
                  <span className="block font-mono text-[10px] uppercase text-muted-foreground">Certification:</span>
                  <span className="font-medium text-foreground">{selectedRfq.certification}</span>
                </div>
              ) : null}
            </div>

            {/* Line items */}
            <div className="mt-4">
              <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Line Items</h4>
              <div className="mt-2 divide-y divide-border rounded-sm border border-border bg-muted/10">
                {selectedRfq.items && selectedRfq.items.length > 0 ? (
                  selectedRfq.items.map((item, idx) => (
                    <div key={idx} className="p-3 text-xs">
                      <div className="flex items-baseline justify-between">
                        <span className="font-semibold text-foreground">
                          {idx + 1}. {item.product || "Custom Metal Product"}
                        </span>
                        <span className="font-mono font-bold text-primary">
                          {item.quantity ? `${item.quantity} ${item.unit || "pcs"}` : "Per MTO"}
                        </span>
                      </div>
                      <div className="mt-1 grid grid-cols-2 gap-2 text-muted-foreground sm:grid-cols-4">
                        {item.material ? <div>Grade: <span className="text-foreground">{item.material}</span></div> : null}
                        {item.size ? <div>Size: <span className="text-foreground">{item.size}</span></div> : null}
                        {item.rating ? <div>Rating: <span className="text-foreground">{item.rating}</span></div> : null}
                        {item.facing ? <div>Facing: <span className="text-foreground">{item.facing}</span></div> : null}
                        {item.cutLength ? <div>Cut: <span className="text-foreground">{item.cutLength}</span></div> : null}
                      </div>
                      {item.processing && item.processing.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.processing.map((proc, pIdx) => (
                            <span key={pIdx} className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                              {proc}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <div className="p-3 text-xs text-muted-foreground">Items logged in customer drawing / MTO.</div>
                )}
              </div>
            </div>

            {/* Customer Message */}
            {selectedRfq.message ? (
              <div className="mt-4">
                <span className="block font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Inquiry Notes &amp; Specifications
                </span>
                <p className="mt-1 rounded-sm border border-border bg-card/70 p-3 text-xs text-foreground whitespace-pre-wrap">
                  {selectedRfq.message}
                </p>
              </div>
            ) : null}

            {/* Testing */}
            {selectedRfq.testing && selectedRfq.testing.length > 0 ? (
              <div className="mt-4">
                <span className="block font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Testing Requirements
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {selectedRfq.testing.map((test, tIdx) => (
                    <span key={tIdx} className="rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                      {test}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Original Uploaded Customer Attachments */}
            {selectedRfq.attachments && selectedRfq.attachments.length > 0 ? (
              <div className="mt-4">
                <span className="block font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Customer Uploaded Attachments ({selectedRfq.attachments.length})
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {selectedRfq.attachments.map((att, idx) => {
                    const isPdf = att.name.toLowerCase().endsWith(".pdf");
                    const key = `${selectedRfq.id}:${idx}`;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!att.hasData || loadingRfqAttKey === key}
                        onClick={async () => {
                          setLoadingRfqAttKey(key);
                          try {
                            const blob = await api.admin.getRfqAttachmentBlob(selectedRfq.id, idx, isPdf);
                            if (isPdf) {
                              setAdminDocPreview({ blob, fileName: att.name, title: `Attachment — ${att.name}` });
                            } else {
                              triggerBlobDownload(blob, att.name);
                            }
                          } catch (err: any) {
                            setRfqActionError(err?.message || `Failed to download ${att.name}`);
                          } finally {
                            setLoadingRfqAttKey(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:bg-primary/5 disabled:opacity-50"
                      >
                        <Paperclip className="h-3.5 w-3.5 text-primary" />
                        <span>{att.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          ({Math.max(1, Math.round((att.size || 0) / 1024))} KB)
                        </span>
                        <Download className="h-3 w-3 text-muted-foreground" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Sent Quotations & Documents Linked to this RFQ */}
            {documents.some((d) => d.rfq_id === selectedRfq.id) ? (
              <div className="mt-4 rounded-sm border border-primary/20 bg-primary/5 p-3">
                <span className="block font-mono text-xs uppercase tracking-wider text-primary font-semibold">
                  Sent Quotations &amp; Documents for {selectedRfq.reference}
                </span>
                <div className="mt-2 space-y-1.5">
                  {documents
                    .filter((d) => d.rfq_id === selectedRfq.id)
                    .map((doc) => (
                      <div
                        key={doc.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-card px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground">{doc.title}</span>{" "}
                          <span className="font-mono text-[10px] text-muted-foreground">
                            ({doc.reference_number || doc.document_type} • v{doc.version})
                          </span>
                          {doc.doc_kind === "quotation" && doc.is_latest ? (
                            <span className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                              Latest
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const blob = await api.admin.getDocumentBlob(doc.id, true);
                                setAdminDocPreview({ blob, fileName: doc.file_name, title: doc.title });
                              } catch (err: any) {
                                setRfqActionError(err?.message || "Failed to load document preview.");
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                          >
                            <Eye className="h-3 w-3 text-primary" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const blob = await api.admin.getDocumentBlob(doc.id, false);
                                triggerBlobDownload(blob, doc.file_name);
                              } catch (err: any) {
                                setRfqActionError(err?.message || "Failed to download document.");
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                          >
                            <Download className="h-3 w-3" />
                            Download
                          </button>
                          <button
                            type="button"
                            disabled={deletingDocumentId === doc.id}
                            onClick={() =>
                              handleRequestDeleteDocument({
                                id: doc.id,
                                label: `${doc.title}${doc.reference_number ? ` (${doc.reference_number})` : ""}${
                                  doc.doc_kind === "quotation" ? ` v${doc.version || 1}` : ""
                                }`,
                                docKind: doc.doc_kind,
                                customerLabel: doc.customer_name || doc.customer_email,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            {/* Request Activity History & Audit Log */}
            <div className="mt-5 border-t border-border pt-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Activity History &amp; Audit Trail
                </h4>
                {loadingRfqHistory ? (
                  <span className="text-[10px] text-muted-foreground animate-pulse">Loading audit trail...</span>
                ) : null}
              </div>

              {rfqHistory.length === 0 && !loadingRfqHistory ? (
                <div className="rounded border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                  No activity records logged for this inquiry yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {rfqHistory.map((act) => (
                    <div
                      key={act.id}
                      className={`rounded border p-2.5 text-xs ${
                        act.is_internal
                          ? "border-amber-500/30 bg-amber-500/5"
                          : "border-border bg-card/60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <div className="flex items-center gap-1.5 font-medium">
                          <span className="font-semibold text-foreground">
                            {act.actor_name || (act.actor_type === "admin" ? "Admin Staff" : act.actor_type === "system" ? "System" : "Customer")}
                          </span>
                          <span className="text-muted-foreground">•</span>
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase font-mono text-muted-foreground">
                            {act.action}
                          </span>
                          {act.is_internal ? (
                            <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
                              Internal
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {formatKolkataTime(act.created_at)}
                          </span>
                          {!(act.actor_type === "customer" && act.action === "SUBMITTED") ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteModalError(null);
                                setDeleteTarget({
                                  kind: "rfq_history",
                                  id: selectedRfq.id,
                                  secondaryId: act.id,
                                  recordTitle: `${act.action} entry on ${selectedRfq.reference}`,
                                  recordType: "Admin Response / Activity Log Entry",
                                  safetyNote:
                                    "Deletes this individual response/activity log entry without deleting the customer's RFQ or original submission.",
                                });
                              }}
                              className="rounded p-0.5 text-muted-foreground hover:text-red-400"
                              title="Delete response/activity entry"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {act.old_status && act.new_status && act.old_status !== act.new_status ? (
                        <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                          <span className="text-muted-foreground">Status changed:</span>
                          <span className="font-medium text-foreground">{act.old_status}</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="font-semibold text-primary">{act.new_status}</span>
                        </div>
                      ) : null}

                      {act.message ? (
                        <p className="mt-1 text-xs text-foreground/90 whitespace-pre-wrap rounded bg-muted/20 p-1.5">
                          {act.message}
                        </p>
                      ) : null}

                      {/* Email Notification Status */}
                      {!act.is_internal && act.action !== "SUBMITTED" ? (
                        <div className="mt-1.5 flex items-center justify-between text-[11px] pt-1 border-t border-border/40">
                          {act.email_sent ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-medium text-[10px]">
                              <CheckCircle2 className="h-3 w-3" />
                              Customer Email Sent
                            </span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-zinc-400 text-[10px]">
                                <AlertCircle className="h-3 w-3" />
                                Email Not Dispatched
                              </span>
                              <button
                                type="button"
                                disabled={retryingNotification}
                                onClick={handleRetryNotification}
                                className="text-[10px] font-medium text-primary hover:underline inline-flex items-center gap-0.5"
                              >
                                {retryingNotification ? "Retrying..." : "Retry Email"}
                              </button>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deletingRfqId === selectedRfq.id}
                  onClick={() => handleDeleteRfq(selectedRfq.id, selectedRfq.reference)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500 hover:text-white transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Inquiry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matchedCustomer = customers.find(
                      (c) => (c.email || "").toLowerCase() === (selectedRfq.email || "").toLowerCase()
                    );
                    const cid = (selectedRfq as any).customer_id || matchedCustomer?.id || null;
                    setQuotationBuilderContext({
                      customerId: cid,
                      rfq: selectedRfq,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Prepare / Send Quotation PDF
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRfq(null)}
                className="rounded-sm border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ======================================================== */}
      {/* CUSTOMER DETAILS & INQUIRY HISTORY MODAL                 */}
      {/* ======================================================== */}
      {selectedCustomer ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{selectedCustomer.full_name}</h3>
                <p className="font-mono text-xs text-muted-foreground">{selectedCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Profile Overview */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-sm border border-border bg-muted/20 p-4 text-xs">
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Phone Number:</span>
                <span className="font-medium text-foreground">{selectedCustomer.phone || "Not provided"}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Company:</span>
                <span className="font-medium text-foreground">{selectedCustomer.company || "Not provided"}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Login Method:</span>
                <span className="font-medium capitalize text-foreground">{selectedCustomer.login_method}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Account Status:</span>
                <span className="font-medium capitalize text-foreground">{selectedCustomer.status}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Registration Date (IST):</span>
                <span className="font-mono text-muted-foreground">{formatKolkataTime(selectedCustomer.created_at)}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">Last Login (IST):</span>
                <span className="font-mono text-muted-foreground">{formatKolkataTime(selectedCustomer.last_login_at)}</span>
              </div>
            </div>

            {/* Customer Inquiries History */}
            <div className="mt-5">
              <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Inquiry &amp; RFQ History ({customerHistory.length})
              </h4>

              {loadingCustomerHistory ? (
                <div className="mt-2 flex items-center justify-center py-6 text-xs text-muted-foreground">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2" />
                  Loading inquiry history…
                </div>
              ) : customerHistory.length === 0 ? (
                <div className="mt-2 rounded-sm border border-border p-4 text-center text-xs text-muted-foreground">
                  No RFQ inquiries submitted by this customer yet.
                </div>
              ) : (
                <div className="mt-2 divide-y divide-border rounded-sm border border-border bg-muted/10">
                  {customerHistory.map((q) => {
                    const firstItem = q.items?.[0] || {};
                    return (
                      <div key={q.id} className="flex items-center justify-between p-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-primary">{q.reference}</span>
                            {getRfqStatusBadge(q.status)}
                          </div>
                          <div className="mt-0.5 text-muted-foreground">
                            {firstItem.product || "Custom Metal Product"}{" "}
                            {firstItem.material ? `(${firstItem.material})` : ""}
                            {firstItem.quantity ? ` • ${firstItem.quantity} ${firstItem.unit || "pcs"}` : ""}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            Submitted: {formatKolkataTime(q.created_at)}
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(null);
                              setSelectedRfq(q);
                            }}
                            className="rounded border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                          >
                            View RFQ
                          </button>
                          <button
                            type="button"
                            disabled={deletingRfqId === q.id}
                            onClick={() => handleDeleteRfq(q.id, q.reference)}
                            className="rounded border border-border bg-card px-2 py-1 text-xs font-medium text-muted-foreground hover:border-red-500/50 hover:text-red-400"
                            title="Delete enquiry"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
              <button
                type="button"
                onClick={() => handleDeleteCustomer(selectedCustomer.id, selectedCustomer.email, selectedCustomer.full_name)}
                disabled={deletingCustomerId === selectedCustomer.id}
                className="inline-flex items-center gap-1.5 rounded-sm border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                title="Permanently delete this customer account"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Customer
              </button>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-sm border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ======================================================== */}
      {/* EDIT CUSTOMER CONTACT MODAL                              */}
      {/* ======================================================== */}
      {editingCustomer ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-md border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-base font-bold text-foreground">Edit Customer Contact</h3>
                <p className="font-mono text-xs text-muted-foreground">{editingCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError ? (
              <div className="mt-4 flex items-center gap-2 rounded-sm border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{editError}</span>
              </div>
            ) : null}

            <form onSubmit={handleSaveCustomer} className="mt-4 space-y-4">
              <div>
                <label className="font-mono text-xs uppercase text-muted-foreground">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="font-mono text-xs uppercase text-muted-foreground">Work Email Address *</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="font-mono text-xs uppercase text-muted-foreground">Phone / Mobile Number</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+91 98200 12345"
                  className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="font-mono text-xs uppercase text-muted-foreground">Company / Organization</label>
                <input
                  type="text"
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="font-mono text-xs uppercase text-muted-foreground">Account Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as "active" | "inactive")}
                  className="mt-1.5 w-full rounded-sm border border-border bg-card px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => handleDeleteCustomer(editingCustomer.id, editingCustomer.email, editingCustomer.full_name)}
                  disabled={deletingCustomerId === editingCustomer.id}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                  title="Permanently delete this customer account"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Customer
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCustomer(null)}
                    className="rounded-sm border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editBusy}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow transition hover:opacity-90 disabled:opacity-50"
                  >
                    {editBusy ? "Saving…" : "Save Contact Info"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* ======================================================== */}
      {/* COMMERCIAL QUOTATION BUILDER MODAL                       */}
      {/* ======================================================== */}
      {quotationBuilderContext ? (
        <QuotationBuilderModal
          customers={customers}
          initialCustomerId={quotationBuilderContext.customerId}
          initialRfq={quotationBuilderContext.rfq}
          revisionFromDoc={quotationBuilderContext.revisionFromDoc}
          onClose={() => setQuotationBuilderContext(null)}
          onSuccess={async (result) => {
            setQuotationBuilderContext(null);
            setAdminQuotationToast(result.message);
            if (result.rfqStatus && selectedRfq && result.document.rfq_id === selectedRfq.id) {
              setSelectedRfq((prev) => (prev ? { ...prev, status: result.rfqStatus! } : prev));
              setAdminStatusDraft(result.rfqStatus);
            }
            await fetchAdminData();
          }}
        />
      ) : null}

      {/* ======================================================== */}
      {/* PDF PREVIEW MODAL                                        */}
      {/* ======================================================== */}
      {adminDocPreview ? (
        <PdfPreviewModal
          blob={adminDocPreview.blob}
          fileName={adminDocPreview.fileName}
          title={adminDocPreview.title}
          onClose={() => setAdminDocPreview(null)}
        />
      ) : null}

      {/* ======================================================== */}
      {/* UNIFIED DELETE CONFIRMATION DIALOG                       */}
      {/* ======================================================== */}
      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        recordTitle={deleteTarget?.recordTitle || ""}
        recordType={deleteTarget?.recordType}
        safetyNote={deleteTarget?.safetyNote}
        errorMessage={deleteModalError}
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) {
            setDeleteTarget(null);
            setDeleteModalError(null);
          }
        }}
        onConfirm={executeConfirmedDelete}
      />
    </div>
  );
}
