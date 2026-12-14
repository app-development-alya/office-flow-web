import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InvoiceEditRequestReviewComponent } from './invoice-edit-request-review.component';

describe('InvoiceEditRequestReviewComponent', () => {
  let component: InvoiceEditRequestReviewComponent;
  let fixture: ComponentFixture<InvoiceEditRequestReviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvoiceEditRequestReviewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InvoiceEditRequestReviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
