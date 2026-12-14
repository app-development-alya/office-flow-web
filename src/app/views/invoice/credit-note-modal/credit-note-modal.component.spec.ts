import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreditNoteModalComponent } from './credit-note-modal.component';

describe('CreditNoteModalComponent', () => {
  let component: CreditNoteModalComponent;
  let fixture: ComponentFixture<CreditNoteModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreditNoteModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreditNoteModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
