import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InvoicesPendingCollectionComponent } from './invoices-pending-collection.component';

describe('InvoicesPendingCollectionComponent', () => {
  let component: InvoicesPendingCollectionComponent;
  let fixture: ComponentFixture<InvoicesPendingCollectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvoicesPendingCollectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InvoicesPendingCollectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
