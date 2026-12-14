import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import {
  Company,
  CompanyResponse,
  toCompanyRequest,
} from "../../model/company";
import { ApiService } from "../../common/api.service";
import { Service, Status } from "../../model/service";
import { ServiceCategory } from "../../model/service-category";
import {
  CompanyService,
  CompanyServiceRequest,
  CompanyServiceResponse,
  Pagination,
  toCompanyServiceRequest,
} from "../../model/company-service";
import { HttpEvent, HttpParams } from "@angular/common/http";
import { ServiceDocument } from "../../model/service-document";
import { ServiceFilterRequest } from "../../model/service-filter-request";
import { InvoiceFilterRequest } from "../../model/invoice-filter-request";
import {
  Invoice,
  InvoiceDetail,
  InvoiceDetailResponse,
} from "../../model/invoice";
import { ServiceComment } from "../../model/service-comment";
import {
  Schedule,
  ScheduleExportResponse,
  ScheduleResponse,
  ServiceTimeLogResponse,
} from "../../model/schedule";
import { ScheduleFilterRequest } from "../../model/schedule-filter-request";
import { Employee } from "../../model/employe";
import { Receipt } from "../../model/receipt";
import { CreditNote, CreditNotelResponse } from "../../model/credit-note";
import { CreditNoteFilterRequest } from "../../model/credit-note-filter-request";
import { ReceiptFilterRequest } from "../../model/receipt-filter-request";
import { Proposal } from "../../model/proposal";
import { CompanyServiceActivityLog } from "../../model/company-service-log";
import { ProposalFilterRequest } from "../../model/proposal-filter-request";
import { ProposalSendLog } from "../../model/proposal-send-log";
import { LogActivityResult } from "./company-detail/proposals/proposal-detail/log-activity-modal/log-activity-modal.component";
import { ServiceReferral } from "../../model/service-referral";
import { ReferredServicesResponse } from "../employees/list-refer-to/list-refer-to.component";
import { MissingFileReceipt, OpenInvoice } from "../../model/bank-statement";

@Injectable({
  providedIn: "root",
})
export class CompanyManager {
  private endpoint = "companies";
  private serviceUrl = "services";
  private serviceCategoryUrl = "services/categories";
  private companyServiceEndpoint = "company-services";
  private inReviewServicesEndpoint = "in-review-services";
  private invoicesEndpoint = "invoices";
  private schedule = "schedules";
  private creditNoteEndpoint = "credit-notes";
  private receiptEndPoint = "receipts";
  private proposalEndpoint = "proposals";
  private cronJobEndpoint = "cron";
  private serviceReportsEndpoint = "service-reports";
  private serviceTransferEndpoint = "service-transfer";
  private serviceScheduleEndpoint = "service-schedule";
  private referralEndpoint = "in-review-services";
  private paymentEndpoint = "payment";

  constructor(private apiService: ApiService) {}

  getCompanies(
    pagination: Pagination,
    searchTerm?: string,
    isWithNoServices?: boolean,
    serviceIds?: string[], // NEW
    activityStatus?: "active" | "inactive",
    showOnlyPendingDetails?: boolean,
  ): Observable<CompanyResponse> {
    let url = `${this.endpoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (searchTerm && searchTerm.trim() !== "") {
      url = `${url}&search=${encodeURIComponent(searchTerm)}`;
    }
    if (isWithNoServices != undefined) {
      url = `${url}&isWithNoServices=${isWithNoServices}`;
    }
    if (serviceIds && serviceIds.length > 0) {
      url = `${url}&serviceIds=${serviceIds.map(encodeURIComponent).join(",")}`;
    }
    if (activityStatus != undefined) {
      url = `${url}&activityStatus=${activityStatus}`;
    }

    if (showOnlyPendingDetails != undefined) {
      url = `${url}&showOnlyPendingDetails=${showOnlyPendingDetails}`;
    }

    return this.apiService.get<CompanyResponse>(url);
  }

  getAllCompanies(): Observable<CompanyResponse> {
    let url = `${this.endpoint}?page=1&pageSize=999999`;

    return this.apiService.get<CompanyResponse>(url);
  }

  addCompany(company: Company): Observable<{ company: Company }> {
    return this.apiService.post<{ company: Company }>(
      this.endpoint,
      toCompanyRequest(company),
    );
  }

  addCompanyForConsultancy(company: Company): Observable<{ company: Company }> {
    return this.apiService.post<{ company: Company }>(
      this.endpoint,
      toCompanyRequest(company),
    );
  }

  getCompany(companyId: string): Observable<Company> {
    return this.apiService.get<Company>(`${this.endpoint}/${companyId}`);
  }

  updateCompany(company: Company): Observable<Company> {
    return this.apiService.put<Company>(
      `${this.endpoint}/${company.id}`,
      toCompanyRequest(company),
    );
  }

  deleteCompany(id: string): Observable<Company> {
    return this.apiService.delete<Company>(`${this.endpoint}/${id}`);
  }

  getCategories(): Observable<ServiceCategory[]> {
    return this.apiService.get<ServiceCategory[]>(this.serviceCategoryUrl);
  }

  getServices(categoryId: string): Observable<Service[]> {
    return this.apiService.get<Service[]>(`${this.serviceUrl}/${categoryId}`);
  }

  getAllServices(): Observable<Service[]> {
    return this.apiService.get<Service[]>(`${this.serviceUrl}/services/all`);
  }

  addCompanyService(
    companyService: CompanyService,
  ): Observable<{ companyService: CompanyService }> {
    return this.apiService.post<{ companyService: Company }>(
      this.companyServiceEndpoint,
      toCompanyServiceRequest(companyService),
    );
  }

  updateCompanyService(
    service: CompanyService,
  ): Observable<{ companyService: CompanyService }> {
    return this.apiService.put<{ companyService: CompanyService }>(
      `${this.companyServiceEndpoint}/${service.id}`,
      toCompanyServiceRequest(service),
    );
  }

  deleteCompanyService(id?: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.companyServiceEndpoint}/${id}`,
    );
  }

  upload(
    companyId?: string,
    companyServiceId?: string,
    description?: string,
    file?: File,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append("file", file ?? "");
    formData.append("companyId", companyId ?? "");
    formData.append("companyServiceId", companyServiceId ?? "");
    formData.append("description", description ?? "");

    return this.apiService.upload<any>(
      `${this.companyServiceEndpoint}/upload`,
      formData,
    );
  }

  deleteDocument(id?: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.companyServiceEndpoint}/delete-file/${id}`,
    );
  }

  getFileDownloadUrlForService(
    companyId?: string,
    companyServiceId?: string,
    serviceDownloadId?: string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.companyServiceEndpoint}/download`,
      { companyId, companyServiceId, serviceDownloadId },
    );
  }

  getDocuments(companyServiceId?: string): Observable<ServiceDocument[]> {
    return this.apiService.get<ServiceDocument[]>(
      `${this.companyServiceEndpoint}/documents/${companyServiceId}`,
    );
  }

  getAllCompanyServices(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
    isInReview: Boolean = false,
  ): Observable<CompanyServiceResponse> {
    if (isInReview) {
      return this.apiService.post<CompanyServiceResponse>(
        `${this.companyServiceEndpoint}/services-in-review`,
        {
          filter,
          page: pagination?.currentPage,
          pageSize: pagination?.pageSize,
        },
      );
    } else {
      return this.apiService.post<CompanyServiceResponse>(
        `${this.companyServiceEndpoint}/services`,
        {
          filter,
          page: pagination?.currentPage,
          pageSize: pagination?.pageSize,
        },
      );
    }
  }

  getAllCompanyServicesWithoutreports(
    pagination?: Pagination,
    isAuditReport: boolean = true,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.companyServiceEndpoint}/audits-without-reports`,
      {
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
        isAuditReport,
      },
    );
  }

  getAllCompanyServicesForReviewAdmin(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.inReviewServicesEndpoint}/review-admin`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  uploadInvoice(
    invoice: Invoice,
    companyServiceId?: string,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    const files =
      invoice.details?.map((detail: InvoiceDetail) => detail.file) || [];
    files.forEach((file) => {
      if (file) {
        formData.append("files", file);
      }
    });
    formData.append("id", `${invoice.id}`);
    formData.append("companyServiceId", companyServiceId ?? "");
    formData.append("vat", `${invoice.vat}`);
    formData.append("contractAmount", `${invoice.contractAmount}`);
    formData.append("totalContract", `${invoice.total}`);
    formData.append("details", JSON.stringify(invoice.details)); // Use JSON.stringify for details

    return this.apiService.upload<any>(`${this.invoicesEndpoint}`, formData);
  }

  getInvoice(companyServiceId?: string): Observable<Invoice> {
    return this.apiService.get<Invoice>(
      `${this.invoicesEndpoint}/company-services/${companyServiceId}`,
    );
  }

  getInvoiceDownloadUrlForService(
    companyServiceId?: string,
    invoiceId?: number | string,
    id?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.invoicesEndpoint}/download`,
      { companyServiceId, invoiceId, id },
    );
  }

  getQRCode(
    companyId?: string,
    companyServiceId?: string,
    serviceDownloadId?: string,
  ): Observable<{ qrCodeBase64?: string; password?: string }> {
    return this.apiService.post<{ qrCodeBase64?: string; password?: string }>(
      `${this.serviceReportsEndpoint}/download-qrcode`,
      { companyId, companyServiceId, serviceDownloadId },
    );
  }

  addComment(
    companyServiceId?: string,
    userId?: string,
    comment?: string,
  ): Observable<ServiceComment> {
    return this.apiService.post<ServiceComment>(
      `${this.companyServiceEndpoint}/${companyServiceId}/comment`,
      {
        userId: userId,
        comment,
      },
    );
  }

  getComments(companyServiceId?: string): Observable<ServiceComment[]> {
    return this.apiService.get<ServiceComment[]>(
      `${this.companyServiceEndpoint}/${companyServiceId}/comment`,
    );
  }

  getMySchedules(): Observable<Schedule[]> {
    return this.apiService.get<Schedule[]>(`${this.schedule}`);
  }

  addToSchedules(
    companyServiceIds: string[],
    employeeId: string,
    scheduleDate: Date,
  ): Observable<Schedule> {
    return this.apiService.post<Schedule>(`${this.schedule}/service`, {
      companyServiceIds: companyServiceIds,
      employeeId: employeeId,
      date: scheduleDate.toISOString(),
    });
  }

  addToTask(
    description: string,
    companyId: string,
    companyName: string,
    remarks: string,
    employeeId: string,
    scheduleDate: Date,
    timeSpend?: string,
  ): Observable<Schedule> {
    return this.apiService.post<Schedule>(`${this.schedule}/task`, {
      description,
      companyId,
      companyName,
      remarks,
      timeSpend,
      employeeId,
      date: scheduleDate.toISOString(),
    });
  }

  editSchedule(
    id: number,
    remarks: string,
    timeSpend: string,
  ): Observable<Schedule> {
    return this.apiService.put<Schedule>(`${this.schedule}/edit`, {
      id,
      remarks,
      timeSpend,
    });
  }

  deleteSchedule(id: number | undefined): Observable<Schedule> {
    return this.apiService.delete<Schedule>(`${this.schedule}/${id}`);
  }

  getAllSchedules(
    filter: ScheduleFilterRequest,
    pagination: Pagination,
  ): Observable<ScheduleResponse> {
    return this.apiService.post<ScheduleResponse>(`${this.schedule}/all`, {
      filter,
      page: pagination?.currentPage,
      pageSize: pagination?.pageSize,
    });
  }

  getEmployeesWithoutScheuldes(date?: string | null): Observable<Employee[]> {
    return this.apiService.post<Employee[]>(
      `${this.schedule}/employees-without-schedules`,
      { date },
    );
  }

  reportToAdmin(): Observable<string> {
    return this.apiService.post<string>(`${this.schedule}/report-to-admin`, {});
  }

  reportToEmployee(): Observable<string> {
    return this.apiService.post<string>(
      `${this.schedule}/report-to-employee`,
      {},
    );
  }

  getMissingInvoices(filter: InvoiceFilterRequest): Observable<string[]> {
    return this.apiService.post<string[]>(
      `${this.invoicesEndpoint}/get-missing-invoices`,
      {
        filter,
      },
    );
  }

  getSchedulesToExport(
    filter: ScheduleFilterRequest,
  ): Observable<ScheduleExportResponse> {
    return this.apiService.post<ScheduleExportResponse>(
      `${this.schedule}/get-employee-schedules`,
      {
        filter,
      },
    );
  }

  getUnassignedEmployees(
    filter: ScheduleFilterRequest,
  ): Observable<ScheduleExportResponse> {
    return this.apiService.post<ScheduleExportResponse>(
      `${this.schedule}/get-unassigned-employees`,
      {
        filter,
      },
    );
  }

  getEmployeeTimeSpendForService(
    companyServiceId?: string,
  ): Observable<ServiceTimeLogResponse> {
    return this.apiService.post<ServiceTimeLogResponse>(
      `${this.schedule}/get-employee-log-for-service`,
      { companyServiceId },
    );
  }

  fetchNextInvoiceNumber(): Observable<number> {
    return this.apiService.get<number>(
      `${this.invoicesEndpoint}/get-next-invoice`,
    );
  }

  addInvoice(
    invoice: InvoiceDetail,
    companyServiceId?: string,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (invoice.file) {
      formData.append("file", invoice.file);
    }

    formData.append("invoiceNumber", invoice.invoiceNumber ?? "");
    formData.append("invoiceDate", invoice.invoiceDate?.toISOString() ?? "");
    formData.append("dueDate", invoice.dueDate?.toISOString() ?? "");
    formData.append("trnNumber", invoice.transactionNumber ?? "");
    formData.append("terms", invoice.terms ?? "");
    if (invoice.isUSD) {
      formData.append("isUSD", `1`);
    } else {
      formData.append("isUSD", `0`);
    }

    formData.append("subject", invoice.subject ?? "");
    formData.append("companyServiceId", companyServiceId ?? "");
    formData.append("items", JSON.stringify(invoice.items));

    formData.append("companyName", invoice.company?.name ?? "");
    formData.append("companyAddress", invoice.company?.address ?? "");
    formData.append("companyId", invoice.company?.id ?? "");
    formData.append("preparedBy", invoice.preparedBy ?? "");
    formData.append("preparedByID", invoice.preparedByID ?? "");
    if (invoice.isForConsultancy) {
      formData.append("isForConsultancy", `1`);
      formData.append("consultancyId", invoice.consultancyId ?? "");
    } else {
      formData.append("isForConsultancy", `0`);
    }

    return this.apiService.upload<any>(
      `${this.invoicesEndpoint}/create`,
      formData,
    );
  }

  fetchInvoice(companyServiceId?: string): Observable<InvoiceDetail[]> {
    return this.apiService.get<InvoiceDetail[]>(
      `${this.invoicesEndpoint}/get-invoice/company-services/${companyServiceId}`,
    );
  }

  fetchInvoiceById(id?: string | number): Observable<InvoiceDetail[]> {
    return this.apiService.get<InvoiceDetail[]>(
      `${this.invoicesEndpoint}/get-invoice/${id}`,
    );
  }

  fetchInvoiceUrl(
    companyServiceId?: string,
    invoiceId?: number | string,
    id?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.invoicesEndpoint}/download-invoice`,
      { companyServiceId, invoiceId, id },
    );
  }

  removeInvoice(id?: number | string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.invoicesEndpoint}/remove/${id}`,
    );
  }

  fetchAllInvoices(
    filter: InvoiceFilterRequest,
    pagination?: Pagination,
  ): Observable<InvoiceDetailResponse> {
    return this.apiService.post<InvoiceDetailResponse>(
      `${this.invoicesEndpoint}/fetchAll`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  fetchInvoicesWithPendingCollection(
    filter: InvoiceFilterRequest,
    pagination?: Pagination,
  ): Observable<InvoiceDetailResponse> {
    return this.apiService.post<InvoiceDetailResponse>(
      `${this.invoicesEndpoint}/fetch-pending-collection`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  sendInvoiceToClient(
    email: string,
    id: string | number,
    cc?: string,
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.invoicesEndpoint}/send-invoice-to-client`,
      { email, id, cc },
    );
  }

  sendInvoicePendingNotificationToClient(
    invoices: number | string[],
    filesMap: { [invoiceId: string]: File[] },
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    // Convert invoices to an array (handling both single number and array cases)
    const invoiceArray = Array.isArray(invoices) ? invoices : [invoices];
    formData.append("invoices", JSON.stringify(invoiceArray));

    // Append each file associated with the invoices
    invoiceArray.forEach((invoiceId) => {
      const idStr = invoiceId.toString();
      const files = filesMap[idStr];
      if (files) {
        files.forEach((file) => {
          formData.append(`files-${idStr}`, file, file.name);
        });
      }
    });

    return this.apiService.upload<string>(
      `${this.invoicesEndpoint}/send-invoice-pending-notification-to-client`,
      formData,
    );
  }

  sendOutstandingNotificationToClient(
    invoices: number[] | string[],
    file?: File | null,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    // Convert invoices to an array (handling both single number and array cases)
    const invoiceArray = Array.isArray(invoices) ? invoices : [invoices];
    formData.append("invoices", JSON.stringify(invoiceArray));

    // Append each file associated with the invoices
    if (file) {
      formData.append("file", file, file.name); // append ONCE, not per invoice
    }

    return this.apiService.upload<string>(
      `${this.invoicesEndpoint}/send-outstanding-notification-to-client`,
      formData,
    );
  }

  getUnAssignedCompanyServices(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.companyServiceEndpoint}/unassigned-services`,
      { filter, page: pagination?.currentPage, pageSize: pagination?.pageSize },
    );
  }

  editInvoice(
    invoice: InvoiceDetail,
    isSuperAdmin: boolean = false,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (invoice.file) {
      formData.append("file", invoice.file);
    }

    formData.append("invoiceId", `${invoice.id}`);
    formData.append("invoiceNumber", invoice.invoiceNumber ?? "");
    formData.append("invoiceDate", invoice.invoiceDate?.toISOString() ?? "");
    formData.append("dueDate", invoice.dueDate?.toISOString() ?? "");
    formData.append("trnNumber", invoice.transactionNumber ?? "");
    formData.append("terms", invoice.terms ?? "");
    if (invoice.isUSD) {
      formData.append("isUSD", `1`);
    } else {
      formData.append("isUSD", `0`);
    }

    formData.append("subject", invoice.subject ?? "");
    formData.append("companyServiceId", invoice.companyServiceId ?? "");
    formData.append("items", JSON.stringify(invoice.items));

    formData.append("companyName", invoice.company?.name ?? "");
    formData.append("companyAddress", invoice.company?.address ?? "");
    formData.append("companyId", invoice.company?.id ?? "");
    formData.append("preparedBy", invoice.preparedBy ?? "");
    formData.append("preparedByID", invoice.preparedByID ?? "");
    if (invoice.isForConsultancy) {
      formData.append("isForConsultancy", `1`);
      formData.append("consultancyId", invoice.consultancyId ?? "");
    } else {
      formData.append("isForConsultancy", `0`);
    }
    // if (isSuperAdmin) {
    //   return this.apiService.upload<any>(
    //     `${this.invoicesEndpoint}/edit-invoice`,
    //     formData,
    //   );
    // } else {
    //   return this.apiService.upload<any>(
    //     `${this.invoicesEndpoint}/edit-invoice-with-approval`,
    //     formData,
    //   );
    // }
    return this.apiService.upload<any>(
      `${this.invoicesEndpoint}/edit-invoice-with-approval`,
      formData,
    );
  }

  getAllCompanyServicesWithoutInvoice(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.invoicesEndpoint}/services-without-invoice`,
      { filter, page: pagination?.currentPage, pageSize: pagination?.pageSize },
    );
  }

  getAllCompanyServicesWithCompletedInvoice(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.invoicesEndpoint}/services-with-completed-invoice`,
      { filter, page: pagination?.currentPage, pageSize: pagination?.pageSize },
    );
  }

  updateInvoiceStatusAndRemarks(
    id: string,
    invoiceRemarks?: string,
    invoiceStatus?: Boolean,
    invoiceNumber?: string,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.put<CompanyServiceResponse>(
      `${this.invoicesEndpoint}/edit-service/${id}`,
      {
        invoiceRemarks,
        invoiceStatus,
        invoiceNumber,
      },
    );
  }

  fetchCreditNoteUrl(
    id?: number | string,
    invoiceId?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.creditNoteEndpoint}/download`,
      { id, invoiceId },
    );
  }

  fetchCreditNotes(invoiceId?: string): Observable<CreditNote[]> {
    return this.apiService.get<CreditNote[]>(
      `${this.creditNoteEndpoint}/fetch-credit-notes/${invoiceId}`,
    );
  }

  fetchNextCreditNoteNumber(): Observable<number> {
    return this.apiService.get<number>(
      `${this.creditNoteEndpoint}/get-next-credit-note`,
    );
  }

  sendCreditNoteToClient(
    email: string,
    id: string | number,
    cc?: string,
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.creditNoteEndpoint}/send-credit-note-to-client`,
      { email, id, cc },
    );
  }

  addCreditNote(
    creditNote: CreditNote,
    invoice?: InvoiceDetail,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (creditNote.file) {
      formData.append("file", creditNote.file);
    }
    formData.append("creditNoteNumber", creditNote.creditNoteNumber ?? "");
    formData.append("invoiceId", `${invoice?.id}`);
    formData.append("creditNoteDate", `${creditNote.creditNoteDate}`);
    formData.append("reason", creditNote.reason ?? "");
    if (creditNote.isUSD) {
      formData.append("isUSD", `1`);
    } else {
      formData.append("isUSD", `0`);
    }

    formData.append("items", JSON.stringify(creditNote.items));

    formData.append("preparedByID", creditNote.preparedByID ?? "");

    return this.apiService.upload<any>(
      `${this.creditNoteEndpoint}/create`,
      formData,
    );
  }

  removeCreditNote(id?: number | string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.creditNoteEndpoint}/remove/${id}`,
    );
  }

  editCreditNote(
    creditNote: CreditNote,
    invoiceId?: string | number,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (creditNote.file) {
      formData.append("file", creditNote.file);
    }

    formData.append("creditNoteId", `${creditNote.id}`);
    formData.append("creditNoteDate", `${creditNote.creditNoteDate}`);

    if (creditNote.isUSD) {
      formData.append("isUSD", `1`);
    } else {
      formData.append("isUSD", `0`);
    }

    formData.append("reason", creditNote.reason ?? "");
    formData.append("items", JSON.stringify(creditNote.items));

    formData.append("invoiceId", `${invoiceId}`);
    formData.append("preparedByID", creditNote.preparedByID ?? "");

    return this.apiService.upload<any>(
      `${this.creditNoteEndpoint}/edit-credit-note`,
      formData,
    );
  }

  fetchAllCreditNotes(
    filter: CreditNoteFilterRequest,
    pagination?: Pagination,
  ): Observable<CreditNotelResponse> {
    return this.apiService.post<CreditNotelResponse>(
      `${this.creditNoteEndpoint}/fetch-credit-notes`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  fetchReceipts(invoiceId?: string): Observable<Receipt[]> {
    return this.apiService.get<Receipt[]>(
      `${this.receiptEndPoint}/fetch-receipts/${invoiceId}`,
    );
  }

  removeReceipt(id?: number | string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.receiptEndPoint}/remove/${id}`,
    );
  }

  addReceipt(receipt: Receipt): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (receipt.file) {
      formData.append("file", receipt.file);
    }
    formData.append("invoiceId", `${receipt.invoiceId}`);
    formData.append("type", `${receipt.paymentMethod}`);
    formData.append("date", `${receipt.date?.toISOString()}`);

    if (receipt.chequeDate) {
      formData.append("chequeDate", `${receipt.chequeDate?.toISOString()}`);
    }
    if (receipt.bank) {
      formData.append("bank", `${receipt.bank}`);
    }
    if (receipt.chequeNumber) {
      formData.append("chequeNumber", `${receipt.chequeNumber}`);
    }

    formData.append("being", `${receipt.being}`);
    formData.append("number", `${receipt.number}`);

    formData.append("amount", `${receipt.invoiceAmount}`);
    formData.append("employeeId", `${receipt.employee?.id}`);

    return this.apiService.upload<any>(
      `${this.receiptEndPoint}/create-receipt`,
      formData,
    );
  }

  editReceipt(receipt: Receipt): Observable<HttpEvent<any>> {
    const formData = new FormData();
    if (receipt.file) {
      formData.append("file", receipt.file);
    }
    formData.append("id", `${receipt.id}`);
    formData.append("type", `${receipt.paymentMethod}`);
    formData.append("date", `${receipt.date?.toISOString()}`);

    formData.append("being", `${receipt.being}`);
    if (receipt.chequeDate) {
      formData.append("chequeDate", `${receipt.chequeDate?.toISOString()}`);
    }
    if (receipt.bank) {
      formData.append("bank", `${receipt.bank}`);
    }
    if (receipt.chequeNumber) {
      formData.append("chequeNumber", `${receipt.chequeNumber}`);
    }

    formData.append("amount", `${receipt.invoiceAmount}`);
    formData.append("employeeId", `${receipt.employee?.id}`);

    return this.apiService.upload<any>(
      `${this.receiptEndPoint}/edit-receipt`,
      formData,
    );
  }

  fetchReceiptUrl(
    invoiceId?: number | string,
    id?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.receiptEndPoint}/download-receipt`,
      { invoiceId, id },
    );
  }

  fetchNextReceiptNumber(): Observable<number> {
    return this.apiService.get<number>(
      `${this.receiptEndPoint}/get-next-receipt`,
    );
  }

  sendReceiptToClient(
    email: string,
    invoiceId: string | number,
    id: string | number,
    cc?: string,
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.receiptEndPoint}/send-receipt-to-client`,
      { email, invoiceId, id, cc },
    );
  }

  getSchedulesOfEmployee(
    filter: ScheduleFilterRequest,
  ): Observable<ScheduleExportResponse> {
    return this.apiService.post<ScheduleExportResponse>(
      `${this.schedule}/get-employee-work-schedules`,
      {
        filter,
      },
    );
  }

  getEmployeeSchedulesByDate(
    employeeId: string,
    selectedDate: Date,
  ): Observable<Schedule[]> {
    return this.apiService.post<Schedule[]>(
      `${this.schedule}/employee-schedule-by-date`,
      { employeeId, date: selectedDate.toISOString() },
    );
  }

  addReceiptWithMultipleInvoices(receipt: Receipt): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (receipt.file) {
      formData.append("file", receipt.file);
    }
    formData.append("invoiceId", `${receipt.invoiceId}`);
    formData.append("invoices", JSON.stringify(receipt.invoices));
    formData.append("type", `${receipt.paymentMethod}`);
    formData.append("date", `${receipt.date?.toISOString()}`);

    if (receipt.chequeDate) {
      formData.append("chequeDate", `${receipt.chequeDate?.toISOString()}`);
    }
    if (receipt.bank) {
      formData.append("bank", `${receipt.bank}`);
    }
    if (receipt.chequeNumber) {
      formData.append("chequeNumber", `${receipt.chequeNumber}`);
    }

    formData.append("being", `${receipt.being}`);
    formData.append("number", `${receipt.number}`);

    formData.append("amount", `${receipt.invoiceAmount}`);
    formData.append("employeeId", `${receipt.employee?.id}`);

    return this.apiService.upload<any>(
      `${this.receiptEndPoint}/create-receipt-with-multiple-invoices`,
      formData,
    );
  }

  editReceiptWithMultipleInvoices(
    receipt: Receipt,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    if (receipt.file) {
      formData.append("file", receipt.file);
    }
    formData.append("receiptId", `${receipt.id}`);
    formData.append("invoices", JSON.stringify(receipt.invoices));
    formData.append("type", `${receipt.paymentMethod}`);
    formData.append("date", `${receipt.date?.toISOString()}`);

    formData.append("being", `${receipt.being}`);
    if (receipt.chequeDate) {
      formData.append("chequeDate", `${receipt.chequeDate?.toISOString()}`);
    }
    if (receipt.bank) {
      formData.append("bank", `${receipt.bank}`);
    }
    if (receipt.chequeNumber) {
      formData.append("chequeNumber", `${receipt.chequeNumber}`);
    }
    formData.append("employeeId", `${receipt.employee?.id}`);

    return this.apiService.upload<any>(
      `${this.receiptEndPoint}/edit-receipt-with-multiple-invoices`,
      formData,
    );
  }

  removeReceiptWithMultipleInvoices(
    id?: number | string,
  ): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.receiptEndPoint}/remove-receipt-with-multiple-invoices/${id}`,
    );
  }

  fetchAllReceiptsByCompany(
    filter: ReceiptFilterRequest,
    pagination?: Pagination,
  ): Observable<Receipt[]> {
    return this.apiService.post<Receipt[]>(
      `${this.receiptEndPoint}/company/fetchAll`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  sendReceiptToClientWithMultipleInvoices(
    email: string,
    id: string | number,
    cc?: string,
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.receiptEndPoint}/send-receipt-to-client-with-multiple-invoices`,
      { email, id, cc },
    );
  }

  fetchNextProposalNumber(): Observable<number> {
    return this.apiService.get<number>(
      `${this.proposalEndpoint}/get-next-proposal`,
    );
  }

  addProposal(
    proposal: Proposal,
    isFromLead: Boolean = false,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    if (proposal.file) {
      formData.append("file", proposal.file);
    }
    if (isFromLead) {
      formData.append("leadId", `${proposal.companyId}`);
    } else {
      formData.append("companyId", `${proposal.companyId}`);
    }
    formData.append("version", "v2");

    for (const [key, value] of Object.entries(proposal)) {
      if (
        key === "file" ||
        key === "companyId" ||
        key === "leadId" ||
        key === "version"
      )
        continue;
      if (value !== null && value !== undefined) {
        if (
          key === "proposalDate" ||
          key === "draftDueDate" ||
          key === "finalDueDate" ||
          key === "planningDueDate" ||
          key === "fieldworkDueDate"
        ) {
          formData.append(key, (value as Date).toISOString());
        } else if (
          key === "items" ||
          ((key === "workDetails" || key === "otherItems") &&
            proposal.proposalType?.toLowerCase() === "accounting")
        ) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      }
    }

    return this.apiService.upload<any>(
      `${this.proposalEndpoint}/create-proposal`,
      formData,
    );
  }

  editProposal(proposal: Proposal): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (proposal.file) {
      formData.append("file", proposal.file);
    }
    formData.append("version", "v2");
    formData.append("proposalId", `${proposal.id}`);

    for (const [key, value] of Object.entries(proposal)) {
      if (key === "file" || key === "version" || key === "id") continue;
      if (value !== null && value !== undefined) {
        if (
          key === "proposalDate" ||
          key === "draftDueDate" ||
          key === "finalDueDate" ||
          key === "planningDueDate" ||
          key === "fieldworkDueDate"
        ) {
          formData.append(key, (value as Date).toISOString());
        } else if (
          key === "items" ||
          ((key === "workDetails" || key === "otherItems") &&
            proposal.proposalType?.toLowerCase() === "accounting")
        ) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      }
    }

    return this.apiService.upload<any>(
      `${this.proposalEndpoint}/edit-proposal`,
      formData,
    );
  }

  reuploadProposal(proposal: Proposal): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (proposal.file) {
      formData.append("file", proposal.file);
    }

    for (const [key, value] of Object.entries(proposal)) {
      if (key === "file" || key === "version" || key === "id") continue;
      if (value !== null && value !== undefined) {
        if (
          key === "proposalDate" ||
          key === "draftDueDate" ||
          key === "finalDueDate" ||
          key === "planningDueDate" ||
          key === "fieldworkDueDate"
        ) {
          formData.append(key, (value as Date).toISOString());
        } else if (
          key === "items" ||
          ((key === "workDetails" || key === "otherItems") &&
            proposal.proposalType?.toLowerCase() === "accounting")
        ) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      }
    }
    formData.append("proposalId", `${proposal.id}`);
    formData.append("version", "v2");

    return this.apiService.upload<any>(
      `${this.proposalEndpoint}/re-upload-proposal`,
      formData,
    );
  }

  uploadProposal(
    proposal: Proposal,
    isFromLead: Boolean = false,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (proposal.file) {
      formData.append("file", proposal.file);
    }
    if (isFromLead) {
      formData.append("leadId", `${proposal.companyId}`);
    } else {
      formData.append("companyId", `${proposal.companyId}`);
    }

    formData.append("version", "v2");

    for (const [key, value] of Object.entries(proposal)) {
      if (
        key === "file" ||
        key === "companyId" ||
        key === "leadId" ||
        key === "version"
      )
        continue;
      if (value !== null && value !== undefined) {
        if (
          key === "proposalDate" ||
          key === "draftDueDate" ||
          key === "finalDueDate" ||
          key === "planningDueDate" ||
          key === "fieldworkDueDate"
        ) {
          formData.append(key, (value as Date).toISOString());
        } else if (
          key === "items" ||
          ((key === "workDetails" || key === "otherItems") &&
            proposal.proposalType?.toLowerCase() === "accounting")
        ) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      }
    }

    return this.apiService.upload<any>(
      `${this.proposalEndpoint}/upload-proposal`,
      formData,
    );
  }

  fetchAllProposals(
    filter: ProposalFilterRequest,
    pagination?: Pagination,
  ): Observable<Proposal[]> {
    return this.apiService.post<Proposal[]>(
      `${this.proposalEndpoint}/fetchAll`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  removeProposal(id?: number | string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.proposalEndpoint}/remove/${id}`,
    );
  }

  fetchProposalUrl(
    companyId?: number | string,
    id?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.proposalEndpoint}/download-proposal`,
      { companyId, id },
    );
  }

  uploadSignedProposal(
    companyServiceIds: string[],
    proposal?: Proposal,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (proposal?.file) {
      formData.append("file", proposal.file);
    }

    formData.append("proposalId", `${proposal?.id}`);
    formData.append("companyServiceIds", JSON.stringify(companyServiceIds));

    return this.apiService.upload<any>(
      `${this.proposalEndpoint}/upload-signed-proposal`,
      formData,
    );
  }

  deleteProposalService(
    proposalId?: number | string,
    companyServiceId?: string,
  ): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>(
      `${this.proposalEndpoint}/delete-proposal-service`,
      { proposalId, companyServiceId },
    );
  }

  fetchProposalServices(
    proposalId?: number | string,
  ): Observable<CompanyService[]> {
    return this.apiService.get<CompanyService[]>(
      `${this.proposalEndpoint}/fetch-proposal-services/${proposalId}`,
    );
  }

  fetchSignedProposalUrl(
    proposalId?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.proposalEndpoint}/download-signed-proposal`,
      { proposalId },
    );
  }

  fetchSignedProposalUrlByCompanyService(
    companyServiceId?: number | string,
  ): Observable<{ url: string; isProforma?: boolean }> {
    return this.apiService.post<{ url: string; isProforma?: boolean }>(
      `${this.proposalEndpoint}/download-signed-proposal-by-company-service`,
      { companyServiceId },
    );
  }

  getAllCompanyServicesOfCompany(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.companyServiceEndpoint}/services-of-company`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  sendProposalToClient(
    email: string,
    id: string | number,
    cc?: string,
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.proposalEndpoint}/send-proposal-email`,
      { email, id, cc },
    );
  }

  updateProposalStatus(proposal?: Proposal): Observable<string> {
    return this.apiService.post<string>(
      `${this.proposalEndpoint}/update-proposal-status`,
      {
        id: proposal?.id,
        status: proposal?.status,
        remarks: proposal?.remarks,
      },
    );
  }

  updateProposalClientStatus(proposal?: Proposal): Observable<string> {
    return this.apiService.post<string>(
      `${this.proposalEndpoint}/update-proposal-client-status`,
      {
        id: proposal?.id,
        clientStatus: proposal?.clientStatus,
        clientRemarks: proposal?.clientRemarks,
      },
    );
  }

  getCompanyServiceById(id: string): Observable<CompanyServiceResponse> {
    return this.apiService.get<CompanyServiceResponse>(
      `${this.companyServiceEndpoint}/service/${id}`,
    );
  }

  getCompanyServiceActivityLog(
    companyServiceId?: string,
  ): Observable<CompanyServiceActivityLog[]> {
    return this.apiService.get<CompanyServiceActivityLog[]>(
      `${this.companyServiceEndpoint}/activity-log/${companyServiceId}`,
    );
  }

  getAllCompanyServicesToCreate(): Observable<CompanyServiceResponse> {
    return this.apiService.get<CompanyServiceResponse>(
      `${this.cronJobEndpoint}/get-vat-services-on-expiry`,
    );
  }

  generateCompanyServices(
    companyServices: CompanyServiceRequest[],
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.cronJobEndpoint}/creaate-vat-services-on-expiry`,
      { services: companyServices },
    );
  }

  uploadReport(
    companyId?: string,
    companyServiceId?: string,
    description?: string,
    file?: File,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append("file", file ?? "");
    formData.append("companyId", companyId ?? "");
    formData.append("companyServiceId", companyServiceId ?? "");
    formData.append("description", description ?? "");

    return this.apiService.upload<any>(
      `${this.serviceReportsEndpoint}/upload`,
      formData,
    );
  }

  deleteReport(id?: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.serviceReportsEndpoint}/delete-file/${id}`,
    );
  }

  getReportDownloadUrlForService(
    companyId?: string,
    companyServiceId?: string,
    serviceReportId?: string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.serviceReportsEndpoint}/download`,
      { companyId, companyServiceId, serviceReportId },
    );
  }

  sendQrCodeReport(
    id?: string,
    email?: string,
    cc?: string,
    file?: File,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append("file", file ?? "");
    formData.append("id", id ?? "");
    formData.append("email", email ?? "");
    formData.append("cc", cc ?? "");

    return this.apiService.upload<any>(
      `${this.serviceReportsEndpoint}/send-qr-code-report`,
      formData,
    );
  }

  getReports(companyServiceId?: string): Observable<ServiceDocument[]> {
    return this.apiService.get<ServiceDocument[]>(
      `${this.serviceReportsEndpoint}/documents/${companyServiceId}`,
    );
  }

  enableOrDisableService(
    companyId?: string,
    categoryId?: string,
    enable?: Boolean,
  ): Observable<{ url: string }> {
    let action = enable ? "ENABLE" : "DISABLE";
    return this.apiService.post<{ url: string }>(`${this.endpoint}/service`, {
      companyId,
      categoryId,
      action,
    });
  }

  getServiceStatus(
    companyId?: string,
    categoryId?: string,
  ): Observable<{ isEnabled: boolean }> {
    return this.apiService.post<{ isEnabled: boolean }>(
      `${this.endpoint}/service-status`,
      {
        companyId,
        categoryId,
      },
    );
  }

  getServicesToTransfer(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.serviceTransferEndpoint}/services`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  transferServices(
    serviceIds: string[],
    employeeId: string,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.serviceTransferEndpoint}/reassign`,
      {
        serviceIds,
        employeeId,
      },
    );
  }

  fetchProposalByCompanyService(
    companyServiceId?: number | string,
  ): Observable<Proposal> {
    return this.apiService.post<Proposal>(
      `${this.proposalEndpoint}/fetch-proposal-by-company-service`,
      { companyServiceId },
    );
  }

  getCompanyServicesWithSchedules(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
    isInReview: Boolean = false,
  ): Observable<CompanyServiceResponse> {
    if (isInReview) {
      return this.apiService.post<CompanyServiceResponse>(
        `${this.companyServiceEndpoint}/services-in-review`,
        {
          filter,
          page: pagination?.currentPage,
          pageSize: pagination?.pageSize,
        },
      );
    } else {
      return this.apiService.post<CompanyServiceResponse>(
        `${this.serviceScheduleEndpoint}/list-services`,
        {
          filter,
          page: pagination?.currentPage,
          pageSize: pagination?.pageSize,
        },
      );
    }
  }

  cancelCompanyService(
    service?: CompanyService,
  ): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>(
      `${this.companyServiceEndpoint}/cancel-service`,
      { cancelled: !service?.cancelled, id: service?.id },
    );
  }

  fetchProposalForMarketingAdmin(
    filter: ProposalFilterRequest,
    pagination?: Pagination,
  ): Observable<Proposal[]> {
    return this.apiService.post<Proposal[]>(
      `${this.proposalEndpoint}/fetch-proposals-for-marketing-admin`,
      {
        filter,
        page: pagination?.currentPage,
        pageSize: pagination?.pageSize,
      },
    );
  }

  fetchProposalById(id?: number | string): Observable<Proposal> {
    return this.apiService.post<Proposal>(
      `${this.proposalEndpoint}/fetch-proposal-by-id`,
      { id },
    );
  }

  getProposalSendLog(proposalId: string): Observable<ProposalSendLog[]> {
    return this.apiService.get<ProposalSendLog[]>(
      `${this.proposalEndpoint}/send-log/${proposalId}`,
    );
  }

  logProposalActivity(
    proposalId: string | number,
    payload: LogActivityResult,
  ): Observable<any> {
    return this.apiService.post<any>(`${this.proposalEndpoint}/log-followup`, {
      proposalId,
      ...payload,
    });
  }

  sendProposalFollowUpEmail(
    proposalId: number | string,
    payload: { email: string; cc: string; notes: string },
  ) {
    return this.apiService.post<any>(
      `${this.proposalEndpoint}/send-followup-email`,
      {
        proposalId,
        ...payload,
      },
    );
  }

  referService(
    companyServiceId: string,
    employeeIds: string[],
    message: string,
  ): Observable<{ message: string; referrals: ServiceReferral[] }> {
    return this.apiService.post(`${this.referralEndpoint}/refer-service`, {
      employeeIds,
      message,
      companyServiceId,
    });
  }

  getServiceReferrals(
    companyServiceId: string,
  ): Observable<{ referrals: ServiceReferral[] }> {
    return this.apiService.get(
      `${this.referralEndpoint}/referred-services/${companyServiceId}`,
    );
  }

  removeReferral(companyServiceId: string): Observable<{ message: string }> {
    return this.apiService.post(
      `${this.referralEndpoint}/referred-services/remove`,
      { companyServiceId },
    );
  }

  getAllServicesReferred(
    page: number,
    limit: number,
    filter: ServiceFilterRequest,
  ): Observable<ReferredServicesResponse> {
    return this.apiService.post(
      `${this.referralEndpoint}/all-referred-services`,
      { params: { page: page.toString(), limit: limit.toString() }, filter },
    );
  }

  getServiceStatuses(types?: string[], names?: string[]): Observable<Status[]> {
    const params: Record<string, string> = {};

    if (types && types.length > 0) {
      params["types"] = types.join(",");
    }
    if (names && names.length > 0) {
      params["names"] = names.join(",");
    }

    return this.apiService.get<Status[]>(
      `${this.serviceUrl}/service/statuses/all`,
      params,
    );
  }

  generatePaymentLink(
    invoiceId: number | string,
  ): Observable<{ url: string; expiresAt: string }> {
    return this.apiService.post(
      `${this.paymentEndpoint}/invoices/${invoiceId}/payment-link`,
      {},
    );
  }

  sendPaymentLinkToClient(
    email: string,
    id: string | number,
    paymentLink: string,
    cc?: string,
  ): Observable<string> {
    return this.apiService.post<string>(
      `${this.paymentEndpoint}/send-payment-link-to-client`,
      { email, id, cc, paymentLink },
    );
  }

  // ADD to CompanyManager (next to addReceiptWithMultipleInvoices).
  // Also add: import { MissingFileReceipt, OpenInvoice } from "../../model/bank-statement";
  // Adjust apiService.get / apiService.post to whatever your ApiService exposes.

  parseBankStatement(file: File, bank: string): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("bank", bank);
    return this.apiService.upload<any>(
      `${this.receiptEndPoint}/statement/parse`,
      formData,
    );
  }

  searchOpenInvoices(q: string): Observable<OpenInvoice[]> {
    return this.apiService.get<OpenInvoice[]>(
      `${this.receiptEndPoint}/statement/open-invoices?q=${encodeURIComponent(q)}`,
    );
  }

  commitStatementReceipts(payload: any): Observable<any> {
    return this.apiService.post<any>(
      `${this.receiptEndPoint}/statement/commit`,
      payload,
    );
  }

  uploadReceiptFile(
    receiptId: number | string,
    file: File,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append("file", file);
    return this.apiService.upload<any>(
      `${this.receiptEndPoint}/upload-receipt-file/${receiptId}`,
      formData,
    );
  }

  fetchReceiptsMissingFiles(): Observable<MissingFileReceipt[]> {
    return this.apiService.get<MissingFileReceipt[]>(
      `${this.receiptEndPoint}/statement/missing-files`,
    );
  }

  listEditRequests(params: any) {
    return this.apiService.get<any>(
      `${this.invoicesEndpoint}/edit-requests`,
      params,
    );
  }

  getEditRequest(id: string) {
    return this.apiService.get<any>(
      `${this.invoicesEndpoint}/edit-requests/${id}`,
    );
  }
  approveEditRequest(id: string, note?: string) {
    return this.apiService.post<any>(
      `${this.invoicesEndpoint}/edit-requests/${id}/approve`,
      { note },
    );
  }
  rejectEditRequest(id: string, note: string) {
    return this.apiService.post<any>(
      `${this.invoicesEndpoint}/edit-requests/${id}/reject`,
      { note },
    );
  }
  cancelEditRequest(id: string) {
    return this.apiService.post<any>(
      `${this.invoicesEndpoint}/edit-requests/${id}/cancel`,
      {},
    );
  }
}
