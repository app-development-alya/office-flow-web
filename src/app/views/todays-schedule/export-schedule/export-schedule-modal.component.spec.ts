import { ComponentFixture, TestBed } from "@angular/core/testing";

import { ExportScheduleModalComponent } from "./export-schedule-modal.component";

describe("ExportScheduleComponent", () => {
  let component: ExportScheduleModalComponent;
  let fixture: ComponentFixture<ExportScheduleModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExportScheduleModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExportScheduleModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
