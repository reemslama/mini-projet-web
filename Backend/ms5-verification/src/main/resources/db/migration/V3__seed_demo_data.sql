-- Demo seed data for MS5 (fresh environments).
-- IDs aligned with MS1/MS3/MS4 demo dataset.

INSERT INTO verifications (
    id, submission_id, challenge_id, applicant_id, repo_url, commit_sha, branch,
    test_command, spec_digest, idempotency_key, status, result,
    passed, failed, total, coverage, duration_ms, sandbox_image,
    error_code, error_message, attempt, logs, requested_by,
    created_at, started_at, finished_at
) VALUES
(
    '55555555-5555-5555-5555-000000000001',
    '33333333-3333-3333-3333-333333333301',
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    'https://github.com/amira-bs/esport-tournament-api',
    'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    'main',
    'mvn -q test',
    'spec-demo-0001',
    'demo-idem-0001',
    'COMPLETED', 'PASS',
    12, 0, 12, 0.86, 48320, 'eclipse-temurin:21-jdk',
    NULL, NULL, 1,
    '[OK] TournamentApiTest.createTournament\n[OK] TournamentApiTest.registerTeam\n[OK] 12 tests passed',
    'demo-seeder',
    NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '10 seconds', NOW() - INTERVAL '10 days' + INTERVAL '58 seconds'
),
(
    '55555555-5555-5555-5555-000000000002',
    '33333333-3333-3333-3333-333333333306',
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-666666666666',
    'https://github.com/sarahgharbi/tournament-platform',
    'f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1',
    'main',
    'mvn -q test',
    'spec-demo-0002',
    'demo-idem-0002',
    'COMPLETED', 'FAIL',
    7, 5, 12, 0.54, 39100, 'eclipse-temurin:21-jdk',
    NULL, NULL, 1,
    '[FAIL] TournamentApiTest.updateScore expected 200 but got 500\n[FAIL] 5 tests failed',
    'demo-seeder',
    NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days' + INTERVAL '8 seconds', NOW() - INTERVAL '20 days' + INTERVAL '47 seconds'
),
(
    '55555555-5555-5555-5555-000000000003',
    '33333333-3333-3333-3333-333333333304',
    '11111111-1111-1111-1111-222222222222',
    '22222222-2222-2222-2222-222222222222',
    'https://github.com/amira-bs/saas-billing-engine',
    'd4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5',
    'main',
    'mvn -q test',
    'spec-demo-0003',
    'demo-idem-0003',
    'COMPLETED', 'PASS',
    18, 0, 18, 0.91, 61200, 'eclipse-temurin:21-jdk',
    NULL, NULL, 1,
    '[OK] BillingServiceTest.calculatesVat\n[OK] BillingServiceTest.idempotentCharge\n[OK] 18 tests passed',
    'demo-seeder',
    NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days' + INTERVAL '12 seconds', NOW() - INTERVAL '8 days' + INTERVAL '73 seconds'
),
(
    '55555555-5555-5555-5555-000000000004',
    '33333333-3333-3333-3333-333333333302',
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-333333333333',
    'https://github.com/ytrabelsi/tournament-manager',
    'b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3',
    'main',
    'mvn -q test',
    'spec-demo-0004',
    'demo-idem-0004',
    'QUEUED', NULL,
    0, 0, 0, NULL, 0, 'eclipse-temurin:21-jdk',
    NULL, NULL, 1,
    NULL,
    'demo-seeder',
    NOW() - INTERVAL '2 hours', NULL, NULL
);

INSERT INTO test_results (id, verification_id, ordinal, test_name, outcome, duration_ms, logs) VALUES
('66666666-6666-6666-6666-000000000001', '55555555-5555-5555-5555-000000000001', 1, 'TournamentApiTest.createTournament', 'PASS', 420, 'Created tournament with id=1'),
('66666666-6666-6666-6666-000000000002', '55555555-5555-5555-5555-000000000001', 2, 'TournamentApiTest.registerTeam', 'PASS', 310, 'Team registered'),
('66666666-6666-6666-6666-000000000003', '55555555-5555-5555-5555-000000000001', 3, 'TournamentApiTest.recordScore', 'PASS', 280, 'Score updated'),
('66666666-6666-6666-6666-000000000004', '55555555-5555-5555-5555-000000000002', 1, 'TournamentApiTest.createTournament', 'PASS', 390, 'Created tournament with id=1'),
('66666666-6666-6666-6666-000000000005', '55555555-5555-5555-5555-000000000002', 2, 'TournamentApiTest.updateScore', 'FAIL', 1200, 'expected 200 but got 500'),
('66666666-6666-6666-6666-000000000006', '55555555-5555-5555-5555-000000000003', 1, 'BillingServiceTest.calculatesVat', 'PASS', 180, 'VAT 19% computed'),
('66666666-6666-6666-6666-000000000007', '55555555-5555-5555-5555-000000000003', 2, 'BillingServiceTest.idempotentCharge', 'PASS', 260, 'Same idempotency key returned same invoice');

INSERT INTO similarity_reports (id, submission_id, challenge_id, max_similarity, flagged, threshold, model_version, analyzed_at) VALUES
('77777777-7777-7777-7777-000000000001', '33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111111', 0.18, false, 0.80, 'demo-seed-v1', NOW() - INTERVAL '9 days'),
('77777777-7777-7777-7777-000000000002', '33333333-3333-3333-3333-333333333306', '11111111-1111-1111-1111-111111111111', 0.42, false, 0.80, 'demo-seed-v1', NOW() - INTERVAL '19 days');

INSERT INTO similarity_matches (report_id, other_submission_id, similarity) VALUES
('77777777-7777-7777-7777-000000000001', '33333333-3333-3333-3333-333333333306', 0.18),
('77777777-7777-7777-7777-000000000002', '33333333-3333-3333-3333-333333333301', 0.42);

INSERT INTO ai_summaries (id, submission_id, summary, model, prompt_sha256, generated_at) VALUES
('88888888-8888-8888-8888-000000000001',
 '33333333-3333-3333-3333-333333333301',
 'Soumission solide : endpoints complets, bonne couverture de tests (86%), et image Docker fonctionnelle. Points à surveiller : gestion d''erreurs 404/409 à uniformiser.',
 'demo-seed-model',
 'demo-prompt-0001',
 NOW() - INTERVAL '9 days');
