import * as Templates from './printTemplates';

export type PrintType = 'pos_receipt' | 'invoice' | 'guest_profile' | 'payroll_slip' | 'financial_report' | 'inventory_voucher';

export interface PrintOptions {
  preview?: boolean;
}

/**
 * PrintingService
 * Handles centralized printing for the Karibu ERP system.
 */
class PrintingService {
  /**
   * Main print entry point
   */
  public static async print(type: PrintType, data: any, options: PrintOptions = {}) {
    const html = this.generateHtml(type, data);
    
    if (options.preview) {
      this.openPreview(html);
    } else {
      this.executePrint(html);
    }
  }

  /**
   * Generates the final HTML content for the document type
   */
  private static generateHtml(type: PrintType, data: any): string {
    let content = '';
    
    switch (type) {
      case 'pos_receipt':
        content = Templates.getPosReceiptTemplate(data);
        break;
      case 'invoice':
        content = Templates.getInvoiceTemplate(data);
        break;
      case 'guest_profile':
        content = Templates.getGuestProfileTemplate(data);
        break;
      case 'payroll_slip':
        content = Templates.getPayrollSlipTemplate(data);
        break;
      case 'inventory_voucher':
        content = Templates.getInventoryVoucherTemplate(data);
        break;
      case 'financial_report':
        content = Templates.getFinancialReportTemplate(data);
        break;
      default:
        throw new Error(`Unknown print type: ${type}`);
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Karibu ERP - Print</title>
        <style>${Templates.BASE_PRINT_CSS}</style>
      </head>
      <body>
        ${content}
        <script>
          window.onload = function() {
            window.print();
            // Automatically close if not in preview mode
            if (!window.location.search.includes('preview')) {
               setTimeout(() => window.close(), 500);
            }
          }
        </script>
      </body>
      </html>
    `;
  }

  /**
   * Opens a new window and triggers the print dialog
   */
  private static executePrint(html: string) {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      alert("Please allow popups to print documents.");
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
  }

  /**
   * Opens a new window for preview without immediate closing
   */
  private static openPreview(html: string) {
    const previewWindow = window.open('?preview=true', '_blank', 'width=800,height=800');
    if (!previewWindow) return;
    previewWindow.document.write(html);
    previewWindow.document.close();
  }
}

export default PrintingService;
