import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeComplianceModalComponent } from './employee-compliance-modal.component';

describe('EmployeeComplianceModalComponent', () => {
  let component: EmployeeComplianceModalComponent;
  let fixture: ComponentFixture<EmployeeComplianceModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeComplianceModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeComplianceModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
