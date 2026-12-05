import { Component, OnInit, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly document = inject(DOCUMENT);
  isDark = false;

  ngOnInit(): void {
    const saved = typeof localStorage !== 'undefined'
      ? localStorage.getItem('pawsure-theme')
      : null;
    this.isDark = saved === 'dark';
    this.applyTheme();
  }

  toggleTheme(): void {
    this.isDark = !this.isDark;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('pawsure-theme', this.isDark ? 'dark' : 'light');
    }
    this.applyTheme();
  }

  private applyTheme(): void {
    const root = this.document.documentElement;
    if (this.isDark) {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
  }
}
