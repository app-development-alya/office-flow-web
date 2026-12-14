import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferServiceModalComponent } from './transfer-service-modal.component';

describe('TransferServiceModalComponent', () => {
  let component: TransferServiceModalComponent;
  let fixture: ComponentFixture<TransferServiceModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferServiceModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TransferServiceModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
