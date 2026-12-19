import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type QuoteContext = { product?: string; partNumber?: string; manufacturer?: string; url?: string; category?: string };

const quote = createSlice({
  name: "quote",
  initialState: { open: false, ctx: {} as QuoteContext },
  reducers: {
    openQuote: (s, a: PayloadAction<QuoteContext | undefined>) => { s.open = true; s.ctx = a.payload ?? {}; },
    closeQuote: (s) => { s.open = false; },
  },
});
const chat = createSlice({
  name: "chat",
  initialState: { open: false },
  reducers: { toggleChat: (s, a: PayloadAction<boolean | undefined>) => { s.open = a.payload ?? !s.open; } },
});

export const { openQuote, closeQuote } = quote.actions;
export const { toggleChat } = chat.actions;
export const makeStore = () => configureStore({ reducer: { quote: quote.reducer, chat: chat.reducer } });
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
