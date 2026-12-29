import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { to: '/chat', label: '健康问答' },
  { to: '/nutrition', label: '饮食建议' },
  { to: '/exercise', label: '运动指导' },
  { to: '/pricing', label: '定价' },
  { to: '/settings', label: '设置' },
] as const;

export const SiteNav: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <nav className="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link
            to="/"
            className="flex items-center space-x-2 min-w-0"
            onClick={() => setMenuOpen(false)}
          >
            <Heart className="h-7 w-7 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
            <span className="text-lg sm:text-xl font-bold text-gray-900 truncate">
              AI健康顾问
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-6 lg:space-x-8">
            {NAV_LINKS.map(item => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition-colors whitespace-nowrap ${
                    active
                      ? 'text-blue-600 font-semibold'
                      : 'text-gray-700 hover:text-blue-600'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/chat"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap font-medium"
            >
              开始使用
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label={menuOpen ? '关闭导航菜单' : '打开导航菜单'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen(prev => !prev)}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden bg-white border-t border-gray-200 px-4 py-3 space-y-1 shadow-md"
        >
          {NAV_LINKS.map(item => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-base font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to="/help"
            onClick={() => setMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-100 transition-colors"
          >
            帮助中心
          </Link>
          <div className="pt-2">
            <Link
              to="/chat"
              onClick={() => setMenuOpen(false)}
              className="block w-full text-center bg-blue-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              立即开始体验
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
};
