import { PageTitle } from "@/components/layout/page-title";
import PaymentAndAppSettingsWrapper from "@/components/settings/payment-and-app-wrapper";

export default function SettingsPage() {
  return (
    <div className="container mx-auto py-2">
      <header className="mb-8 border-b border-rule pb-5">
        <PageTitle eyebrow="Configuration" title="Settings" />
      </header>
      <PaymentAndAppSettingsWrapper />
    </div>
  );
}
