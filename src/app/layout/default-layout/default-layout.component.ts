import {
  ChangeDetectorRef,
  Component,
  HostListener,
  ViewEncapsulation,
  inject,
} from "@angular/core";
import {
  NavigationStart,
  Router,
  RouterLink,
  RouterOutlet,
} from "@angular/router";
import { NgScrollbar } from "ngx-scrollbar";

import { IconDirective } from "@coreui/icons-angular";
import {
  ContainerComponent,
  ShadowOnScrollDirective,
  SidebarBrandComponent,
  SidebarComponent,
  SidebarFooterComponent,
  SidebarHeaderComponent,
  SidebarNavComponent,
  SidebarToggleDirective,
  SidebarTogglerDirective,
  BreadcrumbRouterComponent,
  INavData,
} from "@coreui/angular";

import { DefaultFooterComponent, DefaultHeaderComponent } from "./";
import {
  navItemsForSuperAdmin,
  navItemsForAdmin,
  navItemsForAccountingAdmin,
  navItemsForEmployee,
  navItemsForPROAdmin,
  navItemsForRestrictedAdmin,
  navItemsForRestrictedEmployee,
  navItemsForUser,
  navItemsForReviewAdmin,
  navItemsForHRANDMarketingAdmin,
  navItemsForMarketingAdmin,
} from "./_nav";
import { AuthService } from "../../views/auth/auth.service";
import { CustomReuseStrategy } from "../../common/route-reuse-strategy";
import { DashboardService } from "../../views/home/dashboard.service";
import { Subscription } from "rxjs";
import { EventBusService } from "../../common/event-bus-service";
import { BrandingService } from "../../common/services/branding-service";

function isOverflown(element: HTMLElement) {
  return (
    element.scrollHeight > element.clientHeight ||
    element.scrollWidth > element.clientWidth
  );
}

@Component({
  selector: "app-dashboard",
  templateUrl: "./default-layout.component.html",
  styleUrls: ["./default-layout.component.scss"],
  standalone: true,
  imports: [
    SidebarComponent,
    SidebarHeaderComponent,
    SidebarBrandComponent,
    RouterLink,
    IconDirective,
    NgScrollbar,
    SidebarNavComponent,
    SidebarFooterComponent,
    SidebarToggleDirective,
    SidebarTogglerDirective,
    DefaultHeaderComponent,
    ShadowOnScrollDirective,
    ContainerComponent,
    RouterOutlet,
    DefaultFooterComponent,
  ],
  encapsulation: ViewEncapsulation.None,
})
export class DefaultLayoutComponent {
  private brandingService = inject(BrandingService);
  readonly branding = this.brandingService.branding;
  public navItems = navItemsForUser;
  leaveRequestCount?: string | number;
  generateServicesCount?: string | number;
  proposalInReviewCount?: string | number;
  private subscription: Subscription;
  serviceRequestCount?: string | number;

  // Sidebar submenu panel. Tracked by name because badge updates replace the item objects.
  private flyoutName?: string;
  private flyoutToggle?: Element;
  flyoutTop: number | null = null;
  flyoutBottom: number | null = null;
  flyoutMaxHeight: number | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private routerStratergy: CustomReuseStrategy,
    private dashboardService: DashboardService,
    private cdr: ChangeDetectorRef,
    private eventBus: EventBusService,
  ) {
    this.updateNavItems();
    this.subscription = new Subscription();
  }
  onScrollbarUpdate($event: any) {}

  ngOnInit(): void {
    this.brandingService.loadFull();
    this.subscription.add(
      this.eventBus.on("UPDATE_LEAVE_REQUEST_COUNT", () => {
        this.loadLeaveRequestStats();
      }),
    );

    this.subscription.add(
      this.eventBus.on("UPDATE_GENERATE_SERVICES_COUNT", () => {
        this.loadGenerateServicesStats();
      }),
    );
    this.subscription.add(
      this.eventBus.on("UPDATE_NAV_ITEMS", () => {
        this.updateNavItems();
      }),
    );

    this.subscription.add(
      this.eventBus.on("UPDATE_PROPOSAL_COUNT", () => {
        this.loadProposaltStats();
      }),
    );

    this.subscription.add(
      this.eventBus.on("UPDATE_SERVICE_REQUEST_COUNT", () => {
        this.loadServiceRequestStats();
      }),
    );

    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart && event.url == "/list-services") {
        this.routerStratergy.clearAllRouteCache();
      }
    });

    this.loadLeaveRequestStats();
    this.loadGenerateServicesStats();
    if (this.showProposalCount()) {
      this.loadProposaltStats();
      this.loadServiceRequestStats();
    }
  }

  showProposalCount(): boolean {
    return (
      this.authService.getUser()?.role?.toLowerCase() === "superadmin" ||
      this.authService.getUser()?.role?.toLowerCase() === "hr&marketingadmin" ||
      this.authService.getUser()?.role?.toLowerCase() === "proadmin" ||
      this.authService.getUser()?.role?.toLowerCase() === "accountingadmin" ||
      this.authService.getUser()?.role?.toLowerCase() === "marketingadmin"
    );
  }

  onNavItemClick(item: any) {}

  get flyoutItems(): INavData[] {
    if (!this.flyoutName) return [];
    return (
      this.navItems.find((item) => item.name === this.flyoutName)?.children ??
      []
    );
  }

  onNavClick(event: MouseEvent, isMobile: boolean) {
    if (isMobile) return; // small screens keep the inline submenu
    const toggle = (event.target as Element).closest(".nav-group-toggle");
    if (!toggle) return;

    // Rendered groups are in the same order as the nav items that have children.
    const index = Array.from(
      (event.currentTarget as Element).querySelectorAll(
        ":scope > c-sidebar-nav-group",
      ),
    ).indexOf(toggle.parentElement as Element);
    const name = this.navItems.filter((item) => item.children?.length)[index]
      ?.name;

    const wasOpen = !!name && name === this.flyoutName;
    this.closeFlyout();
    if (!name || wasOpen) return;

    const margin = 8;
    const rect = toggle.getBoundingClientRect();
    if (rect.top > window.innerHeight / 2) {
      // Lower half of the screen: grow upwards so the panel stays visible.
      this.flyoutBottom = Math.max(window.innerHeight - rect.bottom, margin);
      this.flyoutMaxHeight = window.innerHeight - this.flyoutBottom - margin;
    } else {
      this.flyoutTop = Math.max(rect.top, margin);
      this.flyoutMaxHeight = window.innerHeight - this.flyoutTop - margin;
    }
    this.flyoutName = name;
    this.flyoutToggle = toggle;
    toggle.classList.add("flyout-open");
  }

  onFlyoutClick(event: MouseEvent) {
    const link = (event.target as Element).closest(".nav-link");
    // Nested groups expand inside the panel; only real links close it.
    if (link && !link.classList.contains("nav-group-toggle")) {
      this.closeFlyout();
    }
  }

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as Element;
    if (!target.closest(".nav-flyout, .flyout-mode .nav-group-toggle")) {
      this.closeFlyout();
    }
  }

  @HostListener("document:keydown.escape")
  @HostListener("window:resize")
  closeFlyout() {
    this.flyoutToggle?.classList.remove("flyout-open");
    this.flyoutToggle = undefined;
    this.flyoutName = undefined;
    this.flyoutTop = null;
    this.flyoutBottom = null;
    this.flyoutMaxHeight = null;
  }

  loadLeaveRequestStats() {
    this.dashboardService.getLeaveRequsetStats().subscribe({
      next: (data) => {
        this.leaveRequestCount = data.leaveRequest;
        if (this.leaveRequestCount ?? 0 > 0) {
          this.updateLeaveRequestBadge(this.leaveRequestCount);
        } else {
          this.updateLeaveRequestBadge("");
        }
      },
      error: (error) => {},
    });
  }

  loadProposaltStats() {
    this.dashboardService.getProposalStats().subscribe({
      next: (data) => {
        this.proposalInReviewCount = data.proposalInReview;
        if (this.proposalInReviewCount ?? 0 > 0) {
          this.updateProposalBadge(this.proposalInReviewCount);
        } else {
          this.updateProposalBadge("");
        }
      },
      error: (error) => {},
    });
  }

  loadGenerateServicesStats() {
    this.dashboardService.getServicesToGenerateCount().subscribe({
      next: (data) => {
        this.generateServicesCount = data.servicesToGenerate;
        if (this.generateServicesCount ?? 0 > 0) {
          this.updateGenerateServicesBadge(this.generateServicesCount);
        } else {
          this.updateGenerateServicesBadge("");
        }
      },
      error: (error) => {},
    });
  }

  loadServiceRequestStats() {
    this.dashboardService.getServiceRequestStats().subscribe({
      next: (data) => {
        this.serviceRequestCount = data.serviceRequestCount;
        if (this.serviceRequestCount ?? 0 > 0) {
          this.updateServiceRequestBadge(this.serviceRequestCount);
        } else {
          this.updateServiceRequestBadge("");
        }
      },
      error: (error) => {},
    });
  }

  updateLeaveRequestBadge(count?: number | string) {
    const hrIndex = this.navItems.findIndex((item) => item.name === "HR");
    if (hrIndex !== -1) {
      const updatedHR = { ...this.navItems[hrIndex] };
      updatedHR.badge = { color: "danger", text: `${count}`, size: "100px" };

      const updatedChildren = updatedHR.children?.map((child) => {
        if (child.url === "/hr/leaves/manage/requests") {
          return {
            ...child,
            badge: { color: "danger", text: `${count}`, class: "badge-sm" },
          };
        }
        return child;
      });

      updatedHR.children = updatedChildren;
      this.navItems = [
        ...this.navItems.slice(0, hrIndex),
        updatedHR,
        ...this.navItems.slice(hrIndex + 1),
      ];
    }
  }

  updateGenerateServicesBadge(count?: number | string) {
    const clientsAndServicesIndex = this.navItems.findIndex(
      (item) => item.name === "Clients & Services",
    );

    if (clientsAndServicesIndex !== -1) {
      const updatedclientsAndServices = {
        ...this.navItems[clientsAndServicesIndex],
      };
      const updatedChildren = updatedclientsAndServices.children?.map(
        (child) => {
          if (child.url === "/generate-services") {
            return {
              ...child,
              badge: { color: "danger", text: `${count}`, class: "badge-sm" },
            };
          }
          return child;
        },
      );

      updatedclientsAndServices.children = updatedChildren;

      this.navItems = [
        ...this.navItems.slice(0, clientsAndServicesIndex),
        updatedclientsAndServices,
        ...this.navItems.slice(clientsAndServicesIndex + 1),
      ];
    }
  }

  updateProposalBadge(count?: number | string) {
    const proposalIndex = this.navItems.findIndex(
      (item) => item.name === "Proposals",
    );
    if (proposalIndex !== -1) {
      const updatedProposal = { ...this.navItems[proposalIndex] };
      updatedProposal.badge = {
        color: "danger",
        text: `${count}`,
        size: "100px",
      };
      this.navItems = [
        ...this.navItems.slice(0, proposalIndex),
        updatedProposal,
        ...this.navItems.slice(proposalIndex + 1),
      ];
    } else {
      const marketingIndex = this.navItems.findIndex(
        (item) => item.name === "Marketing",
      );
      const updatedMarketing = {
        ...this.navItems[marketingIndex],
      };
      const updatedChildren = updatedMarketing.children?.map((child) => {
        if (child.url === "/list-proposals") {
          return {
            ...child,
            badge: { color: "danger", text: `${count}`, class: "badge-sm" },
          };
        }
        return child;
      });

      updatedMarketing.children = updatedChildren;

      this.navItems = [
        ...this.navItems.slice(0, marketingIndex),
        updatedMarketing,
        ...this.navItems.slice(marketingIndex + 1),
      ];
    }
  }

  updateServiceRequestBadge(count?: number | string) {
    const serviceRequestIndex = this.navItems.findIndex(
      (item) => item.name === "Service Requests",
    );

    if (serviceRequestIndex !== -1) {
      const updatedProposal = { ...this.navItems[serviceRequestIndex] };
      updatedProposal.badge = {
        color: "danger",
        text: `${count}`,
        size: "100px",
      };
      this.navItems = [
        ...this.navItems.slice(0, serviceRequestIndex),
        updatedProposal,
        ...this.navItems.slice(serviceRequestIndex + 1),
      ];
    } else {
      const marketingIndex = this.navItems.findIndex(
        (item) => item.name === "Marketing",
      );
      const updatedMarketing = {
        ...this.navItems[marketingIndex],
      };
      const updatedChildren = updatedMarketing.children?.map((child) => {
        if (child.url === "/service-requests/list") {
          return {
            ...child,
            badge: { color: "danger", text: `${count}`, class: "badge-sm" },
          };
        }

        return child;
      });

      updatedMarketing.children = updatedChildren;

      this.navItems = [
        ...this.navItems.slice(0, marketingIndex),
        updatedMarketing,
        ...this.navItems.slice(marketingIndex + 1),
      ];
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  updateNavItems() {
    const role = this.authService.getUser()?.role;
    if (role?.toLowerCase() === "superadmin") {
      this.navItems = navItemsForSuperAdmin;
    } else if (role?.toLowerCase() === "admin") {
      this.navItems = navItemsForAdmin;
    } else if (role?.toLowerCase() === "employee") {
      this.navItems = navItemsForEmployee;
    } else if (role?.toLowerCase() === "proadmin") {
      this.navItems = navItemsForPROAdmin;
    } else if (role?.toLowerCase() === "accountingadmin") {
      this.navItems = navItemsForAccountingAdmin;
    } else if (role?.toLowerCase() === "restrictedadmin") {
      this.navItems = navItemsForRestrictedAdmin;
    } else if (role?.toLowerCase() === "restrictedemployee") {
      this.navItems = navItemsForRestrictedEmployee;
    } else if (role?.toLowerCase() === "reviewadmin") {
      this.navItems = navItemsForReviewAdmin;
    } else if (role?.toLowerCase() === "hr&marketingadmin") {
      this.navItems = navItemsForHRANDMarketingAdmin;
    } else if (role?.toLowerCase() === "marketingadmin") {
      this.navItems = navItemsForMarketingAdmin;
    }
  }
}
