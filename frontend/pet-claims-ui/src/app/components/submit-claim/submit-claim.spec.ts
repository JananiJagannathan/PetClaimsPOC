import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SubmitClaim } from './submit-claim';

describe('SubmitClaim', () => {
  let component: SubmitClaim;
  let fixture: ComponentFixture<SubmitClaim>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmitClaim],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(SubmitClaim);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should cap estimated max payout at policy annual limit and flag exceedsAnnualLimit', () => {
    component.policy = {
      policyId: 4,
      policyNumber: 'POL-4',
      petName: 'Max',
      petType: 'Dog',
      breed: 'Golden Retriever',
      startDate: '2026-12-03T00:00:00',
      endDate: '2027-12-03T00:00:00',
      coverage: 'Comprehensive + Wellness',
      annualLimit: 5000,
      deductible: 300,
      reimbursementPercentage: 80,
      status: 'Active'
    };

    component.claimForm.controls.claimedAmount.setValue(10000);

    expect(component.estimatedEligibleAmount).toBe(9700);
    expect(component.estimatedMaxPayout).toBe(5000);
    expect(component.exceedsAnnualLimit).toBe(true);
  });
});
