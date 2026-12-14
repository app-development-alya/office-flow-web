import { ComponentFixture, TestBed } from "@angular/core/testing";

import { CompaniesRegionComponent } from "./company.region.component";

describe("CompaniesRegionComponent", () => {
  let component: CompaniesRegionComponent;
  let fixture: ComponentFixture<CompaniesRegionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompaniesRegionComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CompaniesRegionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
