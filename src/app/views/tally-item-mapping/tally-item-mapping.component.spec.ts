import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TallyItemMappingComponent } from './tally-item-mapping.component';

describe('TallyItemMappingComponent', () => {
  let component: TallyItemMappingComponent;
  let fixture: ComponentFixture<TallyItemMappingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TallyItemMappingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TallyItemMappingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
