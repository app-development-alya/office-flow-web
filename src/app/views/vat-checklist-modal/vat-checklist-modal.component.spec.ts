import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VatChecklistModalComponent } from './vat-checklist-modal.component';

describe('VatChecklistModalComponent', () => {
  let component: VatChecklistModalComponent;
  let fixture: ComponentFixture<VatChecklistModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VatChecklistModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VatChecklistModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
