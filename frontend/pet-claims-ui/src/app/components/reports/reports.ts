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

import { Claim } from '../../models/claim.model';

import {
  ClaimService,
  ClaimSearch,
  MonthlyReport
} from '../../services/claim.service';

import { ExcelService } from '../../services/excel.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class Reports implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly claimService = inject(ClaimService);
  private readonly excelService = inject(ExcelService);
  private readonly cdr = inject(ChangeDetectorRef);

  claims: Claim[] = [];
  monthlyReports: MonthlyReport[] = [];

  loading = true;
  exportingExcel = false;
  errorMessage = '';

  readonly filterForm = this.fb.nonNullable.group({
    claimNumber: [''],
    status: [''],
    fromDate: [''],
    toDate: [''],
    minAmount: [0, [Validators.min(0)]],
    maxAmount: [0, [Validators.min(0)]],
    policyNumber: [''],
    clinic: ['']
  });

  ngOnInit(): void {
    this.loadClaims();
    this.loadMonthlyReports();
  }

  get f() {
    return this.filterForm.controls;
  }

  get displayedClaims(): Claim[] {
    const claimNum = this.f.claimNumber.value.trim().toLowerCase();
    if (!claimNum) {
      return this.claims;
    }
    return this.claims.filter((c) =>
      c.claimNumber.toLowerCase().includes(claimNum)
    );
  }

  loadClaims(): void {
    this.loading = true;
    this.errorMessage = '';

    const values = this.filterForm.getRawValue();

    if (
      values.minAmount > 0 &&
      values.maxAmount > 0 &&
      values.minAmount > values.maxAmount
    ) {
      this.errorMessage =
        'Minimum amount cannot be greater than maximum amount.';
      this.loading = false;
      return;
    }

    const search: ClaimSearch = {};

    if (values.status) {
      search.status = values.status;
    }
    if (values.fromDate) {
      search.fromDate = values.fromDate;
    }
    if (values.toDate) {
      search.toDate = values.toDate;
    }
    if (values.minAmount > 0) {
      search.minAmount = values.minAmount;
    }
    if (values.maxAmount > 0) {
      search.maxAmount = values.maxAmount;
    }
    if (values.policyNumber.trim()) {
      search.policyNumber = values.policyNumber.trim();
    }
    if (values.clinic.trim()) {
      search.clinic = values.clinic.trim();
    }

    this.claimService.getClaims(search).subscribe({
      next: (claims) => {
        this.claims = claims;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Claim report error:', error);
        this.errorMessage = 'Unable to load claim history.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadMonthlyReports(): void {
    this.claimService.getMonthlyReport().subscribe({
      next: (reports) => {
        this.monthlyReports = reports;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Monthly report error:', error);
      }
    });
  }

  clearFilters(): void {
    this.filterForm.reset({
      claimNumber: '',
      status: '',
      fromDate: '',
      toDate: '',
      minAmount: 0,
      maxAmount: 0,
      policyNumber: '',
      clinic: ''
    });
    this.loadClaims();
  }

  // -----------------------------------------------
  // EXPORTS
  // -----------------------------------------------

  exportExcel(): void {
    if (this.exportingExcel) {
      return;
    }
    this.exportingExcel = true;
    this.excelService.exportClaims().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'PetClaims.xlsx';
        link.click();
        window.URL.revokeObjectURL(url);
        this.exportingExcel = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.exportingExcel = false;
        this.errorMessage = 'Excel export failed.';
        this.cdr.detectChanges();
      }
    });
  }

  exportCsv(): void {
    const rows = this.displayedClaims;
    if (rows.length === 0) {
      return;
    }
    const headers = [
      'ClaimNumber',
      'PolicyNumber',
      'PetName',
      'TreatmentDate',
      'Clinic',
      'Diagnosis',
      'ClaimedAmount',
      'ApprovedAmount',
      'Status'
    ];
    const escape = (v: unknown) =>
      `"${String(v ?? '').replace(/"/g, '""')}"`;

    const csvLines = [
      headers.join(','),
      ...rows.map((c) =>
        [
          c.claimNumber,
          c.policyNumber,
          c.petName,
          c.treatmentDate.slice(0, 10),
          c.clinic,
          c.diagnosis,
          c.claimedAmount,
          c.approvedAmount,
          c.status
        ]
          .map(escape)
          .join(',')
      )
    ];

    const blob = new Blob([csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PetClaimsReport.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  }

  printReport(): void {
    window.print();
  }

  // -----------------------------------------------
  // REPORT CALCULATIONS
  // -----------------------------------------------

  get submittedCount(): number {
    return this.displayedClaims.filter((c) => c.status === 'Submitted').length;
  }

  get underReviewCount(): number {
    return this.displayedClaims.filter((c) => c.status === 'Under Review').length;
  }

  get approvedCount(): number {
    return this.displayedClaims.filter((c) => c.status === 'Approved').length;
  }

  get partiallyApprovedCount(): number {
    return this.displayedClaims.filter((c) => c.status === 'Partially Approved').length;
  }

  get rejectedCount(): number {
    return this.displayedClaims.filter((c) => c.status === 'Rejected').length;
  }

  get averageClaimAmount(): number {
    const list = this.displayedClaims;
    if (list.length === 0) {
      return 0;
    }
    const total = list.reduce((sum, c) => sum + c.claimedAmount, 0);
    return total / list.length;
  }

  get highestValueClaims(): Claim[] {
    return [...this.displayedClaims]
      .sort((a, b) => b.claimedAmount - a.claimedAmount)
      .slice(0, 5);
  }

  get maxMonthlyClaimed(): number {
    if (this.monthlyReports.length === 0) {
      return 1;
    }
    const max = Math.max(...this.monthlyReports.map((m) => m.totalClaimedAmount));
    return max > 0 ? max : 1;
  }

  monthBarWidth(amount: number): number {
    return Math.max(4, Math.round((amount / this.maxMonthlyClaimed) * 100));
  }
}
