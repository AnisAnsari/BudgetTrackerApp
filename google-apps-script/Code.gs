/**
 * Budget Tracker — Google Apps Script
 * 
 * 1. Open your Google Sheet
 * 2. Extensions → Apps Script
 * 3. Paste this code
 * 4. Deploy → New Deployment → Web App
 * 5. Set "Execute as: Me", "Who has access: Anyone"
 * 6. Copy the URL → paste into app Settings
 */

function doGet(e) {
  const action = e?.parameter?.action || 'get';

  if (action === 'ping') {
    return jsonResponse({ ok: true, message: 'Budget Tracker API is live' });
  }

  if (action === 'get') {
    return getTransactions();
  }

  if (action === 'preview') {
    return previewData();
  }

  return jsonResponse({ error: 'Unknown action' });
}

function doPost(e) {
  try {
    const data = JSON.parse(e?.postData?.contents || '{}');
    const { action, transaction, id } = data;

    switch (action) {
      case 'create': return createTransaction(transaction);
      case 'update': return updateTransaction(transaction);
      case 'delete': return deleteTransaction(id);
      default: return jsonResponse({ error: 'Unknown action' }, 400);
    }
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

function getTransactions() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const rows = sheet.getDataRange().getValues();

  const transactions = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const parsed = parseRow(row, i);

    if (parsed) {
      transactions.push({
        id: Utilities.base64Encode(
          Utilities.computeDigest(
            Utilities.DigestAlgorithm.MD5,
            `${parsed.date}_${parsed.amount}_${parsed.category}_${i}_${parsed.type}`
          )
        ).substring(0, 16),
        date: parsed.date,
        category: parsed.category,
        description: parsed.description,
        amount: Math.abs(parsed.amount),
        type: parsed.type,
        synced: true,
      });
    }
  }

  transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

  return jsonResponse(transactions);
}

/**
 * Preview: returns raw data for debugging
 */
function previewData() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const rows = sheet.getDataRange().getValues();

  const preview = [];
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const r = rows[i];
    preview.push({
      row: i,
      date: String(r[0] || ''),
      salary: String(r[1] || ''),
      expenses: String(r[2] || ''),
      amount: String(r[3] || ''),
      note: String(r[4] || ''),
      balance: String(r[5] || ''),
    });
  }

  return jsonResponse({
    totalRows: rows.length,
    sheetName: sheet.getName(),
    sample: preview,
  });
}

/**
 * Parse a single row from your Google Sheet.
 *
 * Your columns:
 *   A = Date       B = Salary    C = Expenses
 *   D = Amount     E = Note      F = Balance
 *
 * INCOME: Column B has a number
 * EXPENSE: Column C has text → amount from D, or embedded in E
 */
function parseRow(row, index) {
  const dateRaw = String(row[0] || '').trim();
  const salaryRaw = String(row[1] || '').trim();
  const expenseRaw = String(row[2] || '').trim();
  const amountRaw = String(row[3] || '').trim();
  const noteRaw = String(row[4] || '').trim();

  // Skip completely empty rows
  if (!dateRaw && !salaryRaw && !expenseRaw && !amountRaw && !noteRaw) {
    return null;
  }

  const date = normalizeDate(dateRaw);
  const description = constructDescription(expenseRaw, noteRaw);

  // ----- INCOME (Salary column) -----
  const salaryVal = parseNumber(salaryRaw);
  if (salaryVal > 0) {
    return {
      date: date,
      category: 'Salary',
      description: description || 'Salary credited',
      amount: salaryVal,
      type: 'income',
    };
  }

  // ----- EXPENSE -----
  const amountFromCol = parseNumber(amountRaw);
  let amount = amountFromCol;
  let category = expenseRaw ? guessCategory(expenseRaw) : 'Other Expense';

  // If Amount column is empty, try extracting from Note
  if (amount <= 0 && noteRaw) {
    amount = extractAmountFromNote(noteRaw);
  }

  // If still no amount, try extracting from Expenses column text itself
  if (amount <= 0 && expenseRaw) {
    amount = extractAmountFromNote(expenseRaw);
  }

  // Skip zero-amount or non-transaction rows
  if (amount <= 0) return null;

  // Skip rows that are just credit-card reminders with 0 balance
  if (amount <= 1 && (expenseRaw.toLowerCase().includes('credit card') || expenseRaw.toLowerCase().includes('card'))) {
    return null;
  }

  return {
    date: date,
    category: category,
    description: description,
    amount: amount,
    type: 'expense',
  };
}

/**
 * Build a clean description from expense text + note.
 */
function constructDescription(expenseText, noteText) {
  if (expenseText && noteText) {
    // Remove the amount-like patterns from note to keep description clean
    let clean = noteText;
    // Remove patterns like "15k", "2447", "194149" at the start
    clean = clean.replace(/^[\d,.\s]*k?\s*/i, '');
    // Remove "total bill XXXX" prefix
    clean = clean.replace(/^total\s*bill\s*[\d,.]+\s*/i, '');
    // Remove "pay XXXX" pattern  
    clean = clean.replace(/^pay\s*[\d,.]+\s*/i, '');

    if (clean.trim()) {
      return `${expenseText} — ${clean.trim()}`;
    }
    return expenseText;
  }
  return noteText || expenseText || '';
}

/**
 * Parse "60k" → 60000, "15k" → 15000, "2.5k" → 2500, "5000" → 5000
 */
function parseNumber(str) {
  if (!str) return 0;
  const s = str.trim().replace(/,/g, '').replace(/\s+/g, ' ');

  // Direct number
  if (!isNaN(parseFloat(s))) {
    return parseFloat(s);
  }

  return 0;
}

/**
 * Extract amount from a note string like
 * "total bill 2447 cred gpay..." → 2447
 * "15k cash and 3k..." → 15000 (first k-value)
 * "10k withdraw" → 10000
 * "pay 3448 Gpay PNB direct pay..." → 3448
 */
function extractAmountFromNote(text) {
  if (!text) return 0;

  const t = text.trim().replace(/,/g, '');

  // Priority 1: "total bill XXXX" or "total XXXX"
  const totalBill = t.match(/total\s*(?:bill\s*)?([\d,.]+)/i);
  if (totalBill) return parseFloat(totalBill[1].replace(/,/g, ''));

  // Priority 2: "pay XXXX" or "paid XXXX"
  const payMatch = t.match(/\b(?:pay|paid|gave)\s*([\d,.]+)/i);
  if (payMatch) return parseFloat(payMatch[1].replace(/,/g, ''));

  // Priority 3: "XXXXk" or "XXXX k" notation
  const kMatch = t.match(/(\d+\.?\d*)\s*k\b/i);
  if (kMatch) return parseFloat(kMatch[1]) * 1000;

  // Priority 4: first standalone number (≥ 100)
  const nums = t.match(/\b(\d{3,})\b/g);
  if (nums && nums.length > 0) {
    return Math.max(...nums.map(n => parseFloat(n)));
  }

  // Priority 5: any remaining number
  const anyNum = t.match(/\b(\d+)\b/);
  if (anyNum) return parseFloat(anyNum[1]);

  return 0;
}

/**
 * Normalize dd-mm-yyyy or d-m-yyyy to yyyy-MM-dd
 */
function normalizeDate(raw) {
  if (!raw) {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  try {
    const str = String(raw).trim();
    const parts = str.split(/[-/]/);
    if (parts.length === 3) {
      const d = parseInt(parts[0]);
      const m = parseInt(parts[1]) - 1;
      const y = parseInt(parts[2]);
      if (d >= 1 && d <= 31 && m >= 0 && m <= 11 && y >= 2000 && y <= 2100) {
        return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
    return new Date().toISOString().split('T')[0];
  } catch (e) {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Map expense text to a category
 */
function guessCategory(text) {
  const lower = text.toLowerCase();

  if (/\b(salary|credit)\b/.test(lower)) return 'Salary';
  if (/\b(rent|mhada|maintenance)\b/.test(lower)) return 'Rent';
  if (/\b(light|bill|electricity|water|gas|phone|mobile|utility)\b/.test(lower)) return 'Bills & Utilities';
  if (/\b(credit\s*card|emi|loan|hdfc|icici|axis|citi|pnb|bank)\b/.test(lower)) return 'Bills & Utilities';
  if (/\b(food|restaurant|zomato|swiggy|grocery|dining|eat)\b/.test(lower)) return 'Food & Dining';
  if (/\b(petrol|fuel|car|uber|ola|transport|bus|train)\b/.test(lower)) return 'Transportation';
  if (/\b(shopping|reliance|clothes|mall|amazon|flipkart)\b/.test(lower)) return 'Shopping';
  if (/\b(entertainment|movie|netflix|game)\b/.test(lower)) return 'Entertainment';
  if (/\b(health|medical|doctor|hospital|medicine|insurance)\b/.test(lower)) return 'Health';
  if (/\b(education|book|course|class|school|college|fee)\b/.test(lower)) return 'Education';
  if (/\b(pocket|money|given|bishi|cash|tehmina)\b/.test(lower)) return 'Other Expense';
  if (/\b(transfer)\b/.test(lower)) return 'Other Expense';

  return 'Other Expense';
}

function createTransaction(transaction) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const formattedDate = formatDateForSheet(transaction.date);

  if (transaction.type === 'income') {
    sheet.appendRow([formattedDate, transaction.amount, '', '', transaction.description || '', '']);
  } else {
    sheet.appendRow([formattedDate, '', transaction.category, transaction.amount, transaction.description || '', '']);
  }

  return jsonResponse({ success: true });
}

function updateTransaction(transaction) {
  return jsonResponse({ success: true });
}

function deleteTransaction(id) {
  return jsonResponse({ success: true });
}

function formatDateForSheet(dateStr) {
  if (!dateStr) return new Date();
  try {
    const d = new Date(dateStr);
    return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd-MM-yyyy');
  } catch (e) {
    return new Date();
  }
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
