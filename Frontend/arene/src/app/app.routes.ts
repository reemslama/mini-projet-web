import { Routes } from '@angular/router';

import { authGuard, roleGuard } from '@/core/auth';
import { AppShellComponent, PublicShellComponent } from '@/core/layout';

export const routes: Routes = [
  {
    path: '',
    component: PublicShellComponent,
    children: [
      {
        path: '',
        title: 'ARÈNE',
        loadComponent: () => import('@/features/public/landing/landing').then(m => m.LandingComponent),
      },
      {
        path: 'challenges',
        title: 'Challenges | ARÈNE',
        loadComponent: () =>
          import('@/features/public/challenge-list/challenge-list').then(m => m.ChallengeListComponent),
      },
      {
        path: 'challenges/:id',
        title: 'Challenge | ARÈNE',
        loadComponent: () =>
          import('@/features/public/challenge-detail/challenge-detail').then(m => m.ChallengeDetailComponent),
      },
      {
        path: 'leaderboard',
        title: 'Leaderboard | ARÈNE',
        loadComponent: () =>
          import('@/features/public/leaderboard/leaderboard').then(m => m.PublicLeaderboardComponent),
      },
    ],
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'profile',
        title: 'Profile | ARÈNE',
        loadComponent: () => import('@/features/profile/profile').then(m => m.ProfileComponent),
      },
      {
        path: 'dev',
        canActivate: [roleGuard(['DEVELOPER'])],
        children: [
          {
            path: '',
            title: 'Developer dashboard | ARÈNE',
            loadComponent: () => import('@/features/developer/dashboard/dashboard').then(m => m.DeveloperDashboardComponent),
          },
          {
            path: 'registrations',
            title: 'My registrations | ARÈNE',
            loadComponent: () =>
              import('@/features/developer/registrations/registrations').then(m => m.RegistrationsComponent),
          },
          {
            path: 'teams',
            title: 'My teams | ARÈNE',
            loadComponent: () => import('@/features/developer/teams/teams').then(m => m.TeamsComponent),
          },
          {
            path: 'submissions/new',
            title: 'New submission | ARÈNE',
            loadComponent: () =>
              import('@/features/developer/submission-form/submission-form').then(m => m.SubmissionFormComponent),
          },
          {
            path: 'submissions/:id',
            title: 'Submission | ARÈNE',
            loadComponent: () =>
              import('@/features/developer/submission-detail/submission-detail').then(m => m.SubmissionDetailComponent),
          },
        ],
      },
      {
        path: 'company',
        canActivate: [roleGuard(['COMPANY'])],
        children: [
          {
            path: '',
            title: 'Company dashboard | ARÈNE',
            loadComponent: () => import('@/features/company/dashboard/dashboard').then(m => m.CompanyDashboardComponent),
          },
          {
            path: 'challenges/new',
            title: 'Create challenge | ARÈNE',
            loadComponent: () =>
              import('@/features/company/challenge-editor/challenge-editor').then(m => m.ChallengeEditorComponent),
          },
          {
            path: 'challenges/:id/edit',
            title: 'Edit challenge | ARÈNE',
            loadComponent: () =>
              import('@/features/company/challenge-editor/challenge-editor').then(m => m.ChallengeEditorComponent),
          },
          {
            path: 'monitoring',
            title: 'Monitoring | ARÈNE',
            loadComponent: () => import('@/features/company/monitoring/monitoring').then(m => m.CompanyMonitoringComponent),
          },
        ],
      },
      {
        path: 'expert',
        canActivate: [roleGuard(['EXPERT'])],
        children: [
          {
            path: '',
            title: 'Evaluation queue | ARÈNE',
            loadComponent: () => import('@/features/expert/queue/queue').then(m => m.ExpertQueueComponent),
          },
          {
            path: 'review/:id',
            title: 'Review | ARÈNE',
            loadComponent: () => import('@/features/expert/review/review').then(m => m.ExpertReviewComponent),
          },
          {
            path: 'leaderboard',
            title: 'Expert leaderboard | ARÈNE',
            loadComponent: () =>
              import('@/features/expert/leaderboard/leaderboard').then(m => m.ExpertLeaderboardComponent),
          },
        ],
      },
      {
        path: 'reputation/:id',
        title: 'Reputation | ARÈNE',
        loadComponent: () => import('@/features/reputation/reputation').then(m => m.ReputationComponent),
      },
      {
        path: 'admin',
        canActivate: [roleGuard(['ADMIN'])],
        children: [
          {
            path: '',
            title: 'Administration | ARÈNE',
            loadComponent: () => import('@/features/admin/overview/overview').then(m => m.AdminOverviewComponent),
          },
        ],
      },
    ],
  },
  {
    path: 'forbidden',
    title: '403 · Access denied | ARÈNE',
    loadComponent: () => import('@/features/system/forbidden/forbidden').then(m => m.ForbiddenComponent),
  },
  {
    path: '500',
    title: '500 · Server error | ARÈNE',
    loadComponent: () => import('@/features/system/server-error/server-error').then(m => m.ServerErrorComponent),
  },
  {
    path: '**',
    title: '404 · Page not found | ARÈNE',
    loadComponent: () => import('@/features/system/not-found/not-found').then(m => m.NotFoundComponent),
  },
];
