import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManualResponseDialogComponent } from './manual-response-dialog.component';

describe('ManualResponseDialogComponent', () => {
  let component: ManualResponseDialogComponent;
  let fixture: ComponentFixture<ManualResponseDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManualResponseDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManualResponseDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
