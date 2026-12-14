import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SendLogPanelComponent } from './send-log-panel.component';

describe('SendLogPanelComponent', () => {
  let component: SendLogPanelComponent;
  let fixture: ComponentFixture<SendLogPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SendLogPanelComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SendLogPanelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
