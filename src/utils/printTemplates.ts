/**
 * Karibu ERP - Centralized Print Templates
 * All templates are designed for professional, tax-compliant output.
 */

export const BASE_PRINT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
  
  @page { margin: 10mm; }
  
  body {
    font-family: 'Inter', -apple-system, sans-serif;
    color: #1a1a1a;
    line-height: 1.4;
    font-size: 12px;
    margin: 0;
    padding: 0;
  }

  .print-container { width: 100%; max-width: 800px; margin: 0 auto; }
  .receipt-container { width: 80mm; margin: 0 auto; padding: 5mm; }

  .header { text-align: center; margin-bottom: 20px; }
  .logo { width: 60px; height: 60px; object-contain: contain; margin-bottom: 10px; }
  .hotel-name { font-size: 18px; font-weight: 900; text-transform: uppercase; margin: 0; }
  .hotel-details { font-size: 10px; color: #666; margin-top: 5px; }

  .document-title { 
    text-align: center; 
    text-transform: uppercase; 
    font-weight: 900; 
    letter-spacing: 2px; 
    margin: 20px 0; 
    font-size: 16px;
    border-top: 2px solid #000;
    border-bottom: 2px solid #000;
    padding: 10px 0;
  }

  .info-grid { display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
  .info-box h3 { font-size: 10px; font-weight: 900; text-transform: uppercase; color: #999; margin-bottom: 5px; }
  .info-box p { margin: 0; font-weight: 700; }

  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th { text-align: left; padding: 10px; background: #f8fafc; font-size: 10px; font-weight: 900; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
  td { padding: 10px; border-bottom: 1px solid #f1f5f9; }
  
  .text-right { text-align: right; }
  .font-bold { font-weight: 700; }
  .uppercase { text-transform: uppercase; }

  .totals-section { width: 300px; margin-left: auto; border-top: 2px solid #000; padding-top: 10px; }
  .total-row { display: flex; justify-content: space-between; padding: 5px 0; }
  .grand-total { font-size: 16px; font-weight: 900; border-top: 1px solid #e2e8f0; margin-top: 10px; padding-top: 10px; }

  .footer { text-align: center; margin-top: 50px; font-size: 10px; color: #999; }
  .legal { font-size: 8px; margin-top: 10px; font-style: italic; }

  @media print {
    .no-print { display: none; }
    body { -webkit-print-color-adjust: exact; }
  }
`;

export const getPosReceiptTemplate = (data: any) => `
  <div class="receipt-container">
    <div class="header">
      <img src="/logo.png" class="logo" />
      <h1 class="hotel-name">KARIBU HOTEL</h1>
      <div class="hotel-details">
        <p>Addis Ababa, Ethiopia | TIN: 0012345678</p>
        <p>Cashier: System Admin | Terminal: POS-01</p>
      </div>
    </div>

    <div class="document-title" style="font-size: 14px; border: none; border-bottom: 1px dashed #000;">CASH RECEIPT</div>

    <div style="font-size: 10px; margin-bottom: 15px;">
      <p>Invoice: <strong>${data.invoice_number}</strong></p>
      <p>Date: ${new Date(data.created_at).toLocaleString()}</p>
    </div>

    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="text-right">Qty</th>
          <th class="text-right">Total</th>
        </tr>
      </thead>
      <tbody>
        ${data.items.map((item: any) => `
          <tr>
            <td>
              <div class="font-bold uppercase">${item.name}</div>
              <div style="font-size: 8px; color: #666;">@ ${item.unit_price.toFixed(2)}</div>
            </td>
            <td class="text-right">${item.quantity}</td>
            <td class="text-right">${item.total_price.toFixed(2)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals-section" style="width: 100%;">
      <div class="total-row"><span>Subtotal (Net)</span><span>${(data.total_amount - data.total_vat).toFixed(2)}</span></div>
      <div class="total-row"><span>VAT (15%)</span><span>${data.total_vat.toFixed(2)}</span></div>
      <div class="total-row grand-total"><span>TOTAL</span><span>${data.total_amount.toFixed(2)}</span></div>
    </div>

    <div class="footer">
      <p>Thank you for choosing Karibu!</p>
      <div class="legal">Pos software by Karibu ERP</div>
    </div>
  </div>
`;

export const getInvoiceTemplate = (data: any) => `
  <div class="print-container">
    <div class="header" style="text-align: left; display: flex; justify-content: space-between; align-items: start;">
      <div>
        <img src="/logo.png" class="logo" />
        <h1 class="hotel-name">KARIBU HOTEL PLC</h1>
        <p class="hotel-details">Bole Road, Addis Ababa, Ethiopia<br/>TIN: 0012345678 | VAT Reg: 1234567890</p>
      </div>
      <div style="text-align: right;">
        <h1 style="font-size: 32px; font-weight: 900; color: #e2e8f0; margin: 0;">INVOICE</h1>
        <p style="font-weight: 900; margin: 0;"># ${data.reference}</p>
      </div>
    </div>

    <div class="document-title">TAX INVOICE</div>

    <div class="info-grid">
      <div class="info-box">
        <h3>Customer Details</h3>
        <p>${data.customer_name || 'Walk-in Guest'}</p>
        <p style="font-weight: 400; font-size: 11px;">${data.customer_phone || ''}</p>
      </div>
      <div class="info-box" style="text-align: right;">
        <h3>Invoice Information</h3>
        <p>Issue Date: ${data.issue_date}</p>
        <p>Due Date: ${data.due_date}</p>
        <p>Status: <span class="uppercase">${data.status}</span></p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="text-right">Qty</th>
          <th class="text-right">Unit Price</th>
          <th class="text-right">Line Total</th>
        </tr>
      </thead>
      <tbody>
        ${data.lines.map((line: any) => `
          <tr>
            <td>${line.description}</td>
            <td class="text-right">${line.quantity}</td>
            <td class="text-right">${line.unit_price.toFixed(2)}</td>
            <td class="text-right font-bold">${line.line_total.toFixed(2)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals-section">
      <div class="total-row"><span>Subtotal</span><span>${data.subtotal.toFixed(2)}</span></div>
      <div class="total-row"><span>Total VAT (15%)</span><span>${data.tax_amount.toFixed(2)}</span></div>
      <div class="total-row grand-total"><span>TOTAL PAYABLE</span><span>${data.total_amount.toFixed(2)}</span></div>
    </div>

    <div style="margin-top: 40px; padding: 20px; background: #f8fafc; border-radius: 8px; font-size: 10px;">
      <p><strong>Notes:</strong> Please pay within the due date to avoid service interruption.</p>
    </div>

    <div class="footer">
      <p>This is a computer-generated tax invoice and does not require a physical signature.</p>
      <div class="legal">Printed by ${data.printed_by || 'System'} on ${new Date().toLocaleString()}</div>
    </div>
  </div>
`;

export const getGuestProfileTemplate = (data: any) => `
  <div class="print-container">
    <div class="header">
      <img src="/logo.png" class="logo" />
      <h1 class="hotel-name">KARIBU HOTEL</h1>
      <p class="hotel-details">Guest Management Services</p>
    </div>

    <div class="document-title">Guest Profile & Stay History</div>

    <div class="info-grid">
      <div class="info-box">
        <h3>Full Name</h3>
        <p>${data.name}</p>
      </div>
      <div class="info-box">
        <h3>Contact Info</h3>
        <p>${data.phone} | ${data.nationality || 'N/A'}</p>
      </div>
    </div>

    <h3 class="uppercase" style="font-size: 10px; border-bottom: 2px solid #000; padding-bottom: 5px; margin-top: 30px;">Stay History</h3>
    <table>
      <thead>
        <tr>
          <th>Room</th>
          <th>Check-in</th>
          <th>Check-out</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.history.map((stay: any) => `
          <tr>
            <td class="font-bold">${stay.room_number || 'N/A'}</td>
            <td>${stay.check_in_date}</td>
            <td>${stay.check_out_date}</td>
            <td><span class="uppercase" style="font-size: 9px; padding: 2px 6px; background: #f1f5f9;">${stay.status}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="footer">
      <p>Karibu Guest Experience | Standard Print Format</p>
    </div>
  </div>
`;


export const getInventoryVoucherTemplate = (data: any) => `
  <div class="print-container">
    <div class="header">
      <img src="/logo.png" class="logo" />
      <h1 class="hotel-name">KARIBU HOTEL</h1>
      <p class="hotel-details">Inventory & Supply Chain Department</p>
    </div>

    <div class="document-title">${data.title || 'Inventory Voucher'}</div>

    <div class="info-grid">
      <div class="info-box">
        <h3>Reference</h3>
        <p>${data.reference}</p>
        <p style="font-weight: 400; font-size: 11px;">Type: ${data.voucher_type}</p>
      </div>
      <div class="info-box" style="text-align: right;">
        <h3>Date</h3>
        <p>${data.date || new Date().toLocaleDateString()}</p>
        <p style="font-weight: 400; font-size: 11px;">Status: POSTED</p>
      </div>
    </div>

    <div class="info-grid" style="margin-top: -10px; margin-bottom: 20px; grid-template-cols: 1fr;">
      <div class="info-box">
        <h3>Details</h3>
        <p>${data.details || ''}</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="text-right">Qty</th>
          ${data.show_price ? '<th class="text-right">Unit Price</th><th class="text-right">Total</th>' : ''}
        </tr>
      </thead>
      <tbody>
        ${data.items.map((item: any) => `
          <tr>
            <td>${item.name}</td>
            <td class="text-right">${item.quantity}</td>
            ${data.show_price ? `
              <td class="text-right">${item.price.toFixed(2)}</td>
              <td class="text-right font-bold">${(item.quantity * item.price).toFixed(2)}</td>
            ` : ''}
          </tr>
        `).join('')}
      </tbody>
    </table>

    ${data.total_value ? `
      <div class="totals-section">
        <div class="total-row grand-total"><span>TOTAL VALUE</span><span>${data.total_value.toFixed(2)} ETB</span></div>
      </div>
    ` : ''}

    <div style="margin-top: 50px; display: grid; grid-template-cols: 1fr 1fr; gap: 40px; text-align: center;">
      <div style="border-top: 1px solid #000; padding-top: 10px;">
        <p style="font-size: 10px; font-weight: 900; text-transform: uppercase;">Issued / Received By</p>
      </div>
      <div style="border-top: 1px solid #000; padding-top: 10px;">
        <p style="font-size: 10px; font-weight: 900; text-transform: uppercase;">Approved By</p>
      </div>
    </div>

    <div class="footer">
      <p>Karibu ERP Inventory Control System</p>
    </div>
  </div>
`;

export const getFinancialReportTemplate = (data: any) => `
  <div class="print-container">
    <div class="header">
      <img src="/logo.png" class="logo" />
      <h1 class="hotel-name">KARIBU HOTEL PLC</h1>
      <p class="hotel-details">Addis Ababa, Ethiopia | Finance Department</p>
    </div>

    <div class="document-title">${data.title}</div>

    <div class="info-grid">
      <div class="info-box">
        <h3>Report Period</h3>
        <p>${data.period || 'N/A'}</p>
      </div>
      <div class="info-box" style="text-align: right;">
        <h3>Execution Date</h3>
        <p>${new Date().toLocaleString()}</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Category / Description</th>
          <th class="text-right">Balance (ETB)</th>
        </tr>
      </thead>
      <tbody>
        ${data.sections.map((section: any) => `
          <tr style="background: #f8fafc;">
            <td colspan="2"><h4 class="uppercase" style="margin: 0; font-size: 10px;">${section.title}</h4></td>
          </tr>
          ${section.rows.map((row: any) => `
            <tr>
              <td style="padding-left: 20px;">${row.label}</td>
              <td class="text-right ${row.isTotal ? 'font-bold' : ''}">${row.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
          `).join('')}
        `).join('')}
      </tbody>
    </table>

    <div class="totals-section">
      <div class="total-row grand-total">
        <span>${data.grandTotalLabel || 'Net Totals'}</span>
        <span>${data.grandTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</span>
      </div>
    </div>

    <div class="footer">
      <p>Confidential Financial Statement &bull; Karibu Hotel ERP Governance</p>
    </div>
  </div>
`;

export const getPayrollSlipTemplate = (data: any) => `
  <div class="print-container">
    <div class="header">
      <img src="/logo.png" class="logo" />
      <h1 class="hotel-name">KARIBU HOTEL</h1>
      <p class="hotel-details">Addis Ababa, Ethiopia | Human Resources Department</p>
    </div>

    <div class="document-title">PAYSLIP / SALARY ADVICE</div>

    <div class="info-grid">
      <div class="info-box">
        <h3>Employee Name</h3>
        <p>${data.employee_name}</p>
        <p style="font-weight: 400; font-size: 11px;">Code: ${data.employee_code}</p>
      </div>
      <div class="info-box" style="text-align: right;">
        <h3>Pay Period</h3>
        <p>${data.period_start} to ${data.period_end}</p>
        <p style="font-weight: 400; font-size: 11px;">Status: PAID</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="text-right">Earnings</th>
          <th class="text-right">Deductions</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Base Salary</td>
          <td class="text-right">${data.base_salary.toLocaleString()}</td>
          <td class="text-right">-</td>
        </tr>
        ${data.bonuses > 0 ? `
          <tr>
            <td>Overtime / Bonuses</td>
            <td class="text-right">${data.bonuses.toLocaleString()}</td>
            <td class="text-right">-</td>
          </tr>
        ` : ''}
        ${data.deductions > 0 ? `
          <tr>
            <td>Leave Deductions / Others</td>
            <td class="text-right">-</td>
            <td class="text-right text-red-600">(${data.deductions.toLocaleString()})</td>
          </tr>
        ` : ''}
      </tbody>
    </table>

    <div class="totals-section">
      <div class="total-row"><span>Gross Earnings</span><span>${(data.base_salary + data.bonuses).toLocaleString()} ETB</span></div>
      <div class="total-row"><span>Total Deductions</span><span>(${data.deductions.toLocaleString()}) ETB</span></div>
      <div class="total-row grand-total">
        <span>NET PAYABLE</span>
        <span>${data.net_salary.toLocaleString()} ETB</span>
      </div>
    </div>

    <div style="margin-top: 50px; border: 1px dashed #ccc; padding: 15px; font-size: 10px;">
      <p><strong>Note:</strong> This is an electronically generated payslip. For any discrepancies, please contact the HR department within 3 days of receipt.</p>
    </div>

    <div style="margin-top: 40px; display: grid; grid-template-cols: 1fr 1fr; gap: 40px; text-align: center;">
      <div style="border-top: 1px solid #000; padding-top: 10px;">
        <p style="font-size: 10px; font-weight: 900; text-transform: uppercase;">Employee Signature</p>
      </div>
      <div style="border-top: 1px solid #000; padding-top: 10px;">
        <p style="font-size: 10px; font-weight: 900; text-transform: uppercase;">Authorized Signatory</p>
      </div>
    </div>

    <div class="footer">
      <p>Karibu ERP HR Management &bull; Confidential Document</p>
    </div>
  </div>
`;
