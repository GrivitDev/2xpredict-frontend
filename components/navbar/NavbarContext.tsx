'use client';

import { createContext, useContext } from 'react';

interface NavbarContextType {
  visible: boolean;
  setVisible: (value: boolean) => void;
}

const setNavbarVisible = (_value: boolean) => undefined;

const NAVBAR_CONTEXT_VALUE: NavbarContextType = {
  visible: true,
  setVisible: setNavbarVisible,
};

const NavbarContext = createContext<NavbarContextType>(NAVBAR_CONTEXT_VALUE);

/** Kept for compatibility with existing imports. The navbar no longer hides on scroll. */
export function NavbarProvider({ children }: { children: React.ReactNode }) {
  return (
    <NavbarContext.Provider value={NAVBAR_CONTEXT_VALUE}>
      {children}
    </NavbarContext.Provider>
  );
}

export function useNavbar() {
  return useContext(NavbarContext);
}
