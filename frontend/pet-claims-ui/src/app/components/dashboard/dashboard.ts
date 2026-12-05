import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  ClaimService,
  MonthlyReport
} from '../../services/claim.service';
import { Dashboard as DashboardModel } from '../../models/dashboard.model';
import { Claim } from '../../models/claim.model';

export interface StatusSegment {
  label: string;
  count: number;
  color: string;
  percent: number;
  dashArray: string;
  dashOffset: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  private readonly claimService = inject(ClaimService);
  private readonly cdr = inject(ChangeDetectorRef);

  dashboard: DashboardModel | null = null;
  claims: Claim[] = [];
  monthlyReports: MonthlyReport[] = [];

  loading = true;
  errorMessage = '';

  searchQuery = '';
  selectedStatus = 'All';
  hoveredSegment: string | null = null;
  selectedClaim: Claim | null = null;
  loadingModalDetails = false;

  readonly statusFilters = [
    'All',
    'Submitted',
    'Under Review',
    'Approved',
    'Partially Approved',
    'Rejected',
    'More Information Required'
  ];

  ngOnInit(): void {
    this.loadDashboard();
    this.loadClaims();
    this.loadMonthlyReports();
  }

  loadDashboard(): void {
    this.claimService.getDashboard().subscribe({
      next: (data) => {
        this.dashboard = data;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Dashboard API error:', error);
        this.errorMessage = 'Unable to load dashboard data.';
        this.cdr.detectChanges();
      }
    });
  }

  loadClaims(): void {
    this.claimService.getClaims().subscribe({
      next: (data) => {
        this.claims = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Claims API error:', error);
        this.errorMessage = 'Unable to load claims.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadMonthlyReports(): void {
    this.claimService.getMonthlyReport().subscribe({
      next: (reports) => {
        this.monthlyReports = [...reports].reverse().slice(-6);
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Monthly report error:', error);
      }
    });
  }

  refreshDashboard(): void {
    this.loading = true;
    this.errorMessage = '';
    this.loadDashboard();
    this.loadClaims();
    this.loadMonthlyReports();
  }

  // -----------------------------------------------
  // COMPUTED METRICS
  // -----------------------------------------------

  get totalClaimsCount(): number {
    if (!this.dashboard) {
      return this.claims.length;
    }
    return (
      this.dashboard.submittedCount +
      this.dashboard.underReviewCount +
      this.dashboard.approvedCount +
      this.dashboard.partiallyApprovedCount +
      this.dashboard.rejectedCount +
      this.dashboard.moreInformationRequiredCount
    );
  }

  get approvalRate(): number {
    const total = this.totalClaimsCount;
    if (!this.dashboard || total === 0) {
      return 0;
    }
    const approved =
      this.dashboard.approvedCount + this.dashboard.partiallyApprovedCount;
    return Math.round((approved / total) * 100);
  }

  get payoutRatio(): number {
    if (!this.dashboard || this.dashboard.totalClaimedAmount <= 0) {
      return 0;
    }
    return Math.min(
      100,
      Math.round(
        (this.dashboard.totalApprovedAmount / this.dashboard.totalClaimedAmount) *
          100
      )
    );
  }

  get filteredClaims(): Claim[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.claims.filter((claim) => {
      const matchesStatus =
        this.selectedStatus === 'All' || claim.status === this.selectedStatus;
      if (!matchesStatus) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        claim.claimNumber.toLowerCase().includes(q) ||
        claim.policyNumber.toLowerCase().includes(q) ||
        claim.petName.toLowerCase().includes(q) ||
        claim.clinic.toLowerCase().includes(q) ||
        claim.diagnosis.toLowerCase().includes(q)
      );
    });
  }

  // -----------------------------------------------
  // DONUT CHART SEGMENTS
  // -----------------------------------------------

  get statusSegments(): StatusSegment[] {
    if (!this.dashboard) {
      return [];
    }

    const items = [
      { label: 'Submitted', count: this.dashboard.submittedCount, color: '#3b82f6' },
      { label: 'Under Review', count: this.dashboard.underReviewCount, color: '#f59e0b' },
      { label: 'Approved', count: this.dashboard.approvedCount, color: '#10b981' },
      { label: 'Partially Approved', count: this.dashboard.partiallyApprovedCount, color: '#8b5cf6' },
      { label: 'Rejected', count: this.dashboard.rejectedCount, color: '#ef4444' },
      { label: 'More Info', count: this.dashboard.moreInformationRequiredCount, color: '#06b6d4' }
    ].filter((i) => i.count > 0);

    const total = items.reduce((sum, i) => sum + i.count, 0);
    if (total === 0) {
      return [];
    }

    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return items.map((item) => {
      const fraction = item.count / total;
      const length = fraction * circumference;
      const segment: StatusSegment = {
        label: item.label,
        count: item.count,
        color: item.color,
        percent: Math.round(fraction * 100),
        dashArray: `${length} ${circumference - length}`,
        dashOffset: -cumulative
      };
      cumulative += length;
      return segment;
    });
  }

  // -----------------------------------------------
  // MONTHLY BAR CHART HELPERS
  // -----------------------------------------------

  get maxMonthlyAmount(): number {
    if (this.monthlyReports.length === 0) {
      return 1;
    }
    const max = Math.max(
      ...this.monthlyReports.map((r) =>
        Math.max(r.totalClaimedAmount, r.totalApprovedAmount)
      )
    );
    return max > 0 ? max : 1;
  }

  barHeightPercent(amount: number): number {
    return Math.max(4, Math.round((amount / this.maxMonthlyAmount) * 100));
  }

  // -----------------------------------------------
  // QUICK DETAILS MODAL
  // -----------------------------------------------

  openClaimModal(claim: Claim): void {
    this.selectedClaim = claim;
    this.loadingModalDetails = true;
    this.claimService.getClaim(claim.claimNumber).subscribe({
      next: (fullClaim) => {
        this.selectedClaim = fullClaim;
        this.loadingModalDetails = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingModalDetails = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeClaimModal(): void {
    this.selectedClaim = null;
  }

  printModal(): void {
    window.print();
  }

  isFinalised(status: string): boolean {
    return (
      status === 'Approved' ||
      status === 'Partially Approved' ||
      status === 'Rejected'
    );
  }
}
