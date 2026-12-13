import { RouterProvider } from "react-router-dom";
import { SWRConfig } from "swr";
import { ThemeProvider } from "@/components/theme-provider";
import { apiClient } from "@/lib/apiClient";
import { router } from "@/router";

const swrFetcher = (url: string) =>
  apiClient.get(url).then((res) => res.data.data);

export default function App() {
  return (
    <SWRConfig
      value={{
        fetcher: swrFetcher,
        revalidateOnFocus: false,
        shouldRetryOnError: false,
        dedupingInterval: 10000,
      }}
    >
      <ThemeProvider defaultTheme="dark">
        <RouterProvider router={router} />
      </ThemeProvider>
    </SWRConfig>
  );
}
