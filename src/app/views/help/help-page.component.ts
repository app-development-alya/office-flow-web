import { CommonModule } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { Component, OnInit, inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MarkdownPipe } from "../markdown.pipe";
import { AuthService } from "../auth/auth.service";
import { guideForRole } from "./help-filter";

/**
 * Shows a help document from src/assets/help/<route data.doc>.md,
 * keeping only the parts meant for the signed-in user's role.
 */
@Component({
  selector: "app-help-page",
  standalone: true,
  imports: [CommonModule, MatProgressBarModule, MarkdownPipe],
  templateUrl: "./help-page.component.html",
  styleUrl: "./help-page.component.scss",
})
export class HelpPageComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  content: string | null = null;
  isLoading = true;
  error: string | null = null;

  ngOnInit(): void {
    const doc = this.route.snapshot.data["doc"];
    const role = this.authService.getUser()?.role;
    this.http
      .get(`assets/help/${doc}.md`, { responseType: "text" })
      .subscribe({
        next: (text) => {
          this.content = guideForRole(text, role);
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
          this.error = "This page could not be loaded. Please try again.";
        },
      });
  }
}
