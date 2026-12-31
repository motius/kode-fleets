-- Phase 1 tenant isolation. The base schema is generated offline from Prisma.
-- This migration has NOT been applied to any database.
CREATE SCHEMA IF NOT EXISTS app_private;
GRANT USAGE ON SCHEMA app_private TO PUBLIC;

CREATE OR REPLACE FUNCTION app_private.current_user_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog
AS $$ SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION app_private.current_org_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog
AS $$ SELECT NULLIF(current_setting('app.current_org_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION app_private.current_branch_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog
AS $$ SELECT NULLIF(current_setting('app.current_branch_id', true), '')::uuid $$;

-- A server-verified user can inspect only their active membership rows. There
-- are intentionally no INSERT/UPDATE/DELETE policies for runtime credentials.
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY membership_self_read ON public.organization_memberships
  FOR SELECT USING (
    user_id = app_private.current_user_id()
    AND (app_private.current_org_id() IS NULL OR organization_id = app_private.current_org_id())
    AND (app_private.current_branch_id() IS NULL OR branch_id IS NULL OR branch_id = app_private.current_branch_id())
  );

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_active_member ON public.organizations
  USING (
    id = app_private.current_org_id()
    AND EXISTS (
      SELECT 1 FROM public.organization_memberships m
      WHERE m.organization_id = organizations.id
        AND m.user_id = app_private.current_user_id()
        AND m.status = 'ACTIVE'
    )
  )
  WITH CHECK (
    id = app_private.current_org_id()
    AND EXISTS (
      SELECT 1 FROM public.organization_memberships m
      WHERE m.organization_id = organizations.id
        AND m.user_id = app_private.current_user_id()
        AND m.status = 'ACTIVE'
    )
  );

-- Tenant-owned rows, including legacy domain tables that remain dormant until
-- later approved phases. Branch IDs are further scoped where persisted.
DO $$
DECLARE table_name text;
DECLARE tenant_tables text[] := ARRAY[
  'organization_settings', 'subscriptions', 'branches', 'roles', 'invitations',
  'assets', 'vehicles', 'drivers', 'vehicle_trips', 'vehicle_maintenances',
  'farms', 'crops', 'harvests', 'livestock', 'properties', 'buildings',
  'rooms', 'tenants', 'leases', 'rent_payments', 'suppliers', 'incomes',
  'expenses', 'payments', 'accounts', 'journal_entries', 'journal_entry_lines',
  'idempotency_keys', 'documents', 'audit_logs'
];
BEGIN
  FOREACH table_name IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', table_name);
    IF table_name IN ('vehicles', 'farms', 'properties') THEN
      EXECUTE format(
        'CREATE POLICY tenant_branch_isolation ON public.%I USING (organization_id = app_private.current_org_id() AND (branch_id IS NULL OR app_private.current_branch_id() IS NULL OR branch_id = app_private.current_branch_id())) WITH CHECK (organization_id = app_private.current_org_id() AND (branch_id IS NULL OR app_private.current_branch_id() IS NULL OR branch_id = app_private.current_branch_id()))',
        table_name
      );
    ELSE
      EXECUTE format(
        'CREATE POLICY tenant_isolation ON public.%I USING (organization_id = app_private.current_org_id()) WITH CHECK (organization_id = app_private.current_org_id())',
        table_name
      );
    END IF;
  END LOOP;
END $$;

-- Role/permission links have no tenant column; scope them through the role.
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions FORCE ROW LEVEL SECURITY;
CREATE POLICY role_permission_tenant_read ON public.role_permissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.roles r
      WHERE r.id = role_permissions.role_id
        AND r.organization_id = app_private.current_org_id()
    )
  );

-- Notifications are private to the authenticated recipient in the tenant.
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON public.notifications;
CREATE POLICY notification_recipient ON public.notifications
  FOR SELECT USING (
    organization_id = app_private.current_org_id()
    AND user_id = app_private.current_user_id()
  );

-- Append-only log: database trigger blocks changes/deletion as well as RLS.
CREATE OR REPLACE FUNCTION app_private.reject_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog
AS $$
BEGIN
  RAISE EXCEPTION 'audit records are append-only' USING ERRCODE = '55000';
END;
$$;
CREATE TRIGGER audit_logs_append_only
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION app_private.reject_audit_mutation();

-- Permission identifiers are application catalog metadata, not example tenant
-- or user data. No organizations/users/accounts/business records are seeded.
INSERT INTO public.permissions (id, key, description) VALUES
  (gen_random_uuid(), 'organization.read', 'Read organization metadata'),
  (gen_random_uuid(), 'organization.manage', 'Manage organization settings'),
  (gen_random_uuid(), 'members.read', 'Read organization memberships'),
  (gen_random_uuid(), 'members.manage', 'Invite and manage members'),
  (gen_random_uuid(), 'audit.read', 'Read tenant audit records'),
  (gen_random_uuid(), 'audit.write', 'Append tenant audit events'),
  (gen_random_uuid(), 'finance.read', 'Read finance records'),
  (gen_random_uuid(), 'finance.write', 'Create finance records'),
  (gen_random_uuid(), 'finance.approve', 'Approve finance records'),
  (gen_random_uuid(), 'assets.read', 'Read asset records'),
  (gen_random_uuid(), 'assets.write', 'Create or update asset records'),
  (gen_random_uuid(), 'reports.read', 'Read tenant reports'),
  (gen_random_uuid(), 'portal.read', 'Read client portal records')
ON CONFLICT (key) DO NOTHING;

COMMENT ON SCHEMA app_private IS 'Transaction-local tenant context helpers; use only from trusted server code.';
COMMENT ON TABLE public.audit_logs IS 'Append-only tenant audit log; UPDATE and DELETE rejected by trigger.';
COMMENT ON TABLE public.organization_memberships IS 'RLS permits self-membership lookup only; runtime membership writes require a future controlled provisioning service.';
