import { Lock } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import type { FeatureKey } from "@/features/auth/types";

export function FeatureRoute({ feature }: { feature: FeatureKey }) {
  const { data: me, isLoading } = useCurrentUser();

  if (isLoading || !me?.user) {
    return null;
  }

  const enabled = me.tenant?.features?.[feature] !== false;

  if (!enabled) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-center shadow-sm">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
            <Lock className="size-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold">Feature Not Enabled</h1>
            <p className="text-sm text-muted-foreground">
              This module is not enabled on your current DumbleBee plan. Contact
              your platform administrator to unlock access.
            </p>
          </div>
          <div className="flex justify-center gap-2 pt-1">
            <Link to="/">
              <Button variant="outline" size="sm">
                Back to Dashboard
              </Button>
            </Link>
            <Link to="/subscription">
              <Button size="sm">View Subscription</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
