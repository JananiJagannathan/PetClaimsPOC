import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ImportExport } from './import-export';

describe('ImportExport', () => {
  let component: ImportExport;
  let fixture: ComponentFixture<ImportExport>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportExport],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(ImportExport);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
