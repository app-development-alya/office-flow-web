import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeAvailabilityHistoryComponent } from './employee-availability-history.component';

describe('EmployeeAvailabilityHistoryComponent', () => {
  let component: EmployeeAvailabilityHistoryComponent;
  let fixture: ComponentFixture<EmployeeAvailabilityHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeAvailabilityHistoryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeAvailabilityHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
