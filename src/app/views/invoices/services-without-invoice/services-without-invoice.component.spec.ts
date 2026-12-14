import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServicesWithoutInvoiceComponent } from './services-without-invoice.component';

describe('ServicesWithoutInvoiceComponent', () => {
  let component: ServicesWithoutInvoiceComponent;
  let fixture: ComponentFixture<ServicesWithoutInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServicesWithoutInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServicesWithoutInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
