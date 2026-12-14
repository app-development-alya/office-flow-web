import { Component, HostListener } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { SearchService } from "../search-service";
import { SearchItem } from "../../../../model/search-item";
import { debounceTime, distinctUntilChanged } from "rxjs";
import { CommonModule } from "@angular/common";

@Component({
  selector: "app-search",
  templateUrl: "./search.component.html",
  styleUrls: ["./search.component.scss"],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
})
export class SearchComponent {
  searchControl = new FormControl("");
  results: SearchItem[] = [];

  constructor(private searchService: SearchService) {
    this.searchControl.valueChanges
      .pipe(debounceTime(0), distinctUntilChanged())
      .subscribe((query) => {
        this.results = query?.trim() ? this.searchService.search(query) : [];
      });
  }

  selectResult(result: SearchItem): void {
    this.searchService.navigateToResult(result);
    this.searchControl.setValue("");
    this.results = [];
  }

  clearSearch(): void {
    this.searchControl.setValue("");
    this.results = [];
  }

  // HostListener to detect clicks outside the search container
  @HostListener("document:click", ["$event"])
  onSearchContainerClick(event: MouseEvent): void {
    const searchContainer = document.querySelector(".search-container");
    if (searchContainer && !searchContainer.contains(event.target as Node)) {
      this.results = [];
    }
  }
}
