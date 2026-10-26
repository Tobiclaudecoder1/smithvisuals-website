-- `set_updated_at` fuer die neue mcp_tokens-Tabelle.
--
-- Der DO-Block in 0001 haengt den Trigger nur an die Tabellen, die es beim Lauf
-- jener Migration gab. `mcp_tokens` kam mit 0002 dazu — ohne diese Migration
-- bliebe `updated_at` auf dem Insert-Wert stehen, sobald jemand an der
-- Anwendung vorbei schreibt (psql, Import, Restore).
--
-- mcp_audit_log braucht das nicht: die Zeilen sind unveraenderlich bis auf das
-- Setzen von undone_at, und dafuer gibt es kein updated_at.
DROP TRIGGER IF EXISTS set_updated_at ON public.mcp_tokens;--> statement-breakpoint
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.mcp_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
