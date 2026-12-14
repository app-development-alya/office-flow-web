import { Injectable } from "@angular/core";
import {
  Document,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  AlignmentType,
  WidthType,
  HeadingLevel,
  Packer,
  BorderStyle,
  VerticalAlign,
  TableLayoutType,
  Header,
  Footer,
  PageNumber,
  TabStopType,
  ShadingType,
} from "docx";
import { KYCCompliance } from "../../../../model/kyccompliance";

@Injectable({
  providedIn: "root",
})
export class WordDocumentService {
  constructor() {}

  // Main function to generate the document with sample data
  async generateSampleKYCDocument(): Promise<void> {
    const sampleData = this.getSampleData();
    const doc = this.createDocumentStructure(sampleData);
    await this.downloadDocument(doc, "KYC_Form_Sample.docx");
  }

  // Function to generate with custom data (use empty object for blank form)
  async generateKYCDocument(kycCompliance?: KYCCompliance): Promise<void> {
    const doc = this.createDocumentStructure(kycCompliance);
    await this.downloadDocument(doc, "KYC_Form.docx");
  }

  private createDocumentStructure(kycCompliance?: KYCCompliance): Document {
    return new Document({
      sections: [
        {
          headers: {
            default: new Header({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: "Know Your Customer (KYC) Form",
                      bold: true,
                    }),
                  ],
                  alignment: AlignmentType.RIGHT,
                }),
              ],
            }),
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun("Page "),
                    new TextRun({
                      children: [PageNumber.CURRENT],
                    }),
                    new TextRun(" of "),
                    new TextRun({
                      children: [PageNumber.TOTAL_PAGES],
                    }),
                  ],
                }),
              ],
            }),
          },
          properties: {
            page: {
              margin: {
                top: 720, // 0.5 inch
                right: 720,
                bottom: 720,
                left: 720,
              },
            },
          },
          children: [
            this.createTitle(kycCompliance?.entityName),
            this.createClientInfoTable(kycCompliance),
            this.createIndustryAndChannelsTable(kycCompliance),
            this.createContactPersonTable(kycCompliance),
            ...this.createOtherInfoSection(kycCompliance),
            ...this.createUBOSection(kycCompliance),
            this.createPEPNote(),
            ...this.createDeclaration(),
          ],
        },
      ],
    });
  }

  private createTitle(entityName?: string): Paragraph {
    return new Paragraph({
      text: "",
      heading: HeadingLevel.HEADING_6,
      alignment: AlignmentType.LEFT,
      spacing: { before: 200, after: 200 },
      children: [
        new TextRun({
          text: `ABOUT CLIENT - ${entityName}`,
          color: "000000",
          bold: true,
          size: 16, // 8 points (16 half-points)§
        }),
      ],
    });
  }

  private createClientInfoTable(data: any): Table {
    return new Table({
      width: { size: 10100, type: WidthType.DXA },
      columnWidths: [5000, 5100],
      layout: TableLayoutType.FIXED,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 1 },
        left: { style: BorderStyle.SINGLE, size: 1 },
        right: { style: BorderStyle.SINGLE, size: 1 },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
        insideVertical: { style: BorderStyle.SINGLE, size: 1 },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  heading: HeadingLevel.HEADING_2,
                  children: [
                    new TextRun({
                      text: "Client Information",
                      color: "000000",
                      bold: true,
                      size: 16, // 8 points (16 half-points)
                    }),
                  ],
                }),
              ],
              columnSpan: 2,
              shading: {
                fill: "F0F0F0",
                type: ShadingType.CLEAR,
              },
            }),
          ],
        }),
        this.createTableRow("Name of the Entity", data.entityName),
        this.createTableRow("Legal Type", data.legalType),
        this.createTableRow(
          "Trading Name (if different from above)",
          data.tradingName,
        ),
        this.createTableRow("Date of Incorporation", data.incorporationDate),
        this.createTableRow("Place of Incorporation", data.incorporationPlace),
        this.createTableRow(
          "Registration Authority",
          data.registrationAuthority,
        ),
        this.createTableRow("License/Registration number", data.licenseNumber),
        this.createTableRow("Registered Address", data.registeredAddress),
        this.createTableRow("Place of Business Address", data.businessAddress),
      ],
    });
  }

  private createIndustryAndChannelsTable(data: any): Table {
    return new Table({
      width: { size: 10100, type: WidthType.DXA },
      columnWidths: [5000, 5100],
      layout: TableLayoutType.FIXED,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 1 },
        left: { style: BorderStyle.SINGLE, size: 1 },
        right: { style: BorderStyle.SINGLE, size: 1 },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
        insideVertical: { style: BorderStyle.SINGLE, size: 1 },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  heading: HeadingLevel.HEADING_2,
                  children: [
                    new TextRun({
                      text: "Industry and Nature of Business",
                      color: "000000",
                      bold: true,
                      size: 16, // 8 points (16 half-points)
                    }),
                  ],
                }),
              ],
              columnSpan: 2,
              shading: {
                fill: "F0F0F0",
                type: ShadingType.CLEAR,
              },
            }),
          ],
        }),
        this.createTableRow("Industry type", data.industryType),
        this.createTableRow("Nature of business", data.natureOfBusiness),
        this.createTableRow(
          "Name of the countries in which the Entity conducts commercial activities or has connections to directly or indirectly",
          data.operatingCountries?.join(", "),
        ),
        this.createTableRow(
          "Provide top 5 nationalities of your customers/clients",
          data.customerNationalities?.join(", "),
        ),
        this.createTableRow(
          "Provide top 5 nationalities of your supplier/vendor",
          data.supplierNationalities?.join(", "),
        ),
        this.createCheckboxRow(
          "Channel of transaction (Cash/Wire Transfers/Cheque/Credit Cards/Bitcoins/Cryptocurrencies/Debit Cards)",
          data.transactionChannels || [],
        ),
      ],
    });
  }

  private createContactPersonTable(data: any): Table {
    return new Table({
      width: { size: 10100, type: WidthType.DXA },
      columnWidths: [5000, 5100],
      layout: TableLayoutType.FIXED,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 1 },
        left: { style: BorderStyle.SINGLE, size: 1 },
        right: { style: BorderStyle.SINGLE, size: 1 },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
        insideVertical: { style: BorderStyle.SINGLE, size: 1 },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  heading: HeadingLevel.HEADING_2,
                  children: [
                    new TextRun({
                      text: "Contact Person Details",
                      color: "000000",
                      bold: true,
                      size: 16, // 8 points (16 half-points)
                    }),
                  ],
                }),
              ],
              columnSpan: 2,
              shading: {
                fill: "F0F0F0",
                type: ShadingType.CLEAR,
              },
            }),
          ],
        }),
        this.createTableRow("Person Name", data.contactPerson?.name),
        this.createTableRow("Person Email ID", data.contactPerson?.email),
        this.createTableRow("Person Mobile Number", data.contactPerson?.phone),
        this.createTableRow(
          "Manager Name as per license",
          data.contactPerson?.managerName,
        ),
      ],
    });
  }

  private createOtherInfoSection(data: any): (Table | Paragraph)[] {
    const otherInfoTable1 = new Table({
      width: { size: 10100, type: WidthType.DXA },
      columnWidths: [5000, 5100],
      layout: TableLayoutType.FIXED,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 1 },
        left: { style: BorderStyle.SINGLE, size: 1 },
        right: { style: BorderStyle.SINGLE, size: 1 },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
        insideVertical: { style: BorderStyle.SINGLE, size: 1 },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  heading: HeadingLevel.HEADING_6,
                  alignment: AlignmentType.LEFT,
                  children: [
                    new TextRun({
                      text: "OTHER INFORMATION",
                      color: "000000",
                      bold: true,
                      size: 16, // 8 points (16 half-points)
                    }),
                  ],
                }),
              ],
              columnSpan: 2,
              shading: {
                fill: "F0F0F0",
                type: ShadingType.CLEAR,
              },
            }),
          ],
        }),
        this.createTableRow(
          "Name & address of Parent Company / Head office / Group / Holding",
          data.parentCompany,
        ),
        this.createYesNoRow(
          "Is the Entity / an Entity in the Group / or a Key Management Person or Shareholder or Owner or Director / subject to international sanctions or Restrictive measures? (Yes/No)",
          data.isSanctioned,
        ),
      ],
    });

    const pepTable = new Table({
      width: { size: 10100, type: WidthType.DXA },
      columnWidths: [5000, 5100],
      layout: TableLayoutType.FIXED,
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 1 },
        left: { style: BorderStyle.SINGLE, size: 1 },
        right: { style: BorderStyle.SINGLE, size: 1 },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
        insideVertical: { style: BorderStyle.SINGLE, size: 1 },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  heading: HeadingLevel.HEADING_2,
                  children: [
                    new TextRun({
                      text: "Is the Shareholder / Owner / Sponsor / Key Management Person a Politically exposed person “PEP”, a family member of a PEP, or a close associate? (Yes/No)",
                      color: "000000",
                      bold: false,
                      size: 16, // 8 points (16 half-points)
                    }),
                  ],
                }),
              ],
              columnSpan: 2,
              shading: {
                fill: "F0F0F0",
                type: ShadingType.CLEAR,
              },
            }),
          ],
        }),
        this.createYesNoRow("Shareholder", data.pepStatus?.shareholder),
        this.createYesNoRow("Director", data.pepStatus?.director),
        this.createYesNoRow("Owner", data.pepStatus?.owner),
        this.createYesNoRow("Local Sponsor", data.pepStatus?.localSponsor),
        this.createYesNoRow(
          "Key Management Personnel",
          data.pepStatus?.keyManagement,
        ),
        this.createYesNoRow("Officer", data.pepStatus?.officer),
        this.createYesNoRow("Agent", data.pepStatus?.agent),
        this.createSanctionListRow(
          "Is the Entity / Shareholder / Manager / Director / Officer / Owner / Local Sponsor / Agent falling in the UN Sanction List or UAE Local Sanction List? (if Yes provide details)",
          data.isInSanctionList,
          data.sanctionListDetails,
        ),
      ],
    });

    return [otherInfoTable1, pepTable];
  }

  private createUBOSection(data: any): (Table | Paragraph)[] {
    const ubos = Array.isArray(data.ubos)
      ? data.ubos
      : data.ubo
        ? [data.ubo]
        : [];
    const elements: (Table | Paragraph)[] = [];
    ubos.forEach((ubo: any, index: number) => {
      elements.push(
        new Table({
          width: { size: 10100, type: WidthType.DXA },
          columnWidths: [5000, 5100],
          layout: TableLayoutType.FIXED,
          borders: {
            top: { style: BorderStyle.SINGLE, size: 1 },
            bottom: { style: BorderStyle.SINGLE, size: 1 },
            left: { style: BorderStyle.SINGLE, size: 1 },
            right: { style: BorderStyle.SINGLE, size: 1 },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
            insideVertical: { style: BorderStyle.SINGLE, size: 1 },
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  children: [
                    new Paragraph({
                      heading: HeadingLevel.HEADING_2,
                      children: [
                        new TextRun({
                          text: "Ultimate Beneficiary Owner (UBO) ",
                          color: "000000",
                          bold: true,
                          size: 16,
                        }),
                        new TextRun({
                          text: "(In case of more than one UBO. Please copy the table below and fill the same)",
                          color: "000000",
                          bold: false,
                          size: 12,
                        }),
                      ],
                    }),
                  ],
                  columnSpan: 2,
                  shading: {
                    fill: "F0F0F0",
                    type: ShadingType.CLEAR,
                  },
                }),
              ],
            }),
            this.createTableRow("Full Name", ubo.fullName),
            this.createTableRow("Gender", ubo.gender),
            this.createTableRow("Nationality", ubo.nationality),
            this.createTableRow("Date of Birth", ubo.dob),
            this.createTableRow("Country of Birth", ubo.countryOfBirth),
            this.createTableRow(
              "Is the UBO citizen of more than one country? (if yes, provide details)",
              ubo.dualCitizenship,
            ),
            this.createTableRow("Residential Address", ubo.residentialAddress),
            this.createTableRow("Home Country Address", ubo.homeCountryAddress),
            this.createTableRow("United Arab Emirates Address", ubo.uaeAddress),
            this.createTableRow("Mobile Number", ubo.mobileNumber),
            this.createTableRow("Email ID", ubo.email),
            new TableRow({
              children: [
                new TableCell({
                  children: [
                    new Paragraph({
                      text: "Bank Details",
                    }),
                  ],
                  columnSpan: 2,
                  shading: {
                    fill: "F0F0F0",
                    type: ShadingType.CLEAR,
                  },
                }),
              ],
            }),
            this.createTableRow("Bank Name", ubo.bankName),
            this.createTableRow("Bank Branch Address", ubo.bankBranchAddress),
            this.createTableRow("IBAN/Account Number", ubo.iban),
          ],
        }),
      );
    });
    if (elements.length === 0) {
      elements.push(new Table({ rows: [] }));
    }
    return elements;
  }

  private createDeclaration(): Paragraph[] {
    const leftMargin = 0;
    const rightMargin = 200; // 2000 twips ≈ 1.39 inches

    return [
      new Paragraph({
        spacing: { before: 600 },
        indent: { left: leftMargin, right: rightMargin },
        children: [
          new TextRun({
            text: "I declare that the information provided in this form is true and correct. I am aware that I may be subjected to prosecution and criminal sanctions under written law if I am found to have made false statement which I know to be false, or which I do not believe to be true, or if I have intentionally suppressed any material fact.",
            size: 16,
          }),
        ],
      }),

      new Paragraph({
        spacing: { before: 400 },
        indent: { left: leftMargin },
        children: [
          new TextRun("Name: _______________________________________"),
          new TextRun({ text: "\t" }),
          new TextRun("Designation: _________________________________"),
        ],
        tabStops: [{ type: TabStopType.LEFT, position: 4600 }],
      }),

      new Paragraph({
        spacing: { before: 50 },
        indent: { left: leftMargin },
        text: "Date: ________________________________________",
      }),
    ];
  }

  private createPEPNote(): Paragraph {
    return new Paragraph({
      spacing: { before: 200, after: 200 }, // some space before the note
      alignment: AlignmentType.LEFT,
      children: [
        new TextRun({
          text: "In case of any of the shareholder/owner/sponsor/key management personnel are politically exposed person (PEP) or close associate of PEP, please use and fill up the separate annexure.",
          color: "FF0000", // red color
          size: 12, // 12pt font
        }),
      ],
    });
  }

  private createTableRow(label: string, value: string = ""): TableRow {
    return new TableRow({
      children: [
        new TableCell({
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              spacing: { after: 100 },
              children: [
                new TextRun({
                  text: label,
                  size: 16, // 8 points (16 half-points)
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              spacing: { after: 100 },
              children: [
                new TextRun({
                  text: value || "",
                  size: 16, // 8 points (16 half-points)
                }),
              ],
            }),
          ],
        }),
      ],
    });
  }

  private createYesNoRow(
    label: string,
    value: boolean | undefined = undefined,
  ): TableRow {
    const options = "";
    const selectedText = "";
    return new TableRow({
      children: [
        new TableCell({
          children: [
            new Paragraph({
              children: [new TextRun({ text: label, bold: false, size: 16 })],
            }),
          ],
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        }),
        new TableCell({
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: `${options}`,
                  italics: true,
                  size: 16,
                }),
                new TextRun({ break: 1 }),
                new TextRun({
                  text: selectedText,
                  size: 16,
                }),
              ],
            }),
          ],
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        }),
      ],
    });
  }

  private createCheckboxRow(label: string, channels: string[] = []): TableRow {
    const options = "";
    const selectedText = "";
    return new TableRow({
      children: [
        new TableCell({
          children: [
            new Paragraph({
              children: [new TextRun({ text: label, bold: false, size: 16 })],
            }),
          ],
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        }),
        new TableCell({
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: `${options}`,
                  italics: true,
                  size: 16,
                }),
                new TextRun({ break: 1 }),
                new TextRun({
                  text: selectedText,
                  size: 16,
                }),
              ],
            }),
          ],
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        }),
      ],
    });
  }

  private createSanctionListRow(
    label: string,
    isYes: boolean | undefined = undefined,
    details: string = "",
  ): TableRow {
    const options = "";
    const selectedText = "";
    const children = [
      new TextRun({
        text: `${options}`,
        italics: true,
        size: 16,
      }),
      new TextRun({ break: 1, size: 16 }),
      new TextRun({
        text: selectedText,
        size: 16,
      }),
    ];
    if (isYes) {
      children.push(new TextRun({ break: 1 }));
      children.push(new TextRun({ text: details, size: 16 }));
    } else if (isYes === undefined) {
      children.push(new TextRun({ break: 1 }));
      children.push(
        new TextRun({
          text: "(Details if Yes: ______________________________)",
          size: 16,
        }),
      );
    }

    return new TableRow({
      children: [
        new TableCell({
          children: [
            new Paragraph({
              children: [new TextRun({ text: label, bold: false, size: 16 })],
            }),
          ],
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        }),
        new TableCell({
          children: [new Paragraph({ children })],
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        }),
      ],
    });
  }

  private getSampleData(): any {
    return {
      entityName: "ABC Corporation Ltd.",
      legalType: "Limited Liability Company",
      tradingName: "ABC Corp",
      incorporationDate: "15/03/2010",
      incorporationPlace: "Dubai, UAE",
      registrationAuthority: "Dubai Department of Economic Development",
      licenseNumber: "ABC123456",
      registeredAddress: "Office 1001, Business Tower, Dubai, UAE",
      businessAddress: "Office 1001, Business Tower, Dubai, UAE",
      industryType: "Financial Services",
      natureOfBusiness: "Auditing and Accounting Services",
      operatingCountries: ["UAE", "KSA", "Qatar"],
      customerNationalities: [
        "Emirati",
        "Indian",
        "British",
        "American",
        "Saudi",
      ],
      supplierNationalities: [
        "Emirati",
        "Chinese",
        "German",
        "Indian",
        "British",
      ],
      transactionChannels: ["Wire Transfers", "Credit Cards", "Debit Cards"],
      contactPerson: {
        name: "John Smith",
        email: "john.smith@abccorp.com",
        phone: "+971501234567",
        managerName: "Sarah Johnson",
      },
      parentCompany: "XYZ Holdings, Dubai, UAE",
      isSanctioned: false,
      pepStatus: {
        shareholder: false,
        director: true,
        owner: false,
        localSponsor: false,
        keyManagement: false,
        officer: false,
        agent: false,
      },
      isInSanctionList: false,
      sanctionListDetails: "None",
      ubo: {
        fullName: "Ahmed Al Maktoum",
        gender: "Male",
        nationality: "Emirati",
        dob: "05/08/1975",
        countryOfBirth: "UAE",
        dualCitizenship: "No",
        residentialAddress: "Villa 12, Palm Jumeirah, Dubai, UAE",
        homeCountryAddress: "Villa 12, Palm Jumeirah, Dubai, UAE",
        uaeAddress: "Villa 12, Palm Jumeirah, Dubai, UAE",
        mobileNumber: "+971501112233",
        email: "ahmed.almaktoum@example.com",
        bankName: "Emirates NBD",
        bankBranchAddress: "Main Branch, Deira, Dubai, UAE",
        iban: "AE070331234567890123456",
      },
    };
  }

  private async downloadDocument(
    doc: Document,
    fileName: string,
  ): Promise<void> {
    try {
      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating document:", error);
      throw error;
    }
  }
}
