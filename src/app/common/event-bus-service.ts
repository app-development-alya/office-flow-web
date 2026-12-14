import { Injectable } from "@angular/core";
import { Subject } from "rxjs";

@Injectable({ providedIn: "root" })
export class EventBusService {
  private eventSubject = new Subject<{ type: string; payload?: any }>();

  emit(event: { type: string; payload?: any }) {
    this.eventSubject.next(event);
  }

  on(eventType: string, callback: (payload?: any) => void) {
    return this.eventSubject.subscribe((event) => {
      if (event.type === eventType) {
        callback(event.payload);
      }
    });
  }
}
