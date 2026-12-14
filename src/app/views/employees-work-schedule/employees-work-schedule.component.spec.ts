import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeesWorkScheduleComponent } from './employees-work-schedule.component';

describe('EmployeesWorkScheduleComponent', () => {
  let component: EmployeesWorkScheduleComponent;
  let fixture: ComponentFixture<EmployeesWorkScheduleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeesWorkScheduleComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeesWorkScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
