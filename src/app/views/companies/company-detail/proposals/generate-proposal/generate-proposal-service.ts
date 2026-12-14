import { Injectable } from "@angular/core";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { callAddTahomaFont } from "../../../../../common/fonts/tahoma";
import { callAddTahomaBoldFont } from "../../../../../common/fonts/tahoma-bold-";
import { formatWithCommas } from "../../../../../common/number.format";
import { Proposal } from "../../../../../model/proposal";
import { Company } from "../../../../../model/company";
import { Lead } from "../../../../../model/lead";

@Injectable({
  providedIn: "root",
})
export class GenerateProposalService {
  company?: Company | Lead;
  constructor() {}

  async generateBusinessProposalPDF(
    proposal: Proposal,
    isPreview: Boolean = false,
    company?: Company | Lead,
  ): Promise<jsPDF> {
    this.company = company;
    const pdf = new jsPDF({ compress: true });

    jsPDF.API.events.push(["addFonts", callAddTahomaFont]);
    jsPDF.API.events.push(["addFonts", callAddTahomaBoldFont]);

    pdf.setFont("Tahoma Regular font");

    await this.generateCoverPage(
      pdf,
      this.company?.name ?? "",
      proposal,
      isPreview,
    );
    await this.generateTableOfContents(pdf, isPreview);
    await this.generateAboutPage(pdf, isPreview);
    await this.generateMissionVisionPage(pdf, isPreview);
    await this.generateUspPage(pdf, isPreview);
    await this.generateUnderstandingPage(pdf, proposal, isPreview);
    await this.generateResponsibilitiesPage(pdf, isPreview);
    await this.generateResponsibilitiesAdditionalPage(pdf, proposal, isPreview);
    await this.generateProposedTimelinePage(pdf, proposal, isPreview);
    await this.generateProposedBudgetPage(pdf, proposal, isPreview);
    await this.generateAgreementPage(pdf, isPreview);
    await this.generateInquiryPage(pdf, isPreview);

    return pdf;
  }

  async generateCoverPage(
    pdf: jsPDF,
    companyName: string,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const leftCoverUrl = "assets/proposal/cover-left.jpg";
    const leftCoverDataUrl = await this.getImageAsDataURLForJPEG(leftCoverUrl);

    const leftImageWidth = pageWidth / 3;
    const leftImageHeight = pageHeight - 20 - 70;

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    pdf.addImage(
      leftCoverDataUrl,
      "JPEG",
      0,
      20,
      leftImageWidth,
      leftImageHeight,
    );

    // Bottom Image
    const bottomCoverUrl = "assets/proposal/cover-bottom.jpg";
    const bottomCoverDataUrl =
      await this.getImageAsDataURLForJPEG(bottomCoverUrl);
    const bottomImageHeight = 70;
    const bottomImageY = pageHeight - bottomImageHeight;
    pdf.addImage(
      bottomCoverDataUrl,
      "JPEG",
      0,
      bottomImageY,
      pageWidth,
      bottomImageHeight,
    );

    // Colors
    const navyBlue = "#223153";
    const darkGray = "#5C5C5C";
    const lightGray = "#B1B1B1";

    // Title and Date
    const marginLeft = 80;
    let textYPosition = 30;

    pdf.setFontSize(12);
    pdf.setTextColor(darkGray);

    const proposalDate: Date | null = proposal.proposalDate || new Date();
    const formattedProposalDate = formatProposalDate(proposalDate);

    pdf.text(formattedProposalDate, marginLeft, textYPosition);

    textYPosition += 20;

    pdf.setFontSize(42);
    pdf.setTextColor(navyBlue);

    pdf.setFont("TAHOMAB0-bold");
    pdf.text("Business\nProposal", marginLeft, textYPosition);
    pdf.setFont("Tahoma Regular font");

    textYPosition += 40;

    pdf.setFontSize(25);
    pdf.setTextColor(darkGray);
    pdf.text(
      `"Absolute Accurate & Authentic\nFinancial Service Partner"`,
      marginLeft,
      textYPosition,
    );

    // Logo
    const logoUrl = "assets/logo.png";
    const logoDataUrl = await this.getImageAsDataURL(logoUrl);
    textYPosition += 80;
    pdf.addImage(
      logoDataUrl,
      "PNG",
      marginLeft,
      textYPosition,
      pageWidth * 0.6 - 20,
      30,
    );

    // Prepared For
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(16);
    pdf.setTextColor(lightGray);
    pdf.text("PREPARED FOR", 20, pageHeight - 50);

    // Render Company Name
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(18);
    pdf.setTextColor(lightGray);
    const companyText = pdf.splitTextToSize(companyName, 150);

    pdf.text(companyText, 20, pageHeight - 40);

    // Dynamically calculate the Y-position for proposal number
    const companyTextHeight = companyText.length * 8; // Approximate line height (adjust if needed)
    const refTextYPosition = pageHeight - 40 + companyTextHeight;

    // Render Proposal Number Below Company Name
    pdf.text(
      pdf.splitTextToSize(`Ref: ${proposal.proposalNumber}`, 110),
      20,
      refTextYPosition,
    );

    return pdf;
  }

  private async generateTableOfContents(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<void> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const navyBlue = "#223153";
    const white = "#FFFFFF";

    const boxX = 0;
    const boxY = 20;
    const boxWidth = pageWidth / 2;
    const boxHeight = boxWidth;
    pdf.addPage(); // Move to the next page

    // Draw Navy Blue Box
    pdf.setFillColor(navyBlue);
    pdf.rect(boxX, boxY, boxWidth, boxHeight, "F");

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // Add Title Inside Box

    pdf.setFontSize(36);
    pdf.setTextColor(white);
    pdf.setFont("TAHOMAB0-bold");
    pdf.text("Table of\nContents", boxX + 10, boxY + boxHeight / 2);

    pdf.setFont("Tahoma Regular font");
    // Table of Contents
    const contents = [
      ["03", "Company Summary", "07", "Roles and Responsibilities"],
      ["04", "Mission and Vision", "09", "Proposed Timeline"],
      ["05", "Our USP", "10", "Proposed Budget"],
      ["06", "Scope", "11", "Signature Page"],
    ];

    const startX = 20;
    const startY = boxY + boxHeight + 30;
    const rowHeight = 20;
    const pageNumWidth = 20;
    const titleWidth = (pageWidth - pageNumWidth * 2) / 2 - 30;

    pdf.setFontSize(14);
    pdf.setTextColor(navyBlue);

    contents.forEach((row, rowIndex) => {
      row.forEach((col, colIndex) => {
        let adjustedX = startX;
        if (colIndex === 1) adjustedX += pageNumWidth;
        else if (colIndex === 2) adjustedX += pageNumWidth + titleWidth;
        else if (colIndex === 3) adjustedX += pageNumWidth * 2 + titleWidth;
        pdf.text(col, adjustedX, startY + rowIndex * rowHeight);
      });
    });
  }

  private async generateAboutPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<void> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const stripWidth = 30;
    const imageHeight = 80;
    pdf.addPage(); // Move to the next page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);
    pdf.setFont("TAHOMAB0-bold");

    pdf.setFontSize(22);
    pdf.text("Alya Nexus Auditing LLC", margin, margin + 25);

    pdf.setFont("Tahoma Regular font");
    const coverAboutImage = "assets/proposal/cover-about.jpg";
    const coverAboutDataUrl =
      await this.getImageAsDataURLForJPEG(coverAboutImage);
    pdf.addImage(
      coverAboutDataUrl,
      "JPEG",
      0,
      margin + 40,
      pageWidth,
      imageHeight,
    );

    pdf.setFillColor(230, 230, 230);
    pdf.rect(
      0,
      margin + 40 + imageHeight,
      stripWidth,
      pageHeight - (margin + 30 + imageHeight),
      "F",
    );

    const textY = margin + 30 + imageHeight + 20;
    const paragraph1 =
      "Alya Nexus Auditing LLC is a dynamic & innovative Chartered Accounting firm in the UAE. " +
      "With head office in Business Bay, Dubai we have branches all over UAE and in India. " +
      "Our network of national offices provides clients with value-added services focused on improvement and growth within specialist sectors.";

    const paragraph2 =
      "Alya Nexus Auditing's diversity of skills, resources and experience leveraged across a wide range engagement situation.";

    const paragraph3 =
      "The innovative client focus has enabled Alya to grow into the forward-thinking specialist firm it is today.";

    pdf.setFontSize(12);
    pdf.text(paragraph1, margin + 15, textY, {
      maxWidth: pageWidth - 2 * margin,
    });
    pdf.text(paragraph2, margin + 15, textY + 25, {
      maxWidth: pageWidth - 2 * margin,
    });
    pdf.text(paragraph3, margin + 15, textY + 45, {
      maxWidth: pageWidth - 2 * margin,
    });

    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 3",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10);
  }

  async generateMissionVisionPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    // const imageHeight = (pageHeight - 100) / 2; // Splitting evenly
    const smallImageSize = 60; // 80x80px for small images
    pdf.addPage(); // Move to the next page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // **Title - BUSINESS PROPOSAL**

    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(22);
    pdf.text("Mission and Vision", margin, margin + 30);

    // **First Image Section - Mission**
    const missionSmallImageUrl = "assets/proposal/mission.jpg"; // Small icon

    const missionSmallImage =
      await this.getImageAsDataURLForJPEG(missionSmallImageUrl);
    pdf.addImage(
      missionSmallImage,
      "JPEG",
      margin,
      margin + 50,
      smallImageSize,
      smallImageSize + 20,
    );

    // **Light Gray Background**
    pdf.setFillColor(230, 230, 230); // Light gray
    pdf.rect(
      margin + smallImageSize,
      margin + 50,
      pageWidth - margin * 2 - smallImageSize,
      smallImageSize + 20,
      "F",
    );

    // **Mission Text (inside Light Gray Background)**
    const textXRight = smallImageSize + margin + 10;
    let textY = margin + 70;

    pdf.setFontSize(22);
    pdf.text("Mission", textXRight, textY);
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    textY += 10;
    const missionText = `To provide businesses, entrepreneurs and individuals with the highest quality accounting planning and business advisory services delivered in a timely, efficient and innovative manner by a professional team that clearly enjoys working together to exceed their clients' needs.`;
    pdf.text(missionText, textXRight, textY, {
      maxWidth: pageWidth - margin * 2 - smallImageSize - 20,
      align: "left",
    });

    // **Second Image Section - Vision**
    const visionSmallImageUrl = "assets/proposal/vision.jpg";

    const visionSmallImage =
      await this.getImageAsDataURLForJPEG(visionSmallImageUrl);
    pdf.addImage(
      visionSmallImage,
      "JPEG",
      pageWidth - margin - smallImageSize,
      margin + 40 + smallImageSize + 20,
      smallImageSize,
      smallImageSize + 20,
    );

    // **Navy Blue Background**
    const navyBlue = "#223153";
    pdf.setFillColor(navyBlue); // Navy Blue
    pdf.rect(
      margin,
      margin + 40 + smallImageSize + 20,
      pageWidth - margin * 2 - smallImageSize,
      smallImageSize + 20,
      "F",
    );

    // **Vision Text (inside Navy Blue Background)**
    textY = margin + 50 + smallImageSize + 30;
    pdf.setFont("TAHOMAB0-bold");

    pdf.setTextColor(255, 255, 255); // White text
    pdf.setFontSize(22);
    pdf.text("Vision", margin + 10, textY);
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    textY += 10;
    const visionText = `To persist as the best and most highly respected professional accounting and audit firm in the UAE providing utmost satisfaction where clients come for the peace of mind that their interests are being cared for by a team that enjoys working with them.`;

    pdf.text(visionText, margin + 10, textY, {
      maxWidth: pageWidth - margin * 2 - smallImageSize - 20,
      align: "left",
    });

    // **Footer - Alya Auditors | Page 4**

    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 4",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10); // Small logo at the bottom

    return pdf;
  }

  async generateUspPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin;
    const leftSectionWidth = contentWidth * 0.4;
    const rightSectionWidth = contentWidth * 0.6;
    const smallImageSize = { width: 55, height: 80 };
    const navyBlue = "#223153";

    pdf.addPage();

    pdf.setTextColor(navyBlue);
    // **Title - BUSINESS PROPOSAL**

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin + 10);

    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(18);
    pdf.text("What Makes Us Different", margin, margin + 30);

    // **OUR USP - Centered Title**

    pdf.setFontSize(16);
    pdf.text("OUR USP", pageWidth / 2, margin + 40, { align: "center" });

    // **Full-width USP Image**
    const uspImageUrl = "assets/proposal/cover-usp.jpg";
    const uspImage = await this.getImageAsDataURLForJPEG(uspImageUrl);
    const uspImageHeight = 65;
    pdf.addImage(
      uspImage,
      "JPEG",
      0,
      margin + 50,
      contentWidth,
      uspImageHeight,
    );

    pdf.setFont("Tahoma Regular font");

    const leftSectionY = margin + 50 + uspImageHeight + 10;
    const leftSectionHeight = 120; // Approximate height to match right text
    const leftImageX = margin + 10;

    // **Right Section (for Text)**
    const rightTextX = 20 + leftSectionWidth; // Right section starts after left section
    let textY = leftSectionY;

    // **Left Small Image (Vertically Centered)**
    const leftImageUrl = "assets/proposal/usp-small.jpg";
    const leftImage = await this.getImageAsDataURLForJPEG(leftImageUrl);
    const leftImageY =
      leftSectionY + (leftSectionHeight - smallImageSize.height) / 2; // Center vertically

    pdf.addImage(
      leftImage,
      "JPEG",
      leftImageX,
      leftImageY,
      smallImageSize.width,
      smallImageSize.height,
    );

    // **USP Paragraph (Right Section)**

    pdf.setFontSize(12);
    const uspText = `Notably, we are the only auditing firm in the UAE incorporating ‘Six Sigma’ lean management techniques in the services that we are offering to our clients. Our Auditing, Accounting, VAT/TAX Consulting, ESR Filing, and Business Setup for companies in the UAE are at par with global standards.`;
    pdf.text(uspText, rightTextX, textY, {
      maxWidth: rightSectionWidth - 30,
      align: "left",
    });

    // **Major Services List (Right Section)**
    textY += 40;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(14);
    pdf.text("Other Major Services", rightTextX, textY);

    pdf.setFont("Tahoma Regular font");
    // **Bullet Points**

    pdf.setFontSize(12);
    const services = [
      "Business Setup",
      "Auditing Services",
      "Accounting & Bookkeeping Services",
      "VAT Registration & Consulting Services",
      "ESR Services",
      "Business Valuation Services",
      "Due-diligence Services",
      "Business Liquidation Services",
      "Corporate Tax Services",
    ];

    textY += 10;
    services.forEach((service) => {
      pdf.text(`• ${service}`, rightTextX, textY, {
        maxWidth: rightSectionWidth - 30,
        align: "left",
      });
      textY += 8;
    });

    // **Footer - Alya Auditors | Page 5**

    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 5",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10); // Small logo at the bottom

    return pdf;
  }

  async generateUnderstandingPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const sectionHeight = 40; // Approximate height for sections
    const iconSize = { width: 12, height: 12 };
    const textMargin = margin + iconSize.width + 10;

    pdf.addPage(); // Move to the next page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // **Title - BUSINESS PROPOSAL**

    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    // **Main Title - Our understanding of your requirements**
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(18);
    pdf.text("Our understanding of your requirements", margin, margin + 10);

    pdf.setFont("Tahoma Regular font");

    pdf.setFontSize(14);
    pdf.text(
      "Here are some details about how we will be serving you",
      margin,
      margin + 18,
    );

    let sectionY = margin + 20; // Start position for sections

    // **Section Data**
    const sections = [
      {
        title: "Objective",
        text: `${proposal.objective}`,
        icon: "assets/proposal/sow-objective-icon.png",
        backgroundColor: [221, 221, 221],
      },
      {
        title: "Scope",
        text: `${proposal.scope}`,
        icon: "assets/proposal/sow-scope-icon.png",
        backgroundColor: [236, 236, 236],
      },
      {
        title: "Approach",
        text: `• Initiation & Data Requirement\n• Audit Methodology\n• Assumptions\n• Results & Reporting`,
        icon: "assets/proposal/sow-aproach-icon.png",
        backgroundColor: [221, 221, 221],
      },
      {
        title: "Final Deliverables",
        text: `${proposal.deliverables}`,
        icon: "assets/proposal/sow-deliverables-icon.png",
        backgroundColor: [236, 236, 236],
      },
    ];

    // **Draw Sections**
    for (const section of sections) {
      // **Background Color**
      const [r, g, b] = section.backgroundColor;
      pdf.setFillColor(r, g, b);

      pdf.rect(margin, sectionY, contentWidth, sectionHeight, "F");

      // **Icon**
      const iconData = await this.getImageAsDataURL(section.icon);

      if (section.title === "Objective") {
        pdf.addImage(
          iconData,
          "PNG",
          margin + 5,
          sectionY + 10,
          iconSize.width + 4,
          iconSize.height + 4,
        );
        pdf.setFont("TAHOMAB0-bold");
        pdf.setFontSize(12);
        pdf.text(section.title, textMargin + 4, sectionY + 10, {
          align: "left",
        });

        pdf.setFont("Tahoma Regular font");

        pdf.setFontSize(12);
        pdf.text(section.text, textMargin + 4, sectionY + 20, {
          maxWidth: contentWidth - textMargin + 4,
          align: "left",
        });
      } else {
        pdf.addImage(
          iconData,
          "PNG",
          margin + 7,
          sectionY + 10,
          iconSize.width,
          iconSize.height,
        );
        pdf.setFont("TAHOMAB0-bold");
        pdf.setFontSize(12);
        pdf.text(section.title, textMargin + 4, sectionY + 10, {
          align: "left",
        });

        pdf.setFont("Tahoma Regular font");

        pdf.setFontSize(12);
        pdf.text(section.text, textMargin + 4, sectionY + 20, {
          maxWidth: contentWidth - textMargin + 4,
          align: "left",
        });
      }

      sectionY += sectionHeight;
    }

    // **Final Paragraph - Roles and Responsibilities**
    // sectionY += 8;

    // **Footer - Alya Auditors | Page 6**

    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 6",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10); // Small logo at the bottom

    return pdf;
  }

  async generateResponsibilitiesPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const navyBlue = "#223153";

    pdf.addPage(); // Add new page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // **Title - BUSINESS PROPOSAL**
    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    // **Section Title - Roles and Responsibilities of the Company**
    let sectionY = margin + 10;
    pdf.setTextColor(navyBlue);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(14);
    pdf.text("Roles and Responsibilities of the Company", margin, sectionY);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);

    const rolesText = `The management is responsible for maintaining proper accounting records, an appropriate internal control system, and for preparing financial statements in accordance with International Financial Reporting Standards, which fairly present the financial position of the Company and its results and cash flows and in compliance with U.A.E. legislation. The management shall also provide English translation of all accounting records and documents maintained in other languages. The company shall provide all the invoices, bills, and other details that have to be entered into the accounting software.`;

    sectionY = this.justifyText(
      pdf,
      rolesText,
      margin,
      sectionY + 6,
      contentWidth,
    );

    // **Section Title - Our Responsibilities**
    pdf.setTextColor(navyBlue);
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(14);
    pdf.text("Our Responsibilities", margin, sectionY + 6);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    sectionY += 16; // Adjust space below title

    const responsibilitiesText = `We have the responsibility to report to the management of the Company whether in our opinion the financial statements present fairly the financial position of the Company and its results and cash flows and whether they are properly prepared in accordance with U.A.E. legislation. In addition, there are certain other matters, which according to the circumstances, may need to be dealt with in our report. For example, we have a professional responsibility to report if the financial statements do not comply in any material respect with International Accounting Standards/International Financial Reporting Standards, unless in our opinion the non-compliance is justified in the circumstances. We will issue the report in compliance with the International Financial Reporting Standards. We will prepare the audit report as per the information and documents provided by the company officials and therefore we are not responsible for the omissions and errors committed by the management officials. However, if we have any doubts or questions regarding the documents you provided, we will notify you promptly.`;

    sectionY = this.justifyText(
      pdf,
      responsibilitiesText,
      margin,
      sectionY,
      contentWidth,
    );
    // **Subsections**
    const subsections = [
      {
        title: "Representations by management",
        text: `As part of our normal audit procedures, we may request you to provide written confirmation of oral representations which we have received from you during the course of the audit.`,
      },
      {
        title: "Irregularities, including fraud",
        text: `The responsibility for the prevention and detection of irregularities, including fraud, rests with you. However, we shall endeavor to plan our audit so that we have a reasonable expectation of detecting material misstatements in the financial statements or accounting records resulting from such irregularities, but our examination should not be relied upon to disclose those which may exist.`,
      },
      {
        title: "Confidentiality clause",
        text: `As part of maintenance of professional code of conduct, all the accounting documents and its contents as well as other information concerning Company’s or Company’s affiliated company’s business,  marketing,  systems,  technology,  and  customers  shall  be  maintained  strictly  as`,
      },
    ];

    // **Loop through subsections**
    for (const section of subsections) {
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(12);
      pdf.text(section.title, margin, sectionY + 5);
      sectionY += 15; // Space below title

      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(12);
      sectionY = this.justifyText(
        pdf,
        section.text,
        margin,
        sectionY,
        contentWidth,
      );
    }

    // **Footer - Alya Auditors | Page 7**
    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 7",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10);

    return pdf;
  }

  async generateResponsibilitiesAdditionalPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const navyBlue = "#223153";

    pdf.addPage(); // Add new page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    pdf.setTextColor(navyBlue);
    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    let sectionY = margin + 4;

    const textContent = [
      {
        title: "Confidentiality clause (continued)",
        text: "confidential and no information shall be communicated to a third party without the written approval of the client. We undertake to use such documents and information only for the purpose of performing obligations under this letter.",
      },
      {
        title: "Dispute resolution",
        text: "Should a dispute arise between the parties, the parties shall consult and negotiate with each other and recognizing their mutual interests, attempt to reach a resolution satisfactory to the parties. If the dispute is not resolved through negotiation, both parties agree that the matter be referred to arbitration according to the laws of the U.A.E.",
      },
      {
        title: "Deliverables and medium of reporting",
        text: `We shall issue ${proposal.numberOfCopies} copies of the audited financial statements. Financial statements and reports will be provided in the English language. The translation of the financial statements into Arabic, if requested, will be billed separately on the actual translation cost basis.`,
      },
      {
        title: "Data requirements",
        text: "Data requirements would be communicated once the contract is awarded to us.",
      },
      {
        title: "Execution plan",
        text: "",
      },
    ];

    // **Loop through sections**
    for (const section of textContent) {
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(12);
      sectionY += 6;
      pdf.text(section.title, margin, sectionY);

      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(12);
      if (section.text) {
        sectionY = this.justifyText(
          pdf,
          section.text,
          margin,
          sectionY + 8,
          contentWidth,
        );

        // sectionY -= 6;
      }
    }

    // **Center an image under Execution Plan**
    const executionPlanImageUrl = "assets/proposal/responsibility-triangle.png";
    const executionPlanImageDataUrl = await this.getImageAsDataURL(
      executionPlanImageUrl,
    );
    const imageWidth = 100;
    const imageHeight = 85;
    const imageX = (pageWidth - imageWidth) / 2;
    pdf.addImage(
      executionPlanImageDataUrl,
      "JPEG",
      imageX,
      sectionY + 5,
      imageWidth,
      imageHeight,
    );

    // **Footer - Alya Auditors | Page 8**
    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 8",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10);

    return pdf;
  }

  async generateProposedTimelinePage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const navyBlue = "#223153";

    pdf.addPage(); // Add new page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    pdf.setTextColor(navyBlue);
    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(18);
    pdf.text("Proposed Timeline", margin, margin + 15);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    let sectionY = margin + 35;

    // **Timeline Table (Phases as Columns, Values in Second Row)**
    const phases = ["Phase 1", "Phase 2", "Phase 3", "Phase 4", "Phase 5"];
    const descriptions = [
      "Approval of the Proposal",
      "Audit Requirement",
      "Document Collection",
      "Document Verification",
      "Issue of the Audit Draft",
    ];

    const columnWidth = contentWidth / phases.length;

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    let xPosition = margin;

    // **First Row: Phases**
    for (const phase of phases) {
      pdf.text(phase, xPosition, sectionY);
      xPosition += columnWidth;
    }

    sectionY += 25;
    xPosition = margin;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);

    // **Second Row: Descriptions**
    for (const description of descriptions) {
      pdf.text(description, xPosition, sectionY, { maxWidth: columnWidth - 2 });
      xPosition += columnWidth;
    }

    sectionY += 15;

    // **Three Paragraph Sections**
    const sections = [
      {
        title: "Completion time",
        text: proposal.completionTime ?? "",
      },
      {
        title: "Force majeure",
        text: "Neither party shall be liable for breach of this agreement (other than payment obligations) caused by circumstances beyond its reasonable control. However, the party affected by force majeure event, shall inform the other party of its occurrence.",
      },
      {
        title: "Period of agreement and termination",
        text: "The agreement is valid for 1 year. The agreement may be cancelled at any time by either party after giving sufficient notice, not shorter than 30 days, in writing for valid reasons.",
      },
    ];

    for (const section of sections) {
      pdf.setFont("TAHOMAB0-bold");
      pdf.setFontSize(12);
      pdf.text(section.title, margin, sectionY + 5);
      sectionY += 15;

      pdf.setFont("Tahoma Regular font");
      pdf.setFontSize(12);
      sectionY = this.justifyText(
        pdf,
        section.text,
        margin,
        sectionY,
        contentWidth,
      );
    }

    // **Footer - Alya Auditors | Page 9**
    pdf.setFontSize(10);
    pdf.text(
      "Alya Auditors | Page 9",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10);

    return pdf;
  }

  async generateProposedBudgetPage(
    pdf: jsPDF,
    proposal: Proposal,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const navyBlue = "#223153";

    pdf.addPage(); // Add new page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // **Header - BUSINESS PROPOSAL**
    pdf.setTextColor(navyBlue);
    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    // **Title - Proposed Budget**
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(18);
    pdf.text("Proposed Budget", margin, margin + 10);

    pdf.setFontSize(12);
    const budgetText = `${proposal.period}`;
    const wrappedText = pdf.splitTextToSize(budgetText, contentWidth);
    pdf.text(wrappedText, margin, margin + 20);

    // **Table setup**
    const tableY = margin + 30;
    const columnHeaders = [
      ["Fees for Auditing", `Value (${proposal.isUSD ? "USD" : "AED"})`],
    ];

    const tableData =
      proposal.items?.map((item) => [
        item.item || "N/A",
        item.amount === 0 || item.amount === "0"
          ? "Free"
          : formatWithCommas(item.amount?.toString()) || "0",
      ]) ?? [];

    autoTable(pdf, {
      startY: tableY,
      tableWidth: pageWidth - 46,
      head: columnHeaders,
      body: tableData,
      theme: "grid",
      headStyles: {
        fillColor: navyBlue,
        textColor: "#FFFFFF",
        halign: "center",
        lineColor: navyBlue,
        fontSize: 12,
        cellPadding: 2,
      },
      bodyStyles: {
        fontSize: 10,
        cellPadding: 2,
        textColor: navyBlue,
        lineColor: navyBlue,
      },
      styles: { cellPadding: 3, lineWidth: 0.5 },
    });

    // **Small note below the table**
    let nextY = (pdf as any).lastAutoTable.finalY + 5; // Use 'any' to avoid TypeScript issues
    pdf.setFontSize(10);

    let disclaimerText = proposal.isVatIncluded
      ? "*Fees mentioned above is inclusive of VAT and other charges payable in UAE."
      : "*Fees mentioned above exclude VAT and other charges payable in UAE.";
    pdf.text(disclaimerText, margin, nextY);

    // **Payment Terms Section**
    nextY += 10;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.text("Payment terms", margin, nextY);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    const paymentText = proposal.paymentTerms ?? "";
    nextY = this.justifyText(pdf, paymentText, margin, nextY + 5, contentWidth);

    // **Governing Law Section**
    nextY += 5;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.text("Governing law", margin, nextY);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    const governingLawText =
      "Exercising of rights and fulfilling obligations under this letter shall be governed by the internal laws of the Emirate of Dubai, U.A.E.";
    this.justifyText(pdf, governingLawText, margin, nextY + 5, contentWidth);

    // **Footer - Alya Auditors | Page 9**
    pdf.setFontSize(12);
    pdf.text(
      "Alya Auditors | Page 10",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png";
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10);

    return pdf;
  }

  async generateAgreementPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const navyBlue = "#223153";

    pdf.addPage(); // Add new page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2 + 50, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // **Header - BUSINESS PROPOSAL**
    pdf.setTextColor(navyBlue);
    pdf.setFontSize(14);
    pdf.text("BUSINESS PROPOSAL", margin, margin);

    // **Title - Agreement Terms**
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.text("Conflict of interest", margin, margin + 10);

    // **Paragraph - Conflict of interest**
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    const conflictText =
      "The Company undertakes not to employ directly or indirectly any of the Alya Nexus Auditing employees under any circumstances during the agreement period or within two years from the date of termination of the services mentioned in the agreement without prior written approval from us.";
    let nextY = this.justifyText(
      pdf,
      conflictText,
      margin,
      margin + 20,
      contentWidth,
    );

    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.text(" Agreement of terms", margin, nextY + 2);
    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    const agreementText =
      "We shall be grateful if you could confirm in writing your agreement to the terms of this letter, either by acknowledging it or by signing and returning the enclosed copy, or let us know if they are not in accordance with your understanding of our terms of appointment.";
    nextY = this.justifyText(
      pdf,
      agreementText,
      margin,
      nextY + 10,
      contentWidth,
    );

    // **Very truly yours,**
    nextY += 10;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);
    pdf.text("Very truly yours,", margin, nextY);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    nextY += 5;
    pdf.text("Alya Nexus Auditing LLC", margin, nextY);

    // **Seal and Signature Image**
    const sealImageUrl = "assets/alya-sign.png"; // Replace with actual seal image URL
    const sealImageDataUrl = await this.getImageAsDataURL(sealImageUrl);
    pdf.addImage(sealImageDataUrl, "PNG", margin + 20, nextY + 5, 50, 38);

    // **Name and Title**
    pdf.setFontSize(12);
    pdf.text("Bibin Jose", margin, nextY + 15);
    pdf.text("General Manager", margin, nextY + 20);

    // **Confirmation Paragraph**
    nextY += 50;

    pdf.setFontSize(12);
    pdf.text("To:", margin, nextY);
    pdf.setFont("TAHOMAB0-bold");
    pdf.text("Alya Nexus Auditing LLC", margin, nextY + 5);

    pdf.setFont("Tahoma Regular font");
    pdf.setFontSize(12);
    const confirmationText =
      "We confirm that the above letter from you correctly sets out the services required from you and we agree to your proposal.";
    this.justifyText(pdf, confirmationText, margin, nextY + 15, contentWidth);

    // **On Behalf and Date**
    nextY += 25;
    pdf.setFontSize(12);

    pdf.text("...................................", margin, nextY + 10); // On Behalf line
    pdf.text("On behalf", margin, nextY + 15);

    pdf.text("..............", pageWidth - margin - 40, nextY + 10);

    pdf.text("Date", pageWidth - margin - 40, nextY + 15);

    nextY += 25;
    pdf.setFont("TAHOMAB0-bold");
    pdf.setFontSize(12);

    pdf.text(this.company?.name ?? "", margin, nextY);
    nextY += 5;
    pdf.text("United Arab Emirates", margin, nextY);

    // **Footer - Alya Auditors | Page 10**
    pdf.setFontSize(12);
    pdf.text(
      "Alya Auditors | Page 11",
      pageWidth - margin,
      pageHeight - margin,
      { align: "right" },
    );

    // **Small Logo on Left**
    const smallLogoUrl = "assets/images/logo.png"; // Assuming the logo path is the same
    const smallLogoDataUrl = await this.getImageAsDataURL(smallLogoUrl);
    pdf.addImage(smallLogoDataUrl, "JPEG", 5, pageHeight - 25, 10, 10);

    return pdf;
  }

  async generateInquiryPage(
    pdf: jsPDF,
    isPreview: Boolean = false,
  ): Promise<jsPDF> {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const navyBlue = "#223153";

    pdf.addPage(); // New page

    if (isPreview) {
      pdf.setTextColor(220, 220, 220);
      pdf.setFontSize(85);
      pdf.setFont("helvetica", "bold");

      pdf.saveGraphicsState();

      const watermarkText = "PREVIEW";
      const pdfWidth = pdf.internal.pageSize.getWidth();
      pdf.text(watermarkText, pdfWidth / 3, pageHeight / 2, { angle: 45 });
      pdf.restoreGraphicsState();
    }

    pdf.setTextColor(0, 0, 0);

    // **Header - Large Navy Blue Box**
    pdf.setFillColor(navyBlue);
    pdf.rect(0, 0, pageWidth, 80, "F"); // Full width, height 100

    // **Header Text Inside Box**
    pdf.setTextColor("#FFFFFF");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(24);
    pdf.text("For inquiries,\ncontact us", 20, 40);
    // pdf.text("contact us.", 20, 50);

    // **Cover Image Below Box**
    const coverImageUrl = "assets/proposal/cover-inquiry.jpg"; // Replace with actual image path
    const coverImageDataUrl =
      await this.getImageAsDataURLForJPEG(coverImageUrl);
    pdf.addImage(coverImageDataUrl, "JPEG", 0, 80, pageWidth, 150);

    // **Footer Setup**
    const footerY = pageHeight - 30;

    // **Left Side - Contact Details**
    pdf.setTextColor("#000000");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text("www.alyaauditors.com", 20, footerY);
    pdf.text("audit@alyaauditors.com", 20, footerY + 5);
    pdf.text("+971 4 876 9377", 20, footerY + 10);

    // **Right Side - Logo and Text**
    const smallIconUrl = "assets/images/logo.png"; // Replace with actual icon path
    const smallIconDataUrl = await this.getImageAsDataURL(smallIconUrl);
    pdf.addImage(smallIconDataUrl, "PNG", pageWidth - 80, footerY, 10, 10);
    pdf.text("Alya Nexus Auditing LLC", pageWidth - 65, footerY + 6);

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

  justifyText(
    pdf: jsPDF,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight = 6,
  ): number {
    const lines: string[] = pdf.splitTextToSize(text, maxWidth);

    lines.forEach((line: string, index: number) => {
      const words: string[] = line.split(" ");

      if (words.length === 1 || index === lines.length - 1) {
        // Single-word line or last line: left-align
        pdf.text(line, x, y);
      } else {
        // Calculate total width of words (excluding spaces)
        const wordsWidth = words.reduce(
          (acc: number, word: string) =>
            acc +
            (pdf.getStringUnitWidth(word) * pdf.getFontSize()) /
              pdf.internal.scaleFactor,
          0,
        );

        // Calculate extra space between words
        const extraSpace = (maxWidth - wordsWidth) / (words.length - 1);

        // Draw justified line
        let cursorX = x;
        words.forEach((word: string) => {
          pdf.text(word, cursorX, y);
          cursorX +=
            (pdf.getStringUnitWidth(word) * pdf.getFontSize()) /
              pdf.internal.scaleFactor +
            extraSpace;
        });
      }

      y += lineHeight; // Move to the next line
    });

    return y;
  }
}

export function formatProposalDate(date: Date | null): string {
  if (!date) return "";

  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const formattedDate = new Intl.DateTimeFormat("en-GB", options).format(date);

  // Add ordinal suffix (st, nd, rd, th)
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";

  return formattedDate.replace(/\d+/, `${day}${suffix}`);
}

export function formatShortProposalDate(date: Date | null): string {
  if (!date) return "";

  const day = date.getDate();
  const month = date.toLocaleString("en-US", { month: "short" }); // "Apr"
  const year = date.getFullYear();

  return `${month}${day},${year}`;
}
