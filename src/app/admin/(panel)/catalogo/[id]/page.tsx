import ProductEditor from "@/components/admin/ProductEditor";

export const metadata = { title: "Editar publicación" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductEditor id={id} />;
}
