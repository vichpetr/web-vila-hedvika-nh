-- Index nad created_at pro audit_logs: zrychluje jak výpis v adminu
-- (ORDER BY created_at DESC), tak týdenní mazání podle retenční lhůty.
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
