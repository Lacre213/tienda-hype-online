import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-6 text-center text-black">
      <p className="text-7xl font-black">404</p>
      <p className="mt-3 text-lg">No encontramos esta página.</p>
      <Link href="/" className="mt-6 rounded-[10px] bg-black px-6 py-3 font-bold text-white">Volver a la portada</Link>
    </main>
  );
}
