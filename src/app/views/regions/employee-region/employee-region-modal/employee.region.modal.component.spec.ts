import { ComponentFixture, TestBed } from "@angular/core/testing";

import { EmployeeRegionModalComponent } from "./employee.region.modal.component";

describe("EmployeeRegionModalComponent", () => {
  let component: EmployeeRegionModalComponent;
  let fixture: ComponentFixture<EmployeeRegionModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeRegionModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeRegionModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
