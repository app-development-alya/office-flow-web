import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InvoiceEditStatusModalComponent } from './invoice-edit-status-modal.component';

describe('InvoiceEditStatusModalComponent', () => {
  let component: InvoiceEditStatusModalComponent;
  let fixture: ComponentFixture<InvoiceEditStatusModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvoiceEditStatusModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InvoiceEditStatusModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
