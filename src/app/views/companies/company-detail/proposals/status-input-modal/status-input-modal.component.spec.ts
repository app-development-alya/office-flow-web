import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusInputModalComponent } from './status-input-modal.component';

describe('StatusInputModalComponent', () => {
  let component: StatusInputModalComponent;
  let fixture: ComponentFixture<StatusInputModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusInputModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StatusInputModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
