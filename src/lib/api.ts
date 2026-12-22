/**
 * Trishul Metals & Alloys - Unified API Client
 * Connects directly to Node.js / Express / SQLite backend
 */

export interface User {
  id: string;
  email: string;
  fullName: string;
  full_name?: string;
  company?: string | null;
  phone?: string | null;
  role: 'customer' | 'admin';
  status?: 'active' | 'inactive';
  login_method?: string;
  avatarUrl?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface AdminCustomerItem {
  id: string;
  email: string;
  full_name: string;
  company?: string | null;
  phone?: string | null;
  role: 'customer' | 'admin';
  status: 'active' | 'inactive';
  login_method: 'google' | 'password' | string;
  last_login_at?: string | null;
  created_at: string;
  rfq_count: number;
  orders_count: number;
  product_requests_count?: number;
  material_requests_count?: number;
  inquiries_count?: number;
}

export interface ProductRequestItem {
  id: string;
  product_id?: string | null;
  product_name: string;
  material?: string | null;
  size?: string | null;
  quantity: string;
  specification?: string | null;
  notes?: string | null;
  status: string;
  admin_response?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialRequestItem {
  id: string;
  material_id?: string | null;
  material_name: string;
  form?: string | null;
  quantity: string;
  specification?: string | null;
  notes?: string | null;
  status: string;
  admin_response?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface InquiryItem {
  id: string;
  subject: string;
  message: string;
  status: string;
  response?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerStats {
  productRequests: {
    total: number;
    pending: number;
    active: number;
  };
  materialRequests: {
    total: number;
    pending: number;
    active: number;
  };
  inquiries: {
    total: number;
    open: number;
  };
  summary: {
    totalRequests: number;
    pendingReview: number;
    openInquiries: number;
  };
}

export interface ActivityItem {
  id: string;
  type: 'product_request' | 'material_request' | 'inquiry';
  title: string;
  status: string;
  admin_response?: string | null;
  admin_notes?: string | null;
  created_at: string;
  detail?: string;
}

export interface CustomerOrder {
  id: string;
  order_number: string;
  title: string;
  description?: string | null;
  total_amount: number;
  currency: string;
  status: 'Processing' | 'Manufactured' | 'Inspection Ready' | 'Dispatched' | 'Delivered' | 'Cancelled';
  tracking_number?: string | null;
  delivery_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RfqInquiryItem {
  id: string;
  reference: string;
  confirmation_token?: string | null;
  company: string;
  contact_name: string;
  email: string;
  phone?: string | null;
  country?: string | null;
  incoterm?: string | null;
  delivery_port?: string | null;
  target_lead_time?: string | null;
  project_name?: string | null;
  message?: string | null;
  certification?: string | null;
  testing?: string[] | null;
  items: Array<{
    material?: string;
    product?: string;
    size?: string;
    rating?: string;
    facing?: string;
    quantity?: string;
    unit?: string;
    cutLength?: string;
    processing?: string[];
  }>;
  attachments?: Array<{ name: string; path?: string; size: number; type?: string; hasData?: boolean }> | null;
  status: string;
  admin_response?: string | null;
  admin_notes?: string | null;
  created_at: string;
}

export interface QuotationLineItem {
  description: string;
  materialGrade?: string;
  enquiryQty?: string;
  offeredQty: string | number;
  unit: string;
  theoWeight?: string | number;
  ratePerKg?: string | number;
  ratePerUnit?: string | number;
  manualTotal?: string | number;
  remarks?: string;
}

export interface QuotationPayload {
  customerId: string;
  rfqId?: string | null;
  rfqReference?: string | null;
  quotationNumber: string;
  quotationDate: string;
  currency: string;
  customerCompany?: string;
  customerAddress?: string;
  contactPerson?: string;
  customerEmail?: string;
  customerPhone?: string;
  materialGrade?: string;
  freightAmount?: number | string;
  packingAmount?: number | string;
  otherCharges?: number | string;
  taxRatePercent?: number | string;
  taxLabel?: string;
  taxNote?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  freightTerms?: string;
  validity?: string;
  technicalNotes?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  adminMessage?: string;
  rfqStatus?: string;
  saveOnly?: boolean;
  items: QuotationLineItem[];
}

export interface CustomerDocumentItem {
  id: string;
  customer_id: string;
  customer_email?: string;
  customer_name?: string | null;
  customer_company?: string | null;
  rfq_id?: string | null;
  rfq_reference?: string | null;
  batch_id?: string | null;
  doc_kind: 'document' | 'quotation' | string;
  document_type: string;
  title: string;
  reference_number?: string | null;
  version: number;
  is_latest: number | boolean;
  quotation_date?: string | null;
  currency?: string | null;
  total_amount?: number | null;
  quotation_payload?: Partial<QuotationPayload> | null;
  admin_message?: string | null;
  file_name: string;
  mime_type?: string;
  file_size: number;
  storage_driver?: string;
  file_sha256?: string | null;
  stored_ok?: number | boolean;
  email_status?: 'pending' | 'sent' | 'failed' | 'skipped' | string;
  email_provider?: string | null;
  email_message_id?: string | null;
  email_error?: string | null;
  email_sent_at?: string | null;
  sent_by_admin_id?: string | null;
  sent_by_admin_email?: string | null;
  sent_by_admin_name?: string | null;
  created_at: string;
  updated_at?: string;
}

export async function fetchAuthenticatedBinaryBlob(path: string, options: RequestInit = {}): Promise<Blob> {
  const headers = new Headers(options.headers || {});
  if (typeof window !== 'undefined') {
    try {
      const storedToken = localStorage.getItem('trishul_session_token');
      if (storedToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${storedToken}`);
      }
    } catch { }
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    const text = await response.text();
    let message = `Download failed with status ${response.status}`;
    try {
      const parsed = JSON.parse(text);
      if (parsed?.error || parsed?.message) message = parsed.error || parsed.message;
    } catch {
      if (text) message = text.slice(0, 200);
    }
    throw new ApiError(response.status, message);
  }

  return response.blob();
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Dual-resilience session restoration: Send Bearer token if stored in localStorage
  if (typeof window !== 'undefined') {
    try {
      const storedToken = localStorage.getItem('trishul_session_token');
      if (storedToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${storedToken}`);
      }
    } catch {
      // safe fallback if storage is restricted
    }
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include', // send and receive HTTP-only cookies
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    // If unauthorized on protected me check, clean up stale token
    if (response.status === 401 && typeof window !== 'undefined' && path.includes('/api/auth/me')) {
      try {
        localStorage.removeItem('trishul_session_token');
      } catch { }
    }
    const errorMsg = data?.error || data?.message || `Request failed with status ${response.status}`;
    throw new ApiError(response.status, errorMsg, data);
  }

  return data as T;
}

export const api = {
  auth: {
    async register(payload: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword?: string;
      company?: string;
      phone?: string;
    }): Promise<{ success: boolean; user: User }> {
      const res = await request<{ success: boolean; user: User; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.token && typeof window !== 'undefined') {
        try {
          localStorage.setItem('trishul_session_token', res.token);
        } catch { }
      }
      return res;
    },

    async login(payload: { email: string; password: string }): Promise<{ success: boolean; user: User }> {
      const res = await request<{ success: boolean; user: User; token?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.token && typeof window !== 'undefined') {
        try {
          localStorage.setItem('trishul_session_token', res.token);
        } catch { }
      }
      return res;
    },

    async google(payload: {
      credential?: string;
      accessToken?: string;
      providerToken?: string;
      userInfo?: { email: string; name?: string; picture?: string; sub?: string };
    }): Promise<{ success: boolean; user: User }> {
      const res = await request<{ success: boolean; user: User; token?: string }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.token && typeof window !== 'undefined') {
        try {
          localStorage.setItem('trishul_session_token', res.token);
        } catch { }
      }
      return res;
    },

    async me(): Promise<{ authenticated: boolean; user: User | null }> {
      try {
        const res = await request<{ authenticated: boolean; user: User | null }>('/api/auth/me');
        if (!res.authenticated && typeof window !== 'undefined') {
          try {
            localStorage.removeItem('trishul_session_token');
          } catch { }
        }
        return res;
      } catch {
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('trishul_session_token');
          } catch { }
        }
        return { authenticated: false, user: null };
      }
    },

    async logout(): Promise<{ success: boolean }> {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('trishul_session_token');
        } catch { }
      }
      return request<{ success: boolean }>('/api/auth/logout', {
        method: 'POST',
      });
    },

    async changePassword(payload: {
      currentPassword?: string;
      newPassword: string;
      confirmPassword?: string;
    }): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async resetPasswordRequest(email: string): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/api/auth/reset-password-request', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },

    async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },

    async verifyResetToken(token: string): Promise<{ valid: boolean; email?: string; error?: string }> {
      return request<{ valid: boolean; email?: string; error?: string }>(
        `/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`
      );
    },

    async resetPassword(payload: {
      token: string;
      password?: string;
      newPassword?: string;
      confirmPassword?: string;
    }): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  customer: {
    async getProfile(): Promise<User> {
      return request<User>('/api/customer/profile');
    },

    async updateProfile(payload: {
      fullName?: string;
      company?: string;
      phone?: string;
    }): Promise<{ success: boolean; user: User }> {
      return request<{ success: boolean; user: User }>('/api/customer/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async getStats(): Promise<CustomerStats> {
      return request<CustomerStats>('/api/customer/stats');
    },

    async getProductRequests(): Promise<{ requests: ProductRequestItem[] }> {
      return request<{ requests: ProductRequestItem[] }>('/api/customer/product-requests');
    },

    async createProductRequest(payload: {
      productId?: string;
      productName: string;
      material?: string;
      size?: string;
      quantity: string;
      specification?: string;
      notes?: string;
    }): Promise<{ success: boolean; request: ProductRequestItem }> {
      return request<{ success: boolean; request: ProductRequestItem }>(
        '/api/customer/product-requests',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
    },

    async repeatProductRequest(
      id: string,
      payload?: { quantity?: string; notes?: string }
    ): Promise<{ success: boolean; request: ProductRequestItem }> {
      return request<{ success: boolean; request: ProductRequestItem }>(
        `/api/customer/product-requests/${id}/repeat`,
        {
          method: 'POST',
          body: JSON.stringify(payload || {}),
        }
      );
    },

    async getMaterialRequests(): Promise<{ requests: MaterialRequestItem[] }> {
      return request<{ requests: MaterialRequestItem[] }>('/api/customer/material-requests');
    },

    async createMaterialRequest(payload: {
      materialId?: string;
      materialName: string;
      form?: string;
      quantity: string;
      specification?: string;
      notes?: string;
    }): Promise<{ success: boolean; request: MaterialRequestItem }> {
      return request<{ success: boolean; request: MaterialRequestItem }>(
        '/api/customer/material-requests',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
    },

    async repeatMaterialRequest(
      id: string,
      payload?: { quantity?: string; notes?: string }
    ): Promise<{ success: boolean; request: MaterialRequestItem }> {
      return request<{ success: boolean; request: MaterialRequestItem }>(
        `/api/customer/material-requests/${id}/repeat`,
        {
          method: 'POST',
          body: JSON.stringify(payload || {}),
        }
      );
    },

    async getInquiries(): Promise<{ inquiries: InquiryItem[] }> {
      return request<{ inquiries: InquiryItem[] }>('/api/customer/inquiries');
    },

    async createInquiry(payload: {
      subject: string;
      message: string;
    }): Promise<{ success: boolean; inquiry: InquiryItem }> {
      return request<{ success: boolean; inquiry: InquiryItem }>('/api/customer/inquiries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async getRecentActivity(): Promise<{ activity: ActivityItem[] }> {
      return request<{ activity: ActivityItem[] }>('/api/customer/recent-activity');
    },

    async getOrders(): Promise<{ orders: CustomerOrder[] }> {
      return request<{ orders: CustomerOrder[] }>('/api/customer/orders');
    },

    async getOrder(id: string): Promise<{ order: CustomerOrder }> {
      return request<{ order: CustomerOrder }>(`/api/customer/orders/${id}`);
    },

    async getRfqs(): Promise<{ rfqs: RfqInquiryItem[] }> {
      return request<{ rfqs: RfqInquiryItem[] }>('/api/customer/rfqs');
    },

    async getRfq(id: string): Promise<{ rfq: RfqInquiryItem }> {
      return request<{ rfq: RfqInquiryItem }>(`/api/customer/rfqs/${id}`);
    },

    async getRfqHistory(id: string): Promise<{
      reference: string;
      history: Array<{
        id: string;
        action: string;
        old_status?: string;
        new_status?: string;
        message?: string;
        created_at: string;
      }>;
    }> {
      return request(`/api/customer/rfqs/${id}/history`);
    },

    async deleteRfq(id: string): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>(`/api/customer/rfqs/${id}`, {
        method: 'DELETE',
      });
    },

    async getDocuments(query?: { rfqId?: string; docKind?: string }): Promise<{ documents: CustomerDocumentItem[] }> {
      const p = new URLSearchParams();
      if (query?.rfqId) p.set('rfqId', query.rfqId);
      if (query?.docKind && query.docKind !== 'all') p.set('docKind', query.docKind);
      return request<{ documents: CustomerDocumentItem[] }>(`/api/customer/documents${p.toString() ? `?${p.toString()}` : ''}`);
    },

    async getDocumentBlob(id: string, preview = false): Promise<Blob> {
      return fetchAuthenticatedBinaryBlob(`/api/customer/documents/${encodeURIComponent(id)}/download${preview ? '?preview=1' : ''}`);
    },

    async getRfqAttachmentBlob(rfqId: string, index: number): Promise<Blob> {
      return fetchAuthenticatedBinaryBlob(`/api/customer/rfqs/${encodeURIComponent(rfqId)}/attachments/${index}`);
    },
  },

  admin: {
    async getOverview(): Promise<{ stats: any; recentUsers: any[]; recentRequests: any[]; recentRfqs?: any[] }> {
      return request('/api/admin/overview');
    },

    async getCustomers(query?: {
      search?: string;
      method?: string;
      status?: string;
      sort?: string;
      page?: number;
      limit?: number;
      offset?: number;
    }): Promise<{ customers: AdminCustomerItem[]; total: number; page: number; totalPages: number; limit: number }> {
      const p = new URLSearchParams();
      if (query?.search) p.set('search', query.search);
      if (query?.method && query.method !== 'all') p.set('method', query.method);
      if (query?.status && query.status !== 'all') p.set('status', query.status);
      if (query?.sort) p.set('sort', query.sort);
      if (query?.page) p.set('page', String(query.page));
      if (query?.limit) p.set('limit', String(query.limit));
      if (query?.offset !== undefined) p.set('offset', String(query.offset));
      return request(`/api/admin/customers${p.toString() ? `?${p.toString()}` : ''}`);
    },

    async getCustomer(
      id: string,
      options?: { signal?: AbortSignal | undefined }
    ): Promise<{
      customer: AdminCustomerItem & { avatar_url?: string | null; updated_at?: string };
      rfqs: RfqInquiryItem[];
      productRequests: ProductRequestItem[];
      materialRequests: MaterialRequestItem[];
      inquiries: InquiryItem[];
      orders: CustomerOrder[];
      loginHistory: any[];
      activityStats: {
        totalRfqs: number;
        totalOrders: number;
        totalProductRequests: number;
        totalMaterialRequests: number;
        totalInquiries: number;
        lastInquiryDate: string | null;
        lastPurchaseDate: string | null;
      };
    }> {
      return request(`/api/admin/customers/${id}`, options?.signal ? { signal: options.signal } : {});
    },

    async updateCustomer(
      id: string,
      data: {
        full_name?: string;
        email?: string;
        phone?: string | null;
        company?: string | null;
        status?: 'active' | 'inactive';
      }
    ): Promise<{ success: boolean; message: string; customer: AdminCustomerItem }> {
      return request(`/api/admin/customers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async deleteCustomer(id: string): Promise<{ success: boolean; message: string; deletedId?: string }> {
      return request(`/api/admin/customers/${id}`, {
        method: 'DELETE',
      });
    },

    async getLoginActivity(): Promise<{ loginActivity: any[] }> {
      return request('/api/admin/login-activity');
    },

    async getProductRequests(): Promise<{ requests: any[] }> {
      return request('/api/admin/product-requests');
    },

    async updateProductRequest(id: string, data: { status?: string; quotation_amount?: number; notes?: string }): Promise<any> {
      return request(`/api/admin/product-requests/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async getMaterialRequests(): Promise<{ requests: any[] }> {
      return request('/api/admin/material-requests');
    },

    async updateMaterialRequest(id: string, data: { status?: string; notes?: string }): Promise<any> {
      return request(`/api/admin/material-requests/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async getInquiries(): Promise<{ inquiries: any[] }> {
      return request('/api/admin/inquiries');
    },

    async respondInquiry(id: string, data: { response: string; status?: string }): Promise<any> {
      return request(`/api/admin/inquiries/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async getOrders(): Promise<{ orders: any[] }> {
      return request('/api/admin/orders');
    },

    async createOrder(data: any): Promise<any> {
      return request('/api/admin/orders', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async updateOrder(id: string, data: any): Promise<any> {
      return request(`/api/admin/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async getStock(): Promise<{
      stock: any[];
      recentLogs?: any[];
      lastUpdate?: {
        at: string | null;
        byName: string | null;
        byEmail: string | null;
        action: string;
        details: string | null;
      } | null;
    }> {
      return request('/api/admin/stock');
    },

    async addStock(data: any): Promise<any> {
      return request('/api/admin/stock', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async updateStock(id: string, data: any): Promise<any> {
      return request(`/api/admin/stock/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async deleteStock(id: string): Promise<any> {
      return request(`/api/admin/stock/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },

    async getActivityLogs(): Promise<{ logs: any[] }> {
      return request('/api/admin/activity-logs');
    },

    async getRfqs(query?: { search?: string; status?: string }): Promise<{ rfqs: RfqInquiryItem[] }> {
      const p = new URLSearchParams();
      if (query?.search) p.set('search', query.search);
      if (query?.status && query.status !== 'all') p.set('status', query.status);
      const url = `/api/admin/rfqs${p.toString() ? `?${p.toString()}` : ''}`;
      return request<{ rfqs: RfqInquiryItem[] }>(url);
    },

    async updateRfqStatus(
      id: string,
      data: {
        status?: string;
        admin_response?: string;
        admin_notes?: string;
        response?: string;
        notes?: string;
        notify_customer?: boolean;
      }
    ): Promise<{ success: boolean; message: string; rfq: any; emailSent?: boolean; emailError?: string }> {
      return request<{ success: boolean; message: string; rfq: any; emailSent?: boolean; emailError?: string }>(`/api/admin/rfqs/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async replyRfq(
      id: string,
      data: {
        message: string;
        status?: string;
        notify_customer?: boolean;
      }
    ): Promise<{ success: boolean; message: string; rfq: any; emailSent?: boolean }> {
      return request<{ success: boolean; message: string; rfq: any; emailSent?: boolean }>(`/api/admin/rfqs/${id}/reply`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async getRfqHistory(id: string): Promise<{
      reference: string;
      history: Array<{
        id: string;
        request_id: string;
        actor_type: string;
        actor_id?: string;
        actor_name?: string;
        action: string;
        old_status?: string;
        new_status?: string;
        message?: string;
        is_internal: number;
        email_sent: number;
        created_at: string;
      }>;
    }> {
      return request(`/api/admin/rfqs/${id}/history`);
    },

    async retryRfqNotification(id: string): Promise<{ success: boolean; message: string; emailResult: any }> {
      return request(`/api/admin/rfqs/${id}/retry-notification`, {
        method: 'POST',
      });
    },

    async deleteRfq(id: string): Promise<{ success: boolean; message: string; reference?: string }> {
      return request<{ success: boolean; message: string; reference?: string }>(`/api/admin/rfqs/${id}`, {
        method: 'DELETE',
      });
    },

    async deleteRfqResponse(id: string): Promise<{ success: boolean; message: string; rfqId: string }> {
      return request<{ success: boolean; message: string; rfqId: string }>(`/api/admin/rfqs/${id}/response`, {
        method: 'DELETE',
      });
    },

    async deleteRfqHistoryEntry(
      rfqId: string,
      historyId: string
    ): Promise<{ success: boolean; message: string; deletedId: string }> {
      return request<{ success: boolean; message: string; deletedId: string }>(
        `/api/admin/rfqs/${rfqId}/history/${historyId}`,
        { method: 'DELETE' }
      );
    },

    async deleteProductRequest(id: string): Promise<{ success: boolean; message: string; deletedId: string }> {
      return request(`/api/admin/product-requests/${id}`, { method: 'DELETE' });
    },

    async deleteMaterialRequest(id: string): Promise<{ success: boolean; message: string; deletedId: string }> {
      return request(`/api/admin/material-requests/${id}`, { method: 'DELETE' });
    },

    async deleteInquiry(id: string): Promise<{ success: boolean; message: string; deletedId: string }> {
      return request(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
    },

    async deleteInquiryResponse(id: string): Promise<{ success: boolean; message: string; deletedId: string }> {
      return request(`/api/admin/inquiries/${id}/response`, { method: 'DELETE' });
    },

    async deleteOrder(id: string): Promise<{ success: boolean; message: string; deletedId: string }> {
      return request(`/api/admin/orders/${id}`, { method: 'DELETE' });
    },

    async getEmailStatus(): Promise<{
      configured: boolean;
      provider: string;
      fromAddress: string;
      smtpHost: string | null;
      hasResendKey: boolean;
      hasSmtpUser: boolean;
    }> {
      return request('/api/admin/email-status');
    },

    async changePassword(data: {
      currentPassword?: string;
      newPassword: string;
    }): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/api/admin/password', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async getRfqAttachmentBlob(rfqId: string, index: number, preview = false): Promise<Blob> {
      return fetchAuthenticatedBinaryBlob(
        `/api/admin/rfqs/${encodeURIComponent(rfqId)}/attachments/${index}${preview ? '?preview=1' : ''}`
      );
    },

    async getDocuments(query?: {
      customerId?: string;
      docKind?: string;
      rfqId?: string;
      emailStatus?: string;
      search?: string;
    }): Promise<{ documents: CustomerDocumentItem[] }> {
      const p = new URLSearchParams();
      if (query?.customerId && query.customerId !== 'all') p.set('customerId', query.customerId);
      if (query?.docKind && query.docKind !== 'all') p.set('docKind', query.docKind);
      if (query?.rfqId) p.set('rfqId', query.rfqId);
      if (query?.emailStatus && query.emailStatus !== 'all') p.set('emailStatus', query.emailStatus);
      if (query?.search) p.set('search', query.search);
      return request<{ documents: CustomerDocumentItem[] }>(`/api/admin/documents${p.toString() ? `?${p.toString()}` : ''}`);
    },

    async sendDocument(payload: {
      customerIds: string[];
      title: string;
      documentType: string;
      referenceNumber?: string;
      rfqId?: string | null;
      adminMessage?: string;
      fileName: string;
      mimeType: string;
      fileDataBase64: string;
      notifyEmail?: boolean;
    }): Promise<{
      success: boolean;
      batchId?: string | null;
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
      summary: {
        totalRecipients: number;
        storedCount: number;
        emailSentCount: number;
        emailFailedCount: number;
      };
    }> {
      return request('/api/admin/documents/send', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async getDocumentBlob(id: string, preview = false): Promise<Blob> {
      return fetchAuthenticatedBinaryBlob(`/api/admin/documents/${encodeURIComponent(id)}/download${preview ? '?preview=1' : ''}`);
    },

    async retryDocumentEmail(id: string): Promise<{
      success: boolean;
      emailSent: boolean;
      emailStatus: string;
      emailProvider?: string | null;
      message?: string;
      error?: string;
    }> {
      return request(`/api/admin/documents/${encodeURIComponent(id)}/retry-email`, {
        method: 'POST',
      });
    },

    async getNextQuotationNumber(): Promise<{ quotationNumber: string }> {
      return request('/api/admin/quotations/next-number');
    },

    async previewQuotationPdf(payload: QuotationPayload): Promise<Blob> {
      return fetchAuthenticatedBinaryBlob('/api/admin/quotations/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    },

    async sendQuotation(payload: QuotationPayload): Promise<{
      success: boolean;
      document: CustomerDocumentItem;
      rfqStatus?: string | null;
      emailSent: boolean;
      emailStatus: string;
      emailProvider?: string | null;
      emailError?: string | null;
      message: string;
    }> {
      return request('/api/admin/quotations/send', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async deleteDocument(id: string): Promise<{
      success: boolean;
      message: string;
      deletedId: string;
      docKind?: string;
      promotedLatestId?: string | null;
    }> {
      return request(`/api/admin/documents/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
  },

  stock: {
    async getList(query?: { category?: string; grade?: string; search?: string }) {
      const params = new URLSearchParams();
      if (query?.category && query.category !== 'all') params.set('category', query.category);
      if (query?.grade && query.grade !== 'all') params.set('grade', query.grade);
      if (query?.search) params.set('search', query.search);
      const url = `/api/stock${params.toString() ? `?${params.toString()}` : ''}`;
      return request<{ stock: any[] }>(url);
    },
  },

  rfq: {
    async submit(data: any): Promise<{
      success: boolean;
      message: string;
      rfqNumber: string;
      reference: string;
      rfqId: string;
      confirmationToken: string;
    }> {
      return request('/api/rfq', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async getConfirmation(token: string): Promise<any> {
      return request(`/api/rfq/confirmation/${token}`);
    },
  },
};

