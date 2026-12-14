import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServicesCompletedInvoiceComponent } from './services-completed-invoice.component';

describe('ServicesCompletedInvoiceComponent', () => {
  let component: ServicesCompletedInvoiceComponent;
  let fixture: ComponentFixture<ServicesCompletedInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServicesCompletedInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServicesCompletedInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
