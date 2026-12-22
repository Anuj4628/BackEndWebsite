import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { get, all, run } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { sanitizePdfFilename, loadPrivatePdfBuffer } from '../services/documentStorage.js';

const router = express.Router();

// All customer routes require authentication
router.use(requireAuth);

/**
 * GET /api/customer/profile
 */
router.get('/profile', async (req, res) => {
  try {
    const user = await get(
      `SELECT id, email, full_name, company, phone, role, avatar_url, created_at, updated_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!user) {
      return res.status(404).json({ error: 'Customer profile not found.' });
    }
    return res.json({
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      full_name: user.full_name,
      company: user.company || '',
      phone: user.phone || '',
      role: user.role,
      avatarUrl: user.avatar_url,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    });
  } catch (err) {
    console.error('[Customer Profile GET Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve profile.' });
  }
});

/**
 * PUT /api/customer/profile
 */
router.put('/profile', async (req, res) => {
  try {
    const { full_name, fullName, company, phone } = req.body;
    const name = (full_name || fullName || req.user.full_name || '').trim();
    const comp = company !== undefined ? company.trim() : req.user.company;
    const ph = phone !== undefined ? phone.trim() : req.user.phone;

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Full name cannot be empty (minimum 2 characters).' });
    }

    if (ph) {
      const phoneRegex = /^\+?[0-9\s\-()]{7,25}$/;
      if (!phoneRegex.test(ph)) {
        return res.status(400).json({
          error: 'Please enter a valid phone number with country code (e.g. +91 98200 12345).',
        });
      }
    }

    const now = new Date().toISOString();
    await run(
      `UPDATE users
       SET full_name = ?, company = ?, phone = ?, updated_at = ?
       WHERE id = ?`,
      [name, comp || null, ph || null, now, req.user.id]
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: req.user.id,
        email: req.user.email,
        fullName: name,
        full_name: name,
        company: comp || null,
        phone: ph || null,
        role: req.user.role,
      },
    });
  } catch (err) {
    console.error('[Customer Profile PUT Error]:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

/**
 * GET /api/customer/stats
 */
router.get('/stats', async (req, res) => {
  try {
    const productStats = await get(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'Pending Review' THEN 1 ELSE 0 END) as pending,
         SUM(CASE WHEN status = 'Approved' OR status = 'Quotation Sent' THEN 1 ELSE 0 END) as active
       FROM product_requests WHERE user_id = ?`,
      [req.user.id]
    );

    const materialStats = await get(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'Pending Review' THEN 1 ELSE 0 END) as pending,
         SUM(CASE WHEN status = 'Approved' OR status = 'Quoted' THEN 1 ELSE 0 END) as active
       FROM material_requests WHERE user_id = ?`,
      [req.user.id]
    );

    const inquiryStats = await get(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'Open' OR status = 'In Progress' THEN 1 ELSE 0 END) as open
       FROM inquiries WHERE user_id = ?`,
      [req.user.id]
    );

    const orderStats = await get(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status IN ('Processing', 'Manufactured', 'Inspection Ready', 'Dispatched') THEN 1 ELSE 0 END) as active
       FROM orders WHERE user_id = ?`,
      [req.user.id]
    );

    const userEmail = (req.user.email || '').trim().toLowerCase();
    const rfqStats = await get(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'Submitted' THEN 1 ELSE 0 END) as submitted,
         SUM(CASE WHEN status != 'Submitted' AND status != 'Closed' THEN 1 ELSE 0 END) as active
       FROM rfq_requests WHERE user_id = ? OR (user_id IS NULL AND LOWER(email) = ?)`,
      [req.user.id, userEmail]
    );

    return res.json({
      productRequests: {
        total: productStats?.total || 0,
        pending: productStats?.pending || 0,
        active: productStats?.active || 0,
      },
      materialRequests: {
        total: materialStats?.total || 0,
        pending: materialStats?.pending || 0,
        active: materialStats?.active || 0,
      },
      inquiries: {
        total: inquiryStats?.total || 0,
        open: inquiryStats?.open || 0,
      },
      orders: {
        total: orderStats?.total || 0,
        active: orderStats?.active || 0,
      },
      rfqs: {
        total: rfqStats?.total || 0,
        submitted: rfqStats?.submitted || 0,
        active: rfqStats?.active || 0,
      },
      summary: {
        totalRequests: (productStats?.total || 0) + (materialStats?.total || 0),
        pendingReview: (productStats?.pending || 0) + (materialStats?.pending || 0),
        openInquiries: inquiryStats?.open || 0,
        totalOrders: orderStats?.total || 0,
        totalRfqs: rfqStats?.total || 0,
      },
    });
  } catch (err) {
    console.error('[Customer Stats Error]:', err);
    return res.status(500).json({ error: 'Failed to calculate statistics.' });
  }
});

/**
 * GET /api/customer/product-requests
 */
router.get('/product-requests', async (req, res) => {
  try {
    const requests = await all(
      `SELECT id, product_id, product_name, material, size, quantity, specification, notes, status, created_at, updated_at
       FROM product_requests
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ requests });
  } catch (err) {
    console.error('[Product Requests GET Error]:', err);
    return res.status(500).json({ error: 'Failed to fetch product requests.' });
  }
});

/**
 * POST /api/customer/product-requests
 */
router.post('/product-requests', async (req, res) => {
  try {
    const {
      product_id,
      productId,
      product_name,
      productName,
      material,
      size,
      quantity,
      specification,
      notes,
    } = req.body;

    const prodName = (product_name || productName || '').trim();
    const qty = (quantity || '').toString().trim();

    if (!prodName) {
      return res.status(400).json({ error: 'Product name is required.' });
    }
    if (!qty) {
      return res.status(400).json({ error: 'Quantity is required.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO product_requests (id, user_id, product_id, product_name, material, size, quantity, specification, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?, ?)`,
      [
        id,
        req.user.id,
        product_id || productId || null,
        prodName,
        material || null,
        size || null,
        qty,
        specification || null,
        notes || null,
        now,
        now,
      ]
    );

    const created = await get('SELECT * FROM product_requests WHERE id = ?', [id]);
    return res.status(201).json({
      success: true,
      message: 'Product request submitted successfully.',
      request: created,
    });
  } catch (err) {
    console.error('[Product Requests POST Error]:', err);
    return res.status(500).json({ error: 'Failed to submit product request.' });
  }
});

/**
 * POST /api/customer/product-requests/:id/repeat
 */
router.post('/product-requests/:id/repeat', async (req, res) => {
  try {
    const original = await get(
      'SELECT * FROM product_requests WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (!original) {
      return res.status(404).json({ error: 'Original product request not found.' });
    }

    const { quantity, notes } = req.body;
    const newId = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO product_requests (id, user_id, product_id, product_name, material, size, quantity, specification, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?, ?)`,
      [
        newId,
        req.user.id,
        original.product_id,
        original.product_name,
        original.material,
        original.size,
        quantity || original.quantity,
        original.specification,
        notes !== undefined ? notes : original.notes ? `Repeat of previous order. ${original.notes}` : 'Repeat of previous order',
        now,
        now,
      ]
    );

    const created = await get('SELECT * FROM product_requests WHERE id = ?', [newId]);
    return res.status(201).json({
      success: true,
      message: 'Repeat request created successfully.',
      request: created,
    });
  } catch (err) {
    console.error('[Repeat Product Request Error]:', err);
    return res.status(500).json({ error: 'Failed to create repeat request.' });
  }
});

/**
 * GET /api/customer/material-requests
 */
router.get('/material-requests', async (req, res) => {
  try {
    const requests = await all(
      `SELECT id, material_id, material_name, form, quantity, specification, notes, status, created_at, updated_at
       FROM material_requests
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ requests });
  } catch (err) {
    console.error('[Material Requests GET Error]:', err);
    return res.status(500).json({ error: 'Failed to fetch material requests.' });
  }
});

/**
 * POST /api/customer/material-requests
 */
router.post('/material-requests', async (req, res) => {
  try {
    const {
      material_id,
      materialId,
      material_name,
      materialName,
      form,
      quantity,
      specification,
      notes,
    } = req.body;

    const matName = (material_name || materialName || '').trim();
    const qty = (quantity || '').toString().trim();

    if (!matName) {
      return res.status(400).json({ error: 'Material name is required.' });
    }
    if (!qty) {
      return res.status(400).json({ error: 'Quantity is required.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO material_requests (id, user_id, material_id, material_name, form, quantity, specification, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?, ?)`,
      [
        id,
        req.user.id,
        material_id || materialId || null,
        matName,
        form || null,
        qty,
        specification || null,
        notes || null,
        now,
        now,
      ]
    );

    const created = await get('SELECT * FROM material_requests WHERE id = ?', [id]);
    return res.status(201).json({
      success: true,
      message: 'Material request submitted successfully.',
      request: created,
    });
  } catch (err) {
    console.error('[Material Requests POST Error]:', err);
    return res.status(500).json({ error: 'Failed to submit material request.' });
  }
});

/**
 * POST /api/customer/material-requests/:id/repeat
 */
router.post('/material-requests/:id/repeat', async (req, res) => {
  try {
    const original = await get(
      'SELECT * FROM material_requests WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (!original) {
      return res.status(404).json({ error: 'Original material request not found.' });
    }

    const { quantity, notes } = req.body;
    const newId = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO material_requests (id, user_id, material_id, material_name, form, quantity, specification, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?, ?)`,
      [
        newId,
        req.user.id,
        original.material_id,
        original.material_name,
        original.form,
        quantity || original.quantity,
        original.specification,
        notes !== undefined ? notes : original.notes ? `Repeat order. ${original.notes}` : 'Repeat order',
        now,
        now,
      ]
    );

    const created = await get('SELECT * FROM material_requests WHERE id = ?', [newId]);
    return res.status(201).json({
      success: true,
      message: 'Repeat material request created successfully.',
      request: created,
    });
  } catch (err) {
    console.error('[Repeat Material Request Error]:', err);
    return res.status(500).json({ error: 'Failed to create repeat material request.' });
  }
});

/**
 * GET /api/customer/inquiries
 */
router.get('/inquiries', async (req, res) => {
  try {
    const inquiries = await all(
      `SELECT id, subject, message, status, response, created_at, updated_at
       FROM inquiries
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ inquiries });
  } catch (err) {
    console.error('[Inquiries GET Error]:', err);
    return res.status(500).json({ error: 'Failed to fetch inquiries.' });
  }
});

/**
 * POST /api/customer/inquiries
 */
router.post('/inquiries', async (req, res) => {
  try {
    const { subject, message } = req.body;
    const sub = (subject || '').trim();
    const msg = (message || '').trim();

    if (!sub) {
      return res.status(400).json({ error: 'Inquiry subject is required.' });
    }
    if (!msg) {
      return res.status(400).json({ error: 'Inquiry message cannot be empty.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO inquiries (id, user_id, subject, message, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Open', ?, ?)`,
      [id, req.user.id, sub, msg, now, now]
    );

    const created = await get('SELECT * FROM inquiries WHERE id = ?', [id]);
    return res.status(201).json({
      success: true,
      message: 'Inquiry submitted successfully. Our engineering team will respond shortly.',
      inquiry: created,
    });
  } catch (err) {
    console.error('[Inquiries POST Error]:', err);
    return res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

/**
 * GET /api/customer/recent-activity
 */
router.get('/recent-activity', async (req, res) => {
  try {
    const productReqs = await all(
      `SELECT id, 'product_request' as type, product_name as title, status, created_at, quantity as detail
       FROM product_requests WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 5`,
      [req.user.id]
    );

    const materialReqs = await all(
      `SELECT id, 'material_request' as type, material_name as title, status, created_at, quantity as detail
       FROM material_requests WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 5`,
      [req.user.id]
    );

    const inquiries = await all(
      `SELECT id, 'inquiry' as type, subject as title, status, created_at, '' as detail
       FROM inquiries WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 5`,
      [req.user.id]
    );

    const combined = [...productReqs, ...materialReqs, ...inquiries]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8);

    return res.json({ activity: combined });
  } catch (err) {
    console.error('[Recent Activity Error]:', err);
    return res.status(500).json({ error: 'Failed to load activity feed.' });
  }
});

/**
 * GET /api/customer/orders
 */
router.get('/orders', async (req, res) => {
  try {
    const orders = await all(
      `SELECT id, order_number, title, description, total_amount, currency, status, tracking_number, delivery_date, created_at, updated_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ orders: orders || [] });
  } catch (err) {
    console.error('[Customer Orders Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve customer orders.' });
  }
});

/**
 * GET /api/customer/orders/:id
 */
router.get('/orders/:id', async (req, res) => {
  try {
    const order = await get(
      `SELECT id, order_number, title, description, total_amount, currency, status, tracking_number, delivery_date, created_at, updated_at
       FROM orders
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    return res.json({ order });
  } catch (err) {
    console.error('[Customer Order Detail Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve order details.' });
  }
});

/**
 * GET /api/customer/rfqs
 * Retrieve all RFQ inquiries belonging to the authenticated customer
 */
router.get('/rfqs', async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();
    const rfqs = await all(
      `SELECT id, reference, confirmation_token, company, contact_name, email, phone, country,
              incoterm, delivery_port, target_lead_time, project_name, message, certification,
              testing, items, attachments, status, admin_response, created_at
       FROM rfq_requests
       WHERE user_id = ? OR (user_id IS NULL AND LOWER(email) = ?)
       ORDER BY created_at DESC`,
      [req.user.id, userEmail]
    );

    // Safely parse JSON fields and omit raw attachment base64 blobs from listing
    const parsedRfqs = (rfqs || []).map((r) => {
      const rawAtts = typeof r.attachments === 'string' ? JSON.parse(r.attachments || '[]') : (r.attachments || []);
      return {
        ...r,
        items: typeof r.items === 'string' ? JSON.parse(r.items || '[]') : (r.items || []),
        testing: typeof r.testing === 'string' ? JSON.parse(r.testing || '[]') : (r.testing || []),
        attachments: (Array.isArray(rawAtts) ? rawAtts : []).map((a) => ({
          name: a?.name || 'attachment',
          type: a?.type || 'application/octet-stream',
          size: a?.size || 0,
          path: a?.path || '',
          hasData: Boolean(a?.data),
        })),
      };
    });

    return res.json({ rfqs: parsedRfqs });
  } catch (err) {
    console.error('[Customer RFQs GET Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve your RFQ inquiries.' });
  }
});

/**
 * GET /api/customer/rfqs/:id
 * Retrieve complete details for a specific RFQ inquiry
 */
router.get('/rfqs/:id', async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();
    const rfq = await get(
      `SELECT id, reference, confirmation_token, company, contact_name, email, phone, country,
              incoterm, delivery_port, target_lead_time, project_name, message, certification,
              testing, items, attachments, status, admin_response, created_at
       FROM rfq_requests
       WHERE (id = ? OR reference = ?) AND (user_id = ? OR (user_id IS NULL AND LOWER(email) = ?))`,
      [req.params.id, req.params.id, req.user.id, userEmail]
    );

    if (!rfq) {
      return res.status(404).json({ error: 'Inquiry not found or access denied.' });
    }

    return res.json({
      rfq: {
        ...rfq,
        items: typeof rfq.items === 'string' ? JSON.parse(rfq.items || '[]') : (rfq.items || []),
        testing: typeof rfq.testing === 'string' ? JSON.parse(rfq.testing || '[]') : (rfq.testing || []),
        attachments: typeof rfq.attachments === 'string' ? JSON.parse(rfq.attachments || '[]') : (rfq.attachments || []),
      },
    });
  } catch (err) {
    console.error('[Customer RFQ Detail Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve inquiry details.' });
  }
});

/**
 * GET /api/customer/rfqs/:id/history
 * Retrieve public activity history (status transitions, official replies) for customer's request.
 * Strictly excludes internal notes (is_internal = 1).
 */
router.get('/rfqs/:id/history', async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();
    const rfq = await get(
      `SELECT id, reference FROM rfq_requests
       WHERE (id = ? OR reference = ?) AND (user_id = ? OR (user_id IS NULL AND LOWER(email) = ?))`,
      [req.params.id, req.params.id, req.user.id, userEmail]
    );

    if (!rfq) {
      return res.status(404).json({ error: 'Inquiry not found or access denied.' });
    }

    const history = await all(
      `SELECT id, action, old_status, new_status, message, created_at
       FROM request_activity_history
       WHERE (request_id = ? OR request_id = ?) AND (is_internal = 0 OR is_internal IS NULL)
       ORDER BY created_at ASC`,
      [rfq.id, rfq.reference]
    );

    return res.json({
      reference: rfq.reference,
      history: history || [],
    });
  } catch (err) {
    console.error('[Customer RFQ History Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve activity history.' });
  }
});

/**
 * DELETE /api/customer/rfqs/:id
 * Customer deletes an inquiry
 */
router.delete('/rfqs/:id', async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();
    const existing = await get(
      `SELECT id, reference FROM rfq_requests
       WHERE (id = ? OR reference = ?) AND (user_id = ? OR (user_id IS NULL AND LOWER(email) = ?))`,
      [req.params.id, req.params.id, req.user.id, userEmail]
    );

    if (!existing) {
      return res.status(404).json({ error: 'Inquiry not found or access denied.' });
    }

    await run('DELETE FROM rfq_requests WHERE id = ?', [existing.id]);

    return res.json({
      success: true,
      message: 'Inquiry deleted successfully.',
      reference: existing.reference,
    });
  } catch (err) {
    console.error('[Customer Delete RFQ Error]:', err);
    return res.status(500).json({ error: 'Failed to delete inquiry.' });
  }
});

// ============================================================================
// CUSTOMER DOCUMENTS, QUOTATIONS & AUTHENTICATED DOWNLOADS
// Strict customer isolation: Only documents owned by req.user.id can be viewed/downloaded.
// ============================================================================

/**
 * GET /api/customer/documents
 * Returns only documents & quotations assigned strictly to req.user.id
 */
router.get('/documents', async (req, res) => {
  try {
    const { rfqId, docKind } = req.query;
    let sql = `
      SELECT id, customer_id, rfq_id, rfq_reference, doc_kind, document_type, title,
             reference_number, version, is_latest, quotation_date, currency, total_amount,
             admin_message, file_name, mime_type, file_size, created_at, updated_at
      FROM customer_documents
      WHERE customer_id = ? AND deleted_at IS NULL
    `;
    const params = [req.user.id];

    if (rfqId) {
      sql += ' AND (rfq_id = ? OR rfq_reference = ?)';
      params.push(String(rfqId).trim(), String(rfqId).trim());
    }
    if (docKind && docKind !== 'all') {
      sql += ' AND doc_kind = ?';
      params.push(String(docKind).trim());
    }

    sql += ' ORDER BY created_at DESC';

    const documents = await all(sql, params);
    return res.json({ documents: documents || [] });
  } catch (err) {
    console.error('[Customer Documents GET Error]:', err);
    return res.status(500).json({ error: 'Failed to load your documents and quotations.' });
  }
});

/**
 * GET /api/customer/documents/:id/download
 * Strict isolation: validates customer_id === req.user.id before streaming PDF binary
 */
router.get('/documents/:id/download', async (req, res) => {
  try {
    const docRecord = await get(
      `SELECT id, customer_id, file_name, mime_type, storage_key, file_data
       FROM customer_documents
       WHERE id = ? AND customer_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.user.id]
    );

    if (!docRecord) {
      return res.status(404).json({ error: 'Document not found or access denied.' });
    }

    const pdfBuffer = loadPrivatePdfBuffer({
      storageKey: docRecord.storage_key,
      fileData: docRecord.file_data,
    });
    if (!pdfBuffer) {
      return res.status(404).json({ error: 'PDF file is temporarily unavailable.' });
    }

    const safeName = sanitizePdfFilename(docRecord.file_name || `trishul-document-${docRecord.id}`);
    const disposition = req.query.preview === '1' ? 'inline' : 'attachment';

    if (req.isClientAborted || req.aborted || res.destroyed || res.writableEnded) {
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    if (req.isClientAborted || req.aborted || res.destroyed || res.headersSent) {
      console.warn(`[Customer Document Download Aborted] ${req.method} ${req.originalUrl}`);
      return;
    }
    console.error('[Customer Document Download Error]:', err);
    return res.status(500).json({ error: 'Failed to download PDF document.' });
  }
});

/**
 * GET /api/customer/rfqs/:id/attachments/:index
 * Download customer's own original RFQ uploaded attachment
 */
router.get('/rfqs/:id/attachments/:index', async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();
    const rfq = await get(
      `SELECT id, reference, attachments FROM rfq_requests
       WHERE (id = ? OR reference = ?) AND (user_id = ? OR (user_id IS NULL AND LOWER(email) = ?))`,
      [req.params.id, req.params.id, req.user.id, userEmail]
    );

    if (!rfq) {
      return res.status(404).json({ error: 'RFQ not found or access denied.' });
    }

    const atts = typeof rfq.attachments === 'string' ? JSON.parse(rfq.attachments || '[]') : (rfq.attachments || []);
    const idx = parseInt(req.params.index, 10);
    if (!Number.isInteger(idx) || idx < 0 || idx >= atts.length) {
      return res.status(404).json({ error: 'Attachment not found.' });
    }

    const att = atts[idx];
    if (!att || !att.data) {
      return res.status(404).json({ error: 'Original attachment content unavailable.' });
    }

    const cleanB64 = String(att.data).includes(',') ? String(att.data).split(',')[1] : String(att.data);
    const buf = Buffer.from(cleanB64, 'base64');
    const safeName = path.basename(String(att.name || `attachment-${idx}`)).replace(/[^\w.\-() ]+/g, '_');

    if (req.isClientAborted || req.aborted || res.destroyed || res.writableEnded) {
      return;
    }

    res.setHeader('Content-Type', att.type || 'application/octet-stream');
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    return res.send(buf);
  } catch (err) {
    if (req.isClientAborted || req.aborted || res.destroyed || res.headersSent) {
      console.warn(`[Customer RFQ Attachment Download Aborted] ${req.method} ${req.originalUrl}`);
      return;
    }
    console.error('[Customer RFQ Attachment Download Error]:', err);
    return res.status(500).json({ error: 'Failed to download RFQ attachment.' });
  }
});

export default router;
