import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { LogOut, User as UserIcon } from 'lucide-react';
import { auth, useResource } from '../learning/api';
import type { User } from '../learning/api';
import { Issue, Loading } from '../learning/Shared';

const navItems = [
  { path: '/app', label: '学习工作台' },
  { path: '/app/vocabulary', label: '词表管理' },
  { path: '/app/knowledge', label: '知识点管理' },
  { path: '/app/practice', label: '拼写练习' },
  { path: '/app/records', label: '作答记录' },
  { path: '/app/reports', label: '诊断报告' },
];

export const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const token = auth.get();
  const user = useResource<User>(token ? '/user/me' : null);
  if (!token) {
    return <Navigate replace to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} />;
  }

  return (
    <div className="ml-root ml-classic min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans selection:bg-[#1D1D1F]/10 selection:text-[#1D1D1F]">
      <header className="bg-white border-b border-[#E5E1D8] px-4 md:px-6 sticky top-0 z-50">
        <div className="min-h-14 flex items-center justify-between gap-4 flex-wrap py-2">
          <Link to="/app" className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#1D1D1F] rounded-md flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-[#86E789] rounded-[2px] rotate-45" />
            </div>
            <span className="font-bold text-[15px] tracking-tight">MindLink</span>
          </Link>
          <nav className="flex items-center gap-1 order-3 xl:order-none overflow-x-auto w-full xl:w-auto pb-1 xl:pb-0" aria-label="业务导航">
            {navItems.map(item => (
              <NavLink key={item.path} to={item.path} end={item.path === '/app'}
                className={({ isActive }) => `px-3 py-1.5 rounded-md text-[14px] font-bold whitespace-nowrap ${isActive ? 'bg-[#F5F5F7] text-[#1D1D1F]' : 'text-[#6E6E73] hover:bg-[#F5F5F7]'}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-[14px]">
            <Link to="/" className="text-[#6E6E73]">返回官网</Link>
            <span className="w-px h-4 bg-[#E5E1D8]" />
            <UserIcon size={17} className="text-[#86868B] hidden sm:block" />
            <span className="font-bold max-w-32 truncate">{user.data?.nickname || user.data?.username}</span>
            <button type="button" aria-label="退出登录" title="退出登录" className="text-[#6E6E73] p-1"
              onClick={() => { auth.clear(); navigate('/login', { replace: true }); }}><LogOut size={17} /></button>
          </div>
        </div>
      </header>
      <main className="p-4 md:p-8 lg:p-10 max-w-[1300px] mx-auto">
        {user.loading && <Loading />}
        {user.error && <Issue message={user.error} retry={user.reload} />}
        {user.data && <Outlet context={user.data} />}
      </main>
    </div>
  );
};
