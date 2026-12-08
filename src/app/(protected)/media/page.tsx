import MediaDataTable from "@/components/media/data-table";
import MediaHeader from "@/components/media/header";

export default function MediaPage() {
  return (
    <div className="container mx-auto py-10">
      <MediaHeader />
      <MediaDataTable />
    </div>
  );
}
