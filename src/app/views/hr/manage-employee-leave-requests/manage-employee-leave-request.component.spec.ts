import { ComponentFixture, TestBed } from "@angular/core/testing";

import { ManageEmployeeLeaveRequestComponent } from "./manage-employee-leave-request.component";

describe("ManageEmployeeLeaveComponent", () => {
  let component: ManageEmployeeLeaveRequestComponent;
  let fixture: ComponentFixture<ManageEmployeeLeaveRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManageEmployeeLeaveRequestComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ManageEmployeeLeaveRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
