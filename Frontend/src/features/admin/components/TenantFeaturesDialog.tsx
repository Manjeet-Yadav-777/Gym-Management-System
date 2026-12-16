import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { FeatureKey, TenantFeatures } from "@/features/auth/types";
import { useUpdateTenantAdmin } from "../hooks/useAdmin";
import type { AdminTenantRow } from "../types";

const FEATURE_META: {
  key: FeatureKey;
  label: string;
  description: string;
}[] = [
  {
    key: "staffAndSalaries",
    label: "Staff & Salaries",
    description: "Manage trainers, managers, and monthly payroll slips.",
  },
  {
    key: "expensesAndReports",
    label: "Other Expenses & Profit/Loss",
    description: "Track operational expenses and Profit & Loss reports.",
  },
  {
    key: "idCards",
    label: "Member ID Cards",
    description: "Generate QR member passes and printable ID cards.",
  },
  {
    key: "whatsappReminders",
    label: "Auto WhatsApp Reminders",
    description: "Automated WhatsApp reminders before expiry (paid add-on).",
  },
  {
    key: "leadsCrm",
    label: "Leads & Enquiries CRM",
    description:
      "Track walk-in, ad, and referral leads and convert to members.",
  },
];

export function TenantFeaturesDialog({ tenant }: { tenant: AdminTenantRow }) {
  const [open, setOpen] = useState(false);
  const { trigger: updateTenant, isMutating } = useUpdateTenantAdmin();

  const features: TenantFeatures = tenant.features ?? {
    staffAndSalaries: true,
    expensesAndReports: true,
    idCards: true,
    whatsappReminders: true,
    leadsCrm: true,
  };

  const toggleFeature = (key: FeatureKey) => {
    updateTenant({
      id: tenant.id,
      payload: {
        features: {
          ...features,
          [key]: !features[key],
        },
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="xs" variant="outline" title="Manage Features">
            <SlidersHorizontal className="size-3" />
            Features
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Feature Flags — {tenant.name}</DialogTitle>
          <DialogDescription>
            Enable or disable modules specifically for this gym workspace.
          </DialogDescription>
        </DialogHeader>

        <div className="divide-y divide-border/60">
          {FEATURE_META.map((item) => {
            const enabled = features[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <Switch
                  checked={enabled}
                  disabled={isMutating}
                  ariaLabel={`Toggle ${item.label}`}
                  onCheckedChange={() => toggleFeature(item.key)}
                />
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
