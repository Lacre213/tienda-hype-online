import PostGrid from "@/components/admin/PostGrid";

export const metadata = { title: "Catálogo" };

export default function AdminCatalog() {
  return <PostGrid kind="products" />;
}
