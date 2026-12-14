import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeAvailabilityComponent } from './employee-availability.component';

describe('EmployeeAvailabilityComponent', () => {
  let component: EmployeeAvailabilityComponent;
  let fixture: ComponentFixture<EmployeeAvailabilityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeAvailabilityComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeAvailabilityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
