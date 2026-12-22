import express from 'express';
import crypto from 'node:crypto';
import { all, get, run } from '../db/connection.js';
import { sendRequestReceivedEmail, sendEmail, getPublicAppUrl } from '../services/email.js';
import { generateSequentialRfqReference, buildRfqCsv } from '../utils/rfqReference.js';

const router = express.Router();

function escapeHtmlSafe(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Dispatch internal notification email to export desk
 */
async function dispatchEmailNotification({
  type,
  reference,
  customerName,
  email,
  company,
  phone,
  country,
  incoterm,
  deliveryPort,
  certification,
  testing,
  items,
  summary,
  attachments = [],
}) {
  const to = 'export@trishulmetal.com';
  const subject = `[Trishul Desk] New ${type}: ${reference} (${company || customerName})`;
  const itemLinesText = Array.isArray(items) && items.length > 0
    ? items
        .map(
          (it, idx) =>
            `${idx + 1}. ${it.material || '—'} | ${it.product || '—'} | Size: ${it.size || '—'} | Class: ${it.rating || '—'} | Qty: ${it.quantity || '—'} ${it.unit || 'pcs'}${it.totalWeightKg ? ` (~${it.totalWeightKg} kg)` : ''}`
        )
        .join('\n')
    : 'No structured line items attached';

  const text = [
    `New ${type} received:`,
    `Reference: ${reference}`,
    `Company: ${company || '—'}`,
    `Contact: ${customerName || '—'}`,
    `Email: ${email || '—'}`,
    `Phone: ${phone || '—'}`,
    `Country: ${country || '—'}`,
    `Delivery Basis: ${[incoterm, deliveryPort].filter(Boolean).join(' · ') || '—'}`,
    `Certification: ${certification || '—'}`,
    `Testing: ${Array.isArray(testing) && testing.length ? testing.join(', ') : '—'}`,
    `Summary: ${summary || '—'}`,
    '',
    'Submitted Line Items:',
    itemLinesText,
  ].join('\n');

  const itemRowsHtml = Array.isArray(items) && items.length > 0
    ? items
        .map(
          (it, idx) =>
            `<tr><td style="padding:4px 6px;border:1px solid #ddd;">${idx + 1}</td><td style="padding:4px 6px;border:1px solid #ddd;">${escapeHtmlSafe(it.material || '—')}</td><td style="padding:4px 6px;border:1px solid #ddd;">${escapeHtmlSafe(it.product || '—')}</td><td style="padding:4px 6px;border:1px solid #ddd;">${escapeHtmlSafe([it.size, it.cutLength ? `Cut ${it.cutLength}` : ''].filter(Boolean).join(' · ') || '—')}</td><td style="padding:4px 6px;border:1px solid #ddd;">${escapeHtmlSafe(it.rating || '—')}</td><td style="padding:4px 6px;border:1px solid #ddd;">${escapeHtmlSafe(`${it.quantity || '—'} ${it.unit || 'pcs'}`)}</td><td style="padding:4px 6px;border:1px solid #ddd;">${it.totalWeightKg != null ? escapeHtmlSafe(`${it.totalWeightKg} kg`) : '—'}</td></tr>`
        )
        .join('')
    : '';

  const html = `
    <p><strong>New ${escapeHtmlSafe(type)} received:</strong></p>
    <p>
      <strong>Reference:</strong> ${escapeHtmlSafe(reference)}<br>
      <strong>Company:</strong> ${escapeHtmlSafe(company || '—')}<br>
      <strong>Contact:</strong> ${escapeHtmlSafe(customerName || '—')} &lt;${escapeHtmlSafe(email || '—')}&gt;<br>
      <strong>Phone:</strong> ${escapeHtmlSafe(phone || '—')}<br>
      <strong>Country:</strong> ${escapeHtmlSafe(country || '—')}<br>
      <strong>Delivery Basis:</strong> ${escapeHtmlSafe([incoterm, deliveryPort].filter(Boolean).join(' · ') || '—')}<br>
      <strong>Certification:</strong> ${escapeHtmlSafe(certification || '—')}<br>
      <strong>Testing:</strong> ${escapeHtmlSafe(Array.isArray(testing) && testing.length ? testing.join(', ') : '—')}<br>
      <strong>Summary:</strong> ${escapeHtmlSafe(summary || '—')}
    </p>
    ${itemRowsHtml ? `<table style="border-collapse:collapse;font-size:12px;"><thead><tr style="background:#f4f4f4;"><th style="padding:4px 6px;border:1px solid #ddd;">#</th><th style="padding:4px 6px;border:1px solid #ddd;">Grade</th><th style="padding:4px 6px;border:1px solid #ddd;">Product</th><th style="padding:4px 6px;border:1px solid #ddd;">Size</th><th style="padding:4px 6px;border:1px solid #ddd;">Class</th><th style="padding:4px 6px;border:1px solid #ddd;">Qty</th><th style="padding:4px 6px;border:1px solid #ddd;">Est. Wt</th></tr></thead><tbody>${itemRowsHtml}</tbody></table>` : ''}
  `;

  await sendEmail({
    to,
    subject,
    text,
    html,
    attachments,
    emailType: 'INTERNAL_DESK_NOTIFICATION',
  }).catch((err) => console.warn('[Internal Notification Warning]:', err.message));
}

/**
 * GET /api/stock
 * Serves real-time stock list from Trishul Metals Mumbai warehouse
 */
router.get('/stock', async (req, res) => {
  try {
    const { category, grade, search } = req.query;
    let sql = 'SELECT * FROM stock_items WHERE 1=1';
    const params = [];

    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (grade) {
      sql += ' AND (grade_slug = ? OR grade LIKE ?)';
      params.push(grade, `%${grade}%`);
    }
    if (search) {
      sql += ' AND (grade LIKE ? OR product LIKE ? OR spec LIKE ? OR size LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY category ASC, grade ASC, size ASC';

    const items = await all(sql, params);
    return res.json({ stock: items });
  } catch (err) {
    console.error('[Stock API Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve stock inventory.' });
  }
});

/**
 * POST /api/rfq
 * Accepts RFQ submission, stores in SQLite, links to authenticated user if available
 */
router.post('/rfq', async (req, res) => {
  try {
    const {
      contact_name,
      contactName,
      email,
      company,
      phone,
      country,
      line_items,
      lineItems,
      notes,
      attachments = [],
      company_website,
      hp_field,
    } = req.body;

    // 0. Spam trap / honeypot check
    if (company_website || hp_field) {
      const dummyToken = crypto.randomUUID();
      return res.status(200).json({ success: true, confirmationToken: dummyToken });
    }

    // 0b. Attachment size validation (max 40 MB total)
    const MAX_TOTAL_ATTACHMENT_SIZE = 40 * 1024 * 1024;
    const totalBytes = (attachments || []).reduce((acc, a) => acc + (a?.size || 0), 0);
    if (totalBytes > MAX_TOTAL_ATTACHMENT_SIZE) {
      return res.status(400).json({ error: 'Total attachment size exceeds the 40 MB limit.' });
    }

    const name = (contact_name || contactName || req.user?.full_name || '').trim();
    const mail = (email || req.user?.email || '').trim().toLowerCase();
    const comp = company || req.user?.company || null;
    const ph = (phone || req.user?.phone || '').trim();
    const cntry = country || null;
    const items = line_items || lineItems || [];

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!mail || !emailRegex.test(mail)) {
      return res.status(400).json({ error: 'A valid email address is required for RFQ submission.' });
    }

    if (ph) {
      const phoneRegex = /^\+?[0-9\s\-()]{7,25}$/;
      if (!phoneRegex.test(ph)) {
        return res.status(400).json({
          error: 'Please enter a valid phone number with country code (e.g. +91 98200 12345).',
        });
      }
    }

    const rfqId = crypto.randomUUID();
    const confirmationToken = crypto.randomUUID();
    const now = new Date().toISOString();

    // 1. Identify customer ID: from active session OR by looking up registered user by email
    let userId = req.user ? req.user.id : null;
    if (!userId && mail) {
      try {
        const existingUser = await get('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [mail]);
        if (existingUser?.id) {
          userId = existingUser.id;
        }
      } catch {
        // Safe to ignore lookup error
      }
    }

    let rfqNumber = await generateSequentialRfqReference(all, 0);
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await run(
          `INSERT INTO rfq_requests (
            id, user_id, reference, confirmation_token, company, contact_name,
            email, phone, country, incoterm, delivery_port, target_lead_time,
            project_name, message, certification, testing, items, attachments,
            status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)`,
          [
            rfqId,
            userId,
            rfqNumber,
            confirmationToken,
            comp || 'Trishul Customer',
            name || 'Customer',
            mail,
            ph || null,
            cntry,
            req.body.incoterm || null,
            req.body.delivery_port || req.body.deliveryPort || null,
            req.body.target_lead_time || req.body.targetLeadTime || null,
            req.body.project_name || req.body.projectName || null,
            notes || req.body.message || null,
            req.body.certification || null,
            JSON.stringify(req.body.testing || []),
            JSON.stringify(items),
            JSON.stringify(req.body.attachments || []),
            now,
          ]
        );
        break;
      } catch (insertErr) {
        const msg = String(insertErr?.message || '');
        const isDup =
          insertErr?.code === 'ER_DUP_ENTRY' ||
          insertErr?.errno === 1062 ||
          msg.includes('UNIQUE') ||
          msg.includes('Duplicate entry');
        if (!isDup || attempt === 4) {
          throw insertErr;
        }
        rfqNumber = await generateSequentialRfqReference(all, attempt + 1);
      }
    }

    // If customer is registered or logged in, also record line items into product_requests so they appear in their portal
    if (userId && Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        const prodId = crypto.randomUUID();
        await run(
          `INSERT INTO product_requests (id, user_id, product_name, material, size, quantity, specification, notes, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?, ?)`,
          [
            prodId,
            userId,
            item.product || item.product_name || 'Alloy Piping Component',
            item.material || item.grade || null,
            item.size || null,
            item.quantity ? `${item.quantity} ${item.unit || 'pcs'}` : '1 pcs',
            item.standard || item.rating || item.spec || null,
            `Submitted via RFQ ${rfqNumber}. ${notes || ''}`.trim(),
            now,
            now,
          ]
        ).catch(() => {});
      }
    }

    // Record in request_activity_history for audit trail
    const histId = crypto.randomUUID();
    await run(
      `INSERT INTO request_activity_history (id, request_id, actor_type, actor_id, actor_name, action, old_status, new_status, message, is_internal, email_sent, created_at)
       VALUES (?, ?, 'customer', ?, ?, 'SUBMITTED', NULL, 'Pending', ?, 0, 1, ?)`,
      [histId, rfqId, userId || null, name || comp || 'Customer', `${items.length} line item(s) submitted via RFQ form`, now]
    ).catch(() => {});

    // Determine base URL
    const baseUrl = getPublicAppUrl(req);

    // 1. Dispatch customer email notification: Email A (Request Received)
    sendRequestReceivedEmail({
      to: mail,
      customerName: name || comp || 'Customer',
      reference: rfqNumber,
      summary: `${Array.isArray(items) ? items.length : 1} line item(s) enquiry for ${comp || 'project material supply'}`,
      baseUrl,
    }).catch((custMailErr) => console.warn('[Customer RFQ Email Warning]:', custMailErr.message));

    // 2. Trigger internal export desk email notification with CSV attachment
    const rfqCsv = buildRfqCsv(rfqNumber, items);
    dispatchEmailNotification({
      type: 'RFQ Submission',
      reference: rfqNumber,
      customerName: name || 'Trishul Customer',
      email: mail,
      company: comp,
      phone: ph,
      country: cntry,
      incoterm: req.body.incoterm || null,
      deliveryPort: req.body.delivery_port || req.body.deliveryPort || null,
      certification: req.body.certification || null,
      testing: Array.isArray(req.body.testing) ? req.body.testing : [],
      items,
      summary: `${Array.isArray(items) ? items.length : 1} line item(s)`,
      attachments: [
        {
          filename: `${rfqNumber}-inquiry.csv`,
          content: Buffer.from(rfqCsv, 'utf8'),
          contentType: 'text/csv',
        },
      ],
    }).catch((mailErr) => console.warn('[RFQ Notification Warning]:', mailErr.message));

    return res.status(201).json({
      success: true,
      message: 'RFQ submitted successfully.',
      rfqNumber,
      reference: rfqNumber,
      rfqId,
      confirmationToken,
    });
  } catch (err) {
    console.error('[RFQ Submission Error]:', err);
    return res.status(500).json({ error: 'Failed to submit RFQ request.' });
  }
});

/**
 * GET /api/rfq/confirmation/:token
 * Retrieve confirmation details for a submitted RFQ by token
 */
router.get('/rfq/confirmation/:token', async (req, res) => {
  try {
    const rfq = await get(
      `SELECT reference, company, contact_name, email, phone, country, incoterm, delivery_port,
              target_lead_time, project_name, message, items, attachments, testing, certification,
              status, created_at
       FROM rfq_requests
       WHERE confirmation_token = ?`,
      [req.params.token]
    );

    if (!rfq) {
      return res.status(404).json({ error: 'This acknowledgement link is invalid or no longer available.' });
    }

    return res.json({
      ...rfq,
      items: typeof rfq.items === 'string' ? JSON.parse(rfq.items || '[]') : (rfq.items || []),
      attachments: typeof rfq.attachments === 'string' ? JSON.parse(rfq.attachments || '[]') : (rfq.attachments || []),
      testing: typeof rfq.testing === 'string' ? JSON.parse(rfq.testing || '[]') : (rfq.testing || []),
    });
  } catch (err) {
    console.error('[RFQ Confirmation Fetch Error]:', err);
    return res.status(500).json({ error: 'Failed to retrieve RFQ confirmation.' });
  }
});

/**
 * POST /api/cad-download
 */
router.post('/cad-download', async (req, res) => {
  try {
    const { part_code, partCode, email, name, company } = req.body;
    const part = part_code || partCode;
    const mail = email || req.user?.email;

    if (!part || !mail) {
      return res.status(400).json({ error: 'Part code and email are required.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO cad_downloads (id, user_id, part_code, email, name, company, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        req.user ? req.user.id : null,
        part,
        mail,
        name || req.user?.full_name || null,
        company || req.user?.company || null,
        now,
      ]
    );

    // Notify export desk
    dispatchEmailNotification({
      type: 'CAD Drawing Download Lead',
      reference: part,
      customerName: name || req.user?.full_name || 'CAD User',
      email: mail,
      company: company || req.user?.company || '',
      phone: '',
      summary: `Component Part Code: ${part}`,
    }).catch(() => {});

    return res.json({ success: true });
  } catch (err) {
    console.error('[CAD Download Error]:', err);
    return res.status(500).json({ error: 'Failed to record download.' });
  }
});

/**
 * POST /api/document-download
 */
router.post('/document-download', async (req, res) => {
  try {
    const { doc_id, docId, email, name, company } = req.body;
    const doc = doc_id || docId;
    const mail = email || req.user?.email;

    if (!doc || !mail) {
      return res.status(400).json({ error: 'Document ID and email are required.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO document_downloads (id, user_id, doc_id, email, name, company, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        req.user ? req.user.id : null,
        doc,
        mail,
        name || req.user?.full_name || null,
        company || req.user?.company || null,
        now,
      ]
    );

    // Notify export desk
    dispatchEmailNotification({
      type: 'Technical Document Download',
      reference: doc,
      customerName: name || req.user?.full_name || 'Document User',
      email: mail,
      company: company || req.user?.company || '',
      phone: '',
      summary: `Document ID: ${doc}`,
    }).catch(() => {});

    return res.json({ success: true });
  } catch (err) {
    console.error('[Document Download Error]:', err);
    return res.status(500).json({ error: 'Failed to record document download.' });
  }
});

/**
 * POST /api/contact & POST /api/enquiries
 * General enquiry and contact desk submission
 */
const handleContactSubmission = async (req, res) => {
  try {
    const { name, contact_name, email, phone, company, subject, message, notes, hp_field } = req.body;
    if (hp_field) {
      return res.status(200).json({ success: true, message: 'Message received.' });
    }

    const senderName = (name || contact_name || req.user?.full_name || 'Customer').trim();
    const senderEmail = (email || req.user?.email || '').trim().toLowerCase();
    const senderPhone = (phone || req.user?.phone || '').trim();
    const senderCompany = (company || req.user?.company || '').trim();
    const senderMessage = (message || notes || '').trim();
    const senderSubject = (subject || 'General Inquiry').trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!senderEmail || !emailRegex.test(senderEmail)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!senderMessage) {
      return res.status(400).json({ error: 'Please enter a message or inquiry details.' });
    }

    const inqId = crypto.randomUUID();
    const now = new Date().toISOString();
    let userId = req.user?.id || null;

    if (!userId && senderEmail) {
      try {
        const u = await get('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [senderEmail]);
        if (u?.id) userId = u.id;
      } catch {}
    }

    // Save into inquiries table if user exists
    if (userId) {
      await run(
        `INSERT INTO inquiries (id, user_id, subject, message, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'Open', ?, ?)`,
        [inqId, userId, senderSubject, senderMessage, now, now]
      ).catch(() => {});
    }

    // Record activity history
    const histId = crypto.randomUUID();
    await run(
      `INSERT INTO request_activity_history (id, request_id, actor_type, actor_id, actor_name, action, old_status, new_status, message, is_internal, email_sent, created_at)
       VALUES (?, ?, 'customer', ?, ?, 'CONTACT_ENQUIRY', NULL, 'Open', ?, 0, 1, ?)`,
      [histId, inqId, userId, senderName, `Enquiry: ${senderSubject} - ${senderMessage.slice(0, 150)}`, now]
    ).catch(() => {});

    // Notify export desk
    dispatchEmailNotification({
      type: 'General Contact Enquiry',
      reference: inqId.slice(0, 8).toUpperCase(),
      customerName: senderName,
      email: senderEmail,
      company: senderCompany,
      phone: senderPhone,
      summary: `${senderSubject}: ${senderMessage}`,
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Your inquiry has been received. Our technical sales desk will respond shortly.',
      inquiryId: inqId,
    });
  } catch (err) {
    console.error('[Contact Submission Error]:', err);
    return res.status(500).json({ error: 'Failed to process inquiry. Please try again.' });
  }
};

router.post('/contact', handleContactSubmission);
router.post('/enquiries', handleContactSubmission);

/**
 * POST /api/vendors & POST /api/vendor-registration
 * Supplier & vendor onboarding submission
 */
const handleVendorSubmission = async (req, res) => {
  try {
    const {
      company_name,
      companyName,
      contact_person,
      contactPerson,
      name,
      email,
      phone,
      country,
      product_categories,
      productCategories,
      certifications,
      message,
      notes,
    } = req.body;

    const comp = (company_name || companyName || '').trim();
    const contact = (contact_person || contactPerson || name || '').trim();
    const mail = (email || '').trim().toLowerCase();
    const ph = (phone || '').trim();
    const cntry = (country || 'India').trim();
    const cats = Array.isArray(product_categories || productCategories)
      ? (product_categories || productCategories).join(', ')
      : String(product_categories || productCategories || '');
    const certs = Array.isArray(certifications)
      ? certifications.join(', ')
      : String(certifications || '');
    const msg = (message || notes || '').trim();

    if (!comp) {
      return res.status(400).json({ error: 'Company name is required.' });
    }
    if (!contact) {
      return res.status(400).json({ error: 'Contact person name is required.' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!mail || !emailRegex.test(mail)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO vendor_registrations (id, company_name, contact_person, email, phone, country, product_categories, certifications, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?)`,
      [id, comp, contact, mail, ph || null, cntry || null, cats || null, certs || null, msg || null, now]
    );

    // Notify procurement desk
    dispatchEmailNotification({
      type: 'Vendor Supplier Registration',
      reference: `VND-${id.slice(0, 8).toUpperCase()}`,
      customerName: contact,
      email: mail,
      company: comp,
      phone: ph,
      summary: `Categories: ${cats || '—'}, Certifications: ${certs || '—'}`,
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Vendor onboarding details submitted successfully. Our procurement team will review your profile.',
      vendorId: id,
    });
  } catch (err) {
    console.error('[Vendor Registration Error]:', err);
    return res.status(500).json({ error: 'Failed to submit vendor registration.' });
  }
};

router.post('/vendors', handleVendorSubmission);
router.post('/vendor-registration', handleVendorSubmission);

/**
 * POST /api/boq/parse
 * Parse raw tabular MTO / BOQ CSV or text input into structured lines
 */
router.post('/boq/parse', (req, res) => {
  try {
    const { text, content } = req.body;
    const raw = String(text || content || '').trim();
    if (!raw) {
      return res.status(400).json({ error: 'No content provided for parsing.' });
    }

    const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const parsed = [];

    for (const line of lines) {
      const parts = line.split(/[,\t;|]+/).map((p) => p.trim());
      if (parts.length >= 2) {
        parsed.push({
          material: parts[0] || 'Inconel 625',
          product: parts[1] || 'Weld Neck Flanges',
          size: parts[2] || '',
          rating: parts[3] || '',
          quantity: parseInt(parts[4], 10) || 1,
          unit: parts[5] || 'pcs',
        });
      }
    }

    return res.json({
      success: true,
      count: parsed.length,
      lines: parsed,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to parse BOQ input.' });
  }
});

export default router;
