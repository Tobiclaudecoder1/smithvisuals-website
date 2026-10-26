// page.tsx is a client component and cannot export metadata itself.
export const metadata = { title: "Services | Admin" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
