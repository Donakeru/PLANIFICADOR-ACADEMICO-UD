import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'index',
  },
  {
    path: 'index',
    loadComponent: () =>
      import('./features/landing-page/pages/main-page/main-page').then(
        (module) => module.MainPage
      )
  },
  {
    path: 'academic-planner',
    loadComponent: () =>
      import('./features/academic-planner/pages/academic-planner-page/academic-planner-page').then(
        (module) => module.AcademicPlannerPage,
      ),
  },
  {
    path: 'cronograma',
    pathMatch: 'full',
    redirectTo: 'index',
  },
  {
    path: '**',
    redirectTo: 'index',
  },
];
