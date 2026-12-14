import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeComplianceStatusComponent } from './employee-compliance-status.component';

describe('EmployeeComplianceStatusComponent', () => {
  let component: EmployeeComplianceStatusComponent;
  let fixture: ComponentFixture<EmployeeComplianceStatusComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeComplianceStatusComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeComplianceStatusComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
