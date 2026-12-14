import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InvoiceAnalyticsDashboardComponent } from './invoice-analytics-dashboard.component';

describe('InvoiceAnalyticsDashboardComponent', () => {
  let component: InvoiceAnalyticsDashboardComponent;
  let fixture: ComponentFixture<InvoiceAnalyticsDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvoiceAnalyticsDashboardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InvoiceAnalyticsDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
