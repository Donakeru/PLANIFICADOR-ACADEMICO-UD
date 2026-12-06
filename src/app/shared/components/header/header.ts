import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

type Theme = 'light' | 'dark';

interface NavigationItem {
  label: string;
  route: string;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class HeaderComponent {
  private readonly document = inject(DOCUMENT);
  private readonly themeStorageKey = 'siasud-theme';

  protected readonly isDarkTheme = signal(this.getInitialTheme() === 'dark');
  protected readonly isMenuOpen = signal(false);
  protected readonly navigationItems: NavigationItem[] = [
    { label: 'Inicio', route: '/' },
    { label: 'Planificador académico', route: '/academic-planner' }
  ];

  constructor() {
    this.applyTheme(this.isDarkTheme());
  }

  protected toggleMenu(): void {
    this.isMenuOpen.update((isOpen) => !isOpen);
  }

  protected closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  protected toggleTheme(): void {
    const theme: Theme = this.isDarkTheme() ? 'light' : 'dark';
    this.isDarkTheme.set(theme === 'dark');
    this.applyTheme(theme === 'dark');

    try {
      this.document.defaultView?.localStorage.setItem(this.themeStorageKey, theme);
    } catch {
      // El tema sigue funcionando aunque el navegador bloquee localStorage.
    }
  }

  private applyTheme(isDark: boolean): void {
    this.document.documentElement.classList.toggle('dark', isDark);
  }

  private getInitialTheme(): Theme {
    try {
      return this.document.defaultView?.localStorage.getItem(this.themeStorageKey) === 'dark'
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  }
}
