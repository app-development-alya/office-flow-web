import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InvoiceEditRequestsComponent } from './invoice-edit-requests.component';

describe('InvoiceEditRequestsComponent', () => {
  let component: InvoiceEditRequestsComponent;
  let fixture: ComponentFixture<InvoiceEditRequestsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvoiceEditRequestsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InvoiceEditRequestsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
