import RequestDetail from "@/components/admin/RequestDetail";

export const metadata = { title: "Solicitud" };

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestDetail id={id} />;
}
