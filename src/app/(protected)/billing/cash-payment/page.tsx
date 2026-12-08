import CashPaymentDataTable from "@/components/billing/cash-payment/data-table";
import CashPaymentHeader from "@/components/billing/cash-payment/header";

export default function CashPaymentPage() {
  return (
    <div className="container mx-auto py-10">
      <CashPaymentHeader />
      <CashPaymentDataTable />
    </div>
  );
}
