import { createContext, useContext, useState } from "react";

const WaitlistCtx = createContext(null);
export const useWaitlist = () => useContext(WaitlistCtx);

export const WaitlistProvider = ({ children }) => {
  const [open, setOpen] = useState(false);
  return (
    <WaitlistCtx.Provider value={{ open, setOpen }}>
      {children}
    </WaitlistCtx.Provider>
  );
};
