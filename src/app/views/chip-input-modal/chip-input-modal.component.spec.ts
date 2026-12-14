import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChipInputModalComponent } from './chip-input-modal.component';

describe('ChipInputModalComponent', () => {
  let component: ChipInputModalComponent;
  let fixture: ComponentFixture<ChipInputModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChipInputModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ChipInputModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
