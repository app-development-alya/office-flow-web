import { Injectable, inject } from "@angular/core";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { callAddTahomaFont } from "../../../../../common/fonts/tahoma";
import { callAddTahomaBoldFont } from "../../../../../common/fonts/tahoma-bold-";
import { callAddPoppinsFont } from "../../../../../common/fonts/poppins";
import { callAddPoppinsBoldFont } from "../../../../../common/fonts/poppins-bold";
import { formatWithCommas } from "../../../../../common/number.format";
import { Proposal } from "../../../../../model/proposal";
import { Company } from "../../../../../model/company";
import { Lead } from "../../../../../model/lead";
import { Employee } from "../../../../../model/employe";
import { callAddCodecProFont } from "../../../../../common/fonts/codec-pro";
import { callAddLatoBoldFont } from "../../../../../common/fonts/lato-bold";
import { callAddTimesNormalFont } from "../../../../../common/fonts/times-normal";
import { callAddTimesBoldFont } from "../../../../../common/fonts/times-bold";
import { PdfBrandingService } from "../../../../../common/services/pdf-branding-service";

@Injectable({
  providedIn: "root",
})
export class GenerateProposalService {
  company?: Company | Lead;
  proposalType?: string;

  private pdfBranding = inject(PdfBrandingService);

  constructor() {}

  private get firm(): string {
    return this.pdfBranding.branding.legalName;
  }

  async generateBusinessProposalPDF(
    proposal: Proposal,
    isPreview: Boolean = false,
    company?: Company | Lead,
    employee?: Employee | null,
  ): Promise<jsPDF> {
    this.company = company;
    this.proposalType = proposal.proposalType;
    const pdf = new jsPDF({ compress: true });

    jsPDF.API.events.push(["addFonts", callAddTahomaFont]);
    jsPDF.API.events.push(["addFonts", callAddTahomaBoldFont]);
    jsPDF.API.events.push(["addFonts", callAddPoppinsFont]);
    jsPDF.API.events.push(["addFonts", callAddPoppinsBoldFont]);
    jsPDF.API.events.push(["addFonts", callAddCodecProFont]);
    jsPDF.API.events.push(["addFonts", callAddLatoBoldFont]);
    jsPDF.API.events.push(["addFonts", callAddTimesNormalFont]);
    jsPDF.API.events.push(["addFonts", callAddTimesBoldFont]);

    pdf.setFont("Tahoma Regular font");
    if (this.proposalType?.toLowerCase() === "liquidation") {
      await this.generateCompanyOverviewPage(pdf, proposal, isPreview);
      await this.generateProposedBudgetPage(pdf, proposal, isPreview === true);
      await this.generateScopOfWorkPage(pdf, isPreview);
      await this.generateSignaturePage(pdf, isPreview === true);
      return pdf;
    }

    if (this.proposalType?.toLowerCase() === "quarterly vat return filing") {
      await this.generateQuarterlyVatReturnPage(pdf, proposal, isPreview);
      return pdf;
    }

    if (this.proposalType?.toLowerCase() === "business setup mainland") {
      await this.generateBusinessSetupMainlandPage(pdf, proposal, isPreview);
      return pdf;
    }

    if (this.proposalType?.toLowerCase() === "accounting") {
      await this.generateAccountingLetter(pdf, proposal, isPreview);
      return pdf;
    }

    // Auditing, and older proposals without a type
    await this.generateAuditLetter(pdf, proposal, isPreview, employee);
    return pdf;
  }

  private async generateCompanyOverviewPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<void> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    let currentY = 10;
    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }
    const logoUrl = await this.pdfBranding.logo(75, 20);
    const logoWidth = 75;
    const logoHeight = 20;
    const rightMargin = 35;
    const logoX = pageWidth - logoWidth - rightMargin;
    pdf.addImage(logoUrl, "JPEG", logoX, currentY, logoWidth, logoHeight);
    currentY += logoHeight + 10;

    pdf.setFont("times-normal", "normal");
    console.log(
      "Generating company overview page for proposal type AAAA:",
      this.proposalType,
      proposal.proposalType,
    );
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);
    pdf.text(`Ref: ${proposal.proposalNumber}`, margin, currentY);
    const dateStr = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    pdf.text(dateStr, pageWidth - margin - 30, currentY);
    currentY += 15;

    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(12);
    pdf.text(`${this.company?.name}`, margin, currentY);
    currentY += 5;
    pdf.text("Dubai, United Arab Emirates", margin, currentY);
    currentY += 15;

    const subject = `Sub: Proposal for audit of books of accounts and issue of auditor’s certificate for liquidation of ${this.company?.name}`;
    currentY = this.justifyTextWithBold(
      pdf,
      subject,
      [],
      margin,
      currentY,
      pageWidth - margin * 2,
    );
    currentY += 5;

    pdf.setFont("times-normal", "normal");
    const introText =
      "We thank you for the opportunity given to us for submitting this proposal. We are pleased to submit our proposal on the scope of our work and professional charges.";
    currentY = this.justifyTextWithBold(
      pdf,
      introText,
      [],
      margin,
      currentY,
      pageWidth - margin * 2,
    );
    currentY += 10;

    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(12);
    pdf.text("Scope of work", margin, currentY);
    currentY += 7;

    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(12);
    pdf.text("Our scope of work will be as follows:", margin, currentY);
    currentY += 8;

    const scopeText = `To audit the books of accounts and liquidation report in connection with the liquidation of ${this.company?.name} as of the date as decided by the management for closing the Company.`;

    pdf.circle(margin + 5, currentY - 1, 1, "F");
    currentY = this.justifyTextWithBold(
      pdf,
      scopeText,
      [`${this.company?.name}`],
      margin + 10,
      currentY,
      pageWidth - margin - 30,
      6,
    );
    currentY += 10;

    pdf.setFont("times-bold", "normal");
    pdf.text("Factors considered for calculation of fees", margin, currentY);
    currentY += 10;

    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(12);
    const factorIntro =
      "It is important for us that you understand the basis upon which our fees are calculated, the time when fees and disbursements will be invoiced and our expectations for payment. Unless otherwise agreed in writing, our fees are calculated by us after taking account of a number of factors, including:";
    currentY = this.justifyTextWithBold(
      pdf,
      factorIntro,
      [],
      margin,
      currentY,
      pageWidth - margin * 2,
    );
    currentY += 6;
    const factors = [
      "Time and labour expended;",
      "The levels of skill, specialized knowledge and responsibility involved;",
      "The importance of matter to you and the results achieved;",
      "The urgency and circumstances in which your matter is carried out;",
      "The complexity of the matter and the difficulty or novelty of the issues involved;",
      "The number and importance of the documents prepared and considered;",
    ];

    factors.forEach((term) => {
      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(12);
      pdf.text("»", margin + 5, currentY);
      pdf.setFont("times-normal", "normal");
      pdf.setFontSize(12);
      currentY = this.justifyTextWithBold(
        pdf,
        term,
        [],
        margin + 12,
        currentY,
        pageWidth - margin - 20,
        6,
      );
      currentY += 2;
    });
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(10);
    const [footerText1, footerText2] = this.pdfBranding.footerLines();
    pdf.text(
      footerText1,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30,
      { align: "center" },
    );
    pdf.text(
      footerText2,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30 + 4,
      { align: "center" },
    );
  }

  async generateScopOfWorkPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }
    let currentY = 10;
    const logoUrl = await this.pdfBranding.logo(75, 20);
    const logoWidth = 75;
    const logoHeight = 20;
    const rightMargin = 35;
    const logoX = pageWidth - logoWidth - rightMargin;
    pdf.addImage(logoUrl, "JPEG", logoX, currentY, logoWidth, logoHeight);
    currentY += logoHeight + 10;

    pdf.setFont("times-bold", "normal");
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(12);
    pdf.text("Scope of work", margin, currentY);
    currentY += 10;

    pdf.setFont("times-normal", "normal");
    const bodyParagraphs = [
      `We understand that the ${this.company?.name} requires timely liquidation services and we are committed to meeting all terms, conditions, and requirements as addressed in the request for proposal. With our experience and expertise, we fully understand the requirements, as well as your expectations.`,
      `We shall provide the liquidator’s report and the Statement of affairs of ${this.company?.name}.`,
      `Statement of affairs and submit liquidator’s report including all applicable footnotes.`,
    ];

    bodyParagraphs.forEach((para) => {
      currentY = this.justifyTextWithBold(
        pdf,
        para,
        [`${this.company?.name}`],
        margin,
        currentY,
        pageWidth - margin * 2,
      );
      currentY += 3;
    });
    pdf.setFont("Poppins Regular font", "normal");
    pdf.text("»", margin + 5, currentY);
    pdf.setFont("times-normal", "normal");
    const isrsText = `As discussed, we are required to provide liquidator’s report based on the International Standards on Related Services (ISRS) 4400 – Engagement to Perform Agreed Upon Procedures Regarding Financial Information and provide with our independent opinion on the Statement of Affairs as prepared by the Management in compliance with International Financial Reporting Standards (IFRS).`;
    currentY = this.justifyTextWithBold(
      pdf,
      isrsText,
      [],
      margin + 12,
      currentY,
      pageWidth - 50,
    );
    currentY += 3;

    pdf.setFont("times-bold", "normal");
    pdf.text("Note: ", margin, currentY);
    pdf.setFont("times-normal", "normal");
    const noteText = `It is the responsibility of the management to prepare the Statement of Affairs in accordance with IFRS and for such controls as management deems necessary to prepare the Statement of Affairs that are free from material misstatement, whether due to fraud or error. Also, the management agrees to provide all the relevant information and shall provide unrestricted access for us to obtain evidence.`;

    currentY = this.justifyTextWithBold(
      pdf,
      noteText,
      [],
      margin + 10,
      currentY,
      pageWidth - 50,
    );
    currentY += 3;

    pdf.setFont("times-bold", "normal");
    pdf.text("Key assumptions:", margin, currentY);
    currentY += 5;
    pdf.setFont("times-normal", "normal");
    autoTable(pdf, {
      startY: currentY,
      body: [
        [
          "Structure",
          "There will be no major changes to the structure, systems or reporting requirements of the entities within the structure, based on the current status",
        ],
        [
          "Time table",
          "Management will reasonably notify us of their readiness for the commencement of the procedures and adhere to co-developed timetables and detailed document request lists.",
        ],
        [
          "Internal controls",
          "Our fees are based on a preliminary assessment of your internal control environment from our initial discussions with management. The strength or otherwise of the internal controls will directly impact our ability to perform analytical tools and our ultimate approach.",
        ],
      ],
      theme: "grid",
      styles: {
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
        fontSize: 12,
        font: "times-normal",
        fontStyle: "normal",
        textColor: [0, 0, 0],
      },
      columnStyles: { 0: { cellWidth: 70 } },
      margin: { left: margin, right: margin },
    });

    pdf.setFont("times-normal", "normal");
    pdf.text(
      "If you find the above proposal satisfactory, kindly return a copy of this letter duly signed for your acceptance.",
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 35,
      { align: "center" },
    );

    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(10);
    const [footerText1, footerText2] = this.pdfBranding.footerLines();
    pdf.text(
      footerText1,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30,
      { align: "center" },
    );
    pdf.text(
      footerText2,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30 + 4,
      { align: "center" },
    );

    return pdf;
  }

  async generateProposedBudgetPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    let currentY = 10;
    const logoUrl = await this.pdfBranding.logo(75, 20);
    const logoWidth = 75;
    const logoHeight = 20;
    const rightMargin = 35;
    const logoX = pageWidth - logoWidth - rightMargin;
    pdf.addImage(logoUrl, "JPEG", logoX, currentY, logoWidth, logoHeight);
    currentY += logoHeight + 10;

    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);
    pdf.text("Fees & Mode of Payment", margin, currentY);
    currentY += 10;

    pdf.setFont("times-normal", "normal");
    const intro =
      "Based on the estimation of time frame necessarily required to complete the engagement, we will deploy our staff with varied skills to complete the engagement.";
    currentY = this.justifyTextWithBold(
      pdf,
      intro,
      [],
      margin,
      currentY,
      pageWidth - margin * 2,
      6,
    );
    currentY += 5;

    pdf.setFont("times-bold", "normal");
    pdf.text("Professional charges:", margin, currentY);
    currentY += 5;

    const amountLabel = proposal.isUSD ? "Amount (USD)" : "Amount (AED)";
    const chargesData = (proposal.items || []).map((x: any) => [
      x.item,
      x.amount,
    ]);
    autoTable(pdf, {
      startY: currentY,
      head: [
        [
          { content: "Particulars", styles: { halign: "center" } },
          { content: amountLabel, styles: { halign: "center" } },
        ],
      ],
      body: chargesData,
      theme: "grid",
      styles: {
        font: "times-normal",
        lineColor: [0, 0, 0],
        lineWidth: 0.2,
        cellPadding: 1,
        fontSize: 12,
        textColor: [0, 0, 0],
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        font: "times-bold",
        fontStyle: "normal",
      },
      columnStyles: {
        1: {
          halign: "center",
          font: "times-bold",
          fontStyle: "normal",
          cellWidth: 50,
        },
      },
      margin: { left: margin, right: margin },
    });

    currentY = (pdf as any).lastAutoTable.finalY + 10;

    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(12);
    const vatText = proposal.isVatIncluded
      ? "*Fees includes VAT and other taxes applicable in UAE."
      : "*Fees excludes VAT and other taxes applicable in UAE.";
    pdf.text(vatText, margin, currentY);
    currentY += 5;
    const text =
      "**Any Legal and Government charges incurred will have to be paid separately";
    pdf.text(text, margin, currentY);
    currentY += 10;
    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(12);
    pdf.text("Payment terms:", margin, currentY);
    currentY += 8;
    pdf.setFont("times-normal", "normal");
    const terms = proposal.liquidPaymentTerms || [];

    terms.forEach((term) => {
      pdf.setFontSize(12);
      pdf.setFont("times-normal", "normal");
      pdf.text("»", margin + 5, currentY);
      pdf.setFontSize(12);
      currentY = this.justifyTextWithBold(
        pdf,
        term,
        [],
        margin + 12,
        currentY,
        pageWidth - margin - 20,
        6,
      );
      currentY += 2;
    });

    currentY += 5;
    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(12);
    pdf.text("Timeline", margin, currentY);
    currentY += 8;

    pdf.setFont("times-normal", "normal");
    const timelineText = `Our procedures shall commence once the client provide the team with the final system generated trial balance. We urge to our clients to avoid amending the trial balance entries, especially those material in nature, post submission to the team. As such would result in delays, incorrect referencing and result to significant alterations to the planning.`;

    currentY = this.justifyTextWithBold(
      pdf,
      timelineText,
      [],
      margin,
      currentY,
      pageWidth - margin * 2,
      6,
    );

    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(10);
    const [footerText1, footerText2] = this.pdfBranding.footerLines();
    pdf.text(
      footerText1,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30,
      { align: "center" },
    );
    pdf.text(
      footerText2,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30 + 4,
      { align: "center" },
    );

    return pdf;
  }

  async generateSignaturePage(
    pdf: jsPDF,
    isPreview: boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const contentWidth = pageWidth - 2 * 20; // 20 margin on each side
    const margin = 20;

    // Add a new page
    pdf.addPage();

    // Set preview watermark if applicable
    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
      pdf.setTextColor(0, 0, 0);
    }

    pdf.setTextColor(0, 0, 0);

    const sealImageDataUrl = await this.pdfBranding.stamp();

    // Header logo
    const fontBold = "times-bold";
    const fontRegular = "times-normal";
    try {
      const logoUrl = await this.pdfBranding.logo(75, 20);
      const logoWidth = 75;
      const logoHeight = 20;
      const rightMargin = 35;
      const logoX = pageWidth - logoWidth - rightMargin;
      pdf.addImage(logoUrl, "JPEG", logoX, 10, logoWidth, logoHeight);
    } catch (error) {
      console.error("Failed to load header image:", error);
    }

    let nextY = 40;

    // Very truly yours
    nextY += 10;
    pdf.setFont(fontRegular);
    pdf.setFontSize(12);
    pdf.text("Very truly yours,", margin, nextY);

    pdf.setFont(fontBold);
    pdf.setFontSize(12);
    nextY += 5;
    pdf.text(this.firm, margin, nextY);

    // Load and add seal/signature image
    try {
      pdf.addImage(sealImageDataUrl, "JPEG", margin + 15, nextY + 5, 50, 44);
      nextY += 15;
    } catch (error) {
      console.error("Failed to load seal image:", error);
    }

    // Name and Title
    pdf.setFont(fontRegular);
    pdf.setFontSize(12);
    pdf.text(this.pdfBranding.branding.signatoryName, margin, nextY + 15);
    pdf.text(this.pdfBranding.branding.signatoryTitle, margin, nextY + 20);
    // Confirmation Paragraph
    nextY += 50;
    pdf.line(margin, nextY - 10, pageWidth - margin, nextY - 10);
    nextY += 10;
    pdf.setFont(fontBold);
    pdf.setFontSize(12);
    pdf.text("To:", margin, nextY);
    pdf.text(this.company?.name ?? "Company Name", margin, nextY + 5);

    pdf.setFont(fontRegular);
    pdf.setFontSize(12);
    const confirmationText = `We confirm that the above letter from you correctly sets out the services required from you and we agree to your proposal.`;
    // Fallback for justifyText if it's not working
    if (typeof this.justifyTextWithBold === "function") {
      this.justifyTextWithBold(
        pdf,
        confirmationText,
        [],
        margin,
        nextY + 15,
        contentWidth,
      );
    } else {
      pdf.text(confirmationText, margin, nextY + 15, {
        maxWidth: contentWidth,
      });
    }

    // On Behalf and Date
    nextY += 25;
    pdf.setFontSize(12);
    pdf.text("...................................", margin, nextY + 10); // On Behalf line
    pdf.text("On behalf of", margin, nextY + 20);

    pdf.text("..............", pageWidth - margin - 40, nextY + 10);
    pdf.text("Date", pageWidth - margin - 40, nextY + 15);

    nextY += 25;
    pdf.setFont(fontBold);
    pdf.setFontSize(12);
    pdf.text(this.company?.name ?? "Company Name", margin, nextY);

    pdf.setFont(fontRegular);
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(10);
    const [footerText1, footerText2] = this.pdfBranding.footerLines();
    pdf.text(footerText1, pageWidth / 2, pdf.internal.pageSize.getHeight() - 30, {
      align: "center",
    });
    pdf.text(
      footerText2,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30 + 4,
      { align: "center" },
    );

    return pdf;
  }

  /** The firm's theme colour and shades of it (Settings → Branding) */
  private get palette() {
    return this.pdfBranding.palette();
  }

  justifyTextWithBold(
    pdf: jsPDF,
    text: string,
    boldWords: string[],
    x: number,
    y: number,
    maxWidth: number,
    lineHeight = 6,
  ): number {
    // Store current PDF settings
    const currentFont = pdf.getFont().fontName;
    const currentStyle = pdf.getFont().fontStyle;
    const currentSize = pdf.getFontSize();
    const currentColor = pdf.getTextColor();

    const boldMap: Record<string, string> = {};
    boldWords.forEach((phrase, i) => {
      const placeholder = `@@BOLD${i}@@`;
      const regex = new RegExp(
        phrase.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"),
        "g",
      );
      text = text.replace(regex, placeholder);
      boldMap[placeholder] = phrase;
    });

    const words = text.match(/@@BOLD\d+@@|\S+/g) || [];
    let line: string[] = [];
    let cursorY = y;

    const getWordWidth = (word: string) => {
      const isBold = !!boldMap[word];
      pdf.setFont(isBold ? "Poppins-bold" : currentFont, currentStyle);
      pdf.setFontSize(currentSize);
      return (
        (pdf.getStringUnitWidth(boldMap[word] || word) * currentSize) /
        pdf.internal.scaleFactor
      );
    };

    const drawLine = (lineWords: string[], isLastLine = false) => {
      const totalWordsWidth = lineWords.reduce(
        (acc, w) => acc + getWordWidth(w),
        0,
      );
      const spaceCount = lineWords.length - 1;
      const spaceWidth =
        (pdf.getStringUnitWidth(" ") * currentSize) / pdf.internal.scaleFactor;
      const extraSpace =
        !isLastLine && spaceCount > 0
          ? (maxWidth - totalWordsWidth) / spaceCount
          : spaceWidth;

      let cursorX = x;
      lineWords.forEach((w) => {
        const isBold = !!boldMap[w];
        pdf.setFont(isBold ? "Poppins-bold" : currentFont, currentStyle);
        pdf.setFontSize(currentSize);
        pdf.setTextColor(currentColor);

        const displayText = boldMap[w] || w;
        pdf.text(displayText, cursorX, cursorY);
        cursorX += getWordWidth(w) + extraSpace;
      });

      cursorY += lineHeight;
    };

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const testLine = [...line, word];
      const lineWidth =
        testLine.reduce((acc, w) => acc + getWordWidth(w), 0) +
        (testLine.length - 1) *
          ((pdf.getStringUnitWidth(" ") * currentSize) /
            pdf.internal.scaleFactor);

      if (lineWidth > maxWidth && line.length > 0) {
        drawLine(line);
        line = [word];
      } else {
        line.push(word);
      }
    }

    if (line.length > 0) drawLine(line, true);

    return cursorY;
  }

  /** Layout shared by the plain letter-style proposals: logo header, numbered sections, tables, footer */
  private async letterKit(pdf: jsPDF, isPreview: Boolean) {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    const footerReserve = 35;
    const logoUrl = await this.pdfBranding.logo(75, 20);
    const logoWidth = 75;
    const logoHeight = 20;
    const logoY = 10;
    const headerReserve = logoY + logoHeight + 10;

    const drawHeader = (): number => {
      if (isPreview) {
        pdf.setTextColor(220, 220, 220);
        pdf.setFontSize(85);
        pdf.saveGraphicsState();
        pdf.text("PREVIEW", pageWidth / 3, pageHeight / 2, { angle: 45 });
        pdf.restoreGraphicsState();
      }
      pdf.addImage(
        logoUrl,
        "JPEG",
        pageWidth - logoWidth - 35,
        logoY,
        logoWidth,
        logoHeight,
      );
      pdf.setTextColor(0, 0, 0);
      return headerReserve;
    };

    const kit = {
      y: drawHeader(),
      margin,
      contentWidth,
      setNormal: () => {
        pdf.setFont("times-normal", "normal");
        pdf.setFontSize(12);
        pdf.setTextColor(0, 0, 0);
      },
      setBold: () => {
        pdf.setFont("times-bold", "normal");
        pdf.setFontSize(12);
        pdf.setTextColor(0, 0, 0);
      },
      lineCount: (text: string, width: number): number => {
        kit.setNormal();
        return pdf.splitTextToSize(text, width).length;
      },
      newPage: () => {
        pdf.addPage();
        kit.y = drawHeader();
      },
      ensureSpace: (needed: number) => {
        if (kit.y + needed > pageHeight - footerReserve) kit.newPage();
      },
      title: (text: string) => {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(14);
        pdf.setTextColor(this.palette.main);
        pdf.text(text, margin, kit.y);
        kit.y += 10;
      },
      heading: (text: string) => {
        kit.ensureSpace(14);
        kit.setBold();
        pdf.text(text, margin, kit.y);
        kit.y += 7;
      },
      para: (text: string, boldPhrases: string[] = [], gap = 4) => {
        kit.ensureSpace(kit.lineCount(text, contentWidth) * 5.5 + gap);
        kit.setNormal();
        kit.y = this.justifyTextWithBold(
          pdf,
          text,
          boldPhrases,
          margin,
          kit.y,
          contentWidth,
          5.5,
        );
        kit.y += gap;
      },
      list: (items: string[], numbered: boolean) => {
        const indent = 16;
        const width = contentWidth - indent;
        items.forEach((txt, i) => {
          kit.ensureSpace(kit.lineCount(txt, width) * 5.5 + 2);
          kit.setNormal();
          if (numbered) {
            pdf.text(`${i + 1}.`, margin + 6, kit.y);
          } else {
            pdf.circle(margin + 8, kit.y - 1.3, 0.8, "F");
          }
          kit.y = this.justifyTextWithBold(
            pdf,
            txt,
            [],
            margin + indent,
            kit.y,
            width,
            5.5,
          );
          kit.y += 1;
        });
        kit.y += 3;
      },
      /** A bold sub-heading followed by its paragraph, kept together */
      term: (title: string, body: string) => {
        kit.ensureSpace(14 + kit.lineCount(body, contentWidth) * 6);
        kit.setBold();
        pdf.text(title, margin, kit.y);
        kit.y += 7;
        kit.para(body, [], 6);
      },
      labelValue: (label: string, value: string) => {
        kit.setBold();
        pdf.text(label, margin, kit.y);
        const w = pdf.getTextWidth(label + " ");
        kit.setNormal();
        pdf.text(value, margin + w, kit.y);
        kit.y += 6;
      },
      /** Grid table; continues on the next page with the header repeated. The last row is bold when boldLast. */
      table: (
        head: string[],
        rows: string[][],
        boldLast = false,
        columnStyles: Record<number, any> = {},
      ) => {
        kit.ensureSpace(10 + Math.min(rows.length, 3) * 10 + 6);
        const tablePage = pdf.getNumberOfPages();
        autoTable(pdf, {
          startY: kit.y,
          head: [
            head.map((content) => ({
              content,
              styles: { halign: "center" as const },
            })),
          ],
          body: rows,
          theme: "grid",
          styles: {
            font: "helvetica",
            lineColor: [0, 0, 0],
            lineWidth: 0.2,
            fontSize: 11,
            cellPadding: 2.5,
            textColor: [0, 0, 0],
          },
          headStyles: {
            fillColor: [255, 255, 255],
            textColor: [0, 0, 0],
            fontStyle: "bold",
          },
          columnStyles,
          didParseCell: (data: any) => {
            if (
              boldLast &&
              data.section === "body" &&
              data.row.index === rows.length - 1
            ) {
              data.cell.styles.fontStyle = "bold";
            }
          },
          margin: {
            left: margin,
            right: margin,
            top: headerReserve,
            bottom: footerReserve,
          },
          // data.pageNumber counts from the table's first page, so compare the document page
          didDrawPage: () => {
            if (pdf.getCurrentPageInfo().pageNumber !== tablePage) drawHeader();
          },
        });
        kit.y = (pdf as any).lastAutoTable.finalY + 8;
      },
      /** Fee rows from proposal items, with a total unless the fee is monthly */
      feeTable: (
        items: { item?: string; amount?: number | string }[],
        proposal: Proposal,
        totalLabel: string,
        zeroAsFree = false,
      ) => {
        const fmt = (n: number) => formatWithCommas(n.toFixed(2));
        const rows = items.map((it) => {
          const amount = Number(it.amount) || 0;
          return [
            it.item ?? "",
            zeroAsFree && amount === 0 ? "Free" : fmt(amount),
          ];
        });
        if (!proposal.isMonthly) {
          const total = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
          rows.push([totalLabel, fmt(total)]);
        }
        kit.table(
          ["Particulars", proposal.isUSD ? "Amount (USD)" : "Amount (AED)"],
          rows,
          !proposal.isMonthly,
          { 1: { cellWidth: 45, halign: "right" } },
        );
      },
      note: (text: string) => {
        kit.ensureSpace(8);
        pdf.setFont("times-normal", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(0, 0, 0);
        pdf.text(pdf.splitTextToSize(text, contentWidth), margin, kit.y);
        kit.y += 8;
      },
      /** "Agreement of terms" and signatures, on a fresh page */
      signaturePage: async (companyName: string) => {
        kit.newPage();
        kit.setBold();
        pdf.text("Agreement of Terms", margin, kit.y);
        kit.y += 8;
        kit.para(
          "We shall be grateful if you could confirm in writing your agreement to the terms of this letter, either by acknowledging it or by signing and returning the enclosed copy, or let us know if they are not in accordance with your understanding of our terms of appointment.",
          [],
          14,
        );
        kit.setNormal();
        pdf.text("Very truly yours,", margin, kit.y);
        kit.y += 8;
        pdf.text(this.firm, margin, kit.y);
        kit.y += 4;
        const sealW = 50;
        const sealH = 44;
        try {
          pdf.addImage(
            await this.pdfBranding.stamp(),
            "JPEG",
            margin + 15,
            kit.y,
            sealW,
            sealH,
          );
        } catch (error) {
          console.error("Failed to load seal image:", error);
        }
        kit.y += sealH + 8;
        kit.setNormal();
        pdf.text(this.pdfBranding.branding.signatoryName, margin, kit.y);
        kit.y += 5;
        pdf.text(this.pdfBranding.branding.signatoryTitle, margin, kit.y);
        kit.y += 14;
        kit.setBold();
        pdf.text("To:", margin, kit.y);
        pdf.text(this.firm, margin + 10, kit.y);
        kit.y += 10;
        kit.para(
          "We confirm that the above letter from you correctly sets out the services required from you and we agree to your proposal.",
          [],
          14,
        );
        kit.setBold();
        pdf.text("On behalf of", margin, kit.y);
        pdf.text("Date", pageWidth - margin - 45, kit.y);
        kit.y += 7;
        pdf.text(companyName, margin, kit.y);
      },
      /** Firm footer on every page */
      finish: () => {
        const totalPages = pdf.getNumberOfPages();
        for (let p = 1; p <= totalPages; p++) {
          pdf.setPage(p);
          pdf.setFont("Tahoma Regular font");
          this.drawBusinessSetupFooter(pdf, pageWidth, pageHeight);
        }
        pdf.setTextColor(0, 0, 0);
      },
    };
    return kit;
  }

  /** Opening lines shared by the audit and accounting letters: title, reference, date, client, about the firm */
  private letterOpening(
    kit: Awaited<ReturnType<GenerateProposalService["letterKit"]>>,
    proposal: Proposal,
    title: string,
  ): void {
    const d = proposal.proposalDate
      ? new Date(proposal.proposalDate)
      : new Date();
    kit.title(title);
    kit.labelValue("Reference:", `${proposal.proposalNumber ?? ""}`);
    kit.labelValue(
      "Date:",
      d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
    kit.labelValue("To:", this.company?.name ?? "");
    kit.y += 3;
  }

  private static readonly ACCOUNTING_PAYMENT_TERMS =
    "Payment terms will be as follows: the professional fees are payable in advance at the start of each billing period (monthly, quarterly or annually, as agreed). Fees for one-off work, such as year-end closing, are payable on completion of that work. All out-of-pocket expenses, if any, will be charged to you separately and will be informed to you in advance wherever possible.";

  private static readonly DEFAULT_PAYMENT_TERMS =
    "Payment terms will be as follows: 50% of the total fees should be paid at the time of commencement of the work and the balance 50% on delivery of the draft audit report. All out-of-pocket expenses like overseas traveling, Arabic translation charges etc, if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).";

  private static readonly FEE_FACTORS = [
    "Time and labour expended;",
    "The levels of skill, specialized knowledge and responsibility involved;",
    "The importance of matter to you and the results achieved;",
    "The urgency and circumstances in which your matter is carried out;",
    "The complexity of the matter and the difficulty or novelty of the issues involved;",
    "The number and importance of the documents prepared and considered;",
  ];

  /** Audit proposal as a plain letter, in the style of the VAT return proposal */
  private async generateAuditLetter(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean,
    employee?: Employee | null,
  ): Promise<void> {
    const kit = await this.letterKit(pdf, isPreview);
    const companyName = this.company?.name ?? "";
    const content = this.pdfBranding.proposalContent();
    let n = 0;
    const section = (text: string) => kit.heading(`${++n}. ${text}`);

    this.letterOpening(kit, proposal, "PROPOSAL – STATUTORY AUDIT");

    section(`About ${this.firm}`);
    content.aboutFirm.forEach((text) => kit.para(text));
    if (content.registrations) kit.para(content.registrations);

    section("Engagement Summary");
    kit.para(
      `We, ${this.firm}, are pleased to submit our proposal to provide statutory audit services to ${companyName} in accordance with the requirements of the UAE Commercial Companies Law and International Standards on Auditing (ISA).`,
    );
    const manager = [employee?.firstName, employee?.lastName]
      .filter(Boolean)
      .join(" ");
    kit.table(
      ["Particulars", "Details"],
      [
        ["Company name", companyName],
        ...(manager ? [["Audit manager", manager]] : []),
        ["Audit period", proposal.period ?? ""],
      ],
      false,
      { 0: { cellWidth: 55, fontStyle: "bold" } },
    );
    const objectives = [
      proposal.objective1,
      proposal.objective2,
      proposal.objective3,
    ].filter((o): o is string => !!o?.trim());
    if (objectives.length) {
      kit.setBold();
      kit.ensureSpace(14);
      pdf.text("Audit objectives", kit.margin, kit.y);
      kit.y += 7;
      kit.list(objectives, true);
    }

    section("Scope of Work");
    kit.para("The scope of our audit services includes:", [], 2);
    kit.list(
      [
        "Review of accounting records and internal control systems",
        "Risk-based audit procedures and analytical reviews",
        "Examination of supporting documents",
        "Compliance checks with FTA, ESR, UBO, and AML regulations",
        "Finalization and submission of audit reports to relevant authorities",
      ],
      false,
    );

    section("Audit Methodology");
    kit.para(
      "Our audit process is built on a Risk-Based Audit Approach. The four key stages are:",
      [],
      2,
    );
    kit.table(
      ["Stage", "What happens"],
      [
        ["Planning", "Understanding your operations and risk environment."],
        ["Fieldwork", "Conducting detailed checks and verification."],
        ["Drafting", "Preparing financials and discussing key findings."],
        ["Final", "Issuing the final audit opinion and report."],
      ],
      false,
      { 0: { cellWidth: 40, fontStyle: "bold" } },
    );

    section("Responsibilities");
    kit.term(
      "Roles and responsibilities of the Company",
      "The management is responsible for maintaining proper accounting records, an appropriate internal control system, and for preparing financial statements in accordance with International Financial Reporting Standards, which fairly present the financial position of the Company and its results and cash flows and in compliance with U.A.E. legislation. The management shall also provide English translation of all accounting records and documents maintained in other languages. The company shall provide all the invoices, bills, and other details that have to be entered into the accounting software.",
    );
    kit.term(
      "Our responsibilities",
      "We have the responsibility to report to the management of the Company whether in our opinion the financial statements present fairly the financial position of the Company and its results and cash flows and whether they are properly prepared in accordance with U.A.E. legislation. In addition, there are certain other matters, which according to the circumstances, may need to be dealt with in our report. For example, we have a professional responsibility to report if the financial statements do not comply in any material respect with International Accounting Standards/International Financial Reporting Standards, unless in our opinion the non-compliance is justified in the circumstances. We will issue the report in compliance with the International Financial Reporting Standards. We will prepare the audit report as per the information and documents provided by the company officials and therefore we are not responsible for the omissions and errors committed by the management officials. However, if we have any doubts or questions regarding the documents you provided, we will notify you promptly.",
    );
    kit.term(
      "Irregularities, including fraud",
      "The responsibility for the prevention and detection of irregularities, including fraud, rests with you. However, we shall endeavor to plan our audit so that we have a reasonable expectation of detecting material miss-statements in the financial statements or accounting records resulting from such irregularities, but our examination should not be relied upon to disclose those which may exist.",
    );
    kit.term(
      "Representations by management",
      "As part of our normal audit procedures, we may request you to provide written confirmation of oral representations which we have received from you during the course of the audit.",
    );

    section("Proposed Timeline");
    const due = (date?: Date | null) => (date ? formatProposalDate(date) : "");
    kit.table(
      ["Phase", "Timeline", "Due date"],
      [
        [
          "Planning",
          proposal.planningTimeline ?? "Within 3 working days",
          due(proposal.planningDueDate),
        ],
        [
          "Fieldwork",
          proposal.fieldworkTimeline ?? "5-7 working days",
          due(proposal.fieldworkDueDate),
        ],
        [
          "Draft Report",
          proposal.draftTimeline ?? "Within 3 days post field",
          due(proposal.draftDueDate),
        ],
        [
          "Final Submission",
          proposal.finalTimeline ?? "Within 2 days of approval",
          due(proposal.finalDueDate),
        ],
      ],
      false,
      { 0: { fontStyle: "bold" } },
    );
    kit.term(
      "Deliverables and medium of reporting",
      `We shall issue ${proposal.numberOfCopies ?? ""} copies of the audited financial statements. Financial statements and reports will be provided in the English language. The translation of the financial statements into Arabic, if requested, will be billed separately on the actual translation cost basis.`,
    );
    kit.term(
      "Data requirements",
      "Data requirements would be communicated once the contract is awarded to us.",
    );
    kit.term(
      "Completion time",
      proposal.completionTime ||
        "We will start work within 3 working days upon receiving the intimation from the Company (after completing the accounting and sending us the approved trial balance). We expect to issue the report within 5 weeks after we start the audit depending upon the availability of the documents required to complete our assignment. We will issue audit report within 3 working days after the draft audit report is approved and the balance due is settled.",
    );

    section("Professional Fees");
    kit.para(
      "Based on the estimation of time frame necessarily required to complete the engagement, we will deploy our staff with varied skills to complete the engagement.",
    );
    kit.feeTable(proposal.items || [], proposal, "Total Fees", true);
    kit.note(
      proposal.isVatIncluded
        ? "*Fees mentioned above are inclusive of VAT and other charges payable in UAE."
        : "*Fees mentioned above exclude VAT and other charges payable in UAE.",
    );
    kit.term(
      "Payment terms",
      proposal.paymentTerms ||
        GenerateProposalService.DEFAULT_PAYMENT_TERMS,
    );
    kit.para(
      "Our procedures shall commence once the client provide the team with the final system generated trial balance. We urge to our clients to avoid amending the trial balance entries, especially those material in nature, post submission to the team. As such would result in delays, incorrect referencing and result to significant alterations to the planning.",
    );
    kit.term(
      "Factors considered for calculation of fees",
      "It is important for us that you understand the basis upon which our fees are calculated, the time when fees and disbursements will be invoiced and our expectations for payment. Unless otherwise agreed in writing, our fees are calculated by us after taking account of a number of factors, including:",
    );
    kit.list(GenerateProposalService.FEE_FACTORS, false);

    section("Terms and Conditions");
    this.letterTerms(kit, true);
    if (content.indemnityInsurance) {
      kit.term("Professional indemnity insurance", content.indemnityInsurance);
    }

    await kit.signaturePage(companyName);
    kit.finish();
  }

  /** Accounting proposal as a plain letter, in the style of the VAT return proposal */
  private async generateAccountingLetter(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean,
  ): Promise<void> {
    const kit = await this.letterKit(pdf, isPreview);
    const companyName = this.company?.name ?? "";
    let n = 0;
    const section = (text: string) => kit.heading(`${++n}. ${text}`);

    this.letterOpening(kit, proposal, "PROPOSAL – ACCOUNTING SERVICES");

    section(`About ${this.firm}`);
    const content = this.pdfBranding.proposalContent();
    content.aboutFirm.forEach((text) => kit.para(text));

    section("Scope of Work");
    const groups: [string, string[]][] = [
      [
        "Bookkeeping & General Ledger Maintenance",
        [
          "Recording day-to-day financial transactions",
          "Maintaining a structured chart of accounts",
          "Monthly closing of books and reconciliation of balances",
        ],
      ],
      [
        "Accounts Payable & Receivable",
        [
          "Processing supplier invoices and payment schedules",
          "Issuing customer invoices and tracking collections",
          "Generating aging reports and follow-up actions",
        ],
      ],
      [
        "Bank Reconciliation",
        [
          "Monthly reconciliation of all bank accounts",
          "Identifying and resolving discrepancies",
        ],
      ],
      [
        "VAT Accounting & Filing",
        [
          "Recording input and output VAT",
          "Preparing and submitting quarterly VAT returns",
          "Ensuring compliance with Federal Tax Authority (FTA) guidelines",
        ],
      ],
      [
        "Fixed Asset Management",
        [
          "Maintaining asset register and depreciation schedules",
          "Assisting with asset verification and disposal entries",
        ],
      ],
      [
        "Financial Reporting",
        [
          "Monthly management reports (Profit & Loss, Balance Sheet, Cash Flow)",
          "Year-end accounting statements in accordance with IFRS",
          "Support during external audits",
        ],
      ],
    ];
    groups.forEach(([title, items]) => {
      kit.ensureSpace(7 + items.length * 7);
      kit.setBold();
      pdf.text(title, kit.margin, kit.y);
      kit.y += 6;
      kit.list(items, false);
    });

    if (proposal.workDetails?.length) {
      section("Work in Detail");
      kit.table(
        ["Work", "Number of Transactions"],
        proposal.workDetails.map((item) => [
          item.work ?? "",
          `${item.noOfTransactions ?? ""}`,
        ]),
        false,
        { 1: { cellWidth: 55, halign: "center" } },
      );
    }

    section("Responsibilities");
    kit.setBold();
    kit.ensureSpace(14);
    pdf.text("Roles and responsibilities of the Company", kit.margin, kit.y);
    kit.y += 7;
    kit.term(
      "Financial reporting & compliance",
      "The management is responsible for maintaining accurate and complete accounting records, implementing a robust internal control system, and preparing financial statements in accordance with International Financial Reporting Standards (IFRS). These statements must fairly reflect the financial position, performance, and cash flows of the Company, and comply with all applicable U.A.E. laws and regulations.",
    );
    kit.term(
      "Language accessibility",
      "All accounting records and documents originally maintained in languages other than English must be accompanied by accurate English translations, as provided by the management.",
    );
    kit.term(
      "Documentation & data entry",
      "The Company is responsible for furnishing all relevant financial documentation—including invoices, bills, and supporting details—required for timely and accurate entry into the accounting system.",
    );
    kit.setBold();
    kit.ensureSpace(14);
    pdf.text("Our responsibilities", kit.margin, kit.y);
    kit.y += 7;
    kit.term(
      "Preparation & presentation of financial statements",
      "We are responsible for compiling the financial statements of the Company based on the information and documentation provided by management. These statements will be prepared in accordance with International Financial Reporting Standards (IFRS) and in compliance with applicable U.A.E. legislation.",
    );
    kit.term(
      "Accuracy & integrity of data",
      "The accuracy and completeness of the financial records are the responsibility of the Company’s management. Our role is limited to processing and presenting the data as received. We do not audit or verify the underlying transactions, and therefore, we are not accountable for any errors, omissions, or misstatements resulting from incomplete or inaccurate records.",
    );
    kit.term(
      "Professional judgment & disclosure",
      "If we identify any inconsistencies, unusual transactions, or documentation that raises concern, we will promptly notify the Company and may request clarification or additional support to ensure proper treatment in the financial statements.",
    );
    kit.term(
      "Compliance & reporting",
      "Our final report will reflect the financial position and performance of the Company as per the data provided, and will be issued in accordance with IFRS guidelines. We will ensure that all applicable disclosures are made, provided the necessary information is available.",
    );

    section("Professional Fees");
    kit.feeTable(proposal.items || [], proposal, "TOTAL");
    if (proposal.otherItems?.length) {
      kit.setBold();
      kit.ensureSpace(14);
      pdf.text("Other fees", kit.margin, kit.y);
      kit.y += 4;
      kit.feeTable(proposal.otherItems, { ...proposal, isMonthly: false }, "TOTAL");
    }
    kit.note(
      proposal.isVatIncluded
        ? "*Fees mentioned above are inclusive of VAT and other charges payable in UAE."
        : "*Fees mentioned above exclude VAT and other charges payable in UAE.",
    );
    kit.term(
      "Payment terms",
      proposal.paymentTerms ||
        GenerateProposalService.ACCOUNTING_PAYMENT_TERMS,
    );
    kit.term(
      "Factors considered for calculation of fees",
      "It is important for us that you understand the basis upon which our fees are calculated, the time when fees and disbursements will be invoiced and our expectations for payment. Unless otherwise agreed in writing, our fees are calculated by us after taking account of a number of factors, including:",
    );
    kit.list(GenerateProposalService.FEE_FACTORS, false);

    section("Terms and Conditions");
    this.letterTerms(kit, false);

    await kit.signaturePage(companyName);
    kit.finish();
  }

  /** Terms shared by the audit and accounting letters */
  private letterTerms(
    kit: Awaited<ReturnType<GenerateProposalService["letterKit"]>>,
    audit: boolean,
  ): void {
    kit.term(
      "Period of agreement and termination",
      "The agreement is valid for 1 year. The agreement may be cancelled at any time by either party after giving sufficient notice, not shorter than 30 days, in writing for valid reasons.",
    );
    kit.term(
      "Confidentiality",
      "As part of maintenance of professional code of conduct all the accounting documents and its contents as well as other information concerning Company’s or Company’s affiliated company’s business, marketing, systems, technology and customers, shall be maintained strictly as confidential and no information shall be communicated to a third party without the written approval of the client. We undertake to use such documents and information only for the purpose of performing obligations under this letter.",
    );
    kit.term(
      "Conflict of interest",
      `The Company undertakes not to employ directly or indirectly any of the ${this.firm} employees under any circumstances during the agreement period or within two years from the date of termination of the services mentioned in the agreement without prior written approval from us.`,
    );
    kit.term(
      "Dispute resolution",
      "Should a dispute arise between the parties, the parties shall consult and negotiate with each other and recognizing their mutual interests, attempt to reach a resolution satisfactory to the parties. If the dispute is not resolved through negotiation, both parties agree that the matter be referred to arbitration according to the laws of the U.A.E.",
    );
    kit.term(
      "Governing law",
      "Exercising of rights and fulfilling obligations under this letter shall be governed by the internal laws of the Emirate of Dubai, U.A.E.",
    );
    if (audit) {
      kit.term(
        "Force majeure",
        "Neither party shall be liable for breach of this agreement (other than payment obligations) caused by circumstances beyond its reasonable control. However, the party affected by force majeure event, shall inform the other party of its occurrence.",
      );
    }
  }

  private async generateQuarterlyVatReturnPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<void> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    const footerReserve = 35;
    const companyName = this.company?.name ?? "Company Name";

    const logoUrl = await this.pdfBranding.logo(75, 20);
    const sealUrl = await this.pdfBranding.stamp();
    const logoWidth = 75;
    const logoHeight = 20;
    const logoX = pageWidth - logoWidth - 35;
    const logoY = 10;
    const headerReserve = logoY + logoHeight + 10;

    // ---------- helpers ----------
    const drawHeader = (): number => {
      if (isPreview) {
        pdf.setTextColor(220, 220, 220);
        pdf.setFontSize(85);
        pdf.saveGraphicsState();
        pdf.text("PREVIEW", pageWidth / 3, pageHeight / 2, { angle: 45 });
        pdf.restoreGraphicsState();
      }
      pdf.addImage(logoUrl, "JPEG", logoX, logoY, logoWidth, logoHeight);
      pdf.setTextColor(0, 0, 0);
      return headerReserve;
    };

    let currentY = drawHeader();

    const ensureSpace = (needed: number) => {
      if (currentY + needed > pageHeight - footerReserve) {
        pdf.addPage();
        currentY = drawHeader();
      }
    };

    const setNormal = () => {
      pdf.setFont("times-normal", "normal");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);
    };
    const setBold = () => {
      pdf.setFont("times-bold", "normal");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);
    };
    const lineCount = (text: string, width: number): number => {
      setNormal();
      return pdf.splitTextToSize(text, width).length;
    };

    const heading = (text: string) => {
      ensureSpace(14);
      setBold();
      pdf.text(text, margin, currentY);
      currentY += 7;
    };

    const para = (text: string, boldPhrases: string[] = [], gap = 4) => {
      ensureSpace(lineCount(text, contentWidth) * 5.5 + gap);
      setNormal();
      currentY = this.justifyTextWithBold(
        pdf,
        text,
        boldPhrases,
        margin,
        currentY,
        contentWidth,
        5.5,
      );
      currentY += gap;
    };

    const list = (items: string[], numbered: boolean) => {
      const indent = 16;
      const width = contentWidth - indent;
      items.forEach((txt, i) => {
        ensureSpace(lineCount(txt, width) * 5.5 + 2);
        setNormal();
        if (numbered) {
          pdf.text(`${i + 1}.`, margin + 6, currentY);
        } else {
          pdf.circle(margin + 8, currentY - 1.3, 0.8, "F");
        }
        currentY = this.justifyTextWithBold(
          pdf,
          txt,
          [],
          margin + indent,
          currentY,
          width,
          5.5,
        );
        currentY += 1;
      });
      currentY += 3;
    };

    const labelValue = (label: string, value: string) => {
      setBold();
      pdf.text(label, margin, currentY);
      const w = pdf.getTextWidth(label + " ");
      setNormal();
      pdf.text(value, margin + w, currentY);
      currentY += 6;
    };

    const fmt = (n: number) => formatWithCommas(n.toFixed(2));

    // ---------- derived values ----------
    const d = proposal.proposalDate
      ? new Date(proposal.proposalDate)
      : new Date();
    const dateStr = d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const monthYear = (x: Date) =>
      x.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    const q = Math.floor(d.getMonth() / 3);
    const qStart = new Date(d.getFullYear(), q * 3, 1);
    const qEnd = new Date(d.getFullYear(), q * 3 + 2, 1);
    const nextFiling = new Date(d.getFullYear(), q * 3 + 3, 1);
    // Uses the form's "period" field when filled, else auto-derives from proposal date.
    // First filing = month after the LAST "Month YYYY" found in the period text
    // (e.g. "October 2026 – December 2026" -> January 2027). Falls back to the date-based value.
    const MONTHS = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec",
    ];
    let periodEnd: Date | null = null;
    const re =
      /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{4})/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(proposal.period ?? "")) !== null) {
      periodEnd = new Date(Number(m[2]), MONTHS.indexOf(m[1].toLowerCase()), 1);
    }
    const firstPeriod =
      proposal.period?.trim() || `${monthYear(qStart)} – ${monthYear(qEnd)}`;
    const firstFiling = monthYear(
      periodEnd
        ? new Date(periodEnd.getFullYear(), periodEnd.getMonth() + 1, 1)
        : nextFiling,
    );

    // ---------- title ----------
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.setTextColor(this.palette.main);
    pdf.text("QUOTATION – QUARTERLY VAT RETURN FILING", margin, currentY);
    currentY += 10;

    labelValue("Quotation Reference:", `${proposal.proposalNumber ?? ""}`);
    labelValue("Date:", dateStr);
    currentY += 3;

    // ---------- 1. About ----------
    heading(`1. About ${this.firm}`);
    this.pdfBranding
      .proposalContent()
      .aboutFirm.forEach((text) => para(text));

    // ---------- 2. Scope ----------
    heading("2. Scope of Services");
    para(
      `${this.firm} shall provide the following services for quarterly VAT return preparation and filing:`,
    );
    list(
      [
        "Review sales and purchase invoices and relevant supporting documents provided by the client.",
        "Review the applicable VAT treatment of business transactions.",
        "Reconcile input VAT and output VAT based on the accounting records provided.",
        "Review VAT-related accounting records and identify apparent discrepancies.",
        "Prepare the quarterly VAT return in accordance with applicable UAE VAT requirements.",
        "Share the prepared VAT return with the client for review and approval.",
        "Submit the VAT return through the FTA EmaraTax portal upon receiving the client's written approval.",
        "Provide the client with the submitted VAT return and filing acknowledgement.",
      ],
      true,
    );

    // ---------- 3. Fees ----------
    const amountLabel = proposal.isUSD ? "Amount (USD)" : "Amount (AED)";
    const items = proposal.items || [];
    const subtotal = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const rows: string[][] = items.map((it) => [
      it.item ?? "",
      fmt(Number(it.amount) || 0),
    ]);
    rows.push(["Total per Quarter", fmt(subtotal)]);

    // keep heading + table header + first rows together; the table only continues on the
    // next page when the rows really do not fit (header repeats there)
    ensureSpace(7 + 10 + Math.min(rows.length, 3) * 10 + 6);
    heading("3. Professional Fees");
    const tablePage = pdf.getNumberOfPages();
    autoTable(pdf, {
      startY: currentY,
      head: [
        [
          { content: "Particulars", styles: { halign: "center" } },
          { content: amountLabel, styles: { halign: "center" } },
        ],
      ],
      body: rows,
      theme: "grid",
      styles: {
        font: "helvetica",
        lineColor: [0, 0, 0],
        lineWidth: 0.2,
        fontSize: 11,
        cellPadding: 2.5,
        textColor: [0, 0, 0],
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        fontStyle: "bold",
      },
      columnStyles: { 1: { cellWidth: 45 } },
      didParseCell: (data: any) => {
        if (data.section === "body" && data.row.index === rows.length - 1) {
          data.cell.styles.fontStyle = "bold";
        }
      },
      margin: {
        left: margin,
        right: margin,
        top: headerReserve,
        bottom: footerReserve,
      },
      didDrawPage: (data: any) => {
        if (data.pageNumber !== tablePage) drawHeader();
      },
    });
    currentY = (pdf as any).lastAutoTable.finalY + 10;

    if (proposal.isVatIncluded) {
      ensureSpace(10);
      pdf.setFont("times-normal", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(0, 0, 0);
      pdf.text("*Fees mentioned above are inclusive of VAT.", margin, currentY);
      currentY += 10;
    }

    ensureSpace(24);
    labelValue("First VAT Return Period:", firstPeriod);
    labelValue("First Filing Commencement:", firstFiling);
    currentY += 4;
    para("The above quotation covers one quarterly VAT return.", [], 8);

    // ---------- 4. Client responsibilities ----------
    heading("4. Client Responsibilities");
    para("The client shall:", [], 2);
    list(
      [
        "Provide complete sales and purchase invoices, credit notes, debit notes and other relevant supporting documents.",
        "Provide accounting reports, bank statements and other information required for VAT return preparation.",
        "Ensure that all information and documents submitted are accurate and complete.",
        "Provide the required documents within the agreed timeline to facilitate timely filing.",
        "Review and approve the prepared VAT return before submission.",
        "Ensure timely payment of any VAT liability to the Federal Tax Authority.",
      ],
      false,
    );

    // ---------- 5. Our responsibilities ----------
    heading(`5. ${this.firm}'s Responsibilities`);
    para(`${this.firm} shall:`, [], 2);
    list(
      [
        "Review the documents and information provided by the client.",
        "Prepare the VAT return based on the available records.",
        "Inform the client of any missing documents or apparent discrepancies identified during the review.",
        "Obtain the client's approval before submitting the VAT return.",
        "Submit the return and share the filing acknowledgement with the client.",
      ],
      false,
    );

    // ---------- 6. Terms ----------
    heading("6. Terms and Conditions");
    const term = (title: string, body: string) => {
      ensureSpace(14 + lineCount(body, contentWidth) * 6);
      setBold();
      pdf.text(title, margin, currentY);
      currentY += 7;
      para(body, [], 6);
    };
    term(
      "Agreement Period",
      "The engagement shall be valid for one year from the commencement date, subject to renewal by mutual agreement. Either party may terminate the engagement by providing 30 days' written notice.",
    );
    term(
      "Payment Terms",
      proposal.paymentTerms ||
        "The quarterly professional fee shall be payable upon completion of the VAT return preparation and client review, but before submission of the return to the FTA.",
    );
    term(
      "Additional Services",
      "The quoted fee covers quarterly VAT return preparation and filing only. Any additional work required due to incomplete records, extensive reconciliations or transactions requiring further investigation will be communicated and quoted separately, subject to the client's approval.",
    );
    term(
      "Other Charges",
      "Any applicable government fees, FTA penalties, VAT liabilities and out-of-pocket expenses are excluded from the quoted professional fees.",
    );
    term(
      "Confidentiality",
      "All financial records, documents and business information received from the client shall be treated as confidential and used solely for the purpose of providing the agreed services, subject to applicable legal and regulatory requirements.",
    );
    term(
      "Governing Law",
      "This engagement shall be governed by the applicable laws of the United Arab Emirates and the Emirate of Dubai.",
    );

    // ---------- 7. Acceptance ----------
    heading("7. Agreement and Acceptance");
    para(
      `We appreciate the opportunity to serve ${companyName.toUpperCase()} and look forward to establishing a professional and mutually beneficial relationship.`,
    );
    para(
      "Please confirm your acceptance of the above scope of services, professional fees and terms by signing below.",
    );

    // ---------- Signature page (always on a fresh page, like the sample) ----------
    pdf.addPage();
    currentY = drawHeader();

    setBold();
    pdf.text("Agreement of Terms", margin, currentY);
    currentY += 8;
    para(
      "We shall be grateful if you could confirm in writing your agreement to the terms of this letter, either by acknowledging it or by signing and returning the enclosed copy, or let us know if they are not in accordance with your understanding of our terms of appointment.",
      [],
      14,
    );

    setNormal();
    pdf.text("Very truly yours,", margin, currentY);
    currentY += 8;
    pdf.text(this.firm, margin, currentY);
    currentY += 4;

    const sealW = 50;
    const sealH = 44;
    try {
      pdf.addImage(sealUrl, "JPEG", margin + 15, currentY, sealW, sealH);
    } catch (error) {
      console.error("Failed to load seal image:", error);
    }
    currentY += sealH + 8;

    setNormal();
    pdf.text(this.pdfBranding.branding.signatoryName, margin, currentY);
    currentY += 5;
    pdf.text(this.pdfBranding.branding.signatoryTitle, margin, currentY);
    currentY += 14;

    setBold();
    pdf.text("To:", margin, currentY);
    pdf.text(this.firm, margin + 10, currentY);
    currentY += 10;

    para(
      "We confirm that the above letter from you correctly sets out the services required from you and we agree to your proposal.",
      [],
      14,
    );

    setBold();
    pdf.text("On behalf of", margin, currentY);
    pdf.text("Date", pageWidth - margin - 45, currentY);
    currentY += 7;
    pdf.text(companyName, margin, currentY);

    // ---------- footer on every page of this document ----------
    const total_pages = pdf.getNumberOfPages();
    for (let p = 1; p <= total_pages; p++) {
      pdf.setPage(p);
      pdf.setFont("Tahoma Regular font");
      this.drawBusinessSetupFooter(pdf, pageWidth, pageHeight);
    }
    pdf.setTextColor(0, 0, 0);
  }

  private async generateBusinessSetupMainlandPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<void> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const footerReserve = 40; // space kept clear at the bottom for the footer block

    const logoUrl = await this.pdfBranding.logo(75, 20);
    const logoWidth = 75;
    const logoHeight = 20;
    const logoX = pageWidth - logoWidth - 35;
    const logoY = 10;
    const headerReserve = logoY + logoHeight + 10; // everything starts below this
    const emirateName = this.getEmirateFullName(proposal.emirate);
    const mainlandLabel = `${emirateName} Mainland`;

    const drawWatermark = () => {
      if (!isPreview) return;
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      pdf.text("PREVIEW", pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    };

    // Draws the logo/watermark on the current page and returns the Y
    // position content should start at (below the header).
    const drawHeader = (): number => {
      drawWatermark();
      pdf.addImage(logoUrl, "JPEG", logoX, logoY, logoWidth, logoHeight);
      return headerReserve;
    };

    let currentY = drawHeader();

    pdf.setTextColor(this.palette.main);
    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(18);
    pdf.text("BUSINESS SETUP PROPOSAL & QUOTATION", pageWidth / 2, currentY, {
      align: "center",
    });
    currentY += 12;

    pdf.setTextColor(0, 0, 0);
    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(12);
    pdf.text(
      `${this.company?.name ?? ""} – ${mainlandLabel}`,
      margin,
      currentY,
    );
    currentY += 10;
    pdf.text("Dear Valued Client,", margin, currentY);
    currentY += 10;

    const introText = `Thank you for considering ${this.firm} for your business setup requirements. Please find below the detailed quotation for the proposed establishment of your ${this.company?.name ?? "business"} in ${mainlandLabel}. The service items and amounts below are based on the quotation shared with us by the external documents service provider, with ${this.firm}'s professional service charge added separately.`;
    currentY = this.justifyTextWithBold(
      pdf,
      introText,
      [this.firm],
      margin,
      currentY,
      pageWidth - margin * 2,
    );
    currentY += 8;

    pdf.setFont("times-bold", "normal");
    pdf.setFontSize(12);
    pdf.text("DETAILED BUSINESS SETUP QUOTATION", margin, currentY);
    currentY += 5;

    const amountLabel = proposal.isUSD ? "Amount (USD)" : "Amount (AED)";
    const items = proposal.items || [];
    const rows = items.map((item, index) => [
      (index + 1).toString(),
      item.item ?? "",
      formatWithCommas(Number(item.amount || 0).toFixed(2)),
    ]);

    const grandTotal = items.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0,
    );
    rows.push(["", "GRAND TOTAL", formatWithCommas(grandTotal.toFixed(2))]);

    autoTable(pdf, {
      startY: currentY,
      head: [["#", "Service Description", amountLabel]],
      body: rows,
      theme: "grid",
      styles: {
        font: "times-normal",
        lineColor: [0, 0, 0],
        lineWidth: 0.2,
        fontSize: 11,
        textColor: [0, 0, 0],
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [24, 65, 119],
        textColor: [255, 255, 255],
        font: "times-bold",
      },
      columnStyles: {
        0: { cellWidth: 12, halign: "center" },
        2: { cellWidth: 35, halign: "right" },
      },
      didParseCell: (data: any) => {
        if (data.row.index === rows.length - 1 && data.section === "body") {
          data.cell.styles.font = "times-bold";
          data.cell.styles.fillColor = [200, 220, 245];
        }
      },
      // Continuation pages: rows start below the header, and the footer strip stays clear.
      margin: {
        left: margin,
        right: margin,
        top: headerReserve,
        bottom: footerReserve,
      },
      didDrawPage: () => {
        drawHeader();
      },
    });

    currentY = (pdf as any).lastAutoTable.finalY + 8;

    // --- Everything below flows continuously: draw here if it fits,
    // otherwise break to a new page (with header redrawn) and continue. ---

    const ensureSpace = (neededHeight: number) => {
      if (currentY + neededHeight > pageHeight - footerReserve) {
        pdf.addPage();
        currentY = drawHeader();
      }
    };

    // VAT note
    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(10);
    const vatText = proposal.isVatIncluded
      ? "*Fees mentioned above are including VAT and other charges payable in the UAE."
      : "*Fees mentioned above are excluding VAT and other charges payable in the UAE.";
    ensureSpace(10);
    pdf.text(vatText, margin, currentY);
    currentY += 15;

    // Measures a section's height (heading + body) before drawing it.
    const measureSectionHeight = (body: string): number => {
      pdf.setFont("times-normal", "normal");
      pdf.setFontSize(12);
      const lines = pdf.splitTextToSize(body, pageWidth - margin * 2);
      return 8 + lines.length * 6 + 8;
    };

    const section = (
      heading: string,
      body: string,
      boldPhrases: string[] = [],
    ) => {
      ensureSpace(measureSectionHeight(body));

      pdf.setFont("times-bold", "normal");
      pdf.setFontSize(12);
      pdf.text(heading, margin, currentY);
      currentY += 8;
      pdf.setFont("times-normal", "normal");
      currentY = this.justifyTextWithBold(
        pdf,
        body,
        boldPhrases,
        margin,
        currentY,
        pageWidth - margin * 2,
      );
      currentY += 8;
    };

    section(
      "PAYMENT TERMS",
      proposal.paymentTerms ||
        `Payment terms will be as follows: 100% of the total fees should be paid at the time of commencement of the work. All out-of-pocket expenses like overseas traveling, Arabic translation charges etc, if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`,
    );

    section(
      "SCOPE OF COORDINATION",
      `${this.firm} will coordinate and follow up on the business setup requirements reflected in the quotation, including trade name procedures, initial enquiry and approval, MOA drafting, Dubai Municipality application, final submission, licensing coordination, partner visa processing, immigration card application, labour file opening, bank account opening assistance, and document clearing/service coordination.`,
    );

    section(
      "NEXT STEPS",
      `Upon acceptance of this proposal, ${this.firm} will proceed with the required coordination and guide you through the documentation, applications and follow-up required for the business setup.`,
    );

    section(
      "AGREEMENT OF TERMS",
      `We shall be grateful if you could confirm in writing your agreement to the terms of this letter, either by acknowledging it or by signing and returning the enclosed copy, or let us know if they are not in accordance with your understanding of our terms of appointment.`,
    );

    // --- Signature block: continues on the same page if it fits, ---
    // --- otherwise rolls onto a new page with the header redrawn. ---

    const sealImageUrl = await this.pdfBranding.stamp();
    const sealWidth = 50;
    const sealHeight = 44;

    // Approx total height needed: closing lines + seal + name/title +
    // "To:" block + confirmation text + dotted line + on-behalf/date lines.
    const signatureBlockHeight = 10 + sealHeight + 20 + 15 + 20 + 15 + 20;
    ensureSpace(signatureBlockHeight);

    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);
    pdf.text("Very truly yours,", margin, currentY);
    currentY += 8;

    pdf.setFont("times-bold", "normal");
    pdf.text(this.firm, margin, currentY);
    currentY += 5;

    try {
      pdf.addImage(
        sealImageUrl,
        "JPEG",
        margin + 15,
        currentY,
        sealWidth,
        sealHeight,
      );
    } catch (error) {
      console.error("Failed to load seal image:", error);
    }
    currentY += sealHeight + 10;

    pdf.setFont("times-normal", "normal");
    pdf.setFontSize(12);
    pdf.text(this.pdfBranding.branding.signatoryName, margin, currentY);
    currentY += 5;
    pdf.text(this.pdfBranding.branding.signatoryTitle, margin, currentY);
    currentY += 15;

    pdf.setFont("times-bold", "normal");
    pdf.text("To:", margin, currentY);
    pdf.text(this.firm, margin + 12, currentY);
    currentY += 10;

    pdf.setFont("times-normal", "normal");
    const confirmationText = `We confirm that the above letter from you correctly sets out the services required from you and we agree to your proposal.`;
    currentY = this.justifyTextWithBold(
      pdf,
      confirmationText,
      [],
      margin,
      currentY,
      pageWidth - margin * 2,
    );
    currentY += 10;

    pdf.setFontSize(12);
    pdf.text("...........................................", margin, currentY);
    pdf.text(
      "................................",
      pageWidth - margin - 55,
      currentY,
    );
    currentY += 8;

    pdf.text(`On behalf of ${this.company?.name}`, margin, currentY);
    pdf.text("Date", pageWidth - margin - 55, currentY);

    this.drawBusinessSetupFooter(pdf, pageWidth, pageHeight);
  }

  private drawBusinessSetupFooter(
    pdf: jsPDF,
    pageWidth: number,
    pageHeight: number,
  ) {
    const [footerText1, footerText2] = this.pdfBranding.footerLines();
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(10);
    pdf.text(
      footerText1,
      pageWidth / 2,
      pageHeight - 30,
      { align: "center" },
    );
    pdf.text(
      footerText2,
      pageWidth / 2,
      pageHeight - 26,
      { align: "center" },
    );
  }

  private emirateFullNames: Record<string, string> = {
    DXB: "Dubai",
    AUH: "Abu Dhabi",
    SHJ: "Sharjah",
    AJM: "Ajman",
    UAQ: "Umm Al Quwain",
    RAK: "Ras Al Khaimah",
    FUJ: "Fujairah",
  };

  private getEmirateFullName(code?: string): string {
    return this.emirateFullNames[code?.toUpperCase() ?? ""] || code || "";
  }
}

export function formatProposalDate(date: Date | string | null): string {
  if (!date) return "";

  const parsedDate = typeof date === "string" ? new Date(date) : date;

  const day = parsedDate.getDate();
  const month = parsedDate.toLocaleString("en-US", { month: "short" }); // e.g., "Jul"
  const year = parsedDate.getFullYear();

  return `${month} ${day}, ${year}`; // 👈 Added space after comma
}
