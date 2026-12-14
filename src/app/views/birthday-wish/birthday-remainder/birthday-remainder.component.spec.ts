import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BirthdayRemainderComponent } from './birthday-remainder.component';

describe('BirthdayRemainderComponent', () => {
  let component: BirthdayRemainderComponent;
  let fixture: ComponentFixture<BirthdayRemainderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BirthdayRemainderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BirthdayRemainderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
