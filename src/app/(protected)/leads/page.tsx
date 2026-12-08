import LeadsDataTable from "@/components/leads/data-table";
import LeadsHeader from "@/components/leads/header";

export default function LeadsPage() {
  return (
    <div className="container mx-auto py-10">
      <LeadsHeader />
      <LeadsDataTable />
    </div>
  );
}
