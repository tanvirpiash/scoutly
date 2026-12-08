import BonusPaymentDataTable from "@/components/billing/bonus-payment/data-table";
import BonusPaymentHeader from "@/components/billing/bonus-payment/header";

export default function BonusPaymentPage() {
  return (
    <div className="container mx-auto py-10">
      <BonusPaymentHeader />
      <BonusPaymentDataTable />
    </div>
  );
}
