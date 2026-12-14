import { ComponentRef, Injectable } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  RouteReuseStrategy,
  DetachedRouteHandle,
  UrlSegment,
} from "@angular/router";

@Injectable({
  providedIn: "root",
})
export class CustomReuseStrategy implements RouteReuseStrategy {
  shouldReUseListServices = false;
  storedHandles: { [key: string]: DetachedRouteHandle } = {};

  shouldDetach(route: ActivatedRouteSnapshot): boolean {
    return route.data["reuseRoute"] || this.shouldReUseListServices;
  }

  store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle): void {
    const id = this.createIdentifier(route);
    if (route.data["reuseRoute"] || this.shouldReUseListServices) {
      this.storedHandles[id] = handle;
    }
  }

  shouldAttach(route: ActivatedRouteSnapshot): boolean {
    if (
      route.data["reuseRoute"] == false &&
      this.shouldReUseListServices == false
    ) {
      return false;
    }
    const id = this.createIdentifier(route);
    const handle = this.storedHandles[id];
    const canAttach = !!route.routeConfig && !!handle;
    return canAttach;
  }

  retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle {
    const id = this.createIdentifier(route);
    if (!route.routeConfig || !this.storedHandles[id]) return {};
    return this.storedHandles[id];
  }

  shouldReuseRoute(
    future: ActivatedRouteSnapshot,
    curr: ActivatedRouteSnapshot
  ): boolean {
    if (
      curr.routeConfig?.path == "list-services" &&
      future.routeConfig?.path == "companies"
    ) {
      this.shouldReUseListServices = true;
    }

    if (
      curr.routeConfig?.path == "home" &&
      future.routeConfig?.path == "list-services"
    ) {
      this.shouldReUseListServices = false;
      return false;
    }

    return curr.routeConfig === future.routeConfig;
  }

  private createIdentifier(route: ActivatedRouteSnapshot) {
    const segments: UrlSegment[][] = route.pathFromRoot.map((r) => r.url);
    const subpaths = ([] as UrlSegment[])
      .concat(...segments)
      .map((segment) => segment.path);
    return segments.length + "-" + subpaths.join("/");
  }

  clearAllRouteCache(): void {
    this.shouldReUseListServices = false;
  }
}
