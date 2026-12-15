import {
  APP_INITIALIZER,
  ApplicationConfig,
  importProvidersFrom,
} from "@angular/core";
import { provideAnimations } from "@angular/platform-browser/animations";
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
} from "@angular/common/http";

import {
  provideRouter,
  RouteReuseStrategy,
  withEnabledBlockingInitialNavigation,
  withHashLocation,
  withInMemoryScrolling,
  withRouterConfig,
  withViewTransitions,
} from "@angular/router";

import { DropdownModule, SidebarModule } from "@coreui/angular";
import { IconSetService } from "@coreui/icons-angular";
import { routes } from "./app.routes";
import { AuthInterceptor } from "../app/common/auth.interceptor";
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from "@angular/material/core";

import { CustomDateAdapter } from "./common/date.format";
import { initializeApp, provideFirebaseApp } from "@angular/fire/app";
import { getMessaging, provideMessaging } from "@angular/fire/messaging";
import { environment } from "../app/environments/environment";
import { CustomReuseStrategy } from "../app/common/route-reuse-strategy";
import { BrandingService } from "./common/services/branding-service";
import { firebaseEnabled } from "./common/fcm-service";
import { LocationStrategy, HashLocationStrategy } from "@angular/common";

export const APP_DATE_FORMATS = {
  parse: {
    dateInput: "dd/MM/yyyy",
  },
  display: {
    dateInput: "dd/MM/yyyy",
    monthYearLabel: "MMM yyyy",
    dateA11yLabel: "dd/MM/yyyy",
    monthYearA11yLabel: "MMMM yyyy",
  },
};

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: APP_INITIALIZER,
      useFactory: (brandingService: BrandingService) => () =>
        brandingService.load(),
      deps: [BrandingService],
      multi: true,
    },
    provideRouter(
      routes,
      withRouterConfig({
        onSameUrlNavigation: "ignore",
      }),
      withInMemoryScrolling({
        scrollPositionRestoration: "top",
        anchorScrolling: "enabled",
      }),
      withEnabledBlockingInitialNavigation(),
      withViewTransitions(),
      withHashLocation()
    ),
    importProvidersFrom(SidebarModule, DropdownModule),
    IconSetService,
    provideAnimations(),
    provideHttpClient(withInterceptorsFromDi()),
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
    { provide: MAT_DATE_LOCALE, useValue: "en-GB" },
    { provide: DateAdapter, useClass: CustomDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS },
    ...(firebaseEnabled
      ? [
          provideFirebaseApp(() => initializeApp(environment.firebaseConfig)),
          provideMessaging(() => getMessaging()),
        ]
      : []),
    { provide: RouteReuseStrategy, useClass: CustomReuseStrategy },
    { provide: LocationStrategy, useClass: HashLocationStrategy },
  ],
};
