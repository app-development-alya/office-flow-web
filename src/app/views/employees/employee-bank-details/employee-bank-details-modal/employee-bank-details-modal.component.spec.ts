import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeBankDetailsModalComponent } from './employee-bank-details-modal.component';

describe('EmployeeBankDetailsModalComponent', () => {
  let component: EmployeeBankDetailsModalComponent;
  let fixture: ComponentFixture<EmployeeBankDetailsModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeBankDetailsModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeBankDetailsModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
