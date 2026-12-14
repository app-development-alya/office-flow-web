import { Injectable } from "@angular/core";
import {
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpHeaders,
  HttpParams,
} from "@angular/common/http";
import { Observable, throwError } from "rxjs";
import { catchError, map } from "rxjs/operators";
import { environment } from "../environments/environment";

@Injectable({
  providedIn: "root",
})
export class ApiService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
    headers = headers.append("Content-Type", "application/json");

    // Add the timezone to headers
    let timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    headers = headers.append("locale", `${timeZone}`);
    return headers;
  }

  get<T>(endpoint: string, params?: any): Observable<T> {
    return this.http
      .get<T>(`${this.baseUrl}/${endpoint}`, {
        headers: this.getHeaders(),
        params: new HttpParams({ fromObject: params }),
      })
      .pipe(catchError(this.handleError));
  }

  post<T>(endpoint: string, body: any): Observable<T> {
    return this.http
      .post<T>(`${this.baseUrl}/${endpoint}`, body, {
        headers: this.getHeaders(),
      })
      .pipe(catchError(this.handleError));
  }

  upload<T>(endpoint: string, body: FormData): Observable<HttpEvent<T>> {
    const headers = new HttpHeaders(); // Headers specific for multipart can be set here

    return this.http
      .post<T>(`${this.baseUrl}/${endpoint}`, body, {
        headers,
        reportProgress: true,
        observe: "events",
      })
      .pipe(
        map((event) => {
          switch (event.type) {
            case HttpEventType.UploadProgress:
              // Calculate the progress percentage
              const percentDone = (event.loaded / (event.total || 1)) * 100;
              break;
            case HttpEventType.Response:
              // Handle the response from the server
              break;
          }
          return event;
        }),
        catchError(this.handleError),
      );
  }

  put<T>(endpoint: string, body: any): Observable<T> {
    return this.http
      .put<T>(`${this.baseUrl}/${endpoint}`, body, {
        headers: this.getHeaders(),
      })
      .pipe(catchError(this.handleError));
  }

  delete<T>(endpoint: string, params?: any): Observable<T> {
    return this.http
      .delete<T>(`${this.baseUrl}/${endpoint}`, {
        headers: this.getHeaders(),
        params: new HttpParams({ fromObject: params }),
      })
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = "Soemthing went wrong";
    if (error.error instanceof ErrorEvent) {
      // Client-side or network error
      errorMessage = `${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = error.error?.message || `${error.status}`;
    }
    return throwError(() => new Error(errorMessage));
  }

  // in ApiService, if not already present
  getBlob(url: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${url}`, {
      responseType: "blob",
    });
  }
}
