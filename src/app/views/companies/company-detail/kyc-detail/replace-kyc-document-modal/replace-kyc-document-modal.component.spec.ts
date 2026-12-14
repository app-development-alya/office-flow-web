import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReplaceKycDocumentModalComponent } from './replace-kyc-document-modal.component';

describe('ReplaceKycDocumentModalComponent', () => {
  let component: ReplaceKycDocumentModalComponent;
  let fixture: ComponentFixture<ReplaceKycDocumentModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReplaceKycDocumentModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReplaceKycDocumentModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
