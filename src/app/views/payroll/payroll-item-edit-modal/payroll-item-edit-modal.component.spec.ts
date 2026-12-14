import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PayrollItemEditModalComponent } from './payroll-item-edit-modal.component';

describe('PayrollItemEditModalComponent', () => {
  let component: PayrollItemEditModalComponent;
  let fixture: ComponentFixture<PayrollItemEditModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PayrollItemEditModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PayrollItemEditModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
