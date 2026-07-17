import { Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="min-h-screen bg-[#141414] text-[#e0e0e0] font-sans antialiased">
      <Outlet />
    </div>
  );
}
