import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TallyLedgersComponent } from './tally-ledgers.component';

describe('TallyLedgersComponent', () => {
  let component: TallyLedgersComponent;
  let fixture: ComponentFixture<TallyLedgersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TallyLedgersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TallyLedgersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
