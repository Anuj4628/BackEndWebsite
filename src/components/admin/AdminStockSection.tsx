import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit2,
  ExternalLink,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { StockRow } from "@/lib/stock.functions";
import { materials } from "@/data/materials";
import { productTypes } from "@/data/products";

const STANDARD_CATEGORIES = [
  "Flanges",
  "Buttweld Fittings",
  "Forged Fittings",
  "Pipes & Tubes",
  "Bars",
  "Sheets, Plates & Coils",
  "PVC / UPVC / CPVC Piping",
];

const STATUS_OPTIONS = [
  { value: "ready", label: "Ready Stock" },
  { value: "limited", label: "Limited Quantity" },
  { value: "indent", label: "Made to Order / Indent" },
  { value: "on_order", label: "Incoming Stock" },
  { value: "out_of_stock", label: "Out of Stock" },
] as const;

const UNIT_OPTIONS = ["pcs", "m", "ft", "kg", "MT", "sheets", "lengths", "sets"];

const statusBadgeStyle: Record<string, string> = {
  ready: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
  limited: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  indent: "border-border bg-muted/30 text-muted-foreground",
  on_order: "border-sky-500/40 bg-sky-500/10 text-sky-400",
  out_of_stock: "border-red-500/40 bg-red-500/10 text-red-400",
};

function formatIstDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return (
    d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " IST"
  );
}

function todayIstDate(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export interface StockLastUpdateMeta {
  at: string | null;
  byName: string | null;
  byEmail: string | null;
  action: string;
  details: string | null;
}

export interface StockAuditLogItem {
  id: string;
  admin_email: string;
  action: string;
  target_id: string | null;
  details: string | null;
  created_at: string;
}

interface AdminStockSectionProps {
  stockItems: StockRow[];
  loadingStock: boolean;
  recentLogs: StockAuditLogItem[];
  lastUpdate: StockLastUpdateMeta | null;
  deletingStockId?: string | null;
  onRefreshStock: () => Promise<void> | void;
  onRequestDeleteStock: (item: StockRow) => void;
}

interface StockFormState {
  category: string;
  grade: string;
  grade_slug: string;
  product: string;
  product_slug: string;
  size: string;
  rating: string;
  spec: string;
  quantity: string;
  unit: string;
  location: string;
  status: string;
  heat_ref: string;
  remarks: string;
  verified_on: string;
}

const emptyFormState = (): StockFormState => ({
  category: "Flanges",
  grade: "",
  grade_slug: "",
  product: "",
  product_slug: "",
  size: "",
  rating: "",
  spec: "",
  quantity: "0",
  unit: "pcs",
  location: "Kalamboli, Navi Mumbai",
  status: "ready",
  heat_ref: "",
  remarks: "",
  verified_on: todayIstDate(),
});

export function AdminStockSection({
  stockItems,
  loadingStock,
  recentLogs,
  lastUpdate,
  deletingStockId,
  onRefreshStock,
  onRequestDeleteStock,
}: AdminStockSectionProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add / Edit Modal state
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [editingItem, setEditingItem] = useState<StockRow | null>(null);
  const [form, setForm] = useState<StockFormState>(emptyFormState);
  const [saveBusy, setSaveBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(STANDARD_CATEGORIES);
    for (const row of stockItems) {
      if (row.category) set.add(row.category);
    }
    return Array.from(set).sort();
  }, [stockItems]);

  const counts = useMemo(() => {
    let ready = 0;
    let limited = 0;
    let outOrIndent = 0;
    for (const row of stockItems) {
      if (row.status === "ready") ready += 1;
      else if (row.status === "limited") limited += 1;
      else outOrIndent += 1;
    }
    return { total: stockItems.length, ready, limited, outOrIndent };
  }, [stockItems]);

  const normalizedCategoryOf = (item: StockRow) => (item.category || "").trim() || "Uncategorised";

  const categorySummaries = useMemo(() => {
    const order = [...STANDARD_CATEGORIES];
    const extraSet = new Set<string>();
    for (const row of stockItems) {
      const c = normalizedCategoryOf(row);
      if (!order.includes(c)) extraSet.add(c);
    }
    const allCats = [...order, ...Array.from(extraSet).sort()];

    return allCats
      .map((cat) => {
        const rows = stockItems.filter((r) => normalizedCategoryOf(r) === cat);
        const ready = rows.filter((r) => r.status === "ready").length;
        return { name: cat, total: rows.length, ready };
      })
      .filter((entry) => entry.total > 0 || STANDARD_CATEGORIES.includes(entry.name));
  }, [stockItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const words = q ? q.replace(/[,;]/g, " ").split(/\s+/).filter(Boolean) : [];

    return stockItems.filter((item) => {
      if (categoryFilter !== "all" && normalizedCategoryOf(item) !== categoryFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (words.length === 0) return true;

      const haystack = [
        item.grade,
        item.grade_slug ?? "",
        item.product,
        item.category,
        item.size,
        item.rating ?? "",
        item.spec,
        item.location,
        item.heat_ref ?? "",
        item.remarks ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
  }, [stockItems, search, categoryFilter, statusFilter]);

  const groupedFilteredItems = useMemo(() => {
    const groups = new Map<string, StockRow[]>();
    for (const item of filteredItems) {
      const cat = normalizedCategoryOf(item);
      const list = groups.get(cat);
      if (list) list.push(item);
      else groups.set(cat, [item]);
    }
    const orderedEntries: { category: string; items: StockRow[] }[] = [];
    for (const cat of STANDARD_CATEGORIES) {
      const items = groups.get(cat);
      if (items && items.length > 0) {
        orderedEntries.push({ category: cat, items });
        groups.delete(cat);
      }
    }
    for (const [category, items] of Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
      orderedEntries.push({ category, items });
    }
    return orderedEntries;
  }, [filteredItems]);

  const openAddModal = () => {
    setFormError(null);
    setEditingItem(null);
    const next = emptyFormState();
    if (categoryFilter !== "all" && categoryFilter !== "Uncategorised") {
      next.category = categoryFilter;
    }
    setForm(next);
    setModalMode("add");
  };

  const openEditModal = (item: StockRow) => {
    setFormError(null);
    setEditingItem(item);
    setForm({
      category: item.category || "Flanges",
      grade: item.grade || "",
      grade_slug: item.grade_slug || "",
      product: item.product || "",
      product_slug: item.product_slug || "",
      size: item.size || "",
      rating: item.rating || "",
      spec: item.spec || "",
      quantity: String(item.quantity ?? 0),
      unit: item.unit || "pcs",
      location: item.location || "Kalamboli, Navi Mumbai",
      status: item.status || "ready",
      heat_ref: item.heat_ref || "",
      remarks: item.remarks || "",
      verified_on: item.verified_on || todayIstDate(),
    });
    setModalMode("edit");
  };

  const handleGradeChange = (val: string) => {
    const matched = materials.find(
      (m) => m.name.toLowerCase() === val.trim().toLowerCase() || m.slug === val.trim().toLowerCase()
    );
    setForm((prev) => ({
      ...prev,
      grade: val,
      grade_slug: matched ? matched.slug : prev.grade_slug,
    }));
  };

  const handleProductChange = (val: string) => {
    const matched = productTypes.find(
      (p) => p.name.toLowerCase() === val.trim().toLowerCase() || p.slug === val.trim().toLowerCase()
    );
    setForm((prev) => ({
      ...prev,
      product: val,
      product_slug: matched ? matched.slug : prev.product_slug,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveBusy) return;
    setFormError(null);

    if (!form.category.trim()) {
      setFormError("Category is required.");
      return;
    }
    if (!form.grade.trim()) {
      setFormError("Material grade is required.");
      return;
    }
    if (!form.product.trim()) {
      setFormError("Product form / item description is required.");
      return;
    }
    if (!form.size.trim()) {
      setFormError("Size / nominal dimension is required.");
      return;
    }

    const qtyNum = Number(form.quantity);
    if (!Number.isFinite(qtyNum) || qtyNum < 0) {
      setFormError("Quantity must be a valid non-negative number.");
      return;
    }

    const payload = {
      category: form.category.trim(),
      grade: form.grade.trim(),
      grade_slug: form.grade_slug.trim() || null,
      product: form.product.trim(),
      product_slug: form.product_slug.trim() || null,
      size: form.size.trim(),
      rating: form.rating.trim() || null,
      spec: form.spec.trim() || "ASTM / ASME",
      quantity: qtyNum,
      unit: form.unit.trim() || "pcs",
      location: form.location.trim() || "Kalamboli, Navi Mumbai",
      status: form.status,
      heat_ref: form.heat_ref.trim() || null,
      remarks: form.remarks.trim() || null,
      verified_on: form.verified_on.trim() || todayIstDate(),
    };

    setSaveBusy(true);
    try {
      if (modalMode === "edit" && editingItem) {
        await api.admin.updateStock(editingItem.id, payload);
        setFeedbackBanner({
          type: "success",
          text: `Updated "${payload.grade} ${payload.product} (${payload.size})" — live /stock feed synchronized.`,
        });
      } else {
        await api.admin.addStock(payload);
        setFeedbackBanner({
          type: "success",
          text: `Added "${payload.grade} ${payload.product} (${payload.size})" to live warehouse stock.`,
        });
      }

      setModalMode(null);
      setEditingItem(null);
      await Promise.all([
        Promise.resolve(onRefreshStock()),
        queryClient.invalidateQueries({ queryKey: ["stock-items"] }),
      ]);
    } catch (err: any) {
      const msg = err?.data?.error || err?.message || "Failed to save stock item.";
      setFormError(msg);
    } finally {
      setSaveBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Manage Live Stock</h1>
          <p className="text-xs text-muted-foreground">
            Add, update, or remove Kalamboli warehouse inventory synced directly with the public Live Stock page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/stock"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-sm border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public /stock
          </Link>
          <button
            type="button"
            onClick={() => void onRefreshStock()}
            disabled={loadingStock}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingStock ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Stock Item
          </button>
        </div>
      </div>

      {feedbackBanner ? (
        <div
          className={`flex items-center justify-between gap-3 rounded-sm border px-4 py-3 text-xs ${
            feedbackBanner.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackBanner.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Dismiss stock message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Summary Cards + Last Updated Status Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-panel rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[11px] uppercase tracking-wider">Total Lines</span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{counts.total}</p>
        </div>
        <div className="surface-panel rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[11px] uppercase tracking-wider">Ready Stock</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-400">{counts.ready}</p>
        </div>
        <div className="surface-panel rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[11px] uppercase tracking-wider">Limited Qty</span>
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-400">{counts.limited}</p>
        </div>
        <div className="surface-panel rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[11px] uppercase tracking-wider">Last Stock Update</span>
            <Clock className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-xs font-semibold text-foreground truncate">
            {lastUpdate?.at ? formatIstDateTime(lastUpdate.at) : "Initial Seed"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground truncate">
            {lastUpdate?.byName || lastUpdate?.byEmail || "No manual edits logged yet"}
          </p>
        </div>
      </div>

      {/* Product-Wise Category Navigation */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Browse by Product Category
          </h2>
          {categoryFilter !== "all" ? (
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className="inline-flex items-center gap-1 rounded-sm border border-border px-2.5 py-1 text-[11px] font-medium text-primary hover:border-primary/50 hover:bg-primary/5 transition-colors"
            >
              ← Back to All Categories
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
              categoryFilter === "all"
                ? "border-primary bg-primary/10 text-foreground shadow-sm"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            }`}
          >
            <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
              Overview
            </span>
            <span className="mt-1 text-xs font-semibold text-foreground">All Products</span>
            <span className="mt-0.5 text-[11px] text-muted-foreground">
              {stockItems.length} {stockItems.length === 1 ? "item" : "items"} · {counts.ready} ready
            </span>
          </button>

          {categorySummaries.map((cat) => {
            const active = categoryFilter === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setCategoryFilter(cat.name)}
                className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-foreground shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <span className={`font-mono text-[10px] uppercase tracking-wider ${active ? "text-primary" : "text-muted-foreground"}`}>
                  {cat.total} {cat.total === 1 ? "line" : "lines"}
                </span>
                <span className="mt-1 text-xs font-semibold text-foreground leading-snug">
                  {cat.name}
                </span>
                <span className="mt-0.5 text-[11px] text-muted-foreground">
                  {cat.ready} ready stock
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              categoryFilter === "all"
                ? "Search grade, product, size, spec, heat…"
                : `Search inside ${categoryFilter}…`
            }
            className="w-full rounded-sm border border-border bg-background pl-9 pr-8 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear stock search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
        >
          <option value="all">All Categories ({stockItems.length})</option>
          {categorySummaries.map((cat) => (
            <option key={cat.name} value={cat.name}>
              {cat.name} ({cat.total})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
          >
            <option value="all">All Availability</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {(search || categoryFilter !== "all" || statusFilter !== "all") ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setStatusFilter("all");
              }}
              className="inline-flex items-center gap-1 rounded-sm border border-border px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground"
              title="Reset filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Stock Table (Grouped by Category) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-xs">
          <span className="text-muted-foreground">
            {categoryFilter === "all" ? (
              <>
                Showing <strong className="text-foreground">{filteredItems.length}</strong> of{" "}
                <strong className="text-foreground">{stockItems.length}</strong> entries across{" "}
                <strong className="text-foreground">{groupedFilteredItems.length}</strong>{" "}
                {groupedFilteredItems.length === 1 ? "category" : "categories"}
              </>
            ) : (
              <>
                Category: <strong className="text-primary">{categoryFilter}</strong> —{" "}
                <strong className="text-foreground">{filteredItems.length}</strong>{" "}
                {filteredItems.length === 1 ? "entry" : "entries"}
              </>
            )}
          </span>
          <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Updates sync immediately to /stock
          </span>
        </div>

        {loadingStock ? (
          <div className="surface-panel flex items-center justify-center gap-2 rounded-md border border-border bg-card p-10 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Loading warehouse stock records…
          </div>
        ) : groupedFilteredItems.length === 0 ? (
          <div className="surface-panel rounded-md border border-border bg-card p-10 text-center text-xs text-muted-foreground">
            No stock records match your current search or filters.
          </div>
        ) : (
          groupedFilteredItems.map((group) => (
            <div
              key={group.category}
              className="surface-panel rounded-md border border-border bg-card shadow-sm overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-primary shrink-0" />
                  <h3 className="text-sm font-bold text-foreground">{group.category}</h3>
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    {group.items.length} {group.items.length === 1 ? "item" : "items"}
                  </span>
                </div>
                {categoryFilter === "all" ? (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(group.category)}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Focus category →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className="text-[11px] font-medium text-muted-foreground hover:text-primary"
                  >
                    Show all categories
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                      <th className="px-4 py-2.5">Grade</th>
                      <th className="px-4 py-2.5">Product &amp; Spec</th>
                      <th className="px-4 py-2.5">Size / Rating</th>
                      <th className="px-4 py-2.5">Qty &amp; Unit</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Updated / Heat</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {group.items.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 align-top">
                          <div className="font-semibold text-foreground">{item.grade}</div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="font-medium text-foreground">{item.product}</div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">{item.spec}</div>
                          {item.remarks ? (
                            <div className="mt-1 text-[11px] italic text-primary/90">Note: {item.remarks}</div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 align-top font-mono text-[11px]">
                          <div className="text-foreground">{item.size}</div>
                          <div className="text-muted-foreground">{item.rating || "—"}</div>
                        </td>
                        <td className="px-4 py-3 align-top font-mono font-semibold text-foreground">
                          {Number(item.quantity).toLocaleString()} {item.unit}
                          <div className="mt-0.5 font-sans text-[10px] font-normal text-muted-foreground">
                            {item.location}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <span
                            className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                              statusBadgeStyle[item.status] ?? statusBadgeStyle["indent"]
                            }`}
                          >
                            {item.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top text-[11px] text-muted-foreground">
                          <div>Verified: {item.verified_on || "—"}</div>
                          {item.heat_ref ? <div className="font-mono">Heat: {item.heat_ref}</div> : null}
                          {item.updated_by_admin_name || item.updated_at ? (
                            <div className="mt-0.5 text-[10px] text-zinc-400">
                              {item.updated_by_admin_name || "Admin"}
                              {item.updated_at ? ` · ${formatIstDateTime(item.updated_at)}` : ""}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 align-top text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 rounded-sm border border-border px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:border-primary/50 hover:text-primary"
                              title="Edit stock item"
                            >
                              <Edit2 className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestDeleteStock(item)}
                              disabled={deletingStockId === item.id}
                              className="inline-flex items-center gap-1 rounded-sm border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                              title="Delete stock item"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Stock Audit Log */}
      {recentLogs.length > 0 ? (
        <div className="surface-panel rounded-md border border-border bg-card p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Stock Update Log
          </h2>
          <div className="mt-3 divide-y divide-border/50 text-xs">
            {recentLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="mr-2 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    {log.action}
                  </span>
                  <span className="text-foreground">{log.details || "Stock updated"}</span>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {log.admin_email} · {formatIstDateTime(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Add / Edit Stock Modal */}
      {modalMode ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {modalMode === "edit" ? "Edit Stock Entry" : "Add New Stock Item"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Changes publish immediately to the public /stock inventory page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saveBusy && setModalMode(null)}
                className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
                aria-label="Close stock modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError ? (
              <div className="mt-4 flex items-center gap-2 rounded-sm border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-medium text-foreground">Category *</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Material Grade *</span>
                  <input
                    required
                    list="admin-stock-grade-options"
                    value={form.grade}
                    onChange={(e) => handleGradeChange(e.target.value)}
                    placeholder="e.g. Inconel 625, SS 316 / 316L, Duplex 2205"
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                  <datalist id="admin-stock-grade-options">
                    {materials.map((m) => (
                      <option key={m.slug} value={m.name} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-medium text-foreground">Product Form / Item Name *</span>
                  <input
                    required
                    list="admin-stock-product-options"
                    value={form.product}
                    onChange={(e) => handleProductChange(e.target.value)}
                    placeholder="e.g. Weld Neck Flanges, Seamless Pipe, Round Bar"
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                  <datalist id="admin-stock-product-options">
                    {productTypes.map((p) => (
                      <option key={p.slug} value={p.name} />
                    ))}
                  </datalist>
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Size / Nominal Dimensions *</span>
                  <input
                    required
                    value={form.size}
                    onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))}
                    placeholder='e.g. NPS 6, DN150, 50 mm OD × 6 m'
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-medium text-foreground">Class / Schedule / Thickness</span>
                  <input
                    value={form.rating}
                    onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
                    placeholder="e.g. Class 300 RF, SCH 40S, 12 mm thk"
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Specification / Standard</span>
                  <input
                    value={form.spec}
                    onChange={(e) => setForm((f) => ({ ...f, spec: e.target.value }))}
                    placeholder="e.g. ASTM A182 F316/316L · ASME B16.5"
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="font-medium text-foreground">Available Quantity *</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Unit</span>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Availability Status</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="font-medium text-foreground">Warehouse Location</span>
                  <input
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="Kalamboli, Navi Mumbai"
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Heat / Lot Reference</span>
                  <input
                    value={form.heat_ref}
                    onChange={(e) => setForm((f) => ({ ...f, heat_ref: e.target.value }))}
                    placeholder="e.g. HT-825-4410"
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>

                <label className="block">
                  <span className="font-medium text-foreground">Verified Date</span>
                  <input
                    type="date"
                    value={form.verified_on}
                    onChange={(e) => setForm((f) => ({ ...f, verified_on: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-medium text-foreground">Remarks / Notes</span>
                <textarea
                  rows={2}
                  value={form.remarks}
                  onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
                  placeholder="Optional inspection notes, mill origin, or cutting remarks…"
                  className="mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                />
              </label>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  disabled={saveBusy}
                  onClick={() => setModalMode(null)}
                  className="rounded-sm border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveBusy}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow hover:opacity-90 disabled:opacity-50"
                >
                  {saveBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {saveBusy
                    ? "Saving…"
                    : modalMode === "edit"
                      ? "Save Changes"
                      : "Add to Live Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
