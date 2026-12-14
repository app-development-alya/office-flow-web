import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeWorkScheduleModalComponent } from './employee-work-schedule-modal.component';

describe('EmployeeWorkScheduleModalComponent', () => {
  let component: EmployeeWorkScheduleModalComponent;
  let fixture: ComponentFixture<EmployeeWorkScheduleModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeWorkScheduleModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeWorkScheduleModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
