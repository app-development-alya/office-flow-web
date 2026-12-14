import { ComponentFixture, TestBed } from "@angular/core/testing";

import { EmployeeComplianceComponent } from "./employee-compliance.component";

describe("EmployeeComplainceComponent", () => {
  let component: EmployeeComplianceComponent;
  let fixture: ComponentFixture<EmployeeComplianceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeComplianceComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeComplianceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
