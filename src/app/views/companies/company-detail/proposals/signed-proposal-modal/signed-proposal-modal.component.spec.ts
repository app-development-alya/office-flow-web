import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SignedProposalModalComponent } from './signed-proposal-modal.component';

describe('SignedProposalModalComponent', () => {
  let component: SignedProposalModalComponent;
  let fixture: ComponentFixture<SignedProposalModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SignedProposalModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SignedProposalModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
