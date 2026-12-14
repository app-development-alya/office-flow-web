import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UploadProposalModalComponent } from './upload-proposal-modal.component';

describe('UploadProposalModalComponent', () => {
  let component: UploadProposalModalComponent;
  let fixture: ComponentFixture<UploadProposalModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UploadProposalModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UploadProposalModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
