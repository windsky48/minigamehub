import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto px-5 py-24 text-center">
      <p className="text-7xl font-black text-grape">404</p>
      <h1 className="mt-5 text-2xl font-bold">找不到这个页面</h1>
      <Link href="/#games" className="mt-8 inline-block rounded-full bg-ink px-5 py-3 text-white">
        返回列表
      </Link>
    </main>
  );
}
