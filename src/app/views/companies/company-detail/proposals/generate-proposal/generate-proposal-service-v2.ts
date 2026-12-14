import { Injectable } from "@angular/core";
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

@Injectable({
  providedIn: "root",
})
export class GenerateProposalServiceVersion2 {
  company?: Company | Lead;
  proposalType?: string;
  private paymentTermsRenderedInBudget: boolean = false;
  private governingAndConflictRenderedInBudget: boolean = false;

  constructor() {}

  async generateBusinessProposalPDF(
    proposal: Proposal,
    isPreview: Boolean = false,
    company?: Company | Lead,
    employee?: Employee | null,
  ): Promise<jsPDF> {
    this.company = company;
    this.proposalType = proposal.proposalType;
    const pdf = new jsPDF({ compress: true });
    this.paymentTermsRenderedInBudget = false;
    this.governingAndConflictRenderedInBudget = false;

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
    await this.generateCoverPage(pdf, proposal, isPreview);
    await this.generateAboutPage(pdf, isPreview);
    await this.generateWhatDoWeDoPage(pdf, isPreview);

    if (this.proposalType?.toLowerCase() === "accounting") {
      await this.generateOurServicesPage(pdf, isPreview);
      await this.generateScopOfWorkPage(pdf, isPreview);
      await this.generateAgreementPage(pdf, isPreview);
      await this.generateResponsibilitiesPage(pdf, isPreview);
      await this.generateProposedBudgetPage(pdf, proposal, isPreview === true);
      await this.generatePaymentTermsPage(
        pdf,
        isPreview,
        proposal.paymentTerms,
      );
    } else {
      await this.generateScopOfWorkPage(pdf, isPreview);
      await this.generateObjectivesPage(pdf, proposal, isPreview, employee);
      await this.generateAuditMethdologiesPage(pdf, isPreview);
      await this.generateResponsibilitiesPage(pdf, isPreview);
      await this.generateTermsPage(pdf, isPreview);
      await this.generateProposedTimelinePage(pdf, proposal, isPreview);
      await this.generateProposedBudgetPage(pdf, proposal, isPreview === true);
      await this.generateAgreementPage(pdf, isPreview);
    }

    await this.generateSignaturePage(pdf, isPreview === true);
    await this.generateInquiryPage(pdf, isPreview);
    return pdf;
  }
  async generateCoverPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }
    pdf.setTextColor(0, 0, 0);

    const proposalDate = proposal.proposalDate ?? new Date();
    const day = String(proposalDate.getDate()).padStart(2, "0");
    const month = String(proposalDate.getMonth() + 1).padStart(2, "0");
    const year = String(proposalDate.getFullYear());
    const formattedDate = `${day}/${month}/${year}`.split("").join(" ");

    if (proposal.proposalType === "Accounting") {
      pdf.setFillColor(141, 151, 173);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");

      const whiteRadius = 145;
      const whiteCenterX = pageWidth - 40;
      const whiteCenterY = pageHeight - 30;
      pdf.setFillColor(255, 255, 255);
      pdf.circle(whiteCenterX, whiteCenterY, whiteRadius, "F");

      pdf.setFillColor(0, 0, 0);
      pdf.circle(35, 100, -100, "F");

      pdf.setFillColor(13, 74, 155);
      pdf.circle(5, 82, -97, "F");

      const whiteCircleRadiusPDF = 45;
      const padding = 10;
      const whiteCircleCenterXPDF = pageWidth / 2.3;
      const whiteCircleCenterYPDF = pageHeight / 2.2;

      const circularBase64 = await this.createCircularClippedImage(
        "assets/proposal-v2/acct_front_cover.png",
        whiteCircleRadiusPDF,
        padding,
      );
      const totalDiameterPDF = (whiteCircleRadiusPDF + padding) * 2;
      const safeCenterY = Math.max(
        whiteCircleCenterYPDF,
        whiteCircleRadiusPDF + padding + 10,
      );
      const finalCenterY = Math.min(
        safeCenterY,
        pageHeight - whiteCircleRadiusPDF - padding - 10,
      );

      pdf.addImage(
        circularBase64,
        "PNG",
        whiteCircleCenterXPDF - totalDiameterPDF / 2,
        finalCenterY - totalDiameterPDF / 1.68,
        totalDiameterPDF,
        totalDiameterPDF,
      );

      const lineHeight = 10;
      const refText = `Ref: ${proposal.proposalNumber}`;
      const marginX = 10;
      const marginY = 25;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(16);
      pdf.setTextColor(255, 255, 255);
      pdf.text(refText, marginX, marginY, { charSpace: 1 });

      pdf.text(formattedDate, marginX, marginY + 10);

      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(20);
      pdf.setTextColor(255, 255, 255);
      const companyName = this.company?.name || "";
      pdf.text(companyName, marginX, marginY + 20);

      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(16);
      const offsetY = 37;
      const offsetX = 5;
      const dateX = pageWidth - 70 + offsetX;
      const dateY = pageHeight / 2 + offsetY;

      pdf.setFont("Poppins-bold");
      pdf.setFontSize(50);
      pdf.setTextColor(0, 0, 0);

      const headingText = "BUSINESS\nPROPOSAL";
      const headingX = dateX - 65;
      const headingY = dateY + lineHeight + 20;

      pdf.text(headingText, headingX, headingY, { charSpace: 1 });

      const logoY = dateY + lineHeight * 2 + 35;
      const logoX = dateX - 110;
      const logoImg = "assets/proposal-v2/acct-front-logo.png";
      const logoImgUrl = await this.getImageAsDataURLForJPEG(logoImg);
      pdf.addImage(logoImgUrl, "PNG", logoX, logoY, 40, 40);
      pdf.setFont("Lato-bold");
      pdf.setFontSize(45);
      pdf.setTextColor(0, 84, 147);
      const companyText1 = "ALYA NEXUS";
      const captionX = logoX + 45;
      let captionY = headingY + 45;
      pdf.text(companyText1, captionX, captionY, { charSpace: 1 });

      pdf.setFontSize(27);
      const companyText2 = "AUDITING LLC";
      captionY += 15;
      pdf.text(companyText2, captionX, captionY, { charSpace: 1 });
    } else {
      const topCoverUrl = "assets/proposal-v2/front-cover-top.png";
      const topCoverDataUrl = await this.getImageAsDataURLForJPEG(topCoverUrl);

      const topImageWidth = pageWidth - 5;
      const topImageHeight = pageHeight / 2 - 20;

      pdf.setTextColor(0, 0, 0);

      pdf.addImage(
        topCoverDataUrl,
        "JPEG",
        0,
        0,
        topImageWidth,
        topImageHeight,
      );

      // Bottom Image
      const bottomCoverUrl = "assets/proposal-v2/front-cover-bottom.png";
      const bottomCoverDataUrl =
        await this.getImageAsDataURLForJPEG(bottomCoverUrl);
      const bottomImageHeight = pageHeight / 2 - 20;
      const bottomImageY = topImageHeight;
      pdf.addImage(
        bottomCoverDataUrl,
        "JPEG",
        0,
        bottomImageY,
        pageWidth - 5,
        bottomImageHeight,
      );

      const lightGray = "#B1B1B1";
      const white = "#FFFFFF";
      const black = "#000000";
      // Title and Date
      const marginLeft = 25;
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(32);
      pdf.setTextColor(white);
      const currentYear = new Date().getFullYear();

      pdf.text(`${currentYear}`, marginLeft, topImageHeight + 20);

      pdf.setFontSize(44);
      pdf.setTextColor(white);

      const titleText = pdf.splitTextToSize("Business Proposal", 70);

      pdf.text(titleText, marginLeft, topImageHeight + 40);

      pdf.setFontSize(12);
      pdf.setTextColor(white);
      pdf.setFont("Tahoma Regular font");

      const paragraph = `Our team includes professionals certified in Six Sigma Green Belt, ensuring that every process we undertake is lean, efficient, and value-focused. By integrating Six Sigma methodologies into our audit, accounting, and consulting practices, we identify and eliminate inefficiencies, reduce errors, and enhance client satisfaction.`;
      // const summaryText = pdf.splitTextToSize("", 150);

      this.justifyTextWithBold(
        pdf,
        paragraph,
        [],
        marginLeft - 5,
        topImageHeight + 70,
        pageWidth - 65,
        5,
      );

      // pdf.text(summaryText, marginLeft - 5, topImageHeight + 70);

      pdf.setFillColor(0, 0, 0);
      const blackBarHeight = 50;
      pdf.rect(0, pageHeight - blackBarHeight, pageWidth, blackBarHeight, "F");
      pdf.setTextColor(white);

      pdf.setFontSize(18);
      pdf.setFont("Tahoma Regular font");
      pdf.text(
        pdf.splitTextToSize(`Ref: ${proposal.proposalNumber}`, 110),
        20,
        pageHeight - 40,
      );

      pdf.text(
        pdf.splitTextToSize(`${formattedDate}`, 110),
        pageWidth / 2 - 10,
        pageHeight - 40,
      );

      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(14);

      pdf.text("Presented by", 20, pageHeight - 30);

      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(14);
      pdf.setTextColor(white);
      const companyText = pdf.splitTextToSize("ALYA NEXUS AUDITING LLC", 70);

      pdf.text(companyText, 20, pageHeight - 20);

      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(14);
      pdf.setTextColor(white);
      pdf.text("Presented to", pageWidth / 2 - 10, pageHeight - 30);

      // Render Company Name
      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(14);
      pdf.setTextColor(white);
      const clientText = pdf.splitTextToSize(this.company?.name ?? "", 110);

      pdf.text(clientText, pageWidth / 2 - 10, pageHeight - 20);
    }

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
    const logoUrl = await this.getImageAsDataURLForJPEG(
      "assets/proposal-v2/alya-header-image.png",
    );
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
    const footerText1 =
      "P.O. Box: 19389, Dubai, UAE. Tel: +971 -4- 8769377, Mob: +971 - 52-9750690";
    pdf.text(
      footerText1,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30,
      { align: "center" },
    );
    const footerText2 =
      "Email: audit@alyaauditors.com Web: www.alyaauditors.com";
    pdf.text(
      footerText2,
      pageWidth / 2,
      pdf.internal.pageSize.getHeight() - 30 + 4,
      { align: "center" },
    );
  }

  private async generateAboutPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<void> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    pdf.addPage(); // Move to the next page
    const textGreen = "#276021";
    const textLightGreen = "#228533";
    const blueSquareColor = "#0a62c0";

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    if (this.proposalType === "Accounting") {
      const shape = [
        { x: pageWidth, y: 0 },
        { x: pageWidth * 0.55, y: 0 },
        { x: pageWidth * 0.2, y: pageHeight * 0.58 },
        { x: pageWidth, y: pageHeight * 0.58 },
      ];
      pdf.setFillColor(240, 240, 240);
      pdf.lines(
        [
          [shape[1].x - shape[0].x, shape[1].y - shape[0].y],
          [shape[2].x - shape[1].x, shape[2].y - shape[1].y],
          [shape[3].x - shape[2].x, shape[3].y - shape[2].y],
          [shape[0].x - shape[3].x, shape[0].y - shape[3].y],
        ],
        shape[0].x,
        shape[0].y,
        [1, 1],
        "F",
      );

      let currentY = 30;
      const leftWidth = 90;
      const columnGap = 10;
      const leftX = 0;
      const rightX = leftX + leftWidth + columnGap;
      const rightWidth = pageWidth - rightX - margin;

      pdf.setFillColor(13, 74, 155);
      pdf.rect(margin, currentY - 6, 6, 6, "F");

      pdf.setFont("Codec Pro font");
      pdf.setFontSize(40);
      pdf.setTextColor(0, 0, 0);
      pdf.text("About Company", margin + 10, currentY);

      currentY += 15;
      const leftImageUrl = await this.getImageAsDataURLForJPEG(
        "assets/proposal-v2/about_acct.jpg",
      );
      const leftImageHeight = 120;
      pdf.addImage(
        leftImageUrl,
        "JPEG",
        leftX,
        currentY,
        leftWidth,
        leftImageHeight,
      );

      const paragraphs = [
        {
          text: "Alya Nexus Auditing LLC is a dynamic and innovative Chartered Accounting firm headquartered in Business Bay, Dubai, with branches across the UAE and India. Our extensive national network allows us to deliver value-added services that drive improvement and growth across specialized sectors.",
          bold: ["Alya Nexus Auditing LLC"],
        },
        {
          text: "Backed by the diverse skills, resources, and experience of Alya Auditors, we bring expertise to a wide range of engagements, ensuring tailored solutions that meet client needs.",
          bold: ["Alya Auditors,"],
        },
        {
          text: "Our strong commitment to innovation and client-centric approach has positioned Alya Nexus Auditing as a forward-thinking specialist firm, dedicated to excellence and sustainable growth.",
          bold: ["Alya Nexus"],
        },
      ];

      const lineSpacing = 7;

      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);

      let textY = currentY;
      paragraphs.forEach((p) => {
        textY = this.justifyTextWithBold(
          pdf,
          p.text,
          p.bold,
          rightX,
          textY + 5,
          rightWidth,
          lineSpacing,
        );
      });
      const headingSpacing = 7;
      const squareSize = 6;
      currentY += leftImageHeight + 35;
      pdf.setFillColor(13, 74, 155);
      pdf.rect(margin, currentY, squareSize, squareSize, "F");

      pdf.setFont("Codec Pro font");
      pdf.setFontSize(40);
      pdf.setTextColor(0, 0, 0);
      pdf.text("Our Vision", margin + squareSize + 4, currentY);

      currentY += headingSpacing + squareSize;
      pdf.setFillColor(34, 49, 83);

      pdf.setFont("Codec Pro font");
      pdf.setFontSize(40);
      pdf.setTextColor(0, 0, 0);
      pdf.text("Our Mission", margin + squareSize + 4, currentY);

      currentY += 10;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);

      const visionParagraph = `Our purpose is to empower businesses, entrepreneurs, and
individuals across the UAE with exceptional accounting,
planning, and advisory services—delivered with precision,
innovation, and genuine care. We strive to be the most
respected and trusted professional firm in the region, where
clients find peace of mind knowing their interests are
protected by a passionate team that thrives on collaboration,
excellence, and exceeding expectations.`;

      const maxWidth = pageWidth - 2 * margin;
      currentY = this.justifyTextWithBold(
        pdf,
        visionParagraph,
        [],
        margin,
        currentY,
        maxWidth,
        7,
      );
    } else {
      const headerImage = "assets/proposal-v2/top-banner.png";
      const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
      pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

      const sideImage = "assets/proposal-v2/about-us-side.png";
      const sideImageUrl = await this.getImageAsDataURLForJPEG(sideImage);
      pdf.addImage(sideImageUrl, "JPEG", 185, 23, 25, pageHeight / 3);

      pdf.setTextColor(textLightGreen);
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(42);
      pdf.text("About US", margin, 45);

      const coverAboutImage = "assets/proposal-v2/about-us-background.png";
      const coverAboutDataUrl =
        await this.getImageAsDataURLForJPEG(coverAboutImage);
      const coverAboutImageHeight = pageHeight / 2 - 40;
      pdf.addImage(
        coverAboutDataUrl,
        "JPEG",
        25,
        60,
        pageWidth - 65,
        coverAboutImageHeight,
      );

      let textY = 50 + coverAboutImageHeight + 25;
      const paragraph1 = `We, Alya Nexus Auditing LLC , are pleased to submit our proposal to provide statutory audit services to ${this.company?.name} in accordance with the requirements of the UAE Commercial Companies Law and International Standards on Auditing (ISA).`;

      const paragraph2 = `Our firm is approved by the Ministry of Economy and registered with various Free Zones and Mainland authorities across the UAE. We offer industry-specific knowledge with a commitment to compliance and quality.`;

      pdf.setFont("Tahoma Regular font");
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(12);

      textY = this.justifyTextWithBold(
        pdf,
        paragraph1,
        [],
        margin,
        textY,
        pageWidth - 65,
      );
      textY += 10;

      textY = this.justifyTextWithBold(
        pdf,
        paragraph2,
        [],
        margin,
        textY,
        pageWidth - 65,
      );
    }
  }

  async generateWhatDoWeDoPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    pdf.addPage(); // Move to the next page

    const textLightGreen = "#228533";
    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }
    if (this.proposalType === "Accounting") {
      let currentY = 30;
      const margin = 20;
      // const coverImage = "assets/proposal-v2/what-do-we-do-acct.png";
      // const coverImageUrl = await this.getImageAsDataURLForJPEG(coverImage);
      // const coverImageHeight = 110;
      // pdf.addImage(coverImageUrl, "JPEG", 0, currentY, pageWidth, coverImageHeight);

      const coverImage = "assets/proposal-v2/what_do_we_do.jpg";
      const coverImageUrl = await this.getImageAsDataURLForJPEG(coverImage);
      const coverImageHeight = 120;
      pdf.addImage(
        coverImageUrl,
        "JPEG",
        margin,
        currentY,
        pageWidth,
        coverImageHeight,
      );

      const bannerY = currentY + coverImageHeight / 4;
      pdf.setFillColor(13, 74, 155);
      pdf.rect(0, bannerY, 130, 55, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(40);
      pdf.setFont("Poppins-bold");
      pdf.text("WHAT", 30, bannerY + 20, {
        charSpace: 2,
      });
      pdf.text("WE DO ?", 30, bannerY + 45, {
        charSpace: 2,
      });

      currentY += coverImageHeight + 15;
      const paragraphs = [
        "We are your steadfast companion on the path to success in the UAE. Alya Nexus Auditing LLC stands as a trusted and dependable ally, offering unparalleled expertise and customer support.",
        "Our pride lies in maintaining a consistent customer satisfaction rate of 98% over many years, a testament to the relentless dedication and exceptional teamwork of our staff",
        "Passion drives us, and we wholeheartedly engage in what we love, doing what we are genuinely passionate about!",
      ];

      const lineSpacing = 10;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);

      let textY = currentY;

      paragraphs.forEach((p) => {
        textY = this.justifyTextWithBold(
          pdf,
          p,
          [],
          margin,
          textY + 5,
          pageWidth - margin * 2,
          lineSpacing,
        );
      });
      currentY = textY + 15;
      pdf.setDrawColor(200, 200, 200);
      pdf.setLineWidth(0.5);
      pdf.line(0, currentY, pageWidth, currentY);
    } else {
      const headerImage = "assets/proposal-v2/top-banner.png";
      const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
      pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

      pdf.setTextColor(textLightGreen);
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(36);
      pdf.text("What We Do", margin, 35);

      pdf.setFont("Tahoma Regular font");
      let textY = 50; // Starting Y position for text
      const paragraph1 =
        `At Alya Auditors, we provide a full suite of financial and business advisory services that support growth, compliance, and strategic decision-making for companies across the UAE.`.trim();

      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(12);

      textY = this.justifyTextWithBold(
        pdf,
        paragraph1,
        [],
        margin,
        textY,
        pageWidth - 2 * margin,
      );

      textY += 10;

      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(22);
      pdf.text("Our services include:", margin, textY);

      textY += 20;
      const coverImageUrl = "assets/proposal-v2/what-do-we-do-cover.png";
      const coverImage = await this.getImageAsDataURLForJPEG(coverImageUrl);
      pdf.addImage(coverImage, "JPEG", 20, textY, pageWidth - 20, 100);

      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(16);
      const services = [
        "External & Statutory Audits",
        "Internal Audits & Risk Management",
        "Accounting & Bookkeeping Services",
        "VAT & Corporate Tax Consultancy",
        "UBO, and AML Compliance Assistance",
        "Business Setup & Feasibility Studies",
        "Financial Advisory and CFO Services",
      ];

      textY += 120;
      services.forEach((service) => {
        // Draw bigger bullet point
        pdf.setFontSize(32); // Bigger bullet
        pdf.text("•", 40, textY);

        // Reset font size for text
        pdf.setFontSize(12); // Your normal font size
        pdf.text(service, 48, textY - 2); // Indent slightly after bullet

        textY += 8;
      });
    }

    return pdf;
  }

  async generateOurServicesPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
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
    const leftWidth = 50;
    const columnGap = 15;
    let leftMargin = 17;
    let rightMargin = 10;
    const rightX = leftMargin + leftWidth + columnGap;
    const rightWidth = pageWidth - rightX - leftMargin - rightMargin;

    const leftImageUrl = await this.getImageAsDataURLForJPEG(
      "assets/proposal-v2/services-acct.png",
    );
    const leftImageHeight = 140;
    pdf.addImage(
      leftImageUrl,
      "JPEG",
      leftMargin,
      currentY,
      leftWidth,
      leftImageHeight,
    );
    const rightHeadingHeight = 10;
    currentY = currentY + rightHeadingHeight;
    pdf.setTextColor(13, 74, 155);
    pdf.setFontSize(40);
    pdf.setFont("Poppins-bold");
    pdf.text("Our Services", rightX, currentY);

    const paragraph =
      "The auditing and accounting is broad and encompasses a wide range of activities and services. Here's an overview of the key aspects within the scope of the work";

    let lineSpacing = 7;
    pdf.setFont("Poppins Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);
    currentY += 15;
    let textY = currentY;
    textY = this.justifyTextWithBold(
      pdf,
      paragraph,
      [],
      rightX,
      textY + 5,
      rightWidth,
      lineSpacing,
    );

    const bullets = [
      "Accounting",
      "Statutory Auditing",
      "Go AML Compliance",
      "VAT- Consulting, Registration and Return Filing",
      "ESR- Registration, Notification Filing and Return Filing",
      "Corporate Tax Consulting, Registration and Return Filing",
    ];
    const fontSize = 12;
    pdf.setFont("Poppins Regular font");
    pdf.setFontSize(fontSize);

    const bulletX = rightX + 20;
    const bulletRadius = 1;
    const maxWidth = rightWidth - 20;
    bullets.forEach((text) => {
      pdf.circle(bulletX - 5, textY + 4, bulletRadius, "F");
      textY = this.justifyTextWithBold(
        pdf,
        text,
        [],
        bulletX,
        textY + 5,
        maxWidth,
        lineSpacing,
      );
    });

    currentY += leftImageHeight + 15;
    pdf.setFont("Poppins Regular font");
    pdf.setFontSize(18);
    pdf.setTextColor(14, 75, 155);
    pdf.text("What Makes Us Different", 20, currentY);

    currentY += 5;
    pdf.setFont("Poppins Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    const paragraphs = [
      `Utilizing an innovative shared services framework and cutting-edge technologies, we consistently deliver exceptional value to our clients, frequently resulting in savings of up to 30% compared to traditional high-street accountants, while relieving you of the complexities of managing your finance functions and furnishing clear, insightful reports to facilitate informed strategic decision-making.`,
      `In line with the provided information, Alya Nexus Auditing LLC goes beyond mere responsiveness to your requirements; we actively collaborate with you, functioning as a true partner in your journey to success.`,
    ];
    textY = currentY;
    leftMargin = 20;
    rightMargin = 12;
    paragraphs.forEach((p) => {
      textY = this.justifyTextWithBold(
        pdf,
        p,
        [],
        leftMargin,
        textY + 5,
        pageWidth - leftMargin - rightMargin,
        lineSpacing,
      );
    });
    return pdf;
  }

  async generateScopOfWorkPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;

    pdf.addPage();

    const textLightGreen = "#228533";
    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }
    if (this.proposalType?.toLowerCase() === "accounting") {
      let currentY = 15;
      let leftX = 15;
      let rightX = 15;
      // pdf.setFont("Poppins Regular font");
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);
      pdf.text("Business Proposal", leftX, currentY);
      pdf.setDrawColor(200, 200, 200);
      pdf.setLineWidth(1.5);
      pdf.line(
        leftX + 38,
        currentY - 1,
        pageWidth - leftX - rightX,
        currentY - 1,
      );

      currentY += 25;
      pdf.setFont("Poppins-bold", "normal");
      pdf.setFontSize(35);
      pdf.setTextColor(0, 0, 0);
      pdf.text("Scope of Our Work", leftX, currentY);
      currentY += 10;
      const sections = [
        {
          heading: "Bookkeeping & General Ledger Maintenance",
          color: [118, 159, 213],
          bullets: [
            "Recording day-to-day financial transactions",
            "Maintaining a structured chart of accounts",
            "Monthly closing of books and reconciliation of balances",
          ],
        },
        {
          heading: "Accounts Payable & Receivable",
          color: [38, 105, 194],
          bullets: [
            "Processing supplier invoices and payment schedules",
            "Issuing customer invoices and tracking collections",
            "Generating aging reports and follow-up actions",
          ],
        },
        {
          heading: "Bank Reconciliation",
          color: [29, 88, 167],
          bullets: [
            "Monthly reconciliation of all bank accounts",
            "Identifying and resolving discrepancies",
          ],
        },
        {
          heading: "VAT Accounting & Filing",
          color: [25, 102, 204],
          bullets: [
            "Recording input and output VAT",
            "Preparing and submitting quarterly VAT returns",
            "Ensuring compliance with Federal Tax Authority (FTA) guidelines",
          ],
        },
        {
          heading: "Fixed Asset Management",
          color: [41, 94, 167],
          bullets: [
            "Maintaining asset register and depreciation schedules",
            "Assisting with asset verification and disposal entries",
          ],
        },
        {
          heading: "Financial Reporting",
          color: [24, 65, 119],
          bullets: [
            "Monthly management reports (Profit & Loss, Balance Sheet, Cash Flow)",
            "Year-end accounting statements in accordance with IFRS",
            "Support during external audits",
          ],
        },
      ];
      const sectionHeight = (pageHeight - currentY) / sections.length;
      const headingBoxWidth = 45;
      const gapBetweenSections = 2;

      sections.forEach((section, index) => {
        const [r, g, b] = section.color;
        const actualHeight =
          index === sections.length - 1
            ? pageHeight - currentY
            : sectionHeight - gapBetweenSections;

        pdf.setFillColor(r, g, b);
        pdf.rect(0, currentY, headingBoxWidth, actualHeight, "F");

        pdf.setTextColor(255, 255, 255);
        pdf.setFont("Poppins-bold", "normal");
        pdf.setFontSize(12);

        pdf.text(section.heading, 23, currentY + 15, {
          maxWidth: headingBoxWidth - 12,
          align: "center",
          lineHeightFactor: 1.4,
        });

        pdf.setFillColor(240, 240, 240);
        pdf.rect(
          headingBoxWidth,
          currentY,
          pageWidth - headingBoxWidth,
          actualHeight,
          "F",
        );

        pdf.setTextColor(0, 0, 0);
        pdf.setFont("Poppins Regular font", "normal");
        pdf.setFontSize(12);

        let textY = currentY + 15;
        section.bullets.forEach((bullet) => {
          pdf.text("•   " + bullet, headingBoxWidth + 8, textY, {
            maxWidth: pageWidth - headingBoxWidth - 10,
          });
          textY += 7;
        });
        currentY += sectionHeight;
      });
    } else if (this.proposalType?.toLowerCase() === "liquidation") {
      const margin = 20;
      let currentY = 10;
      const logoUrl = await this.getImageAsDataURLForJPEG(
        "assets/proposal-v2/alya-header-image.png",
      );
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
      const footerText1 =
        "P.O. Box: 19389, Dubai, UAE. Tel: +971 -4- 8769377, Mob: +971 - 52-9750690";
      pdf.text(
        footerText1,
        pageWidth / 2,
        pdf.internal.pageSize.getHeight() - 30,
        { align: "center" },
      );
      const footerText2 =
        "Email: audit@alyaauditors.com Web: www.alyaauditors.com";
      pdf.text(
        footerText2,
        pageWidth / 2,
        pdf.internal.pageSize.getHeight() - 30 + 4,
        { align: "center" },
      );
    } else {
      pdf.setFont("Tahoma Regular font");
      const headerImage = "assets/proposal-v2/top-banner.png";
      const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
      pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

      let textY = 35; // Starting Y position for text
      const paragraph1 = `At Alya Auditors, we take pride in delivering precision-driven audit and advisory services backed by globally recognized quality standards. Our team includes professionals certified in Six Sigma Green Belt, ensuring that every process we undertake is lean, efficient, and value-focused. By integrating Six Sigma methodologies into our audit, accounting, and consulting practices, we identify and eliminate inefficiencies, reduce errors, and enhance client satisfaction. This commitment to continuous improvement positions us as a trusted partner for businesses seeking not just compliance, but strategic growth and operational excellence in the UAE market.`;

      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(12);

      textY = this.justifyTextWithBold(
        pdf,
        paragraph1,
        [],
        margin + 5,
        textY,
        pageWidth - (2 * margin + 10),
      );

      textY += 15;

      pdf.setFont("TAHOMAB0-bold");
      pdf.setTextColor(textLightGreen);
      pdf.setFontSize(22);
      pdf.text("Scope of Work", 40, textY);
      textY += 10;
      pdf.setTextColor(0, 0, 0);

      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(12);
      pdf.text("The scope of our audit services includes:", 40, textY);

      const scopeOfWork = [
        "Review of accounting records and internal control systems",
        "Risk-based audit procedures and analytical reviews",
        "Examination of supporting documents",
        "Compliance checks with FTA, ESR,UBO, and AML regulations",
        "Finalization and submission of audit reports to relevant authorities",
      ];

      textY += 10;
      scopeOfWork.forEach((service) => {
        // Draw bigger bullet point
        pdf.setFontSize(32); // Bigger bullet
        pdf.text("•", 40, textY + 8);

        // Reset font size for text
        pdf.setFontSize(12); // Your normal font size
        pdf.text(service, 48, textY + 6); // Indent slightly after bullet

        textY += 8;
      });

      textY += 15;
      pdf.setFont("TAHOMAB0-bold");
      pdf.setTextColor(textLightGreen);
      pdf.setFontSize(22);
      pdf.text("Credentials", 40, textY);
      pdf.setTextColor(0, 0, 0);
      const credentials = [
        "Registered with UAE Ministry of Economy",
        "Approved auditors across all major Free Zones",
        "Over a decade of experience in diverse industries",
        "ISO 9001:2015 Certified Firmy",
      ];
      pdf.setFont("Tahoma Regular font");
      textY += 10;
      credentials.forEach((service) => {
        // Draw bigger bullet point
        pdf.setFontSize(32); // Bigger bullet
        pdf.text("•", 40, textY + 8);

        // Reset font size for text
        pdf.setFontSize(12); // Your normal font size
        pdf.text(service, 48, textY + 6); // Indent slightly after bullet

        textY += 8;
      });
    }

    return pdf;
  }

  async generateObjectivesPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
    employee?: Employee | null,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20; // Left and right margin
    const textLightGreen = "#228533";
    const veryLightGreen = "#E3FDE7";
    const lineHeight = 1;
    const fontSize = 12;
    const columnGap = 10; // Gap between objective columns
    const paddingHorizontal = 5; // Horizontal padding inside objective columns

    const getTextHeight = (lines: string[], size: number): number =>
      lines.length * size * lineHeight;

    const drawRow = (
      leftText: string,
      rightText: string,
      pdf: jsPDF,
      startY: number,
    ): number => {
      const leftFont = "TAHOMAB0-bold";
      const rightFont = "Tahoma Regular font";

      const leftWidth = pageWidth * 0.3;
      const rightTotalWidth = pageWidth - leftWidth - margin - 10 - margin; // Subtract right margin
      const paddingHorizontal = 5;
      const rightX = margin + leftWidth + 10;
      const rightContentWidth = rightTotalWidth - 2 * paddingHorizontal;

      // Measure lines
      pdf.setFont(rightFont);
      pdf.setFontSize(fontSize);
      const rightLines = pdf.splitTextToSize(rightText, rightContentWidth);
      const rightHeight = getTextHeight(rightLines, fontSize);

      pdf.setFont(leftFont);
      const leftLines = pdf.splitTextToSize(leftText, leftWidth);
      const leftHeight = getTextHeight(leftLines, fontSize);

      const rowHeight = Math.max(leftHeight, rightHeight);

      // Left text
      pdf.setFont(leftFont);
      pdf.setFontSize(fontSize);
      pdf.setTextColor(0, 0, 0);
      pdf.text(leftLines, margin, startY + rowHeight / 2, {
        maxWidth: leftWidth,
        baseline: "middle",
      });

      // Right text with padding
      pdf.setFont(rightFont);
      pdf.setFontSize(fontSize);
      pdf.setTextColor(textLightGreen);
      pdf.text(rightLines, rightX + paddingHorizontal, startY + rowHeight / 2, {
        maxWidth: rightContentWidth,
        baseline: "middle",
      });

      return rowHeight;
    };

    const measureRowHeightOnly = (
      leftText: string,
      rightText: string,
    ): number => {
      const leftWidth = pageWidth * 0.3;
      const rightTotalWidth = pageWidth - leftWidth - margin - 10 - margin; // Subtract right margin
      const paddingHorizontal = 5;
      const rightContentWidth = rightTotalWidth - 2 * paddingHorizontal;

      const rightLines = pdf.splitTextToSize(rightText, rightContentWidth);
      const rightHeight = getTextHeight(rightLines, fontSize);

      const leftLines = pdf.splitTextToSize(leftText, leftWidth);
      const leftHeight = getTextHeight(leftLines, fontSize);

      return Math.max(leftHeight, rightHeight);
    };

    // Start page
    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    // Header image
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

    let currentY = 35;

    // Section title
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(fontSize);
    pdf.setTextColor(0, 0, 0);
    pdf.text(
      "Outline the specific deliverables, timelines, and expectations for the audit.",
      margin,
      currentY,
    );

    currentY += 15;

    const rowData = [
      {
        left: "Company name",
        right: this.company?.name ?? "",
      },
      {
        left: "Audit manager",
        right: `${employee?.firstName} ${employee?.lastName}`,
      },
      {
        left: "Audit period",
        right: proposal.period ?? "",
      },
    ];

    // First pass: Measure only
    const rowPositions: { y: number; height: number }[] = [];
    let totalContentHeight = 0;
    let tempY = currentY;

    for (const row of rowData) {
      const height = measureRowHeightOnly(row.left, row.right);
      rowPositions.push({ y: tempY, height });
      tempY += height;
      totalContentHeight += height;
    }

    const boxTop = rowPositions[0].y - 4;
    const boxHeight = totalContentHeight + 8;
    const dividerX = margin + pageWidth * 0.35;

    // Draw background starting after left text
    pdf.setFillColor(veryLightGreen);
    pdf.rect(dividerX, boxTop, pageWidth - dividerX - margin, boxHeight, "F"); // Start at dividerX, end at pageWidth - margin

    // Vertical divider
    pdf.setFillColor(textLightGreen);
    pdf.rect(dividerX, boxTop, 1.5, boxHeight, "F");

    // Horizontal dividers
    for (let i = 1; i < rowPositions.length; i++) {
      const dividerY = rowPositions[i].y - 2;
      pdf.rect(dividerX, dividerY, pageWidth - dividerX - margin, 0.5, "F"); // Align with background
    }

    // Draw text rows
    for (let i = 0; i < rowData.length; i++) {
      const y = rowPositions[i].y;
      drawRow(rowData[i].left, rowData[i].right, pdf, y);
    }

    // Add "About the audit" section
    currentY = tempY + 15; // Space after table
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(32);
    pdf.setTextColor(textLightGreen);
    pdf.text("About the audit", margin, currentY + 10);

    currentY += 20; // Space below title
    const aboutText =
      "Provide a brief summary of the project, including its purpose, objectives, and expected outcomes.";
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    currentY = this.justifyTextWithBold(
      pdf,
      aboutText,
      [],
      margin,
      currentY,
      pageWidth - 2 * margin,
    );

    currentY += 10;

    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.setTextColor(textLightGreen);
    pdf.text("Audit objectives", margin, currentY);
    currentY += 5;
    pdf.rect(20, currentY, pageWidth - margin * 2, 1.5, "F");

    currentY += 20;
    // Add Audit Objectives in three columns
    const objectives = [
      {
        title: "Audit objective 1",
        description: proposal.objective1 ?? "",
      },
      {
        title: "Audit objective 2",
        description: proposal.objective2 ?? "",
      },
      {
        title: "Audit objective 3",
        description: proposal.objective3 ?? "",
      },
    ];

    // Calculate column width
    const totalContentWidth = pageWidth - 2 * margin;
    const columnWidth = (totalContentWidth - 2 * columnGap) / 3;
    const columnPositions = [
      margin, // First column
      margin + columnWidth + columnGap, // Second column
      margin + 2 * (columnWidth + columnGap), // Third column
    ];

    // Measure heights for each objective
    const objectiveHeights: number[] = [];
    let maxObjectiveHeight = 0;

    for (const objective of objectives) {
      pdf.setFont("TAHOMAB0-bold");
      const titleLines = pdf.splitTextToSize(
        objective.title,
        columnWidth - 2 * paddingHorizontal,
      );
      const titleHeight = getTextHeight(titleLines, fontSize);

      pdf.setFont("Tahoma Regular font");
      const descLines = pdf.splitTextToSize(
        objective.description,
        columnWidth - 2 * paddingHorizontal,
      );
      const descHeight = getTextHeight(descLines, fontSize);
      const totalHeight = titleHeight + descHeight + 2;
      objectiveHeights.push(totalHeight);
      maxObjectiveHeight = Math.max(maxObjectiveHeight, totalHeight);
    }

    pdf.setFillColor(veryLightGreen);
    for (let i = 0; i < 3; i++) {
      pdf.rect(
        columnPositions[i],
        currentY - 4,
        columnWidth,
        maxObjectiveHeight / 4,
        "F",
      );
    }

    for (let i = 0; i < objectives.length; i++) {
      const objective = objectives[i];
      const x = columnPositions[i] + paddingHorizontal; // Add left padding
      let y = currentY;

      // Objective title
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(fontSize);
      pdf.setTextColor(0, 0, 0);
      const titleLines = pdf.splitTextToSize(
        objective.title,
        columnWidth - 2 * paddingHorizontal,
      );
      pdf.text(titleLines, x, y + 5);
      y += getTextHeight(titleLines, fontSize) + 8; // 8pt gap

      // Objective description
      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(fontSize);
      const descLines = pdf.splitTextToSize(
        objective.description,
        columnWidth - 2 * paddingHorizontal,
      );
      pdf.text(descLines, x, y - 8);
    }

    // Update currentY to account for the tallest column
    currentY += maxObjectiveHeight + 10; // 10pt space after objectives

    return pdf;
  }

  async generateAuditMethdologiesPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const textLightGreen = "#228533";
    const veryLightGreen = "#E3FDE7";
    const lineHeight = 10;
    const cellPadding = 5;

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    // Header image
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

    let textY = 40;

    // Cover image
    const coverImageUrl = "assets/proposal-v2/audit-method-cover.png";
    const coverImage = await this.getImageAsDataURLForJPEG(coverImageUrl);
    pdf.addImage(coverImage, "JPEG", 3, textY, pageWidth - 15, 60);
    textY += 70;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Audit Methodology", margin, textY);
    textY += 10;
    // Paragraph
    const paragraph1 =
      "Our audit process is built on a Risk-Based Audit Approach. The four key stages are:";
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);
    pdf.text(paragraph1, margin, textY, {
      maxWidth: pageWidth - 2 * margin,
    });

    textY += 15;

    // Table data
    const tableData = [
      {
        header: "Planning",
        value: "Understanding your operations and risk environment.",
      },
      {
        header: "Fieldwork",
        value: "Conducting detailed checks and verification.",
      },
      {
        header: "Drafting",
        value: "Preparing financials and discussing key findings.",
      },
      {
        header: "Final",
        value: "Issuing the final audit opinion and report.",
      },
    ];

    const col1Width = 50;
    const col2Width = pageWidth - margin - col1Width;

    tableData.forEach((row) => {
      const valueLines = pdf.splitTextToSize(
        row.value,
        col2Width - cellPadding * 2,
      );
      const rowHeight = Math.max(lineHeight * valueLines.length + 4, 10);

      // Background and borders
      pdf.setFillColor(227, 253, 231); // veryLightGreen
      pdf.setDrawColor(34, 133, 51); // textLightGreen

      // Left cell
      pdf.rect(margin, textY, col1Width, rowHeight, "FD");

      // Right cell
      pdf.rect(margin + col1Width, textY, col2Width, rowHeight, "F");
      // Add manual top, left, bottom borders for right cell
      const rightX = margin + col1Width;
      pdf.line(rightX, textY, rightX + col2Width, textY); // top
      pdf.line(rightX, textY, rightX, textY + rowHeight); // left
      pdf.line(
        rightX,
        textY + rowHeight,
        rightX + col2Width,
        textY + rowHeight,
      ); // bottom

      // Header text - vertical center
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);
      const headerTextY = textY + rowHeight / 2 + 3;
      pdf.text(row.header, margin + cellPadding, headerTextY);

      // Value text - vertical center
      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(12);
      const valueTextY =
        textY + (rowHeight - valueLines.length * lineHeight) / 2 + 8;
      pdf.text(valueLines, margin + col1Width + cellPadding, valueTextY);

      textY += rowHeight; // no spacing between rows
    });

    // Roles and Responsibilities Heading
    const nextSectionTitle = "Roles and responsibilities of the company";
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.setTextColor(34, 133, 51); // textLightGreen
    textY += 15;
    pdf.text(nextSectionTitle, margin, textY);
    textY += 10;

    // Roles and Responsibilities Paragraph
    const responsibilityText = `
The management is responsible for maintaining proper accounting records, an appropriate internal control system, and for preparing financial statements in accordance with International Financial Reporting Standards, which fairly present the financial position of the Company and its results and cash flows and in compliance with U.A.E. legislation. The management shall also provide English translation of all accounting records and documents maintained in other languages. The company shall provide all the invoices, bills, and other details that have to be entered into the accounting software.
  `.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    this.justifyTextWithBold(
      pdf,
      responsibilityText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    return pdf;
  }

  async generateResponsibilitiesPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const textLightGreen = "#228533";

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    if (this.proposalType?.toLowerCase() === "accounting") {
      const margin = 27;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const bulletRadius = 1;
      const bulletIndent = 4;
      const titleIndent = bulletIndent + 5;
      const textIndent = bulletIndent + 6;
      const lineSpacing = 8;
      const responsibilitiesPages = [
        {
          headings: [
            {
              title: "Roles and Responsibilities of the Company",
              bullets: [
                {
                  title: "Financial Reporting & Compliance",
                  text: "The management is responsible for maintaining accurate and complete accounting records, implementing a robust internal control system, and preparing financial statements in accordance with International Financial Reporting Standards (IFRS). These statements must fairly reflect the financial position, performance, and cash flows of the Company, and comply with all applicable U.A.E. laws and regulations.",
                  type: "bullet",
                },
                {
                  title: "Language Accessibility",
                  text: "All accounting records and documents originally maintained in languages other than English must be accompanied by accurate English translations, as provided by the management.",
                  type: "bullet",
                },
                {
                  title: "Documentation & Data Entry",
                  text: "The Company is responsible for furnishing all relevant financial documentation—including invoices, bills, and supporting details—required for timely and accurate entry into the accounting system.",
                  type: "bullet",
                },
              ],
            },
            {
              title: "Our Responsibilities in Accounting Engagement",
              bullets: [
                {
                  title: "Preparation & Presentation of Financial Statements",
                  text: "We are responsible for compiling the financial statements of the Company based on the information and documentation provided by management. These statements will be prepared in accordance with International Financial Reporting Standards (IFRS) and in compliance with applicable U.A.E. legislation.",
                  type: "bullet",
                },
              ],
            },
          ],
        },
        {
          headings: [],
          bullets: [
            {
              title: "Accuracy & Integrity of Data",
              text: "The accuracy and completeness of the financial records are the responsibility of the Company’s management. Our role is limited to processing and presenting the data as received. We do not audit or verify the underlying transactions, and therefore, we are not accountable for any errors, omissions, or misstatements resulting from incomplete or inaccurate records.",
              type: "bullet",
            },
            {
              title: "Professional Judgment & Disclosure",
              text: "If we identify any inconsistencies, unusual transactions, or documentation that raises concern, we will promptly notify the Company and may request clarification or additional support to ensure proper treatment in the financial statements.",
              type: "bullet",
            },
            {
              title: "Compliance & Reporting",
              text: "Our final report will reflect the financial position and performance of the Company as per the data provided, and will be issued in accordance with IFRS guidelines. We will ensure that all applicable disclosures are made, provided the necessary information is available.",
              type: "bullet",
            },
            {
              title: "Irregularities, including fraud",
              text: "The responsibility for the prevention and detection of irregularities, including fraud, rests with you. However, we shall endeavor to plan our audit so that we have a reasonable expectation of detecting material miss-statements in the financial statements or accounting records resulting from such irregularities, but our examination should not be relied upon to disclose those which may exist.",
              type: "para",
            },
            // {
            //   title: "Confidentiality Clause",
            //   text: "As part of maintenance of professional code of conduct, all the accounting documents and their contents shall be maintained strictly as confidential, and no information shall be communicated to a third party without the approval of the client.",
            //   type: "para",
            // },
          ],
        },
      ];
      responsibilitiesPages.forEach((page) => {
        pdf.addPage();
        let currentY = 25;
        let rightMargin = 15;
        const maxWidth = pageWidth - margin - rightMargin;
        page.headings?.forEach((h: any) => {
          pdf.setFont("Poppins-bold", "normal");
          pdf.setFontSize(13);
          pdf.setTextColor(0, 0, 0);
          pdf.text(h.title, margin, currentY);
          currentY += 15;

          h.bullets.forEach((b: any) => {
            if (b.type === "bullet") {
              pdf.circle(
                margin + bulletIndent,
                currentY - 2,
                bulletRadius,
                "F",
              );
              pdf.setFont("Poppins-bold", "normal");
              pdf.setFontSize(13);
              pdf.setTextColor(0, 0, 0);
              pdf.text(b.title, margin + titleIndent, currentY);
              currentY += 8;

              pdf.setFont("Poppins Regular font", "normal");
              pdf.setFontSize(12);
              pdf.setTextColor(0, 0, 0);
              const availableWidth = maxWidth - textIndent;
              currentY = this.justifyTextWithBold(
                pdf,
                b.text,
                [],
                margin + textIndent,
                currentY,
                availableWidth,
                lineSpacing,
              );
              currentY += 8;
            }
          });
          currentY += 5;
        });

        page.bullets?.forEach((b) => {
          if (b.type === "bullet") {
            pdf.circle(margin + bulletIndent, currentY - 2, bulletRadius, "F");
            pdf.setFont("Poppins-bold", "normal");
            pdf.setFontSize(12);
            pdf.setTextColor(0, 0, 0);
            pdf.text(b.title, margin + titleIndent, currentY);
            currentY += 8;

            pdf.setFont("Poppins Regular font", "normal");
            pdf.setFontSize(12);
            const availableWidth = maxWidth - textIndent;
            currentY = this.justifyTextWithBold(
              pdf,
              b.text,
              [],
              margin + textIndent,
              currentY,
              availableWidth,
              lineSpacing,
            );
            currentY += 8;
          } else if (b.type === "para") {
            pdf.setFont("Poppins-bold", "normal");
            pdf.setFontSize(12);
            pdf.setTextColor(0, 0, 0);
            pdf.text(b.title, margin - 10, currentY);
            currentY += 8;

            pdf.setFont("Poppins Regular font", "normal");
            pdf.setFontSize(12);
            currentY = this.justifyTextWithBold(
              pdf,
              b.text,
              [],
              margin - 10,
              currentY,
              maxWidth + 10,
              lineSpacing,
            );
            currentY += 8;
          }
        });
      });

      return pdf;
    }

    pdf.addPage();

    // Header image
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

    let textY = 40;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Our Responsibilities", margin, textY);
    textY += 10;

    const responsibilityText =
      `We have the responsibility to report to the management of the Company whether in our
opinion the financial statements present fairly the financial position of the Company and
its results and cash flows and whether they are properly prepared in accordance with
U.A.E. legislation. In addition, there are certain other matters, which according to the
circumstances, may need to be dealt with in our report. For example, we have a
professional responsibility to report if the financial statements do not comply in any
material respect with International Accounting Standards/International Financial
Reporting Standards, unless in our opinion the non-compliance is justified in the
circumstances. We will issue the report in compliance with the International Financial
Reporting Standards. We will prepare the audit report as per the information and
documents provided by the company officials and therefore we are not responsible for the
omissions and errors committed by the management officials. However, if we have any
doubts or questions regarding the documents you provided, we will notify you promptly.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      responsibilityText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Irregularities, including fraud", margin, textY);
    textY += 10;

    const irregularitiesText =
      `As part of our normal audit procedures, we may request you to provide written
confirmation of oral representations which we have received from you during the course
of the audit. The responsibility for the prevention and detection of irregularities, including
fraud, rests with you. However, we shall endeavor to plan our audit so that we have a
reasonable expectation of detecting material miss-statements in the financial statements
or accounting records resulting from such irregularities, but our examination should not
be relied upon to disclose those which may exist.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      irregularitiesText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Confidentiality clause", margin, textY);
    textY += 10;

    const confidentialityText =
      `As part of maintenance of professional code of conduct all the accounting documents and
its contents as well as other information concerning Company’s or Company’s affiliated
company’s business, marketing, systems, technology and customers, shall be maintained
strictly as confidential and no information shall be communicated to a third party without
the written approval of the client.We undertake to use such documents and information
only for the purpose of performing obligations under this letter.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    this.justifyTextWithBold(
      pdf,
      confidentialityText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    return pdf;
  }

  async generateTermsPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const textLightGreen = "#228533";

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    // Header image
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

    let textY = 40;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Representations by management", margin, textY);
    textY += 10;

    const representationsText =
      `As part of our normal audit procedures, we may request you to provide written
confirmation of oral representations which we have received from you during the course
of the audit.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      representationsText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Dispute resolution", margin, textY);
    textY += 10;

    const disputeText =
      `Should a dispute arise between the parties, the parties shall consult and negotiate with
each other and recognizing their mutual interests, attempt to reach a resolution
satisfactory to the parties. If the dispute is not resolved through negotiation, both parties
agree that the matter be referred to arbitration according to the laws of the U.A.E.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      disputeText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Governing law", margin, textY);
    textY += 10;

    const lawText =
      `Exercising of rights and fulfilling obligations under this letter shall be governed
by the internal laws of the Emirate of Dubai, U.A.E.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      lawText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Conflict of interest", margin, textY);
    textY += 10;

    const conflictText =
      `The Company undertakes not to employ directly or indirectly any of the Alya Nexus Auditing LLC employees under any circumstances during the agreement period or within two
years from the date of termination of the services mentioned in the agreement without
prior written approval from us.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      conflictText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Professional Indemnity Insurance", margin, textY);
    textY += 10;

    const professionalText =
      `ALYA Auditors holds professional liability insurance for the amount of AED 1,000,000/- (One million only) covering services rendered under this contract and shall maintain it during the validity of this contract.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      professionalText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );
    return pdf;
  }

  async generateProposedTimelinePage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const textLightGreen = "#228533";
    const veryLightGreen = "#E3FDE7";
    const whiteColor = "#ffffff";

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    const colWidths = [70, 80, 60]; // Adjusted column widths
    const rowHeight = 10;

    // Header image
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

    let textY = 40;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Timeline", margin, textY);
    textY += 10;

    const representationsText = `Outline the project schedule by identifying the key milestones and deadlines.`;

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      representationsText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 5;

    const planningDueDate: Date | null = proposal.planningDueDate || new Date();
    let formattedPlanningDueDate: string | null = null;
    if (proposal.planningDueDate) {
      formattedPlanningDueDate = formatProposalDate(planningDueDate);
    }

    const fieldworkDueDate: Date | null =
      proposal.fieldworkDueDate || new Date();
    let formattedFieldWorkDueDate: string | null = null;
    if (proposal.fieldworkDueDate) {
      formattedFieldWorkDueDate = formatProposalDate(fieldworkDueDate);
    }

    const draftDueDate: Date | null = proposal.draftDueDate || new Date();
    let formattedDraftDueDate: string | null = null;
    if (proposal.draftDueDate) {
      formattedDraftDueDate = formatProposalDate(draftDueDate);
    }

    const finalDueDate: Date | null = proposal.finalDueDate || null;
    let formattedFinalDueDate: string | null = null;
    if (proposal.finalDueDate) {
      formattedFinalDueDate = formatProposalDate(finalDueDate);
    }

    const tableData = [
      {
        phase: "Planning",
        timeline: proposal.planningTimeline ?? "Within 3 working days",
        due: formattedPlanningDueDate,
      },
      {
        phase: "Fieldwork",
        timeline: proposal.fieldworkTimeline ?? "5-7 working days",
        due: formattedFieldWorkDueDate,
      },
      {
        phase: "Draft Report",
        timeline: proposal.draftTimeline ?? "Within 3 days post field",
        due: formattedDraftDueDate,
      },
      {
        phase: "Final Submission",
        timeline: proposal.finalTimeline ?? "Within 2 days of approval",
        due: formattedFinalDueDate,
      },
    ];
    // Draw table header background
    pdf.setFillColor(whiteColor); // light green
    pdf.rect(margin, textY, pageWidth * margin, rowHeight, "F");

    // Header text
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    let cellX = margin;
    const headers = ["Phase", "Timeline"];
    headers.forEach((header, i) => {
      pdf.text(header, cellX + 2, textY + 7);
      cellX += colWidths[i];
    });

    // Thick line below header
    pdf.setDrawColor(textLightGreen);
    pdf.setLineWidth(1);
    pdf.line(margin, textY + rowHeight, pageWidth, textY + rowHeight);
    textY += rowHeight;

    // Table rows
    pdf.setFontSize(12);
    pdf.setLineWidth(0.5);

    tableData.forEach((row) => {
      // Background
      pdf.setFillColor(veryLightGreen); // light green
      pdf.rect(margin, textY, pageWidth - margin, rowHeight, "F");

      let rowX = margin;
      const cells = [row.phase, row.timeline];

      cells.forEach((text, i) => {
        if (text) {
          pdf.text(text, rowX + 2, textY + 7); // left align inside cell
        }
        rowX += colWidths[i];
      });

      // Horizontal separator line
      pdf.setDrawColor(textLightGreen);
      pdf.line(margin, textY + rowHeight, pageWidth, textY + rowHeight);

      textY += rowHeight;
    });

    textY += 15;

    // Deliverables section
    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Deliverables and medium of reporting", margin, textY);
    textY += 10;

    const disputeText =
      `We shall issue ${proposal.numberOfCopies} copies of the audited financial statements. Financial statements and reports will be provided in the English language. The translation of the financial statements into Arabic, if requested, will be billed separately on the actual translation cost basis.`.trim();
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      disputeText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Data requirements", margin, textY);
    textY += 10;

    const lawText = `Data requirements would be communicated once the contract is awarded to us.`;

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      lawText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Completion time", margin, textY);
    textY += 10;

    const conflictText = `We will start work within 3 working days upon receiving the intimation from the Company
(after completing the accounting and sending us the approved trial balance). We expect to
issue the report within 5 weeks after we start the audit depending upon the availability of
the documents required to complete our assignment. We will issue audit report within 3
working days after the draft audit report is approved and the balance due is settled.`;

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      proposal.completionTime || conflictText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Force majeure", margin, textY);
    textY += 10;

    const professionalText = `Neither party shall be liable for breach of this agreement (other than payment obligations)
caused by circumstances beyond its reasonable control. However, the party affected by
force majeure event, shall inform the other party of its occurrence.`;

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    this.justifyTextWithBold(
      pdf,
      professionalText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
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

    const textLightGreen = "#228533";
    const whiteColor = "#ffffff";
    const tableTitleBackground = "#19C56A";
    const tableRowBackground = "#ACEBB3";

    const contentWidth = pageWidth - margin;

    // Header image setup
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    if (this.proposalType?.toLowerCase() === "liquidation") {
      let currentY = 10;
      const logoUrl = await this.getImageAsDataURLForJPEG(
        "assets/proposal-v2/alya-header-image.png",
      );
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
      const footerText1 =
        "P.O. Box: 19389, Dubai, UAE. Tel: +971 -4- 8769377, Mob: +971 - 52-9750690";
      pdf.text(
        footerText1,
        pageWidth / 2,
        pdf.internal.pageSize.getHeight() - 30,
        { align: "center" },
      );
      const footerText2 =
        "Email: audit@alyaauditors.com Web: www.alyaauditors.com";
      pdf.text(
        footerText2,
        pageWidth / 2,
        pdf.internal.pageSize.getHeight() - 30 + 4,
        { align: "center" },
      );

      return pdf;
    }

    if (this.proposalType?.toLowerCase() === "accounting") {
      const margin = 15;
      const headerY = 20;

      const drawTable = (
        head: string[][],
        body: any[][],
        startY: number,
        headFillColor: [number, number, number],
        halign: "center" | "left" = "center",
      ) => {
        autoTable(pdf, {
          startY,
          head,
          body,
          styles: {
            halign,
            lineColor: [0, 0, 0],
            lineWidth: 0.3,
            cellPadding: 6,
          },
          bodyStyles: { fontSize: 13, textColor: [0, 0, 0] },
          headStyles: {
            fillColor: headFillColor,
            textColor: [255, 255, 255],
            fontSize: 16,
          },
          didDrawCell: (data: any) => {
            if (data.section === "head") {
              pdf.setFont("Poppins-bold", "normal");
            } else {
              pdf.setFont("Poppins Regular font");
            }
          },
          theme: "grid",
          margin: { left: 15, right: 15, bottom: 15 },
        });

        return (pdf as any).lastAutoTable.finalY;
      };
      let afterFirstTableY = headerY + 10;
      if (proposal.workDetails && proposal.workDetails.length > 0) {
        pdf.setFont("Poppins-bold", "normal");
        pdf.setFontSize(16);
        pdf.setTextColor(0, 0, 0);
        pdf.text("Work in Detail", margin, headerY);

        afterFirstTableY =
          drawTable(
            [["Work", "Number of Transactions"]],
            proposal.workDetails?.map((item) => [
              item.work ?? "",
              item.noOfTransactions ?? "",
            ]) || [],
            headerY + 10,
            [24, 65, 119],
          ) + 20;
      }

      pdf.setFont("Poppins-bold");
      pdf.setFontSize(20);
      pdf.setTextColor(0, 0, 0);
      pdf.text(
        "Proposed Budget (Accounting)",
        pageWidth / 2,
        afterFirstTableY,
        {
          align: "center",
        },
      );

      const tableData =
        proposal.items?.map((item) => [
          item.item ?? "",
          Number(item.amount) || 0,
        ]) || [];

      if (!proposal.isMonthly) {
        const totalAmount = tableData.reduce(
          (sum, row) => sum + Number(row[1] || 0),
          0,
        );
        tableData.push(["TOTAL", totalAmount]);
      }

      const amountText = proposal.isUSD ? "Amount (USD)" : "Amount (AED)";
      let finalY = drawTable(
        [["Particulars", amountText]],
        tableData,
        afterFirstTableY + 10,
        [24, 65, 119],
        "left",
      );

      if (proposal.otherItems && proposal.otherItems.length > 0) {
        finalY += 15;
        pdf.setFont("Poppins-bold");
        pdf.setFontSize(20);
        pdf.setTextColor(0, 0, 0);
        pdf.text("Other Fees", pageWidth / 2, finalY, {
          align: "center",
        });

        const otherFeesTableData =
          proposal.otherItems?.map((item) => [
            item.item ?? "",
            Number(item.amount) || 0,
          ]) || [];
        const otherFeesTotalAmount = otherFeesTableData.reduce(
          (sum, row) => sum + Number(row[1] || 0),
          0,
        );
        otherFeesTableData.push(["TOTAL", otherFeesTotalAmount]);

        const otherFeesAmountText = proposal.isUSD
          ? "Amount (USD)"
          : "Amount (AED)";
        finalY = drawTable(
          [["Particulars", otherFeesAmountText]],
          otherFeesTableData,
          finalY + 10,
          [24, 65, 119],
          "left",
        );
      }

      const disclaimerText = proposal.isVatIncluded
        ? "*Fees mentioned above is inclusive of VAT and other charges payable in UAE."
        : "*Fees mentioned above exclude VAT and other charges payable in UAE.";

      pdf.setFont("Poppins-bold");
      pdf.setFontSize(10);
      const lines = pdf.splitTextToSize(disclaimerText, pageWidth - margin * 2);
      const pageHeight = pdf.internal.pageSize.getHeight();
      if (finalY + lines.length * 6 + 5 > pageHeight - margin) {
        pdf.addPage();
        finalY = 40;
      }

      pdf.text(lines, margin, finalY + 10);

      const afterDisclaimerY = finalY + 10 + lines.length * 7 + 8;
      let currentY = afterDisclaimerY;
      const remainingSpace = pageHeight - afterDisclaimerY - 20;

      const paymentText =
        proposal.paymentTerms ??
        `Payment terms will be as follows: 50% of the total fees should be paid at the time of commencement of the work and the balance 50% on delivery of the draft audit report. All out-of-pocket expenses like overseas traveling, Arabic translation charges etc, if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`;

      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      const paymentLines = pdf.splitTextToSize(paymentText, pageWidth - 40);
      const paymentNeeded = paymentLines.length * 7;

      if (remainingSpace > paymentNeeded) {
        // 1. Render Payment Terms
        this.justifyTextWithBold(
          pdf,
          paymentText,
          ["Payment terms will be as follows:"],
          25,
          currentY,
          pageWidth - 40,
          7,
        );
        this.paymentTermsRenderedInBudget = true;

        const afterPaymentY = currentY + paymentNeeded;
        const newRemaining = pageHeight - afterPaymentY - 35;

        // Texts for the two sections
        const governingText = `Exercising of rights and fulfilling obligations under this letter shall be governed by the internal laws of the Emirate of Dubai, U.A.E.`;
        const conflictText = `The Company undertakes not to employ directly or indirectly any of the Alya Nexus Auditing LLC employees under any circumstances during the agreement period or within two years from the date of termination of the services mentioned in the agreement without prior written approval from us.`;

        // Pre-calculate height for both sections
        pdf.setFont("Poppins-bold");
        pdf.setFontSize(14);
        const govLines = pdf.splitTextToSize(governingText, pageWidth - 40);
        const confLines = pdf.splitTextToSize(conflictText, pageWidth - 40);
        const extraNeeded = 25 + (govLines.length + confLines.length) * 7;

        console.log("Remaining space after payment terms:", newRemaining);
        console.log(
          "Extra space needed for governing law and conflict of interest:",
          extraNeeded,
        );
        if (newRemaining > extraNeeded) {
          // 2. Render Governing Law
          let y = afterPaymentY + 10;
          pdf.setFont("Poppins-bold");
          pdf.setFontSize(14);
          pdf.text("Governing law", 25, y);
          y += 10;
          pdf.setFont("Poppins Regular font");
          pdf.setFontSize(12);
          y = this.justifyTextWithBold(
            pdf,
            governingText,
            [],
            25,
            y,
            pageWidth - 40,
            7,
          );
          y += 8;

          // 3. Render Conflict of Interest
          pdf.setFont("Poppins-bold");
          pdf.setFontSize(14);
          pdf.text("Conflict of interest", 25, y);
          y += 10;
          pdf.setFont("Poppins Regular font");
          pdf.setFontSize(12);
          this.justifyTextWithBold(
            pdf,
            conflictText,
            [],
            25,
            y,
            pageWidth - 40,
            7,
          );

          this.governingAndConflictRenderedInBudget = true;
        }
      }
      return pdf;
    }

    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);
    let textY = 40;
    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Period of agreement and termination", margin, textY);
    textY += 10;

    const representationsText =
      `The agreement is valid for 1 year. The agreement may be cancelled at any time by either party after giving sufficient notice, not shorter than 30 days, in writing for valid reasons.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      representationsText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 10;

    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Proposed Budget", margin, textY);

    // Table setup
    const colWidths = [contentWidth * 0.6, contentWidth * 0.4];
    const tableHeaderHeight = 20; // title + header row combined height

    // Prepare table data
    const tableData =
      proposal.items?.map((item) => [
        item.item || "N/A",
        item.amount === 0 || item.amount === "0"
          ? "Free"
          : formatWithCommas(item.amount?.toString()) || "0",
      ]) ?? [];

    const totalAmount =
      proposal.items?.reduce((sum, item) => {
        const value = Number(item.amount) || 0;
        return sum + value;
      }, 0) ?? 0;
    if (!proposal.isMonthly) {
      tableData.push(["Total Fees", formatWithCommas(totalAmount.toString())]);
    }
    let currentY = textY + 10;
    let currentRowIndex = 0;

    const drawTableHeader = (startY: number) => {
      // Outer border for header area
      pdf.setDrawColor(textLightGreen);
      pdf.setLineWidth(0.5);
      pdf.rect(margin, startY, contentWidth, tableHeaderHeight);

      // Table title background
      pdf.setFillColor(tableTitleBackground);
      pdf.setTextColor(255, 255, 255);
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(12);
      pdf.rect(margin, startY, contentWidth, 12, "FD");
      pdf.text("Audit Fees Structure", pageWidth / 2, startY + 8, {
        align: "center",
      });

      // Header row
      let headerY = startY + 12;
      pdf.setFillColor(tableRowBackground);
      pdf.setTextColor(0, 0, 0);
      pdf.setDrawColor(textLightGreen);
      pdf.setLineWidth(0.5);
      pdf.rect(margin, headerY, colWidths[0], 8, "FD");
      pdf.rect(margin + colWidths[0], headerY, colWidths[1], 8, "FD");

      pdf.text("Particulars", margin + colWidths[0] / 2, headerY + 6, {
        align: "center",
      });

      let amountText = proposal.isUSD ? "Amount (USD)" : "Amount (AED)";
      pdf.text(
        amountText,
        margin + colWidths[0] + colWidths[1] / 2,
        headerY + 6,
        {
          align: "center",
        },
      );

      return headerY + 8;
    };
    const cellPadding = 4;
    while (currentRowIndex < tableData.length) {
      if (currentRowIndex === 0) {
        currentY = drawTableHeader(currentY);
      }

      const row = tableData[currentRowIndex];
      const isAlt = currentRowIndex % 2 === 1;
      const bgColor = isAlt ? tableRowBackground : whiteColor;

      const isLastRow =
        !proposal.isMonthly && currentRowIndex === tableData.length - 1;

      // Set font BEFORE measuring so line breaks match what gets drawn
      pdf.setFont(isLastRow ? "TAHOMAB0-bold" : "Tahoma Regular font");
      pdf.setFontSize(11);

      const leftTextLines = pdf.splitTextToSize(
        String(row[0]),
        colWidths[0] - cellPadding * 2,
      );
      const rightTextLines = pdf.splitTextToSize(
        String(row[1]),
        colWidths[1] - cellPadding * 2,
      );

      const rowHeightDynamic =
        Math.max(leftTextLines.length, rightTextLines.length) * 6 + 6;

      // Page break if needed
      if (currentY + rowHeightDynamic > pageHeight - margin) {
        pdf.addPage();
        pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);
        currentY = 40;
        currentY = drawTableHeader(currentY);
        pdf.setFont(isLastRow ? "TAHOMAB0-bold" : "Tahoma Regular font");
        pdf.setFontSize(11);
      }

      // ✅ Draw cells with borders
      pdf.setFillColor(bgColor);
      pdf.setDrawColor(textLightGreen);
      pdf.setLineWidth(0.5);
      pdf.rect(margin, currentY, colWidths[0], rowHeightDynamic, "FD");
      pdf.rect(
        margin + colWidths[0],
        currentY,
        colWidths[1],
        rowHeightDynamic,
        "FD",
      );

      // Fonts
      // if (currentRowIndex === tableData.length - 1) {
      //   pdf.setFont("TAHOMAB0-bold");
      // } else {
      //   pdf.setFont("Tahoma Regular font");
      // }
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(11);

      // Left column text
      // pdf.text(leftTextLines, margin + 4, currentY + 6);

      // Right column text
      // pdf.text(rightTextLines, margin + colWidths[0] + 4, currentY + 6, {
      //   maxWidth: colWidths[1] - 8,
      // });

      pdf.text(leftTextLines, margin + cellPadding, currentY + 6);
      pdf.text(
        rightTextLines,
        margin + colWidths[0] + cellPadding,
        currentY + 6,
      );

      currentY += rowHeightDynamic;
      currentRowIndex++;
    }

    // Disclaimer + Payment Terms
    const disclaimerText = proposal.isVatIncluded
      ? "*Fees mentioned above is inclusive of VAT and other charges payable in UAE."
      : "*Fees mentioned above exclude VAT and other charges payable in UAE.";
    const paymentText = proposal.paymentTerms ?? "";

    pdf.setFontSize(10);
    const disclaimerLines = pdf.splitTextToSize(
      disclaimerText,
      contentWidth - 2 * margin,
    );
    const disclaimerHeight = disclaimerLines.length * 6;

    pdf.setFontSize(12);
    const paymentLines = pdf.splitTextToSize(
      paymentText,
      contentWidth - 2 * margin,
    );
    const paymentTextHeight = paymentLines.length * 6;

    const totalTextHeight = disclaimerHeight + 5 + 12 + 5 + paymentTextHeight;
    const spaceLeft = pageHeight - currentY - margin;

    let nextY = currentY + 5;

    if (totalTextHeight > spaceLeft) {
      pdf.addPage();
      pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);
      nextY = 40;
    }

    // Disclaimer
    pdf.setFontSize(10);
    pdf.text(disclaimerLines, margin, nextY);

    // Payment Terms
    nextY += disclaimerHeight + 5;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.text("Payment terms", margin, nextY);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    nextY = this.justifyTextWithBold(
      pdf,
      paymentText,
      [],
      margin,
      nextY + 10,
      pageWidth - 2 * margin,
    );

    return pdf;
  }

  async generatePaymentTermsPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
    paymentTerms?: string,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    if (
      this.proposalType?.toLowerCase() === "accounting" &&
      this.governingAndConflictRenderedInBudget
    ) {
      return pdf; // ALL THREE sections already on budget page → skip entire page
    }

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

    const leftMargin = 25;
    const rightMargin = 15;
    let currentY = 30;
    let lineSpacing = 7;
    pdf.setTextColor(0, 0, 0);

    pdf.setFont("Poppins Regular font");
    pdf.setFontSize(12);

    // currentY = this.justifyTextWithBold(
    //   pdf,
    //   paymentTerms ??
    //     `Payment terms will be as follows: 50% of the total fees should be paid at the time of commencement of the work and the balance 50% on delivery of the draft audit report. All out-of-pocket expenses like overseas traveling, Arabic translation charges etc, if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`,
    //   ["Payment terms will be as follows:"],
    //   leftMargin,
    //   currentY,
    //   pdf.internal.pageSize.getWidth() - leftMargin - rightMargin,
    //   lineSpacing,
    // );
    // currentY += 10;

    if (
      this.proposalType?.toLowerCase() !== "accounting" ||
      !this.paymentTermsRenderedInBudget
    ) {
      currentY = this.justifyTextWithBold(
        pdf,
        paymentTerms ??
          `Payment terms will be as follows: 50% of the total fees should be paid at the time of commencement of the work and the balance 50% on delivery of the draft audit report. All out-of-pocket expenses like overseas traveling, Arabic translation charges etc, if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`, // your original default text
        ["Payment terms will be as follows:"],
        25,
        currentY,
        pdf.internal.pageSize.getWidth() - 40,
        lineSpacing,
      );
      currentY += 10;
    }

    // pdf.setFont("Poppins-bold");
    // pdf.setFontSize(14);
    // pdf.text("Governing law", leftMargin, currentY);
    // currentY += 10;

    // pdf.setFont("Poppins Regular font");
    // pdf.setFontSize(12);
    // currentY = this.justifyTextWithBold(
    //   pdf,
    //   `Exercising of rights and fulfilling obligations under this letter shall be governed by the internal laws of the Emirate of Dubai, U.A.E.`,
    //   [],
    //   leftMargin,
    //   currentY,
    //   pdf.internal.pageSize.getWidth() - leftMargin - rightMargin,
    //   lineSpacing,
    // );
    // currentY += 10;
    // pdf.setFont("Poppins-bold");
    // pdf.setFontSize(14);
    // pdf.text("Conflict of interest", leftMargin, currentY);
    // currentY += 10;
    // pdf.setFont("Poppins Regular font");
    // pdf.setFontSize(12);
    // currentY = this.justifyTextWithBold(
    //   pdf,
    //   `The Company undertakes not to employ directly or indirectly any of the Alya Nexus Auditing LLC employees under any circumstances during the agreement period or within two years from the date of termination of the services mentioned in the agreement without prior written approval from us.`,
    //   [],
    //   leftMargin,
    //   currentY,
    //   pdf.internal.pageSize.getWidth() - leftMargin - rightMargin,
    //   lineSpacing,
    // );

    // return pdf;

    if (!this.governingAndConflictRenderedInBudget) {
      pdf.setFont("Poppins-bold");
      pdf.setFontSize(14);
      pdf.text("Governing law", 25, currentY);
      currentY += 10;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      currentY = this.justifyTextWithBold(
        pdf,
        `Exercising of rights and fulfilling obligations under this letter shall be governed by the internal laws of the Emirate of Dubai, U.A.E.`,
        [],
        25,
        currentY,
        pageWidth - 40,
        lineSpacing,
      );
      currentY += 10;

      pdf.setFont("Poppins-bold");
      pdf.setFontSize(14);
      pdf.text("Conflict of interest", 25, currentY);
      currentY += 10;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      this.justifyTextWithBold(
        pdf,
        `The Company undertakes not to employ directly or indirectly any of the Alya Nexus Auditing LLC employees under any circumstances during the agreement period or within two years from the date of termination of the services mentioned in the agreement without prior written approval from us.`,
        [],
        25,
        currentY,
        pageWidth - 40,
        lineSpacing,
      );
    }

    return pdf;
  }

  async generateAgreementPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const textLightGreen = "#228533";

    pdf.addPage();

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.saveGraphicsState();
      const watermarkText = "PREVIEW";
      pdf.text(watermarkText, pageWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    if (this.proposalType?.toLowerCase() === "accounting") {
      const agreementSections = [
        {
          heading: "Period of Agreement and Termination",
          text: `The agreement is valid for one year. The agreement may be cancelled at
any time by either party after giving sufficient notice in writing for valid
reasons.`,
        },
        {
          heading: "Conflict of Interest",
          text: `The Company undertakes not to employ directly or indirectly any of the
Alya Nexus Auditing LLC employees under any circumstances during the agreement period
or within two years from the date of termination of the services
mentioned in the agreement without prior written approval from us.`,
        },
        {
          heading: "Dispute Resolution",
          text: `Should a dispute arise between the parties, the parties shall consult and
negotiate with each other and recognizing their mutual interests, attempt
to reach a resolution satisfactory to the parties. If the dispute is not
resolved through negotiation, both parties agree that the matter be
referred to arbitration according to the laws of the U.A.E.`,
        },
        {
          heading: "Confidentiality Clause",
          text: `As part of maintenance of professional code of conduct all the
accounting documents and its contents as well as other information
concerning Company’s or Company’s affiliated company’s business,
marketing, systems, technology and customers, shall be maintained
strictly as confidential and no information shall be communicated to a
third party without the written approval of the client. We undertake to use
such documents and information only for the purpose of performing
obligations under this letter.`,
        },
      ];
      const leftX = 20;
      const rightX = 20;
      let currentY = 40;
      let maxWidth = pageWidth - leftX - rightX;
      agreementSections.forEach((section) => {
        pdf.setFont("Poppins-bold", "normal");
        pdf.setFontSize(14);
        pdf.setTextColor(0, 0, 0);
        pdf.text(section.heading, leftX, currentY);
        currentY += 10;
        let textY = currentY;
        pdf.setFont("Poppins Regular font", "normal");
        pdf.setFontSize(12);
        pdf.setTextColor(0, 0, 0);

        textY = this.justifyTextWithBold(
          pdf,
          section.text,
          [],
          rightX,
          textY,
          maxWidth,
          7,
        );
        currentY = textY + 10;
      });
      return pdf;
    }
    // Header image
    const headerImage = "assets/proposal-v2/top-banner.png";
    const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
    pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);

    let textY = 40;

    // First Heading
    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Factors considered for calculation of fees", margin, textY);
    textY += 10;

    // Paragraph
    const representationsText =
      `It is important for us that you understand the basis upon which our fees are calculated,
the time when fees and disbursements will be invoiced and our expectations for payment.
Unless otherwise agreed in writing, our fees are calculated by us after taking account of
a number of factors, including:`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      representationsText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
    );

    textY += 6;

    // Bullet Points
    const bulletPoints = [
      "Time and labour expended;",
      "The levels of skill, specialized knowledge and responsibility involved;",
      "The importance of matter to you and the results achieved;",
      "The urgency and circumstances in which your matter is carried out;",
      "The complexity of the matter and the difficulty or novelty of the issues involved;",
      "The number and importance of the documents prepared and considered;",
    ];

    const bulletSymbol = "‣";

    bulletPoints.forEach((point) => {
      const bulletText = `${bulletSymbol} ${point}`;
      const lines = pdf.splitTextToSize(bulletText, pageWidth - 2 * margin);
      lines.forEach((line: string, index: number) => {
        pdf.setFontSize(32); // Bigger bullet
        pdf.text("•", margin + 5, textY);
        pdf.setFontSize(12);
        pdf.text(line, margin + 13, textY - 2);
        textY += 8;
      });
    });

    textY += 8;

    // Second Heading
    pdf.setTextColor(textLightGreen);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Agreement of terms", margin, textY);
    textY += 10;

    // Second Paragraph
    const disputeText =
      `We shall be grateful if you could confirm in writing your agreement to the terms of this
letter, either by acknowledging it or by signing and returning the enclosed copy, or let us
know if they are not in accordance with your understanding of our terms of appointment.`.trim();

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    pdf.setTextColor(0, 0, 0);

    textY = this.justifyTextWithBold(
      pdf,
      disputeText,
      [],
      margin,
      textY,
      pageWidth - 2 * margin,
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

    const sealImageUrl = "assets/alya-sign.png";
    const sealImageDataUrl = await this.getImageAsDataURLForJPEG(sealImageUrl);

    if (this.proposalType?.toLowerCase() === "accounting") {
      let currentY = 30;
      const margin = 20;
      const pageWidth = pdf.internal.pageSize.getWidth();

      // ===== Our Vision =====
      pdf.setFont("Poppins-bold");
      pdf.setFontSize(15);
      pdf.text("Agreement of terms", margin, currentY);

      currentY += 15;
      const termsParagraph =
        "We shall be grateful if you could confirm in writing your agreement to the terms of this letter, either by acknowledging it or by signing and returning the enclosed copy, or let us know if they are not in accordance with your understanding of our terms of appointment.";
      const maxWidth = pageWidth - 2 * margin;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      currentY = this.justifyTextWithBold(
        pdf,
        termsParagraph,
        [],
        margin,
        currentY,
        maxWidth,
        9,
      );
      currentY += 10;

      // ===== Closing text =====
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(14);
      pdf.text("Very truly yours,", margin, currentY);
      currentY += 10;
      pdf.setFont("Poppins-bold");
      pdf.text("ALYA Nexus Auditing LLC", margin, currentY);

      currentY += 10;

      try {
        pdf.addImage(sealImageDataUrl, "JPEG", margin + 25, currentY, 50, 44);
      } catch (error) {
        console.error("Failed to load seal image:", error);
      }
      pdf.setFont("Poppins Regular font");
      pdf.text("Bibin Jose", margin, currentY);
      currentY += 10;
      pdf.text("General Manager", margin, currentY);

      currentY += 44;
      pdf.text("To: ", margin, currentY);
      pdf.setFont("Poppins-bold");
      pdf.text("ALYA Nexus Auditing LLC", margin + 10, currentY);

      currentY += 15;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(12);
      const confirmationText =
        "We confirm that the above letter from you correctly sets out the services required from you and we agree to your proposal.";
      currentY = this.justifyTextWithBold(
        pdf,
        confirmationText,
        [],
        margin,
        currentY,
        maxWidth,
        10,
      );

      const lineY = currentY + 5;
      pdf.setFontSize(12);

      const group1 = ".".repeat(60); // left side
      const group2and3 = ".".repeat(30) + "   " + ".".repeat(40); // combined right side

      pdf.text(group1, margin, lineY);
      const group2Width = pdf.getTextWidth(group2and3) + 5;
      pdf.text(group2and3, pageWidth - margin - group2Width - 5, lineY);

      currentY = lineY + 15; // move below the dotted line

      // ===== Footer =====
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(13);
      pdf.setTextColor(0, 0, 0);
      pdf.text("On behalf of", margin, currentY);
      currentY += 10;
      pdf.text("Date", margin, currentY);
      currentY += 8;
      pdf.setFont("Poppins-bold");
      pdf.text(this.company?.name ?? "Company Name", margin, currentY);
      currentY += 8;
      pdf.text("United Arab Emirates", margin, currentY);

      return pdf;
    }

    // Load and add header image
    let fontBold =
      this.proposalType?.toLowerCase() === "auditing"
        ? "TAHOMAB0-bold"
        : "times-bold";
    let fontRegular =
      this.proposalType?.toLowerCase() === "auditing"
        ? "Tahoma Regular font"
        : "times-normal";
    try {
      const headerImage =
        this.proposalType?.toLowerCase() === "auditing"
          ? "assets/proposal-v2/top-banner.png"
          : "assets/proposal-v2/alya-header-image.png";
      const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);

      if (this.proposalType?.toLowerCase() === "auditing") {
        pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);
        pdf.saveGraphicsState();
      } else {
        const logoUrl = await this.getImageAsDataURLForJPEG(
          "assets/proposal-v2/alya-header-image.png",
        );
        const logoWidth = 75;
        const logoHeight = 20;
        const rightMargin = 35;
        const logoX = pageWidth - logoWidth - rightMargin;
        pdf.addImage(logoUrl, "JPEG", logoX, 10, logoWidth, logoHeight);
      }
    } catch (error) {
      console.error("Failed to load header image:", error);
    }

    let nextY = 40;

    // Very truly yours
    nextY += 10;
    pdf.setFont(
      this.proposalType?.toLowerCase() === "auditing" ? fontBold : fontRegular,
    );
    pdf.setFontSize(12);
    pdf.text("Very truly yours,", margin, nextY);

    pdf.setFont(
      this.proposalType?.toLowerCase() === "auditing" ? fontRegular : fontBold,
    );
    pdf.setFontSize(12);
    nextY += 5;
    pdf.text("Alya Nexus Auditing LLC", margin, nextY);

    // Load and add seal/signature image
    if (this.proposalType?.toLowerCase() === "auditing") {
      try {
        pdf.addImage(sealImageDataUrl, "JPEG", margin + 20, nextY + 5, 50, 44);
      } catch (error) {
        console.error("Failed to load seal image:", error);
      }
    } else {
      try {
        pdf.addImage(sealImageDataUrl, "JPEG", margin + 15, nextY + 5, 50, 44);
        nextY += 15;
      } catch (error) {
        console.error("Failed to load seal image:", error);
      }
    }

    // Name and Title
    pdf.setFont(fontRegular);
    pdf.setFontSize(12);
    pdf.text("Bibin Jose", margin, nextY + 15);
    pdf.text("General Manager", margin, nextY + 20);
    // Confirmation Paragraph
    nextY += 50;
    if (
      this.proposalType?.toLowerCase() === "liquidation" ||
      this.proposalType?.toLowerCase() === "business setup mainland"
    ) {
      pdf.line(margin, nextY - 10, pageWidth - margin, nextY - 10);
    }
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
    pdf.text(
      this.proposalType?.toLocaleLowerCase() === "accounting"
        ? "On behalf"
        : "On behalf of",
      margin,
      nextY + 20,
    );

    pdf.text("..............", pageWidth - margin - 40, nextY + 10);
    pdf.text("Date", pageWidth - margin - 40, nextY + 15);

    nextY += 25;
    pdf.setFont(fontBold);
    pdf.setFontSize(12);
    pdf.text(this.company?.name ?? "Company Name", margin, nextY);
    nextY += 5;
    if (this.proposalType?.toLowerCase() === "accounting") {
      pdf.text("United Arab Emirates", margin, nextY);
    }

    if (
      this.proposalType?.toLowerCase() === "liquidation" ||
      this.proposalType?.toLowerCase() === "business setup mainland"
    ) {
      pdf.setFont(fontRegular);
      pdf.setTextColor(100, 100, 100);
      pdf.setFontSize(10);
      const footerText1 =
        "P.O. Box: 19389, Dubai, UAE. Tel: +971 -4- 8769377, Mob: +971 - 52-9750690";
      pdf.text(
        footerText1,
        pageWidth / 2,
        pdf.internal.pageSize.getHeight() - 30,
        { align: "center" },
      );
      const footerText2 =
        "Email: audit@alyaauditors.com Web: www.alyaauditors.com";
      pdf.text(
        footerText2,
        pageWidth / 2,
        pdf.internal.pageSize.getHeight() - 30 + 4,
        { align: "center" },
      );
    }

    return pdf;
  }

  async generateInquiryPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const navyBlue = "#223153";
    const textLightGreen = "#228533";

    pdf.addPage(); // New page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    if (this.proposalType === "Accounting") {
      pdf.setFillColor(243, 243, 245);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");

      pdf.setFillColor(118, 159, 213);
      pdf.circle(pageWidth, 0, 60, "F");

      let currentY = 25;
      const margin = 20;
      const lineStartX = margin;
      const lineEndX = margin + 30;
      const lineY = currentY;

      pdf.setDrawColor(0);
      pdf.setLineWidth(0.4);
      pdf.line(lineStartX, lineY, lineEndX, lineY);
      currentY += 40;
      pdf.setFont("Poppins Regular font");
      pdf.setFontSize(60);
      pdf.text("How to", margin, currentY);
      currentY += 20;
      pdf.setFont("Poppins-bold");
      pdf.text("Contact Us", margin, currentY);

      const whiteCircleRadiusPDF = 45;
      const radius = 55;
      const whiteCircleCenterXPDF = pageWidth / 2.3;
      const whiteCircleCenterYPDF = pageHeight / 2;
      const circularBase64 = await this.createCircularClippedImage(
        "assets/proposal-v2/contact-acct.jpg",
        radius,
        0,
      );
      const totalDiameterPDF = radius * 2;
      const safeCenterY = Math.max(
        whiteCircleCenterYPDF,
        whiteCircleRadiusPDF + 10,
      );
      const finalCenterY = Math.min(
        safeCenterY,
        pageHeight - whiteCircleRadiusPDF - 10,
      );

      pdf.addImage(
        circularBase64,
        "JPEG",
        whiteCircleCenterXPDF - totalDiameterPDF / 2.5,
        finalCenterY - totalDiameterPDF / 2.5,
        totalDiameterPDF,
        totalDiameterPDF,
      );

      currentY += 30;
      pdf.setFillColor(38, 105, 194);
      pdf.circle(margin + 8, currentY, 7, "F");

      currentY += 30;
      const circleX = pageWidth / 2 + 55;
      const circleY = currentY - 18;
      const phoneImg = "assets/proposal-v2/phone-call.png";
      pdf.addImage(phoneImg, "PNG", circleX - 20, circleY - 20, 43, 43);

      currentY = pageHeight - 60;
      const leftX = margin;
      const dividerX = pageWidth / 2 + 5;
      const rightX = dividerX + 17;

      pdf.setFontSize(12);
      pdf.setFont("Poppins Regular font");
      const leftText = `If you are interested in working with us, you can connect with us via these contact details :`;
      const maxWidth = dividerX - margin - 20;

      let textY = this.justifyTextWithBold(
        pdf,
        leftText,
        [],
        leftX,
        currentY,
        maxWidth,
        7,
      );
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.2);
      pdf.line(dividerX, currentY - 5, dividerX, currentY + 35);
      const rightText = `Address Silver Tower\n\n1802, Business Bay, Dubai\n\nPh : 04 876 9377`;
      pdf.text(rightText, rightX, currentY, { align: "left" });
      return pdf;
    }

    try {
      const headerImage = "assets/proposal-v2/top-banner.png";
      const headerImageUrl = await this.getImageAsDataURLForJPEG(headerImage);
      pdf.addImage(headerImageUrl, "JPEG", 0, 8, pageWidth - 25, 15);
    } catch (error) {
      console.error("Failed to load header image:", error);
    }

    let nextY = 40;

    // **Cover Image Below Box**
    const coverImageUrl = "assets/proposal-v2/back-cover.png"; // Replace with actual image path
    const coverImageDataUrl =
      await this.getImageAsDataURLForJPEG(coverImageUrl);
    pdf.addImage(coverImageDataUrl, "JPEG", 0, nextY, pageWidth - 25, 120);

    nextY += 120; // Move down after the cover image

    // **Header - Large Navy Blue Box**
    pdf.setFillColor(navyBlue);
    pdf.rect(15, nextY, pageWidth - 40, 85, "F"); // Full width, height 100

    pdf.setFillColor(textLightGreen);
    pdf.rect(pageWidth - 25, nextY, 25, 60, "F");

    nextY += 20;
    // **Header Text Inside Box**
    pdf.setTextColor("#FFFFFF");
    pdf.setFont("TAHOMAB0-bold");

    pdf.setFontSize(26);
    pdf.text("For inquiries, contact us", 16, nextY);
    nextY += 20;
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(20);
    pdf.text("www.alyaauditors.com", 16, nextY);
    nextY += 15;
    pdf.text("audit@alyaauditors.com", 16, nextY);
    nextY += 15;
    pdf.text("Ph : 04 876 9377", 16, nextY);
    pdf.text("Mob : +971 52 9750690", 16, nextY + 10);

    return pdf;
  }

  getImageAsDataURL(imageSource: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = imageSource;

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          reject("Unable to get canvas context.");
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;

        context.drawImage(img, 0, 0);
        const dataURL = canvas.toDataURL("image/png");
        resolve(dataURL);
      };

      img.onerror = (error) => {
        reject("Error loading image: " + error);
      };
    });
  }

  getImageAsDataURLForJPEG(imageSource: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = imageSource;

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          reject("Unable to get canvas context.");
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;

        context.drawImage(img, 0, 0);
        const dataURL = canvas.toDataURL("image/jpeg", 0.7);
        resolve(dataURL);
      };

      img.onerror = (error) => {
        reject("Error loading image: " + error);
      };
    });
  }

  createCircularClippedImage(
    imageUrl: string,
    radius: number,
    padding: number,
    borderColor: string = "#FFFFFF",
  ): Promise<string> {
    return new Promise(async (resolve, reject) => {
      try {
        const imgBase64 = await this.getImageAsDataURL(imageUrl);
        const img = new Image();
        img.src = imgBase64;

        img.onload = () => {
          const scaleFactor = 4;
          const scaledRadius = radius * scaleFactor;
          const scaledPadding = padding * scaleFactor;
          const totalRadius = scaledRadius + scaledPadding;

          const canvas = document.createElement("canvas");
          canvas.width = totalRadius * 2;
          canvas.height = totalRadius * 2;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject("Unable to get canvas context.");
          ctx.fillStyle = borderColor;
          ctx.beginPath();
          ctx.arc(totalRadius, totalRadius, totalRadius, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.arc(totalRadius, totalRadius, scaledRadius, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          const imageAspectRatio = img.width / img.height;
          const clipAreaDiameter = scaledRadius * 2;
          let drawWidth, drawHeight;

          if (imageAspectRatio > 1) {
            drawHeight = clipAreaDiameter;
            drawWidth = clipAreaDiameter * imageAspectRatio;
          } else {
            drawWidth = clipAreaDiameter;
            drawHeight = clipAreaDiameter / imageAspectRatio;
          }

          const x = totalRadius - drawWidth / 2;
          const y = totalRadius - drawHeight / 2;
          if (ctx.imageSmoothingEnabled !== undefined) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
          }

          ctx.drawImage(img, x, y, drawWidth, drawHeight);
          const circularBase64 = canvas.toDataURL("image/png");
          resolve(circularBase64);
        };

        img.onerror = (err) => reject("Error creating circular image: " + err);
      } catch (err) {
        reject(err);
      }
    });
  }

  // justifyText(
  //   pdf: jsPDF,
  //   text: string,
  //   x: number,
  //   y: number,
  //   maxWidth: number,
  //   lineHeight = 6
  // ): number {
  //   const lines: string[] = pdf.splitTextToSize(text, maxWidth);

  //   lines.forEach((line: string, index: number) => {
  //     const words: string[] = line.split(" ");

  //     if (words.length === 1 || index === lines.length - 1) {
  //       // Single-word line or last line: left-align
  //       pdf.text(line, x, y);
  //     } else {
  //       // Calculate total width of words (excluding spaces)
  //       const wordsWidth = words.reduce(
  //         (acc: number, word: string) =>
  //           acc +
  //           (pdf.getStringUnitWidth(word) * pdf.getFontSize()) /
  //           pdf.internal.scaleFactor,
  //         0
  //       );

  //       // Calculate extra space between words
  //       const extraSpace = (maxWidth - wordsWidth) / (words.length - 1);

  //       // Draw justified line
  //       let cursorX = x;
  //       words.forEach((word: string) => {
  //         pdf.text(word, cursorX, y);
  //         cursorX +=
  //           (pdf.getStringUnitWidth(word) * pdf.getFontSize()) /
  //           pdf.internal.scaleFactor +
  //           extraSpace;
  //       });
  //     }

  //     y += lineHeight; // Move to the next line
  //   });

  //   return y;
  // }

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

    const logoUrl = await this.getImageAsDataURLForJPEG(
      "assets/proposal-v2/alya-header-image.png",
    );
    const sealUrl = await this.getImageAsDataURLForJPEG("assets/alya-sign.png");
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
    pdf.setTextColor(13, 74, 155);
    pdf.text("QUOTATION – QUARTERLY VAT RETURN FILING", margin, currentY);
    currentY += 10;

    labelValue("Quotation Reference:", `${proposal.proposalNumber ?? ""}`);
    labelValue("Date:", dateStr);
    currentY += 3;

    // ---------- 1. About ----------
    heading("1. About Alya Nexus Auditing LLC");
    para(
      "Alya Nexus Auditing LLC is a professional auditing and accounting firm headquartered in Business Bay, Dubai. We provide accounting, taxation and financial compliance services to businesses across the UAE.",
    );
    para(
      "With an experienced team and a technology-driven approach, we help businesses maintain accurate financial records, meet their tax obligations and make informed financial decisions.",
      [],
      6,
    );

    // ---------- 2. Scope ----------
    heading("2. Scope of Services");
    para(
      "Alya Nexus Auditing LLC shall provide the following services for quarterly VAT return preparation and filing:",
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
    heading("5. Alya Nexus Auditing LLC's Responsibilities");
    para("Alya Nexus Auditing LLC shall:", [], 2);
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
    pdf.text("Alya Nexus Auditing LLC", margin, currentY);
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
    pdf.text("Bibin Jose", margin, currentY);
    currentY += 5;
    pdf.text("General Manager", margin, currentY);
    currentY += 14;

    setBold();
    pdf.text("To:", margin, currentY);
    pdf.text("Alya Nexus Auditing LLC", margin + 10, currentY);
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

    const logoUrl = await this.getImageAsDataURLForJPEG(
      "assets/proposal-v2/alya-header-image.png",
    );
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

    pdf.setTextColor(13, 74, 155);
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

    const introText = `Thank you for considering Alya Nexus Auditing LLC for your business setup requirements. Please find below the detailed quotation for the proposed establishment of your ${this.company?.name ?? "business"} in ${mainlandLabel}. The service items and amounts below are based on the quotation shared with us by the external documents service provider, with Alya Nexus Auditing LLC's professional service charge added separately.`;
    currentY = this.justifyTextWithBold(
      pdf,
      introText,
      ["Alya Nexus Auditing LLC"],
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
      `Alya Nexus Auditing LLC will coordinate and follow up on the business setup requirements reflected in the quotation, including trade name procedures, initial enquiry and approval, MOA drafting, Dubai Municipality application, final submission, licensing coordination, partner visa processing, immigration card application, labour file opening, bank account opening assistance, and document clearing/service coordination.`,
    );

    section(
      "NEXT STEPS",
      `Upon acceptance of this proposal, Alya Nexus Auditing LLC will proceed with the required coordination and guide you through the documentation, applications and follow-up required for the business setup.`,
    );

    section(
      "AGREEMENT OF TERMS",
      `We shall be grateful if you could confirm in writing your agreement to the terms of this letter, either by acknowledging it or by signing and returning the enclosed copy, or let us know if they are not in accordance with your understanding of our terms of appointment.`,
    );

    // --- Signature block: continues on the same page if it fits, ---
    // --- otherwise rolls onto a new page with the header redrawn. ---

    const sealImageUrl = await this.getImageAsDataURLForJPEG(
      "assets/alya-sign.png",
    );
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
    pdf.text("Alya Nexus Auditing LLC", margin, currentY);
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
    pdf.text("Bibin Jose", margin, currentY);
    currentY += 5;
    pdf.text("General Manager", margin, currentY);
    currentY += 15;

    pdf.setFont("times-bold", "normal");
    pdf.text("To:", margin, currentY);
    pdf.text("Alya Nexus Auditing LLC", margin + 12, currentY);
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
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(10);
    pdf.text(
      "P.O. Box: 41102, Dubai, UAE. Tel: +971 -4- 8769377, Mob: +971 -52- 9750690",
      pageWidth / 2,
      pageHeight - 30,
      { align: "center" },
    );
    pdf.text(
      "Email: audit@alyaauditors.com Web: www.alyaauditors.com",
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
