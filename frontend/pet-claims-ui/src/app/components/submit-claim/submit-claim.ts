import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { RouterLink } from '@angular/router';

import { Policy } from '../../models/policy.model';
import { PolicyService } from '../../services/policy.service';

import {
  ClaimService,
  CreateClaimRequest
} from '../../services/claim.service';

import { Claim } from '../../models/claim.model';

@Component({
  selector: 'app-submit-claim',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './submit-claim.html',
  styleUrl: './submit-claim.css'
})
export class SubmitClaim implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly policyService = inject(PolicyService);
  private readonly claimService = inject(ClaimService);
  private readonly cdr = inject(ChangeDetectorRef);

  // --------------------------------------------------
  // WIZARD & PAGE STATE
  // --------------------------------------------------

  currentStep: 1 | 2 | 3 | 4 = 1;

  availablePolicies: Policy[] = [];
  policy: Policy | null = null;

  checkingPolicy = false;
  submitting = false;

  policyError = '';
  submitError = '';

  successClaim: Claim | null = null;

  // --------------------------------------------------
  // CLAIM FORM
  // --------------------------------------------------

  readonly claimForm = this.fb.nonNullable.group({
    policyNumber: ['', [Validators.required]],
    petName: [{ value: '', disabled: true }],
    treatmentDate: ['', Validators.required],
    clinic: ['', [Validators.required, Validators.minLength(2)]],
    diagnosis: ['', [Validators.required, Validators.minLength(2)]],
    treatmentDescription: ['', [Validators.required, Validators.minLength(3)]],
    claimedAmount: [0, [Validators.required, Validators.min(0.01)]],
    invoiceNumber: ['', Validators.required],
    documentName: ['']
  });

  ngOnInit(): void {
    this.policyService.getPolicies().subscribe({
      next: (policies) => {
        this.availablePolicies = policies;
        this.cdr.detectChanges();
      },
      error: () => {
        // Optional helper chips; manual entry still works
      }
    });
  }

  get f() {
    return this.claimForm.controls;
  }

  // --------------------------------------------------
  // LIVE SUMMARY CALCULATIONS
  // --------------------------------------------------

  get isPolicyEligible(): boolean {
    return !!this.policy && this.policy.status.toLowerCase() === 'active';
  }

  get enteredClaimAmount(): number {
    const val = Number(this.f.claimedAmount.value);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }

  get estimatedEligibleAmount(): number {
    if (!this.policy) {
      return 0;
    }
    return Math.max(0, this.enteredClaimAmount - this.policy.deductible);
  }

  get estimatedMaxPayout(): number {
    if (!this.policy) {
      return 0;
    }
    const raw =
      (this.estimatedEligibleAmount * this.policy.reimbursementPercentage) / 100;
    return Math.min(raw, this.enteredClaimAmount, this.policy.annualLimit);
  }

  get wizardProgressPercent(): number {
    return ((this.currentStep - 1) / 3) * 100;
  }

  // --------------------------------------------------
  // CHECK POLICY ELIGIBILITY
  // --------------------------------------------------

  selectPolicyNumber(policyNumber: string): void {
    this.f.policyNumber.setValue(policyNumber);
    this.checkPolicy();
  }

  checkPolicy(): void {
    const policyNumber = this.f.policyNumber.value.trim();

    this.policy = null;
    this.policyError = '';
    this.submitError = '';
    this.successClaim = null;
    this.f.petName.setValue('');

    if (this.f.policyNumber.invalid || !policyNumber) {
      this.f.policyNumber.markAsTouched();
      return;
    }

    this.checkingPolicy = true;

    this.policyService.getPolicy(policyNumber).subscribe({
      next: (policy) => {
        this.policy = policy;
        this.checkingPolicy = false;
        this.f.petName.setValue(policy.petName);

        if (policy.status.toLowerCase() !== 'active') {
          this.policyError = 'This policy is not active.';
        }

        this.cdr.detectChanges();
      },
      error: () => {
        this.checkingPolicy = false;
        this.policy = null;
        this.f.petName.setValue('');
        this.policyError = 'Policy not found. Please check the policy number.';
        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------------------------
  // WIZARD NAVIGATION
  // --------------------------------------------------

  goToStep(step: 1 | 2 | 3): void {
    if (step === 1) {
      this.currentStep = 1;
      return;
    }
    if (step === 2 && this.isPolicyEligible) {
      this.currentStep = 2;
      return;
    }
    if (step === 3 && this.validateTreatmentStep()) {
      this.currentStep = 3;
    }
  }

  nextFromPolicy(): void {
    this.policyError = '';
    if (!this.policy) {
      this.policyError = 'Verify policy eligibility before continuing.';
      return;
    }
    if (!this.isPolicyEligible) {
      this.policyError = 'Only active policies can submit claims.';
      return;
    }
    this.currentStep = 2;
  }

  nextFromTreatment(): void {
    if (this.validateTreatmentStep()) {
      this.currentStep = 3;
    }
  }

  private validateTreatmentStep(): boolean {
    this.submitError = '';

    if (!this.isPolicyEligible) {
      this.currentStep = 1;
      return false;
    }

    const treatmentControls = [
      this.f.treatmentDate,
      this.f.clinic,
      this.f.diagnosis,
      this.f.claimedAmount,
      this.f.invoiceNumber,
      this.f.treatmentDescription
    ];

    treatmentControls.forEach((ctrl) => ctrl.markAsTouched());

    if (treatmentControls.some((ctrl) => ctrl.invalid)) {
      return false;
    }

    if (this.isTreatmentDateOutsidePolicy()) {
      this.submitError = 'Treatment date must be within the policy period.';
      return false;
    }

    if (this.policy && Number(this.f.claimedAmount.value) <= this.policy.deductible) {
      this.submitError = `Claimed amount must be greater than the deductible amount of ${this.policy.deductible}.`;
      return false;
    }

    return true;
  }

  // --------------------------------------------------
  // TREATMENT DATE VALIDATION
  // --------------------------------------------------

  isTreatmentDateOutsidePolicy(): boolean {
    if (!this.policy) {
      return false;
    }

    const treatmentDate = this.f.treatmentDate.value;
    if (!treatmentDate) {
      return false;
    }

    const selectedDate = treatmentDate.slice(0, 10);
    const policyStart = this.policy.startDate.slice(0, 10);
    const policyEnd = this.policy.endDate.slice(0, 10);

    return selectedDate < policyStart || selectedDate > policyEnd;
  }

  // --------------------------------------------------
  // SUBMIT CLAIM
  // --------------------------------------------------

  submitClaim(): void {
    this.submitError = '';
    this.policyError = '';
    this.successClaim = null;

    if (this.claimForm.invalid) {
      this.claimForm.markAllAsTouched();
      return;
    }

    if (!this.policy) {
      this.policyError = 'Check policy eligibility before submitting.';
      this.currentStep = 1;
      return;
    }

    if (!this.isPolicyEligible) {
      this.policyError = 'Only active policies can submit claims.';
      this.currentStep = 1;
      return;
    }

    if (this.isTreatmentDateOutsidePolicy()) {
      this.f.treatmentDate.markAsTouched();
      this.submitError = 'Treatment date must be within the policy period.';
      this.currentStep = 2;
      return;
    }

    if (Number(this.f.claimedAmount.value) <= this.policy.deductible) {
      this.submitError = `Claimed amount must be greater than the deductible amount of ${this.policy.deductible}.`;
      this.currentStep = 2;
      return;
    }

    const raw = this.claimForm.getRawValue();

    const request: CreateClaimRequest = {
      policyNumber: raw.policyNumber.trim(),
      treatmentDate: raw.treatmentDate.includes('T')
        ? raw.treatmentDate
        : `${raw.treatmentDate}T00:00:00.000Z`,
      clinic: raw.clinic.trim(),
      diagnosis: raw.diagnosis.trim(),
      treatmentDescription: raw.treatmentDescription.trim(),
      claimedAmount: Number(raw.claimedAmount),
      invoiceNumber: raw.invoiceNumber.trim(),
      documentName: raw.documentName.trim()
    };

    this.submitting = true;

    this.claimService.createClaim(request).subscribe({
      next: (claim) => {
        this.submitting = false;
        this.successClaim = claim;
        this.submitError = '';
        this.policyError = '';
        this.currentStep = 4;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Claim submission error:', error);
        this.submitting = false;
        this.submitError =
          error?.error?.message ?? 'Unable to submit claim.';
        this.cdr.detectChanges();
      }
    });
  }

  startNewClaim(): void {
    this.claimForm.reset({
      policyNumber: '',
      petName: '',
      treatmentDate: '',
      clinic: '',
      diagnosis: '',
      treatmentDescription: '',
      claimedAmount: 0,
      invoiceNumber: '',
      documentName: ''
    });
    this.policy = null;
    this.policyError = '';
    this.submitError = '';
    this.successClaim = null;
    this.currentStep = 1;
  }
}
