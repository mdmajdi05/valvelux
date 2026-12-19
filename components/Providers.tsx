"use client";
import { useState } from "react";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { makeStore } from "@/store";
import QuoteModal from "@/components/QuoteModal";
import ChatWidget from "@/components/ChatWidget";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [store] = useState(makeStore);
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } }));
  return (
    <Provider store={store}>
      <QueryClientProvider client={client}>
        {children}
        <QuoteModal />
        <ChatWidget />
      </QueryClientProvider>
    </Provider>
  );
}
