"use client";
import { useDispatch } from "react-redux";
import { openQuote, type QuoteContext } from "@/store";
import { cn } from "@/lib/utils";

/** Opens the small "send your quote request" popup with the part context attached. */
export default function QuoteButton({ ctx, label = "Request a Quote", className = "btn btn-primary" }: { ctx?: QuoteContext; label?: string; className?: string }) {
  const dispatch = useDispatch();
  return (
    <button type="button" className={cn(className)} onClick={() => dispatch(openQuote(ctx))} aria-haspopup="dialog">
      {label}
    </button>
  );
}
