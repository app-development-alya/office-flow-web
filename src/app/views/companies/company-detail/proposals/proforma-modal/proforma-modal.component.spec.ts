import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProformaModalComponent } from './proforma-modal.component';

describe('ProformaModalComponent', () => {
  let component: ProformaModalComponent;
  let fixture: ComponentFixture<ProformaModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProformaModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProformaModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
