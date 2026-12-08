import PaymentsDataTable from "@/components/billing/regular-payment/data-table";
import PaymentsHeader from "@/components/billing/regular-payment/header";

export default function RegularPaymentPage() {
  return (
    <div className="container mx-auto py-10">
      <PaymentsHeader />
      <PaymentsDataTable />
    </div>
  );
}
