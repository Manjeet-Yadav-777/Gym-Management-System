import { useState, type ChangeEvent } from "react";
import {
  Building2,
  Check,
  FileText,
  ImagePlus,
  KeyRound,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Form } from "react-final-form";
import * as yup from "yup";
import { FormErrorAlert } from "@/components/shared/FormErrorAlert";
import { FormInput } from "@/components/shared/FormInput";
import { PageHeader } from "@/components/shared/PageHeader";
import { UnderlineTabs } from "@/components/shared/UnderlineTabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  useChangePassword,
  useCurrentUser,
  useUpdateTenant,
} from "@/features/auth/hooks/useAuth";
import {
  DEFAULT_INVOICE_BRANDING,
  type ChangePasswordInput,
  type InvoiceAccentColor,
  type InvoiceBranding,
  type UpdateTenantInput,
} from "@/features/auth/types";
import { getAccentHex } from "@/lib/brandingColors";
import { yupValidate } from "@/lib/yupAdapter";

type SettingsTab = "profile" | "branding" | "security";

const profileSchema = yup.object({
  name: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Gym name is required"),
  city: yup.string().optional(),
  phone: yup.string().optional(),
});

const validateProfile = yupValidate<UpdateTenantInput>(profileSchema);

type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const passwordSchema = yup.object({
  currentPassword: yup.string().required("Current password is required"),
  newPassword: yup
    .string()
    .min(6, "Minimum 6 characters")
    .required("New password is required"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("newPassword")], "Passwords do not match")
    .required("Please confirm your new password"),
});

const validatePassword = yupValidate<PasswordFormValues>(passwordSchema);

const ACCENT_OPTIONS: Array<{
  value: InvoiceAccentColor;
  label: string;
  hex: string;
}> = [
  { value: "emerald", label: "Emerald", hex: "#059669" },
  { value: "amber", label: "Amber Gold", hex: "#d97706" },
  { value: "blue", label: "Royal Blue", hex: "#2563eb" },
  { value: "slate", label: "Charcoal", hex: "#0f172a" },
  { value: "rose", label: "Crimson", hex: "#e11d48" },
];

function InfoRow({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span
        className={`text-right text-sm font-medium ${
          muted ? "text-muted-foreground" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [brandingModalOpen, setBrandingModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const [profileSaved, setProfileSaved] = useState(false);
  const [brandingSaved, setBrandingSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  const { data: me } = useCurrentUser();
  const { trigger: updateTenant, isMutating, error } = useUpdateTenant();
  const {
    trigger: changePassword,
    isMutating: isChangingPassword,
    error: passwordError,
  } = useChangePassword();

  const [draftBranding, setDraftBranding] = useState<InvoiceBranding | null>(
    null
  );
  const savedBranding: InvoiceBranding =
    me?.tenant?.invoiceBranding ?? DEFAULT_INVOICE_BRANDING;
  const branding: InvoiceBranding = draftBranding ?? savedBranding;

  const updateBranding = (patch: Partial<InvoiceBranding>) => {
    setDraftBranding((prev) => ({
      ...(prev ?? savedBranding),
      ...patch,
    }));
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoError("Please select a PNG, JPG, or SVG image.");
      return;
    }
    if (file.size > 200 * 1024) {
      setLogoError("Logo image must be smaller than 200 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateBranding({ logoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const onProfileSubmit = async (values: UpdateTenantInput) => {
    setProfileSaved(false);
    await updateTenant(values);
    setProfileModalOpen(false);
    setProfileSaved(true);
  };

  const onBrandingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me?.tenant) return;
    setBrandingSaved(false);
    await updateTenant({
      name: me.tenant.name,
      city: me.tenant.city ?? "",
      phone: me.tenant.phone ?? "",
      invoiceBranding: branding,
    });
    setDraftBranding(null);
    setBrandingModalOpen(false);
    setBrandingSaved(true);
  };

  const onPasswordSubmit = async (
    values: PasswordFormValues,
    form: { restart: () => void }
  ) => {
    setPasswordSaved(false);
    const payload: ChangePasswordInput = {
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    };
    await changePassword(payload);
    form.restart();
    setPasswordModalOpen(false);
    setPasswordSaved(true);
  };

  const accentHex = getAccentHex(savedBranding.accentColor);
  const accentLabel =
    ACCENT_OPTIONS.find((a) => a.value === savedBranding.accentColor)?.label ??
    "Emerald";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your gym workspace profile, PDF branding, and account security."
      />

      <UnderlineTabs<SettingsTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "profile", label: "Workspace Profile" },
          { id: "branding", label: "Invoice & PDF Branding" },
          { id: "security", label: "Security & Password" },
        ]}
      />

      {/* TAB 1: WORKSPACE PROFILE */}
      {activeTab === "profile" && (
        <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-3 border-b pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Workspace Profile</h2>
                <p className="text-xs text-muted-foreground">
                  Gym identity displayed across invoices, passes, and receipts.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setProfileSaved(false);
                setProfileModalOpen(true);
              }}
            >
              <Pencil className="size-3.5" />
              Edit
            </Button>
          </div>

          {profileSaved && (
            <div className="my-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
              Workspace profile updated successfully.
            </div>
          )}

          <div className="divide-y">
            <InfoRow label="Gym Name" value={me?.tenant?.name || "—"} />
            <InfoRow
              label="City"
              value={me?.tenant?.city || "Not set"}
              muted={!me?.tenant?.city}
            />
            <InfoRow
              label="Contact Phone"
              value={me?.tenant?.phone || "Not set"}
              muted={!me?.tenant?.phone}
            />
            <InfoRow
              label="Workspace Slug"
              value={me?.tenant?.slug || "—"}
              muted
            />
            <div className="flex items-center justify-between py-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                SaaS Plan Tier
              </span>
              <Badge variant="outline">{me?.tenant?.planTier || "—"}</Badge>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INVOICE & PDF BRANDING */}
      {activeTab === "branding" && (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="rounded-xl border bg-card p-6 shadow-xs lg:col-span-7">
            <div className="mb-2 flex items-center justify-between gap-3 border-b pb-4">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Invoice &amp; PDF Branding
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Applied to Payment Invoices, ID Cards, and Salary Slips.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setBrandingSaved(false);
                  setDraftBranding(savedBranding);
                  setLogoError(null);
                  setBrandingModalOpen(true);
                }}
              >
                <Pencil className="size-3.5" />
                Edit
              </Button>
            </div>

            {brandingSaved && (
              <div className="my-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                Invoice &amp; PDF branding saved successfully.
              </div>
            )}

            <div className="divide-y">
              <div className="flex items-center justify-between py-3.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Gym Logo
                </span>
                {savedBranding.logoDataUrl ? (
                  <img
                    src={savedBranding.logoDataUrl}
                    alt="Gym logo"
                    className="size-9 rounded border bg-white object-contain p-0.5"
                  />
                ) : (
                  <span className="text-sm font-medium text-muted-foreground">
                    Not uploaded
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between py-3.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Accent Color
                </span>
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: accentHex }}
                  />
                  <span>{accentLabel}</span>
                </div>
              </div>
              <InfoRow
                label="Receipt Heading"
                value={savedBranding.heading || "Official Payment Receipt"}
              />
              <InfoRow
                label="GSTIN / Reg. No"
                value={savedBranding.gstin || "Not set"}
                muted={!savedBranding.gstin}
              />
              <InfoRow
                label="Gym Address"
                value={savedBranding.address || "Not set"}
                muted={!savedBranding.address}
              />
              <InfoRow
                label="Terms / Footer Note"
                value={savedBranding.terms || "None"}
                muted={!savedBranding.terms}
              />
              <InfoRow
                label="Authorized Signatory"
                value={savedBranding.signatory || "Authorized Signatory"}
              />
              <div className="flex items-center justify-between py-3.5">
                <span className="text-xs font-medium text-muted-foreground">
                  PAID / PARTIAL Stamp
                </span>
                <Badge variant="outline">
                  {savedBranding.showPaidStamp ? "Enabled" : "Hidden"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-xs lg:col-span-5">
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              PDF Preview
            </p>
            <div
              className="rounded-lg border border-t-[3px] bg-white p-5 text-slate-900 shadow-xs"
              style={{ borderTopColor: accentHex }}
            >
              <div className="flex items-start justify-between gap-3 border-b pb-3.5">
                <div className="flex items-start gap-2.5">
                  {savedBranding.logoDataUrl && (
                    <img
                      src={savedBranding.logoDataUrl}
                      alt="Preview logo"
                      className="size-10 shrink-0 rounded-lg border bg-white object-contain p-0.5"
                    />
                  )}
                  <div>
                    <p className="text-sm font-bold tracking-tight text-slate-900">
                      {me?.tenant?.name ?? "Your Gym"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {savedBranding.heading || "Official Payment Receipt"}
                    </p>
                    {savedBranding.address && (
                      <p className="text-[10px] text-slate-500">
                        {savedBranding.address}
                      </p>
                    )}
                    {savedBranding.gstin && (
                      <p className="mt-0.5 text-[10px] font-semibold text-slate-700">
                        GSTIN: {savedBranding.gstin}
                      </p>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className="text-[9px] font-bold tracking-wider uppercase"
                    style={{ color: accentHex }}
                  >
                    Receipt
                  </p>
                  <p className="font-mono text-[11px] font-bold text-slate-900">
                    INV-2026-0042
                  </p>
                  <p className="text-[10px] text-slate-400">14 Dec 2026</p>
                  {savedBranding.showPaidStamp && (
                    <span
                      className="mt-1 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                      style={{
                        borderColor: accentHex,
                        color: accentHex,
                      }}
                    >
                      PAID
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-between border-b py-3 text-[11px]">
                <div>
                  <p className="text-[9px] font-semibold text-slate-400 uppercase">
                    Billed To
                  </p>
                  <p className="font-semibold text-slate-900">Aarav Sharma</p>
                  <p className="text-slate-500">9876543210</p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-semibold text-slate-400 uppercase">
                    Payment
                  </p>
                  <p className="font-semibold text-slate-900">UPI</p>
                  <p className="text-slate-500">Fully Paid</p>
                </div>
              </div>

              <table className="mt-3 w-full border-collapse text-[11px]">
                <thead>
                  <tr className="border-b text-left text-[9px] font-semibold text-slate-500 uppercase">
                    <th className="py-1.5">Description</th>
                    <th className="py-1.5">Mode</th>
                    <th className="py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="py-2 font-semibold text-slate-800">
                      Monthly Pro Plan
                    </td>
                    <td className="py-2 text-slate-600">UPI</td>
                    <td className="py-2 text-right font-bold">₹1,500</td>
                  </tr>
                </tbody>
              </table>

              <div className="mt-3 flex justify-end">
                <div className="w-44 space-y-1 text-[10px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Total Plan Fee</span>
                    <span>₹1,500</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Total Paid</span>
                    <span>₹1,500</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Balance Due</span>
                    <span>₹0</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-slate-900 pt-1.5">
                    <span className="font-bold text-slate-900">
                      Paid (This Receipt)
                    </span>
                    <span
                      className="text-sm font-extrabold"
                      style={{ color: accentHex }}
                    >
                      ₹1,500
                    </span>
                  </div>
                </div>
              </div>

              {savedBranding.terms && (
                <p className="mt-3 text-[10px] text-slate-500">
                  <strong>Note:</strong> {savedBranding.terms}
                </p>
              )}

              <div className="mt-4 flex items-end justify-between border-t pt-2.5 text-[10px] text-slate-400">
                <span>
                  Powered by{" "}
                  <strong className="text-slate-900">DumbleBee</strong>
                </span>
                <span className="font-semibold text-slate-600">
                  {savedBranding.signatory || "Authorized Signatory"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SECURITY & PASSWORD */}
      {activeTab === "security" && (
        <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-3 border-b pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">
                  Security &amp; Password
                </h2>
                <p className="text-xs text-muted-foreground">
                  Account login credentials and password protection.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPasswordSaved(false);
                setPasswordModalOpen(true);
              }}
            >
              <KeyRound className="size-3.5" />
              Change Password
            </Button>
          </div>

          {passwordSaved && (
            <div className="my-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
              Password updated successfully.
            </div>
          )}

          <div className="divide-y">
            <InfoRow label="Account Name" value={me?.user.name || "—"} />
            <InfoRow label="Login Email" value={me?.user.email || "—"} />
            <div className="flex items-center justify-between py-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Role
              </span>
              <Badge variant="outline">{me?.user.role || "—"}</Badge>
            </div>
            <InfoRow label="Password" value="••••••••••••" muted />
          </div>
        </div>
      )}

      {/* MODAL 1: EDIT WORKSPACE PROFILE */}
      <Dialog open={profileModalOpen} onOpenChange={setProfileModalOpen}>
        <DialogContent>
          <DialogHeader className="border-b pb-4">
            <DialogTitle>Edit Workspace Profile</DialogTitle>
            <DialogDescription>
              Update your gym name, city, and contact phone.
            </DialogDescription>
          </DialogHeader>
          <FormErrorAlert error={error} />
          <Form<UpdateTenantInput>
            initialValues={{
              name: me?.tenant?.name ?? "",
              city: me?.tenant?.city ?? "",
              phone: me?.tenant?.phone ?? "",
            }}
            onSubmit={onProfileSubmit}
            validate={validateProfile}
            render={({ handleSubmit }) => (
              <form onSubmit={handleSubmit} className="space-y-4">
                <FormInput
                  name="name"
                  label="Gym Name"
                  placeholder="Iron Core Fitness"
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormInput name="city" label="City" placeholder="Mumbai" />
                  <FormInput
                    name="phone"
                    label="Contact Phone"
                    placeholder="9876543210"
                  />
                </div>
                <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setProfileModalOpen(false)}
                    disabled={isMutating}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isMutating}>
                    {isMutating ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            )}
          />
        </DialogContent>
      </Dialog>

      {/* MODAL 2: EDIT INVOICE & PDF BRANDING */}
      <Dialog
        open={brandingModalOpen}
        onOpenChange={(next) => {
          setBrandingModalOpen(next);
          if (!next) {
            setDraftBranding(null);
            setLogoError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader className="border-b pb-4">
            <DialogTitle>Edit Invoice &amp; PDF Branding</DialogTitle>
            <DialogDescription>
              Customize your gym&apos;s logo, accent color, GSTIN, and receipt
              footer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onBrandingSubmit} className="space-y-4">
            {logoError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {logoError}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs">Gym Logo (Max 200 KB)</Label>
              <div className="flex flex-wrap items-center gap-3">
                {branding.logoDataUrl ? (
                  <img
                    src={branding.logoDataUrl}
                    alt="Gym logo"
                    className="size-12 rounded-md border bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex size-12 items-center justify-center rounded-md border border-dashed text-muted-foreground">
                    <ImagePlus className="size-4" />
                  </div>
                )}
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <span className="inline-flex h-8 items-center rounded-md border bg-background px-3 text-xs font-medium hover:bg-muted">
                    {branding.logoDataUrl ? "Change Logo" : "Upload Logo"}
                  </span>
                </label>
                {branding.logoDataUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => updateBranding({ logoDataUrl: "" })}
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                    Remove
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Accent Color</Label>
              <div className="flex flex-wrap gap-2">
                {ACCENT_OPTIONS.map((opt) => {
                  const active = branding.accentColor === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateBranding({ accentColor: opt.value })}
                      className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-primary bg-primary/10"
                          : "hover:bg-muted"
                      }`}
                    >
                      <span
                        className="size-3 rounded-full"
                        style={{ backgroundColor: opt.hex }}
                      />
                      <span>{opt.label}</span>
                      {active && <Check className="size-3 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Receipt Heading</Label>
                <Input
                  value={branding.heading}
                  onChange={(e) => updateBranding({ heading: e.target.value })}
                  placeholder="Official Payment Receipt"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">GSTIN / Reg. No (Optional)</Label>
                <Input
                  value={branding.gstin}
                  onChange={(e) => updateBranding({ gstin: e.target.value })}
                  placeholder="07AABCU9603R1ZM"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Gym Address (Optional)</Label>
              <Input
                value={branding.address}
                onChange={(e) => updateBranding({ address: e.target.value })}
                placeholder="2nd Floor, MG Road, Gurgaon"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Terms / Footer Note</Label>
                <Input
                  value={branding.terms}
                  onChange={(e) => updateBranding({ terms: e.target.value })}
                  placeholder="Fees once paid are non-refundable."
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Authorized Signatory</Label>
                <Input
                  value={branding.signatory}
                  onChange={(e) =>
                    updateBranding({ signatory: e.target.value })
                  }
                  placeholder="Authorized Signatory"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border bg-muted/20 px-3 py-2.5">
              <div>
                <p className="text-xs font-medium">Show PAID / PARTIAL Stamp</p>
                <p className="text-[11px] text-muted-foreground">
                  Displays a status stamp badge on printed receipts.
                </p>
              </div>
              <Switch
                checked={branding.showPaidStamp}
                ariaLabel="Toggle PAID stamp"
                onCheckedChange={(checked) =>
                  updateBranding({ showPaidStamp: checked })
                }
              />
            </div>

            <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={isMutating}
                onClick={() => {
                  setDraftBranding(null);
                  setLogoError(null);
                  setBrandingModalOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isMutating}>
                {isMutating ? "Saving..." : "Save Branding"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: CHANGE PASSWORD */}
      <Dialog open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
        <DialogContent>
          <DialogHeader className="border-b pb-4">
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Enter your current password and choose a new password.
            </DialogDescription>
          </DialogHeader>
          <FormErrorAlert error={passwordError} />
          <Form<PasswordFormValues>
            onSubmit={onPasswordSubmit}
            validate={validatePassword}
            render={({ handleSubmit }) => (
              <form onSubmit={handleSubmit} className="space-y-4">
                <FormInput
                  name="currentPassword"
                  label="Current Password"
                  type="password"
                  placeholder="••••••••"
                />
                <FormInput
                  name="newPassword"
                  label="New Password"
                  type="password"
                  placeholder="Minimum 6 characters"
                />
                <FormInput
                  name="confirmPassword"
                  label="Confirm New Password"
                  type="password"
                  placeholder="Re-enter new password"
                />
                <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isChangingPassword}
                    onClick={() => setPasswordModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isChangingPassword}>
                    {isChangingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </div>
              </form>
            )}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
