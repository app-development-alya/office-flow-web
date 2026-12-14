import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LogActivityModalComponent } from './log-activity-modal.component';

describe('LogActivityModalComponent', () => {
  let component: LogActivityModalComponent;
  let fixture: ComponentFixture<LogActivityModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LogActivityModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LogActivityModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
