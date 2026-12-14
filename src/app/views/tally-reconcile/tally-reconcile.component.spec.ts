import { ComponentFixture, TestBed } from "@angular/core/testing";

import { TallyReconcileComponent } from "./tally-reconcile.component";

describe("TallyReconcileComponent", () => {
  let component: TallyReconcileComponent;
  let fixture: ComponentFixture<TallyReconcileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TallyReconcileComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TallyReconcileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
