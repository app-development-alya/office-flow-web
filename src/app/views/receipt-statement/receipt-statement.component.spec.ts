import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReceiptStatementComponent } from './receipt-statement.component';

describe('ReceiptStatementComponent', () => {
  let component: ReceiptStatementComponent;
  let fixture: ComponentFixture<ReceiptStatementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReceiptStatementComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReceiptStatementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
