import { Injectable } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  CanActivate,
  CanActivateChild,
  UrlTree,
} from "@angular/router";
import { AuthService } from "./views/auth/auth.service";
import { User } from "./model/user";

@Injectable({
  providedIn: "root",
})
export class LoginActivate implements CanActivate, CanActivateChild {
  constructor(private router: Router, private authService: AuthService) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean | UrlTree {
    const user: User | undefined = this.authService.getUser();
    const role = user?.role?.toLowerCase();

    if (!role) {
      return this.router.parseUrl("login");
    } else {
      const expectedRoles: string[] = next.data["expectedRole"] as string[];
      if (expectedRoles?.includes(role)) {
        return true;
      } else {
        const homeRoles = [
          "superadmin",
          "admin",
          "employee",
          "proadmin",
          "accountingadmin",
          "restrictedadmin",
          "restrictedemployee",
        ];
        if (homeRoles.includes(role)) {
          return this.router.parseUrl("/home");
        } else if (role === "user" || role === "consultant") {
          return this.router.parseUrl("/page500");
        } else {
          return this.router.parseUrl("/login");
        }
      }
    }
  }

  canActivateChild(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean | UrlTree {
    return this.canActivate(next, state);
  }
}
