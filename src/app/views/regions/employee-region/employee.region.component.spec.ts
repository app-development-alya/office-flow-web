import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeRegionComponent } from './employee.region.component';

describe('EmployeeRegionComponent', () => {
  let component: EmployeeRegionComponent;
  let fixture: ComponentFixture<EmployeeRegionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeRegionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeRegionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
