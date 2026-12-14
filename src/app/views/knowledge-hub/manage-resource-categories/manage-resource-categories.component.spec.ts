import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManageResourceCategoriesComponent } from './manage-resource-categories.component';

describe('ManageResourceCategoriesComponent', () => {
  let component: ManageResourceCategoriesComponent;
  let fixture: ComponentFixture<ManageResourceCategoriesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManageResourceCategoriesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManageResourceCategoriesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
