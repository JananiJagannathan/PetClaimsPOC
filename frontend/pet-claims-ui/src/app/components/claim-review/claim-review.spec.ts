import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ClaimReview } from './claim-review';

describe('ClaimReview', () => {
  let component: ClaimReview;
  let fixture: ComponentFixture<ClaimReview>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClaimReview],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(ClaimReview);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
