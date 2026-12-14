import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListReferToComponent } from './list-refer-to.component';

describe('ListReferToComponent', () => {
  let component: ListReferToComponent;
  let fixture: ComponentFixture<ListReferToComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListReferToComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListReferToComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
