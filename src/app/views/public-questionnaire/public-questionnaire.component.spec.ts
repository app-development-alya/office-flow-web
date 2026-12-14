import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PublicQuestionnaireComponent } from './public-questionnaire.component';

describe('PublicQuestionnaireComponent', () => {
  let component: PublicQuestionnaireComponent;
  let fixture: ComponentFixture<PublicQuestionnaireComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicQuestionnaireComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PublicQuestionnaireComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
