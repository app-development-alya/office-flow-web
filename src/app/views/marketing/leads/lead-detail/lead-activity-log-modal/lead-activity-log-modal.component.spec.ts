import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeadActivityLogModalComponent } from './lead-activity-log-modal.component';

describe('LeadActivityLogModalComponent', () => {
  let component: LeadActivityLogModalComponent;
  let fixture: ComponentFixture<LeadActivityLogModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeadActivityLogModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LeadActivityLogModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
