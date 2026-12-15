import { Component, inject } from '@angular/core';
import { FooterComponent } from '@coreui/angular';
import { BrandingService } from '../../../common/services/branding-service';

@Component({
    selector: 'app-default-footer',
    templateUrl: './default-footer.component.html',
    styleUrls: ['./default-footer.component.scss'],
    standalone: true,
})
export class DefaultFooterComponent extends FooterComponent {
  readonly branding = inject(BrandingService).branding;
  readonly year = new Date().getFullYear();

  constructor() {
    super();
  }
}
