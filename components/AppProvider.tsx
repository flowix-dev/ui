"use client";

import { Provider } from "react-redux";
import { store } from "@/store";
import { FeedbackProvider } from "@/components/feedback/FeedbackProvider";

export default function AppProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Provider store={store}>
      <FeedbackProvider>{children}</FeedbackProvider>
    </Provider>
  );
}
