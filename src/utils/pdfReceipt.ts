import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { PaymentMethod, TransactionRecord } from '../../shared/types.ts';

function formatPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'upi':
      return 'UPI Sandbox';
    case 'card':
      return 'Debit/Credit Card Sandbox';
    case 'netbanking':
      return 'Net Banking Sandbox';
    case 'zero_payment':
      return 'Zero-Payment Subsidy Confirmation';
  }
}

function drawFictionalLogo(doc: jsPDF, x: number, y: number, size: number): void {
  const s = size / 64;
  // Navy card emblem matching ERationLogo.tsx (fictional project logo, no govt seal)
  doc.setFillColor(15, 39, 71);
  doc.roundedRect(x + 2 * s, y + 2 * s, 60 * s, 60 * s, 10 * s, 10 * s, 'F');

  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.35);
  doc.roundedRect(x + 5 * s, y + 5 * s, 54 * s, 54 * s, 8 * s, 8 * s, 'S');

  // Stylized digital ration lines
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1.1);
  doc.line(x + 19 * s, y + 20 * s, x + 45 * s, y + 20 * s);
  doc.line(x + 19 * s, y + 30 * s, x + 37 * s, y + 30 * s);
  doc.line(x + 19 * s, y + 40 * s, x + 45 * s, y + 40 * s);

  // Saffron accent node
  doc.setFillColor(217, 119, 6);
  doc.circle(x + 44 * s, y + 30 * s, 4.5 * s, 'F');

  // Green civic base bar
  doc.setFillColor(22, 101, 52);
  doc.roundedRect(x + 14 * s, y + 49 * s, 36 * s, 4 * s, 1.5 * s, 1.5 * s, 'F');
}

function drawDemonstrationWatermark(doc: jsPDF): void {
  doc.setTextColor(232, 237, 243);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(38);
  doc.text('DEMONSTRATION RECEIPT', 105, 165, { align: 'center', angle: 34 });
  doc.setFontSize(11);
  doc.text('INDEPENDENT PROTOTYPE · NOT AN OFFICIAL GOVERNMENT DOCUMENT', 105, 180, {
    align: 'center',
    angle: 34,
  });
}

const RECEIPT_EMBLEM_URL = '/assets/aistudio/Glossy_Green_Ration_Card_Emblem_61c0a419.png';

async function loadEmblemDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = RECEIPT_EMBLEM_URL;
  });
}

function drawDocumentHeader(doc: jsPDF, emblemDataUrl: string | null): void {
  // Subtle light top civic banner framed by navy border
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 210, 36, 'F');

  // e-Ration India Emblem (left), falling back to project emblem if unavailable
  if (emblemDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(13, 5.5, 25, 25, 2, 2, 'F');
    doc.addImage(emblemDataUrl, 'PNG', 13.5, 6, 24, 24);
  } else {
    drawFictionalLogo(doc, 14, 7, 21);
  }

  // Project Title & Document Subtitle
  doc.setTextColor(15, 39, 71);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('e-RATION INDIA', 42, 14);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(22, 101, 52);
  doc.text('DIGITAL PUBLIC DISTRIBUTION MANAGEMENT SYSTEM', 42, 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('TRANSACTION RECEIPT', 42, 27);


  // Accent lines (saffron + civic green)
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 36, 210, 1.2, 'F');
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 37.2, 210, 1.2, 'F');
}

function drawTableHeader(doc: jsPDF, y: number): void {
  doc.setFillColor(15, 39, 71);
  doc.rect(14, y, 182, 8.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('S.No', 16.5, y + 5.7);
  doc.text('Product Name', 28, y + 5.7);
  doc.text('Qty', 96, y + 5.7, { align: 'right' });
  doc.text('Unit', 102, y + 5.7);
  doc.text('Unit Price', 139, y + 5.7, { align: 'right' });
  doc.text('Subsidy', 166, y + 5.7, { align: 'right' });
  doc.text('Total Amount', 193.5, y + 5.7, { align: 'right' });
}

export async function buildDemonstrationReceiptPdfDoc(
  tx: TransactionRecord,
  baseOrigin?: string,
): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const origin =
    baseOrigin || (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://eration-demo.local');
  const verifyUrl = `${origin}/#/verify-receipt?code=${encodeURIComponent(tx.verificationCode)}`;
  const [qrDataUrl, emblemDataUrl] = await Promise.all([
    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#0F2747', light: '#FFFFFF' },
    }),
    loadEmblemDataUrl(),
  ]);

  // Compute safe financial values and date/time formats
  const subtotal =
    tx.totalBasePrice ??
    Number(tx.items.reduce((sum, item) => sum + item.baseUnitPrice * item.quantity, 0).toFixed(2));
  const createdDate = new Date(tx.createdAt);
  const txDateStr = createdDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const txTimeStr = createdDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  const paymentRef = tx.gatewayRef || tx.receiptNumber;

  // 1. Background diagonal watermark first (behind all foreground boxes/text)
  drawDemonstrationWatermark(doc);

  // 2. Official-style Header
  drawDocumentHeader(doc, emblemDataUrl);

  // Disclaimer strip
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.rect(14, 42, 182, 8.5, 'FD');
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    'Disclaimer: Independent proposed civic-technology prototype. Fictional demonstration transaction — not an official government receipt.',
    105,
    47.4,
    { align: 'center' },
  );

  // 3. Side-by-side Beneficiary Details & Transaction Details Cards
  const cardTop = 54;
  const cardHeight = 46;
  const leftX = 14;
  const rightX = 108;
  const cardW = 88;

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(leftX, cardTop, cardW, cardHeight, 'S');
  doc.rect(rightX, cardTop, cardW, cardHeight, 'S');

  // Card Headers
  doc.setFillColor(241, 245, 249);
  doc.rect(leftX, cardTop, cardW, 7.5, 'F');
  doc.rect(rightX, cardTop, cardW, 7.5, 'F');
  doc.line(leftX, cardTop + 7.5, leftX + cardW, cardTop + 7.5);
  doc.line(rightX, cardTop + 7.5, rightX + cardW, cardTop + 7.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 39, 71);
  doc.text('BENEFICIARY DETAILS', leftX + 3, cardTop + 5.2);
  doc.text('TRANSACTION DETAILS', rightX + 3, cardTop + 5.2);

  const benRows: [string, string][] = [
    ['Beneficiary Name:', tx.beneficiaryName],
    ['Masked Card Ref:', tx.maskedCardRef],
    ['State:', tx.stateName],
    ['District:', tx.districtName],
    ['Card Category:', tx.cardCategoryCode],
  ];

  const txRows: [string, string][] = [
    ['Transaction ID:', tx.transactionId],
    ['Transaction Date:', txDateStr],
    ['Transaction Time:', txTimeStr],
    ['Verification Status:', tx.verificationStatus === 'verified' ? 'VERIFIED (SIMULATED)' : tx.verificationStatus.toUpperCase()],
    ['Payment Status:', tx.paymentStatus.toUpperCase()],
  ];

  doc.setFontSize(8.2);
  for (let i = 0; i < 5; i++) {
    const rowY = cardTop + 13.5 + i * 6.8;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(benRows[i][0], leftX + 3, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const benVal = doc.splitTextToSize(String(benRows[i][1] || '-'), 52)[0] || '-';
    doc.text(benVal, leftX + 33, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(txRows[i][0], rightX + 3, rowY);
    doc.setFont('helvetica', 'normal');
    if (i === 4 && tx.paymentStatus === 'success') {
      doc.setTextColor(21, 128, 61);
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setTextColor(15, 23, 42);
    }
    const txVal = doc.splitTextToSize(String(txRows[i][1] || '-'), 50)[0] || '-';
    doc.text(txVal, rightX + 35, rowY);
  }

  // 4. Product Table Section
  let y = cardTop + cardHeight + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 39, 71);
  doc.text(`COMMODITY ENTITLEMENT SCHEDULE (CYCLE ${tx.billingMonth})`, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Receipt No: ${tx.receiptNumber}`, 196, y, { align: 'right' });

  y += 3;
  drawTableHeader(doc, y);
  y += 13;

  doc.setFontSize(8.5);
  for (let idx = 0; idx < tx.items.length; idx++) {
    const item = tx.items[idx];
    const wrappedName = doc.splitTextToSize(item.productName, 54) as string[];
    const rowLineHeight = Math.max(1, wrappedName.length) * 4.5;
    const rowBlockHeight = Math.max(8, rowLineHeight + 3.5);

    // Prevent colliding with payment summary & footer zone
    if (y + rowBlockHeight > 204) {
      doc.addPage();
      drawDemonstrationWatermark(doc);
      drawDocumentHeader(doc, emblemDataUrl);
      y = 44;
      drawTableHeader(doc, y);
      y += 13;
    }

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(String(idx + 1), 16.5, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(wrappedName, 28, y);

    doc.setFont('helvetica', 'normal');
    doc.text(String(item.quantity), 96, y, { align: 'right' });
    doc.text(item.unit, 102, y);
    doc.text(`INR ${item.baseUnitPrice.toFixed(2)}`, 139, y, { align: 'right' });

    doc.setTextColor(21, 128, 61);
    doc.text(`-INR ${item.lineSubsidyTotal.toFixed(2)}`, 166, y, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(
      item.lineTotal === 0 ? 'INR 0.00 (Free)' : `INR ${item.lineTotal.toFixed(2)}`,
      193.5,
      y,
      { align: 'right' },
    );

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(14, y + rowBlockHeight - 4.5, 196, y + rowBlockHeight - 4.5);
    y += rowBlockHeight;
  }

  // 5. Payment Summary Box (Ensure space above footer)
  if (y > 202) {
    doc.addPage();
    drawDemonstrationWatermark(doc);
    drawDocumentHeader(doc, emblemDataUrl);
    y = 46;
  } else {
    y += 4;
  }

  const summaryTop = y;
  const summaryHeight = 32;

  // Left box: Payment Method & Payment Reference
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(14, summaryTop, 92, summaryHeight, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 39, 71);
  doc.text('PAYMENT METHOD & REFERENCE', 17, summaryTop + 6.5);
  doc.line(14, summaryTop + 9, 106, summaryTop + 9);

  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Payment Method:', 17, summaryTop + 15.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  const methodText = doc.splitTextToSize(formatPaymentMethodLabel(tx.paymentMethod), 52)[0] || '-';
  doc.text(methodText, 48, summaryTop + 15.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Payment Ref:', 17, summaryTop + 22);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(doc.splitTextToSize(paymentRef, 52)[0] || '-', 48, summaryTop + 22);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Receipt Ref:', 17, summaryTop + 28.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(tx.receiptNumber, 48, summaryTop + 28.5);

  // Right box: Subtotal, Subsidy, Total Payable
  doc.setFillColor(248, 250, 252);
  doc.rect(110, summaryTop, 86, summaryHeight, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 39, 71);
  doc.text('PAYMENT SUMMARY (INR)', 113, summaryTop + 6.5);
  doc.line(110, summaryTop + 9, 196, summaryTop + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal (Demo Market Value):', 113, summaryTop + 15.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`INR ${subtotal.toFixed(2)}`, 193, summaryTop + 15.5, { align: 'right' });

  doc.setTextColor(21, 128, 61);
  doc.text('Demonstration Subsidy:', 113, summaryTop + 22);
  doc.setFont('helvetica', 'bold');
  doc.text(`-INR ${tx.totalSubsidy.toFixed(2)}`, 193, summaryTop + 22, { align: 'right' });

  doc.setDrawColor(203, 213, 225);
  doc.line(113, summaryTop + 24.5, 193, summaryTop + 24.5);

  doc.setTextColor(15, 39, 71);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Total Payable:', 113, summaryTop + 29.5);
  doc.text(
    tx.totalAmount === 0 ? 'INR 0.00 (Free)' : `INR ${tx.totalAmount.toFixed(2)}`,
    193,
    summaryTop + 29.5,
    { align: 'right' },
  );

  // 6. Footer Zone (QR Verification, Digital Acknowledgement, Support Info, Disclaimer)
  const footerY = 236;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(14, footerY, 182, 46, 'S');

  // QR Image + Verification Code
  doc.addImage(qrDataUrl, 'PNG', 18, footerY + 4, 32, 32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(15, 39, 71);
  doc.text(tx.verificationCode, 34, footerY + 41.5, { align: 'center' });

  // Acknowledgement & Support Column
  const textX = 56;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 39, 71);
  doc.text('Digital Acknowledgement (Demonstration Only)', textX, footerY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  const ackLines = doc.splitTextToSize(
    'This receipt is generated automatically by the e-Ration India demonstration prototype. It does not bear an official government seal, statutory signature, or official departmental approval.',
    136,
  ) as string[];
  doc.text(ackLines, textX, footerY + 13.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 39, 71);
  doc.text('Support Information:', textX, footerY + 27);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(
    'Demo Helpdesk: helpdesk@eration-demo.org  |  Prototype Helpline: 1800-000-1967  |  Verify QR Online',
    textX,
    footerY + 31.5,
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(180, 83, 9);
  doc.text('Project Disclaimer:', textX, footerY + 38);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Independent proposed digital ration technology project. Fictional data for demonstration only.',
    textX,
    footerY + 42.5,
  );

  // Bottom page note
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `e-Ration India Prototype · Receipt ${tx.receiptNumber} · Txn ${tx.transactionId} · Page 1`,
    105,
    290,
    { align: 'center' },
  );

  return doc;
}

export async function generateDemonstrationReceiptPdf(tx: TransactionRecord): Promise<void> {
  const doc = await buildDemonstrationReceiptPdfDoc(tx);
  doc.save(`e-Ration-India-Demo-Receipt-${tx.transactionId}.pdf`);
}
