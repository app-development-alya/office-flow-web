// common/auth.interceptor.ts
import { Injectable } from "@angular/core";
import {
  HttpEvent,
  HttpInterceptor,
  HttpHandler,
  HttpRequest,
  HttpErrorResponse,
} from "@angular/common/http";
import { Observable, throwError, BehaviorSubject } from "rxjs";
import { catchError, switchMap, take, filter } from "rxjs/operators";
import { AuthService } from "../views/auth/auth.service";

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshTokenSubject: BehaviorSubject<any> = new BehaviorSubject<any>(
    null,
  );

  constructor(private authService: AuthService) {}

  private excludedUrls: string[] = [
    "auth/login",
    "auth/register",
    "auth/refresh-token",
    "public/questionnaire",
  ];

  intercept(
    request: HttpRequest<any>,
    next: HttpHandler,
  ): Observable<HttpEvent<any>> {
    if (this.isExcludedUrl(request.url)) {
      return next.handle(request);
    }

    let authReq = this.addAuthHeader(request);

    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          if (request.url.includes("auth/refresh-token")) {
            this.authService.navigatetoLogout();
            return throwError(() => error);
          }
          return this.handle401Error(request, next);
        }
        return throwError(() => error);
      }),
    );
  }

  private addAuthHeader(req: HttpRequest<any>): HttpRequest<any> {
    const accessToken = this.authService.getUser()?.accessToken;
    if (accessToken) {
      return req.clone({
        setHeaders: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
    }
    return req;
  }

  private handle401Error(
    request: HttpRequest<any>,
    next: HttpHandler,
  ): Observable<HttpEvent<any>> {
    if (this.isRefreshing) {
      return this.refreshTokenSubject.pipe(
        filter((token) => token != null),
        take(1),
        switchMap(() => next.handle(this.addAuthHeader(request))),
      );
    }

    this.isRefreshing = true;
    this.refreshTokenSubject.next(null);

    const refreshToken = this.authService.getUser()?.refreshToken;
    if (!refreshToken) {
      this.isRefreshing = false;
      this.authService.navigatetoLogout();
      return throwError(() => new Error("No refresh token"));
    }

    return this.authService.refreshToken(refreshToken).pipe(
      switchMap((newToken: any) => {
        const accessToken = newToken.token || newToken.accessToken;
        if (!accessToken) {
          this.isRefreshing = false;
          this.refreshTokenSubject.next(null);
          this.authService.navigatetoLogout();
          return throwError(() => new Error("Invalid token response"));
        }

        // Save and retry
        this.authService.saveToken(accessToken);
        this.refreshTokenSubject.next(accessToken);
        this.isRefreshing = false;

        return next.handle(this.addAuthHeader(request));
      }),
      catchError((error) => {
        this.isRefreshing = false;
        this.refreshTokenSubject.next(null);
        this.authService.navigatetoLogout();
        return throwError(() => error);
      }),
    );
  }

  private isExcludedUrl(url: string): boolean {
    return this.excludedUrls.some((excludedUrl) => url.includes(excludedUrl));
  }
}
