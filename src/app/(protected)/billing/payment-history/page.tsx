import PaymentHistoryDataTable from "@/components/billing/payment-history/data-table";
import PaymentHistoryHeader from "@/components/billing/payment-history/header";

export default function PaymentHistoryPage() {
  return (
    <div className="container mx-auto py-10">
      <PaymentHistoryHeader />
      <PaymentHistoryDataTable />
    </div>
  );
}
