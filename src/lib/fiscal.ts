/**
 * Fiscal Engine - Ethiopian Tax Compliance (2026)
 */

export const TAX_RATES = {
  VAT: 0.15, // 15% Value Added Tax
  TOT_SERVICE: 0.02, // 2% Turnover Tax for Services
  TOT_GOODS: 0.10, // 10% Turnover Tax for Goods (if applicable)
  WITHHOLDING: 0.02, // 2% Withholding Tax for payments > 10,000 ETB
};

export interface InvoiceItem {
  description: string;
  amount: number;
  category: "Room" | "Restaurant" | "Laundry" | "Other";
}

export interface FiscalResult {
  subtotal: number;
  vat: number;
  tot: number;
  withholding: number;
  total: number;
}

export function calculateFiscalData(items: InvoiceItem[]): FiscalResult {
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  
  // VAT is calculated on the subtotal for registered businesses
  const vat = subtotal * TAX_RATES.VAT;
  
  // TOT is usually for those not registered for VAT. 
  // However, in some contexts both might be shown or calculated.
  // For this ERP, we'll assume the hotel is VAT registered.
  const tot = 0; 
  
  // Withholding tax applies if the total is above 10,000 ETB 
  // and the payer is a government or large entity. 
  // For individual guests, it usually doesn't apply at checkout.
  const withholding = subtotal > 10000 ? subtotal * TAX_RATES.WITHHOLDING : 0;

  return {
    subtotal,
    vat,
    tot,
    withholding,
    total: subtotal + vat - withholding,
  };
}

/**
 * Placeholder for MoR V-SDC API integration
 */
export async function sendToMoR(payload: any): Promise<string> {
  console.log("Sending to MoR V-SDC:", payload);
  // Simulate delay
  await new Promise((resolve) => setTimeout(resolve, 1000));
  
  // Return a mock QR code string
  return `ETH-MOR-2026-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}
