import { ComponentFixture, TestBed } from "@angular/core/testing";

import { CompanyServiceDetailComponent } from "./company-service-detail.component";

describe("CompanyServiceModalComponent", () => {
  let component: CompanyServiceDetailComponent;
  let fixture: ComponentFixture<CompanyServiceDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyServiceDetailComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyServiceDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
