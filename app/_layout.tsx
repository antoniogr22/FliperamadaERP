import "@/global.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useColors } from "@/hooks/use-colors";
import { ThemeProvider } from "@/lib/theme-provider";
import { AuthProvider, useAuth } from "@/src/contexts/AuthContext";

function NavigationGuard() {
  const { usuario, carregando } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const colors = useColors();

  useEffect(() => {
    if (carregando) return;
    const isLogin = pathname === "/login";
    const isApp = pathname === "/" || pathname.startsWith("/pdv") || pathname.startsWith("/caixa") || pathname.startsWith("/estoque") || pathname.startsWith("/maquinas") || pathname.startsWith("/financeiro") || pathname.startsWith("/colaboradores");
    if (!usuario && isApp) router.replace("/login");
    if (usuario && isLogin) router.replace("/");
  }, [carregando, pathname, router, usuario]);

  if (carregando) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} /></View>;
  }
  return <Stack screenOptions={{ headerShown: false, animation: "fade" }} />;
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }));
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <NavigationGuard />
              <StatusBar style="light" />
            </AuthProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
