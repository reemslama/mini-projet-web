export * from './kit';

export * from './status-badge/status-map';
export * from './status-badge/status-badge';
export * from './challenge-card/challenge-card';
export * from './deadline-countdown/deadline-countdown';
export * from './page-header/page-header';
export * from './stat-card/stat-card';
export * from './empty-state/empty-state';
export * from './error-state/error-state';
export * from './repo-link/repo-link';
export * from './log-viewer/log-viewer';
export * from './similarity-alert/similarity-alert';
export * from './verification-panel/verification-panel';
export * from './leaderboard-table/leaderboard-table';
export * from './confirm-dialog/confirm-dialog';

// Compatibility aliases for feature screens that use App-prefixed class names.
export { EmptyStateComponent as AppEmptyStateComponent } from './empty-state/empty-state';
export { ErrorStateComponent as AppErrorStateComponent } from './error-state/error-state';
export { PageHeaderComponent as AppPageHeaderComponent } from './page-header/page-header';
export { RepoLinkComponent as AppRepoLinkComponent } from './repo-link/repo-link';
export { StatCardComponent as AppStatCardComponent } from './stat-card/stat-card';
export { StatusBadgeComponent as AppStatusBadgeComponent } from './status-badge/status-badge';
export { VerificationPanelComponent as AppVerificationPanelComponent } from './verification-panel/verification-panel';
