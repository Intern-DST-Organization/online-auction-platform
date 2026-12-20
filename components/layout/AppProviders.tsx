'use client';

import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

interface AppProvidersProps {
  children: React.ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ConfigProvider locale={viVN}>
      {children}
      <ToastContainer position="top-right" autoClose={3000} />
    </ConfigProvider>
  );
}
