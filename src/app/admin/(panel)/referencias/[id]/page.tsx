import ReferenceEditor from "@/components/admin/ReferenceEditor";

export const metadata = { title: "Editar referencia" };

export default async function EditReference({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReferenceEditor id={id} />;
}
