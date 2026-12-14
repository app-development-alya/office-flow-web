import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeScheduleOverviewComponent } from './employee-schedule-overview.component';

describe('EmployeeScheduleOverviewComponent', () => {
  let component: EmployeeScheduleOverviewComponent;
  let fixture: ComponentFixture<EmployeeScheduleOverviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeScheduleOverviewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeScheduleOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
