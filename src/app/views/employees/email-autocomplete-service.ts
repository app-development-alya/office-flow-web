// email-autocomplete.service.ts
import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable } from "rxjs";
import { tap, shareReplay, map } from "rxjs/operators";
import { EmployeeService } from "./employee.service";

@Injectable({
  providedIn: "root",
})
export class EmailAutocompleteService {
  private emailsCache$ = new BehaviorSubject<string[]>([]);
  private cacheLoaded = false;

  constructor(private employeeService: EmployeeService) {}

  loadEmails(): Observable<string[]> {
    if (this.cacheLoaded) {
      return this.emailsCache$.asObservable();
    }

    return this.employeeService.getEmployeeEmails().pipe(
      tap((response) => {
        this.emailsCache$.next(response.data);
        this.cacheLoaded = true;
      }),
      map((response) => response.data),
      shareReplay(1),
    );
  }

  filterEmails(value: string): string[] {
    const emails = this.emailsCache$.value;
    if (!value) return emails;

    const filterValue = value.toLowerCase();
    return emails.filter((email) => email.toLowerCase().includes(filterValue));
  }

  refreshCache(): Observable<string[]> {
    this.cacheLoaded = false;
    return this.loadEmails();
  }
}
