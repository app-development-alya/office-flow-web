import { Component, Inject } from "@angular/core";
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
} from "@angular/material/dialog";
import { MatIcon } from "@angular/material/icon";
import { MatProgressBar } from "@angular/material/progress-bar";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { NgxDocViewerModule } from "ngx-doc-viewer";
import { Resource } from "../../../app/model/resource";

@Component({
  selector: "app-document-viewer",
  standalone: true,
  imports: [
    MatDialogContent,
    MatDialogActions,
    NgxDocViewerModule,
    MatIcon,
    MatProgressBar,
    MatProgressSpinner,
  ],
  templateUrl: "./document-viewer.component.html",
  styleUrl: "./document-viewer.component.scss",
})
export class DocumentViewerComponent {
  url: string;
  isPDF = false;
  isLoading = true;
  constructor(@Inject(MAT_DIALOG_DATA) public data: Resource) {
    this.url = data.publicUrl ?? "";
    this.isPDF = data.extension?.toLocaleLowerCase() == "pdf";
  }

  onViewerLoaded() {
    this.isLoading = false;
  }

  onViewerError() {
    this.isLoading = false;
  }
}
