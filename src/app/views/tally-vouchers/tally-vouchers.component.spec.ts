import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TallyVouchersComponent } from './tally-vouchers.component';

describe('TallyVouchersComponent', () => {
  let component: TallyVouchersComponent;
  let fixture: ComponentFixture<TallyVouchersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TallyVouchersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TallyVouchersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
