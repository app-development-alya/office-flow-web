import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeaveActivityLogComponent } from './leave-activity-log.component';

describe('LeaveActivityLogComponent', () => {
  let component: LeaveActivityLogComponent;
  let fixture: ComponentFixture<LeaveActivityLogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeaveActivityLogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LeaveActivityLogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
